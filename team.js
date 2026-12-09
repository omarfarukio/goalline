'use strict';

/* GoalLine — Team page (#/team/<id>/<tab>): header, next match, form, a slice of the
 * league table, top scorers, fixtures, results and the squad. Team info and schedules
 * come for all competitions at once; the squad and table use the team's main league. */

const TEAM_TABS = ['overview', 'fixtures', 'results', 'squad'];
const tm = { id: null, tab: 'overview', token: 0, info: null, results: null, fixtures: null, roster: null, table: null };
const tmEl = document.getElementById('teamView');
const TEAM_API = 'https://site.api.espn.com/apis/site/v2/sports/soccer';

function teamHref(id, tab) { return id ? `#/team/${encodeURIComponent(id)}${tab ? `/${tab}` : ''}` : ''; }
function teamLinkHtml(id, name, cls = 't-link') {
  return id ? `<a class="${cls}" href="${teamHref(id)}">${esc(name)}</a>` : esc(name);
}

// Pre-season and friendly tournaments don't count for form or results.
const isFriendly = (name) => /friendl|emirates cup|trofeo|gamper|audi cup|club world challenge/i.test(name || '');

function scheduleEvents(json, teamId) {
  return (json?.events || []).map((ev) => {
    const c = ev.competitions?.[0] || {};
    const me = (c.competitors || []).find((x) => String(x.team?.id ?? x.id) === teamId) || {};
    const opp = (c.competitors || []).find((x) => x !== me) || {};
    const st = c.status?.type || ev.status?.type || {};
    const score = (x) => x.score?.displayValue ?? x.score ?? '';
    const ms = Number(score(me)); const os = Number(score(opp));
    let result = '';
    if (st.state === 'post' && score(me) !== '') result = me.winner ? 'W' : opp.winner ? 'L' : ms > os ? 'W' : ms < os ? 'L' : 'D';
    return {
      id: String(ev.id),
      date: new Date(ev.date),
      comp: ev.league?.name || ev.league?.abbreviation || c.altGameNote || '',
      home: me.homeAway === 'home',
      opp: { id: String(opp.team?.id ?? ''), name: opp.team?.displayName || opp.team?.name || '', logo: opp.team?.logos?.[0]?.href || opp.team?.logo || '' },
      score: `${score(me)}–${score(opp)}`,
      state: st.state || 'pre',
      detail: st.shortDetail || '',
      result,
    };
  }).filter((e) => !isFriendly(e.comp));
}

function flatStats(athlete) {
  const out = {};
  for (const cat of athlete.statistics?.splits?.categories || []) {
    for (const s of cat.stats || []) out[s.name] = Number(s.value) || 0;
  }
  return out;
}

/* ---------------- Rendering ---------------- */

function tmTop() {
  return `<div class="mc-top"><button class="mc-back" data-tm-back><span class="back-ico">‹</span> ${tr('mc.back')}</button></div>`;
}

function teamHeaderHtml(t) {
  const logo = t.logos?.[0]?.href || '';
  const rec = t.record?.items?.[0]?.summary || '';
  const [w, d, l] = rec.split('-');
  return `<div class="team-header" style="--team:#${/^[0-9a-f]{6}$/i.test(t.color || '') ? t.color : '22c55e'}">
    ${crestHtml({ name: t.displayName, logo })}
    <div class="team-main">
      <h1>${esc(t.displayName)} ${favStarHtml({ id: t.id, name: t.displayName, logo })}</h1>
      ${t.standingSummary ? `<div class="team-standing">${esc(t.standingSummary)}</div>` : ''}
      <div class="team-meta">
        ${rec ? `<span class="team-rec"><b>${esc(w || '0')}</b> ${tr('h.w')} · <b>${esc(d || '0')}</b> ${tr('h.d')} · <b>${esc(l || '0')}</b> ${tr('h.l')}</span>` : ''}
        <a class="tm-small" href="${esc(transfermarktSearch(t.displayName))}" target="_blank" rel="noopener">💶 ${esc(tr('t.squadValue'))} ↗</a>
      </div>
    </div>
  </div>`;
}

