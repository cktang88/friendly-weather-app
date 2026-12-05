import type { Outfit, Top } from '../outfit';
import { ACCESSORIES, BUST, FACE, HAIR, type BustName, type FaceName, type HairName } from '../art/peeps';
import { frame, inkGrip, palette, scarf, umbrella, type Pt } from '../scene';
import { pickFor, type ArtStyle, type Persona } from './types';

/**
 * Ink: Open Peeps by Pablo Stanley (CC0) — hand-drawn chest-up portrait in a
 * risograph-poster scene.
 */

const PERSON_X = 151;
const PERSON_Y = 268;
const PERSON_SCALE = 0.82;
const NECK: Pt = [497, 728];
const HAND: Pt = [795, 1168];

export const HAIRSTYLES = (Object.keys(HAIR) as HairName[]).filter((h) => h !== 'Beanie' && h !== 'HatHip');
const KEEP_HEADWEAR: HairName[] = ['Hijab', 'Turban'];

const BODIES: Record<Top, BustName[]> = {
  tshirt: ['Shirt', 'PocketShirt', 'SportyShirt', 'Thunder', 'StripedShirt'],
  longsleeve: ['ButtonShirt', 'Coffee', 'Geek'],
  sweater: ['Sweater', 'SweaterDots', 'PoloSweater', 'PointingUp', 'Turtleneck'],
  lightJacket: ['DotJacket', 'ShirtCoat', 'BlazerBlackTee', 'Hoodie'],
  heavyJacket: ['FurJacket'],
  parka: ['FurJacket'],
};
/** Poses whose own hands are busy (coffee, laptop, pointing, crossed arms). */
const HANDS_BUSY: BustName[] = ['Coffee', 'Geek', 'PointingUp', 'Sweater', 'DotJacket'];
const DARK_SLEEVES: BustName[] = ['PoloSweater', 'SweaterDots', 'Turtleneck', 'FurJacket'];

export function bodyFor(o: Outfit, p: Persona): BustName {
  let options = BODIES[o.top];
  if (o.umbrella) options = options.filter((b) => !HANDS_BUSY.includes(b));
  return pickFor(options, p.seed, 1);
}

function faceFor(o: Outfit): FaceName {
  if (o.sky === 'storm') return 'Awe';
  if (o.veryWindy || o.feel === 'freezing') return 'Driven';
  switch (o.feel) {
    case 'hot':
    case 'warm':
      return 'Smile';
    case 'mild':
      return 'Calm';
    case 'cool':
      return 'Cute';
    case 'chilly':
      return 'Cheeky';
    default:
      return o.sky === 'snow' ? 'Cute' : 'Driven';
  }
}

function hairFor(o: Outfit, p: Persona): HairName {
  const hair = pickFor(HAIRSTYLES, p.seed, 2);
  if (KEEP_HEADWEAR.includes(hair)) return hair;
  if (o.beanie) return 'Beanie';
  if (o.sunHat) return 'HatHip';
  return hair;
}

function person(o: Outfit, p: Persona, body: BustName): string {
  const accessory = o.sunglasses ? 'SunglassWayfarer' : p.glasses ? pickFor(['GlassRound', 'GlassButterfly'] as const, p.seed, 3) : null;
  return `<g class="person"><g transform="translate(${PERSON_X} ${PERSON_Y}) scale(${PERSON_SCALE})">
    ${BUST[body]}
    <g transform="translate(225 0)">
      ${HAIR[hairFor(o, p)]}
      <g transform="translate(159 186)">${FACE[faceFor(o)]}</g>
      ${accessory ? `<g transform="translate(47 241)">${ACCESSORIES[accessory]}</g>` : ''}
    </g>
  </g></g>`;
}

export const style: ArtStyle = {
  id: 'ink',
  render(o, p, seed) {
    const pal = palette(o, 'ink');
    const body = bodyFor(o, p);
    let back = '';
    let front = o.scarf ? scarf(o, 'ink', NECK) : '';
    if (o.umbrella) {
      const u = umbrella(o, pal, 'ink', { hand: HAND, lean: -7, reach: 1115, span: 400 });
      const sleeve = o.top === 'tshirt' ? 'bare' : DARK_SLEEVES.includes(body) ? 'dark' : 'light';
      back = u.back;
      front += u.pole + inkGrip(o, HAND, u.rotate, sleeve);
    }
    return frame(o, 'ink', seed, { back, person: person(o, p, body), front }, pal);
  },
  credit: () => 'Illustrations: <a href="https://www.openpeeps.com" target="_blank" rel="noopener">Open Peeps</a> by Pablo Stanley',
};
