# UBRF — Ridskolan

Spel om Upplands-Bro Ryttarförening (ubrf.se), Husbyvägen 1A, Bro. Man rider, tränar och lär sig sköta hästar. Privat familjeprojekt.

## Läsordning före arbete

Läs först [WORKING-AGREEMENT](docs/WORKING-AGREEMENT.md). Det är huvudkällan
för nuvarande roller, behörigheter och testpolicy. Claude är oberoende
reviewer med produktions-STOPP, inte builder. Historiska uppdrag återstartas inte.

1. `docs/PRODUCT-CANON.md`
2. `docs/DELIVERY-PROTOCOL.md`
3. `docs/ASSET-SOURCE-OF-TRUTH.md`
4. `docs/ENVIRONMENT-DELIVERY.md` (miljöleverans, verktyg och två spelplattformar; roller: `docs/WORKING-AGREEMENT.md`)
5. `docs/AI-COLLABORATION.md`
6. `docs/ACTIVE-GATE.md`
7. relevant implementation-/referensdokumentation

`docs/DELIVERY-PROTOCOL.md` styr evidens och acceptans. Tobias senaste
uttryckliga beslut har högst prioritet. Miljökällor och tidigare arbete bevaras;
`docs/ENVIRONMENT-DELIVERY.md` ger inga nya parallella skrivaruppdrag.

`docs/JEV-USAGE-POLICY.md` är bindande för när Jev/TypeSafe får användas: deterministisk kod äger regler och konsekvenser; Jev får endast vara ett begränsat beslutslager med validering, fallback och rätt rollout-gate. Varje icke-trivialt gameplay-, integrations-, QA- eller produktionsjobb ska göra ett uttryckligt `JEV_DECISION` enligt policyn (`JEV_NOT_NEEDED`, `JEV_OFFLINE_QA_CANDIDATE`, `JEV_SHADOW_CANDIDATE` eller `JEV_FUTURE_PILOT_CANDIDATE`) och upprepa det i leveransrapporten. Klassificeringen är inte tillstånd att aktivera Jev.

## Låst produktkärna

- spelet ska vara **roligt att spela**,
- spelaren ska **lära sig verklig hästkunskap genom att göra**,
- **ansvaret och plikterna kring hästen är gameplay**, inte dekoration — men **manuellt utförande är frivilligt**, se nedan,
- **ledning och manuell skötsel är borttagna (produktbeslut 2026-10-04)**: spelaren väljer «Rida nu», stallet gör hästen redo; välfärd och säkerhet gäller oförändrat. Se `docs/PRODUCT-CANON.md`,
- **UBRF är den verkliga spelplatsen och verkligheten är facit**,
- **Roblox är primär spelplattform**,
- **HTML/webb är också en riktig spelbar distribution**, inte bara en intern prototyp.

Webben får användas för snabb iteration, test och delning, men Roblox får aldrig behandlas som en senare port. Samtidigt får webbversionen inte förfalla till en icke-spelbar demo.

## FUN FIRST · RIDE FIRST · LEARN NATURALLY

Produktbeslut 2026-09-14. Spelaren kommer främst för att **rida**.
Hästkunskapen ska göra ridningen bättre och mer meningsfull — inte stå i
vägen för den.

Regeln, som ersätter tolkningen att varje plikt måste utföras manuellt:

> Skötsel och ansvar kring hästen är fortsatt meningsfull gameplay, men
> **manuellt utförande är frivilligt**. Säkerhet och välfärd är det
> **aldrig**. "Rida nu" betyder att stallet förbereder hästen korrekt åt
> spelaren; den som väljer att sköta om henne själv får positiva
> relations- och känsloeffekter — inte befrielse från ett straff.

Vad det innebär i praktiken:

- förberedelser är **bonus, inte barriär**,
- hästen ska **alltid vara korrekt och säkert förberedd** när ritten börjar,
  oavsett vem som gjorde arbetet,
- spelet får **aldrig** lära ut fel hästhantering för att spara tid,
- välfärdsstopp, säkerhetsgrindar och fysisk sanning om var hästen står
  gäller **lika hårt** i båda vägarna,
- belöningen för egen omsorg ska peka **uppåt** — "jag tog extra bra hand om
  henne", aldrig "jag hoppade över, därför fungerar hon dåligt",
- den mekaniska bonusen ska hållas **liten** så att frivillig skötsel inte
  blir en optimeringsplikt.

Hitta aldrig på en UBRF-detalj för att fylla ett hål. Saknas underlag: markera `[REFERENCE GAP]` eller `[antagande]` tills verkligheten kan verifieras.

