# App-platform: PWA på GitHub Pages

Status: **implementeret**. Appen kører på GitHub Pages med alle 9 generationer og Pokédex.

## Formål
Spillet skal kunne spilles på brugerens iPhone som en "app" uden App Store, uden Apple-udviklerkonto og uden udgifter.

## Løsning i én sætning
Python henter Pokémon-data fra PokéAPI én gang og gemmer det som JSON og PNG. Spillet er en statisk web-app (HTML/CSS/vanilla JS), der hostes gratis på GitHub Pages og installeres på iPhonen via Safari → "Føj til hjemmeskærm" som en PWA.

## Dataflow
```
[src/main.py → pokedata]  ──PokéAPI──▶  web/data/gen{1..9}.json + dex{1..9}.json
                                         web/assets/pokemon/{id}.png (artwork) + web/assets/sprites/{id}.png
[web/ statisk app]  ◀── indlæser ──────┘
GitHub Pages (Actions-workflow) ──▶ Safari på iPhone ──▶ "Add to Home Screen" (PWA)
```

## Komponenter
| Komponent | Doc |
|---|---|
| Datahenter (Python) | [data_fetcher.md](data_fetcher.md) |
| Web-app (core, services, UI) | [web_app.md](web_app.md) |
| PWA, ikoner og deploy | [pwa.md](pwa.md) |
| Pokédex | [pokedex.md](pokedex.md) |

## Aftalte beslutninger
| # | Emne | Beslutning |
|---|---|---|
| 1 | Leaderboard | Gemmes lokalt (`localStorage`). `navigator.storage.persist()` kaldes ved opstart. |
| 2 | Billedmasker | 4×4-grid. Hjørnerne (0, 3, 12, 15) kan aldrig vælges i Hard/Extreme. Extreme viser to tilstødende felter (16 mulige par). |
| 3 | Free text | Søgefelt med forslagsliste. Man vælger et navn fra listen. |
| 4 | Navn | Navnedialog ved gem. Udfyldt med sidst brugte navn. |
| 5 | Afbrydelse | [x] i topbaren. Afbrudt session tæller med. Placering: antal rigtige, så tid. Derefter startsiden. |
| 6 | Sprog | Al tekst i appen er på engelsk. |
| 7 | Startsidens valg | Radioknapper stylet som kort. |
| 8 | Egen placering uden for top 10 | Top 10, skillelinje, så egen række i grønt. |
| 9 | JS-tests | `node --test`, ingen npm-afhængigheder. |
| 10 | Spilskærmens layout | 10 / 50 / 40 % (topbar / billede / svar). |
| 11 | Afsløring | Hele billedet vises i feedback-perioden. |

## Skærme
1. **Start:** rød header med pokéball, titel på tre linjer, Pokédex- og leaderboard-knap. Valg af generationer (1–9), Difficulty (Easy/Medium/Hard/Extreme), Answer format (MC/FT/Quick Round) og mål (Name/Number). Sidste valg huskes. "Start Game".
2. **Spil:** topbar (score, timer, fremskridt, [x]), maskeret billede og svar (MC eller FT). Én runde pr. pokémon i de valgte generationer i tilfældig rækkefølge. Timeren pauser, når appen er i baggrunden.
3. **Results:** "Game over", score, tid, placering, "Play again" og leaderboard for sværhedsgrad, mål og format.
4. **Leaderboard:** Name/Number og MC/FT side om side, faner pr. sværhedsgrad, op til 10 rækker.
5. **Pokédex:** oversigt over alle pokémon og infoside pr. pokémon (se [pokedex.md](pokedex.md)).

Startsiden og Pokédex-skærmene scroller; de andre skærme scroller aldrig (`100dvh`, også med tastatur åbent).

## Udviklingsflow
1. Skriv eller ret koden.
2. `make data` genskaber JSON og billeder (kun ved ny generation eller nyt format).
3. `make run` serverer `web/` på port 8000.
4. Test på iPhonen via `http://<computerens-ip>:8000` på samme wifi.
5. `git push` til `main` udgiver via GitHub Pages.
6. `make check` kører Python-checks og JS-tests.

## Installation på iPhone
1. Åbn Safari og gå til GitHub Pages-adressen.
2. Tryk **Del** → **Føj til hjemmeskærm** → **Tilføj**.

## Kendte begrænsninger
- Leaderboardet er per enhed og deles ikke mellem telefoner.
- Hjemmeskærm-PWA'er er undtaget fra WebKits 7-dages sletning, så data bliver liggende. I en almindelig Safari-fane kan data slettes efter 7 dage uden brug.
- Billederne fylder ca. 133 MB i repoet (artwork ≈129 MB, sprites ≈4 MB; accepteret for offline og stabilitet).
- Gratis Pages kræver et offentligt repo, så der må ingen hemmeligheder ligge i det.
- Appen findes ikke i App Store og distribueres kun via linket.
