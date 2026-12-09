'use strict';

/* GoalLine — Match centre (#/match/<id>/<tab>).
 * One ESPN "summary" call gives the header, lineups, key events, stats, commentary,
 * last-5 form and pre-match odds. Before lineups are announced we show each team's
 * starting XI from its previous match, clearly labelled as the expected lineup. */

const MC_TABS = ['overview', 'lineups', 'ratings', 'stats', 'commentary'];
const mc = { id: null, tab: 'overview', data: null, expected: {}, timer: null, token: 0 };
const mcEl = document.getElementById('matchView');

const summaryUrl = (id) => `${ESPN}/site/v2/sports/soccer/all/summary?event=${encodeURIComponent(id)}`;

/* ---------------- Data helpers ---------------- */

function mcTeams(s) {
  const comp = s.header?.competitions?.[0] || {};
  const cs = comp.competitors || [];
  const pick = (side) => cs.find((c) => c.homeAway === side) || {};
  const team = (c) => ({
    id: String(c.team?.id ?? c.id ?? ''),
    name: c.team?.displayName || c.team?.name || 'TBD',
    short: c.team?.shortDisplayName || c.team?.displayName || '',
    logo: c.team?.logos?.[0]?.href || c.team?.logo || '',
    color: c.team?.color || '',
    score: c.score ?? '',
    shootout: c.shootoutScore,
    winner: c.winner === true,
  });
  const st = comp.status || {};
  return {
    home: team(pick('home')),
    away: team(pick('away')),
    state: st.type?.state || 'pre',
    statusName: st.type?.name || '',
    detail: st.type?.shortDetail || st.type?.detail || '',
    clock: st.displayClock || '',
    date: new Date(comp.date || s.header?.date || Date.now()),
    league: s.header?.league?.name || '',
  };
}

// Pre-match betting odds → win / draw / win percentages (bookmaker margin removed).
function winProbability(s, t) {
  const o = (s.odds || []).find((x) => x.homeTeamOdds?.moneyLine != null && x.awayTeamOdds?.moneyLine != null && x.drawOdds?.moneyLine != null);
  if (!o) return null;
  const implied = (ml) => { const v = Number(ml); return v > 0 ? 100 / (v + 100) : -v / (-v + 100); };
  let h = implied(o.homeTeamOdds.moneyLine);
  let a = implied(o.awayTeamOdds.moneyLine);
  const d = implied(o.drawOdds.moneyLine);
  if (o.homeTeamOdds.teamId && String(o.homeTeamOdds.teamId) === t.away.id) [h, a] = [a, h];
  const sum = h + d + a;
  if (!sum || !Number.isFinite(sum)) return null;
  return { home: (h / sum) * 100, draw: (d / sum) * 100, away: (a / sum) * 100 };
}

function keyEventsOf(s) {
  return (s.keyEvents || []).map((e) => {
    const type = e.type?.type || '';
    return {
      type,
      goal: type.includes('goal') || e.scoringPlay === true,
      own: /own/i.test(type) || /own goal/i.test(e.text || ''),
      pen: /penalty/i.test(type),
      yellow: type === 'yellow-card',
      red: type === 'red-card' || /red card/i.test(e.type?.text || ''),
      sub: type === 'substitution',
      minute: e.clock?.displayValue || '',
      teamId: String(e.team?.id ?? ''),
      players: (e.participants || []).map((p) => ({ id: String(p.athlete?.id ?? ''), name: p.athlete?.displayName || '' })),
    };
  }).filter((e) => (e.goal && e.type !== 'goal---missed') || e.yellow || e.red || e.sub);
}

/* ---------------- Lineups ---------------- */

function posDepth(p) {
  const a = String(p || '').toUpperCase();
  if (a === 'G' || a === 'GK') return 0;
  if (/^(LWB|RWB|WB)/.test(a)) return 1.5;
  if (/^(CD|CB|D|LB|RB|SW)/.test(a)) return 1;
  if (/^(DM|CDM)/.test(a)) return 2;
  if (/^(AM|CAM|LW|RW|W)/.test(a)) return 3;
  if (/^(CM|M|LM|RM)/.test(a)) return 2.5;
  if (/^(F|CF|ST|S)/.test(a)) return 4;
  return 2.5;
}
// Left → right: wide left (LB, LM, LW) -2, left-centre (CD-L, AM-L) -1, centre 0, and mirrored.
function posSide(p) {
  const a = String(p || '').toUpperCase();
  if (/^L/.test(a)) return -2;
  if (/^R/.test(a)) return 2;
  if (/-L$/.test(a)) return -1;
  if (/-R$/.test(a)) return 1;
  return 0;
}

