'use strict';

/* GoalLine — Player profile (#/player/<id>): bio, this season, career totals,
 * career path (clubs and national teams) and every season in every competition.
 * ESPN serves career stats one club + one competition at a time, so we ask for each
 * club, then each competition that club lists, all in parallel. */

const pl = { id: null, token: 0, bio: null, career: null };
const plEl = document.getElementById('playerView');
const ATHLETE_API = 'https://site.web.api.espn.com/apis/common/v3/sports/soccer/athletes';
const headshotUrl = (id) => `https://a.espncdn.com/i/headshots/soccer/players/full/${encodeURIComponent(id)}.png`;
const clubLogoUrl = (id) => `https://a.espncdn.com/i/teamlogos/soccer/500/${encodeURIComponent(id)}.png`;

// Link to a player's profile. Used by tables, lineups, events and scorers.
function playerHref(id) { return id ? `#/player/${encodeURIComponent(id)}` : ''; }
function playerLinkHtml(id, name, cls = 'p-link') {
  return id ? `<a class="${cls}" href="${playerHref(id)}">${esc(name)}</a>` : esc(name);
}

/* ---------------- Data ---------------- */

function statsRows(json) {
  const cat = (json.categories || [])[0];
  if (!cat) return { names: [], rows: [] };
  return {
    names: cat.names || [],
    rows: (cat.statistics || []).map((r) => ({
      teamId: String(r.teamId ?? ''),
      league: r.leagueSlug || '',
      year: Number(r.season?.year) || 0,
      seasonLabel: r.season?.abbreviation || String(r.season?.year || ''),
      comp: String(r.season?.displayName || '').replace(/^\d{4}(-\d{2,4})?\s+/, ''),
      stats: r.stats || [],
    })),
  };
}

async function loadCareer(id) {
  const base = `${ATHLETE_API}/${encodeURIComponent(id)}/stats`;
  const first = await getJSON(base);
  const teamFilter = (first.filters || []).find((f) => f.name === 'team');
  const teams = (teamFilter?.options || []).map((o) => ({ id: String(o.value), name: o.displayValue }));
  const rows = [];
  let names = [];
  const seen = new Set();
  const addRows = (json) => {
    const r = statsRows(json);
    if (r.names.length) names = r.names;
    for (const row of r.rows) {
      const key = `${row.teamId}|${row.league}|${row.year}`;
      if (seen.has(key) || row.league === 'club.friendly') continue; // club friendlies don't count
      if (/friendl|trofeo|gamper/i.test(row.comp) && !/^fifa\./.test(row.league)) continue; // pre-season club cups
      seen.add(key);
      rows.push(row);
    }
  };

  // 1) one call per team gives that team's competitions (+ its main competition's rows)
  const perTeam = await Promise.allSettled(teams.map((t) => getJSON(`${base}?team=${encodeURIComponent(t.id)}`)));
  const leagueCalls = [];
  perTeam.forEach((res, i) => {
    if (res.status !== 'fulfilled') return;
    addRows(res.value);
    const lf = (res.value.filters || []).find((f) => f.name === 'league');
    for (const o of lf?.options || []) {
      if (o.value === lf.value || o.value === 'club.friendly') continue;
      leagueCalls.push(getJSON(`${base}?team=${encodeURIComponent(teams[i].id)}&league=${encodeURIComponent(o.value)}`));
    }
  });
  // 2) every other competition for every team
  for (const res of await Promise.allSettled(leagueCalls)) if (res.status === 'fulfilled') addRows(res.value);

  const teamName = new Map(teams.map((t) => [t.id, t.name]));
  const idx = (n) => names.indexOf(n);
  const val = (row, n) => (idx(n) >= 0 ? Number(row.stats[idx(n)]) || 0 : 0);
  const out = rows
    .filter((r) => teamName.has(r.teamId))
    .map((r) => ({
      ...r,
      team: teamName.get(r.teamId),
      starts: val(r, 'STRT'), goals: val(r, 'G'), assists: val(r, 'A'), yellow: val(r, 'YC'), red: val(r, 'RC'),
    }));
  return { teams, rows: out };
}

/* ---------------- Rendering ---------------- */

