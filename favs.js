'use strict';

/* GoalLine — favourite ("My teams") teams, saved on this device.
 * A team is stored as { id, name, logo } using ESPN's team id, which is the same
 * in scores, tables and stats. Changing the list fires a 'favchange' event. */

const FAV_KEY = 'goalline.favs';

const FAVS = {
  list: (() => {
    try {
      const v = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
      return Array.isArray(v) ? v.filter((t) => t && t.id) : [];
    } catch { return []; }
  })(),
};

function favList() { return FAVS.list; }
function isFav(id) { return FAVS.list.some((t) => t.id === String(id)); }

function toggleFav(team) {
  const id = String(team.id);
  const was = isFav(id);
  FAVS.list = was
    ? FAVS.list.filter((t) => t.id !== id)
    : [...FAVS.list, { id, name: team.name || '', logo: team.logo || '' }];
  localStorage.setItem(FAV_KEY, JSON.stringify(FAVS.list));

  // Update every star for this team already on screen.
  document.querySelectorAll(`[data-fav-id="${CSS.escape(id)}"]`).forEach((b) => syncFavButton(b));
  if (typeof toast === 'function') {
    toast(esc(tr(was ? 'fav.removed' : 'fav.added', { team: team.name })));
  }
  window.dispatchEvent(new CustomEvent('favchange'));
}

const STAR_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8z"/></svg>';

// Small star toggle (league tables, sidebar).
function favStarHtml(team) {
  const id = String(team.id);
  return `<button type="button" class="fav-btn" data-fav-id="${esc(id)}" data-fav-name="${esc(team.name)}" data-fav-logo="${esc(team.logo || '')}">${STAR_SVG}</button>`;
}

// Bigger "☆ Arsenal · Follow" button (match details).
function followBtnHtml(team) {
  const id = String(team.id);
  return `<button type="button" class="follow-btn" data-fav-id="${esc(id)}" data-fav-name="${esc(team.name)}" data-fav-logo="${esc(team.logo || '')}">
    ${STAR_SVG}<span class="follow-team">${esc(team.name)}</span><span class="follow-label"></span>
  </button>`;
}

function syncFavButton(b) {
  const on = isFav(b.dataset.favId);
  const name = b.dataset.favName;
  b.classList.toggle('on', on);
  b.setAttribute('aria-pressed', String(on));
  b.title = tr(on ? 'fav.remove' : 'fav.add', { team: name });
  b.setAttribute('aria-label', b.title);
  const label = b.querySelector('.follow-label');
  if (label) label.textContent = tr(on ? 'fav.following' : 'fav.follow');
}

// Any star rendered anywhere: set its state once it appears.
new MutationObserver((records) => {
  for (const r of records) {
    for (const n of r.addedNodes) {
      if (n.nodeType !== 1) continue;
      if (n.matches?.('[data-fav-id]')) syncFavButton(n);
      n.querySelectorAll?.('[data-fav-id]').forEach(syncFavButton);
    }
  }
}).observe(document.body, { childList: true, subtree: true });

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-fav-id]');
  if (!b) return;
  e.preventDefault();
  e.stopPropagation();
  toggleFav({ id: b.dataset.favId, name: b.dataset.favName, logo: b.dataset.favLogo });
}, true);

window.addEventListener('langchange', () => document.querySelectorAll('[data-fav-id]').forEach(syncFavButton));

/* ---------- Goal / kick-off / full-time alerts for My teams ----------
 * Uses the browser's notifications. They arrive while GoalLine is open, including
 * in a background tab on a computer; a phone stops apps that are closed, so alerts
 * there need GoalLine open (alerts with the app fully closed would need a server). */

const NOTIFY_KEY = 'goalline.notify';
const notifySupported = () => 'Notification' in window;
const notifyOn = () => notifySupported() && Notification.permission === 'granted' && localStorage.getItem(NOTIFY_KEY) === '1';

function notifyBtnHtml() {
  const on = notifyOn();
  return `<button type="button" class="notify-btn${on ? ' on' : ''}" data-notify-toggle aria-pressed="${on}">
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
    <span>${tr(on ? 'notify.on' : 'notify.off')}</span>
  </button>`;
}

async function toggleNotify() {
  if (!notifySupported()) { toast(esc(tr('notify.unsupported'))); return; }
  if (notifyOn()) {
    localStorage.setItem(NOTIFY_KEY, '0');
  } else {
    let perm = Notification.permission;
    if (perm === 'default') perm = await Notification.requestPermission();
    if (perm !== 'granted') { toast(esc(tr('notify.denied'))); return; }
    localStorage.setItem(NOTIFY_KEY, '1');
    toast(esc(tr('notify.hint')));
  }
  window.dispatchEvent(new CustomEvent('favchange'));
}

async function notifyFav(title, body, tag) {
  if (!notifyOn()) return;
  const opts = { body, tag, renotify: true, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: location.href.split('#')[0] + '#/scores' } };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) { await reg.showNotification(title, opts); return; }
  } catch { /* fall back below */ }
  try { new Notification(title, opts); } catch { /* not allowed here */ }
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-notify-toggle]')) return;
  e.preventDefault();
  e.stopPropagation();
  toggleNotify();
}, true);
