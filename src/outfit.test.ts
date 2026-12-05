import { describe as suite, expect, it } from 'vitest';
import { describe, outfitFor, summarizeDay, topFor, type HourPoint } from './outfit';

const hour = (h: number, over: Partial<HourPoint> = {}): HourPoint => ({
  hour: h,
  feelsLikeC: 15,
  weatherCode: 1,
  windKmh: 5,
  gustKmh: 10,
  precipChance: 0,
  precipMm: 0,
  snowCm: 0,
  ...over,
});

const fullDay = (fn: (h: number) => Partial<HourPoint> = () => ({})) =>
  Array.from({ length: 24 }, (_, h) => hour(h, fn(h)));

const rain = { weatherCode: 63, precipChance: 90, precipMm: 2 };

suite('topFor brackets', () => {
  it.each([
    [30, 'tshirt'],
    [21, 'tshirt'],
    [18, 'longsleeve'],
    [13, 'sweater'],
    [7, 'lightJacket'],
    [0, 'heavyJacket'],
    [-10, 'parka'],
  ])('%d°C feels like → %s', (c, top) => expect(topFor(c)).toBe(top));
});

suite('summarizeDay only looks at 10am–8pm', () => {
  it('ignores rain early morning and late night', () => {
    const day = summarizeDay(fullDay((h) => (h < 10 || h >= 20 ? rain : {})))!;
    expect(outfitFor(day).umbrella).toBe(false);
  });

  it('brings an umbrella for rain in the window', () => {
    const day = summarizeDay(fullDay((h) => (h === 15 ? rain : {})))!;
    const o = outfitFor(day);
    expect(o.umbrella).toBe(true);
    expect(o.sky).toBe('rain');
  });

  it('ignores a low chance of a sprinkle', () => {
    const day = summarizeDay(fullDay(() => ({ weatherCode: 61, precipChance: 20, precipMm: 0.1 })))!;
    expect(outfitFor(day).umbrella).toBe(false);
  });

  it('ignores a cold night when dressing for the day', () => {
    const day = summarizeDay(fullDay((h) => ({ feelsLikeC: h >= 10 && h < 20 ? 24 : -5 })))!;
    expect(outfitFor(day).top).toBe('tshirt');
  });

  it('returns null when no daytime hours exist', () => {
    expect(summarizeDay([hour(3), hour(22)])).toBeNull();
  });
});

suite('outfit details', () => {
  it('parka day gets hood, mittens and snow boots in snow', () => {
    const day = summarizeDay(fullDay(() => ({ feelsLikeC: -12, weatherCode: 73, precipChance: 90, snowCm: 1 })))!;
    const o = outfitFor(day);
    expect(o).toMatchObject({ top: 'parka', hoodUp: true, mittens: true, snowBoots: true, umbrella: false, sky: 'snow' });
  });

  it('hot sunny day gets shorts, sunglasses and a sun hat', () => {
    const o = outfitFor(summarizeDay(fullDay(() => ({ feelsLikeC: 31, weatherCode: 0 })))!);
    expect(o).toMatchObject({ top: 'tshirt', shorts: true, sunglasses: true, sunHat: true });
  });

  it('wind is noticed', () => {
    const o = outfitFor(summarizeDay(fullDay((h) => ({ windKmh: h === 14 ? 50 : 5 })))!);
    expect(o.veryWindy).toBe(true);
  });
});

suite('copy never shows numbers', () => {
  it('has no digits for any combination', () => {
    for (const feels of [-20, -5, 2, 8, 13, 18, 24, 33])
      for (const code of [0, 2, 3, 45, 53, 63, 73, 95])
        for (const wind of [0, 30, 60]) {
          const o = outfitFor({ feelsLikeC: feels, weatherCode: code, windKmh: wind, gustKmh: wind, wetHours: 1, snowHours: 0, stormHours: 0 });
          for (let seed = 0; seed < 3; seed++) {
            const c = describe(o, seed);
            expect([c.headline, ...c.details].join(' ')).not.toMatch(/\d/);
          }
        }
  });
});
