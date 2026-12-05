/**
 * Pure logic: turn raw weather into "what should I wear?".
 * Everything numeric stays in here — the UI only ever sees friendly words
 * and an illustration.
 */

export type Top =
  | 'tshirt'
  | 'longsleeve'
  | 'sweater'
  | 'lightJacket'
  | 'heavyJacket'
  | 'parka';

export type Sky =
  | 'clear'
  | 'partly'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'storm';

/** One hour of forecast data (Open-Meteo hourly fields). */
export interface HourPoint {
  /** Local hour of day, 0–23. */
  hour: number;
  /** "Feels like" temperature in °C (already includes wind chill & humidity). */
  feelsLikeC: number;
  /** WMO weather code (https://open-meteo.com/en/docs). */
  weatherCode: number;
  /** Sustained wind in km/h. */
  windKmh: number;
  /** Gusts in km/h. */
  gustKmh: number;
  /** Chance of precipitation, 0–100. */
  precipChance: number;
  /** Precipitation in mm for the hour. */
  precipMm: number;
  /** Snowfall in cm for the hour. */
  snowCm: number;
}

/** The part of the day we dress for: 10am up to 8pm. */
export const DAY_START_HOUR = 10;
export const DAY_END_HOUR = 20;

/** The whole 10am–8pm window boiled down to one "what's the day like" summary. */
export interface DaySummary {
  /** Feels-like to dress for: the cooler end of the day, not the coldest blip. */
  feelsLikeC: number;
  weatherCode: number;
  windKmh: number;
  gustKmh: number;
  /** Did any hour in the window look genuinely wet / snowy? */
  wetHours: number;
  snowHours: number;
  stormHours: number;
}

