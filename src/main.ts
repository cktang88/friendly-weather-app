import './style.css';
import { describe, outfitFor, summarizeDay, type Outfit, type Top, type Sky } from './outfit';
import { renderScene } from './illustration';
import { currentPosition, fetchForecast, searchPlaces, type Forecast, type Place } from './weather';

const app = document.querySelector<HTMLElement>('#app')!;
const PLACE_KEY = 'friendly-weather:place';

type Day = 'today' | 'tomorrow';

interface State {
  place: Place | null;
  forecast: Forecast | null;
  day: Day;
}

const state: State = { place: loadPlace(), forecast: null, day: 'today' };

function loadPlace(): Place | null {
  try {
    const raw = localStorage.getItem(PLACE_KEY);
    return raw ? (JSON.parse(raw) as Place) : null;
  } catch {
    return null;
  }
}

function savePlace(p: Place) {
  localStorage.setItem(PLACE_KEY, JSON.stringify(p));
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

// ───────────── Screens ─────────────

function showLoading(message = 'Peeking outside…') {
  app.innerHTML = `<div class="card center">
    <div class="loader" aria-hidden="true"><span></span><span></span><span></span></div>
    <p class="muted">${esc(message)}</p>
  </div>`;
}

function showPicker(message?: string) {
  app.innerHTML = `<div class="card center picker">
    <h1>Where are you?</h1>
    ${message ? `<p class="muted">${esc(message)}</p>` : ''}
    <button class="btn primary" id="locate">📍 Use my location</button>
    <p class="muted or">or</p>
    <form id="search" class="search" autocomplete="off">
      <input id="q" type="search" placeholder="Type a town or city" aria-label="Town or city" required />
      <button class="btn" type="submit">Find</button>
    </form>
    <ul id="results" class="results"></ul>
  </div>`;

  document.querySelector('#locate')!.addEventListener('click', locate);
  const form = document.querySelector<HTMLFormElement>('#search')!;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const q = (document.querySelector<HTMLInputElement>('#q')!).value.trim();
    const list = document.querySelector<HTMLUListElement>('#results')!;
    if (!q) return;
    list.innerHTML = `<li class="muted">Looking…</li>`;
    try {
      const places = await searchPlaces(q);
      if (places.length === 0) {
        list.innerHTML = `<li class="muted">Hmm, couldn't find that one. Try another spelling?</li>`;
        return;
      }
      list.innerHTML = '';
      for (const p of places) {
        const li = document.createElement('li');
        const b = document.createElement('button');
        b.className = 'result';
        b.textContent = p.name;
        b.addEventListener('click', () => choose(p));
        li.append(b);
        list.append(li);
      }
    } catch {
      list.innerHTML = `<li class="muted">Couldn't search right now. Try again in a bit.</li>`;
    }
  });
}

async function locate() {
  showLoading('Finding you…');
  try {
    const p = await currentPosition();
    await choose(p);
  } catch {
    showPicker("I couldn't get your location. Type a town instead?");
  }
}

async function choose(p: Place) {
  state.place = p;
  savePlace(p);
  await load();
}

async function load() {
  if (!state.place) return showPicker();
  showLoading();
  try {
    state.forecast = await fetchForecast(state.place);
    // Once 8pm has passed, today's outfit isn't much use; jump to tomorrow.
    state.day = state.forecast.currentHour >= 20 ? 'tomorrow' : 'today';
    render();
  } catch {
    app.innerHTML = `<div class="card center">
      <h1>Oops!</h1>
      <p class="muted">The weather is playing hide and seek. Let's try again.</p>
      <button class="btn primary" id="retry">Try again</button>
      <button class="btn link" id="change">Pick a different place</button>
    </div>`;
    document.querySelector('#retry')!.addEventListener('click', load);
    document.querySelector('#change')!.addEventListener('click', () => showPicker());
  }
}

const SKY_TINT: Record<Sky, string> = {
  clear: '#cfeaff',
  partly: '#d9edf9',
  cloudy: '#dfe5ec',
  fog: '#e6eaee',
  drizzle: '#d6dee7',
  rain: '#cdd6e0',
  snow: '#eaf1f8',
  storm: '#b9c1ce',
};

