import type { Outfit, Sky, Top } from './outfit';
import { ACCESSORIES, BUST, FACE, HAIR, type AccessoriesName, type BustName, type FaceName, type HairName } from './art/peeps';

/**
 * Editorial-poster style scene: an Open Peeps character (hand-drawn ink, CC0)
 * dressed for the day, in front of a flat, print-like sky. The weather props
 * (sun, clouds, rain, umbrella, scarf…) are drawn here in the same ink style.
 *
 * Canvas: 1000 × 1250. The character is drawn in the Open Peeps 850 × 1200
 * space, scaled into the lower part of the canvas as a chest-up portrait.
 */

const INK = '#1f1d1a';
const PAPER = '#fffdf8';
const W = 1000;
const H = 1250;

// Where the character sits on the canvas.
const PERSON_X = 151;
const PERSON_Y = 268;
const PERSON_SCALE = 0.82;
/** Neck centre in canvas space (used for the scarf). */
const NECK: [number, number] = [497, 728];

// ───────────────────────── Character ─────────────────────────

export interface Persona {
  hair: HairName;
  glasses: AccessoriesName | null;
  /** Varies which shirt / sweater / jacket from a bracket gets picked. */
  style: number;
}

/** Everyday hairstyles (no hats) a persona can have. */
export const HAIRSTYLES = (Object.keys(HAIR) as HairName[]).filter((h) => h !== 'Beanie' && h !== 'HatHip');
/** Head coverings that stay on whatever the weather. */
const KEEP_HEADWEAR: HairName[] = ['Hijab', 'Turban'];

export function randomPersona(rand = Math.random): Persona {
  const glasses: Array<AccessoriesName | null> = [null, null, null, 'GlassRound', 'GlassButterfly'];
  return {
    hair: HAIRSTYLES[Math.floor(rand() * HAIRSTYLES.length)],
    glasses: glasses[Math.floor(rand() * glasses.length)],
    style: Math.floor(rand() * 1000),
  };
}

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

export function bodyFor(o: Outfit, persona: Persona): BustName {
  let options = BODIES[o.top];
  if (o.umbrella) options = options.filter((b) => !HANDS_BUSY.includes(b));
  return options[persona.style % options.length];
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
  if (KEEP_HEADWEAR.includes(p.hair)) return p.hair;
  if (o.beanie) return 'Beanie';
  if (o.sunHat) return 'HatHip';
  return p.hair;
}

function person(o: Outfit, p: Persona, body: BustName): string {
  const accessory = o.sunglasses ? 'SunglassWayfarer' : p.glasses;
  return `<g class="person"><g transform="translate(${PERSON_X} ${PERSON_Y}) scale(${PERSON_SCALE})">
    ${BUST[body]}
    <g transform="translate(225 0)">
      ${HAIR[hairFor(o, p)]}
      <g transform="translate(159 186)">${FACE[faceFor(o)]}</g>
      ${accessory ? `<g transform="translate(47 241)">${ACCESSORIES[accessory]}</g>` : ''}
    </g>
  </g></g>`;
}

// ───────────────────────── Palette ─────────────────────────

interface Palette {
  bg: string;
  hill: string;
  hill2: string;
  accent: string;
}

function palette(o: Outfit): Palette {
  const hot = o.feel === 'hot';
  const map: Record<Sky, Palette> = {
    clear: hot
      ? { bg: '#f6c7a1', hill: '#eaa77d', hill2: '#df9365', accent: '#e4683a' }
      : { bg: '#bcdbe9', hill: '#9fc7a8', hill2: '#86b592', accent: '#f0b43c' },
    partly: { bg: '#c7dce4', hill: '#a5c6ad', hill2: '#8db598', accent: '#f0b43c' },
    cloudy: { bg: '#ccd3d6', hill: '#aebdb3', hill2: '#9aada1', accent: '#d9dfe1' },
    fog: { bg: '#d9dad2', hill: '#c3c7bc', hill2: '#b4b9ad', accent: '#ecebe4' },
    drizzle: { bg: '#adbecb', hill: '#93ab9f', hill2: '#819b8f', accent: '#e2675a' },
    rain: { bg: '#90a7b9', hill: '#7d9a8e', hill2: '#6c8a7e', accent: '#e2675a' },
    snow: { bg: '#d8e4ec', hill: '#f4f6f6', hill2: '#e6ecef', accent: '#c8553d' },
    storm: { bg: '#4d5967', hill: '#3f4c54', hill2: '#36424a', accent: '#f2c14e' },
  };
  return map[o.sky];
}

// ───────────────────────── Helpers ─────────────────────────

