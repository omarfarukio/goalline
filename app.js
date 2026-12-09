'use strict';

/* GoalLine — live football scores.
 * Data comes from ESPN's public scoreboard feed (no API key, CORS enabled).
 * ESPN groups matches by its own (US) calendar day, so for the chosen local day
 * we fetch the day before, the day itself and the day after, then keep only the
 * matches whose kick-off falls on the chosen day in the viewer's time zone. */

const API = 'https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard';
const REFRESH_MS = 30_000;

// Big competitions float to the top of the list.
const LEAGUE_PRIORITY = [
  'world cup', 'champions league', 'premier league', 'laliga', 'serie a',
  'bundesliga', 'ligue 1', 'europa league', 'conference league', 'euro',
  'copa america', 'nations league', 'fa cup', 'copa del rey', 'eredivisie',
  'primeira liga', 'mls', 'saudi', 'efl championship',
];

const state = {
  date: startOfDay(new Date()),
  filter: 'all',
  query: '',
  league: 'all',
  matches: [],
  loaded: false,
  error: null,
  open: new Set(),
  lastScores: new Map(),
  lastPhase: new Map(),
  lastUpdated: null,
  timer: null,
  requestId: 0,
};

const $ = (sel) => document.querySelector(sel);
const els = {
  dates: $('#dates'),
  tabs: $('#tabs'),
  search: $('#search'),
  leagueSelect: $('#leagueSelect'),
  content: $('#content'),
  updated: $('#updated'),
  liveCount: $('#liveCount'),
  refreshBtn: $('#refreshBtn'),
  toasts: $('#toasts'),
};

/* ---------------- Utilities ---------------- */