## Source of truth

Vid konflikt gäller denna ordning:

1. Tobias uttryckliga produktbeslut.
2. `docs/PRODUCT-CANON.md`.
3. verifierade referenser i GitHub under `references/`, byggnadskort och `references/SITEPLAN.md`.
4. `docs/ASSET-SOURCE-OF-TRUTH.md` och Supabase-manifestet `public.reference_assets`.
5. aktuell implementation i Roblox och HTML/webb enligt aktiv gate.
6. Drive-original endast som upstream/proveniens när materialet ännu inte migrerats.
7. antaganden — endast minimalt och tydligt markerade.

**Google Drive är inte en build-dependency.** Implementeraren ska kunna genomföra en implementation även om Drive är helt otillgängligt. Om ett viktigt material bara finns där är det `[DRIVE-ONLY]` och arbetet stoppas för just den detaljen tills materialet finns i GitHub/Supabase eller ett verifierat derivat har skapats.

## Roller, review och leverans

Följ [WORKING-AGREEMENT](docs/WORKING-AGREEMENT.md) och
[AI-COLLABORATION](docs/AI-COLLABORATION.md); upprepa inte en alternativ
rollfördelning här. Granska faktisk diff, källor och tester på exakt SHA.
Utvecklarens summary och busy process är inte bevis.
Egna reviewerprov sker endast i isolerad kopia. Ingen produktion, installation,
extra agent eller kostnad följer automatiskt av ett granskningsuppdrag.

Lämna konsoliderade reproducerbara fynd, allvar, prov och begränsningar, sedan
STOPP. Oberoende teknisk review är aldrig Tobias produktacceptans.
Skydda källfidelity, accepterat beteende, gränser mellan ryttare/session/försök
och giltig start-/slutevidens. Begär inte att implementeraren provar det
uppskjutna hela spelarflödet mellan paket.

## Plattformskontrakt

### Roblox — primär spelplattform

Följ `roblox/README.md` och `roblox/docs/HORSE-MODEL-SPEC.md`.

Roblox-spåret har två delar:
- `roblox/src/` — hästsystem och gameplay i Luau,
- `roblox/buildings/` — anläggningens Studio-byggstenar.

Prioritera mjuk/responsiv horse movement, stabil kamera, rena animation transitions, keyboard/gamepad/touch, häst/rider-loop, enkel interaction/collision, responsiv Roblox-UI, performance och UBRF-igenkänning.

### HTML/webb — spelbar parallell distribution

`src/`, `index.html`, `tools/build.py` och `dist/` utgör den spelbara HTML/webbversionen.

Webben används dessutom för snabb prototypning, QA och beteendemätning. Den ska fortsatt kunna spelas utan konto och utan Roblox-klienten där produktkraven säger det.

När logik delas mellan plattformarna: porta **avsikt, regler, parametrar och acceptance criteria**, inte implementation rad för rad.

### Paritetsregel

> **Stående produktregel från 2026-09-28 — Roblox + webb samtidigt.**
> Det tidsbegränsade Roblox-först-undantaget från 2026-09-22 är avslutat.
> Varje framtida ändring som påverkar produktbeteende, gameplay, spelarföde,
> instruktioner, UI, lokalisering, hästhantering, lektioner, miljöbeteende eller
> annan spelbar upplevelse ska implementeras och verifieras på **både Roblox och
> HTML/webb i samma leverans**. En uppgift är inte klar när bara en plattform är
> uppdaterad.

Roblox är fortsatt primär spelplattform och är facit när plattformarna har driftat. Webben ska följa samma produktavsikt, regler, spelarföde, instruktioner och aktuella state. Rendering, input och teknisk implementation får vara plattformsspecifika.

**Ingen ensidig plattformsändring får lämnas som skuld.** Om en verklig teknisk plattformsskillnad gör identisk implementation omöjlig ska den:
1. dokumenteras innan leveransen avslutas,
2. beskriva samma avsedda spelarutfall på båda ytorna,
3. ha uttryckligt godkännande från Tobias som ett plattformsundantag.

Varje implementation/handoff ska därför redovisa:
- Roblox-filer och webbfiler som ändrats,
- parity-kontroll mellan plattformarna,
- test/build-resultat för båda,
- eventuella uttryckligen godkända plattformsskillnader.

Bygg inte en ny JS-only kärnfeature eller Roblox-only kärnfeature. Miljöändringar ska levereras genom gemensam källstyrd miljösanning och båda plattformarnas implementation enligt `docs/ENVIRONMENT-DELIVERY.md`.