function fixtureRowHtml(e) {
  const when = e.date.toLocaleDateString(uiLocale(), { weekday: 'short', day: 'numeric', month: 'short' });
  const right = e.state === 'post'
    ? `<span class="fx-score">${esc(e.score)}</span><span class="res ${RES_CLASS[e.result] || ''}">${esc(tr(`res.${e.result}`))}</span>`
    : e.state === 'in'
      ? `<span class="fx-live"><span class="dot"></span>${esc(e.detail)}</span><span class="fx-score">${esc(e.score)}</span>`
      : `<span class="fx-time">${esc(timeStr(e.date))}</span>`;
  return `<a class="fx-row" href="#/match/${esc(e.id)}">
    <span class="fx-date">${esc(when)}<small>${esc(e.comp)}</small></span>
    <span class="fx-opp"><span class="fx-ha">${e.home ? tr('tm.home') : tr('tm.away')}</span>${crestHtml(e.opp)}<span class="team-name">${esc(e.opp.name)}</span></span>
    <span class="fx-right">${right}</span>
  </a>`;
}

function nextMatchHtml() {
  const next = (tm.fixtures || []).find((e) => e.state !== 'post');
  if (!next) return '';
  return `<section class="mc-card"><h3>${tr('tm.next')}</h3><div class="fx-list">${fixtureRowHtml(next)}</div></section>`;
}

function formCardHtml() {
  const last = (tm.results || []).filter((e) => e.state === 'post').slice(0, 5);
  if (!last.length) return '';
  const pills = [...last].reverse().map((e) => `<a class="res ${RES_CLASS[e.result] || ''}" href="#/match/${esc(e.id)}" title="${esc(e.opp.name)} ${esc(e.score)}">${esc(tr(`res.${e.result}`))}</a>`).join('');
  return `<section class="mc-card"><h3>${tr('mc.form')} <span class="form-pills">${pills}</span></h3>
    <div class="fx-list">${last.map(fixtureRowHtml).join('')}</div></section>`;
}

function tableSliceHtml(t) {
  const group = (tm.table?.children || []).find((g) => (g.standings?.entries || []).some((e) => String(e.team?.id) === String(t.id)));
  if (!group) return '';
  const entries = [...group.standings.entries].sort((a, b) => Number(stat(a, 'rank')) - Number(stat(b, 'rank')));
  const i = entries.findIndex((e) => String(e.team?.id) === String(t.id));
  const from = Math.max(0, Math.min(i - 2, entries.length - 5));
  const rows = entries.slice(from, from + 5).map((e) => `<tr class="${String(e.team.id) === String(t.id) ? 'me' : ''}">
      <td class="pos-cell">${esc(stat(e, 'rank'))}</td>
      <td class="team-cell"><span class="team-inline">${teamLogo(e.team)}${teamLinkHtml(e.team.id, e.team.displayName, 'team-name t-link')}</span></td>
      <td>${esc(stat(e, 'gamesPlayed'))}</td><td class="gd">${esc(stat(e, 'pointDifferential'))}</td><td class="pts">${esc(stat(e, 'points'))}</td>
    </tr>`).join('');
  const slug = t.defaultLeague?.slug || '';
  const full = COMPETITIONS.some((c) => c.slug === slug) ? `<a class="side-link" href="#/leagues/${esc(slug)}/table">${tr('tm.fullTable')} ›</a>` : '';
  return `<section class="league table-card">
    <div class="league-head"><span class="league-title">${esc(t.defaultLeague?.name || '')}</span>${full}</div>
    <div class="table-scroll"><table class="standings mini-table">
      <thead><tr><th>#</th><th class="team-cell">${tr('h.team')}</th><th>${tr('h.p')}</th><th>${tr('h.gd')}</th><th>${tr('h.pts')}</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
  </section>`;
}

function topScorersHtml(t) {
  const list = (tm.roster || []).map((a) => ({ a, s: flatStats(a) }))
    .filter((x) => (x.s.totalGoals || 0) + (x.s.goalAssists || 0) > 0)
    .sort((x, y) => (y.s.totalGoals || 0) - (x.s.totalGoals || 0) || (y.s.goalAssists || 0) - (x.s.goalAssists || 0))
    .slice(0, 5);
  if (!list.length) return '';
  return `<section class="mc-card"><h3>${tr('tm.topScorers')} <span class="pl-sub">${esc(t.defaultLeague?.name || '')}</span></h3>
    <ul class="rate-list">${list.map(({ a, s }) => `<li>
      <a class="rate-player" href="${playerHref(a.id)}">${playerPhotoHtml(a.displayName, t.displayName, 'b-photo')}<span>${esc(a.displayName)}</span></a>
      <span class="rate-bits">⚽ ${s.totalGoals || 0} · 🅰️ ${s.goalAssists || 0}</span>
      <span class="sq-apps">${s.appearances || 0} ${tr('tm.appsShort')}</span>
    </li>`).join('')}</ul></section>`;
}

