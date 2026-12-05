import type { Outfit, Sky } from './outfit';

/**
 * Shared weather scenery, used by every illustrated art style: sky, hills,
 * rain / snow / fog, wind, plus the props a character wears or holds
 * (umbrella, scarf, beanie). Two looks:
 *   - 'ink':  hand-drawn outlines with an offset, risograph-poster feel
 *   - 'flat': the same shapes as clean flat colour, no outlines
 *
 * Canvas: 1000 × 1250.
 */

export const INK = '#1f1d1a';
export const PAPER = '#fffdf8';
export const W = 1000;
export const H = 1250;

export type Look = 'ink' | 'flat';
export type Pt = [number, number];

// ───────────────────────── Palette ─────────────────────────

export interface Palette {
  bg: string;
  hill: string;
  hill2: string;
  accent: string;
}

export function palette(o: Outfit, look: Look): Palette {
  const hot = o.feel === 'hot';
  const ink: Record<Sky, Palette> = {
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
  // Flat look: slightly cleaner, more saturated sky to suit flat-colour figures.
  const flat: Record<Sky, Palette> = {
    clear: hot
      ? { bg: '#ffd9b0', hill: '#f7b58a', hill2: '#ee9d6c', accent: '#ff7a45' }
      : { bg: '#cfe8f6', hill: '#b6dcc1', hill2: '#9ccdaa', accent: '#ffc24b' },
    partly: { bg: '#d8ebf3', hill: '#bcdcc5', hill2: '#a3ceb0', accent: '#ffc24b' },
    cloudy: { bg: '#dde3e8', hill: '#c2d0c8', hill2: '#aebfb5', accent: '#eef1f3' },
    fog: { bg: '#e7e8e3', hill: '#d3d7cf', hill2: '#c4c9bf', accent: '#f4f4ef' },
    drizzle: { bg: '#c3d1dc', hill: '#a9c0b4', hill2: '#96b1a4', accent: '#ff6b6b' },
    rain: { bg: '#a9bccb', hill: '#93b0a3', hill2: '#7f9f92', accent: '#ff6b6b' },
    snow: { bg: '#e3edf4', hill: '#ffffff', hill2: '#eef3f6', accent: '#e9573f' },
    storm: { bg: '#5d6a7b', hill: '#4c5a63', hill2: '#424f58', accent: '#ffd24b' },
  };
  return (look === 'ink' ? ink : flat)[o.sky];
}

// ───────────────────────── Helpers ─────────────────────────

/** Tiny seeded PRNG so the scene is stable between renders. */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100_000) / 100_000;
  };
}

export const f = (n: number) => n.toFixed(1);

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

/** Draws a shape as ink (fill + offset outline + soft shadow) or flat (fill only). */
function shape(d: string, fill: string, look: Look, { shadow = true, stroke = 6 } = {}): string {
  if (look === 'flat') return `<path d="${d}" fill="${fill}"/>`;
  return `${shadow ? `<path d="${d}" fill="${INK}" opacity=".12" transform="translate(10 12)"/>` : ''}
    <path d="${d}" fill="${fill}"/>
    <path d="${d}" fill="none" stroke="${INK}" stroke-width="${stroke}" stroke-linejoin="round" stroke-linecap="round" transform="translate(-5 -4)"/>`;
}

// ───────────────────────── Sky ─────────────────────────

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

function cloud(x: number, y: number, w: number, h: number, fill: string, cls: string, look: Look): string {
  return `<g class="cloud ${cls}">${shape(cloudPath(x, y, w, h), fill, look)}</g>`;
}