## Scope guardrail

Tobias beslut 2026-12-13 gör realistiska rörelser och ridstilar till ett uttryckligt mål på båda plattformarna. Styrningen ska förbli lätt, rolig och responsiv. [Planen](docs/PLAN-STRIDEWAY-KLASS.md) föreslår gränsen för biomekaniken. Tobias avgör den före byggstart.

Bygg inte utan uttryckligt beslut:
- biomekanik utöver den gräns Tobias godkänner,
- simulatornivå på dressyrfysik,
- onödiga state machines/abstraktionslager,
- stora egna fysikmotorer,
- system som gör projektet större utan tydlig spelarvinst.

## Häst/ridning — release blocker

- lätt styrning, mjuka övergångar och referensriktiga rörelser tillsammans,
- snabb men mjuk styrrespons,
- bra low-speed precision,
- ingen creep/jitter,
- förutsägbar acceleration/inbromsning,
- kamera får inte göra styrningen trög,
- keyboard ska inte kännas rått binärt,
- gamepad/touch ska behålla analog precision,
- frame-rate-oberoende beteende,
- hästen får aldrig kännas som ett fordon med hästmodell ovanpå.

Förbättra befintlig arkitektur innan du uppfinner en ny.

## Byggnader och interiörer — hårdaste regeln

**Anläggningen ska kännas igen av någon som varit på UBRF. Verkligheten är facit.**

1. Öppna relevant repo-referens innan implementation.
2. Kontrollera alla tillgängliga verifierade vinklar, inte en enda bild.
3. Kontrollera relevant råfilm i `references/video/` innan en visuell/interiör detalj deklareras `REFERENCE GAP`; en panorering kan innehålla evidens som saknas i extraherade stillbilder.
4. Uppdatera byggnadskort/SITEPLAN först när ny evidens ändrar facit.
5. Koden följer kortet; kortet följer verifierat originalmaterial.
6. Verifiera visuellt från motsvarande vinkel innan "klart" — och rapportera då `READY_FOR_REVIEW`, inte egen acceptans.
7. Stiliserat betyder förenklat — inte påhittat.
8. Saknas evidens efter full källkontroll: märk `[REFERENCE GAP]`.
9. Placering på tomten styrs av verifierad `references/SITEPLAN.md`.
10. Flytta inte byggnader/dörrar/fönster/möbler för att lösa UI-/kamera-problem.

**Bilder och filmer är specifikation, inte inspiration.** Finns visuell evidens får arkitektur, interiör, färg, proportioner, öppningar, möblering eller placering inte hittas på.

## Referensmaterial och Drive

Drive-mappen `UBRF` är endast insamlings-/originalyta. När nytt material läggs där ska relevant material migreras eller härledas till GitHub/Supabase innan någon builder blir beroende av det.

Använd:
- `references/` för kort, siteplan, manifest, kontrollsummor och licenser (text),
- det privata repot `Carneteg/ubrf-referenser` för verifierade foton, frames och råfilmer med samma sökvägar som under `references/` (flyttplanen steg 4, `docs/FLYTTPLAN-REFERENSER.md`); verktygen hittar dem via `UBRF_REFERENSER`,
- `docs/ASSET-SOURCE-OF-TRUTH.md` för källpolicy,
- Supabase `public.reference_assets` för sökbart manifest.

Ingen builder ska instrueras att "gå till Drive" som enda väg till en build-kritisk källa. Faktisk åtkomst verifieras bara när uppgiften behöver den och inom gällande mandat; tidigare anslutningar är inte nya arbetsorder.

## Aktiv gate

`docs/ACTIVE-GATE.md` pekar ut aktuell kvalitetsgrind. Läs den före gameplay-, movement-, camera- eller inputändringar. Scope får inte expanderas utanför aktiv gate utan Tobias uttryckliga beslut. Vid inaktuellt gate-dokument gäller Tobias senaste beslut och aktuell PR-status; dokumentet ska uppdateras innan motstridig implementation fortsätter.

## Git

- arbeta på feature branch,
- beskrivande commitmeddelanden på svenska,
- ett tydligt ansvar per PR,
- undvik parallella PR:er som ändrar samma kärnfiler,
- dokumentera vad som testats **och vad som inte har kunnat verifieras**,
- fyll Acceptance Contract, testbevis, falsifieringsbevis, kvarstående risk och human-gate-status enligt `docs/DELIVERY-PROTOCOL.md`,
- merge först efter oberoende review, relevanta regressionskontroller och eventuell uttrycklig human acceptance.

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