const POS_ORDER = ['Goalkeeper', 'Defender', 'Midfielder', 'Forward'];
function squadHtml(t) {
  if (!tm.roster) return `<div class="league">${'<div class="skeleton"></div>'.repeat(6)}</div>`;
  if (!tm.roster.length) return `<div class="empty"><span class="big">👥</span>${tr('tm.noSquad')}</div>`;
  const groups = new Map(POS_ORDER.map((p) => [p, []]));
  for (const a of tm.roster) {
    const p = a.position?.displayName || 'Midfielder';
    if (!groups.has(p)) groups.set(p, []);
    groups.get(p).push(a);
  }
  const block = ([pos, list]) => {
    if (!list.length) return '';
    list.sort((x, y) => (Number(x.jersey) || 99) - (Number(y.jersey) || 99));
    return `<section class="mc-card"><h3>${esc(STRINGS.en[`pos.${pos}`] ? tr(`pos.${pos}`) : pos)} <span class="pl-sub">${list.length}</span></h3>
      <ul class="squad-list">${list.map((a) => {
        const s = flatStats(a);
        const inj = (a.injuries || [])[0];
        return `<li>
          <a class="sq-player" href="${playerHref(a.id)}">
            <span class="sq-num">${esc(a.jersey || '')}</span>
            ${playerPhotoHtml(a.displayName, t.displayName, 'sq-photo')}
            <span class="sq-name"><b>${esc(a.displayName)}</b>
              <small>${a.flag?.href ? `<img class="sq-flag" src="${esc(a.flag.href)}" alt="">` : ''}${esc(a.citizenship || '')}${a.age ? ` · ${a.age}` : ''}${inj ? ` · <span class="sq-inj">🩹 ${esc(inj.status || inj.type?.description || tr('tm.injured'))}</span>` : ''}</small>
            </span>
          </a>
          <span class="sq-stats"><span><b>${s.appearances || 0}</b><small>${tr('tm.appsShort')}</small></span><span><b>${s.totalGoals || 0}</b><small>${tr('h.g')}</small></span><span><b>${s.goalAssists || 0}</b><small>${tr('h.a')}</small></span></span>
        </li>`;
      }).join('')}</ul></section>`;
  };
  return [...groups.entries()].map(block).join('') + `<p class="table-note">${tr('tm.squadNote', { league: esc(t.defaultLeague?.name || '') })}</p>`;
}

function listHtml(list, emptyKey) {
  if (!list) return `<div class="league">${'<div class="skeleton"></div>'.repeat(6)}</div>`;
  if (!list.length) return `<div class="empty"><span class="big">📅</span>${tr(emptyKey)}</div>`;
  // Group by month for long lists.
  let last = '';
  const rows = list.map((e) => {
    const m = e.date.toLocaleDateString(uiLocale(), { month: 'long', year: 'numeric' });
    const head = m !== last ? `<div class="fx-month">${esc(m)}</div>` : '';
    last = m;
    return head + fixtureRowHtml(e);
  }).join('');
  return `<section class="mc-card"><div class="fx-list">${rows}</div></section>`;
}

