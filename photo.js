'use strict';

/* GoalLine — player photos.
 * ESPN has almost no football headshots, so photos come from Wikipedia: the free-licensed
 * lead image of the player's article (Wikimedia Commons). A photo is only used when
 * Wikipedia describes the page as a footballer, so we never show the wrong person.
 *  1. look up names by exact title, up to 50 per request;
 *  2. for names that miss (e.g. shared names like "João Pedro"), search "name club footballer".
 * Results (including "no photo") are cached on the device for a week. Until a photo
 * arrives, or if there is none, the player's initials are shown. */

const PHOTO_CACHE_KEY = 'goalline.photos.v1';
const PHOTO_TTL = 7 * 24 * 3600 * 1000;
const WIKI_API = 'https://en.wikipedia.org/w/api.php';

const photos = {
  cache: (() => { try { return JSON.parse(localStorage.getItem(PHOTO_CACHE_KEY) || '{}'); } catch { return {}; } })(),
  queue: new Map(), // key -> { name, team }
  pending: new Set(),
  timer: null,
};

const photoKey = (name) => String(name || '').trim().toLowerCase();

function savePhotoCache() {
  try {
    const now = Date.now();
    for (const [k, v] of Object.entries(photos.cache)) if (now - v.t > PHOTO_TTL) delete photos.cache[k];
    localStorage.setItem(PHOTO_CACHE_KEY, JSON.stringify(photos.cache));
  } catch { /* storage full or blocked: photos still work, just not cached */ }
}

// Markup for a round player photo; initials show until (unless) a photo loads.
function playerPhotoHtml(name, team = '', cls = '') {
  const key = photoKey(name);
  const hit = photos.cache[key];
  const img = hit?.u ? `<img src="${esc(hit.u)}" alt="" loading="lazy">` : '';
  return `<span class="pphoto ${cls}${hit?.u ? ' has-img' : ''}" data-photo-name="${esc(name)}" data-photo-team="${esc(team)}" aria-hidden="true">
    <span class="pphoto-init">${esc(initials(name))}</span>${img}</span>`;
}

function isFootballer(page) {
  return !!page?.thumbnail?.source && /football|soccer/i.test(page.description || '');
}

async function wikiQuery(params) {
  const qs = new URLSearchParams({
    action: 'query', format: 'json', formatversion: '2', origin: '*', redirects: '1',
    prop: 'pageimages|description', piprop: 'thumbnail|name', pithumbsize: '240', pilicense: 'free', ...params,
  });
  const res = await fetch(`${WIKI_API}?${qs}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function setPhoto(key, page) {
  photos.cache[key] = page
    ? { u: page.thumbnail.source, f: page.pageimage || '', p: page.title || '', t: Date.now() }
    : { u: '', t: Date.now() };
  photos.pending.delete(key);
  document.querySelectorAll('.pphoto[data-photo-name]').forEach((el) => {
    if (photoKey(el.dataset.photoName) === key) applyPhoto(el);
  });
  document.querySelectorAll('[data-credit-name]').forEach((el) => {
    if (photoKey(el.dataset.creditName) === key) el.innerHTML = photoCreditHtml(el.dataset.creditName);
  });
}

function applyPhoto(el) {
  const hit = photos.cache[photoKey(el.dataset.photoName)];
  if (!hit?.u || el.classList.contains('has-img')) return;
  const img = document.createElement('img');
  img.alt = '';
  img.loading = 'lazy';
  img.src = hit.u;
  img.addEventListener('error', () => { img.remove(); el.classList.remove('has-img'); });
  el.appendChild(img);
  el.classList.add('has-img');
}

async function flushPhotoQueue() {
  photos.timer = null;
  const batch = [...photos.queue.entries()];
  photos.queue.clear();
  // 1) exact titles, 50 at a time
  const misses = [];
  for (let i = 0; i < batch.length; i += 50) {
    const chunk = batch.slice(i, i + 50);
    try {
      const data = await wikiQuery({ titles: chunk.map(([, v]) => v.name).join('|') });
      // map requested name -> final page title through normalisation and redirects
      const alias = new Map();
      for (const n of data.query?.normalized || []) alias.set(n.from, n.to);
      for (const r of data.query?.redirects || []) alias.set(r.from, r.to);
      const byTitle = new Map((data.query?.pages || []).map((p) => [p.title, p]));
      for (const [key, v] of chunk) {
        let title = v.name;
        for (let hop = 0; hop < 3 && alias.has(title); hop++) title = alias.get(title);
        const page = byTitle.get(title);
        if (isFootballer(page)) setPhoto(key, page);
        else misses.push([key, v]);
      }
    } catch {
      for (const [key] of chunk) photos.pending.delete(key); // try again another time
    }
  }
  // 2) search for the rest, a few at a time
  const worker = async () => {
    while (misses.length) {
      const [key, v] = misses.shift();
      try {
        const data = await wikiQuery({ generator: 'search', gsrsearch: `${v.name} ${v.team || ''} footballer`.trim(), gsrlimit: '3' });
        const pages = (data.query?.pages || []).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
        setPhoto(key, pages.find(isFootballer) || null);
      } catch {
        photos.pending.delete(key);
      }
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  savePhotoCache();
}

function requestPhoto(el) {
  const name = el.dataset.photoName;
  const key = photoKey(name);
  if (!key) return;
  if (photos.cache[key]) { applyPhoto(el); return; }
  if (photos.pending.has(key)) return;
  photos.pending.add(key);
  photos.queue.set(key, { name, team: el.dataset.photoTeam || '' });
  if (!photos.timer) photos.timer = setTimeout(flushPhotoQueue, 60);
}

// Any photo placeholder that appears on the page gets looked up automatically.
new MutationObserver((records) => {
  for (const r of records) {
    for (const n of r.addedNodes) {
      if (n.nodeType !== 1) continue;
      if (n.matches?.('.pphoto[data-photo-name]')) requestPhoto(n);
      n.querySelectorAll?.('.pphoto[data-photo-name]').forEach(requestPhoto);
    }
  }
}).observe(document.body, { childList: true, subtree: true });

// Credit line for the profile page (Wikimedia licences require attribution).
function photoCreditHtml(name) {
  const hit = photos.cache[photoKey(name)];
  if (!hit?.u || !hit.f) return '';
  return `<a class="photo-credit" href="https://en.wikipedia.org/wiki/File:${encodeURIComponent(hit.f)}" target="_blank" rel="noopener">${tr('photo.credit')}</a>`;
}