function toMetric(height, weight) {
  const h = String(height || '').match(/(\d+)'\s*(\d+)/);
  const w = String(weight || '').match(/(\d+)\s*lbs/);
  return {
    height: h ? `${Math.round((Number(h[1]) * 12 + Number(h[2])) * 2.54)} cm` : (height || ''),
    weight: w ? `${Math.round(Number(w[1]) * 0.4536)} kg` : (weight || ''),
  };
}

function plTop() {
  return `<div class="mc-top"><button class="mc-back" data-pl-back><span class="back-ico">‹</span> ${tr('mc.back')}</button></div>`;
}

function bioHtml(a) {
  const m = toMetric(a.displayHeight, a.displayWeight);
  const pos = a.position?.displayName || '';
  const facts = [
    [tr('p.position'), STRINGS.en[`pos.${pos}`] ? tr(`pos.${pos}`) : pos],
    [tr('p.age'), a.age ? String(a.age) : ''],
    [tr('p.nationality'), a.citizenship || ''],
    [tr('p.height'), m.height],
    [tr('p.weight'), m.weight],
    [tr('p.shirt'), a.displayJersey || (a.jersey ? `#${a.jersey}` : '')],
  ].filter(([, v]) => v);
  const team = a.team;
  return `<div class="pl-header">
    <div class="pl-photo">
      <img src="${esc(headshotUrl(a.id))}" alt="" data-initials="${esc(initials(a.displayName))}" class="logo pl-img">
      ${a.flag?.href ? `<img class="pl-flag" src="${esc(a.flag.href)}" alt="">` : ''}
    </div>
    <div class="pl-main">
      <h1>${esc(a.displayName || '')}</h1>
      ${team ? `<div class="pl-team">${crestHtml({ name: team.displayName, logo: team.logos?.[0]?.href || clubLogoUrl(team.id) })}<span>${esc(team.displayName)}</span>${favStarHtml({ id: team.id, name: team.displayName, logo: team.logos?.[0]?.href || '' })}</div>` : ''}
      <dl class="pl-facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    </div>
  </div>`;
}

function seasonSummaryHtml(a) {
  const s = a.statsSummary;
  if (!s?.statistics?.length) return '';
  const label = (x) => ({ 'starts-subIns': tr('p.startsSubs'), totalGoals: tr('goals'), goalAssists: tr('assists'), totalShots: tr('s.shots') }[x.name] || x.displayName);
  return `<section class="mc-card">
    <h3>${tr('p.thisSeason')} <span class="pl-sub">${esc(s.displayName || '')}</span></h3>
    <div class="pl-tiles">${s.statistics.map((x) => `<div class="pl-tile"><b>${esc(x.displayValue)}</b><span>${esc(label(x))}</span></div>`).join('')}</div>
  </section>`;
}

function isNational(teamName, a) {
  const c = String(a.citizenship || '').toLowerCase();
  const t = String(teamName || '').toLowerCase();
  return !!c && (t === c || t.startsWith(`${c} u`) || t.startsWith(`${c} `));
}

function careerHtml(a, career) {
  if (!career) return `<section class="mc-card"><h3>${tr('p.career')}</h3><div class="skeleton"></div><div class="skeleton"></div><p class="mc-note">${tr('p.loading')}</p></section>`;
  const rows = career.rows;
  if (!rows.length) return `<div class="empty"><span class="big">📋</span>${tr('p.noCareer')}</div>`;

  const sum = (list, k) => list.reduce((s, r) => s + r[k], 0);
  const totals = `<section class="mc-card">
    <h3>${tr('p.career')}</h3>
    <div class="pl-tiles">
      <div class="pl-tile"><b>${sum(rows, 'starts')}</b><span>${tr('p.starts')}</span></div>
      <div class="pl-tile"><b>${sum(rows, 'goals')}</b><span>${tr('goals')}</span></div>
      <div class="pl-tile"><b>${sum(rows, 'assists')}</b><span>${tr('assists')}</span></div>
      <div class="pl-tile"><b>${sum(rows, 'yellow')}</b><span>${tr('s.yellow')}</span></div>
      <div class="pl-tile"><b>${sum(rows, 'red')}</b><span>${tr('s.red')}</span></div>
    </div>
  </section>`;

  // Career path: one line per team, newest first.
  const byTeam = new Map();
  for (const r of rows) {
    if (!byTeam.has(r.teamId)) byTeam.set(r.teamId, { id: r.teamId, name: r.team, rows: [] });
    byTeam.get(r.teamId).rows.push(r);
  }
  const nowYear = Math.max(...rows.map((r) => r.year));
  const teams = [...byTeam.values()].map((t) => ({
    ...t,
    from: Math.min(...t.rows.map((r) => r.year)),
    to: Math.max(...t.rows.map((r) => r.year)),
    national: isNational(t.name, a),
  })).sort((x, y) => y.to - x.to || y.from - x.from);
  const yearsLabel = (t) => {
    const end = t.to === nowYear && a.team && String(a.team.id) === t.id ? tr('p.present') : String(t.to + 1);
    return `${t.from}–${end}`;
  };
  const pathRow = (t) => `<li>
      ${crestHtml({ name: t.name, logo: t.national && a.flag?.href ? a.flag.href : clubLogoUrl(t.id) })}
      <span class="path-name"><b>${esc(t.name)}</b><small>${esc(yearsLabel(t))}</small></span>
      <span class="path-num"><b>${sum(t.rows, 'starts')}</b><small title="${tr('p.starts')}">${tr('p.startsShort')}</small></span>
      <span class="path-num"><b>${sum(t.rows, 'goals')}</b><small>${tr('h.g')}</small></span>
      <span class="path-num"><b>${sum(t.rows, 'assists')}</b><small>${tr('h.a')}</small></span>
    </li>`;
  const clubs = teams.filter((t) => !t.national);
  const nats = teams.filter((t) => t.national);
  const path = `<section class="mc-card">
    <h3>${tr('p.path')}</h3>
    ${clubs.length ? `<div class="path-label">${tr('p.clubs')}</div><ul class="path">${clubs.map(pathRow).join('')}</ul>` : ''}
    ${nats.length ? `<div class="path-label">${tr('p.national')}</div><ul class="path">${nats.map(pathRow).join('')}</ul>` : ''}
  </section>`;

  // Season by season, every competition.
  const sorted = [...rows].sort((x, y) => y.year - x.year || x.team.localeCompare(y.team) || y.starts - x.starts);
  let lastYear = null;
  const body = sorted.map((r) => {
    const first = r.year !== lastYear;
    lastYear = r.year;
    return `<tr class="${first ? 'season-start' : ''}">
      <td class="ss-season">${first ? esc(r.seasonLabel) : ''}</td>
      <td class="ss-team"><span class="team-inline">${crestHtml({ name: r.team, logo: isNational(r.team, a) && a.flag?.href ? a.flag.href : clubLogoUrl(r.teamId) })}<span class="ss-names"><span class="team-name">${esc(r.team)}</span><small>${esc(r.comp)}</small></span></span></td>
      <td>${r.starts}</td><td class="pts">${r.goals}</td><td>${r.assists}</td>
      <td class="hide-sm">${r.yellow}</td><td class="hide-sm">${r.red}</td>
    </tr>`;
  }).join('');
  const table = `<section class="league table-card">
    <div class="league-head"><span class="league-title">${tr('p.bySeason')}</span><span class="league-meta">${tr('nTeams', { n: teams.length })}</span></div>
    <div class="table-scroll"><table class="standings season-table">
      <thead><tr><th>${tr('p.season')}</th><th class="team-cell">${tr('h.team')} · ${tr('p.comp')}</th><th title="${tr('p.starts')}">${tr('p.startsShort')}</th><th title="${tr('goals')}">${tr('h.g')}</th><th title="${tr('assists')}">${tr('h.a')}</th><th class="hide-sm" title="${tr('s.yellow')}">🟨</th><th class="hide-sm" title="${tr('s.red')}">🟥</th></tr></thead>
      <tbody>${body}</tbody>
    </table></div>
    <p class="table-note">${tr('p.note')}</p>
  </section>`;

  return totals + path + table;
}

function renderPlayer() {
  const a = pl.bio;
  if (!a) return;
  plEl.innerHTML = plTop() + bioHtml(a) + seasonSummaryHtml(a) + careerHtml(a, pl.career);
  ui.updated.textContent = tr('updated', { time: timeStr(new Date()) });
}

async function showPlayer(id, force = false) {
  const token = ++pl.token;
  if (id !== pl.id || force) {
    pl.id = id; pl.bio = null; pl.career = null;
    plEl.innerHTML = plTop() + loadingHtml(5);
  } else if (pl.bio) {
    renderPlayer();
    return;
  }
  try {
    const bio = await getJSON(`${ATHLETE_API}/${encodeURIComponent(id)}`, { force });
    if (token !== pl.token) return;
    pl.bio = bio.athlete;
    renderPlayer();
    const career = await loadCareer(id);
    if (token !== pl.token) return;
    pl.career = career;
    renderPlayer();
  } catch (err) {
    if (token !== pl.token) return;
    if (!pl.bio) plEl.innerHTML = plTop() + errorHtml(err.message);
    else { pl.career = { teams: [], rows: [] }; renderPlayer(); }
  }
}

plEl.addEventListener('click', (e) => {
  if (!e.target.closest('[data-pl-back]')) return;
  if (history.length > 1 && window.GoalLineViews?.cameFromApp()) history.back();
  else location.hash = '#/scores';
});

window.GoalLinePlayer = {
  show: (id, force) => showPlayer(id, force),
  rerender: () => renderPlayer(),
};
