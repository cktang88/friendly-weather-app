import type { Outfit } from '../outfit';

/** Who the person is. Each art style turns the seed into its own hairstyle, outfit variant, etc. */
export interface Persona {
  seed: number;
  glasses: boolean;
}

export type StyleId = 'ink' | 'line' | 'flat' | 'photo';

export interface ArtStyle {
  id: StyleId;
  /** Returns the scene markup (an <svg>, or HTML for the photo style). */
  render(o: Outfit, persona: Persona, seed: number): string;
  /** Short attribution shown under the card (HTML). */
  credit(o: Outfit): string;
}

export function randomPersona(rand = Math.random): Persona {
  return { seed: Math.floor(rand() * 1_000_000), glasses: rand() < 0.3 };
}

/** Deterministic pick from a list using the persona seed (+ a salt per decision). */
export function pickFor<T>(items: readonly T[], seed: number, salt = 0): T {
  const h = Math.abs(Math.imul(seed ^ (salt * 0x9e3779b1), 0x85ebca6b) ^ (seed >>> 13));
  return items[h % items.length];
}
