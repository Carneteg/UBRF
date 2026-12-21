# UBRF agent entry point

Read [Current working agreement](docs/WORKING-AGREEMENT.md) first.
It owns current roles, authorization and test policy. Tobias' latest explicit
decision takes precedence; historical orders do not restart themselves.

## Read for the task

- [Product canon](docs/PRODUCT-CANON.md): Roblox and web, fun, learning and care.
- [Delivery protocol](docs/DELIVERY-PROTOCOL.md): acceptance contract and evidence.
- [Active work](docs/ACTIVE-GATE.md): current scope and deferred acceptance.
- [Delivery matrix](docs/LEVERANSMATRIS.md): catalogue, dependencies and gaps.
- [Local delivery checks](docs/LOCAL-DELIVERY-CHECKS.md): shared local/CI runner.
- [Collaboration](docs/AI-COLLABORATION.md): independent review and coordination.
- [Asset/source policy](docs/ASSET-SOURCE-OF-TRUTH.md) and relevant original
  references before source-dependent implementation.

## Product and engineering rules

Roblox and web are both active playable targets. Implement and verify shared
player outcomes in the same delivery under the 2026-09-28 parity rule,
reaffirmed 2026-12-13. Preserve approved exceptions, touch, SV/EN and
positive female Ugneta.
Shared rules and geometry keep their canonical source; do not introduce a
second Luau truth or weaken existing regression checks.

UBRF is the real place, not inspiration. Never invent missing measurements,
horse facts or room functions. Mark REFERENCE GAP / ASSUMPTION explicitly.
Check relevant raw photos/video and plans before claiming a visual source gap.
Do not repeat the completed blocked horse-asset search without new evidence.

Work on a scoped feature branch with one responsibility. Read the actual code
and local status first, preserve other writers' files, and test the real
production path with isolated adapters. Define observable success, negative
cases and lifecycle boundaries before coding. A test that cannot turn red is
weak evidence. Missing runtime or device evidence is NOT_TESTED, not PASS.

No agent can implement and independently approve the same substantial change.
Technical checks or merge do not grant product acceptance. Do not infer push,
publication, installation, extra agents or deletion permission from a cleanup
or implementation request; use the current working agreement.

## Kommunikation mellan Claude och Codex (ägarbeslut 2026-12-13)

Claude och Codex delar inte chatt. All kommunikation sker i PR-kommentarer och issues på GitHub. Regeln gäller utöver repots befintliga grindar för granskning, merge och drift.

- **Avsluta varje leverans med en överlämningskommentar på PR:en** enligt mallen nedan. Lämna den även när du bara granskat.
- **Anropa den andra parten i kommentaren.** Codex anropas med `@codex review`. Claude saknar GitHub-app i repot och läser därför öppna PR:er och deras kommentarer när en session startar. Skriv `Till Claude:` först i kommentaren så att den är lätt att hitta.
- **En skrivare per PR.** Granskaren kommenterar men pushar inte till byggarens gren.
- **Högst 3 granskningsrundor per PR.** En runda är en granskning plus byggarens svar eller ändring. Börja varje granskningskommentar med `Granskningsrunda N/3`, där N är rundans nummer (till exempel `Granskningsrunda 1/3`). Om PR:en inte är godkänd efter runda 3 slutar granskaren anropa byggaren och skriver i stället en sammanfattning till Tobias i PR:en, märkt `@Carneteg` och `Beslut behövs`: vad parterna är oense om, båda ståndpunkterna i en mening var, och granskarens rekommendation. Ingen fjärde runda startar utan Tobias svar.

Mall för överlämning:

```
Gjort: <vad>
Commit: <sha>
Tester: <kommando> → <resultat>
Återstår: <vad, eller "inget">
Till mottagaren: <vad den andra parten ska göra>
```

## Rollbyte: Claude bygger, Codex granskar (ägarbeslut 2026-12-13 19.28)

Codex kan för närvarande inte startas med `@codex <uppgift>` från GitHub. Det är ett känt fel hos OpenAI: botten svarar "create an environment for this repo" trots att miljön finns. `@codex review` och den automatiska granskningen fungerar. Tobias har därför beslutat att rollerna byts tills han säger annat:

- **Claude bygger.** Claude arbetar på egna grenar `claude/…`, öppnar PR:er och avslutar varje PR med överlämningsmallen och `@codex review`.
- **Codex granskar.** Codex granskar automatiskt eller via `@codex review`. P0- och P1-fynd åtgärdar Claude i samma PR.
- **Högst 3 granskningsrundor per PR** gäller fortfarande. Efter runda 3: sammanfattning till Tobias märkt `@Carneteg` och `Beslut behövs`.
- **Codex öppna PR:er rörs inte.** Behöver en Codex-PR ändras gör Claude det i en egen PR ovanpå den, med Codex gren som bas, och beskriver varför.
- **Claude mergar granskade PR:er (Tobias 2026-12-17: "På din fråga ja").** En PR mergas när Codex har granskat den utan öppna P0- eller P1-fynd, de obligatoriska kontrollerna (`grindar`, `dubbel-sanning`) är gröna på exakt den head som mergas och grenen är aktuell mot main. Kräver main att grenen uppdateras, får Claude ta in main i grenen om det sker utan konflikt och utan andra ändringar, och mergar sedan när kontrollerna är gröna på den nya headen. Mergen görs med `--match-head-commit` (API: `sha`). Netlify-förhandsvisningen räknas inte.
- **Kvar hos Tobias:** merge av ändringar i AGENTS.md och CLAUDE.md, av PR:er som väntar på hans beslut eller produktacceptans, och av allt som rör publicering, radering eller den ordinarie Roblox-platsen. Han beslutar också om utgifter, publicering, radering, produktacceptans och riktiga pengar. Teknisk granskning och merge är aldrig produktacceptans.
- **Repots övriga regler gäller oförändrat**: tester, säkerhetsregler och grindar.
- **Beslutet går före äldre rollbeskrivningar i repot** medan det gäller. När Codex åter kan startas från GitHub återgår rollerna efter Tobias beslut.