// Starting XI → rows from goalkeeper forward, each row ordered left → right.
function lineupRows(starters, formation) {
  const gk = starters.filter((p) => posDepth(p.pos) === 0);
  const out = starters.filter((p) => posDepth(p.pos) !== 0)
    .sort((a, b) => posDepth(a.pos) - posDepth(b.pos) || a.place - b.place);
  const counts = String(formation || '').split('-').map(Number).filter((n) => n > 0);
  let rows = [];
  if (counts.length && counts.reduce((s, n) => s + n, 0) === out.length) {
    let i = 0;
    for (const n of counts) { rows.push(out.slice(i, i + n)); i += n; }
  } else {
    const byDepth = new Map();
    for (const p of out) {
      const d = Math.round(posDepth(p.pos));
      if (!byDepth.has(d)) byDepth.set(d, []);
      byDepth.get(d).push(p);
    }
    rows = [...byDepth.keys()].sort((a, b) => a - b).map((k) => byDepth.get(k));
  }
  rows = rows.map((r) => r.sort((a, b) => posSide(a.pos) - posSide(b.pos) || a.place - b.place));
  return [gk.slice(0, 1), ...rows].filter((r) => r.length);
}

function rosterOf(s, teamId) {
  const r = (s.rosters || []).find((x) => String(x.team?.id) === teamId);
  const players = (r?.roster || []).map((p) => ({
    id: String(p.athlete?.id ?? ''),
    name: p.athlete?.displayName || '',
    short: p.athlete?.lastName || (p.athlete?.displayName || '').split(' ').slice(-1)[0],
    jersey: p.jersey || '',
    pos: p.position?.abbreviation || '',
    starter: p.starter === true,
    place: Number(p.formationPlace) || 99,
    subIn: p.subbedIn === true,
    subOut: p.subbedOut === true,
    subFor: p.subbedInFor?.athlete?.displayName || '',
  }));
  return { formation: r?.formation || '', players, color: r?.team?.color || '' };
}

// Lineups not out yet: use the starting XI from the team's most recent match.
async function expectedLineup(s, teamId) {
  const lf = (s.lastFiveGames || []).find((x) => String(x.team?.id) === teamId);
  const last = [...(lf?.events || [])].sort((a, b) => new Date(b.gameDate) - new Date(a.gameDate))[0];
  if (!last?.id) return null;
  const prev = await getJSON(summaryUrl(last.id));
  const r = rosterOf(prev, teamId);
  if (r.players.filter((p) => p.starter).length < 11) return null;
  return { ...r, from: { opponent: last.opponent?.displayName || '', date: new Date(last.gameDate) } };
}

/* ---------------- Player match ratings ----------------
 * ESPN has no official ratings, so after full time GoalLine works one out from each
 * player's match stats. Everyone starts at 6.5; goals, assists, shots on target, saves,
 * clean sheets, fouls won and the result add; cards, own goals, fouls and goals conceded
 * (for keepers and defenders) subtract. Players with under 10 minutes aren't rated. */

