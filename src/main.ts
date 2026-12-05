import './style.css';
import { describe, outfitFor, summarizeDay, type Outfit, type Top, type Sky } from './outfit';
import { STYLES, isStyleId, loadStyle } from './styles';
import { randomPersona, type Persona, type StyleId } from './styles/types';
import { currentPosition, fetchForecast, searchPlaces, type Forecast, type Place } from './weather';

const app = document.querySelector<HTMLElement>('#app')!;
const PLACE_KEY = 'friendly-weather:place';
const PERSONA_KEY = 'friendly-weather:persona';
const STYLE_KEY = 'friendly-weather:style';

type Day = 'today' | 'tomorrow';

interface State {
  place: Place | null;
  forecast: Forecast | null;
  day: Day;
  persona: Persona;
  style: StyleId;
}

const state: State = { place: loadPlace(), forecast: null, day: 'today', persona: loadPersona(), style: loadStyleId() };

function loadStyleId(): StyleId {
  const s = localStorage.getItem(STYLE_KEY);
  return isStyleId(s) ? s : 'ink';
}

function loadPersona(): Persona {
  try {
    const p = JSON.parse(localStorage.getItem(PERSONA_KEY) ?? 'null') as Partial<Persona> | null;
    if (p && typeof p.seed === 'number') return { seed: p.seed, glasses: !!p.glasses };
  } catch {
    /* fall through */
  }
  const fresh = randomPersona();
  localStorage.setItem(PERSONA_KEY, JSON.stringify(fresh));
  return fresh;
}

function newPersona() {
  state.persona = randomPersona();
  localStorage.setItem(PERSONA_KEY, JSON.stringify(state.persona));
  render();
}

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
    <button class="btn primary" id="locate">Use my location</button>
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
  } catch (e) {
    console.error(e);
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
  clear: '#e4eef1',
  partly: '#e6edef',
  cloudy: '#e8eaea',
  fog: '#ecece6',
  drizzle: '#e2e7ea',
  rain: '#dde3e7',
  snow: '#edf1f3',
  storm: '#d5d9dd',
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

let renderToken = 0;

async function render() {
  const token = ++renderToken;
  const art = await loadStyle(state.style).catch(() => null);
  if (token !== renderToken) return; // a newer render started meanwhile
  if (!art) {
    state.style = 'ink';
    return render();
  }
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
      <button class="place" id="change" title="Change place">${esc(state.place!.name)}</button>
      <div class="tabs" role="tablist">
        <button role="tab" class="tab" aria-selected="${state.day === 'today'}" data-day="today">${todayDone ? 'Today (done)' : 'Today'}</button>
        <button role="tab" class="tab" aria-selected="${state.day === 'tomorrow'}" data-day="tomorrow">Tomorrow</button>
      </div>
    </header>
    <figure class="figure">
      ${art.render(outfit, state.persona, date.length + summary.wetHours)}
      ${state.style === 'photo' ? '' : '<button class="shuffle" id="shuffle" title="Show someone else">↻ someone else</button>'}
      <figcaption class="sr-only">Illustration of someone dressed for ${dayName}: ${esc(checklist(outfit).join(', '))}.</figcaption>
    </figure>
    <div class="styles" role="radiogroup" aria-label="Art style">
      ${STYLES.map((st) => `<button role="radio" class="style-chip" aria-checked="${st.id === state.style}" data-style="${st.id}" title="${st.hint}">${st.label}</button>`).join('')}
    </div>
    <h1 class="headline">${esc(copy.headline)}</h1>
    <ul class="details">${copy.details.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
    <ul class="wear" aria-label="What to wear">${checklist(outfit).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
    <p class="foot muted">Dressing for the daytime, morning till evening</p>
  </div>
  <p class="credit muted">${art.credit(outfit)}</p>`;

  document.querySelector('#change')!.addEventListener('click', () => showPicker());
  document.querySelector('#shuffle')?.addEventListener('click', newPersona);
  document.querySelectorAll<HTMLButtonElement>('.style-chip').forEach((b) =>
    b.addEventListener('click', () => {
      const id = b.dataset.style;
      if (!isStyleId(id) || id === state.style) return;
      state.style = id;
      localStorage.setItem(STYLE_KEY, id);
      render();
    }),
  );
  document.querySelectorAll<HTMLButtonElement>('.tab').forEach((b) =>
    b.addEventListener('click', () => {
      state.day = b.dataset.day as Day;
      render();
    }),
  );
}

// ───────────── Gallery (?gallery) — every outfit and sky at a glance ─────────────

async function renderGallery() {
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
  const params = new URLSearchParams(location.search);
  const only = params.get('style');
  const ids = isStyleId(only) ? [only] : STYLES.map((s) => s.id);
  const sections: string[] = [];
  for (const id of ids) {
    const art = await loadStyle(id);
    const figs = cases.map(([label, feels, code, wind], i) => {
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
      const persona = { seed: 1000 + i * 7919, glasses: i % 4 === 1 };
      return `<figure>${art.render(o, persona, 7)}<figcaption><b>${label}</b><br>${esc(describe(o).headline)}</figcaption></figure>`;
    });
    sections.push(`<h2 class="gallery-title">${STYLES.find((s) => s.id === id)!.label}</h2><div class="gallery">${figs.join('')}</div>`);
  }
  app.innerHTML = sections.join('');
}

if (new URLSearchParams(location.search).has('gallery')) renderGallery();
else if (state.place) load();
else showPicker();
