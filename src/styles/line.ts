import type { Outfit, Top } from '../outfit';
import { BASE, BODY, BROWS, EYES, GLASSES, HAIR, LIPS, NOSE, ROOT } from '../art/notionists';
import { beanie, frame, inkGrip, palette, scarf, umbrella, type Pt } from '../scene';
import { pickFor, type ArtStyle, type Persona } from './types';

/**
 * Line: Notionists by Zoish (CC0) — minimal black line portrait in the
 * ink-poster scene.
 */

// Notionists draw in a 1744 × 1744 space; place it as a chest-up portrait.
const SCALE = 0.62;
const TX = (1000 - 1744 * SCALE) / 2;
const TY = 1250 - 1744 * SCALE;
const at = (x: number, y: number): Pt => [TX + x * SCALE, TY + y * SCALE];

const NECK = at(850, 1105);
const CROWN = at(850, 300);
const HAND: Pt = [800, 1168];

const BODIES: Record<Top, string[]> = {
  tshirt: ['variant13', 'variant21', 'variant22', 'variant15'],
  longsleeve: ['variant25', 'variant19', 'variant20', 'variant14'],
  sweater: ['variant23', 'variant24', 'variant01', 'variant15'],
  lightJacket: ['variant16', 'variant18', 'variant17', 'variant05', 'variant07', 'variant09'],
  heavyJacket: ['variant08', 'variant10', 'variant06', 'variant04'],
  parka: ['variant08', 'variant02', 'variant06'],
};
const CLEAR_GLASSES = ['variant03', 'variant08'];
const SUNGLASSES = ['variant01', 'variant02', 'variant04', 'variant05', 'variant06', 'variant07', 'variant09', 'variant10'];
const DARK: string[] = ['variant02', 'variant04', 'variant06', 'variant08', 'variant10'];
// Everyday hairstyles; 'hat' (a cap) is kept for sunny days.
const HAIRS = Object.keys(HAIR).filter((h) => h !== 'hat');

function compose(picks: Record<string, string | null>): string {
  const groups: Record<string, Record<string, string>> = {
    base: BASE, body: BODY, hair: HAIR, eyes: EYES, lips: LIPS, nose: NOSE, brows: BROWS, glasses: GLASSES,
  };
  const fill = (tpl: string): string =>
    tpl.replace(/\{\{s:(\w+)\}\}/g, (_, g: string) => {
      const name = picks[g];
      return name && groups[g]?.[name] ? fill(groups[g][name]) : '';
    }).replace(/\{\{c:\w+\}\}/g, '#000');
  return fill(ROOT);
}

function person(o: Outfit, p: Persona, body: string): string {
  const happy = o.feel === 'warm' || o.feel === 'hot' || o.feel === 'mild';
  const hair = o.sunHat ? 'hat' : pickFor(HAIRS, p.seed, 2);
  const svg = compose({
    base: 'variant01',
    body,
    hair: o.beanie ? pickFor(['variant05', 'variant13', 'variant15', 'variant25'], p.seed, 2) : hair,
    eyes: pickFor(Object.keys(EYES), p.seed, 4),
    lips: pickFor(Object.keys(LIPS), p.seed + (happy ? 0 : 7), 5),
    nose: pickFor(Object.keys(NOSE), p.seed, 6),
    brows: pickFor(Object.keys(BROWS), p.seed, 7),
    glasses: o.sunglasses ? pickFor(SUNGLASSES, p.seed, 8) : p.glasses ? pickFor(CLEAR_GLASSES, p.seed, 8) : null,
  });
  return `<g class="person"><g transform="translate(${TX} ${TY}) scale(${SCALE})">${svg}</g></g>`;
}

export const style: ArtStyle = {
  id: 'line',
  render(o, p, seed) {
    const pal = palette(o, 'ink');
    const body = pickFor(BODIES[o.top], p.seed, 1);
    let back = '';
    let front = '';
    if (o.beanie) front += beanie('ink', CROWN[0], CROWN[1], 330);
    if (o.scarf) front += scarf(o, 'ink', NECK, 0.8);
    if (o.umbrella) {
      const u = umbrella(o, pal, 'ink', { hand: HAND, lean: -7, reach: 1115, span: 400 });
      back = u.back;
      front += u.pole + inkGrip(o, HAND, u.rotate, o.top === 'tshirt' ? 'bare' : DARK.includes(body) ? 'dark' : 'light');
    }
    return frame(o, 'ink', seed, { back, person: person(o, p, body), front }, pal);
  },
  credit: () => 'Illustrations: <a href="https://heyzoish.gumroad.com/l/notionists" target="_blank" rel="noopener">Notionists</a> by Zoish',
};
