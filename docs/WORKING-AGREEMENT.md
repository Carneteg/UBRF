# Current working agreement

## Tobias uttryckliga beslut 2026-12-13 (har företräde vid konflikt)

1. Codex (GPT-6.3 Astra) får bygga i UBRF. Modellkostnaden för detta arbete är godkänd. Det innebär inget godkännande av inköp.
2. Spelet ska vara spelbart på **både webb och Roblox**. Paritetsregeln i CLAUDE.md från 2026-09-28 bekräftas. Gemensamma regler och geometri ska ha en källa.
3. Realistiska rörelser och ridstilar är ett uttryckligt mål som går längre än den tidigare gränsen mot avancerad biomekanik. Codex ska föreslå en gräns som gör ridningen lätt och rolig att styra och fråga Tobias innan den fastställs.
4. Codex får ställa frågor. Fråga hellre en gång för mycket än att gissa om känsla, realism, omfattning eller kostnad. Samla frågorna, även under bygget.

### Tobias svar och byggstart 2026-12-13

Tobias har skrivit **”kör”**. Planeringsstoppet är hävt. Ingen merge eller publicering. Tobias godkände därefter push av bygget på egen GitHub-gren även med öppna prov, samt avgränsade lokala prov av nya delar på webben och Roblox-kod utan riktiga spelardata. Hela spelresan körs fortfarande sist.

- 1A, 2A. Verklighetstrogen rörelse med enkel styrning och valfri egen kontroll av sits, diagonal och fattning. Dressyr och hoppning först, terräng senare.
- 3A, 4B. Egen modell och egna rörelser ersätter HRAG som väg framåt. Högst 3 000 kr sammanlagt för modeller, animationer och ljud till första milstolpen. Tobias godkännande krävs före varje köp.
- 5B, 6A. Snabb fältgalopp med tydligt fyrsprång bara på dokumenterad, lämplig verklig sträcka vid UBRF. Tobias har därefter valt båda långsidorna på stora banan med avsaktning före hörnen. Se beslutet om banunderlag nedan.
- 7A. Bygg belagda delar, håll okända utrymmen stängda i väntan på underlag.
- 8B. **Star Stable** är kvalitetsreferensen. Viktigt att kunna bygga egna banor och välja egen ridordning efter uppsatta bokstäver. Webbens tidigare lokala banbyggare behålls. Gemensamma nya funktioner gäller båda plattformarna.
- 9B. **Blackrock Jack** är första hästen, med alla gångarter, rätt sits, ridhus och stallgång i hög kvalitet på webb och Roblox.

Övriga regler i AGENTS.md, PRODUCT-CANON.md och DELIVERY-PROTOCOL.md kvarstår. UBRF är den verkliga anläggningen. Hitta aldrig på mått eller hästfakta. Markera REFERENCE GAP och ASSUMPTION. NOT_TESTED är aldrig PASS. Bilder med personer, registreringsskyltar eller namn är bara referenser och får aldrig publiceras eller läggas i spelet.

Källordning, förtydligad av Tobias 2026-12-13. Använd GitHub-repot Carneteg/UBRF som huvudkälla för foton, filmer, byggnadskort och situationsplan. Kontrollera först vad som saknas i repot. Använd Google Drive bara för sådana luckor och lista de exakta filerna i planen.

Tobias har uttryckligen beställt ett avgränsat nulägesprov med Playwright på webben, lokalt och om möjligt på Netlify, samt genomgång av Roblox-koden. Det undantaget gäller bara planunderlaget. Uppskjutna slutprov, produktacceptans och övriga behörigheter ändras inte.

## Earlier authority where consistent with the decision above

Tobias' decisions and confirmed handover on 2026-09-26 apply subject to later decisions.
This is the single operational source for roles, permissions and test policy.
Product requirements remain in [PRODUCT-CANON](PRODUCT-CANON.md); evidence
rules remain in [DELIVERY-PROTOCOL](DELIVERY-PROTOCOL.md).
New explicit Tobias decisions take precedence and must be recorded here.

## Earlier product priorities

Tobias approved acting on the project assessment at 18:01 UTC on 2026-09-26,
including the next end-to-end circle lesson. Existing infrastructure is frozen
before this playable slice; no new INFRA package or rule-profile foundation.
Use VOLT1/FORSOK1: Ugneta requests a circle, the player rides it, receives
positive useful feedback and a visible outcome. Codex defines the bounded
contract before code. No new reward/persistence promises bypass D4-RATT.

Small playable deliveries, reduced acknowledgement ritual and bounded engine
checks replace more foundational work as the immediate next priority.

