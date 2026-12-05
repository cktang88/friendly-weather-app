import type { Outfit, Top } from '../outfit';
import { HEAD, STANDING, TORSO } from '../art/humaaans';
import { beanie, frame, palette, scarf, umbrella, type Pt } from '../scene';
import { pickFor, type ArtStyle, type Persona } from './types';

/**
 * Flat: Humaaans by Pablo Stanley (CC BY 4.0) — a flat-colour full figure
 * walking through a flat-colour landscape.
 */

type Head = keyof typeof HEAD;
type Torso = keyof typeof TORSO;
type Legs = keyof typeof STANDING;

// Humaaans draw in a 380 × 480 space (plus a 40,31 inner offset).
const SCALE = 2.15;
const TX = 95;
const TY = 205;
const at = (x: number, y: number): Pt => [TX + (x + 40) * SCALE, TY + (y + 31) * SCALE];

const NECK = at(158, 101);
const CROWN = at(156, 30);
/** Where each top's forward hand ends up (canvas space), measured from renders. */
const HANDS: Record<Torso, Pt> = {
  PointingForward: [742, 545],
  LongSleeve: [752, 573],
  TurtleNeck: [722, 722],
  Jacket2: [748, 573],
  Hoodie: [748, 573],
  TrenchCoat: [709, 667],
  Jacket: [709, 697],
};

const TORSOS: Record<Top, Torso[]> = {
  tshirt: ['PointingForward'],
  longsleeve: ['LongSleeve'],
  sweater: ['TurtleNeck'],
  lightJacket: ['Jacket2', 'Hoodie'],
  heavyJacket: ['TrenchCoat'],
  parka: ['Jacket'],
};
const HEADS = Object.keys(HEAD) as Head[];
const COVERED: Head[] = ['Hijab', 'Turban'];

function legsFor(o: Outfit, p: Persona): Legs {
  if (o.shorts) return pickFor(['Shorts', 'Skirt'] as const, p.seed, 3);
  if (o.top === 'parka' || o.top === 'heavyJacket' || o.umbrella) return pickFor(['SkinnyJeans', 'BaggyPants'] as const, p.seed, 3);
  return pickFor(['SkinnyJeans', 'BaggyPants', 'SweatPants'] as const, p.seed, 3);
}

/** Humaaans has no tee, so the lightest top is recoloured to a sunny mustard. */
function summery(svg: string): string {
  return svg.replaceAll('#1F28CF', '#F2B544').replaceAll('#2026A2', '#D9962B');
}

function person(o: Outfit, p: Persona, torso: Torso): string {
  const head = pickFor(HEADS, p.seed, 2);
  const legs = legsFor(o, p);
  return `<g class="person"><g transform="translate(${TX} ${TY}) scale(${SCALE})">
    <g fill-rule="evenodd"><g transform="translate(40 31)">
      <g transform="translate(82 0)">${HEAD[head]}</g>
      <g transform="translate(0 187)">${STANDING[legs]}</g>
      <g transform="translate(22 82)">${o.top === 'tshirt' ? summery(TORSO[torso]) : TORSO[torso]}</g>
    </g></g>
  </g></g>`;
}

export const style: ArtStyle = {
  id: 'flat',
  render(o, p, seed) {
    const pal = palette(o, 'flat');
    const covered = COVERED.includes(pickFor(HEADS, p.seed, 2));
    const torso = pickFor(TORSOS[o.top], p.seed, 1);
    let back = '';
    let front = '';
    if (o.umbrella) {
      const u = umbrella(o, pal, 'flat', { hand: HANDS[torso], lean: -12, reach: 640, span: 320 });
      back = u.back;
    }
    if (o.scarf) front += scarf(o, 'flat', NECK, 0.34);
    if (o.beanie && !covered) front += beanie('flat', CROWN[0], CROWN[1], 118);
    // Shadow under the feet.
    const shadow = `<ellipse cx="${at(150, 448)[0]}" cy="${at(150, 448)[1]}" rx="230" ry="22" fill="#000" opacity=".08"/>`;
    return frame(o, 'flat', seed, { back: shadow + back, person: person(o, p, torso), front, horizon: 860 }, pal);
  },
  credit: () => 'Illustrations: <a href="https://www.humaaans.com" target="_blank" rel="noopener">Humaaans</a> by Pablo Stanley (CC BY 4.0)',
};