function sunDisc(cx: number, cy: number, r: number, color: string, look: Look): string {
  const rayColor = look === 'ink' ? INK : color;
  const rays = `<g class="sun-rays" stroke="${rayColor}" stroke-width="${look === 'ink' ? 6 : 10}" stroke-linecap="round" fill="none" opacity="${look === 'ink' ? 1 : 0.7}">${Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    const r1 = r + 28;
    const r2 = r + (i % 2 ? 58 : 80);
    return `<line x1="${f(cx + Math.cos(a) * r1)}" y1="${f(cy + Math.sin(a) * r1)}" x2="${f(cx + Math.cos(a) * r2)}" y2="${f(cy + Math.sin(a) * r2)}"/>`;
  }).join('')}</g>`;
  if (look === 'flat') {
    return `<g class="sun">${rays}<circle cx="${cx}" cy="${cy}" r="${r + 18}" fill="${color}" opacity=".25"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/></g>`;
  }
  return `<g class="sun">
    ${rays}
    <path d="${wobblyCircle(cx, cy, r, 3)}" fill="${color}"/>
    <path d="${wobblyCircle(cx - 9, cy - 7, r, 11)}" fill="none" stroke="${INK}" stroke-width="6"/>
  </g>`;
}

export function skyLayer(o: Outfit, pal: Palette, look: Look): string {
  const parts: string[] = [];
  const c = (x: number, y: number, w: number, h: number, fill: string, cls: string) => cloud(x, y, w, h, fill, cls, look);
  switch (o.sky) {
    case 'clear':
      parts.push(sunDisc(300, 330, o.feel === 'hot' ? 200 : 165, pal.accent, look));
      break;
    case 'partly':
      parts.push(sunDisc(290, 300, 140, pal.accent, look));
      parts.push(c(70, 300, 260, 120, PAPER, 'drift-slow'));
      parts.push(c(700, 150, 210, 95, PAPER, 'drift'));
      break;
    case 'cloudy':
    case 'fog':
      parts.push(c(60, 170, 300, 130, '#f3f2ee', 'drift-slow'));
      parts.push(c(650, 110, 260, 115, PAPER, 'drift'));
      parts.push(c(720, 420, 180, 80, '#ecebe6', 'drift-slow'));
      break;
    case 'drizzle':
    case 'rain':
      parts.push(c(40, 120, 300, 135, o.sky === 'rain' ? '#d7dde2' : '#e6e9ec', 'drift-slow'));
      parts.push(c(690, 90, 250, 115, '#e1e5e8', 'drift'));
      break;
    case 'snow':
      parts.push(c(50, 130, 300, 130, PAPER, 'drift-slow'));
      parts.push(c(680, 100, 250, 115, PAPER, 'drift'));
      break;
    case 'storm': {
      parts.push(c(40, 110, 320, 140, '#8995a1', 'drift-slow'));
      parts.push(c(670, 80, 270, 125, '#7a8693', 'drift'));
      const bolt = '190,300 120,470 185,470 140,620 290,410 215,410 262,300';
      parts.push(`<g class="bolt">
        <polygon points="${bolt}" fill="${pal.accent}"/>
        ${look === 'ink' ? `<polygon points="${bolt}" fill="none" stroke="${INK}" stroke-width="6" stroke-linejoin="round" transform="translate(-6 -5)"/>` : ''}
      </g>`);
      break;
    }
  }
  return parts.join('');
}

export function hills(pal: Palette, look: Look, horizon = 930): string {
  const y = horizon;
  return `<path d="M0 ${y} C180 ${y - 70} 330 ${y - 30} 470 ${y} S800 ${y - 60} 1000 ${y - 25} L1000 ${H} L0 ${H} Z" fill="${pal.hill}"/>
    <path d="M0 ${y + 80} C220 ${y + 20} 420 ${y + 80} 600 ${y + 60} S880 ${y + 20} 1000 ${y + 55} L1000 ${H} L0 ${H} Z" fill="${pal.hill2}"/>
    ${look === 'ink' ? `<path d="M0 ${y} C180 ${y - 70} 330 ${y - 30} 470 ${y} S800 ${y - 60} 1000 ${y - 25}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" opacity=".8"/>` : ''}`;
}

