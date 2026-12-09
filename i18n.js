'use strict';

/* GoalLine — interface translations.
 * tr('key', { n, ... }) returns the text in the chosen language (English if missing).
 * A value can be a plural object { one, two, few, many, other } chosen with Intl.PluralRules.
 * Team names, player names and news stories come from ESPN and stay in English. */

const LANGS = [
  { code: 'en', name: 'English', locale: undefined },
  { code: 'es', name: 'Español', locale: 'es-ES' },
  { code: 'pt', name: 'Português', locale: 'pt-BR' },
  { code: 'fr', name: 'Français', locale: 'fr-FR' },
  { code: 'de', name: 'Deutsch', locale: 'de-DE' },
  { code: 'ar', name: 'العربية', locale: 'ar-u-nu-latn', dir: 'rtl' },
  { code: 'hi', name: 'हिन्दी', locale: 'hi-IN-u-nu-latn' },
  { code: 'bn', name: 'বাংলা', locale: 'bn-BD-u-nu-latn' },
];

const STRINGS = {
  en: {
    'nav.scores': 'Live scores', 'nav.leagues': 'Leagues', 'nav.transfers': 'Transfer news',
    'tab.scores': 'Scores', 'tab.leagues': 'Leagues', 'tab.transfers': 'Transfers',
    loading: 'Loading…', updated: 'Updated {time}', install: 'Install app', refresh: 'Refresh now', language: 'Language',
    'f.all': 'All', 'f.live': 'Live', 'f.post': 'Finished', 'f.pre': 'Upcoming',
    search: 'Search team or league',
    today: 'Today', yesterday: 'Yesterday', tomorrow: 'Tomorrow',
    allLeagues: 'All leagues ({n})', otherComps: 'Other competitions', networkError: 'Network error',
    'st.HT': 'HT', 'st.LIVE': 'LIVE', 'st.FT': 'FT', 'st.AET': 'AET', 'st.FT-Pens': 'FT (pens)',
    'st.Postponed': 'Postponed', 'st.Canceled': 'Canceled', 'st.Abandoned': 'Abandoned',
    'st.Suspended': 'Suspended', 'st.Delayed': 'Delayed', 'st.Off': 'Off',
    vs: 'vs', pens: '({h}–{a} pens)',
    'ev.pen': 'pen', 'ev.og': 'OG', 'ev.shootout': 'shootout',
    noEvents: 'No goals or cards yet.',
    's.possession': 'Possession', 's.shots': 'Shots', 's.onTarget': 'Shots on target', 's.corners': 'Corners', 's.fouls': 'Fouls',
    matchCentre: 'Full match centre ↗',
    'err.scores': "Couldn't load scores ({err}).", 'err.check': 'Check your connection.', retry: 'Try again',
    'empty.live': 'No matches are live right now.', 'empty.search': 'No matches found for “{q}”.', 'empty.day': 'No matches on this day.',
    nLive: '{n} live', nMatches: { one: '{n} match', other: '{n} matches' },
    goal: 'GOAL!',
    'side.comps': 'Competitions', 'side.all': 'All competitions', 'side.tables': 'League tables',
    footer: 'Scores refresh every 30 seconds while matches are live. Data: ESPN public feeds.',
    iosInstall: 'To install: tap <b>Share</b> then <b>Add to Home Screen</b>.',
    'lt.table': 'Table', 'lt.scorers': 'Top scorers', 'lt.assists': 'Assists', 'lt.ratings': 'Ratings',
    'grp.club': 'Club competitions', 'grp.intl': 'International',
    'err.load': "Couldn't load this ({err}).",
    noTable: 'No table for this competition right now.',
    nTeams: { one: '{n} team', other: '{n} teams' }, nGroups: { one: '{n} group', other: '{n} groups' },
    'h.team': 'Team', 'h.p': 'P', 'h.w': 'W', 'h.d': 'D', 'h.l': 'L', 'h.gf': 'GF', 'h.ga': 'GA', 'h.gd': 'GD', 'h.pts': 'Pts',
    'h.played': 'Played', 'h.won': 'Won', 'h.drawn': 'Drawn', 'h.lost': 'Lost',
    'h.goalsFor': 'Goals for', 'h.goalsAgainst': 'Goals against', 'h.goalDiff': 'Goal difference', 'h.points': 'Points',
    'h.player': 'Player', 'h.apps': 'Apps', 'h.appsTitle': 'Appearances', 'h.perGame': 'Per game',
    'h.g': 'G', 'h.a': 'A', 'h.gaSum': 'G+A', 'h.rating': 'Rating',
    goals: 'Goals', assists: 'Assists', topN: 'Top {n}', noStats: 'No stats yet this season.',
    ratingsTitle: 'Player ratings', minApps: 'Min. {n} apps', notEnough: 'Not enough matches played yet.',
    ratingsNote: "GoalLine rating = 5 + 3 × (goals + assists) per appearance, capped at 10. Built from the top 50 scorers and top 50 assisters; it's not an official match rating.",
    'news.title': 'Transfer news', 'news.transfers': 'Transfers', 'news.all': 'All news', 'news.top5': 'All top 5',
    'news.rumour': 'Rumour', 'news.empty': 'No transfer stories right now. Try “All news”.',
    'c.England': 'England', 'c.Spain': 'Spain', 'c.Italy': 'Italy', 'c.Germany': 'Germany', 'c.France': 'France', 'c.Europe': 'Europe',
  },

  es: {
    'nav.scores': 'Resultados en vivo', 'nav.leagues': 'Ligas', 'nav.transfers': 'Fichajes',
    'tab.scores': 'Resultados', 'tab.leagues': 'Ligas', 'tab.transfers': 'Fichajes',
    loading: 'Cargando…', updated: 'Actualizado {time}', install: 'Instalar app', refresh: 'Actualizar', language: 'Idioma',
    'f.all': 'Todos', 'f.live': 'En vivo', 'f.post': 'Finalizados', 'f.pre': 'Próximos',
    search: 'Buscar equipo o liga',
    today: 'Hoy', yesterday: 'Ayer', tomorrow: 'Mañana',
    allLeagues: 'Todas las ligas ({n})', otherComps: 'Otras competiciones', networkError: 'Error de red',
    'st.HT': 'Desc.', 'st.LIVE': 'EN VIVO', 'st.FT': 'Final', 'st.AET': 'Prórr.', 'st.FT-Pens': 'Final (pen.)',
    'st.Postponed': 'Aplazado', 'st.Canceled': 'Cancelado', 'st.Abandoned': 'Suspendido',
    'st.Suspended': 'Interrumpido', 'st.Delayed': 'Retrasado', 'st.Off': 'Sin jugar',
    vs: 'vs', pens: '({h}–{a} pen.)',
    'ev.pen': 'pen.', 'ev.og': 'p.p.', 'ev.shootout': 'tanda',
    noEvents: 'Aún no hay goles ni tarjetas.',
    's.possession': 'Posesión', 's.shots': 'Tiros', 's.onTarget': 'Tiros a puerta', 's.corners': 'Córners', 's.fouls': 'Faltas',
    matchCentre: 'Ver partido completo ↗',
    'err.scores': 'No se pudieron cargar los resultados ({err}).', 'err.check': 'Revisa tu conexión.', retry: 'Reintentar',
    'empty.live': 'No hay partidos en vivo ahora.', 'empty.search': 'No se encontraron partidos para “{q}”.', 'empty.day': 'No hay partidos este día.',
    nLive: '{n} en vivo', nMatches: { one: '{n} partido', other: '{n} partidos' },
    goal: '¡GOL!',
    'side.comps': 'Competiciones', 'side.all': 'Todas las competiciones', 'side.tables': 'Clasificaciones',
    footer: 'Los resultados se actualizan cada 30 segundos durante los partidos. Datos: ESPN.',
    iosInstall: 'Para instalar: toca <b>Compartir</b> y luego <b>Añadir a pantalla de inicio</b>.',
    'lt.table': 'Clasificación', 'lt.scorers': 'Goleadores', 'lt.assists': 'Asistencias', 'lt.ratings': 'Valoraciones',
    'grp.club': 'Clubes', 'grp.intl': 'Selecciones',
    'err.load': 'No se pudo cargar ({err}).',
    noTable: 'No hay clasificación para esta competición ahora.',
    nTeams: { one: '{n} equipo', other: '{n} equipos' }, nGroups: { one: '{n} grupo', other: '{n} grupos' },
    'h.team': 'Equipo', 'h.p': 'PJ', 'h.w': 'G', 'h.d': 'E', 'h.l': 'P', 'h.gf': 'GF', 'h.ga': 'GC', 'h.gd': 'DG', 'h.pts': 'Pts',
    'h.played': 'Jugados', 'h.won': 'Ganados', 'h.drawn': 'Empatados', 'h.lost': 'Perdidos',
    'h.goalsFor': 'Goles a favor', 'h.goalsAgainst': 'Goles en contra', 'h.goalDiff': 'Diferencia de goles', 'h.points': 'Puntos',
    'h.player': 'Jugador', 'h.apps': 'PJ', 'h.appsTitle': 'Partidos jugados', 'h.perGame': 'Por partido',
    'h.g': 'G', 'h.a': 'A', 'h.gaSum': 'G+A', 'h.rating': 'Nota',
    goals: 'Goles', assists: 'Asistencias', topN: 'Top {n}', noStats: 'Aún no hay estadísticas esta temporada.',
    ratingsTitle: 'Valoración de jugadores', minApps: 'Mín. {n} partidos', notEnough: 'Aún no se han jugado suficientes partidos.',
    ratingsNote: 'Nota GoalLine = 5 + 3 × (goles + asistencias) por partido, máximo 10. Basada en los 50 máximos goleadores y asistentes; no es una nota oficial.',
    'news.title': 'Noticias de fichajes', 'news.transfers': 'Fichajes', 'news.all': 'Todas', 'news.top5': 'Top 5',
    'news.rumour': 'Rumor', 'news.empty': 'No hay noticias de fichajes ahora. Prueba “Todas”.',
    'c.England': 'Inglaterra', 'c.Spain': 'España', 'c.Italy': 'Italia', 'c.Germany': 'Alemania', 'c.France': 'Francia', 'c.Europe': 'Europa',
  },

  pt: {
    'nav.scores': 'Placar ao vivo', 'nav.leagues': 'Ligas', 'nav.transfers': 'Transferências',
    'tab.scores': 'Placar', 'tab.leagues': 'Ligas', 'tab.transfers': 'Mercado',
    loading: 'Carregando…', updated: 'Atualizado {time}', install: 'Instalar app', refresh: 'Atualizar', language: 'Idioma',
    'f.all': 'Todos', 'f.live': 'Ao vivo', 'f.post': 'Encerrados', 'f.pre': 'Próximos',
    search: 'Buscar time ou liga',
    today: 'Hoje', yesterday: 'Ontem', tomorrow: 'Amanhã',
    allLeagues: 'Todas as ligas ({n})', otherComps: 'Outras competições', networkError: 'Erro de rede',
    'st.HT': 'Intervalo', 'st.LIVE': 'AO VIVO', 'st.FT': 'Fim', 'st.AET': 'Prorr.', 'st.FT-Pens': 'Fim (pên.)',
    'st.Postponed': 'Adiado', 'st.Canceled': 'Cancelado', 'st.Abandoned': 'Abandonado',
    'st.Suspended': 'Suspenso', 'st.Delayed': 'Atrasado', 'st.Off': 'Não jogado',
    vs: 'x', pens: '({h}–{a} pên.)',
    'ev.pen': 'pên.', 'ev.og': 'contra', 'ev.shootout': 'pênaltis',
    noEvents: 'Nenhum gol ou cartão ainda.',
    's.possession': 'Posse de bola', 's.shots': 'Finalizações', 's.onTarget': 'Finalizações no gol', 's.corners': 'Escanteios', 's.fouls': 'Faltas',
    matchCentre: 'Ver partida completa ↗',
    'err.scores': 'Não foi possível carregar os placares ({err}).', 'err.check': 'Verifique sua conexão.', retry: 'Tentar novamente',
    'empty.live': 'Nenhuma partida ao vivo agora.', 'empty.search': 'Nenhuma partida encontrada para “{q}”.', 'empty.day': 'Nenhuma partida neste dia.',
    nLive: '{n} ao vivo', nMatches: { one: '{n} partida', other: '{n} partidas' },
    goal: 'GOL!',
    'side.comps': 'Competições', 'side.all': 'Todas as competições', 'side.tables': 'Classificações',
    footer: 'Os placares atualizam a cada 30 segundos durante os jogos. Dados: ESPN.',
    iosInstall: 'Para instalar: toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>.',
    'lt.table': 'Classificação', 'lt.scorers': 'Artilheiros', 'lt.assists': 'Assistências', 'lt.ratings': 'Notas',
    'grp.club': 'Clubes', 'grp.intl': 'Seleções',
    'err.load': 'Não foi possível carregar ({err}).',
    noTable: 'Sem classificação para esta competição no momento.',
    nTeams: { one: '{n} time', other: '{n} times' }, nGroups: { one: '{n} grupo', other: '{n} grupos' },
    'h.team': 'Time', 'h.p': 'J', 'h.w': 'V', 'h.d': 'E', 'h.l': 'D', 'h.gf': 'GP', 'h.ga': 'GC', 'h.gd': 'SG', 'h.pts': 'Pts',
    'h.played': 'Jogos', 'h.won': 'Vitórias', 'h.drawn': 'Empates', 'h.lost': 'Derrotas',
    'h.goalsFor': 'Gols pró', 'h.goalsAgainst': 'Gols contra', 'h.goalDiff': 'Saldo de gols', 'h.points': 'Pontos',
    'h.player': 'Jogador', 'h.apps': 'J', 'h.appsTitle': 'Jogos', 'h.perGame': 'Por jogo',
    'h.g': 'G', 'h.a': 'A', 'h.gaSum': 'G+A', 'h.rating': 'Nota',
    goals: 'Gols', assists: 'Assistências', topN: 'Top {n}', noStats: 'Ainda sem estatísticas nesta temporada.',
    ratingsTitle: 'Notas dos jogadores', minApps: 'Mín. {n} jogos', notEnough: 'Ainda não há jogos suficientes.',
    ratingsNote: 'Nota GoalLine = 5 + 3 × (gols + assistências) por jogo, máximo 10. Baseada nos 50 maiores artilheiros e garçons; não é uma nota oficial.',
    'news.title': 'Notícias de transferências', 'news.transfers': 'Transferências', 'news.all': 'Todas', 'news.top5': 'Top 5',
    'news.rumour': 'Rumor', 'news.empty': 'Nenhuma notícia de transferência agora. Tente “Todas”.',
    'c.England': 'Inglaterra', 'c.Spain': 'Espanha', 'c.Italy': 'Itália', 'c.Germany': 'Alemanha', 'c.France': 'França', 'c.Europe': 'Europa',
  },

  fr: {
    'nav.scores': 'Scores en direct', 'nav.leagues': 'Championnats', 'nav.transfers': 'Mercato',
    'tab.scores': 'Scores', 'tab.leagues': 'Ligues', 'tab.transfers': 'Mercato',
    loading: 'Chargement…', updated: 'Mis à jour {time}', install: 'Installer l’app', refresh: 'Actualiser', language: 'Langue',
    'f.all': 'Tous', 'f.live': 'En direct', 'f.post': 'Terminés', 'f.pre': 'À venir',
    search: 'Rechercher une équipe ou une ligue',
    today: 'Aujourd’hui', yesterday: 'Hier', tomorrow: 'Demain',
    allLeagues: 'Toutes les ligues ({n})', otherComps: 'Autres compétitions', networkError: 'Erreur réseau',
    'st.HT': 'MT', 'st.LIVE': 'DIRECT', 'st.FT': 'Fin', 'st.AET': 'A.P.', 'st.FT-Pens': 'Fin (t.a.b.)',
    'st.Postponed': 'Reporté', 'st.Canceled': 'Annulé', 'st.Abandoned': 'Arrêté',
    'st.Suspended': 'Suspendu', 'st.Delayed': 'Retardé', 'st.Off': 'Non joué',
    vs: 'vs', pens: '({h}–{a} t.a.b.)',
    'ev.pen': 'pén.', 'ev.og': 'c.s.c.', 'ev.shootout': 't.a.b.',
    noEvents: 'Pas encore de but ni de carton.',
    's.possession': 'Possession', 's.shots': 'Tirs', 's.onTarget': 'Tirs cadrés', 's.corners': 'Corners', 's.fouls': 'Fautes',
    matchCentre: 'Voir le match complet ↗',
    'err.scores': 'Impossible de charger les scores ({err}).', 'err.check': 'Vérifiez votre connexion.', retry: 'Réessayer',
    'empty.live': 'Aucun match en direct pour le moment.', 'empty.search': 'Aucun match trouvé pour « {q} ».', 'empty.day': 'Aucun match ce jour-là.',
    nLive: '{n} en direct', nMatches: { one: '{n} match', other: '{n} matchs' },
    goal: 'BUT !',
    'side.comps': 'Compétitions', 'side.all': 'Toutes les compétitions', 'side.tables': 'Classements',
    footer: 'Les scores se mettent à jour toutes les 30 secondes pendant les matchs. Données : ESPN.',
    iosInstall: 'Pour installer : touchez <b>Partager</b> puis <b>Sur l’écran d’accueil</b>.',
    'lt.table': 'Classement', 'lt.scorers': 'Buteurs', 'lt.assists': 'Passeurs', 'lt.ratings': 'Notes',
    'grp.club': 'Clubs', 'grp.intl': 'Sélections',
    'err.load': 'Chargement impossible ({err}).',
    noTable: 'Pas de classement pour cette compétition pour le moment.',
    nTeams: { one: '{n} équipe', other: '{n} équipes' }, nGroups: { one: '{n} groupe', other: '{n} groupes' },
    'h.team': 'Équipe', 'h.p': 'J', 'h.w': 'G', 'h.d': 'N', 'h.l': 'P', 'h.gf': 'BP', 'h.ga': 'BC', 'h.gd': 'Diff', 'h.pts': 'Pts',
    'h.played': 'Joués', 'h.won': 'Gagnés', 'h.drawn': 'Nuls', 'h.lost': 'Perdus',
    'h.goalsFor': 'Buts pour', 'h.goalsAgainst': 'Buts contre', 'h.goalDiff': 'Différence de buts', 'h.points': 'Points',
    'h.player': 'Joueur', 'h.apps': 'MJ', 'h.appsTitle': 'Matchs joués', 'h.perGame': 'Par match',
    'h.g': 'B', 'h.a': 'PD', 'h.gaSum': 'B+PD', 'h.rating': 'Note',
    goals: 'Buts', assists: 'Passes décisives', topN: 'Top {n}', noStats: 'Pas encore de statistiques cette saison.',
    ratingsTitle: 'Notes des joueurs', minApps: 'Min. {n} matchs', notEnough: 'Pas encore assez de matchs joués.',
    ratingsNote: 'Note GoalLine = 5 + 3 × (buts + passes décisives) par match, max 10. Basée sur les 50 meilleurs buteurs et passeurs ; ce n’est pas une note officielle.',
    'news.title': 'Actualités mercato', 'news.transfers': 'Transferts', 'news.all': 'Toutes', 'news.top5': 'Top 5',
    'news.rumour': 'Rumeur', 'news.empty': 'Aucune info mercato pour le moment. Essayez « Toutes ».',
    'c.England': 'Angleterre', 'c.Spain': 'Espagne', 'c.Italy': 'Italie', 'c.Germany': 'Allemagne', 'c.France': 'France', 'c.Europe': 'Europe',
  },

  de: {
    'nav.scores': 'Live-Ergebnisse', 'nav.leagues': 'Ligen', 'nav.transfers': 'Transfernews',
    'tab.scores': 'Ergebnisse', 'tab.leagues': 'Ligen', 'tab.transfers': 'Transfers',
    loading: 'Lädt…', updated: 'Aktualisiert {time}', install: 'App installieren', refresh: 'Aktualisieren', language: 'Sprache',
    'f.all': 'Alle', 'f.live': 'Live', 'f.post': 'Beendet', 'f.pre': 'Demnächst',
    search: 'Team oder Liga suchen',
    today: 'Heute', yesterday: 'Gestern', tomorrow: 'Morgen',
    allLeagues: 'Alle Ligen ({n})', otherComps: 'Andere Wettbewerbe', networkError: 'Netzwerkfehler',
    'st.HT': 'HZ', 'st.LIVE': 'LIVE', 'st.FT': 'Ende', 'st.AET': 'n.V.', 'st.FT-Pens': 'n.E.',
    'st.Postponed': 'Verlegt', 'st.Canceled': 'Abgesagt', 'st.Abandoned': 'Abgebrochen',
    'st.Suspended': 'Unterbrochen', 'st.Delayed': 'Verspätet', 'st.Off': 'Nicht gespielt',
    vs: 'vs', pens: '({h}–{a} i.E.)',
    'ev.pen': 'Elfm.', 'ev.og': 'ET', 'ev.shootout': 'Elfmeterschießen',
    noEvents: 'Noch keine Tore oder Karten.',
    's.possession': 'Ballbesitz', 's.shots': 'Schüsse', 's.onTarget': 'Schüsse aufs Tor', 's.corners': 'Ecken', 's.fouls': 'Fouls',
    matchCentre: 'Zum Spielbericht ↗',
    'err.scores': 'Ergebnisse konnten nicht geladen werden ({err}).', 'err.check': 'Bitte Verbindung prüfen.', retry: 'Erneut versuchen',
    'empty.live': 'Gerade laufen keine Spiele.', 'empty.search': 'Keine Spiele für „{q}“ gefunden.', 'empty.day': 'An diesem Tag keine Spiele.',
    nLive: '{n} live', nMatches: { one: '{n} Spiel', other: '{n} Spiele' },
    goal: 'TOR!',
    'side.comps': 'Wettbewerbe', 'side.all': 'Alle Wettbewerbe', 'side.tables': 'Tabellen',
    footer: 'Ergebnisse werden während der Spiele alle 30 Sekunden aktualisiert. Daten: ESPN.',
    iosInstall: 'Zum Installieren: <b>Teilen</b> und dann <b>Zum Home-Bildschirm</b> tippen.',
    'lt.table': 'Tabelle', 'lt.scorers': 'Torjäger', 'lt.assists': 'Vorlagen', 'lt.ratings': 'Bewertungen',
    'grp.club': 'Vereine', 'grp.intl': 'Nationalteams',
    'err.load': 'Konnte nicht geladen werden ({err}).',
    noTable: 'Für diesen Wettbewerb gibt es gerade keine Tabelle.',
    nTeams: { one: '{n} Team', other: '{n} Teams' }, nGroups: { one: '{n} Gruppe', other: '{n} Gruppen' },
    'h.team': 'Team', 'h.p': 'Sp', 'h.w': 'S', 'h.d': 'U', 'h.l': 'N', 'h.gf': 'T', 'h.ga': 'GT', 'h.gd': 'Diff', 'h.pts': 'Pkt',
    'h.played': 'Spiele', 'h.won': 'Siege', 'h.drawn': 'Unentschieden', 'h.lost': 'Niederlagen',
    'h.goalsFor': 'Tore', 'h.goalsAgainst': 'Gegentore', 'h.goalDiff': 'Tordifferenz', 'h.points': 'Punkte',
    'h.player': 'Spieler', 'h.apps': 'Sp', 'h.appsTitle': 'Einsätze', 'h.perGame': 'Pro Spiel',
    'h.g': 'T', 'h.a': 'V', 'h.gaSum': 'T+V', 'h.rating': 'Note',
    goals: 'Tore', assists: 'Vorlagen', topN: 'Top {n}', noStats: 'Diese Saison noch keine Statistiken.',
    ratingsTitle: 'Spielerbewertungen', minApps: 'Min. {n} Spiele', notEnough: 'Noch nicht genug Spiele.',
    ratingsNote: 'GoalLine-Bewertung = 5 + 3 × (Tore + Vorlagen) pro Einsatz, max. 10. Basiert auf den Top 50 Torschützen und Vorlagengebern; keine offizielle Note.',
    'news.title': 'Transfernews', 'news.transfers': 'Transfers', 'news.all': 'Alle News', 'news.top5': 'Top 5',
    'news.rumour': 'Gerücht', 'news.empty': 'Gerade keine Transfernews. Versuche „Alle News“.',
    'c.England': 'England', 'c.Spain': 'Spanien', 'c.Italy': 'Italien', 'c.Germany': 'Deutschland', 'c.France': 'Frankreich', 'c.Europe': 'Europa',
  },

  ar: {
    'nav.scores': 'نتائج مباشرة', 'nav.leagues': 'الدوريات', 'nav.transfers': 'أخبار الانتقالات',
    'tab.scores': 'النتائج', 'tab.leagues': 'الدوريات', 'tab.transfers': 'الانتقالات',
    loading: 'جارٍ التحميل…', updated: 'آخر تحديث {time}', install: 'تثبيت التطبيق', refresh: 'تحديث', language: 'اللغة',
    'f.all': 'الكل', 'f.live': 'مباشر', 'f.post': 'انتهت', 'f.pre': 'قادمة',
    search: 'ابحث عن فريق أو دوري',
    today: 'اليوم', yesterday: 'أمس', tomorrow: 'غدًا',
    allLeagues: 'كل الدوريات ({n})', otherComps: 'بطولات أخرى', networkError: 'خطأ في الشبكة',
    'st.HT': 'استراحة', 'st.LIVE': 'مباشر', 'st.FT': 'انتهت', 'st.AET': 'بعد التمديد', 'st.FT-Pens': 'ركلات الترجيح',
    'st.Postponed': 'مؤجلة', 'st.Canceled': 'ملغاة', 'st.Abandoned': 'متوقفة',
    'st.Suspended': 'معلقة', 'st.Delayed': 'متأخرة', 'st.Off': 'لم تُلعب',
    vs: 'ضد', pens: '(ترجيح {h}–{a})',
    'ev.pen': 'ركلة جزاء', 'ev.og': 'هدف عكسي', 'ev.shootout': 'ترجيح',
    noEvents: 'لا أهداف أو بطاقات حتى الآن.',
    's.possession': 'الاستحواذ', 's.shots': 'التسديدات', 's.onTarget': 'تسديدات على المرمى', 's.corners': 'الركنيات', 's.fouls': 'الأخطاء',
    matchCentre: 'تفاصيل المباراة كاملة ↗',
    'err.scores': 'تعذّر تحميل النتائج ({err}).', 'err.check': 'تحقق من اتصالك.', retry: 'حاول مرة أخرى',
    'empty.live': 'لا توجد مباريات مباشرة الآن.', 'empty.search': 'لا توجد مباريات لـ “{q}”.', 'empty.day': 'لا توجد مباريات في هذا اليوم.',
    nLive: '{n} مباشر',
    nMatches: { zero: 'لا مباريات', one: 'مباراة واحدة', two: 'مباراتان', few: '{n} مباريات', many: '{n} مباراة', other: '{n} مباراة' },
    goal: 'هدف!',
    'side.comps': 'البطولات', 'side.all': 'كل البطولات', 'side.tables': 'جداول الترتيب',
    footer: 'تُحدَّث النتائج كل 30 ثانية أثناء المباريات. البيانات: ESPN.',
    iosInstall: 'للتثبيت: اضغط <b>مشاركة</b> ثم <b>إضافة إلى الشاشة الرئيسية</b>.',
    'lt.table': 'الترتيب', 'lt.scorers': 'الهدافون', 'lt.assists': 'صناعة الأهداف', 'lt.ratings': 'التقييمات',
    'grp.club': 'الأندية', 'grp.intl': 'المنتخبات',
    'err.load': 'تعذّر التحميل ({err}).',
    noTable: 'لا يوجد جدول لهذه البطولة حاليًا.',
    nTeams: { one: 'فريق واحد', two: 'فريقان', few: '{n} فرق', many: '{n} فريقًا', other: '{n} فريق' },
    nGroups: { one: 'مجموعة واحدة', two: 'مجموعتان', few: '{n} مجموعات', many: '{n} مجموعة', other: '{n} مجموعة' },
    'h.team': 'الفريق', 'h.p': 'لعب', 'h.w': 'فوز', 'h.d': 'تعادل', 'h.l': 'خسارة', 'h.gf': 'له', 'h.ga': 'عليه', 'h.gd': 'الفارق', 'h.pts': 'نقاط',
    'h.played': 'المباريات', 'h.won': 'الفوز', 'h.drawn': 'التعادل', 'h.lost': 'الخسارة',
    'h.goalsFor': 'الأهداف المسجلة', 'h.goalsAgainst': 'الأهداف المستقبلة', 'h.goalDiff': 'فارق الأهداف', 'h.points': 'النقاط',
    'h.player': 'اللاعب', 'h.apps': 'مباريات', 'h.appsTitle': 'المشاركات', 'h.perGame': 'لكل مباراة',
    'h.g': 'أهداف', 'h.a': 'صناعة', 'h.gaSum': 'المجموع', 'h.rating': 'التقييم',
    goals: 'الأهداف', assists: 'التمريرات الحاسمة', topN: 'أفضل {n}', noStats: 'لا إحصاءات بعد هذا الموسم.',
    ratingsTitle: 'تقييمات اللاعبين', minApps: '{n} مباريات على الأقل', notEnough: 'لم تُلعب مباريات كافية بعد.',
    ratingsNote: 'تقييم GoalLine = 5 + 3 × (الأهداف + التمريرات الحاسمة) لكل مباراة، بحد أقصى 10. مبني على أفضل 50 هدافًا وأفضل 50 صانعًا للأهداف؛ وليس تقييمًا رسميًا.',
    'news.title': 'أخبار الانتقالات', 'news.transfers': 'الانتقالات', 'news.all': 'كل الأخبار', 'news.top5': 'أفضل 5 دوريات',
    'news.rumour': 'إشاعة', 'news.empty': 'لا أخبار انتقالات الآن. جرّب “كل الأخبار”.',
    'c.England': 'إنجلترا', 'c.Spain': 'إسبانيا', 'c.Italy': 'إيطاليا', 'c.Germany': 'ألمانيا', 'c.France': 'فرنسا', 'c.Europe': 'أوروبا',
  },

  hi: {
    'nav.scores': 'लाइव स्कोर', 'nav.leagues': 'लीग', 'nav.transfers': 'ट्रांसफ़र न्यूज़',
    'tab.scores': 'स्कोर', 'tab.leagues': 'लीग', 'tab.transfers': 'ट्रांसफ़र',
    loading: 'लोड हो रहा है…', updated: 'अपडेट {time}', install: 'ऐप इंस्टॉल करें', refresh: 'रिफ़्रेश करें', language: 'भाषा',
    'f.all': 'सभी', 'f.live': 'लाइव', 'f.post': 'समाप्त', 'f.pre': 'आगामी',
    search: 'टीम या लीग खोजें',
    today: 'आज', yesterday: 'कल', tomorrow: 'कल',
    allLeagues: 'सभी लीग ({n})', otherComps: 'अन्य प्रतियोगिताएँ', networkError: 'नेटवर्क त्रुटि',
    'st.HT': 'हाफ़ टाइम', 'st.LIVE': 'लाइव', 'st.FT': 'समाप्त', 'st.AET': 'अतिरिक्त समय', 'st.FT-Pens': 'पेनल्टी से',
    'st.Postponed': 'स्थगित', 'st.Canceled': 'रद्द', 'st.Abandoned': 'रोका गया',
    'st.Suspended': 'निलंबित', 'st.Delayed': 'देरी से', 'st.Off': 'नहीं खेला',
    vs: 'बनाम', pens: '(पेनल्टी {h}–{a})',
    'ev.pen': 'पेनल्टी', 'ev.og': 'आत्मघाती गोल', 'ev.shootout': 'शूटआउट',
    noEvents: 'अभी तक कोई गोल या कार्ड नहीं।',
    's.possession': 'गेंद पर कब्ज़ा', 's.shots': 'शॉट', 's.onTarget': 'निशाने पर शॉट', 's.corners': 'कॉर्नर', 's.fouls': 'फ़ाउल',
    matchCentre: 'पूरा मैच सेंटर ↗',
    'err.scores': 'स्कोर लोड नहीं हो सके ({err})।', 'err.check': 'अपना इंटरनेट कनेक्शन जाँचें।', retry: 'फिर से कोशिश करें',
    'empty.live': 'अभी कोई मैच लाइव नहीं है।', 'empty.search': '“{q}” के लिए कोई मैच नहीं मिला।', 'empty.day': 'इस दिन कोई मैच नहीं है।',
    nLive: '{n} लाइव', nMatches: '{n} मैच',
    goal: 'गोल!',
    'side.comps': 'प्रतियोगिताएँ', 'side.all': 'सभी प्रतियोगिताएँ', 'side.tables': 'लीग तालिकाएँ',
    footer: 'मैचों के दौरान स्कोर हर 30 सेकंड में अपडेट होते हैं। डेटा: ESPN.',
    iosInstall: 'इंस्टॉल करने के लिए: <b>Share</b> दबाएँ, फिर <b>Add to Home Screen</b> चुनें।',
    'lt.table': 'अंक तालिका', 'lt.scorers': 'शीर्ष स्कोरर', 'lt.assists': 'असिस्ट', 'lt.ratings': 'रेटिंग',
    'grp.club': 'क्लब प्रतियोगिताएँ', 'grp.intl': 'अंतरराष्ट्रीय',
    'err.load': 'लोड नहीं हो सका ({err})।',
    noTable: 'इस प्रतियोगिता की अभी कोई तालिका नहीं है।',
    nTeams: { one: '{n} टीम', other: '{n} टीमें' }, nGroups: '{n} ग्रुप',
    'h.team': 'टीम', 'h.p': 'मैच', 'h.w': 'जीत', 'h.d': 'ड्रॉ', 'h.l': 'हार', 'h.gf': 'GF', 'h.ga': 'GA', 'h.gd': 'GD', 'h.pts': 'अंक',
    'h.played': 'खेले', 'h.won': 'जीते', 'h.drawn': 'ड्रॉ', 'h.lost': 'हारे',
    'h.goalsFor': 'किए गए गोल', 'h.goalsAgainst': 'खाए गए गोल', 'h.goalDiff': 'गोल अंतर', 'h.points': 'अंक',
    'h.player': 'खिलाड़ी', 'h.apps': 'मैच', 'h.appsTitle': 'खेले गए मैच', 'h.perGame': 'प्रति मैच',
    'h.g': 'गोल', 'h.a': 'असिस्ट', 'h.gaSum': 'कुल', 'h.rating': 'रेटिंग',
    goals: 'गोल', assists: 'असिस्ट', topN: 'शीर्ष {n}', noStats: 'इस सीज़न अभी कोई आँकड़े नहीं।',
    ratingsTitle: 'खिलाड़ी रेटिंग', minApps: 'कम से कम {n} मैच', notEnough: 'अभी पर्याप्त मैच नहीं खेले गए।',
    ratingsNote: 'GoalLine रेटिंग = 5 + 3 × (गोल + असिस्ट) प्रति मैच, अधिकतम 10। शीर्ष 50 स्कोरर और शीर्ष 50 असिस्ट देने वालों पर आधारित; यह आधिकारिक रेटिंग नहीं है।',
    'news.title': 'ट्रांसफ़र न्यूज़', 'news.transfers': 'ट्रांसफ़र', 'news.all': 'सभी ख़बरें', 'news.top5': 'टॉप 5',
    'news.rumour': 'अफ़वाह', 'news.empty': 'अभी कोई ट्रांसफ़र ख़बर नहीं। “सभी ख़बरें” देखें।',
    'c.England': 'इंग्लैंड', 'c.Spain': 'स्पेन', 'c.Italy': 'इटली', 'c.Germany': 'जर्मनी', 'c.France': 'फ़्रांस', 'c.Europe': 'यूरोप',
  },

  bn: {
    'nav.scores': 'লাইভ স্কোর', 'nav.leagues': 'লিগ', 'nav.transfers': 'ট্রান্সফার খবর',
    'tab.scores': 'স্কোর', 'tab.leagues': 'লিগ', 'tab.transfers': 'ট্রান্সফার',
    loading: 'লোড হচ্ছে…', updated: 'আপডেট {time}', install: 'অ্যাপ ইনস্টল করুন', refresh: 'রিফ্রেশ করুন', language: 'ভাষা',
    'f.all': 'সব', 'f.live': 'লাইভ', 'f.post': 'শেষ', 'f.pre': 'আসন্ন',
    search: 'দল বা লিগ খুঁজুন',
    today: 'আজ', yesterday: 'গতকাল', tomorrow: 'আগামীকাল',
    allLeagues: 'সব লিগ ({n})', otherComps: 'অন্যান্য প্রতিযোগিতা', networkError: 'নেটওয়ার্ক ত্রুটি',
    'st.HT': 'বিরতি', 'st.LIVE': 'লাইভ', 'st.FT': 'শেষ', 'st.AET': 'অতিরিক্ত সময়', 'st.FT-Pens': 'পেনাল্টিতে',
    'st.Postponed': 'স্থগিত', 'st.Canceled': 'বাতিল', 'st.Abandoned': 'পরিত্যক্ত',
    'st.Suspended': 'বন্ধ', 'st.Delayed': 'বিলম্বিত', 'st.Off': 'খেলা হয়নি',
    vs: 'বনাম', pens: '(পেনাল্টি {h}–{a})',
    'ev.pen': 'পেনাল্টি', 'ev.og': 'আত্মঘাতী', 'ev.shootout': 'শুটআউট',
    noEvents: 'এখনও কোনো গোল বা কার্ড নেই।',
    's.possession': 'বল দখল', 's.shots': 'শট', 's.onTarget': 'লক্ষ্যে শট', 's.corners': 'কর্নার', 's.fouls': 'ফাউল',
    matchCentre: 'পুরো ম্যাচ সেন্টার ↗',
    'err.scores': 'স্কোর লোড করা যায়নি ({err})।', 'err.check': 'আপনার ইন্টারনেট সংযোগ দেখুন।', retry: 'আবার চেষ্টা করুন',
    'empty.live': 'এখন কোনো ম্যাচ লাইভ নেই।', 'empty.search': '“{q}” এর জন্য কোনো ম্যাচ পাওয়া যায়নি।', 'empty.day': 'এই দিনে কোনো ম্যাচ নেই।',
    nLive: '{n}টি লাইভ', nMatches: '{n}টি ম্যাচ',
    goal: 'গোল!',
    'side.comps': 'প্রতিযোগিতা', 'side.all': 'সব প্রতিযোগিতা', 'side.tables': 'লিগ টেবিল',
    footer: 'ম্যাচ চলাকালে প্রতি 30 সেকেন্ডে স্কোর আপডেট হয়। তথ্যসূত্র: ESPN।',
    iosInstall: 'ইনস্টল করতে: <b>Share</b> চাপুন, তারপর <b>Add to Home Screen</b> বেছে নিন।',
    'lt.table': 'পয়েন্ট টেবিল', 'lt.scorers': 'শীর্ষ গোলদাতা', 'lt.assists': 'অ্যাসিস্ট', 'lt.ratings': 'রেটিং',
    'grp.club': 'ক্লাব প্রতিযোগিতা', 'grp.intl': 'আন্তর্জাতিক',
    'err.load': 'লোড করা যায়নি ({err})।',
    noTable: 'এই প্রতিযোগিতার এখন কোনো টেবিল নেই।',
    nTeams: '{n}টি দল', nGroups: '{n}টি গ্রুপ',
    'h.team': 'দল', 'h.p': 'ম্যাচ', 'h.w': 'জয়', 'h.d': 'ড্র', 'h.l': 'হার', 'h.gf': 'GF', 'h.ga': 'GA', 'h.gd': 'GD', 'h.pts': 'পয়েন্ট',
    'h.played': 'খেলেছে', 'h.won': 'জিতেছে', 'h.drawn': 'ড্র', 'h.lost': 'হেরেছে',
    'h.goalsFor': 'গোল করেছে', 'h.goalsAgainst': 'গোল খেয়েছে', 'h.goalDiff': 'গোল ব্যবধান', 'h.points': 'পয়েন্ট',
    'h.player': 'খেলোয়াড়', 'h.apps': 'ম্যাচ', 'h.appsTitle': 'খেলা ম্যাচ', 'h.perGame': 'প্রতি ম্যাচে',
    'h.g': 'গোল', 'h.a': 'অ্যাসিস্ট', 'h.gaSum': 'মোট', 'h.rating': 'রেটিং',
    goals: 'গোল', assists: 'অ্যাসিস্ট', topN: 'শীর্ষ {n}', noStats: 'এই মৌসুমে এখনও কোনো পরিসংখ্যান নেই।',
    ratingsTitle: 'খেলোয়াড় রেটিং', minApps: 'কমপক্ষে {n} ম্যাচ', notEnough: 'এখনও যথেষ্ট ম্যাচ খেলা হয়নি।',
    ratingsNote: 'GoalLine রেটিং = 5 + 3 × (গোল + অ্যাসিস্ট) প্রতি ম্যাচে, সর্বোচ্চ 10। শীর্ষ 50 গোলদাতা ও শীর্ষ 50 অ্যাসিস্টদাতার তথ্যের ভিত্তিতে; এটি অফিসিয়াল রেটিং নয়।',
    'news.title': 'ট্রান্সফার খবর', 'news.transfers': 'ট্রান্সফার', 'news.all': 'সব খবর', 'news.top5': 'শীর্ষ 5 লিগ',
    'news.rumour': 'গুঞ্জন', 'news.empty': 'এখন কোনো ট্রান্সফার খবর নেই। “সব খবর” দেখুন।',
    'c.England': 'ইংল্যান্ড', 'c.Spain': 'স্পেন', 'c.Italy': 'ইতালি', 'c.Germany': 'জার্মানি', 'c.France': 'ফ্রান্স', 'c.Europe': 'ইউরোপ',
  },
};

