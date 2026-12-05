import type { HourPoint } from './outfit';

export interface Place {
  name: string;
  latitude: number;
  longitude: number;
}

export interface Forecast {
  /** Local calendar date (YYYY-MM-DD) → that day's hours. */
  days: Map<string, HourPoint[]>;
  /** Local date and hour at the forecast location right now. */
  today: string;
  tomorrow: string;
  currentHour: number;
}

const HOURLY_FIELDS = [
  'apparent_temperature',
  'weather_code',
  'wind_speed_10m',
  'wind_gusts_10m',
  'precipitation_probability',
  'precipitation',
  'snowfall',
] as const;

interface OpenMeteoResponse {
  utc_offset_seconds: number;
  hourly: {
    time: string[];
    apparent_temperature: Array<number | null>;
    weather_code: Array<number | null>;
    wind_speed_10m: Array<number | null>;
    wind_gusts_10m: Array<number | null>;
    precipitation_probability: Array<number | null>;
    precipitation: Array<number | null>;
    snowfall: Array<number | null>;
  };
}

export async function fetchForecast(place: Place): Promise<Forecast> {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(place.latitude));
  url.searchParams.set('longitude', String(place.longitude));
  url.searchParams.set('hourly', HOURLY_FIELDS.join(','));
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('forecast_days', '2');

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Forecast request failed (${res.status})`);
  const data = (await res.json()) as OpenMeteoResponse;
  return parseForecast(data, new Date());
}

export function parseForecast(data: OpenMeteoResponse, now: Date): Forecast {
  const h = data.hourly;
  const days = new Map<string, HourPoint[]>();
  const num = (v: number | null | undefined) => (typeof v === 'number' ? v : 0);

  h.time.forEach((t, i) => {
    const feels = h.apparent_temperature[i];
    if (feels == null) return;
    const [date, clock] = t.split('T');
    const point: HourPoint = {
      hour: Number(clock.slice(0, 2)),
      feelsLikeC: feels,
      weatherCode: num(h.weather_code[i]),
      windKmh: num(h.wind_speed_10m[i]),
      gustKmh: num(h.wind_gusts_10m[i]),
      precipChance: num(h.precipitation_probability[i]),
      precipMm: num(h.precipitation[i]),
      snowCm: num(h.snowfall[i]),
    };
    if (!days.has(date)) days.set(date, []);
    days.get(date)!.push(point);
  });

  // "Now" in the forecast location's own timezone.
  const local = new Date(now.getTime() + data.utc_offset_seconds * 1000);
  const today = local.toISOString().slice(0, 10);
  const tomorrow = new Date(local.getTime() + 86_400_000).toISOString().slice(0, 10);
  return { days, today, tomorrow, currentHour: local.getUTCHours() };
}

interface GeoResult {
  name: string;
  latitude: number;
  longitude: number;
  admin1?: string;
  country?: string;
}

export async function searchPlaces(query: string): Promise<Place[]> {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', query);
  url.searchParams.set('count', '5');
  url.searchParams.set('format', 'json');
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Search failed (${res.status})`);
  const data = (await res.json()) as { results?: GeoResult[] };
  return (data.results ?? []).map((r) => ({
    name: [r.name, r.admin1, r.country].filter(Boolean).join(', '),
    latitude: r.latitude,
    longitude: r.longitude,
  }));
}

export function currentPosition(): Promise<Place> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(new Error('No geolocation'));
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          name: 'Right here',
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        }),
      reject,
      { timeout: 10_000, maximumAge: 30 * 60_000 },
    );
  });
}