/** Tiny seeded PRNG so the scene is stable between renders. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100_000) / 100_000;
  };
}

const f = (n: number) => n.toFixed(1);

/** A slightly wobbly circle path, for a hand-drawn feel. */
function wobblyCircle(cx: number, cy: number, r: number, seed: number, wobble = 0.03): string {
  const rand = rng(seed);
  const n = 14;
  const p = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 + (rand() - 0.5) * wobble * 2);
    return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
  });
  let d = `M${f((p[0][0] + p[n - 1][0]) / 2)} ${f((p[0][1] + p[n - 1][1]) / 2)}`;
  for (let i = 0; i < n; i++) {
    const c = p[i];
    const next = p[(i + 1) % n];
    d += ` Q${f(c[0])} ${f(c[1])} ${f((c[0] + next[0]) / 2)} ${f((c[1] + next[1]) / 2)}`;
  }
  return d + 'Z';
}

/** Cloud outline made of bumps along the top and a flat-ish bottom. */
function cloudPath(x: number, y: number, w: number, h: number): string {
  const r1 = h * 0.42;
  const r2 = h * 0.58;
  const r3 = h * 0.38;
  return `M${x} ${y + h}
    C${x - r1 * 0.9} ${y + h} ${x - r1 * 0.9} ${y + h - r1 * 1.3} ${x + w * 0.08} ${y + h - r1 * 1.05}
    C${x + w * 0.08} ${y + h - r1 * 2.3} ${x + w * 0.38} ${y + h - r1 * 2.4} ${x + w * 0.42} ${y + h - r1 * 1.6}
    C${x + w * 0.46} ${y + h - r2 * 2.9} ${x + w * 0.86} ${y + h - r2 * 2.8} ${x + w * 0.8} ${y + h - r2 * 1.35}
    C${x + w + r3 * 0.9} ${y + h - r3 * 2} ${x + w + r3 * 1.4} ${y + h} ${x + w} ${y + h}
    Z`;
}

function cloud(x: number, y: number, w: number, h: number, fill: string, cls: string): string {
  const d = cloudPath(x, y, w, h);
  return `<g class="cloud ${cls}">
    <path d="${d}" fill="${INK}" opacity=".12" transform="translate(10 12)"/>
    <path d="${d}" fill="${fill}"/>
    <path d="${d}" fill="none" stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" transform="translate(-5 -4)"/>
  </g>`;
}

// ───────────────────────── Sky ─────────────────────────

function sunDisc(cx: number, cy: number, r: number, color: string, rays: boolean): string {
  const rayLines = rays
    ? `<g class="sun-rays" stroke="${INK}" stroke-width="6" stroke-linecap="round" fill="none">${Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const r1 = r + 28;
        const r2 = r + (i % 2 ? 58 : 80);
        return `<line x1="${f(cx + Math.cos(a) * r1)}" y1="${f(cy + Math.sin(a) * r1)}" x2="${f(cx + Math.cos(a) * r2)}" y2="${f(cy + Math.sin(a) * r2)}"/>`;
      }).join('')}</g>`
    : '';
  return `<g class="sun">
    ${rayLines}
    <path d="${wobblyCircle(cx, cy, r, 3)}" fill="${color}"/>
    <path d="${wobblyCircle(cx - 9, cy - 7, r, 11)}" fill="none" stroke="${INK}" stroke-width="6"/>
  </g>`;
}

function skyLayer(o: Outfit, pal: Palette): string {
  const parts: string[] = [];
  switch (o.sky) {
    case 'clear':
      parts.push(sunDisc(300, 330, o.feel === 'hot' ? 200 : 165, pal.accent, true));
      break;
    case 'partly':
      parts.push(sunDisc(290, 300, 140, pal.accent, true));
      parts.push(cloud(70, 300, 260, 120, PAPER, 'drift-slow'));
      parts.push(cloud(700, 150, 210, 95, PAPER, 'drift'));
      break;
    case 'cloudy':
    case 'fog':
      parts.push(cloud(60, 170, 300, 130, '#f3f2ee', 'drift-slow'));
      parts.push(cloud(650, 110, 260, 115, PAPER, 'drift'));
      parts.push(cloud(720, 420, 180, 80, '#ecebe6', 'drift-slow'));
      break;
    case 'drizzle':
    case 'rain':
      parts.push(cloud(40, 120, 300, 135, o.sky === 'rain' ? '#d7dde2' : '#e6e9ec', 'drift-slow'));
      parts.push(cloud(690, 90, 250, 115, '#e1e5e8', 'drift'));
      break;
    case 'snow':
      parts.push(cloud(50, 130, 300, 130, PAPER, 'drift-slow'));
      parts.push(cloud(680, 100, 250, 115, PAPER, 'drift'));
      break;
    case 'storm':
      parts.push(cloud(40, 110, 320, 140, '#8995a1', 'drift-slow'));
      parts.push(cloud(670, 80, 270, 125, '#7a8693', 'drift'));
      parts.push(`<g class="bolt">
        <polygon points="190,300 120,470 185,470 140,620 290,410 215,410 262,300" fill="${pal.accent}"/>
        <polygon points="190,300 120,470 185,470 140,620 290,410 215,410 262,300" fill="none" stroke="${INK}" stroke-width="6" stroke-linejoin="round" transform="translate(-6 -5)"/>
      </g>`);
      break;
  }
  return parts.join('');
}

