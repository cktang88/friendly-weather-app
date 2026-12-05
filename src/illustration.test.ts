import { expect, it } from 'vitest';
import { outfitFor } from './outfit';
import { HAIRSTYLES, bodyFor, renderScene, type Persona } from './illustration';

const persona: Persona = { hair: 'Short', glasses: null, style: 0 };
const day = (feelsLikeC: number, weatherCode: number, windKmh = 5) =>
  outfitFor({ feelsLikeC, weatherCode, windKmh, gustKmh: windKmh, wetHours: 0, snowHours: 0, stormHours: 0 });

it('renders a scene for every bracket and sky', () => {
  for (const t of [-15, 0, 8, 13, 18, 25, 32])
    for (const code of [0, 2, 3, 45, 53, 63, 73, 95])
      for (const wind of [0, 60]) {
        const svg = renderScene(day(t, code, wind), persona);
        expect(svg).toMatch(/^<svg/);
        expect(svg).toContain('class="person"');
      }
});

it('picks a warm coat for the coldest days and a tee for warm ones', () => {
  expect(bodyFor(day(-15, 0), persona)).toBe('FurJacket');
  expect(['Shirt', 'PocketShirt', 'SportyShirt', 'Thunder', 'StripedShirt']).toContain(bodyFor(day(25, 0), persona));
});

it('draws an umbrella only when wet', () => {
  expect(renderScene(day(12, 63), persona)).toContain('class="umbrella"');
  expect(renderScene(day(12, 0), persona)).not.toContain('class="umbrella"');
});

it('has hats out of the everyday hairstyle list', () => {
  expect(HAIRSTYLES).not.toContain('Beanie');
  expect(HAIRSTYLES).not.toContain('HatHip');
});