const I18N = (() => {
  const saved = localStorage.getItem('goalline.lang');
  const browser = (navigator.language || 'en').slice(0, 2).toLowerCase();
  const initial = LANGS.some((l) => l.code === saved) ? saved
    : LANGS.some((l) => l.code === browser) ? browser : 'en';
  return { lang: initial };
})();

function currentLang() { return LANGS.find((l) => l.code === I18N.lang) || LANGS[0]; }
// Locale for dates/times (undefined = the browser's own, used for English).
function uiLocale() { return currentLang().locale; }

function tr(key, vars = {}) {
  let s = STRINGS[I18N.lang]?.[key] ?? STRINGS.en[key] ?? key;
  if (typeof s === 'object') {
    const cat = new Intl.PluralRules(uiLocale() || 'en').select(Number(vars.n) || 0);
    s = s[cat] ?? s.other;
  }
  return String(s).replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
}

// Translate an ESPN status like "FT", "AET", "Postponed"; unknown ones pass through.
function trStatus(s) {
  const key = `st.${s}`;
  return STRINGS.en[key] ? tr(key) : s;
}

function applyStaticText() {
  const l = currentLang();
  document.documentElement.lang = l.code;
  document.documentElement.dir = l.dir || 'ltr';
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = tr(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = tr(el.dataset.i18nPlaceholder); });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    el.title = tr(el.dataset.i18nTitle);
    el.setAttribute('aria-label', el.title);
  });
}

function setLanguage(code) {
  if (!LANGS.some((l) => l.code === code) || code === I18N.lang) return;
  I18N.lang = code;
  localStorage.setItem('goalline.lang', code);
  applyStaticText();
  window.dispatchEvent(new CustomEvent('langchange'));
}

(() => {
  const sel = document.getElementById('langSelect');
  sel.innerHTML = LANGS.map((l) => `<option value="${l.code}">${l.name}</option>`).join('');
  sel.value = I18N.lang;
  sel.addEventListener('change', () => setLanguage(sel.value));
  applyStaticText();
})();