function renderTeam() {
  const t = tm.info;
  if (!t) return;
  const tabs = TEAM_TABS.map((id) => `<a class="tab${id === tm.tab ? ' active' : ''}" href="${teamHref(t.id, id)}">${tr(`tm.${id}`)}</a>`).join('');
  let body = '';
  if (tm.tab === 'overview') {
    body = nextMatchHtml() + formCardHtml() + tableSliceHtml(t) + topScorersHtml(t)
      + (tm.fixtures ? `<section class="mc-card"><h3>${tr('tm.upcoming')} <a class="side-link" href="${teamHref(t.id, 'fixtures')}">${tr('tm.all')} ›</a></h3><div class="fx-list">${tm.fixtures.filter((e) => e.state !== 'post').slice(1, 5).map(fixtureRowHtml).join('') || `<p class="mc-note">${tr('tm.noFixtures')}</p>`}</div></section>` : '');
    if (!tm.results && !tm.fixtures) body = `<div class="league">${'<div class="skeleton"></div>'.repeat(5)}</div>`;
  } else if (tm.tab === 'fixtures') {
    body = listHtml(tm.fixtures && tm.fixtures.filter((e) => e.state !== 'post'), 'tm.noFixtures');
  } else if (tm.tab === 'results') {
    body = listHtml(tm.results && tm.results.filter((e) => e.state === 'post'), 'tm.noResults');
  } else {
    body = squadHtml(t);
  }
  tmEl.innerHTML = tmTop() + teamHeaderHtml(t) + `<div class="tabs subtabs mc-tabs">${tabs}</div>` + body;
  ui.updated.textContent = tr('updated', { time: timeStr(new Date()) });
}

async function showTeam(id, tab, force = false) {
  const token = ++tm.token;
  tm.tab = TEAM_TABS.includes(tab) ? tab : 'overview';
  if (id !== tm.id || force) {
    Object.assign(tm, { id, info: null, results: null, fixtures: null, roster: null, table: null });
    tmEl.innerHTML = tmTop() + loadingHtml(5);
  } else if (tm.info) {
    renderTeam();
    return;
  }
  try {
    // ESPN's team-info address doesn't allow browser requests, but the schedule includes
    // the team header (name, colour, logo, record, position) and does.
    const sched = await getJSON(`${TEAM_API}/all/teams/${encodeURIComponent(id)}/schedule`, { force });
    if (token !== tm.token) return;
    const st = sched.team || {};
    tm.info = {
      id: String(st.id || id),
      displayName: st.displayName || st.name || '',
      color: st.color || '',
      logos: [{ href: st.logo || clubLogoUrl(id) }],
      record: { items: [{ summary: st.recordSummary || '' }] },
      standingSummary: st.standingSummary || '',
      defaultLeague: { slug: '', name: '' },
    };
    tm.results = scheduleEvents(sched, String(id)).sort((a, b) => b.date - a.date);
    renderTeam();
    const done = () => { if (token === tm.token) renderTeam(); };
    getJSON(`${TEAM_API}/all/teams/${encodeURIComponent(id)}/schedule?fixture=true`, { force })
      .then((j) => { tm.fixtures = scheduleEvents(j, String(id)).sort((a, b) => a.date - b.date); done(); })
      .catch(() => { tm.fixtures = []; done(); });

    // The club's main league (for squad stats and the table) comes from the "core" API.
    let slug = '';
    try {
      const core = await getJSON(`https://sports.core.api.espn.com/v2/sports/soccer/teams/${encodeURIComponent(id)}`);
      slug = ((core.defaultLeague?.$ref || '').match(/leagues\/([^/?]+)/) || [])[1] || '';
    } catch { /* no league: squad/table are skipped */ }
    if (token !== tm.token) return;
    const comp = COMPETITIONS.find((c) => c.slug === slug);
    tm.info.defaultLeague = { slug, name: comp?.name || '' };
    if (slug) {
      getJSON(`${TEAM_API}/${encodeURIComponent(slug)}/teams/${encodeURIComponent(id)}/roster`, { force })
        .then((j) => { tm.roster = j.athletes || []; done(); })
        .catch(() => { tm.roster = []; done(); });
      getJSON(urls.standings(slug), { force }).then((j) => {
        tm.table = j;
        if (!tm.info.defaultLeague.name) tm.info.defaultLeague.name = j.name || '';
        done();
      }).catch(() => {});
    } else {
      tm.roster = [];
      done();
    }
  } catch (err) {
    if (token !== tm.token) return;
    tmEl.innerHTML = tmTop() + errorHtml(err.message);
  }
}

tmEl.addEventListener('click', (e) => {
  if (!e.target.closest('[data-tm-back]')) return;
  if (history.length > 1 && window.GoalLineViews?.cameFromApp()) history.back();
  else location.hash = '#/scores';
});

window.GoalLineTeam = {
  show: (id, tab, force) => showTeam(id, tab, force),
};