function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function sameDay(a, b) { return startOfDay(a).getTime() === startOfDay(b).getTime(); }
function ymd(d) {
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function timeStr(d) { return d.toLocaleTimeString(uiLocale(), { hour: '2-digit', minute: '2-digit' }); }
function initials(name) {
  return String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}
function leaguePriority(name) {
  const n = name.toLowerCase();
  const i = LEAGUE_PRIORITY.findIndex((p) => n.includes(p));
  return i === -1 ? 999 : i;
}

/* ---------------- Data ---------------- */

function normalizeTeam(c) {
  const t = c.team || {};
  return {
    id: String(t.id ?? ''),
    name: t.displayName || t.name || 'TBD',
    short: t.shortDisplayName || t.displayName || 'TBD',
    abbr: t.abbreviation || '',
    logo: t.logo || '',
    score: c.score ?? '',
    winner: c.winner === true,
    shootout: c.shootoutScore,
    stats: Object.fromEntries((c.statistics || []).map((s) => [s.name, s.displayValue])),
  };
}

function normalize(ev) {
  const comp = (ev.competitions || [])[0] || {};
  const comps = comp.competitors || [];
  const home = comps.find((c) => c.homeAway === 'home') || comps[0] || {};
  const away = comps.find((c) => c.homeAway === 'away') || comps[1] || {};
  const st = comp.status || ev.status || {};
  const type = st.type || {};

  let phase = type.state || 'pre'; // pre | in | post
  if (/POSTPONED|CANCELED|CANCELLED|ABANDONED|SUSPENDED|FORFEIT/.test(type.name || '')) phase = 'off';

  const note = comp.altGameNote || '';
  const [leagueName, ...stageParts] = note.split(',');
  const leagueId = ((ev.uid || '').match(/l:(\d+)/) || [])[1] || leagueName;

  return {
    id: String(ev.id),
    date: new Date(ev.date),
    phase,
    statusName: type.name || '',
    clock: st.displayClock || '',
    shortDetail: type.shortDetail || type.detail || '',
    league: (leagueName || 'Other competitions').trim(),
    leagueKey: String(leagueId),
    stage: stageParts.join(',').trim(),
    home: normalizeTeam(home),
    away: normalizeTeam(away),
    events: (comp.details || []).map((d) => ({
      minute: d.clock?.displayValue || '',
      text: d.type?.text || '',
      teamId: String(d.team?.id ?? ''),
      goal: !!d.scoringPlay,
      red: !!d.redCard,
      yellow: !!d.yellowCard,
      pen: !!d.penaltyKick,
      og: !!d.ownGoal,
      shootout: !!d.shootout,
      player: d.athletesInvolved?.[0]?.displayName || '',
      playerId: String(d.athletesInvolved?.[0]?.id ?? ''),
    })),
    venue: [comp.venue?.fullName, comp.venue?.address?.city].filter(Boolean).join(', '),
    broadcast: [...new Set((comp.broadcasts || []).flatMap((b) => b.names || []))].join(', '),
    link: (ev.links || []).find((l) => (l.rel || []).includes('summary'))?.href || ev.links?.[0]?.href || '',
  };
}

async function fetchDay(d) {
  const res = await fetch(`${API}?dates=${ymd(d)}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  return json.events || [];
}

async function load({ silent = false } = {}) {
  const reqId = ++state.requestId;
  const day = state.date;
  els.refreshBtn.classList.add('spinning');
  if (!silent) { state.loaded = false; state.error = null; render(); }

  const results = await Promise.allSettled([-1, 0, 1].map((n) => fetchDay(addDays(day, n))));
  if (reqId !== state.requestId) return; // a newer request superseded this one
  els.refreshBtn.classList.remove('spinning');

  const ok = results.filter((r) => r.status === 'fulfilled');
  if (!ok.length) {
    state.error = results[0].reason?.message || tr('networkError');
    state.loaded = true;
    render();
    scheduleRefresh();
    return;
  }

  const byId = new Map();
  for (const r of ok) for (const ev of r.value) byId.set(String(ev.id), ev);
  const matches = [...byId.values()].map(normalize).filter((m) => sameDay(m.date, day));

  detectGoals(matches);
  state.matches = matches;
  state.error = null;
  state.loaded = true;
  state.lastUpdated = new Date();
  render();
  scheduleRefresh();
}

const hasFav = (m) => isFav(m.home.id) || isFav(m.away.id);
const scoreLine = (m) => `${m.home.name} ${m.home.score}–${m.away.score} ${m.away.name}`;

// Flash rows and show a toast when a live match's score changes between refreshes.
// For "My teams" matches also send a notification (goal, kick-off, full time).
function detectGoals(matches) {
  for (const m of matches) {
    const key = `${m.home.score}-${m.away.score}`;
    const prev = state.lastScores.get(m.id);
    const prevPhase = state.lastPhase.get(m.id);
    const mine = hasFav(m);
    // Only a real increase counts (blank → 0-0 at kick-off or a VAR-cancelled goal don't).
    const goals = (k) => String(k).split('-').reduce((s, n) => s + (parseInt(n, 10) || 0), 0);
    if (prev !== undefined && m.phase === 'in' && goals(key) > goals(prev)) {
      m.flash = true;
      toast(`<b>${mine ? '⭐ ' : ''}${tr('goal')}</b> ${esc(m.home.short)} ${esc(m.home.score)} – ${esc(m.away.score)} ${esc(m.away.short)}`);
      if (mine) {
        const last = [...m.events].reverse().find((e) => e.goal);
        notifyFav(`⚽ ${tr('goal')}`, scoreLine(m) + (last?.player ? `\n${last.player} ${last.minute}` : ''), `goal-${m.id}-${key}`);
      }
    }
    if (mine && prevPhase) {
      if (prevPhase === 'pre' && m.phase === 'in') notifyFav(tr('n.kickoff'), `${m.home.name} – ${m.away.name}`, `ko-${m.id}`);
      if (prevPhase === 'in' && m.phase === 'post') notifyFav(tr('n.ft'), scoreLine(m), `ft-${m.id}`);
    }
    state.lastScores.set(m.id, key);
    state.lastPhase.set(m.id, m.phase);
  }
}

// With alerts on, keep checking today's scores even in the background or on another
// page while one of "My teams" still has a match to play or in progress.
function watchingFavs() {
  return notifyOn() && sameDay(state.date, new Date()) &&
    state.matches.some((m) => hasFav(m) && (m.phase === 'pre' || m.phase === 'in'));
}

function scheduleRefresh() {
  clearTimeout(state.timer);
  const isToday = sameDay(state.date, new Date());
  const anyLive = state.matches.some((m) => m.phase === 'in');
  // Keep polling for today (matches may kick off) or whenever something is live.
  const onScores = !document.getElementById('view-scores').hidden;
  if (((isToday || anyLive || state.error) && !document.hidden && onScores) || watchingFavs()) {
    state.timer = setTimeout(() => load({ silent: true }), REFRESH_MS);
  }
}

/* ---------------- Rendering ---------------- */

function renderDates() {
  const today = startOfDay(new Date());
  let html = '';
  for (let i = -3; i <= 3; i++) {
    const d = addDays(today, i);
    const label = i === 0 ? tr('today') : i === -1 ? tr('yesterday') : i === 1 ? tr('tomorrow')
      : d.toLocaleDateString(uiLocale(), { weekday: 'short' });
    const day = d.toLocaleDateString(uiLocale(), { day: 'numeric', month: 'short' });
    const active = sameDay(d, state.date) ? ' active' : '';
    html += `<button class="date-btn${active}" data-offset="${i}"><span class="dow">${label}</span><span class="day">${day}</span></button>`;
  }
  els.dates.innerHTML = html;
}

function matchesFilter(m) {
  if (state.filter === 'live' && m.phase !== 'in') return false;
  if (state.filter === 'post' && m.phase !== 'post') return false;
  if (state.filter === 'pre' && m.phase !== 'pre') return false;
  if (state.filter === 'mine' && !hasFav(m)) return false;
  if (state.league !== 'all' && m.leagueKey !== state.league) return false;
  if (state.query) {
    const q = state.query.toLowerCase();
    const hay = `${m.home.name} ${m.away.name} ${m.league}`.toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

function renderCounts() {
  const base = state.matches.filter((m) =>
    (state.league === 'all' || m.leagueKey === state.league));
  const counts = {
    all: base.length,
    live: base.filter((m) => m.phase === 'in').length,
    post: base.filter((m) => m.phase === 'post').length,
    pre: base.filter((m) => m.phase === 'pre').length,
    mine: base.filter(hasFav).length,
  };
  els.tabs.querySelectorAll('.tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.filter === state.filter);
    t.querySelector('.count').textContent = state.loaded ? counts[t.dataset.filter] : '';
  });

  const liveTotal = state.matches.filter((m) => m.phase === 'in').length;
  els.liveCount.hidden = liveTotal === 0;
  document.getElementById('navLive').hidden = liveTotal === 0;
  els.liveCount.querySelector('b').textContent = liveTotal;

  if (state.lastUpdated) {
    els.updated.textContent = tr('updated', { time: timeStr(state.lastUpdated) });
  }
}

function renderLeagueOptions() {
  const leagues = new Map();
  for (const m of state.matches) leagues.set(m.leagueKey, m.league);
  const sorted = [...leagues].sort((a, b) =>
    leaguePriority(a[1]) - leaguePriority(b[1]) || a[1].localeCompare(b[1]));
  if (state.league !== 'all' && !leagues.has(state.league)) state.league = 'all';
  els.leagueSelect.innerHTML = `<option value="all">${tr('allLeagues', { n: leagues.size })}</option>` +
    sorted.map(([k, n]) => `<option value="${esc(k)}"${k === state.league ? ' selected' : ''}>${esc(n)}</option>`).join('');
}

function teamHtml(t, side, m) {
  let cls = `team ${side}`;
  if (m.phase === 'post' && (m.home.winner || m.away.winner)) cls += t.winner ? ' winner' : ' loser';
  const logo = t.logo
    ? `<img class="logo" src="${esc(t.logo)}" alt="" loading="lazy" data-initials="${esc(initials(t.name))}">`
    : `<span class="logo-fallback">${esc(initials(t.name))}</span>`;
  const mark = isFav(t.id) ? '<span class="fav-mark" aria-hidden="true">★</span>' : '';
  const name = `<span class="team-name" title="${esc(t.name)}">${esc(t.name)}</span>`;
  return `<div class="${cls}">${side === 'home' ? mark + name + logo : logo + name + mark}</div>`;
}

function statusHtml(m) {
  if (m.phase === 'in') {
    const label = m.statusName === 'STATUS_HALFTIME' ? tr('st.HT') : (m.clock || tr('st.LIVE'));
    return `<div class="status live"><span class="dot"></span>${esc(label)}</div>`;
  }
  if (m.phase === 'pre') return `<div class="status">${timeStr(m.date)}</div>`;
  if (m.phase === 'off') return `<div class="status">${esc(trStatus(m.shortDetail || 'Off'))}</div>`;
  return `<div class="status">${esc(trStatus(m.shortDetail || 'FT'))}</div>`;
}

function scoreHtml(m) {
  if (m.phase === 'pre' || m.phase === 'off' || m.home.score === '') {
    return `<div class="score pre">${m.phase === 'off' ? '–' : esc(tr('vs'))}</div>`;
  }
  const pens = m.home.shootout != null && m.away.shootout != null
    ? `<span class="pens">${esc(tr('pens', { h: m.home.shootout, a: m.away.shootout }))}</span>` : '';
  return `<div class="score ${m.phase === 'in' ? 'live' : ''}">${esc(m.home.score)} - ${esc(m.away.score)}${pens}</div>`;
}

function eventIcon(e) {
  if (e.goal) return '<span class="ico">⚽</span>';
  if (e.red) return '<span class="ico"><i class="card-ico red"></i></span>';
  if (e.yellow) return '<span class="ico"><i class="card-ico yellow"></i></span>';
  return '<span class="ico">•</span>';
}

function detailsHtml(m) {
  let html = `<a class="mc-open" href="#/match/${esc(m.id)}">${tr('mc.open')} →</a>
    <div class="follow-bar">${followBtnHtml(m.home)}${followBtnHtml(m.away)}</div>`;

  const evs = m.events.filter((e) => e.goal || e.red || e.yellow);
  if (evs.length) {
    html += '<ul class="timeline">' + evs.map((e) => {
      const tags = [e.pen && !e.shootout ? tr('ev.pen') : '', e.og ? tr('ev.og') : '', e.shootout ? tr('ev.shootout') : '']
        .filter(Boolean).map((tag) => ` <span class="note">(${esc(tag)})</span>`).join('');
      const body = `${eventIcon(e)} ${e.player ? playerLinkHtml(e.playerId, e.player) : esc(e.text)}${tags}`;
      const isHome = e.teamId === m.home.id;
      return `<li><span class="ev-home">${isHome ? body : ''}</span><span class="min">${esc(e.minute)}</span><span>${isHome ? '' : body}</span></li>`;
    }).join('') + '</ul>';
  } else if (m.phase !== 'pre') {
    html += `<p class="muted-note">${tr('noEvents')}</p>`;
  }

  const statDefs = [
    ['possessionPct', tr('s.possession'), '%'],
    ['totalShots', tr('s.shots'), ''],
    ['shotsOnTarget', tr('s.onTarget'), ''],
    ['wonCorners', tr('s.corners'), ''],
    ['foulsCommitted', tr('s.fouls'), ''],
  ];
  const rows = statDefs.filter(([k]) => m.home.stats[k] != null && m.away.stats[k] != null).map(([k, label, unit]) => {
    const h = parseFloat(m.home.stats[k]) || 0;
    const a = parseFloat(m.away.stats[k]) || 0;
    const total = h + a || 1;
    return `<div><div class="stat-head"><span>${esc(m.home.stats[k])}${unit}</span><span>${label}</span><span>${esc(m.away.stats[k])}${unit}</span></div>
      <div class="stat-bar"><i class="h" style="flex:${h / total}"></i><i class="a" style="flex:${a / total}"></i></div></div>`;
  });
  if (rows.length && m.phase !== 'pre') html += `<div class="stats">${rows.join('')}</div>`;

  const info = [
    `🗓 ${m.date.toLocaleString(uiLocale(), { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`,
    m.stage && `🏆 ${esc(m.stage)}`,
    m.venue && `🏟 ${esc(m.venue)}`,
    m.broadcast && `📺 ${esc(m.broadcast)}`,
    m.link && `<a href="${esc(m.link)}" target="_blank" rel="noopener">ESPN ↗</a>`,
  ].filter(Boolean);
  html += `<div class="info">${info.map((i) => `<span>${i}</span>`).join('')}</div>`;
  return html;
}

function crestHtml(t) {
  return t.logo
    ? `<img class="logo" src="${esc(t.logo)}" alt="" loading="lazy" data-initials="${esc(initials(t.name))}">`
    : `<span class="logo-fallback">${esc(initials(t.name))}</span>`;
}

// Phone layout: teams stacked on two lines, each with its own score on the right
// (the desktop layout puts home – score – away on one line). CSS shows one or the other.
function stackedTeamsHtml(m) {
  const showScore = !(m.phase === 'pre' || m.phase === 'off' || m.home.score === '');
  const decided = m.phase === 'post' && (m.home.winner || m.away.winner);
  const line = (t) => {
    const cls = decided ? (t.winner ? ' winner' : ' loser') : '';
    const pens = showScore && t.shootout != null ? `<small>(${esc(t.shootout)})</small>` : '';
    const mark = isFav(t.id) ? '<span class="fav-mark" aria-hidden="true">★</span>' : '';
    return `<div class="m-team${cls}">${crestHtml(t)}<span class="team-name">${esc(t.name)}</span>${mark}
      <span class="m-score${m.phase === 'in' ? ' live' : ''}">${pens}${showScore ? esc(t.score) : ''}</span></div>`;
  };
  return `<div class="m-teams">${line(m.home)}${line(m.away)}</div>`;
}

function matchHtml(m) {
  const open = state.open.has(m.id) ? ' open' : '';
  const flash = m.flash ? ' goal-flash' : '';
  const fav = hasFav(m) ? ' fav' : '';
  return `<div class="match${open}${flash}${fav}" data-id="${esc(m.id)}">
    <button class="match-row" aria-expanded="${!!open}">
      ${statusHtml(m)}
      ${teamHtml(m.home, 'home', m)}
      ${scoreHtml(m)}
      ${teamHtml(m.away, 'away', m)}
      ${stackedTeamsHtml(m)}
      <svg class="chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
    </button>
    <div class="details">${open ? detailsHtml(m) : ''}</div>
  </div>`;
}

function renderContent() {
  if (!state.loaded) {
    els.content.innerHTML = `<div class="league">${'<div class="skeleton"></div>'.repeat(6)}</div>`;
    return;
  }
  if (state.error && !state.matches.length) {
    els.content.innerHTML = `<div class="error"><span class="big">📡</span>${tr('err.scores', { err: esc(state.error) })}<br>${tr('err.check')}<br><button id="retry">${tr('retry')}</button></div>`;
    return;
  }

  const myBar = state.filter === 'mine' ? myTeamsBarHtml() : '';
  const list = state.matches.filter(matchesFilter);
  if (!list.length) {
    const msg = state.filter === 'live' ? tr('empty.live')
      : state.query ? tr('empty.search', { q: esc(state.query) })
      : state.filter === 'mine' ? (favList().length ? tr('fav.noMatches') : tr('fav.empty'))
      : tr('empty.day');
    const icon = state.filter === 'mine' ? '⭐' : '🥅';
    els.content.innerHTML = `${myBar}<div class="empty"><span class="big">${icon}</span>${msg}</div>`;
    return;
  }

  const groups = new Map();
  for (const m of list) {
    if (!groups.has(m.leagueKey)) groups.set(m.leagueKey, { name: m.league, matches: [] });
    groups.get(m.leagueKey).matches.push(m);
  }
  const phaseOrder = { in: 0, pre: 1, post: 2, off: 3 };
  const sorted = [...groups.values()].map((g) => {
    g.matches.sort((a, b) => a.date - b.date || a.home.name.localeCompare(b.home.name));
    g.live = g.matches.filter((m) => m.phase === 'in').length;
    g.fav = g.matches.some(hasFav);
    return g;
  }).sort((a, b) =>
    (b.fav - a.fav) ||
    (b.live > 0) - (a.live > 0) ||
    leaguePriority(a.name) - leaguePriority(b.name) ||
    a.name.localeCompare(b.name));

  // Within the "All" view, keep live games at the top of each league.
  if (state.filter === 'all') {
    for (const g of sorted) {
      g.matches.sort((a, b) => hasFav(b) - hasFav(a) || phaseOrder[a.phase] - phaseOrder[b.phase] || a.date - b.date);
    }
  }

  els.content.innerHTML = myBar + sorted.map((g) => `
    <section class="league">
      <div class="league-head">
        <span class="league-title">${esc(g.name)}</span>
        <span class="league-meta">
          ${g.live ? `<span class="live-tag"><span class="dot"></span>${tr('nLive', { n: g.live })}</span>` : ''}
          <span>${tr('nMatches', { n: g.matches.length })}</span>
        </span>
      </div>
      ${g.matches.map(matchHtml).join('')}
    </section>`).join('');

  for (const m of state.matches) delete m.flash;
}

// Followed teams as chips (tap the star to unfollow) plus the alerts switch.
function myTeamsBarHtml() {
  const favs = favList();
  if (!favs.length) return '';
  return `<div class="my-teams-bar">
    <div class="my-chips">${favs.map((t) =>
      `<span class="my-chip">${crestHtml(t)}${teamLinkHtml(t.id, t.name, 'team-name t-link')}${favStarHtml(t)}</span>`).join('')}</div>
    ${notifyBtnHtml()}
  </div>`;
}

// Desktop: competitions list beside the matches (hidden on phones, where the dropdown is used).
function renderSidebar() {
  const sb = document.getElementById('compSidebar');
  if (!state.loaded) { sb.innerHTML = `<div class="side-title">${tr('side.comps')}</div>` + '<div class="skeleton side-skel"></div>'.repeat(6); return; }
  const leagues = new Map();
  for (const m of state.matches) {
    const l = leagues.get(m.leagueKey) || { name: m.league, n: 0, live: 0 };
    l.n++; if (m.phase === 'in') l.live++;
    leagues.set(m.leagueKey, l);
  }
  const sorted = [...leagues].sort((a, b) =>
    (b[1].live > 0) - (a[1].live > 0) || leaguePriority(a[1].name) - leaguePriority(b[1].name) || a[1].name.localeCompare(b[1].name));
  const totalLive = state.matches.filter((m) => m.phase === 'in').length;
  const item = (key, name, n, live) => `<button class="side-item${state.league === key ? ' active' : ''}" data-league="${esc(key)}">
      <span class="side-name">${esc(name)}</span>
      ${live ? `<span class="side-live"><span class="dot"></span>${live}</span>` : ''}
      <span class="side-count">${n}</span>
    </button>`;
  const tables = typeof COMPETITIONS !== 'undefined'
    ? `<div class="side-title">${tr('side.tables')}</div>${COMPETITIONS.map((c) =>
      `<a class="side-item" href="#/leagues/${c.slug}/table"><span class="side-name">${esc(c.name)}</span><span class="side-count">›</span></a>`).join('')}`
    : '';
  const favs = favList();
  const mineToday = state.matches.filter(hasFav).length;
  const mySection = favs.length ? `<div class="side-title side-title-row"><span>★ ${tr('fav.title')}</span>
      <button class="side-link" data-mine="1">${tr('nMatches', { n: mineToday })}</button></div>
    ${favs.map((t) => `<div class="side-item fav-row">${crestHtml(t)}<a class="side-name t-link" href="${teamHref(t.id)}">${esc(t.name)}</a>${favStarHtml(t)}</div>`).join('')}
    <div class="side-notify">${notifyBtnHtml()}</div>` : '';
  sb.innerHTML = `${mySection}<div class="side-title">${tr('side.comps')} ·${state.date.toLocaleDateString(uiLocale(), { day: 'numeric', month: 'short' })}</div>
    ${item('all', tr('side.all'), state.matches.length, totalLive)}
    ${sorted.map(([k, l]) => item(k, l.name, l.n, l.live)).join('')}
    ${tables}`;
}

function render() {
  renderDates();
  renderLeagueOptions();
  renderCounts();
  renderSidebar();
  renderContent();
}

function toast(html) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = html;
  els.toasts.appendChild(el);
  setTimeout(() => el.remove(), 6000);
}

/* ---------------- Events ---------------- */

els.dates.addEventListener('click', (e) => {
  const btn = e.target.closest('.date-btn');
  if (!btn) return;
  state.date = addDays(startOfDay(new Date()), Number(btn.dataset.offset));
  state.open.clear();
  state.lastScores.clear();
  state.lastPhase.clear();
  state.matches = [];
  load();
});

els.tabs.addEventListener('click', (e) => {
  const tab = e.target.closest('.tab');
  if (!tab) return;
  state.filter = tab.dataset.filter;
  renderCounts();
  renderContent();
});

let searchTimer;
els.search.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { state.query = els.search.value.trim(); renderContent(); }, 150);
});

els.leagueSelect.addEventListener('change', () => {
  state.league = els.leagueSelect.value;
  renderCounts();
  renderSidebar();
  renderContent();
});

document.getElementById('compSidebar').addEventListener('click', (e) => {
  if (e.target.closest('[data-mine]')) {
    state.filter = 'mine';
    renderCounts();
    renderContent();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  const btn = e.target.closest('button.side-item');
  if (!btn) return;
  state.league = btn.dataset.league;
  els.leagueSelect.value = state.league;
  renderCounts();
  renderSidebar();
  renderContent();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

els.content.addEventListener('click', (e) => {
  if (e.target.id === 'retry') { load(); return; }
  const row = e.target.closest('.match-row');
  if (!row) return;
  const card = row.parentElement;
  const id = card.dataset.id;
  const m = state.matches.find((x) => x.id === id);
  if (state.open.has(id)) {
    state.open.delete(id);
    card.classList.remove('open');
  } else {
    state.open.add(id);
    card.querySelector('.details').innerHTML = detailsHtml(m);
    card.classList.add('open');
  }
  row.setAttribute('aria-expanded', state.open.has(id));
});

// Swap broken team logos for an initials badge.
document.addEventListener('error', (e) => {
  const img = e.target;
  if (img.tagName === 'IMG' && img.classList.contains('logo')) {
    const span = document.createElement('span');
    span.className = 'logo-fallback';
    span.textContent = img.dataset.initials || '?';
    img.replaceWith(span);
  }
}, true);

els.refreshBtn.addEventListener('click', () => {
  if (window.GoalLineViews?.current() === 'scores') load({ silent: true });
  else window.GoalLineViews?.refresh();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (!watchingFavs()) clearTimeout(state.timer); }
  else if (window.GoalLineViews?.current() === 'scores') load({ silent: true });
});

// Called by the router (leagues.js) when the scores view is shown or hidden.
window.GoalLineScores = {
  show() { if (state.loaded) load({ silent: true }); else load(); },
  hide() { clearTimeout(state.timer); },
};

// Redraw everything in the new language (no refetch needed).
window.addEventListener('langchange', () => render());

// Following/unfollowing a team: redraw highlights, counts and the My teams lists.
window.addEventListener('favchange', () => {
  renderCounts();
  renderSidebar();
  renderContent();
  scheduleRefresh();
});
