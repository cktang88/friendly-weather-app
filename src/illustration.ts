import type { Outfit, Sky, Top } from './outfit';

/**
 * Builds an SVG scene: the day's sky behind a little person dressed for it.
 * Pure string building, so it's easy to render anywhere (and to test).
 */

type Pt = [number, number];

const SKIN = '#f3c9a6';
const SKIN_SHADE = '#e3b08c';
const HAIR = '#5b3a29';
const INK = '#3a2e2a';
const PANTS = '#3d5a80';
const SHORTS = '#c9a978';

interface TopStyle {
  color: string;
  shade: string;
  sleeve: 'short' | 'long';
  armWidth: number;
}

const TOP_STYLE: Record<Top, TopStyle> = {
  tshirt: { color: '#ffb84d', shade: '#f29a2e', sleeve: 'short', armWidth: 20 },
  longsleeve: { color: '#6cc4a1', shade: '#4fa883', sleeve: 'long', armWidth: 20 },
  sweater: { color: '#e86f68', shade: '#c9524c', sleeve: 'long', armWidth: 23 },
  lightJacket: { color: '#4f8fd8', shade: '#3a74b8', sleeve: 'long', armWidth: 23 },
  heavyJacket: { color: '#2f7f78', shade: '#22625c', sleeve: 'long', armWidth: 28 },
  parka: { color: '#d07a3c', shade: '#ad5f28', sleeve: 'long', armWidth: 30 },
};

const SKY_GRADIENT: Record<Sky, [string, string]> = {
  clear: ['#6ec3ff', '#d9f1ff'],
  partly: ['#86c8f2', '#e3f2fb'],
  cloudy: ['#a7b6c6', '#e1e7ee'],
  fog: ['#c3ccd5', '#eef1f4'],
  drizzle: ['#93a5b8', '#d3dce5'],
  rain: ['#7a8da2', '#bfcad6'],
  snow: ['#bfd0e2', '#f1f5fa'],
  storm: ['#4b5568', '#8590a3'],
};

