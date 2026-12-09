'use strict';

/* GoalLine — Leagues (table, top scorers, assists, ratings) and Transfer news.
 * Shares helpers (esc, initials, timeStr) with app.js, which loads first. */

const TOP5 = [
  { slug: 'eng.1', name: 'Premier League', country: 'England', logoId: 23 },
  { slug: 'esp.1', name: 'LaLiga', country: 'Spain', logoId: 15 },
  { slug: 'ita.1', name: 'Serie A', country: 'Italy', logoId: 12 },
  { slug: 'ger.1', name: 'Bundesliga', country: 'Germany', logoId: 10 },
  { slug: 'fra.1', name: 'Ligue 1', country: 'France', logoId: 9 },
];
// Everything shown on the Leagues page. minApps = appearances needed to get a rating.
const COMPETITIONS = [
  ...TOP5.map((l) => ({ ...l, group: 'club', minApps: 5 })),
  { slug: 'uefa.champions', name: 'Champions League', country: 'Europe', logoId: 2, group: 'club', minApps: 3 },
  { slug: 'fifa.world', name: 'World Cup', country: '2026', logoId: 4, group: 'intl', minApps: 3 },
  { slug: 'uefa.nations', name: 'Nations League', country: 'Europe', logoId: 2395, group: 'intl', minApps: 3 },
  { slug: 'uefa.euro', name: 'Euro', country: '2024', logoId: 74, group: 'intl', minApps: 3 },
  { slug: 'conmebol.america', name: 'Copa América', country: '2024', logoId: 83, group: 'intl', minApps: 3 },
  { slug: 'caf.nations', name: 'AFCON', country: '2025', logoId: 76, group: 'intl', minApps: 3 },
];
const PICKER_GROUPS = [
  { id: 'club', label: 'grp.club' },
  { id: 'intl', label: 'grp.intl' },
];
const LEAGUE_TABS = [
  { id: 'table', label: 'lt.table' },
  { id: 'scorers', label: 'lt.scorers' },
  { id: 'assists', label: 'lt.assists' },
  { id: 'ratings', label: 'lt.ratings' },
];
const ESPN = 'https://site.api.espn.com/apis';
const CACHE_MS = 5 * 60_000;
// A story counts as transfer news if its headline matches the broad pattern,
// or its summary matches the strict one (summaries mention "move"/"deal" too loosely).
const TRANSFER_HEADLINE_RE = /transfer|rumou?r|\bloan|\bbid\b|release clause|\bsign(s|ed|ing)?\b|contract|\btarget|\bmove (to|for)\b|\bfee\b|\bexit\b|\bjoin(s|ed)? (from|on)\b|\bpursu/i;
const TRANSFER_SUMMARY_RE = /transfer|rumou?r|\bloan move|\bbid for|release clause/i;

const views = { current: null, token: 0 };
const cache = new Map();
const q = (sel) => document.querySelector(sel);

const ui = {
  nav: q('#mainnav'),
  viewScores: q('#view-scores'),
  viewLeagues: q('#view-leagues'),
  viewTransfers: q('#view-transfers'),
  picker: q('#leaguePicker'),
  leagueTabs: q('#leagueTabs'),
  leagueContent: q('#leagueContent'),
  newsTabs: q('#newsTabs'),
  newsLeagueTabs: q('#newsLeagueTabs'),
  newsContent: q('#newsContent'),
  updated: q('#updated'),
  refreshBtn: q('#refreshBtn'),
};

/* ---------------- Fetch with a small cache ---------------- */

async function getJSON(url, { force = false } = {}) {
  const hit = cache.get(url);
  if (!force && hit && Date.now() - hit.t < CACHE_MS) return hit.data;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  cache.set(url, { t: Date.now(), data });
  return data;
}

const urls = {
  standings: (slug) => `${ESPN}/v2/sports/soccer/${slug}/standings`,
  stats: (slug) => `${ESPN}/site/v2/sports/soccer/${slug}/statistics`,
  news: (slug) => `${ESPN}/site/v2/sports/soccer/${slug}/news?limit=50`,
};

