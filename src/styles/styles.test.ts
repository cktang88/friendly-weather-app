import { describe, expect, it } from 'vitest';
import { outfitFor } from '../outfit';
import { STYLES, loadStyle } from './index';
import { bodyFor } from './ink';
import { photoKey } from './photo';
import type { Persona } from './types';

const persona: Persona = { seed: 42, glasses: false };
const day = (feelsLikeC: number, weatherCode: number, windKmh = 5) =>
  outfitFor({ feelsLikeC, weatherCode, windKmh, gustKmh: windKmh, wetHours: 0, snowHours: 0, stormHours: 0 });

describe.each(STYLES.map((s) => s.id))('%s style', (id) => {
  it('renders every bracket and sky, with no digits shown as text', async () => {
    const art = await loadStyle(id);
    for (const t of [-15, 0, 8, 13, 18, 25, 32])
      for (const code of [0, 2, 3, 45, 53, 63, 73, 95])
        for (const wind of [0, 60]) {
          const html = art.render(day(t, code, wind), { seed: t * 31 + code, glasses: code % 2 === 0 }, 7);
          expect(html).toMatch(/^<(svg|div)/);
          // Visible text nodes never contain numbers.
          const text = html.replace(/<[^>]*>/g, ' ');
          expect(text).not.toMatch(/\d/);
        }
  });

  it('credits the artwork', async () => {
    expect((await loadStyle(id)).credit(day(12, 0))).toMatch(/<a href="https:\/\//);
  });
});

it('ink draws an umbrella only when wet', async () => {
  const ink = await loadStyle('ink');
  expect(ink.render(day(12, 63), persona, 7)).toContain('class="umbrella"');
  expect(ink.render(day(12, 0), persona, 7)).not.toContain('class="umbrella"');
});

it('ink picks a warm coat for the coldest days', () => {
  expect(bodyFor(day(-15, 0), persona)).toBe('FurJacket');
});

it('photo picks the right kind of day', () => {
  expect(photoKey(day(12, 63))).toBe('rainMild');
  expect(photoKey(day(0, 63))).toBe('rainCold');
  expect(photoKey(day(-10, 73))).toBe('snow');
  expect(photoKey(day(33, 0))).toBe('hot');
  expect(photoKey(day(-10, 0))).toBe('parka');
});