const TOP_NAME: Record<Top, string> = {
  tshirt: 'T-shirt',
  longsleeve: 'Long sleeves',
  sweater: 'Sweater',
  lightJacket: 'Light jacket',
  heavyJacket: 'Warm coat',
  parka: 'Parka',
};

function checklist(o: Outfit): string[] {
  const items = [TOP_NAME[o.top], o.shorts ? 'Shorts' : 'Trousers'];
  if (o.umbrella) items.push('Umbrella');
  if (o.rainBoots) items.push('Rain boots');
  if (o.snowBoots) items.push('Warm boots');
  if (o.beanie) items.push('Hat');
  if (o.scarf) items.push('Scarf');
  if (o.mittens) items.push('Mittens');
  if (o.sunHat) items.push('Sun hat');
  if (o.sunglasses) items.push('Sunglasses');
  return items;
}

function render() {
  const f = state.forecast!;
  const date = state.day === 'today' ? f.today : f.tomorrow;
  const summary = summarizeDay(f.days.get(date) ?? []);
  if (!summary) {
    app.innerHTML = `<div class="card center"><p class="muted">No forecast for that day yet.</p></div>`;
    return;
  }
  const outfit = outfitFor(summary);
  const copy = describe(outfit, date.split('-').reduce((a, b) => a + Number(b), 0));
  document.body.style.setProperty('--tint', SKY_TINT[outfit.sky]);

  const dayName = state.day === 'today' ? 'today' : 'tomorrow';
  const todayDone = f.currentHour >= 20;

  app.innerHTML = `<div class="card">
    <header class="top">
      <button class="place" id="change" title="Change place">📍 ${esc(state.place!.name)}</button>
      <div class="tabs" role="tablist">
        <button role="tab" class="tab" aria-selected="${state.day === 'today'}" data-day="today">${todayDone ? 'Today (done)' : 'Today'}</button>
        <button role="tab" class="tab" aria-selected="${state.day === 'tomorrow'}" data-day="tomorrow">Tomorrow</button>
      </div>
    </header>
    <figure class="figure">
      ${renderScene(outfit, date.length + summary.wetHours)}
      <figcaption class="sr-only">Illustration of someone dressed for ${dayName}: ${esc(checklist(outfit).join(', '))}.</figcaption>
    </figure>
    <h1 class="headline">${esc(copy.headline)}</h1>
    <ul class="details">${copy.details.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
    <ul class="wear" aria-label="What to wear">${checklist(outfit).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
    <p class="foot muted">Dressing for the daytime, morning till evening</p>
  </div>`;

  document.querySelector('#change')!.addEventListener('click', () => showPicker());
  document.querySelectorAll<HTMLButtonElement>('.tab').forEach((b) =>
    b.addEventListener('click', () => {
      state.day = b.dataset.day as Day;
      render();
    }),
  );
}

// ───────────── Gallery (?gallery) — every outfit and sky at a glance ─────────────

function renderGallery() {
  const cases: Array<[string, number, number, number]> = [
    ['Hot & sunny', 32, 0, 5],
    ['Warm, partly cloudy', 23, 2, 10],
    ['Mild & sunny', 18, 0, 8],
    ['Cool & cloudy', 13, 3, 12],
    ['Chilly drizzle', 8, 53, 10],
    ['Chilly & windy', 7, 3, 40],
    ['Cold rain', 2, 63, 15],
    ['Freezing snow', -8, 73, 20],
    ['Warm thunderstorm', 24, 95, 30],
    ['Cool fog', 12, 45, 3],
    ['Cold & very windy', 0, 2, 55],
    ['Wet & warm', 22, 63, 10],
  ];
  app.innerHTML = `<div class="gallery">${cases
    .map(([label, feels, code, wind]) => {
      const wet = [53, 63, 95].includes(code) ? 4 : 0;
      const o = outfitFor({
        feelsLikeC: feels,
        weatherCode: code,
        windKmh: wind,
        gustKmh: wind * 1.4,
        wetHours: wet,
        snowHours: code === 73 ? 4 : 0,
        stormHours: code === 95 ? 2 : 0,
      });
      return `<figure>${renderScene(o)}<figcaption><b>${label}</b><br>${esc(describe(o).headline)}</figcaption></figure>`;
    })
    .join('')}</div>`;
}

if (new URLSearchParams(location.search).has('gallery')) renderGallery();
else if (state.place) load();
else showPicker();