const isStormCode = (c: number) => c >= 95;
const isSnowCode = (c: number) => (c >= 71 && c <= 77) || c === 85 || c === 86;
const isWetCode = (c: number) => (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || isStormCode(c);

/**
 * An hour "counts" as wet when the model actually puts rain there, or calls a
 * rainy weather code with a decent chance. A 20% chance of a sprinkle doesn't.
 */
function hourIsWet(h: HourPoint): boolean {
  if (isSnowCode(h.weatherCode)) return false;
  return (h.precipMm >= 0.3 && h.precipChance >= 40) || (isWetCode(h.weatherCode) && h.precipChance >= 50);
}

function hourIsSnowy(h: HourPoint): boolean {
  return (h.snowCm > 0.1 && h.precipChance >= 40) || (isSnowCode(h.weatherCode) && h.precipChance >= 50);
}

function quantile(values: number[], q: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

/** Summarise only the hours between 10am and 8pm; everything else is ignored. */
export function summarizeDay(hours: HourPoint[]): DaySummary | null {
  const day = hours.filter((h) => h.hour >= DAY_START_HOUR && h.hour < DAY_END_HOUR);
  if (day.length === 0) return null;

  const wet = day.filter(hourIsWet);
  const snowy = day.filter(hourIsSnowy);
  const stormy = day.filter((h) => isStormCode(h.weatherCode) && h.precipChance >= 40);

  // Representative sky: worst significant condition, else the most common sky.
  let weatherCode: number;
  if (stormy.length > 0) weatherCode = 95;
  else if (snowy.length > 0) weatherCode = 73;
  else if (wet.length > 0) {
    const drizzleOnly = wet.every((h) => h.weatherCode >= 51 && h.weatherCode <= 57);
    weatherCode = drizzleOnly ? 53 : 63;
  } else {
    const counts = new Map<Sky, number>();
    for (const h of day) {
      const s = skyFor(h.weatherCode);
      const dry = s === 'drizzle' || s === 'rain' || s === 'snow' || s === 'storm' ? 'cloudy' : s;
      counts.set(dry, (counts.get(dry) ?? 0) + 1);
    }
    const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
    weatherCode = { clear: 0, partly: 2, cloudy: 3, fog: 45 }[best as 'clear' | 'partly' | 'cloudy' | 'fog'];
  }

  return {
    // Lower quartile: dress for the cooler part of the day without
    // over-bundling for one chilly hour.
    feelsLikeC: quantile(day.map((h) => h.feelsLikeC), 0.25),
    weatherCode,
    windKmh: Math.max(...day.map((h) => h.windKmh)),
    gustKmh: Math.max(...day.map((h) => h.gustKmh)),
    wetHours: wet.length,
    snowHours: snowy.length,
    stormHours: stormy.length,
  };
}

export interface Outfit {
  top: Top;
  shorts: boolean;
  umbrella: boolean;
  rainBoots: boolean;
  snowBoots: boolean;
  beanie: boolean;
  scarf: boolean;
  mittens: boolean;
  hoodUp: boolean;
  sunglasses: boolean;
  sunHat: boolean;
  windy: boolean;
  veryWindy: boolean;
  sky: Sky;
  feel: Feel;
}

export type Feel =
  | 'hot'
  | 'warm'
  | 'mild'
  | 'cool'
  | 'chilly'
  | 'cold'
  | 'freezing';

/** "Feels like" brackets in °C, warmest first. */
const TOP_BRACKETS: Array<{ min: number; top: Top }> = [
  { min: 21, top: 'tshirt' },
  { min: 16, top: 'longsleeve' },
  { min: 11, top: 'sweater' },
  { min: 5, top: 'lightJacket' },
  { min: -3, top: 'heavyJacket' },
  { min: -Infinity, top: 'parka' },
];

export function topFor(feelsLikeC: number): Top {
  return TOP_BRACKETS.find((b) => feelsLikeC >= b.min)!.top;
}

export function feelFor(feelsLikeC: number): Feel {
  if (feelsLikeC >= 29) return 'hot';
  if (feelsLikeC >= 21) return 'warm';
  if (feelsLikeC >= 16) return 'mild';
  if (feelsLikeC >= 11) return 'cool';
  if (feelsLikeC >= 5) return 'chilly';
  if (feelsLikeC >= -3) return 'cold';
  return 'freezing';
}

export function skyFor(code: number): Sky {
  if (code === 0 || code === 1) return 'clear';
  if (code === 2) return 'partly';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm';
  return 'cloudy';
}

export function outfitFor(d: DaySummary): Outfit {
  const sky = skyFor(d.weatherCode);
  const top = topFor(d.feelsLikeC);
  const feel = feelFor(d.feelsLikeC);

  const wet = sky === 'drizzle' || sky === 'rain' || sky === 'storm';
  const snowy = sky === 'snow';
  const veryWindy = d.windKmh >= 45 || d.gustKmh >= 70;
  const windy = veryWindy || d.windKmh >= 25 || d.gustKmh >= 45;
  const cold = top === 'heavyJacket' || top === 'parka';
  const sunny = sky === 'clear' || sky === 'partly';

  return {
    top,
    shorts: top === 'tshirt' && !wet,
    umbrella: wet,
    rainBoots: wet && !cold,
    snowBoots: snowy || (wet && cold),
    beanie: cold || (snowy && top !== 'tshirt'),
    scarf: cold || (windy && (top === 'lightJacket' || top === 'sweater')),
    mittens: top === 'parka' || (top === 'heavyJacket' && (snowy || windy)),
    hoodUp: top === 'parka',
    sunglasses: sunny && d.feelsLikeC >= 16,
    sunHat: sunny && d.feelsLikeC >= 27,
    windy,
    veryWindy,
    sky,
    feel,
  };
}

const TOP_HEADLINES: Record<Top, string[]> = {
  tshirt: ['T-shirt weather!', 'Short sleeves kind of day', 'Light and breezy'],
  longsleeve: ['Long sleeves are perfect', 'Just a long-sleeve shirt', 'Comfy long sleeves'],
  sweater: ['Sweater weather!', 'Cozy sweater time', 'Grab a sweater'],
  lightJacket: ['Bring a light jacket', 'Light jacket kind of day', 'Jacket on, zipper optional'],
  heavyJacket: ['Bundle up in a warm coat', 'Big coat day', 'Coat, hat and scarf!'],
  parka: ['Full parka mode!', 'Bundle up big time', 'Puffy parka, hood up!'],
};

const FEEL_WORDS: Record<Feel, string> = {
  hot: 'Feels hot out there',
  warm: 'Feels warm and pleasant',
  mild: 'Feels mild and comfy',
  cool: 'Feels a little cool',
  chilly: 'Feels chilly',
  cold: 'Feels cold',
  freezing: 'Feels freezing',
};

/** A deterministic-but-varied pick so the copy doesn't flicker on re-render. */
function pick<T>(items: T[], seed: number): T {
  return items[Math.abs(seed) % items.length];
}

export interface Copy {
  headline: string;
  details: string[];
}

export function describe(o: Outfit, seed = new Date().getDate()): Copy {
  const details: string[] = [FEEL_WORDS[o.feel]];

  if (o.sky === 'storm') details.push('Stormy! Umbrella up, and stay inside if it thunders');
  else if (o.sky === 'rain') details.push('Rainy, so take an umbrella');
  else if (o.sky === 'drizzle') details.push('A bit drizzly, so take an umbrella');
  else if (o.sky === 'snow') details.push('Snowy! Wear warm boots');
  else if (o.sky === 'fog') details.push('Foggy and misty');
  else if (o.sky === 'clear') details.push('Lovely and sunny');
  else if (o.sky === 'partly') details.push('Some sun, some clouds');
  else details.push('Grey and cloudy');

  if (o.veryWindy) details.push('Very windy! Hold on to your hat');
  else if (o.windy) details.push('Breezy out there');

  if (o.sunHat) details.push('Sun hat, shades and plenty of water');
  else if (o.sunglasses) details.push("Don't forget your sunglasses");

  if (o.shorts) details.push('Shorts are a go');

  return { headline: pick(TOP_HEADLINES[o.top], seed), details };
}