function hills(pal: Pal): string {
  return `<path d="M0 930 C180 860 330 900 470 930 S800 870 1000 905 L1000 ${H} L0 ${H} Z" fill="${pal.hill}"/>
    <path d="M0 1010 C220 950 420 1010 600 990 S880 950 1000 985 L1000 ${H} L0 ${H} Z" fill="${pal.hill2}"/>
    <path d="M0 930 C180 860 330 900 470 930 S800 870 1000 905" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" opacity=".8"/>`;
}
type Pal = Palette;

function precipitation(o: Outfit, seed: number): string {
  const rand = rng(seed);
  if (o.sky === 'rain' || o.sky === 'storm' || o.sky === 'drizzle') {
    const n = o.sky === 'drizzle' ? 40 : 80;
    const len = o.sky === 'drizzle' ? 22 : 42;
    const slant = o.windy ? 22 : 8;
    const drops = Array.from({ length: n }, () => {
      const x = Math.round(rand() * (W + 80) - 40);
      const y = Math.round(rand() * H);
      const l = len * (0.6 + rand() * 0.6);
      const k = l / len;
      return `<line x1="${x}" y1="${y}" x2="${f(x - slant * k)}" y2="${f(y + l)}" style="animation-delay:-${(rand() * 1.1).toFixed(2)}s"/>`;
    }).join('');
    return `<g class="rain ${o.windy ? 'rain-windy' : ''}" stroke="${o.sky === 'storm' ? PAPER : INK}" stroke-width="5" stroke-linecap="round" opacity="${o.sky === 'storm' ? 0.6 : 0.55}">${drops}</g>`;
  }
  if (o.sky === 'snow') {
    const flakes = Array.from({ length: 55 }, () => {
      const x = Math.round(rand() * W);
      const y = Math.round(rand() * H);
      const r = 6 + rand() * 9;
      const delay = (rand() * 7).toFixed(2);
      if (rand() < 0.35) {
        // asterisk flake
        return `<g class="flake" style="animation-delay:-${delay}s" stroke="${INK}" stroke-width="3.5" stroke-linecap="round">
          <line x1="${x - r}" y1="${y}" x2="${x + r}" y2="${y}"/><line x1="${f(x - r / 2)}" y1="${f(y - r * 0.87)}" x2="${f(x + r / 2)}" y2="${f(y + r * 0.87)}"/><line x1="${f(x - r / 2)}" y1="${f(y + r * 0.87)}" x2="${f(x + r / 2)}" y2="${f(y - r * 0.87)}"/></g>`;
      }
      return `<circle class="flake" cx="${x}" cy="${y}" r="${f(r * 0.7)}" fill="${PAPER}" stroke="${INK}" stroke-width="3" style="animation-delay:-${delay}s"/>`;
    }).join('');
    return `<g class="snow">${flakes}</g>`;
  }
  if (o.sky === 'fog') {
    return `<g class="fog" stroke="${PAPER}" stroke-linecap="round" fill="none" opacity=".75">
      <path d="M-40 560 q120 -26 240 0 t240 0 t240 0" stroke-width="34"/>
      <path d="M300 760 q120 -26 240 0 t240 0 t240 0" stroke-width="40"/>
      <path d="M-80 960 q120 -26 240 0 t240 0 t240 0" stroke-width="38"/>
      <path d="M380 1120 q120 -26 240 0 t240 0" stroke-width="34"/>
    </g>`;
  }
  return '';
}