export function precipitation(o: Outfit, seed: number, look: Look): string {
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
    const color = look === 'flat' ? '#ffffff' : o.sky === 'storm' ? PAPER : INK;
    const opacity = look === 'flat' ? 0.7 : o.sky === 'storm' ? 0.6 : 0.55;
    return `<g class="rain ${o.windy ? 'rain-windy' : ''}" stroke="${color}" stroke-width="5" stroke-linecap="round" opacity="${opacity}">${drops}</g>`;
  }
  if (o.sky === 'snow') {
    const flakes = Array.from({ length: 55 }, () => {
      const x = Math.round(rand() * W);
      const y = Math.round(rand() * H);
      const r = 6 + rand() * 9;
      const delay = (rand() * 7).toFixed(2);
      if (look === 'ink' && rand() < 0.35) {
        return `<g class="flake" style="animation-delay:-${delay}s" stroke="${INK}" stroke-width="3.5" stroke-linecap="round">
          <line x1="${x - r}" y1="${y}" x2="${x + r}" y2="${y}"/><line x1="${f(x - r / 2)}" y1="${f(y - r * 0.87)}" x2="${f(x + r / 2)}" y2="${f(y + r * 0.87)}"/><line x1="${f(x - r / 2)}" y1="${f(y + r * 0.87)}" x2="${f(x + r / 2)}" y2="${f(y - r * 0.87)}"/></g>`;
      }
      return look === 'ink'
        ? `<circle class="flake" cx="${x}" cy="${y}" r="${f(r * 0.7)}" fill="${PAPER}" stroke="${INK}" stroke-width="3" style="animation-delay:-${delay}s"/>`
        : `<circle class="flake" cx="${x}" cy="${y}" r="${f(r * 0.8)}" fill="#ffffff" opacity=".9" style="animation-delay:-${delay}s"/>`;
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

export function wind(o: Outfit, look: Look): string {
  if (!o.windy) return '';
  const gust = (d: string, delay: number) => `<path d="${d}" style="animation-delay:-${delay}s"/>`;
  const lines = [
    gust('M-20 620 C120 590 260 600 360 610 C430 618 450 560 410 545 C380 535 365 570 390 580', 0),
    gust('M560 520 C680 500 800 505 900 515 C960 522 975 470 940 458 C915 450 900 480 922 490', 1.1),
    gust('M600 860 C720 835 840 840 1020 850', 0.5),
  ];
  if (o.veryWindy) lines.push(gust('M-20 430 C100 405 220 410 330 420', 1.6));
  const stroke = look === 'ink' ? INK : '#ffffff';
  const leaf = (cls: string, color: string) =>
    look === 'ink'
      ? `<g class="leaf ${cls}"><path d="M0 0 C10 -16 32 -16 40 0 C32 16 10 16 0 0Z" fill="${color}" stroke="${INK}" stroke-width="4"/><line x1="0" y1="0" x2="36" y2="0" stroke="${INK}" stroke-width="3"/></g>`
      : `<g class="leaf ${cls}"><path d="M0 0 C10 -16 32 -16 40 0 C32 16 10 16 0 0Z" fill="${color}"/></g>`;
  return `<g class="wind" stroke="${stroke}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="${look === 'ink' ? 1 : 0.85}">${lines.join('')}</g>
    ${o.sky === 'snow' ? '' : leaf('leaf-1', '#e0a03a') + leaf('leaf-2', '#8fae5b')}`;
}

// ───────────────────────── Props ─────────────────────────

export interface UmbrellaOptions {
  /** Where the hand grips the handle, canvas space. */
  hand: Pt;
  /** Lean in degrees before wind is added (negative leans left). */
  lean: number;
  /** Distance from hand to canopy top. */
  reach: number;
  /** Canopy half-width. */
  span: number;
}

/**
 * Umbrella built upright around the hand, then rotated about it.
 * `back` (canopy + full pole) goes behind the character; `pole` is a short
 * stretch of pole that can be drawn in front of the body, just above the hand.
 */
export function umbrella(o: Outfit, pal: Palette, look: Look, opt: UmbrellaOptions): { back: string; pole: string; rotate: string } {
  const [hx, hy] = opt.hand;
  const tilt = opt.lean - (o.veryWindy ? 8 : o.windy ? 4 : 0);
  const rotate = `rotate(${tilt} ${hx} ${hy})`;
  const cx = hx;
  const top = hy - opt.reach;
  const rim = top + opt.span * 0.64;
  const left = cx - opt.span;
  const right = cx + opt.span;
  const n = 6;
  const step = (right - left) / n;
  const dip = opt.span * 0.105;

  let canopy = `M${left} ${rim} C${left + 40} ${top + 40} ${right - 40} ${top + 40} ${right} ${rim}`;
  for (let i = 1; i <= n; i++) {
    const x = right - i * step;
    canopy += ` Q${f(x + step / 2)} ${f(rim - dip)} ${f(x)} ${rim}`;
  }
  canopy += 'Z';
  const crown = top + opt.span * 0.13;
  const rib = (x: number) => `Q${f(cx + (x - cx) * 0.55)} ${f(top + opt.span * 0.22)} ${f(x)} ${f(rim - 6)}`;
  const ribs = Array.from({ length: n - 1 }, (_, i) => `M${cx} ${f(crown)} ${rib(left + (i + 1) * step)}`);
  const panels = [1, 3, 5].map((i) => {
    const x0 = left + (i - 1) * step;
    const x1 = left + i * step;
    const prev = i === 1 ? `L${left} ${rim}` : rib(x0);
    return `<path d="M${cx} ${f(crown)} ${prev} Q${f((x0 + x1) / 2)} ${f(rim - dip)} ${f(x1)} ${f(rim - 6)} Q${f(cx + (x1 - cx) * 0.55)} ${f(top + opt.span * 0.22)} ${cx} ${f(crown)}Z" fill="${INK}" opacity="${look === 'ink' ? 0.14 : 0.1}"/>`;
  });
  const poleColor = look === 'ink' ? INK : '#3b3a40';
  const poleWidth = look === 'ink' ? 12 : 9;

  const back = `<g class="umbrella"><g transform="${rotate}">
    ${look === 'ink' ? `<path d="${canopy}" fill="${INK}" opacity=".12" transform="translate(12 14)"/>` : ''}
    <path d="${canopy}" fill="${pal.accent}"/>
    ${panels.join('')}
    ${look === 'ink' ? `<path d="${canopy}" fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round" transform="translate(-6 -5)"/>` : ''}
    <path d="${ribs.join(' ')}" fill="none" stroke="${INK}" stroke-width="${look === 'ink' ? 4 : 2}" stroke-linecap="round" opacity="${look === 'ink' ? 1 : 0.25}"/>
    <circle cx="${cx}" cy="${top - 2}" r="${look === 'ink' ? 13 : 9}" fill="${poleColor}"/>
    <line x1="${cx}" y1="${rim - 10}" x2="${cx}" y2="${hy}" stroke="${poleColor}" stroke-width="${poleWidth}" stroke-linecap="round"/>
  </g></g>`;
  const pole = `<g transform="${rotate}"><line x1="${cx}" y1="${hy - 400}" x2="${cx}" y2="${hy - 30}" stroke="${poleColor}" stroke-width="${poleWidth}" stroke-linecap="round"/></g>`;
  return { back, pole, rotate };
}

/**
 * A knitted scarf wrapped at the neck, with a hanging (or, in wind, flying) tail.
 * `neck` is the centre of the neck, `scale` 1 suits a chest-up portrait.
 */
export function scarf(o: Outfit, look: Look, neck: Pt, scale = 1): string {
  const [x, y] = neck;
  const color = look === 'ink' ? '#c8553d' : '#e9573f';
  const s = (n: number) => f(n * scale);
  const sw = look === 'ink' ? `stroke="${INK}" stroke-width="${6 * Math.min(1, scale * 1.4)}" stroke-linejoin="round"` : '';
  const tail = o.windy
    ? `<path class="scarf-tail" d="M${x + +s(60)} ${y + +s(10)} C${x + +s(140)} ${y - +s(10)} ${x + +s(200)} ${y + +s(30)} ${x + +s(280)} ${y + +s(5)} L${x + +s(290)} ${y + +s(45)} C${x + +s(210)} ${y + +s(70)} ${x + +s(150)} ${y + +s(40)} ${x + +s(70)} ${y + +s(55)}Z" fill="${color}" ${sw}/>`
    : `<path d="M${x + +s(30)} ${y + +s(20)} C${x + +s(40)} ${y + +s(90)} ${x + +s(30)} ${y + +s(150)} ${x + +s(45)} ${y + +s(210)} L${x + +s(100)} ${y + +s(200)} C${x + +s(90)} ${y + +s(140)} ${x + +s(95)} ${y + +s(80)} ${x + +s(85)} ${y + +s(20)}Z" fill="${color}" ${sw}/>`;
  const ribs =
    look === 'ink'
      ? `<g stroke="${INK}" stroke-width="4" stroke-linecap="round" opacity=".7">
          <path d="M${x - +s(52)} ${y + +s(4)} l${s(6)} ${s(42)}"/><path d="M${x - +s(17)} ${y + +s(10)} l${s(3)} ${s(44)}"/><path d="M${x + +s(17)} ${y + +s(10)} l${s(-3)} ${s(44)}"/><path d="M${x + +s(52)} ${y + +s(4)} l${s(-6)} ${s(42)}"/>
        </g>`
      : `<g stroke="#000" stroke-width="${s(5)}" opacity=".12"><path d="M${x - +s(40)} ${y + +s(6)} v${s(40)}"/><path d="M${x} ${y + +s(12)} v${s(40)}"/><path d="M${x + +s(40)} ${y + +s(6)} v${s(40)}"/></g>`;
  return `<g class="scarf">
    <path d="M${x - +s(88)} ${y - +s(18)} C${x - +s(35)} ${y + +s(10)} ${x + +s(35)} ${y + +s(10)} ${x + +s(88)} ${y - +s(18)} L${x + +s(94)} ${y + +s(30)} C${x + +s(35)} ${y + +s(64)} ${x - +s(35)} ${y + +s(64)} ${x - +s(94)} ${y + +s(30)}Z" fill="${color}" ${sw}/>
    ${ribs}
    ${tail}
  </g>`;
}

/** A ribbed beanie with a pompom, sitting on a head whose crown is at `top` (centre x). */
export function beanie(look: Look, cx: number, top: number, width: number, color = look === 'ink' ? '#c8553d' : '#e9573f'): string {
  const w = width / 2;
  const h = width * 0.62;
  const band = width * 0.2;
  const sw = look === 'ink' ? `stroke="${INK}" stroke-width="${Math.max(3, width * 0.022)}" stroke-linejoin="round"` : '';
  const ribs = Array.from({ length: 9 }, (_, i) => {
    const x = cx - w * 0.92 + (i * (w * 1.84)) / 8;
    return `<line x1="${f(x)}" y1="${f(top + h - band + 4)}" x2="${f(x)}" y2="${f(top + h - 4)}"/>`;
  }).join('');
  return `<g class="beanie">
    <circle cx="${cx}" cy="${f(top - width * 0.06)}" r="${f(width * 0.11)}" fill="${look === 'ink' ? PAPER : '#ffffff'}" ${sw}/>
    <path d="M${f(cx - w * 0.95)} ${f(top + h - band)} C${f(cx - w * 0.95)} ${f(top - h * 0.05)} ${f(cx + w * 0.95)} ${f(top - h * 0.05)} ${f(cx + w * 0.95)} ${f(top + h - band)} Z" fill="${color}" ${sw}/>
    <rect x="${f(cx - w)}" y="${f(top + h - band)}" width="${f(w * 2)}" height="${f(band)}" rx="${f(band / 2)}" fill="${color}" ${sw}/>
    <g stroke="${look === 'ink' ? INK : '#000'}" stroke-width="${Math.max(2, width * 0.012)}" opacity="${look === 'ink' ? 0.6 : 0.15}">${ribs}</g>
  </g>`;
}

// ───────────────────────── Frame ─────────────────────────

let counter = 0;

export interface SceneLayers {
  /** Drawn after the sky/hills/rain, behind the character (e.g. umbrella canopy). */
  back?: string;
  /** The character. */
  person: string;
  /** Drawn over the character (scarf, hand on umbrella…). */
  front?: string;
  /** Override the hills' horizon height (full-body figures stand lower). */
  horizon?: number;
}

/** Wraps a character in the full weather scene and returns the SVG. */
export function frame(o: Outfit, look: Look, seed: number, layers: SceneLayers, pal = palette(o, look)): string {
  const id = `wx${++counter}`;
  const grain =
    look === 'ink'
      ? `<rect width="${W}" height="${H}" filter="url(#${id}-grain)" opacity=".22" style="mix-blend-mode:multiply" pointer-events="none"/>`
      : '';
  return `<svg class="scene scene-${look}" viewBox="0 0 ${W} ${H}" overflow="hidden" style="overflow:hidden" role="img" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id="${id}-grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/>
        <feColorMatrix values="0 0 0 0 0.12  0 0 0 0 0.11  0 0 0 0 0.1  0 0 0 .55 0"/>
        <feComposite in2="SourceGraphic" operator="in"/>
      </filter>
    </defs>
    <rect width="${W}" height="${H}" fill="${pal.bg}"/>
    ${skyLayer(o, pal, look)}
    ${hills(pal, look, layers.horizon)}
    ${precipitation(o, seed, look)}
    ${layers.back ?? ''}
    ${layers.person}
    ${layers.front ?? ''}
    ${wind(o, look)}
    ${grain}
  </svg>`;
}

/**
 * Ink-style fist gripping the umbrella handle at `hand`, with the wrist/sleeve
 * running out of the bottom of the frame. `rotate` should match the umbrella's.
 */
export function inkGrip(o: Outfit, hand: Pt, rotate: string, sleeve: 'bare' | 'light' | 'dark'): string {
  const [hx, hy] = hand;
  const fill = sleeve === 'dark' ? INK : PAPER;
  const wrist = `<path d="M${hx - 34} ${hy + 30} L${hx - 40} ${H + 40} L${hx + 44} ${H + 40} L${hx + 34} ${hy + 30} Z"
      fill="${fill}" stroke="${sleeve === 'dark' ? PAPER : INK}" stroke-width="6" stroke-linejoin="round"/>`;
  const fistFill = o.mittens ? '#c8553d' : PAPER;
  const fingers = o.mittens
    ? `<path d="M${hx - 30} ${hy + 30} h60" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`
    : `<g stroke="${INK}" stroke-width="5" stroke-linecap="round" fill="none">
        <path d="M${hx - 42} ${hy - 14} q16 4 26 -2"/><path d="M${hx - 42} ${hy + 10} q16 4 26 -2"/><path d="M${hx - 40} ${hy + 32} q14 3 22 -3"/>
      </g>`;
  return `<g class="umbrella-hand" transform="${rotate}">
    ${wrist}
    <rect x="${hx - 42}" y="${hy - 46}" width="84" height="92" rx="32" fill="${fistFill}" stroke="${INK}" stroke-width="7"/>
    ${fingers}
    <path d="M${hx - 20} ${hy - 40} C${hx + 10} ${hy - 58} ${hx + 46} ${hy - 40} ${hx + 40} ${hy - 12}" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
  </g>`;
}