function leagueLogo(l, size = 28) {
  return `<img class="logo" style="width:${size}px;height:${size}px" src="https://a.espncdn.com/i/leaguelogos/soccer/500/${l.logoId}.png" alt="" data-initials="${esc(initials(l.name))}">`;
}
function teamLogo(team) {
  const href = team?.logos?.[0]?.href || team?.logo || '';
  return href
    ? `<img class="logo" src="${esc(href)}" alt="" loading="lazy" data-initials="${esc(initials(team.displayName))}">`
    : `<span class="logo-fallback">${esc(initials(team?.displayName))}</span>`;
}
function loadingHtml(rows = 8) {
  return `<div class="league">${'<div class="skeleton"></div>'.repeat(rows)}</div>`;
}
function errorHtml(msg) {
  return `<div class="error"><span class="big">📡</span>${tr('err.load', { err: esc(msg) })}<br><button data-action="retry">${tr('retry')}</button></div>`;
}
function markUpdated() {
  ui.updated.textContent = tr('updated', { time: timeStr(new Date()) });
}
// "5 minutes ago", "hace 2 horas", "منذ يومين"… in the chosen language.
function timeAgo(date) {
  const s = Math.max(0, (Date.now() - date.getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(uiLocale(), { numeric: 'auto', style: 'short' });
  if (s < 60) return rtf.format(0, 'second');
  if (s < 3600) return rtf.format(-Math.floor(s / 60), 'minute');
  if (s < 86400) return rtf.format(-Math.floor(s / 3600), 'hour');
  if (s < 86400 * 7) return rtf.format(-Math.floor(s / 86400), 'day');
  return date.toLocaleDateString(uiLocale(), { day: 'numeric', month: 'short' });
}
// Country labels under competition names ("England" → "Inglaterra"); years pass through.
function countryLabel(c) {
  return STRINGS.en[`c.${c}`] ? tr(`c.${c}`) : c;
}

/* ---------------- Leagues view ---------------- */

function renderPicker(slug, tab) {
  ui.picker.innerHTML = PICKER_GROUPS.map((g) => `
    <div class="picker-group">
      <span class="picker-label">${tr(g.label)}</span>
      <div class="picker-row">${COMPETITIONS.filter((l) => l.group === g.id).map((l) => `
        <a class="league-chip${l.slug === slug ? ' active' : ''}" href="#/leagues/${l.slug}/${tab}">
          ${leagueLogo(l, 22)}<span><b>${esc(l.name)}</b><small>${esc(countryLabel(l.country))}</small></span>
        </a>`).join('')}
      </div>
    </div>`).join('');
  ui.leagueTabs.innerHTML = LEAGUE_TABS.map((t) =>
    `<a class="tab${t.id === tab ? ' active' : ''}" href="#/leagues/${slug}/${t.id}">${tr(t.label)}</a>`).join('');
}

async function showLeague(slug, tab, force = false) {
  const token = ++views.token;
  renderPicker(slug, tab);
  ui.leagueContent.innerHTML = loadingHtml();
  try {
    let html;
    if (tab === 'table') html = tableHtml(await getJSON(urls.standings(slug), { force }));
    else {
      const stats = await getJSON(urls.stats(slug), { force });
      html = tab === 'scorers' ? leadersHtml(stats, 'goals')
        : tab === 'assists' ? leadersHtml(stats, 'assists')
        : ratingsHtml(stats, COMPETITIONS.find((l) => l.slug === slug)?.minApps ?? 5);
    }
    if (token !== views.token) return;
    ui.leagueContent.innerHTML = html;
    markUpdated();
  } catch (err) {
    if (token !== views.token) return;
    ui.leagueContent.innerHTML = errorHtml(err.message);
  }
}

function stat(entry, name) {
  const s = (entry.stats || []).find((x) => x.name === name);
  return s ? (s.displayValue ?? String(s.value ?? '')) : '';
}

// Distinct colours per zone (ESPN's own are near-identical greens and sometimes malformed).
function zoneColor(note) {
  const d = note?.description || '';
  if (/relegation play/i.test(d)) return '#f59e0b';
  if (/relegat/i.test(d)) return '#ef4444';
  if (/champions league qual/i.test(d)) return '#93c5fd';
  if (/champions league/i.test(d)) return '#3b82f6';
  if (/europa/i.test(d)) return '#f97316';
  if (/conference/i.test(d)) return '#22c55e';
  // Cup / tournament zones
  if (/eliminated/i.test(d)) return '#ef4444';
  if (/unseeded/i.test(d)) return '#a78bfa';
  if (/seeded|best \d|best third|third-placed|playoff/i.test(d)) return '#93c5fd';
  if (/qualif|advance|promot/i.test(d)) return '#3b82f6';
  const hex = String(note?.color || '').replace(/^#+/, '');
  return /^[0-9a-f]{3,8}$/i.test(hex) ? `#${hex}` : 'transparent';
}

// Leagues have one table; tournaments (World Cup, Nations League…) have one per group.
function tableHtml(data) {
  const groups = (data.children || [])
    .map((g) => ({
      name: g.name,
      season: g.standings?.seasonDisplayName || '',
      entries: [...(g.standings?.entries || [])].sort((a, b) => Number(stat(a, 'rank')) - Number(stat(b, 'rank'))),
    }))
    .filter((g) => g.entries.length > 1);
  if (!groups.length) return `<div class="empty"><span class="big">📋</span>${tr('noTable')}</div>`;

  const zones = new Map();
  const legendHtml = () => {
    const items = [...zones].map(([d, c]) => `<span><i style="background:${esc(c)}"></i>${esc(d)}</span>`).join('');
    return items ? `<div class="legend">${items}</div>` : '';
  };

  if (groups.length === 1) {
    const g = groups[0];
    const body = groupTableHtml(g.entries, zones, false);
    return `<div class="league table-card">
      <div class="league-head"><span class="league-title">${esc(g.season || g.name || data.name)}${g.name && g.season && g.name !== g.season ? ` · ${esc(g.name)}` : ''}</span><span class="league-meta">${tr('nTeams', { n: g.entries.length })}</span></div>
      ${body}${legendHtml()}
    </div>`;
  }

  const cards = groups.map((g) => `<div class="league table-card">
      <div class="league-head"><span class="league-title">${esc(g.name)}</span><span class="league-meta">${tr('nTeams', { n: g.entries.length })}</span></div>
      ${groupTableHtml(g.entries, zones, true)}
    </div>`).join('');
  return `<div class="league table-card comp-head">
      <div class="league-head"><span class="league-title">${esc(groups[0].season || data.name)}</span><span class="league-meta">${tr('nGroups', { n: groups.length })}</span></div>
      ${legendHtml()}
    </div>
    <div class="groups-grid">${cards}</div>`;
}

function groupTableHtml(entries, zones, compact) {
  const extra = compact ? 'hide-all' : 'hide-sm';
  const rows = entries.map((e) => {
    const note = e.note;
    const color = note ? zoneColor(note) : 'transparent';
    if (note?.description) zones.set(note.description, color);
    const gd = stat(e, 'pointDifferential');
    const gdCls = gd.startsWith('+') && gd !== '+0' ? 'pos' : gd.startsWith('-') ? 'neg' : '';
    return `<tr style="--zone:${color}">
      <td class="pos-cell">${esc(stat(e, 'rank'))}</td>
      <td class="team-cell"><span class="team-inline">${favStarHtml({ id: e.team.id, name: e.team.displayName, logo: e.team.logos?.[0]?.href })}${teamLogo(e.team)}${teamLinkHtml(e.team.id, e.team.displayName, 'team-name t-link')}</span></td>
      <td>${esc(stat(e, 'gamesPlayed'))}</td>
      <td>${esc(stat(e, 'wins'))}</td>
      <td>${esc(stat(e, 'ties'))}</td>
      <td>${esc(stat(e, 'losses'))}</td>
      <td class="${extra}">${esc(stat(e, 'pointsFor'))}</td>
      <td class="${extra}">${esc(stat(e, 'pointsAgainst'))}</td>
      <td class="gd ${gdCls}">${esc(gd)}</td>
      <td class="pts">${esc(stat(e, 'points'))}</td>
      <td class="tm-cell"><a class="tm-mini" href="${esc(transfermarktSearch(e.team.displayName))}" target="_blank" rel="noopener" title="${esc(tr('t.squadValue'))}: ${esc(e.team.displayName)}" aria-label="${esc(tr('t.squadValue'))}: ${esc(e.team.displayName)}">💶</a></td>
    </tr>`;
  }).join('');

  return `<div class="table-scroll"><table class="standings">
      <thead><tr><th>#</th><th class="team-cell">${tr('h.team')}</th><th title="${tr('h.played')}">${tr('h.p')}</th><th title="${tr('h.won')}">${tr('h.w')}</th><th title="${tr('h.drawn')}">${tr('h.d')}</th><th title="${tr('h.lost')}">${tr('h.l')}</th><th class="${extra}" title="${tr('h.goalsFor')}">${tr('h.gf')}</th><th class="${extra}" title="${tr('h.goalsAgainst')}">${tr('h.ga')}</th><th title="${tr('h.goalDiff')}">${tr('h.gd')}</th><th title="${tr('h.points')}">${tr('h.pts')}</th><th class="tm-cell" title="${tr('t.squadValue')}">💶</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
}

function athleteStat(a, name) {
  return Number((a.statistics || []).find((s) => s.name === name)?.value || 0);
}
function playerCell(a) {
  // Opens GoalLine's own player profile (career, stats) instead of ESPN.
  const name = playerLinkHtml(a.id, a.displayName, '');
  return `<div class="player-row">
    <a href="${playerHref(a.id)}" class="player-face" tabindex="-1">${playerPhotoHtml(a.displayName, a.team?.displayName || '')}</a>
    <div class="player"><span class="player-name">${name}</span>
    <span class="player-team">${teamLogo(a.team)}${teamLinkHtml(a.team?.id, a.team?.displayName || '')}</span></div>
  </div>`;
}

function leadersHtml(data, kind) {
  const cat = (data.stats || []).find((s) => s.name === (kind === 'goals' ? 'goalsLeaders' : 'assistsLeaders'));
  const leaders = (cat?.leaders || []).slice(0, 30);
  if (!leaders.length) return `<div class="empty"><span class="big">🥅</span>${tr('noStats')}</div>`;
  const label = kind === 'goals' ? tr('goals') : tr('assists');
  let lastVal = null; let rank = 0;
  const rows = leaders.map((l, i) => {
    if (l.value !== lastVal) { rank = i + 1; lastVal = l.value; }
    const apps = athleteStat(l.athlete, 'appearances');
    const per = apps ? (l.value / apps).toFixed(2) : '–';
    const max = leaders[0].value || 1;
    return `<tr>
      <td class="pos-cell">${rank}</td>
      <td>${playerCell(l.athlete)}</td>
      <td>${apps || '–'}</td>
      <td class="hide-sm">${per}</td>
      <td class="pts"><span class="bar-num"><i style="width:${(l.value / max) * 100}%"></i>${l.value}</span></td>
    </tr>`;
  }).join('');
  return `<div class="league table-card">
    <div class="league-head"><span class="league-title">${label} — ${esc(data.season?.displayName || '')}</span><span class="league-meta">${tr('topN', { n: leaders.length })}</span></div>
    <div class="table-scroll"><table class="standings leaders">
      <thead><tr><th>#</th><th class="team-cell">${tr('h.player')}</th><th title="${tr('h.appsTitle')}">${tr('h.apps')}</th><th class="hide-sm">${tr('h.perGame')}</th><th>${label}</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
  </div>`;
}

// ESPN's free feed has no official match ratings, so this is GoalLine's own score
// built from goal contributions: 5 + 3 × (goals + assists) per appearance, max 10.
function ratingsHtml(data, minApps = 5) {
  const players = new Map();
  for (const cat of data.stats || []) {
    const key = cat.name === 'goalsLeaders' ? 'goals' : cat.name === 'assistsLeaders' ? 'assists' : null;
    if (!key) continue;
    for (const l of cat.leaders || []) {
      const a = l.athlete;
      const p = players.get(a.id) || { athlete: a, goals: 0, assists: 0, apps: 0 };
      p[key] = l.value;
      p.apps = Math.max(p.apps, athleteStat(a, 'appearances'));
      players.set(a.id, p);
    }
  }
  const list = [...players.values()]
    .filter((p) => p.apps >= minApps)
    .map((p) => {
      const ga = p.goals + p.assists;
      return { ...p, ga, rating: Math.min(10, 5 + 3 * (ga / p.apps)) };
    })
    .sort((a, b) => b.rating - a.rating || b.ga - a.ga)
    .slice(0, 30);
  if (!list.length) return `<div class="empty"><span class="big">⭐</span>${tr('notEnough')}</div>`;

  const rows = list.map((p, i) => {
    const r = p.rating;
    const cls = r >= 8.5 ? 'elite' : r >= 7.5 ? 'great' : r >= 6.5 ? 'good' : '';
    return `<tr>
      <td class="pos-cell">${i + 1}</td>
      <td>${playerCell(p.athlete)}</td>
      <td>${p.apps}</td>
      <td>${p.goals}</td>
      <td>${p.assists}</td>
      <td class="hide-sm">${p.ga}</td>
      <td><span class="rating ${cls}">${r.toFixed(1)}</span></td>
    </tr>`;
  }).join('');
  return `<div class="league table-card">
    <div class="league-head"><span class="league-title">${tr('ratingsTitle')}</span><span class="league-meta">${tr('minApps', { n: minApps })}</span></div>
    <div class="table-scroll"><table class="standings leaders">
      <thead><tr><th>#</th><th class="team-cell">${tr('h.player')}</th><th title="${tr('h.appsTitle')}">${tr('h.apps')}</th><th title="${tr('goals')}">${tr('h.g')}</th><th title="${tr('assists')}">${tr('h.a')}</th><th class="hide-sm">${tr('h.gaSum')}</th><th>${tr('h.rating')}</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
    <p class="table-note">${tr('ratingsNote')}</p>
  </div>`;
}

/* ---------------- Transfer news view ---------------- */

async function showNews(mode, league, force = false) {
  const token = ++views.token;
  ui.newsTabs.innerHTML = [['transfers', tr('news.transfers')], ['all', tr('news.all')]].map(([id, label]) =>
    `<a class="tab${id === mode ? ' active' : ''}" href="#/transfers/${id}/${league}">${label}</a>`).join('');
  ui.newsLeagueTabs.innerHTML = [{ slug: 'all', name: tr('news.top5') }, ...TOP5].map((l) =>
    `<a class="tab${l.slug === league ? ' active' : ''}" href="#/transfers/${mode}/${l.slug}">${esc(l.name)}</a>`).join('');
  ui.newsContent.innerHTML = loadingHtml(5);

  const sources = league === 'all' ? TOP5 : TOP5.filter((l) => l.slug === league);
  const results = await Promise.allSettled(sources.map((l) => getJSON(urls.news(l.slug), { force })));
  if (token !== views.token) return;

  const ok = results.map((r, i) => ({ r, l: sources[i] })).filter((x) => x.r.status === 'fulfilled');
  if (!ok.length) { ui.newsContent.innerHTML = errorHtml(results[0].reason?.message || tr('networkError')); return; }

  const byId = new Map();
  for (const { r, l } of ok) {
    for (const a of r.value.articles || []) {
      const item = byId.get(a.id) || { a, leagues: [] };
      if (!item.leagues.includes(l.name)) item.leagues.push(l.name);
      byId.set(a.id, item);
    }
  }
  let items = [...byId.values()].filter(({ a }) => a.links?.web?.href);
  if (mode === 'transfers') {
    items = items.filter(({ a }) =>
      TRANSFER_HEADLINE_RE.test(a.headline || '') || TRANSFER_SUMMARY_RE.test(a.description || ''));
  }
  items.sort((x, y) => new Date(y.a.published) - new Date(x.a.published));

  if (!items.length) {
    ui.newsContent.innerHTML = `<div class="empty"><span class="big">📰</span>${tr('news.empty')}</div>`;
    return;
  }

  ui.newsContent.innerHTML = `<div class="news-grid">${items.slice(0, 60).map(({ a, leagues }) => {
    const img = a.images?.[0]?.url;
    const isRumour = /rumou?r/i.test(a.headline);
    return `<a class="news-card" href="${esc(a.links.web.href)}" target="_blank" rel="noopener">
      ${img ? `<div class="news-img"><img src="${esc(img)}" alt="" loading="lazy"></div>` : '<div class="news-img empty-img">⚽</div>'}
      <div class="news-body">
        <div class="news-tags">${isRumour ? `<span class="tag rumour">${tr('news.rumour')}</span>` : ''}${leagues.map((n) => `<span class="tag">${esc(n)}</span>`).join('')}</div>
        <h3>${esc(a.headline)}</h3>
        ${a.description ? `<p>${esc(a.description)}</p>` : ''}
        <span class="news-time">${esc(timeAgo(new Date(a.published)))}${a.byline ? ` · ${esc(a.byline)}` : ''}</span>
      </div>
    </a>`;
  }).join('')}</div>`;
  markUpdated();
}

/* ---------------- Router ---------------- */

function parseHash() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  let view = ['scores', 'leagues', 'transfers', 'match', 'player', 'team'].includes(parts[0]) ? parts[0] : 'scores';
  if (view === 'team') {
    if (!/^\d+$/.test(parts[1] || '')) view = 'scores';
    else return { view, id: parts[1], tab: parts[2] || 'overview' };
  }
  if (view === 'player') {
    if (!/^\d+$/.test(parts[1] || '')) view = 'scores';
    else return { view, id: parts[1] };
  }
  if (view === 'match') {
    if (!/^\d+$/.test(parts[1] || '')) view = 'scores';
    else return { view, id: parts[1], tab: parts[2] || 'overview' };
  }
  if (view === 'leagues') {
    const slug = COMPETITIONS.some((l) => l.slug === parts[1]) ? parts[1] : COMPETITIONS[0].slug;
    const tab = LEAGUE_TABS.some((t) => t.id === parts[2]) ? parts[2] : 'table';
    return { view, slug, tab };
  }
  if (view === 'transfers') {
    const mode = parts[1] === 'all' ? 'all' : 'transfers';
    const league = TOP5.some((l) => l.slug === parts[2]) ? parts[2] : 'all';
    return { view, mode, league };
  }
  return { view };
}

function route(force = false) {
  const r = parseHash();
  const prev = views.current;
  const prevMatch = views.matchId;
  if (prev) views.navigated = true; // the Match centre "Back" button can use history
  views.current = r.view;
  views.matchId = (r.view === 'match' || r.view === 'player' || r.view === 'team') ? r.id : null;

  ui.viewScores.hidden = r.view !== 'scores';
  ui.viewLeagues.hidden = r.view !== 'leagues';
  ui.viewTransfers.hidden = r.view !== 'transfers';
  document.getElementById('view-match').hidden = r.view !== 'match';
  document.getElementById('view-player').hidden = r.view !== 'player';
  document.getElementById('view-team').hidden = r.view !== 'team';
  const navView = r.view === 'match' ? 'scores' : (r.view === 'player' || r.view === 'team') ? '' : r.view;
  document.querySelectorAll('.mainnav a, .bottomnav a').forEach((a) => a.classList.toggle('active', a.dataset.view === navView));
  if (prev === 'match' && r.view !== 'match') window.GoalLineMatch.hide();
  // Keep the Leagues nav link pointing at the league the user last looked at.
  if (r.view === 'leagues') document.querySelectorAll('[data-view="leagues"]').forEach((a) => { a.href = `#/leagues/${r.slug}/${r.tab}`; });

  if (r.view === 'scores') {
    if (prev !== 'scores' || force) window.GoalLineScores.show();
  } else {
    window.GoalLineScores.hide();
    if (r.view === 'leagues') showLeague(r.slug, r.tab, force);
    else if (r.view === 'match') window.GoalLineMatch.show(r.id, r.tab, force);
    else if (r.view === 'player') window.GoalLinePlayer.show(r.id, force);
    else if (r.view === 'team') window.GoalLineTeam.show(r.id, r.tab, force);
    else showNews(r.mode, r.league, force);
  }
  if ((prev && prev !== r.view) || ((r.view === 'match' || r.view === 'player' || r.view === 'team') && prevMatch !== r.id)) window.scrollTo({ top: 0 });
}

document.addEventListener('click', (e) => {
  if (e.target.closest('[data-action="retry"]')) route(true);
});

window.GoalLineViews = {
  current: () => views.current,
  refresh: () => route(true),
  cameFromApp: () => views.navigated === true,
};

window.addEventListener('hashchange', () => route());
// Redraw the Leagues / Transfers page in the new language (uses cached data).
window.addEventListener('langchange', () => { if (views.current !== 'scores') route(); });
route();