function wind(o: Outfit): string {
  if (!o.windy) return '';
  const gust = (d: string, delay: number) =>
    `<path d="${d}" style="animation-delay:-${delay}s"/>`;
  const lines = [
    gust('M-20 620 C120 590 260 600 360 610 C430 618 450 560 410 545 C380 535 365 570 390 580', 0),
    gust('M560 520 C680 500 800 505 900 515 C960 522 975 470 940 458 C915 450 900 480 922 490', 1.1),
    gust('M600 860 C720 835 840 840 1020 850', 0.5),
  ];
  if (o.veryWindy) lines.push(gust('M-20 430 C100 405 220 410 330 420', 1.6));
  const leaf = (cls: string, color: string) =>
    `<g class="leaf ${cls}"><path d="M0 0 C10 -16 32 -16 40 0 C32 16 10 16 0 0Z" fill="${color}" stroke="${INK}" stroke-width="4"/><line x1="0" y1="0" x2="36" y2="0" stroke="${INK}" stroke-width="3"/></g>`;
  return `<g class="wind" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round">${lines.join('')}</g>
    ${o.sky === 'snow' ? '' : leaf('leaf-1', '#e0a03a') + leaf('leaf-2', '#8fae5b')}`;
}

// ───────────────────────── Props ─────────────────────────

/** Where the umbrella hand grips the handle, in canvas space. */
const HAND: [number, number] = [795, 1168];

/** Tops whose sleeves are dark ink (the rest are light, or bare arms for tees). */
const DARK_SLEEVES: BustName[] = ['PoloSweater', 'SweaterDots', 'Turtleneck', 'FurJacket'];

/**
 * The umbrella is held in the right hand in front of the chest and tilted
 * over the head. Built upright around the hand, then rotated about it.
 * Returns the canopy (drawn behind the head) and the shaft + wrist + fist
 * (drawn in front of the body) separately.
 */
function umbrella(o: Outfit, pal: Palette, body: BustName): { back: string; front: string } {
  const [hx, hy] = HAND;
  const tilt = o.veryWindy ? -15 : o.windy ? -11 : -7;
  const rotate = `rotate(${tilt} ${hx} ${hy})`;
  const cx = hx;
  const top = hy - 1115;
  const rim = top + 255;
  const left = cx - 400;
  const right = cx + 400;
  const n = 6;
  const step = (right - left) / n;

  // Canopy: dome + scalloped rim (right → left).
  let canopy = `M${left} ${rim} C${left + 40} ${top + 40} ${right - 40} ${top + 40} ${right} ${rim}`;
  for (let i = 1; i <= n; i++) {
    const x = right - i * step;
    canopy += ` Q${f(x + step / 2)} ${rim - 42} ${f(x)} ${rim}`;
  }
  canopy += 'Z';
  const rib = (x: number) => `Q${f(cx + (x - cx) * 0.55)} ${top + 90} ${f(x)} ${rim - 6}`;
  const ribs = Array.from({ length: n - 1 }, (_, i) => `M${cx} ${top + 52} ${rib(left + (i + 1) * step)}`);
  // Every other panel slightly darker.
  const panels = [1, 3, 5].map((i) => {
    const x0 = left + (i - 1) * step;
    const x1 = left + i * step;
    const prev = i === 1 ? `L${left} ${rim}` : rib(x0);
    return `<path d="M${cx} ${top + 52} ${prev} Q${f((x0 + x1) / 2)} ${rim - 42} ${f(x1)} ${rim - 6} Q${f(cx + (x1 - cx) * 0.55)} ${top + 90} ${cx} ${top + 52}Z" fill="${INK}" opacity=".14"/>`;
  });

  const back = `<g class="umbrella"><g transform="${rotate}">
    <path d="${canopy}" fill="${INK}" opacity=".12" transform="translate(12 14)"/>
    <path d="${canopy}" fill="${pal.accent}"/>
    ${panels.join('')}
    <path d="${canopy}" fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round" transform="translate(-6 -5)"/>
    <path d="${ribs.join(' ')}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
    <circle cx="${cx}" cy="${top - 2}" r="13" fill="${INK}"/>
    <line x1="${cx}" y1="${rim - 10}" x2="${cx}" y2="${hy}" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>
  </g></g>`;

  // Wrist / sleeve cuff below the fist, running out of the bottom of the frame.
  const bare = o.top === 'tshirt';
  const sleeve = bare ? PAPER : DARK_SLEEVES.includes(body) ? INK : PAPER;
  const wrist = `<g transform="${rotate}">
    <path d="M${hx - 34} ${hy + 30} L${hx - 40} ${H + 40} L${hx + 44} ${H + 40} L${hx + 34} ${hy + 30} Z"
      fill="${sleeve}" stroke="${sleeve === INK ? PAPER : INK}" stroke-width="6" stroke-linejoin="round"/>
  </g>`;

  // Fist wrapped around the handle (mittens when it's that cold).
  const fistFill = o.mittens ? '#c8553d' : PAPER;
  const fist = `<g transform="${rotate}">
    <rect x="${hx - 42}" y="${hy - 46}" width="84" height="92" rx="32" fill="${fistFill}" stroke="${INK}" stroke-width="7"/>
    ${o.mittens
      ? `<path d="M${hx - 30} ${hy + 30} h60" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`
      : `<g stroke="${INK}" stroke-width="5" stroke-linecap="round" fill="none">
          <path d="M${hx - 42} ${hy - 14} q16 4 26 -2"/><path d="M${hx - 42} ${hy + 10} q16 4 26 -2"/><path d="M${hx - 40} ${hy + 32} q14 3 22 -3"/>
        </g>`}
    <path d="M${hx - 20} ${hy - 40} C${hx + 10} ${hy - 58} ${hx + 46} ${hy - 40} ${hx + 40} ${hy - 12}" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
  </g>`;

  // Shaft from the canopy down into the fist, with the hooked handle peeking out below.
  const shaft = `<g transform="${rotate}">
    <line x1="${cx}" y1="${hy - 400}" x2="${cx}" y2="${hy - 40}" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>
  </g>`;

  return { back, front: `<g class="umbrella-hand">${shaft}${wrist}${fist}</g>` };
}