**Tobias 2026-09-30 (P3):** continue P3 from `36d832e` with Claude as writer;
the pre-existing `src/lektioner/` work is reviewed against Roblox before use;
Q4 is reproduced before any fix; push only a coherent, tested P3 delivery; no
production promotion without Tobias' approval; `src/varld3d.js` is not edited
in P3. **P3 § 11.1 APPROVED:** the web's clear round offers «Egna kläder»
only (the web avatar has no competition-clothing assets) — a declared
platform difference; the rest of the clear-round flow follows Roblox.
§ 11.2 (web aid input wording) and § 11.3 (where the group ladder is offered)
remain open; the P3 defaults apply until decided.
Recurring player sessions, a machine-readable coordination channel and an
HRAG deadline/alternative need concrete proposals; they are not permission
for costs, replacement assets, publication or unscheduled data-bearing tests.
The full catalogue remains; this is a priority amendment, not abandonment.

## Roles

**CODEX BUILDS -> CLAUDE REVIEWS -> TOBIAS ACCEPTS**

- Codex is the sole production implementer, including coordination, contracts,
  integration, tests and corrections.
- Claude is the independent design/code reviewer. Production writing remains
  stopped. Reviewer counterexamples belong in an isolated copy, not the
  candidate or shared repository.
- Tobias owns scope, costs, permissions and human/product acceptance.
- **Package exception, 2026-09-27 07:40 UTC**
  ([order](https://github.com/Carneteg/UBRF/pull/264#issuecomment-5853887111)):
  Tobias asked that the next build step go to Claude. For the bounded
  circle-lesson finish package on codex/circle-lesson-20260926 only, Claude
  (3695fbae) is the sole writer and Codex has production STOP and reviews
  independently. The roles above apply again after that package's review.
- No parallel writer, new/resumed/forked implementer, extra agent or model cost
  is authorized by the handover. The separate decision of 2026-12-13 covers Codex and its model cost for this work. Preserve other writers' existing work.
  Historical Replit assignments do not authorize overwriting its files.

## Delivery

Define the contract before code: invariant, positive case, boundary failures,
ownership and start/end/session scope. Test real production paths; perform
falsification only in isolated copies with exact mutation anchors.
Use focused checks while working, the full relevant chain before delivery,
then independent review of the exact candidate. Consolidate confirmed fixes.
Report severity, reopened findings, correction rounds and actual elapsed time.

Builder status ends at READY_FOR_REVIEW. Reviewer results are
CODE_REVIEW_PASS or CHANGES_REQUIRED. Historical READY_FOR_CHATGPT_REVIEW and
CHATGPT_VISUAL_PASS are legacy markers, not permission for Codex to approve
its own implementation. Any required visual review must remain independent.
Only Tobias grants PRODUCT_ACCEPTED; a technical pass or merge is not acceptance.
See [LOCAL-DELIVERY-CHECKS](LOCAL-DELIVERY-CHECKS.md) for executable checks,
limitations and reproducible environment requirements.

## Permission boundaries

Never commit or print secrets, API keys or `.env` files.

PR #264's push/merge and existing automatic web and Roblox CI-place runs were
explicitly authorized and are complete. That exception is not blanket
permission for future push, PR-triggered publication, merge or CI reruns.
New publication, installations outside approved isolated environments, costs,
data loss, security/gate/permission/variable changes and real datastore
mutations require separate authorization. No force-push or check bypass.

Preserve canonical UBRF-PLAYTEST.rbxlx, original startplace, main/release/backup,
prior work, other writer's src/varld3d.js and .claude settings. No Rojo,
asset upload, branch deletion, stash/reset or automatic cleanup of evidence.
A code/doc cleanup request does not authorize deleting retained artifacts.

## Tests and product gates

**Baseline testing policy, 2026-09-27 10:40 UTC**
([decision](https://github.com/Carneteg/UBRF/pull/264#issuecomment-5855114357)):
Tobias playtests the whole at the end. Until then build without running tests:
no automated suites, mutations, full chain, engine probes or manual gameplay.
Write regression specs for later; never delete or weaken tests or CI gates.
Deliveries are BUILT_NOT_VERIFIED / TESTS_DEFERRED with a deferred-check list,
never a technical, engine or product PASS. Codex reviews source only. Claude
is the implementation writer for the build-now packages (circle finish,
[Start/Halt](https://github.com/Carneteg/UBRF/pull/264#issuecomment-5855148032)).
The rules below apply when the deferred verification is run.

Small engine checks at risky component boundaries are allowed only with a
written hypothesis, exact candidate, scope and pass/fail criteria before the
run. Use an isolated copy with no real data mutation. Stop if isolation cannot
be demonstrated. This does not authorize publishing, Rojo, asset uploads,
new publishing CI dispatches, costs or changing permissions.

The complete player journey and final gameplay test remain LAST, after all
approved components are integrated/reviewed, on a frozen candidate and with
separate explicit Tobias approval. BANK_ONLY, WINDOWS_LOCAL_ISOLATED,
Linux CI, engine, visual and physical mobile evidence are distinct.
Physical iPad/iPhone remain deferred, not passed.

## Decision evidence

- [Completion-first catalogue](https://github.com/Carneteg/UBRF/pull/264#issuecomment-5843082008).
- [Scoped closeout authorization](https://github.com/Carneteg/UBRF/pull/264#issuecomment-5847449571).
- [Quality workflow decision](https://github.com/Carneteg/UBRF/pull/264#issuecomment-5847556946).
- [Claude handover and production STOP](https://github.com/Carneteg/UBRF/pull/264#issuecomment-5847647796).
- [Confirmed ownership switch](https://github.com/Carneteg/UBRF/pull/264#issuecomment-5847665585).
- [Playable-slice decision](https://github.com/Carneteg/UBRF/pull/264#issuecomment-5848553215),
  corroborated by Tobias' direct session response at 18:01:13 UTC.

Current work is indexed in [ACTIVE-GATE](ACTIVE-GATE.md). Dated snapshots under
history are evidence, never new execution orders. Do not silently reinterpret
old mandatory push, old roles or old immediate gameplay orders as current.

### Fortsatt arbete 2026-12-13

Tobias har skrivit ”Merga o fortsätt” om `codex/jack-ridvag-20261213` vid `2e55dc4`. Det ersätter det tidigare stoppet för just denna sammanslagning. Fortsätt på egen gren. Produktacceptans, inköp, spärren för fyrsprång och övriga avgränsningar är oförändrade. Sammanslagningen går att göra lokalt. En uppdatering av GitHubs huvudgren startar även Roblox testpublicering och kan uppdatera webben. Tobias har därefter svarat ja till sammanslagning på GitHub med det avgränsade webbpaketet i `eba23cd`, inklusive automatiska uppdateringar av webben och Roblox testmiljö. Det gäller inte manuell publicering eller Roblox ordinarie spelplats. Tobias prioriterar Blackrock Jack i fortsatt arbete. Fyrsprång inväntar fortfarande sträckan.

### Rättelse från Tobias 2026-12-13

”Jack är ju svart.” Blackrock Jack är svart. Det ersätter den äldre fototolkningen ”mörkbrun, nästan svart”. Val av färgkoder och ljussättning är spelgrafik. Inga andra hästfakta ändras.

### Fortsatt bygge och banunderlag 2026-12-13

Tobias bad att spelet skulle färdigställas och skickade en översiktskarta och en satellitbild av banorna vid Husbyvägen. Använd bilderna som referens. Inga kartbilder läggs i spelet eller i repot. Den långa banan längs Husbyvägen och den lilla vid stallet ska hållas isär. Bilden har ingen markerad start eller slutpunkt för fyrsprång.

Tobias har därefter valt A för fyrsprång i spelet. Båda långsidorna inne på stora banan längs Husbyvägen, sakta av före hörnen. Detta gäller NO_STOR. Lilla banan och ridhuset omfattas inte. Säkerhetsmarginaler i spelet är grafik- och spelvärden [ASSUMPTION]. Inget påstående om tillåten verklig ridning. Övriga krav på referenser och prov kvarstår.

### Sammanslagning och publicering 2026-12-13

Tobias har skrivit ”Merge and publish och bygg klart spelet” efter leveransen av `82e0664`. Det ersätter det tidigare stoppet för sammanslagning och publicering av den leveransen. Fortsatt bygge sker på egen gren. Använd befintligt webbpaket och befintlig Roblox-testplats. Originalstartplatsen är separat skyddad i arbetsavtalet. Inga ändrade behörigheter, köp, uppladdningar av referensmaterial eller ändringar av verkliga spelardata. Produktacceptans kvarstår hos Tobias.

### Genomförande efter granskningen 2026-12-13

Ägarbeslut i granskningstråden. Codex genomför åtgärdsplanen inom produktkanon på egna `codex/…`-grenar och slutför kod, tester och PR i varje steg före nästa. Claude granskar enligt [#315](https://github.com/Carneteg/UBRF/pull/315). Vid osäkerhet väljer Codex det försiktigaste alternativet och motiverar det i PR:en. Samla utgifter, tillgångsköp, höjd budget, publicering på ordinarie Roblox-plats, dataradering, produktacceptans och ändringar av tidigare ägarbeslut i [#316](https://github.com/Carneteg/UBRF/issues/316) för Tobias. Fortsätt med övrigt arbete under tiden.
