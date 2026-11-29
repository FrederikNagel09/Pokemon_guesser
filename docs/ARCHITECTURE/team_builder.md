# Team builder

Status: implementeret. Separat skærm (`team`), åbnes med holdikonet ved siden af Pokédex-knappen i startsidens header. Viser et hold på op til seks pokémon, holdets forsvar (svagheder) og angrebsdækning, og kan beregne "optimale" moves for en valgt generation.

## Data
- Typer og stats kommer fra `gen{n}.json` (altid indlæst), så forsvar og dækning virker med det samme.
- `dex{n}.json` for holdets generationer hentes i baggrunden (former og move-sæt). `moves.json` hentes, når der beregnes moves, eller når gemte moves skal vises.
- Gemmes i `localStorage` under `pgg.v1.team`: `{ members: [{id, form?, moves?: number[]}], gen: number|null }` (`storage.getTeam()` / `setTeam(team)`; `getTeam` renser og begrænser til `TEAM_SIZE`).

## Core (`js/core/team.js`)
- `teamDefense(members)` → `[{type, weak, resist, immune, shared}]` for hver af de 18 angrebstyper. `shared`: mindst to er svage, og ingen resisterer eller er immune.
- `teamCoverage(attackTypes)` → `[{type, best, gap}]`: bedste multiplikator mod hver enkelt forsvarstype; `gap` når intet er super effective.
- `optimizableGens(members)`: fra den nyeste introduktionsgeneration på holdet (formens egen `gen` for regionale/Mega-former) til gen 9.
- `missingIn(members, gen)`: id'er uden move-sæt i en generation (fx mange pokémon i Sword/Shield).
- `pickGen(gens, current)`: beholder det nuværende valg, hvis det stadig er muligt, ellers det laveste.
- `movepoolOf(set)`: alle move-id'er i et move-sæt (level-up, TM/TR, HM, tutor, egg).

## Optimizer (`js/core/moveOptimizer.js`)
`optimizeMoves(members, table, gen)` → `number[][]` (fire id'er pr. medlem, færre hvis puljen er lille). `members` er `{types, stats, movepool}`; værdier fra `past[gen]` bruges via `resolveMove`.
- Angrebsklasse: fysisk hvis Atk ≥ SpA, ellers speciel.
- Kandidater: skadende, power ≥ `OPTIMIZER.minPower`, accuracy ≥ `minAccuracy` (eller rammer altid), ikke i `MOVE_DENYLIST` (recharge, opladning, self-KO, situationsbestemte).
- Trin: 1) stærkeste STAB pr. egen type; 2) grådig dækning for hele holdet (leksikografisk score: super effective-træffere, neutrale træffere, antal typer, summeret bedste power); kandidater i den anden klasse vægtes med `offClassFactor`; 3) udfyld med status-moves (`self + foeWeight·foe > 0`; setup for den anden klasse, `CLASS_SETUP`, springes over), derefter flere kandidater, til sidst svagere angreb; 4) op til `maxRounds` bytte-runder for dæknings-moves.
- `moves.json` gemmer ikke, hvilken stat et status-move hæver, derfor listen `CLASS_SETUP` i `config.js`.

## UI (`js/ui/screens/team.js`)
- Header med tilbage (→ `start`) og "Team builder".
- Seks felter (3×2). Tomt felt (kun det første er aktivt) åbner en søgedialog (`infoCard` med søgefelt, `filterPokedex`, max 40 resultater, Enter vælger første). Udfyldt felt åbner et ark med form-chips (når dex-data er hentet), Replace og Remove.
- Defense: 18 celler "svage / resisterer (inkl. immune)", røde ved delt svaghed.
- Coverage: ud fra typerne på de beregnede skadende moves, ellers holdets egne typer; røde ved huller.
- Moves: generationsfaner (`segmentTabs`; "⚠" hvor nogen mangler move-data), knappen "Calculate optimal moves" og en tabel pr. medlem (navn, type, klasse, power) eller "No move data in Gen N".
- Enhver ændring af hold eller generation sletter de beregnede moves. Er `gen` null, vælges den nyeste mulige generation.
- Asynkrone indlæsninger bruger et token, så de ikke tegner ind i en senere visning. En mislykket dex-indlæsning behandles som "ingen move-data".

## Afhængigheder
`config.js` (`TEAM_SIZE`, `OPTIMIZER`, `MOVE_DENYLIST`, `CLASS_SETUP`), `core/dex.js` (`formView`, `resolveMove`, `filterPokedex`, `genOf`), `core/types.js`, `services/data.js` (`loadDex`, `loadMoves`), `services/storage.js`, komponenterne `infoCard`, `segmentTabs` og `iconButton` (`teamIcon`).