function posGroup(pos) {
  const d = posDepth(pos);
  if (d === 0) return 'gk';
  if (d <= 1.5) return 'def';
  if (d >= 4) return 'fwd';
  return 'mid';
}
const minuteOf = (txt) => {
  const m = String(txt || '').match(/(\d+)'?(?:\s*\+\s*(\d+))?/);
  return m ? Number(m[1]) + (Number(m[2]) || 0) : null;
};

function matchRatings(s, t, events) {
  if (t.state !== 'post') return null;
  const full = /AET|PEN/i.test(t.detail) || /EXTRA|PEN|AET/i.test(t.statusName) ? 120 : 90;
  const offAt = new Map(); const onAt = new Map();
  for (const e of events) {
    const min = minuteOf(e.minute);
    if (min == null) continue;
    if (e.sub) { onAt.set(e.players[0]?.id, min); offAt.set(e.players[1]?.id, min); }
    if (e.red) offAt.set(e.players[0]?.id, Math.min(offAt.get(e.players[0]?.id) ?? 999, min));
  }
  const homeGoals = Number(t.home.score) || 0;
  const awayGoals = Number(t.away.score) || 0;
  const out = new Map();
  for (const r of s.rosters || []) {
    const teamId = String(r.team?.id ?? '');
    const isHome = teamId === t.home.id;
    const result = homeGoals === awayGoals ? 0 : (homeGoals > awayGoals) === isHome ? 1 : -1;
    const byId = new Map((r.roster || []).map((p) => [String(p.athlete?.id ?? ''), p]));
    for (const p of r.roster || []) {
      const id = String(p.athlete?.id ?? '');
      const st = Object.fromEntries((p.stats || []).map((x) => [x.name, Number(x.value) || 0]));
      if (!st.appearances && !p.starter) continue;
      const start = p.starter ? 0 : (onAt.get(id) ?? null);
      if (start == null) continue;
      const end = Math.min(offAt.get(id) ?? full, full);
      const minutes = Math.max(0, end - start);
      // Substitutes are listed as "SUB": use the position of the player they replaced.
      let pos = p.position?.abbreviation || '';
      if (pos === 'SUB' && p.subbedInFor?.athlete?.id) pos = byId.get(String(p.subbedInFor.athlete.id))?.position?.abbreviation || pos;
      const group = pos === 'SUB' ? 'mid' : posGroup(pos);
      const goals = st.totalGoals || 0;
      let x = 6.5;
      x += goals * (group === 'def' || group === 'gk' ? 1.3 : 1.1);
      x += (st.goalAssists || 0) * 0.8;
      x += Math.max(0, (st.shotsOnTarget || 0) - goals) * 0.15;
      x += (st.foulsSuffered || 0) * 0.05 - (st.foulsCommitted || 0) * 0.06;
      x -= (st.yellowCards || 0) * 0.4 + (st.redCards || 0) * 1.5 + (st.ownGoals || 0) * 1.0;
      const conceded = st.goalsConceded || 0;
      if (group === 'gk') x += (st.saves || 0) * 0.25 - conceded * 0.3;
      if (group === 'def') x -= conceded * 0.2;
      if (group === 'mid') x -= conceded * 0.05;
      if (conceded === 0 && minutes >= 60) x += { gk: 0.8, def: 0.5, mid: 0.2, fwd: 0 }[group];
      x += result * 0.3 * Math.min(1, minutes / 90);
      const rating = minutes >= 10 ? Math.round(Math.min(10, Math.max(3, x)) * 10) / 10 : null;
      out.set(id, {
        id, rating, minutes, teamId, group,
        name: p.athlete?.displayName || '', short: p.athlete?.lastName || p.athlete?.displayName || '',
        goals, assists: st.goalAssists || 0, saves: st.saves || 0, yellow: st.yellowCards || 0, red: st.redCards || 0,
      });
    }
  }
  return out;
}

const ratingClass = (r) => (r == null ? 'none' : r >= 8 ? 'r-top' : r >= 7 ? 'r-good' : r >= 6 ? 'r-ok' : 'r-low');
function ratingBadge(r, cls = '') {
  return r == null ? '' : `<span class="mrate ${ratingClass(r)} ${cls}">${r.toFixed(1)}</span>`;
}

function potmHtml(ratings, t) {
  if (!ratings) return '';
  const best = [...ratings.values()].filter((x) => x.rating != null).sort((a, b) => b.rating - a.rating || b.goals - a.goals)[0];
  if (!best) return '';
  const team = best.teamId === t.home.id ? t.home : t.away;
  const bits = [
    best.goals && `⚽ ${best.goals}`, best.assists && `🅰️ ${best.assists}`, best.saves && `🧤 ${best.saves}`,
  ].filter(Boolean).join(' · ');
  return `<section class="mc-card potm">
    <a class="potm-body" href="${playerHref(best.id)}">
      ${playerPhotoHtml(best.name, team.name, 'potm-photo')}
      <span class="potm-text">
        <small>🏆 ${tr('r.potm')}</small>
        <b>${esc(best.name)}</b>
        <span class="potm-team">${crestHtml(team)}${esc(team.name)}${bits ? ` · ${bits}` : ''}</span>
      </span>
      ${ratingBadge(best.rating, 'big')}
    </a>
  </section>`;
}

function ratingsTabHtml(ratings, t) {
  if (!ratings) return `<div class="empty"><span class="big">⭐</span>${tr('r.after')}</div>`;
  const col = (team) => {
    const list = [...ratings.values()].filter((x) => x.teamId === team.id)
      .sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
    return `<div class="rate-col">
      <div class="bench-head">${crestHtml(team)}<b>${esc(team.name)}</b></div>
      <ul class="rate-list">${list.map((x) => `<li>
          <a href="${playerHref(x.id)}" class="rate-player">${playerPhotoHtml(x.name, team.name, 'b-photo')}<span>${esc(x.name)}</span></a>
          <span class="rate-bits">${x.goals ? `⚽${x.goals > 1 ? x.goals : ''}` : ''}${x.assists ? ` 🅰️${x.assists > 1 ? x.assists : ''}` : ''}${x.red ? ' 🟥' : x.yellow ? ' 🟨' : ''} <small>${x.minutes}'</small></span>
          ${x.rating == null ? '<span class="mrate none">–</span>' : ratingBadge(x.rating)}
        </li>`).join('')}</ul>
    </div>`;
  };
  return `<section class="mc-card"><div class="bench-grid">${col(t.home)}${col(t.away)}</div>
    <p class="mc-note">${tr('r.note')}</p></section>`;
}

/* ---------------- Rendering ---------------- */

function mcStatusHtml(t) {
  if (t.state === 'in') {
    const label = t.statusName === 'STATUS_HALFTIME' ? tr('st.HT') : (t.clock || tr('st.LIVE'));
    return `<span class="mc-status live"><span class="dot"></span>${esc(label)}</span>`;
  }
  if (t.state === 'pre') {
    return `<span class="mc-status">${esc(t.date.toLocaleDateString(uiLocale(), { weekday: 'short', day: 'numeric', month: 'short' }))} · ${esc(timeStr(t.date))}</span>`;
  }
  return `<span class="mc-status">${esc(trStatus(t.detail || 'FT'))}</span>`;
}

function headerHtml(s, t, events) {
  const scorers = (teamId) => events.filter((e) => e.goal && e.teamId === teamId)
    .map((e) => `<li>${playerLinkHtml(e.players[0]?.id, e.players[0]?.name || '')} ${esc(e.minute)}${e.pen ? ` (${esc(tr('ev.pen'))})` : ''}${e.own ? ` (${esc(tr('ev.og'))})` : ''}</li>`).join('');
  const showScore = t.state !== 'pre' && t.home.score !== '';
  const pens = t.home.shootout != null && t.away.shootout != null
    ? `<div class="mc-pens">${esc(tr('pens', { h: t.home.shootout, a: t.away.shootout }))}</div>` : '';
  const side = (team) => `<div class="mc-team">
      ${crestHtml(team)}
      <a class="mc-team-name t-link" href="${teamHref(team.id)}">${esc(team.name)}</a>
      ${favStarHtml(team)}
      <a class="tm-small" href="${esc(transfermarktSearch(team.name))}" target="_blank" rel="noopener">💶 ${esc(tr('t.squadValue'))} ↗</a>
      <ul class="mc-scorers">${scorers(team.id)}</ul>
    </div>`;
  return `<div class="mc-header">
    <div class="mc-league">${esc(t.league)}</div>
    <div class="mc-board">
      ${side(t.home)}
      <div class="mc-center">
        <div class="mc-score${t.state === 'in' ? ' live' : ''}">${showScore ? `${esc(t.home.score)} - ${esc(t.away.score)}` : esc(tr('vs'))}</div>
        ${pens}
        ${mcStatusHtml(t)}
      </div>
      ${side(t.away)}
    </div>
  </div>`;
}

function winProbHtml(p, t) {
  if (!p) return '';
  const f = (v) => `${Math.round(v)}%`;
  return `<section class="mc-card">
    <h3>${tr('mc.winProb')}</h3>
    <div class="wp-labels">
      <span>${esc(t.home.short || t.home.name)} <b>${f(p.home)}</b></span>
      <span>${tr('mc.draw')} <b>${f(p.draw)}</b></span>
      <span>${esc(t.away.short || t.away.name)} <b>${f(p.away)}</b></span>
    </div>
    <div class="wp-bar"><i class="h" style="flex:${p.home}"></i><i class="d" style="flex:${p.draw}"></i><i class="a" style="flex:${p.away}"></i></div>
    <p class="mc-note">${tr('mc.winProbNote')}</p>
  </section>`;
}

/* ---------- Where to watch (official broadcasters only) ----------
 * Names come from ESPN's listings. Only broadcasters whose official site is known get a
 * button; anything else is shown as a plain name. GoalLine never links to unofficial streams. */
const BROADCASTER_SITES = [
  [/^paramount\+?/i, 'https://www.paramountplus.com'],
  [/^espn\+/i, 'https://plus.espn.com'],
  [/^espn deportes/i, 'https://espndeportes.espn.com'],
  [/^espn/i, 'https://www.espn.com/watch'],
  [/^bein/i, 'https://www.beinsports.com/us'],
  [/^peacock/i, 'https://www.peacocktv.com'],
  [/^cbs/i, 'https://www.cbssports.com/watch'],
  [/^apple tv/i, 'https://tv.apple.com'],
  [/^(nbc|nbcsn)\b/i, 'https://www.nbcsports.com'],
  [/^usa net/i, 'https://www.usanetwork.com'],
  [/^tele(mundo)?$/i, 'https://www.telemundo.com'],
  [/^(fs1|fs2|fox)\b/i, 'https://www.foxsports.com'],
  [/^fox deportes/i, 'https://www.foxdeportes.com'],
  [/^(tnt|trutv)/i, 'https://www.tntsports.com'],
  [/^(hbo )?max$/i, 'https://www.hbomax.com'],
  [/^dazn/i, 'https://www.dazn.com'],
  [/^fubo/i, 'https://www.fubo.tv'],
  [/^(prime video|amazon)/i, 'https://www.primevideo.com'],
  [/^(tudn|univision|vix)/i, 'https://www.vix.com'],
];
const broadcasterSite = (name) => BROADCASTER_SITES.find(([re]) => re.test(name))?.[1] || '';

function watchHtml(s, t) {
  if (t.state === 'post') return '';
  const seen = new Set();
  const list = [].concat(s.broadcasts || []).map((b) => ({
    name: b.media?.shortName || b.media?.name || '',
    kind: /stream/i.test(b.type?.shortName || '') ? 'stream' : 'tv',
    region: String(b.region || '').toUpperCase(),
  })).filter((b) => b.name && !seen.has(b.name) && seen.add(b.name));
  const regions = [...new Set(list.map((b) => b.region).filter(Boolean))];
  let regionName = regions[0] || '';
  try { if (regionName) regionName = new Intl.DisplayNames([uiLocale() || 'en'], { type: 'region' }).of(regionName); } catch { /* keep the code */ }
  const items = list.map((b) => {
    const url = broadcasterSite(b.name);
    const kind = `<span class="w-kind">${b.kind === 'stream' ? '▶ ' + tr('w.stream') : '📺 ' + tr('w.tv')}</span>`;
    return url
      ? `<a class="watch-item" href="${esc(url)}" target="_blank" rel="noopener"><b>${esc(b.name)}</b>${kind}<span class="w-go">${tr('w.official')} ↗</span></a>`
      : `<div class="watch-item"><b>${esc(b.name)}</b>${kind}</div>`;
  }).join('');
  return `<section class="mc-card">
    <h3>${tr('w.title')}</h3>
    ${items ? `<div class="watch-list">${items}</div>` : `<p class="mc-note" style="margin-top:0">${tr('w.none')}</p>`}
    <p class="mc-note">${items && regionName ? tr('w.region', { country: regionName }) + ' ' : ''}${tr('w.legal')}</p>
  </section>`;
}

/* ---------- Official ESPN video clips (opened on ESPN's site) ---------- */
// ESPN mixes general football clips into a match's videos; keep ones that mention a team.
const GENERIC_WORDS = new Set(['united', 'city', 'club', 'real', 'sporting', 'athletic', 'athletico', 'olympique', 'borussia', 'inter', 'internacional', 'county', 'town', 'rovers', 'wanderers', 'albion', 'hotspur', 'football']);
function teamWords(team) {
  const words = new Set([team.name, team.short].filter(Boolean).map((w) => w.toLowerCase()));
  for (const w of `${team.name} ${team.short}`.toLowerCase().split(/[\s.-]+/)) {
    if (w.length >= 5 && !GENERIC_WORDS.has(w)) words.add(w);
  }
  return [...words];
}
function videosHtml(s, t) {
  const words = [...teamWords(t.home), ...teamWords(t.away)];
  const vids = [].concat(s.videos || []).filter((v) => {
    if (!v.links?.web?.href) return false;
    const text = `${v.headline || ''} ${v.description || ''}`.toLowerCase();
    return words.some((w) => text.includes(w));
  }).slice(0, 6);
  if (!vids.length) return '';
  const dur = (sec) => { const n = Math.round(Number(sec) || 0); return n ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` : ''; };
  return `<section class="mc-card">
    <h3>${tr('v.title')}</h3>
    <div class="video-grid">${vids.map((v) => `
      <a class="video-card" href="${esc(v.links.web.href)}" target="_blank" rel="noopener">
        <span class="v-thumb">${v.thumbnail ? `<img src="${esc(v.thumbnail)}" alt="" loading="lazy">` : ''}<i class="v-play">▶</i>${dur(v.duration) ? `<span class="v-dur">${dur(v.duration)}</span>` : ''}</span>
        <span class="v-title">${esc(v.headline || '')}</span>
      </a>`).join('')}</div>
    <p class="mc-note">${tr('v.note')}</p>
  </section>`;
}

const RES_CLASS = { W: 'w', D: 'd', L: 'l' };
function formHtml(s, t) {
  const block = (team) => {
    const lf = (s.lastFiveGames || []).find((x) => String(x.team?.id) === team.id);
    const evs = [...(lf?.events || [])].sort((a, b) => new Date(b.gameDate) - new Date(a.gameDate)).slice(0, 5);
    if (!evs.length) return '';
    const pills = [...evs].reverse().map((e) => `<span class="res ${RES_CLASS[e.gameResult] || ''}" title="${esc(e.opponent?.displayName || '')} ${esc(e.score || '')}">${esc(tr(`res.${e.gameResult}`))}</span>`).join('');
    const rows = evs.map((e) => `<li>
        <span class="res ${RES_CLASS[e.gameResult] || ''}">${esc(tr(`res.${e.gameResult}`))}</span>
        <span class="f-date">${esc(new Date(e.gameDate).toLocaleDateString(uiLocale(), { day: 'numeric', month: 'short' }))}</span>
        <span class="f-opp">${e.atVs === '@' ? '@ ' : ''}${e.opponent?.logo ? `<img class="logo" src="${esc(e.opponent.logo)}" alt="" loading="lazy">` : ''}${teamLinkHtml(String(e.opponent?.id ?? ''), e.opponent?.displayName || '')}</span>
        <span class="f-score">${esc(e.score || '')}</span>
      </li>`).join('');
    return `<div class="form-team">
      <div class="form-head">${crestHtml(team)}<b>${esc(team.name)}</b><span class="form-pills">${pills}</span></div>
      <ul class="form-list">${rows}</ul>
    </div>`;
  };
  const html = block(t.home) + block(t.away);
  return html ? `<section class="mc-card"><h3>${tr('mc.form')}</h3><div class="form-grid">${html}</div></section>` : '';
}

function evIcon(e) {
  if (e.goal) return '⚽';
  if (e.red) return '<i class="card-ico red"></i>';
  if (e.yellow) return '<i class="card-ico yellow"></i>';
  if (e.sub) return '<span class="sub-ico">⇄</span>';
  return '•';
}

function timelineHtml(events, t) {
  if (!events.length) return '';
  const rows = events.map((e) => {
    let body;
    if (e.sub) {
      body = `<span class="sub-in">↑ ${playerLinkHtml(e.players[0]?.id, e.players[0]?.name || '')}</span> <span class="sub-out">↓ ${playerLinkHtml(e.players[1]?.id, e.players[1]?.name || '')}</span>`;
    } else {
      const tags = [e.pen ? tr('ev.pen') : '', e.own ? tr('ev.og') : ''].filter(Boolean).map((x) => ` <span class="note">(${esc(x)})</span>`).join('');
      const assist = e.goal && e.players[1]?.name ? ` <span class="note">${esc(e.players[1].name)}</span>` : '';
      body = `${playerLinkHtml(e.players[0]?.id, e.players[0]?.name || '')}${tags}${assist}`;
    }
    const cell = `<span class="ico">${evIcon(e)}</span> ${body}`;
    const isHome = e.teamId === t.home.id;
    return `<li><span class="ev-home">${isHome ? cell : ''}</span><span class="min">${esc(e.minute)}</span><span>${isHome ? '' : cell}</span></li>`;
  }).join('');
  return `<section class="mc-card"><h3>${tr('mc.timeline')}</h3><ul class="timeline mc-timeline">${rows}</ul></section>`;
}

function infoHtml(s, t) {
  const g = s.gameInfo || {};
  const items = [
    [tr('mc.kickoff'), t.date.toLocaleString(uiLocale(), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })],
    [tr('mc.competition'), t.league],
    [tr('mc.venue'), [g.venue?.fullName, g.venue?.address?.city].filter(Boolean).join(', ')],
    [tr('mc.attendance'), g.attendance ? Number(g.attendance).toLocaleString(uiLocale()) : ''],
    [tr('mc.referee'), (g.officials || []).map((o) => o.displayName || o.fullName).filter(Boolean)[0] || ''],
  ].filter(([, v]) => v);
  return `<section class="mc-card"><h3>${tr('mc.info')}</h3>
    <dl class="mc-info">${items.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
  </section>`;
}

function contrastText(hex) {
  const h = String(hex || '').replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(h)) return '#fff';
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#0b1014' : '#fff';
}

function pitchHtml(home, away, events, t, ratings = null) {
  const marks = new Map();
  for (const e of events) {
    const add = (id, m) => { if (!id) return; marks.set(id, [...(marks.get(id) || []), m]); };
    if (e.goal && !e.own) add(e.players[0]?.id, 'goal');
    if (e.goal && e.own) add(e.players[0]?.id, 'og');
    if (e.yellow) add(e.players[0]?.id, 'yellow');
    if (e.red) add(e.players[0]?.id, 'red');
    if (e.sub) add(e.players[1]?.id, 'off');
  }
  const markHtml = (id) => (marks.get(id) || []).map((m) => (
    m === 'goal' ? '<i class="pm goal">⚽</i>' : m === 'og' ? '<i class="pm goal og">⚽</i>'
      : m === 'yellow' ? '<i class="pm card yellow"></i>' : m === 'red' ? '<i class="pm card red"></i>'
        : '<i class="pm off">↓</i>')).join('');

  const place = (lineup, isHome) => {
    const teamName = isHome ? t.home.name : t.away.name;
    if (!lineup) return '';
    const rows = lineupRows(lineup.players.filter((p) => p.starter), lineup.formation);
    const bg = /^[0-9a-f]{6}$/i.test(lineup.color) ? `#${lineup.color}` : (isHome ? '#22c55e' : '#e2e8f0');
    const fg = contrastText(bg);
    const n = rows.length;
    return rows.map((row, ri) => {
      // Home defends the bottom goal, away the top goal; rows spread to the halfway line.
      const depth = n > 1 ? ri / (n - 1) : 0;
      const y = isHome ? 94 - depth * 40 : 6 + depth * 40;
      return row.map((p, ci) => {
        let x = ((ci + 1) / (row.length + 1)) * 100;
        if (!isHome) x = 100 - x; // the away team faces the other way
        return `<a class="pp" href="${playerHref(p.id)}" style="left:${x}%;top:${y}%">
          <span class="pp-face">${playerPhotoHtml(p.name, teamName, 'pp-photo')}<span class="pp-num" style="background:${bg};color:${fg}">${esc(p.jersey)}</span></span>
          <span class="pp-marks">${markHtml(p.id)}</span>${ratingBadge(ratings?.get(p.id)?.rating, 'on-pitch')}
          <span class="pp-name">${esc(p.short)}</span>
        </a>`;
      }).join('');
    }).join('');
  };
  return `<div class="pitch">
    <div class="pitch-lines"><i class="half"></i><i class="circle"></i><i class="box top"></i><i class="box bottom"></i><i class="six top"></i><i class="six bottom"></i></div>
    ${place(away, false)}${place(home, true)}
  </div>`;
}

function benchHtml(team, lineup, events, ratings = null) {
  if (!lineup) return '';
  const subMinute = new Map(events.filter((e) => e.sub).map((e) => [e.players[0]?.id, e.minute]));
  const bench = lineup.players.filter((p) => !p.starter).sort((a, b) => b.subIn - a.subIn);
  if (!bench.length) return '';
  return `<div class="bench">
    <div class="bench-head">${crestHtml(team)}<b>${esc(team.name)}</b>${lineup.formation ? `<span class="formation">${esc(lineup.formation)}</span>` : ''}</div>
    <ul>${bench.map((p) => `<li class="${p.subIn ? 'came-on' : ''}">
        <span class="jersey">${esc(p.jersey)}</span>
        <span class="b-name">${playerPhotoHtml(p.name, team.name, 'b-photo')}${playerLinkHtml(p.id, p.name)}</span>
        ${p.subIn ? `<span class="b-sub">↑ ${esc(subMinute.get(p.id) || '')} ${esc(tr('mc.subFor', { player: p.subFor }))}</span>` : `<span class="b-pos">${esc(p.pos === 'SUB' ? '' : p.pos)}</span>`}
        ${p.subIn ? ratingBadge(ratings?.get(p.id)?.rating, 'on-bench') : ''}
      </li>`).join('')}</ul>
  </div>`;
}

function lineupsHtml(s, t, events, ratings = null) {
  let home = rosterOf(s, t.home.id);
  let away = rosterOf(s, t.away.id);
  const confirmed = home.players.some((p) => p.starter) && away.players.some((p) => p.starter);
  let note = '';
  if (!confirmed) {
    const eh = mc.expected[t.home.id];
    const ea = mc.expected[t.away.id];
    if (eh === undefined || ea === undefined) return `<div class="league">${'<div class="skeleton"></div>'.repeat(5)}</div>`;
    if (!eh && !ea) return `<div class="empty"><span class="big">📋</span>${tr('mc.noLineups')}</div>`;
    home = eh; away = ea;
    const from = [eh, ea].filter(Boolean).map((x) => `${esc(x === eh ? t.home.name : t.away.name)}: ${esc(tr('mc.lastVs', { team: x.from.opponent, date: x.from.date.toLocaleDateString(uiLocale(), { day: 'numeric', month: 'short' }) }))}`).join(' · ');
    note = `<div class="mc-banner"><b>${tr('mc.expected')}</b> ${tr('mc.expectedNote')}<br><span class="mc-note">${from}</span></div>`;
  }
  const label = (team, lineup) => (lineup ? `<span class="pitch-label">${crestHtml(team)}${esc(team.short || team.name)} <b>${esc(lineup.formation || '')}</b></span>` : '');
  return `${note}
    <section class="mc-card lineups-card">
      ${confirmed ? `<h3>${tr('mc.confirmed')}</h3>` : ''}
      <div class="pitch-wrap">
        <div class="pitch-top">${label(t.away, away)}</div>
        ${pitchHtml(home, away, confirmed ? events : [], t, confirmed ? ratings : null)}
        <div class="pitch-bottom">${label(t.home, home)}</div>
      </div>
    </section>
    ${confirmed ? `<section class="mc-card"><h3>${tr('mc.subs')}</h3><div class="bench-grid">${benchHtml(t.home, home, events, ratings)}${benchHtml(t.away, away, events, ratings)}</div></section>` : ''}`;
}

const MC_STATS = [
  ['possessionPct', 's.possession', 'pct100'], ['totalShots', 's.shots'], ['shotsOnTarget', 's.onTarget'],
  ['blockedShots', 's.blocked'], ['wonCorners', 's.corners'], ['offsides', 's.offsides'], ['saves', 's.saves'],
  ['totalPasses', 's.passes'], ['passPct', 's.passPct', 'pct1'], ['totalCrosses', 's.crosses'],
  ['totalLongBalls', 's.longBalls'], ['totalTackles', 's.tackles'], ['interceptions', 's.interceptions'],
  ['totalClearance', 's.clearances'], ['foulsCommitted', 's.fouls'], ['yellowCards', 's.yellow'], ['redCards', 's.red'],
];
function statsHtml(s, t) {
  const of = (id) => Object.fromEntries(((s.boxscore?.teams || []).find((x) => String(x.team?.id) === id)?.statistics || [])
    .map((x) => [x.name, x.displayValue]));
  const h = of(t.home.id);
  const a = of(t.away.id);
  const rows = MC_STATS.filter(([k]) => h[k] != null && a[k] != null).map(([k, key, kind]) => {
    let hv = parseFloat(h[k]) || 0;
    let av = parseFloat(a[k]) || 0;
    let hs = h[k];
    let as = a[k];
    if (kind === 'pct1') { hv *= 100; av *= 100; hs = `${Math.round(hv)}%`; as = `${Math.round(av)}%`; }
    if (kind === 'pct100') { hs = `${h[k]}%`; as = `${a[k]}%`; }
    const total = hv + av || 1;
    const lead = hv > av ? 'h' : av > hv ? 'a' : '';
    return `<div class="mc-stat">
      <div class="stat-head"><span class="${lead === 'h' ? 'lead' : ''}">${esc(hs)}</span><span>${tr(key)}</span><span class="${lead === 'a' ? 'lead' : ''}">${esc(as)}</span></div>
      <div class="stat-bar"><i class="h" style="flex:${hv / total}"></i><i class="a" style="flex:${av / total}"></i></div>
    </div>`;
  });
  if (t.state === 'pre' || rows.length < 3) return `<div class="empty"><span class="big">📊</span>${tr('mc.noStats')}</div>`;
  return `<section class="mc-card">
    <div class="stats-teams">${crestHtml(t.home)}<b>${esc(t.home.short || t.home.name)}</b><span></span><b>${esc(t.away.short || t.away.name)}</b>${crestHtml(t.away)}</div>
    <div class="stats">${rows.join('')}</div>
  </section>`;
}

function commentaryHtml(s) {
  const items = [...(s.commentary || [])].filter((c) => c.text).sort((a, b) => (b.sequence ?? 0) - (a.sequence ?? 0));
  if (items.length < 2) return `<div class="empty"><span class="big">🎙️</span>${tr('mc.noCommentary')}</div>`;
  return `<section class="mc-card"><ul class="commentary">${items.map((c) => {
    const txt = c.text;
    const cls = /^goal!/i.test(txt) ? 'goal' : /red card/i.test(txt) ? 'red' : /yellow card/i.test(txt) ? 'yellow' : /^substitution/i.test(txt) ? 'sub' : '';
    return `<li class="${cls}"><span class="c-min">${esc(c.time?.displayValue || '')}</span><span class="c-text">${esc(txt)}</span></li>`;
  }).join('')}</ul><p class="mc-note">${tr('mc.commentaryNote')}</p></section>`;
}

function renderMatch() {
  const s = mc.data;
  if (!s) return;
  const t = mcTeams(s);
  const events = keyEventsOf(s);
  const ratings = matchRatings(s, t, events); // null until full time
  const tabs = MC_TABS.map((id) => `<a class="tab${id === mc.tab ? ' active' : ''}" href="#/match/${esc(mc.id)}/${id}">${tr(`mc.${id}`)}</a>`).join('');
  let body = '';
  if (mc.tab === 'overview') {
    body = potmHtml(ratings, t) + winProbHtml(winProbability(s, t), t) + watchHtml(s, t) + timelineHtml(events, t)
      + videosHtml(s, t) + formHtml(s, t) + infoHtml(s, t);
  } else if (mc.tab === 'lineups') {
    body = lineupsHtml(s, t, events, ratings);
  } else if (mc.tab === 'ratings') {
    body = ratingsTabHtml(ratings, t);
  } else if (mc.tab === 'stats') {
    body = statsHtml(s, t);
  } else {
    body = commentaryHtml(s);
  }
  mcEl.innerHTML = `
    <div class="mc-top"><button class="mc-back" data-mc-back><span class="back-ico">‹</span> ${tr('mc.back')}</button></div>
    ${headerHtml(s, t, events)}
    <div class="tabs subtabs mc-tabs">${tabs}</div>
    ${body}`;
  ui.updated.textContent = tr('updated', { time: timeStr(new Date()) });
}

async function loadExpected(s) {
  const t = mcTeams(s);
  const confirmed = rosterOf(s, t.home.id).players.some((p) => p.starter);
  if (confirmed) return;
  for (const team of [t.home, t.away]) {
    if (mc.expected[team.id] !== undefined) continue;
    try { mc.expected[team.id] = await expectedLineup(s, team.id); } catch { mc.expected[team.id] = null; }
  }
}

async function showMatch(id, tab, force = false) {
  const token = ++mc.token;
  const changed = id !== mc.id;
  mc.tab = tab;
  if (changed) {
    mc.id = id; mc.data = null; mc.expected = {};
    mcEl.innerHTML = `<div class="mc-top"><button class="mc-back" data-mc-back><span class="back-ico">‹</span> ${tr('mc.back')}</button></div>${loadingHtml(6)}`;
  } else if (mc.data && !force) {
    renderMatch();
  }
  clearTimeout(mc.timer);
  try {
    const s = await getJSON(summaryUrl(id), { force: force || changed });
    if (token !== mc.token) return;
    mc.data = s;
    renderMatch();
    if (mc.tab === 'lineups') { await loadExpected(s); if (token === mc.token) renderMatch(); }
    if (mcTeams(s).state === 'in') mc.timer = setTimeout(() => showMatch(mc.id, mc.tab, true), 30_000);
  } catch (err) {
    if (token !== mc.token) return;
    mcEl.innerHTML = `<div class="mc-top"><button class="mc-back" data-mc-back><span class="back-ico">‹</span> ${tr('mc.back')}</button></div>${errorHtml(err.message)}`;
  }
}

mcEl.addEventListener('click', (e) => {
  if (!e.target.closest('[data-mc-back]')) return;
  if (history.length > 1 && window.GoalLineViews?.cameFromApp()) history.back();
  else location.hash = '#/scores';
});

window.GoalLineMatch = {
  show: (id, tab, force) => showMatch(id, MC_TABS.includes(tab) ? tab : 'overview', force),
  hide: () => { clearTimeout(mc.timer); },
  rerender: () => renderMatch(),
};
