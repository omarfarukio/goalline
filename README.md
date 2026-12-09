# GoalLine ⚽

Live football scores, league tables, top scorers, assists, player ratings and transfer news —
for the top 5 European leagues, the Champions League and major international tournaments.

Works on phones and desktops, and can be installed as an app (it also opens offline).

## Features

- **Live scores** for every competition each day, refreshing every 30 seconds, with goal alerts
- **Match details**: goal scorers, cards, possession, shots, corners, venue and TV channel
- **League tables** for the Premier League, LaLiga, Serie A, Bundesliga, Ligue 1 and the Champions League
- **International**: World Cup, Nations League, Euro, Copa América and AFCON group tables
- **Top scorers, assists and ratings** (ratings are GoalLine's own: 5 + 3 × goal contributions per game)
- **Transfer news** from the top 5 leagues

## Run locally

Plain HTML, CSS and JavaScript — no build step. On Windows:

```powershell
powershell -ExecutionPolicy Bypass -File serve.ps1
```

then open http://localhost:8080.

## Data

Scores, tables, stats and news come from ESPN's public (unofficial) feeds; no API key is needed.