/** Tiny seeded PRNG so raindrops don't jump around between renders. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 10_000) / 10_000;
  };
}

const pts = (p: Pt[]) => p.map(([x, y]) => `${x},${y}`).join(' ');

function lerp(a: Pt, b: Pt, t: number): Pt {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

// ───────────────────────── Sky ─────────────────────────

function cloud(x: number, y: number, scale: number, fill: string, cls = ''): string {
  return `<g class="cloud ${cls}" transform="translate(${x} ${y}) scale(${scale})">
    <ellipse cx="0" cy="12" rx="62" ry="22" fill="${fill}"/>
    <circle cx="-26" cy="0" r="26" fill="${fill}"/>
    <circle cx="8" cy="-12" r="34" fill="${fill}"/>
    <circle cx="38" cy="4" r="22" fill="${fill}"/>
  </g>`;
}

function sun(x: number, y: number, r: number): string {
  const rays = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    const x1 = Math.cos(a) * (r + 10);
    const y1 = Math.sin(a) * (r + 10);
    const x2 = Math.cos(a) * (r + 26);
    const y2 = Math.sin(a) * (r + 26);
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
  }).join('');
  return `<g transform="translate(${x} ${y})">
    <g class="sun-rays" stroke="#ffd447" stroke-width="7" stroke-linecap="round">${rays}</g>
    <circle r="${r}" fill="#ffd447"/>
    <circle r="${r - 8}" fill="#ffe27a"/>
    <circle cx="-8" cy="-2" r="3" fill="${INK}" opacity=".55"/>
    <circle cx="8" cy="-2" r="3" fill="${INK}" opacity=".55"/>
    <path d="M-8 8 Q0 15 8 8" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".55"/>
  </g>`;
}

function skyLayer(o: Outfit): string {
  const s = o.sky;
  const parts: string[] = [];
  if (s === 'clear') parts.push(sun(72, 74, 34));
  if (s === 'partly') {
    parts.push(sun(78, 70, 32));
    parts.push(cloud(96, 104, 0.75, '#ffffff', 'drift-slow'));
    parts.push(cloud(330, 60, 0.6, '#ffffff', 'drift'));
  }
  if (s === 'cloudy' || s === 'fog') {
    parts.push(cloud(90, 70, 1, '#f4f6f8', 'drift-slow'));
    parts.push(cloud(300, 55, 0.85, '#e7ebef', 'drift'));
    parts.push(cloud(340, 140, 0.6, '#ffffff', 'drift-slow'));
  }
  if (s === 'drizzle' || s === 'rain' || s === 'snow') {
    const c = s === 'snow' ? '#f2f5f9' : s === 'drizzle' ? '#c9d2dc' : '#9aa7b6';
    parts.push(cloud(85, 60, 1.05, c, 'drift-slow'));
    parts.push(cloud(310, 50, 0.95, c, 'drift'));
  }
  if (s === 'storm') {
    parts.push(cloud(85, 60, 1.1, '#5f6a7c', 'drift-slow'));
    parts.push(cloud(310, 50, 1, '#6c7789', 'drift'));
    parts.push(
      `<polygon class="bolt" points="${pts([
        [88, 92], [64, 150], [86, 150], [70, 200], [116, 132], [92, 132], [108, 92],
      ])}" fill="#ffe04d" stroke="#f5b700" stroke-width="3" stroke-linejoin="round"/>`,
    );
  }
  return parts.join('');
}

function precipitation(o: Outfit, seed: number): string {
  const r = rng(seed);
  if (o.sky === 'rain' || o.sky === 'storm' || o.sky === 'drizzle') {
    const n = o.sky === 'drizzle' ? 22 : 46;
    const len = o.sky === 'drizzle' ? 9 : 16;
    const slant = o.windy ? 8 : 2;
    const drops = Array.from({ length: n }, () => {
      const x = Math.round(r() * 420 - 10);
      const y = Math.round(r() * 420);
      const d = (r() * 1.2).toFixed(2);
      return `<line x1="${x}" y1="${y}" x2="${x - slant}" y2="${y + len}" style="animation-delay:-${d}s"/>`;
    }).join('');
    return `<g class="rain ${o.windy ? 'rain-windy' : ''}" stroke="#4f7bb0" stroke-width="3" stroke-linecap="round" opacity=".75">${drops}</g>`;
  }
  if (o.sky === 'snow') {
    const flakes = Array.from({ length: 40 }, () => {
      const x = Math.round(r() * 400);
      const y = Math.round(r() * 420);
      const rad = (2 + r() * 3.5).toFixed(1);
      const d = (r() * 6).toFixed(2);
      return `<circle cx="${x}" cy="${y}" r="${rad}" style="animation-delay:-${d}s"/>`;
    }).join('');
    return `<g class="snow" fill="#ffffff">${flakes}</g>`;
  }
  if (o.sky === 'fog') {
    return `<g class="fog" fill="#ffffff">
      <rect x="-40" y="230" width="300" height="26" rx="13" opacity=".55"/>
      <rect x="140" y="300" width="320" height="30" rx="15" opacity=".5"/>
      <rect x="-60" y="365" width="280" height="24" rx="12" opacity=".5"/>
    </g>`;
  }
  return '';
}

function windLayer(o: Outfit): string {
  if (!o.windy) return '';
  const lines = [
    'M-20 210 Q60 195 120 210 T250 205',
    'M60 330 Q140 315 200 330 T330 325',
    'M150 260 Q230 245 290 260 T420 255',
  ];
  const extra = o.veryWindy ? 'M-10 140 Q70 125 130 140 T260 135' : '';
  const leaves = `<g class="leaf" fill="#7cb342"><ellipse cx="0" cy="0" rx="7" ry="4"/></g>
    <g class="leaf leaf-2" fill="#e0a43a"><ellipse cx="0" cy="0" rx="7" ry="4"/></g>`;
  return `<g class="wind" stroke="#ffffff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85">
    ${[...lines, extra].filter(Boolean).map((d, i) => `<path d="${d}" style="animation-delay:-${i * 0.7}s"/>`).join('')}
  </g>${o.sky === 'snow' ? '' : leaves}`;
}

function ground(o: Outfit): string {
  const snowy = o.sky === 'snow' || o.feel === 'freezing';
  const fill = snowy ? '#f6f9fc' : o.sky === 'clear' || o.sky === 'partly' ? '#8fd16a' : '#79b55e';
  const edge = snowy ? '#dbe5ef' : '#67a24b';
  const puddles =
    o.sky === 'rain' || o.sky === 'storm'
      ? `<ellipse cx="95" cy="462" rx="38" ry="7" fill="#6f95c4" opacity=".7"/>
         <ellipse cx="318" cy="478" rx="30" ry="6" fill="#6f95c4" opacity=".7"/>`
      : '';
  const flowers =
    !snowy && (o.feel === 'warm' || o.feel === 'hot' || o.feel === 'mild')
      ? `<g><circle cx="60" cy="470" r="6" fill="#ff8fb1"/><circle cx="60" cy="470" r="2.5" fill="#ffe27a"/>
         <circle cx="345" cy="455" r="6" fill="#fff"/><circle cx="345" cy="455" r="2.5" fill="#ffd447"/>
         <circle cx="300" cy="492" r="5" fill="#ffb84d"/><circle cx="300" cy="492" r="2" fill="#fff"/></g>`
      : '';
  return `<path d="M0 438 Q100 418 200 432 T400 428 L400 520 L0 520 Z" fill="${fill}"/>
    <path d="M0 438 Q100 418 200 432 T400 428" stroke="${edge}" stroke-width="3" fill="none"/>
    ${puddles}${flowers}
    <ellipse cx="200" cy="436" rx="70" ry="9" fill="#000" opacity=".1"/>`;
}

// ───────────────────────── Person ─────────────────────────

const HEAD: Pt = [200, 150];
const L_SHOULDER: Pt = [167, 206];
const R_SHOULDER: Pt = [233, 206];

function arm(points: Pt[], style: TopStyle, outfit: Outfit, side: 'l' | 'r'): string {
  const w = style.armWidth;
  const [a, b] = points;
  const hand = points[points.length - 1];
  let sleeve: Pt[];
  if (style.sleeve === 'short') sleeve = [a, lerp(a, b, 0.5)];
  else sleeve = points.slice(0, -1).concat([lerp(points[points.length - 2], hand, 0.86)]);

  const handFill = outfit.mittens ? '#e35d6a' : SKIN;
  const cuff =
    outfit.top === 'sweater' || outfit.top === 'heavyJacket' || outfit.top === 'parka'
      ? `<circle cx="${sleeve[sleeve.length - 1][0]}" cy="${sleeve[sleeve.length - 1][1]}" r="${w / 2}" fill="${style.shade}"/>`
      : '';
  const fur =
    outfit.top === 'parka'
      ? `<circle cx="${sleeve[sleeve.length - 1][0]}" cy="${sleeve[sleeve.length - 1][1]}" r="${w / 2 + 1}" fill="#f3e7d3"/>`
      : '';
  return `<g class="arm arm-${side}">
    <polyline points="${pts(points)}" fill="none" stroke="${SKIN}" stroke-width="${w - 4}" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="${pts(sleeve)}" fill="none" stroke="${style.color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>
    ${cuff}${fur}
    <circle cx="${hand[0]}" cy="${hand[1]}" r="${outfit.mittens ? 13 : 10}" fill="${handFill}"/>
  </g>`;
}

function legs(o: Outfit): string {
  const top = o.top === 'parka' ? 340 : 296;
  const parts: string[] = [];
  for (const x of [184, 216]) {
    parts.push(`<line x1="${x}" y1="${top}" x2="${x}" y2="410" stroke="${SKIN}" stroke-width="22" stroke-linecap="round"/>`);
    const pantsEnd = o.shorts ? 345 : 408;
    parts.push(
      `<line x1="${x}" y1="${top - 4}" x2="${x}" y2="${pantsEnd}" stroke="${o.shorts ? SHORTS : PANTS}" stroke-width="${o.shorts ? 28 : 26}" stroke-linecap="${o.shorts ? 'butt' : 'round'}"/>`,
    );
  }
  if (o.shorts) parts.push(`<rect x="168" y="292" width="64" height="20" rx="6" fill="${SHORTS}"/>`);
  else if (o.top !== 'parka') parts.push(`<rect x="168" y="290" width="64" height="22" rx="8" fill="${PANTS}"/>`);
  return parts.join('');
}

function feet(o: Outfit): string {
  const out: string[] = [];
  for (const [x, dir] of [[184, -1], [216, 1]] as const) {
    if (o.rainBoots) {
      out.push(`<rect x="${x - 15}" y="378" width="30" height="42" rx="7" fill="#ffd23f"/>
        <ellipse cx="${x + dir * 6}" cy="420" rx="21" ry="9" fill="#f4bf1a"/>
        <rect x="${x - 15}" y="378" width="30" height="7" rx="3" fill="#f4bf1a"/>`);
    } else if (o.snowBoots) {
      out.push(`<rect x="${x - 16}" y="384" width="32" height="36" rx="8" fill="#8a5a3c"/>
        <ellipse cx="${x + dir * 6}" cy="420" rx="22" ry="10" fill="#6e4329"/>
        <rect x="${x - 18}" y="378" width="36" height="12" rx="6" fill="#f3e7d3"/>`);
    } else if (o.shorts) {
      out.push(`<ellipse cx="${x + dir * 6}" cy="418" rx="19" ry="9" fill="#ff6f61"/>
        <rect x="${x - 12}" y="404" width="24" height="12" rx="5" fill="#fff"/>`);
    } else {
      out.push(`<ellipse cx="${x + dir * 6}" cy="418" rx="19" ry="9" fill="#5a4636"/>`);
    }
  }
  return out.join('');
}

function torso(o: Outfit, style: TopStyle, id: string): string {
  const c = style.color;
  const sh = style.shade;
  switch (o.top) {
    case 'tshirt':
      return `<path d="M165 200 Q200 190 235 200 L240 300 Q200 308 160 300 Z" fill="${c}"/>
        <path d="M188 196 Q200 206 212 196" stroke="${sh}" stroke-width="4" fill="none" stroke-linecap="round"/>
        <polygon points="${pts(star(200, 248, 16, 7))}" fill="#fff" opacity=".9"/>`;
    case 'longsleeve':
      return `<clipPath id="${id}-ls"><path d="M165 200 Q200 190 235 200 L240 300 Q200 308 160 300 Z"/></clipPath>
        <path d="M165 200 Q200 190 235 200 L240 300 Q200 308 160 300 Z" fill="${c}"/>
        <g clip-path="url(#${id}-ls)" stroke="#fff" stroke-width="7" opacity=".55">
          <line x1="150" y1="228" x2="250" y2="228"/><line x1="150" y1="254" x2="250" y2="254"/><line x1="150" y1="280" x2="250" y2="280"/>
        </g>
        <path d="M188 196 Q200 206 212 196" stroke="${sh}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    case 'sweater':
      return `<path d="M163 200 Q200 189 237 200 L243 302 Q200 310 157 302 Z" fill="${c}"/>
        <path d="M158 290 Q200 298 242 290 L243 306 Q200 314 157 306 Z" fill="${sh}"/>
        <path d="M184 194 Q200 210 216 194" stroke="${sh}" stroke-width="9" fill="none" stroke-linecap="round"/>
        <polyline points="168,248 178,238 188,248 198,238 208,248 218,238 228,248 236,240" stroke="#fff" stroke-width="5" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
        <g stroke="${sh}" stroke-width="2" opacity=".6">${[166, 176, 186, 196, 206, 216, 226, 236].map((x) => `<line x1="${x}" y1="294" x2="${x}" y2="306"/>`).join('')}</g>`;
    case 'lightJacket':
      return `<path d="M166 200 Q200 192 234 200 L238 300 Q200 306 162 300 Z" fill="#f7f4ef"/>
        <path d="M164 200 Q180 194 192 196 L194 304 Q176 304 159 300 Z" fill="${c}"/>
        <path d="M236 200 Q220 194 208 196 L206 304 Q224 304 241 300 Z" fill="${c}"/>
        <path d="M180 196 L192 222 L190 196 Z M220 196 L208 222 L210 196 Z" fill="${sh}"/>
        <rect x="170" y="258" width="14" height="4" rx="2" fill="${sh}"/><rect x="216" y="258" width="14" height="4" rx="2" fill="${sh}"/>`;
    case 'heavyJacket':
      return `<path d="M160 200 Q200 188 240 200 L247 318 Q200 328 153 318 Z" fill="${c}"/>
        <g stroke="${sh}" stroke-width="3" fill="none" stroke-linecap="round">
          <path d="M158 232 Q200 240 242 232"/><path d="M156 262 Q200 270 244 262"/><path d="M154 292 Q200 300 246 292"/>
        </g>
        <line x1="200" y1="204" x2="200" y2="324" stroke="#cfd8dc" stroke-width="3"/>
        <path d="M176 196 Q200 186 224 196 L222 212 Q200 204 178 212 Z" fill="${sh}"/>`;
    case 'parka':
      return `<path d="M158 198 Q200 186 242 198 L256 360 Q200 372 144 360 Z" fill="${c}"/>
        <path d="M146 350 Q200 362 254 350 L256 364 Q200 376 144 364 Z" fill="#f3e7d3"/>
        <line x1="200" y1="210" x2="200" y2="362" stroke="${sh}" stroke-width="4"/>
        ${[236, 270, 304].map((y) => `<rect x="192" y="${y}" width="16" height="6" rx="3" fill="#6e4329"/>`).join('')}
        <rect x="160" y="300" width="26" height="22" rx="5" fill="${sh}"/><rect x="214" y="300" width="26" height="22" rx="5" fill="${sh}"/>`;
  }
}

function star(cx: number, cy: number, R: number, r: number): Pt[] {
  return Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? R : r;
    return [+(cx + Math.cos(a) * rad).toFixed(1), +(cy + Math.sin(a) * rad).toFixed(1)] as Pt;
  });
}

function head(o: Outfit, style: TopStyle): string {
  const [hx, hy] = HEAD;
  const parts: string[] = [];

  // Parka hood sits behind the head.
  if (o.hoodUp) parts.push(`<circle cx="${hx}" cy="${hy - 2}" r="54" fill="${style.color}"/>`);

  parts.push(`<rect x="191" y="178" width="18" height="24" rx="6" fill="${SKIN_SHADE}"/>`);
  parts.push(`<circle cx="${hx}" cy="${hy}" r="38" fill="${SKIN}"/>`);

  // Hair (hidden under hood; peeks out under beanie / hat).
  if (!o.hoodUp) {
    parts.push(`<path d="M162 152 Q156 104 200 106 Q246 104 238 152 Q232 126 206 124 Q196 136 176 132 Q166 138 162 152 Z" fill="${HAIR}"/>`);
    if (o.windy && !o.beanie && !o.sunHat)
      parts.push(`<path class="hair-flap" d="M232 128 Q256 118 266 126 Q252 128 240 140 Z" fill="${HAIR}"/>`);
  }

  // Face.
  if (o.sunglasses) {
    parts.push(`<g fill="${INK}"><rect x="174" y="142" width="22" height="15" rx="6"/><rect x="204" y="142" width="22" height="15" rx="6"/></g>
      <line x1="196" y1="147" x2="204" y2="147" stroke="${INK}" stroke-width="3"/>
      <rect x="178" y="145" width="6" height="3" rx="1.5" fill="#fff" opacity=".5"/>`);
  } else {
    parts.push(`<circle cx="186" cy="150" r="4.5" fill="${INK}"/><circle cx="214" cy="150" r="4.5" fill="${INK}"/>
      <circle cx="187.5" cy="148.5" r="1.5" fill="#fff"/><circle cx="215.5" cy="148.5" r="1.5" fill="#fff"/>`);
  }
  const cheek = o.feel === 'cold' || o.feel === 'freezing' ? 0.75 : 0.45;
  parts.push(`<circle cx="176" cy="164" r="7" fill="#ff8c94" opacity="${cheek}"/><circle cx="224" cy="164" r="7" fill="#ff8c94" opacity="${cheek}"/>`);
  parts.push(`<path d="M189 166 Q200 177 211 166" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`);

  if (o.hoodUp) {
    parts.push(`<circle cx="${hx}" cy="${hy - 2}" r="44" fill="none" stroke="#f3e7d3" stroke-width="13" stroke-dasharray="7 4" stroke-linecap="round"/>`);
  } else if (o.beanie) {
    parts.push(`<path d="M161 140 Q160 98 200 96 Q240 98 239 140 Z" fill="#e35d6a"/>
      <rect x="158" y="128" width="84" height="16" rx="8" fill="#c94452"/>
      <circle class="${o.windy ? 'pompom' : ''}" cx="200" cy="92" r="11" fill="#fff"/>`);
  } else if (o.sunHat) {
    parts.push(`<g class="${o.windy ? 'hat-wobble' : ''}">
      <ellipse cx="200" cy="124" rx="66" ry="13" fill="#f2d48f"/>
      <path d="M168 124 Q168 92 200 92 Q232 92 232 124 Z" fill="#f6dd9e"/>
      <rect x="168" y="114" width="64" height="9" fill="#ff7b6b"/></g>`);
  }
  return parts.join('');
}

function scarf(o: Outfit): string {
  if (!o.scarf) return '';
  const tail = o.windy
    ? `<path class="scarf-tail" d="M222 192 Q250 186 268 196 Q284 204 300 196 L302 210 Q284 220 266 212 Q248 204 224 208 Z" fill="#7e57c2"/>`
    : `<path d="M214 196 L228 196 L232 250 L216 252 Z" fill="#7e57c2"/>
       <g stroke="#b39ddb" stroke-width="3"><line x1="218" y1="252" x2="218" y2="260"/><line x1="224" y1="251" x2="224" y2="259"/><line x1="230" y1="250" x2="230" y2="258"/></g>`;
  return `<rect x="168" y="182" width="64" height="20" rx="10" fill="#7e57c2"/>
    <g stroke="#b39ddb" stroke-width="3"><line x1="182" y1="184" x2="182" y2="200"/><line x1="200" y1="184" x2="200" y2="200"/><line x1="218" y1="184" x2="218" y2="200"/></g>
    ${tail}`;
}

function umbrella(o: Outfit): string {
  // Held in the right hand; tilts into the wind.
  const tilt = o.veryWindy ? -18 : o.windy ? -9 : 0;
  const hx = 272;
  const hy = 232;
  const canopy = '#ff6f91';
  const stripe = '#ffd166';
  // Dome over the top, then scalloped edge back from right to left.
  let canopyPath = `M156 100 Q${hx} -18 388 100`;
  const n = 6;
  const step = (388 - 156) / n;
  for (let i = 1; i <= n; i++) {
    const x = 388 - i * step;
    canopyPath += ` Q${(x + step / 2).toFixed(1)} 84 ${x.toFixed(1)} 100`;
  }
  return `<g class="umbrella" transform="rotate(${tilt} ${hx} ${hy})">
    <line x1="${hx}" y1="54" x2="${hx}" y2="${hy + 14}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
    <path d="M${hx} ${hy + 14} q0 14 -12 14 q-10 0 -10 -10" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="${canopyPath} Z" fill="${canopy}"/>
    <path d="M${hx} 41 Q232 60 218 100 Q245 92 ${hx} 100 Q299 92 326 100 Q312 60 ${hx} 41 Z" fill="${stripe}"/>
    <circle cx="${hx}" cy="40" r="6" fill="${INK}"/>
  </g>`;
}

function person(o: Outfit, id: string): string {
  const style = TOP_STYLE[o.top];
  const leftArm: Pt[] = [L_SHOULDER, [150, 252], [142, 296]];
  const rightArm: Pt[] = o.umbrella
    ? [R_SHOULDER, [262, 258], [272, 232]]
    : [R_SHOULDER, [266, 196], [280, 156]]; // a friendly wave

  return `<g class="person ${o.umbrella ? '' : 'waving'}">
    ${legs(o)}
    ${feet(o)}
    ${arm(leftArm, style, o, 'l')}
    ${torso(o, style, id)}
    ${scarf(o)}
    ${head(o, style)}
    ${arm(rightArm, style, o, 'r')}
  </g>`;
}

let counter = 0;

export function renderScene(o: Outfit, seed = 7): string {
  const id = `wx${++counter}`;
  const [top, bottom] = SKY_GRADIENT[o.sky];
  return `<svg class="scene" viewBox="0 0 400 520" role="img" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="${id}-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/>
      </linearGradient>
    </defs>
    <rect width="400" height="520" fill="url(#${id}-sky)"/>
    ${skyLayer(o)}
    ${ground(o)}
    ${precipitation(o, seed)}
    ${person(o, id)}
    ${o.umbrella ? umbrella(o) : ''}
    ${windLayer(o)}
  </svg>`;
}
