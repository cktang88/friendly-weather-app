import type { ArtStyle, StyleId } from './types';

export const STYLES: Array<{ id: StyleId; label: string; hint: string }> = [
  { id: 'ink', label: 'Ink', hint: 'Hand-drawn ink portrait' },
  { id: 'line', label: 'Line', hint: 'Minimal line drawing' },
  { id: 'flat', label: 'Flat', hint: 'Flat-colour full figure' },
  { id: 'photo', label: 'Photo', hint: 'Real photo' },
];

// Each style's artwork is a separate chunk, loaded only when picked.
const loaders: Record<StyleId, () => Promise<{ style: ArtStyle }>> = {
  ink: () => import('./ink'),
  line: () => import('./line'),
  flat: () => import('./flat'),
  photo: () => import('./photo'),
};

const cache = new Map<StyleId, ArtStyle>();

export function isStyleId(s: unknown): s is StyleId {
  return typeof s === 'string' && s in loaders;
}

export async function loadStyle(id: StyleId): Promise<ArtStyle> {
  const hit = cache.get(id);
  if (hit) return hit;
  const { style } = await loaders[id]();
  cache.set(id, style);
  return style;
}
