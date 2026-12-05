import type { Outfit } from '../outfit';
import { PHOTOS, type PhotoKey } from '../art/photos';
import { H, W, precipitation } from '../scene';
import type { ArtStyle } from './types';

/**
 * Photo: one real photo per kind of day, from Unsplash (hotlinked from the
 * Unsplash CDN as their API guidelines require), with the day's rain or snow
 * animated on top.
 */

export function photoKey(o: Outfit): PhotoKey {
  if (o.sky === 'snow') return 'snow';
  if (o.umbrella) return o.top === 'heavyJacket' || o.top === 'parka' || o.top === 'lightJacket' ? 'rainCold' : 'rainMild';
  if (o.feel === 'hot' || (o.sunglasses && o.top === 'tshirt')) return 'hot';
  return o.top;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export const style: ArtStyle = {
  id: 'photo',
  render(o, _p, seed) {
    const photo = PHOTOS[photoKey(o)];
    // Fog streaks look like smears over a photo, so only rain and snow fall on it.
    const overlay = o.sky === 'fog' ? '' : precipitation(o, seed, 'flat');
    return `<div class="scene scene-photo" style="background:${photo.color}">
      <img src="${esc(photo.src)}" alt="${esc(photo.alt)}" loading="eager" decoding="async" referrerpolicy="no-referrer"/>
      ${overlay ? `<svg class="photo-weather" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${overlay}</svg>` : ''}
    </div>`;
  },
  credit(o) {
    const photo = PHOTOS[photoKey(o)];
    return `Photo: <a href="${esc(photo.authorUrl)}" target="_blank" rel="noopener">${esc(photo.author)}</a> on <a href="https://unsplash.com/?utm_source=friendly_weather_app&utm_medium=referral" target="_blank" rel="noopener">Unsplash</a>`;
  },
};