function scarf(o: Outfit): string {
  if (!o.scarf) return '';
  const [x, y] = NECK;
  const color = '#c8553d';
  const tail = o.windy
    ? `<path class="scarf-tail" d="M${x + 60} ${y + 10} C${x + 140} ${y - 10} ${x + 200} ${y + 30} ${x + 280} ${y + 5} L${x + 290} ${y + 45} C${x + 210} ${y + 70} ${x + 150} ${y + 40} ${x + 70} ${y + 55}Z"
        fill="${color}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`
    : `<path d="M${x + 30} ${y + 20} C${x + 40} ${y + 90} ${x + 30} ${y + 150} ${x + 45} ${y + 210} L${x + 100} ${y + 200} C${x + 90} ${y + 140} ${x + 95} ${y + 80} ${x + 85} ${y + 20}Z"
        fill="${color}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
       <g stroke="${INK}" stroke-width="4" stroke-linecap="round"><line x1="${x + 52}" y1="${y + 210}" x2="${x + 50}" y2="${y + 232}"/><line x1="${x + 70}" y1="${y + 207}" x2="${x + 70}" y2="${y + 229}"/><line x1="${x + 88}" y1="${y + 203}" x2="${x + 90}" y2="${y + 225}"/></g>`;
  return `<g class="scarf">
    <path d="M${x - 88} ${y - 18} C${x - 35} ${y + 10} ${x + 35} ${y + 10} ${x + 88} ${y - 18} L${x + 94} ${y + 30} C${x + 35} ${y + 64} ${x - 35} ${y + 64} ${x - 94} ${y + 30}Z"
      fill="${color}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
    <g stroke="${INK}" stroke-width="4" stroke-linecap="round" opacity=".7">
      <path d="M${x - 52} ${y + 4} l6 42"/><path d="M${x - 17} ${y + 10} l3 44"/><path d="M${x + 17} ${y + 10} l-3 44"/><path d="M${x + 52} ${y + 4} l-6 42"/>
    </g>
    ${tail}
  </g>`;
}

// ───────────────────────── Scene ─────────────────────────

let counter = 0;

export function renderScene(o: Outfit, persona: Persona, seed = 7): string {
  const id = `wx${++counter}`;
  const pal = palette(o);
  const body = bodyFor(o, persona);
  const brolly = o.umbrella ? umbrella(o, pal, body) : null;
  return `<svg class="scene" viewBox="0 0 ${W} ${H}" overflow="hidden" style="overflow:hidden" role="img" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id="${id}-grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/>
        <feColorMatrix values="0 0 0 0 0.12  0 0 0 0 0.11  0 0 0 0 0.1  0 0 0 .55 0"/>
        <feComposite in2="SourceGraphic" operator="in"/>
      </filter>
    </defs>
    <rect width="${W}" height="${H}" fill="${pal.bg}"/>
    ${skyLayer(o, pal)}
    ${hills(pal)}
    ${precipitation(o, seed)}
    ${brolly?.back ?? ''}
    ${person(o, persona, body)}
    ${scarf(o)}
    ${brolly?.front ?? ''}
    ${wind(o)}
    <rect width="${W}" height="${H}" filter="url(#${id}-grain)" opacity=".22" style="mix-blend-mode:multiply" pointer-events="none"/>
  </svg>`;
}
