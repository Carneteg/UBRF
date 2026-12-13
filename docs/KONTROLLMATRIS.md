# Kontrollmatris — vad spelaren faktiskt trycker på

Skriven på PO-tillägget till #151 (2026-09-09): *"Inventera faktiska
inputbindningar och HUD i webb/Roblox innan ändring; dokumentera den
plattformsspecifika kontrollmatrisen."*

**Allt nedan är läst ur källan**, inte ur minnet. Källorna är:

> Produktbeslut 2026-10-04: raderna för att leda/släppa, sadla, tränsa och ta sadel/träns är borttagna — stallet gör hästen redo vid «Rida nu».

| Yta | Fil |
|---|---|
| Roblox tangent/gamepad | `roblox/src/client/Input.luau` |
| Roblox uppsittning och lektionsval | `roblox/src/client/init.client.luau` |
| Roblox knappar på hästen | `roblox/src/client/InteractionController.luau` |
| Roblox pekskärm | `roblox/src/client/TouchControls.luau` |
| Webb tangentbord | `src/game.js` (`keydown`/`keyup`) |
| Webb pekskärm | `src/mobil.js` |

Den här filen **beskriver**; den binder ingenting. Ändras en bindning ska
matrisen ändras med den, och `roblox/tests/klient.spec.luau` faller om
kontrollhjälpen påstår en tangent som inte längre gör vad den lovar —
provet fyrar hjälpens egen tangent och läser vad `Input.luau` gjorde.

## Roblox

| Handling | Tangentbord | Gamepad | Pekskärm |
|---|---|---|---|
| Sitt upp (knappen på hästen) | `E` | `ButtonX` | tryck på knappen |
| Sitt av | `E` | `DPadDown` (styrkors ned) | `SITT AV` (CAS-handling) |
| Rida nu (knappen på hästen) | `R` | `DPadRight` (styrkors höger) | tryck på knappen |
| Titta in i boxen | `V` | `ButtonL2` | tryck på knappen |
| Öppna / stäng dörr | `X` | `ButtonR3` | tryck på knappen |
| **DRIV** — ett steg upp i trappan | `W` / `↑` (även `LeftShift`) | `R1` | `DRIV` |
| **BROMS** — ett steg ned; ur halt: rygga | `S` / `↓` (även `LeftControl`) | `L1` | `BROMS` |
| Styr | `A` / `D` | vänster spak | spaken |
| Tempo inom gångartens band | — | vänster spak | spaken |
| Tygel (kontakt) | `Q` | `R2` | *ingen knapp* |
| Halvhalt (parad) | `F` | `B` | *ingen knapp* |
| Sits lätt / djup | `Z` / `C` | `L2` | *ingen knapp* |
| Hoppa | `Space` | `A` | HOPP-knapp (Roblox-touch, #276; ingen på webben) |
| Lektionen vidare | `R` | `Y` | kortets knapp |
| Se ritten (ridanalys) | `T` | `X` | *Se ritten* |
| Gå vidare | `G` | — | *Gå vidare* |
| Kontrollhjälp — öppna/stäng | `H` | `DPadUp` | `?`-knappen uppe till höger |
| Kontrollhjälp — stäng | `H` | `DPadUp` | panelens *Stäng* |
| Skötselns handling (hälsa, kolla, rykta, kratsa, sadla, tränsa) | — | — | EN knapp per fas i panelen (#273 S2) |
| Eftervårdens val (stallet / själv) och handlingar | — | — | samma knappar, efter avsittning (#273 S3) |

Sedan #273 (2026-10-01) öppnas kontrollhjälpen **aldrig av sig själv**.
Vänstermenyns fyra kärnrader — ett steg upp, ett steg ned, styr, sitt
upp/av — är det en ny spelare behöver. Tygel, halvhalt, sits och hopp
står under rubriken **Avancerat** i listan, och är neutrala i
grundridningen (`RidKanon.SVAR.HJALP_KRAV = 0`).

## Webb

Sedan #273 (Tobias beslut 2026-10-01, T3 och T4). Kärnan först; resten är
**Avancerat** och behövs inte i grundridningen.

| Handling | Tangentbord | Pekskärm |
|---|---|---|
| Använd / sitt upp (till fots) | `E` | `ANVÄND` |
| **Ett steg upp i gångarterna** | `W` / `↑` | `DRIV` |
| **Ett steg ned i gångarterna** | `S` / `↓` | `BROMS` |
| Styr | `A` / `D` | spaken |
| Sitt av | `E` | `SITT AV` |
| Byt vy | `V` | `VY` |
| Kontrollhjälp | `H` | panelens `?` |
| Nästa moment (bara tävlingens momentserie) | `N` | `NÄSTA` |
| *Avancerat:* Tygel (kontakt) | `Mellanslag` | *ingen knapp* |
| *Avancerat:* Halvhalt | `F` | *ingen knapp* |
| *Avancerat:* Sits lätt / djup | `Shift` / `Ctrl` | *ingen knapp* |
| *Avancerat:* Lättridning | `R` | *ingen knapp* |
| *Avancerat:* Diagonal | `Q` | *ingen knapp* |
| *Avancerat:* Spö | `G` | *ingen knapp* |
| **Hoppa** | *inget eget reglage* | *inget eget reglage* |

## Ett steg upp, ett steg ned — och hoppet utan reglage

**Ett tryck är ett steg**, som på Roblox. Under knapparna ligger webbens
egen ridmodell — skänkelimpuls upp, halvhalt ned (`src/game.js`
`ridBroms`/`ridDriv`, genom samma halvhaltskanal som `F`) — men spelaren
behöver inte kunna den för att rida. Före #273 fanns inget ensamt reglage
för «långsammare» på webben: `S` tog bort skänkeln, och när tangenten
släpptes läste modellen resan tillbaka som en framåtimpuls (uppmätt: trav,
`S` i 0,6 s, släpp → galopp). Ridfysiken är oförändrad; det som ändrats är
vilken befintlig kanal tangenten matar.

På pekskärm **styr spaken, och bara det**. Fart är `DRIV` och `BROMS`.

[PLATTFORMSSKILLNAD] Roblox spak flyttar dessutom tempot inom gångartens
band; webbens gör det inte. Roblox `BROMS` ur halt är rygga; webben har
ingen rygga.

**Avsprånget kommer ur anridningen.** Webben har ingen hoppknapp; hoppet
avgörs av hur hästen rids fram mot hindret. Roblox har ett hoppreglage
(`Space`/`ButtonA`) och, på pekskärm, en HOPP-knapp (#276) som syns vid all
vanlig uppsutten ridning — inget clear round-krav. Enda undantaget är
markbommen (skrittbom som inte ska hoppas). Skillnaden mot webben (ingen
hoppknapp) är ett av Tobias godkänt plattformsundantag, 2026-10-05.

De avancerade hjälperna gör vad de alltid gjort för den som använder dem,
men **ingen straffas för att låta bli**: yttertygelstödet och sitsstödet
är neutrala i balansmodellen i grundridningen (`SVAR_KANON.HJALP_KRAV = 0`,
samma tal på Roblox genom `RidKanon`).

## Kontextuell rid-UX — DRIV och BROMS

Arkitekturbeslut och Acceptance Contract **2026-09-17**, efter fysisk QA på
iPad. Före beslutet hade ridningen **tio** namngivna knappar i två galler
nere till höger, byggda som `TextButton` i vår egen `ScreenGui`. Det var en
PC-simulators reglagepanel på en surfplatta, och den föll på QA.

Ridningen har nu **två handlingar och en utgång**, alla i
`ContextActionService`:

| Handling | Namn i koden | Bunden av | Pekknapp |
|---|---|---|---|
| Driv | `ActionDriv` | `Input.bind()` | ja, CAS ritar den |
| Broms | `ActionBroms` | `Input.bind()` | ja, CAS ritar den |
| Sitt av | `ActionSittAv` | `init.client` vid uppsittning | ja, CAS ritar den |

**Vi ritar ingen av dem.** `TouchControls` sätter titel, plats och
genomskinlighet på knappar tjänsten äger, och bygger inte en enda egen
knapp. Kontraktet förbjuder uttryckligen en egen `TextButton`/`ImageButton`
för ridningens reglage, och `tools/kolla-reglagepanel.py` läser källan och
faller om panelen kryper tillbaka.

### Trappan

    Rygga  ↔  Halt  ↔  Skritt  ↔  Trav  ↔  Galopp

Ett tryck är **en hjälp och ett steg**. Ingen knapp hålls inne, varken för
att byta gångart eller för att fortsätta: hästen bär gångartens hemtempo
själv. `intent.forward` finns kvar men skjuter bara tempot **inom** bandet
— den väljer ingen gångart, och den startar ingenting ur halt.

**Rygga bor inte i `Gaits.ORDER`.** Pinnen är `MovementController.ryggar`.
Att skjuta in den i ordningen hade flyttat varje index med ett, och taket,
uthålligheten, serverns validering och paritetsprovet läser alla
`Gaits.index`. Hon ryggar i halt — det gjorde hon före beslutet också.

### Spärren

`Input.IMPULS_SPARR` = **0,60 s**, inom kontraktets spann 0,5–0,8. Den är
**per handling**: att ge för mycket och genast ta tillbaka är ridning, att
hamra på samma hjälp är det inte. Klockan är utbytbar (`Input._klocka`) så
att provet kan mäta båda halvorna — att andra trycket stoppas, och att
spärren faktiskt släpper när tiden gått.

### Vad pekytan tappade, och vad som står öppet

Tygel, halvhalt, sits och hopp hade var sin knapp i panelen och har ingen
nu. `KontrollHjalp` tiger om dem på en pekenhet i stället för att namnge en
knapp som inte finns — en rad utan reglage listas inte alls.

> **[ÖPPEN FRÅGA — produktägaren]** Utan de fyra är balansmodellen
> — yttertygelstöd, halvhalt, djup sits — stängd på en ren pekenhet.
> Vägen tillbaka är fyra `BindAction` till, inte en ny panel.

> **[ÖPPEN FRÅGA — arkitekten]** `loco.gait` säger `"walk"` medan hon
> ryggar, därför att `StateMachine` räknar gångarten ur
> `Gaits.forSpeed(math.abs(speed))`. Raden är äldre än det här kontraktet;
> det som ändrats är att ryggningen nu är ett läge man stannar i i stället
> för ett hållet utslag, så etiketten ligger kvar. Animation, ljud och damm
> läser `loco.gait`. Rättelsen hör hemma i rörelsemodellens kärna och
> ligger utanför den här gatens scope.

### Paritet mot webben

Webbens `GANGORDNING` är `["halt","skritt","trav","galopp"]` och har ingen
egen rygga-pinne; där backar hästen i halten som en **följd**, och
`src/ovningar.js` beskriver det som ett fel ("Hästen backar i halten: för
mycket hand, för lite säte"). Förmågan är alltså densamma på båda ytorna —
hon kan backa, i halt — och det som skiljer är **vägen in**: ett steg i
trappan på Roblox, ett hållet utslag på webben. Inmatningsadaptern får vara
plattformsspecifik enligt paritetsregeln; **trappan som regel bör porteras
till webben** i ett eget beslut, och det har inte fattats här.

## Regler som gäller på båda ytorna

1. **Reglagen följer inmatningen, inte plattformen.** En ren pekenhet får
   aldrig en bokstav hon inte kan trycka på; en iPad med tangentbord får
   den. Ordningen är tangentbord → gamepad → touch.
2. **En begäran är en flank, inte en ström.** En hållen gångartsknapp ger
   **ett** steg. Mätt i `roblox/tests/touch.spec.luau`, inklusive att 120
   bildrutor inte ger fler begäranden än 10 — bildrutetakten ändrar inte
   upplevelsen. Sedan 2026-09-17 gäller dessutom att **tio tryck på samma
   bildruta ger ett steg**: spärren, mätt i `driv-broms.spec.luau`.
3. **Ingen begäran överlever en avsittning.** `Input.unbind()` nollar även
   `_upEdge`/`_downEdge`. Att den inte gjorde det var ett verkligt fel:
   en spelare som tryckte Shift och satt av fick gångartsbytet på första
   bildrutan efter nästa uppsittning.
4. **En panel som står uppe styr inte hästen.** Under kort och ridanalys
   fryses ridningen, och `Input.consume()` körs ändå och kastas så att
   engångsflankerna inte sparas till efter pausen.
5. **Minst 44 px träffyta** på varje knapp spelaren måste kunna nå.
6. **Hjälpen går alltid att öppna igen.** En panel som bara går att stänga
   är en engångsruta, och det var precis felet #153 rapporterade som
   P2-4b: `H` fanns, men på en iPad utan tangentbord fanns ingen väg
   tillbaka när panelen väl var bortstängd.

## Styrkorsets knappar — varför `DPadUp` och `DPadDown`

`DPadUp` valdes för #161 (hjälpen) och `DPadDown` för #162 blockerare 2
(avsittningen) därför att de är **lediga**, och det är kontrollerat mot
källan, inte antaget. Sedan #182 är hela huvudboken följande — och den är
huvudboken, inte de tre rader man råkar titta på:

| Bunden | Av | Till | Lever när |
|---|---|---|---|
| `Thumbstick1` | `Input.luau` | styrning och framåt | i sadeln |
| `ButtonA` | `Input.luau` | hopp | i sadeln |
| `ButtonB` | `Input.luau` | halvhalt | i sadeln |
| `ButtonB` | `TackForradService.luau` | **ta tränset** (boxfronten) | på marken |
| `ButtonL1` | `TackForradService.luau` | **ta sadeln** (boxfronten) | på marken |
| `ButtonL2` | `StallService.luau` | **titta in** (boxmarkören) | på marken |
| `ButtonR3` | `DorrService.luau` | **dörr** | **alltid** |
| `ButtonR1` / `ButtonL1` | `Input.luau` | **DRIV** / **BROMS** | i sadeln |
| `ButtonR2` | `Input.luau` | tygel | i sadeln |
| `ButtonL2` | `Input.luau` | sits | i sadeln |
| `ButtonY` | `init.client.luau` | lektionen vidare | i sadeln |
| `ButtonX` | `init.client.luau` | se ritten | i sadeln |
| `ButtonX` | `InteractionController.luau` | **sitt upp** (prompten) | på marken |
| `DPadDown` | `init.client.luau` | sitt av | i sadeln |
| `DPadRight` | `InteractionController.luau` | **Rida nu** | vid hästen före förberedelserna |
| `DPadRight` | `InteractionController.luau` | **Sitt upp på stora banan** (B eller håll raden på pekskärm) | vid redo häst i ridhuset när Rida nu försvunnit |
| `DPadLeft` | `InteractionController.luau` | **led / släpp** (prompten) | på marken |
| `DPadUp` | `KontrollHjalp` via `init.client.luau` | kontrollhjälpen | **alltid** |
| `ButtonY` | `InteractionController.luau` | **sadla** (prompten) | på marken |
| `ButtonY` | `InteractionController.luau` | **tränsa** (prompten) | på marken |
| `ButtonB` | `TackForradService.luau` | **ta tränset** (boxfronten) | på marken |

`ButtonStart` och `ButtonSelect` valdes bort trots att de också är
obundna i UBRF: de är reserverade av Roblox egna menyer på konsol, och en
hjälpknapp som ibland öppnar Roblox-menyn i stället är sämre än ingen.

## Kontextregeln — varför `ButtonX` och `ButtonY` står två gånger

Efter #182 finns **tre knappar på hästen**: sitt upp, rida nu och led.
De är ProximityPrompts, och en ProximityPrompt kräver bara närhet — alltså
räcker det inte att knapparna skiljer sig från varandra, de måste hålla mot
tabellen ovan. Första utkastet gav dem `ButtonX`/`ButtonY`/`ButtonB`, som
var unika inbördes och samtidigt var *se ritten*, *lektionen vidare* och
*halvhalt*. Det fyndet är hela skälet till avsnittet du läser.

Regeln som gäller, och som mäts i båda riktningarna:

1. **Knapparna på hästen lever bara på marken.**
   `InteractionController.setEnabled(false)` körs vid uppsittning och
   gäller **alla tre** prompttabellerna — inte bara uppsittningens, vilket
   var den faktiska buggen. Läget sparas, så en prompt som byggs *medan*
   spelaren rider föds avstängd.
2. **Ridningens reglage lever bara i sadeln.** `Input.bind()` vid
   uppsittning, `Input.unbind()` vid avsittning, och init.clients *se
   ritten*, *lektionen vidare* och *gå vidare* ligger alla efter
   `if not ride then return end`.
3. **Det som lever i båda lägena får ingen prompt röra.** Hjälpens
   `DPadUp` ligger före `not ride`-grinden med flit (#161) och är därför
   låst.

`ButtonX` får därför stå två gånger: det är Roblox **eget standardvärde**
för en ProximityPrompt — sätter man ingenting blir det ButtonX ändå, så
knappen går inte att slippa, bara att flytta — och de två betydelserna kan
enligt regel 1 och 2 aldrig vara uppe samtidigt.

**Tangentbordet har alltid fungerat så här**: `E` är både uppsittningsprompt
och avsittning, `R` är både *rida nu* och *lektionen vidare*. Skillnaden är
att regel 1 var *påstådd* men inte sann före #182:s omtag — `R` i sadeln
fyrade faktiskt «Rida nu» också, eftersom bara uppsittningsprompten
stängdes av. Samma rättelse stänger tangentbordets hål och gamepadens.

Provet `roblox/tests/klient-ledprompt.spec.luau` bygger huvudboken **ur
källan** — det fyrar kandidatknapparna genom `Input.luau`s egen bindning
och genom klientens egen `InputBegan`, i båda lägena — och faller om en
promptknapp krockar med något som lever samtidigt.

### `ButtonY` och `F` — sadelknappen (#235 FAS 2)

Efter FAS 2 finns **fyra** knappar på hästen. Styrkorset var slut: vänster
och höger gick till de två som var nya i #182, och upp/ned är låst sedan
#161/#162. Sadelknappen står därför på `ButtonY` och `F` — «lektionen
vidare» respektive «halvhalt», som **båda bara lever i sadeln**.

Det är samma kontextregel som redan bär `ButtonX` och `R`, och den är inte
gratis: «Sadla» finns bara när spelaren står på marken **och bär hästens
sadel**, och `setEnabled` släcker numera **alla fyra** prompttabellerna.
Den raden är hela delningens bärande vägg — glöms en tabell där blir
`ButtonY` både «Sadla» och «lektionen vidare» i samma tryck, vilket är
exakt det fynd som fällde första utkastet till #182.

`klient-ledprompt.spec.luau` mäter det i båda riktningarna: den bygger
huvudboken ur källan, kontrollerar att sadelknappens andra betydelse bara
lever i sadeln, och att alla fyra knapparna är avstängda där.

### Tränset — två delningar till (#235 FAS 3)

**På hästen** delar «Tränsa» rad, tangent och knapp med «Sadla». Det är
kanon som bär den delningen, inte en kontextregel om lägen: tränset kräver
att hon är sadlad (`tack.sadeln_forst`), och sadelknappen finns bara så
länge hon är osadlad. De kan alltså aldrig vara uppe samtidigt.

Vinsten är att kolumnen på hästen stannar på **fyra rader** i stället för
fem. På en telefon i landskap är det skillnaden mellan en lista och en vägg.

Servern äger regeln; `tack-fas3.spec.luau` mäter nejet på en osadlad häst,
och `klient-ledprompt.spec.luau` mäter att controllern bygger **en knapp i
taget** när bara en av frågorna svarar ja.

**På boxfronten** gäller motsatsen: sadeln och tränset hänger på samma
front och är inom räckhåll **samtidigt**. De får därför inte dela tangent.
Sadeln behåller Roblox standardvärde (`E` / `ButtonX`); tränset får `T` och
`ButtonB`, som båda bara lever i sadeln. Delade de standardvärdet hade vi
byggt precis det #235 rapporterade: flera prompter i djupet där bara den
närmaste går att nå.

### Handkontrollens budget är slut — och vad som återstår

Efter FAS 3 är varenda knapp på handkontrollen bunden, och **fem av
bindningarna på marken bärs av kontextregeln** i stället för av ledigt
utrymme. Efter #182 del 3 är `ButtonR3` dörrens, och **`ButtonL3` är den enda
obundna knappen som återstår** — en tumsticksklick, dålig träffyta
för något man gör ofta.

Det är inte ett fel i dag — varje delning är mätt i båda riktningarna — men
det är ett **tak**. Nästa knapp på marken har ingen plats att ta, och då är
frågan en annan: en kontextuell «gör i ordning»-knapp som gör nästa steg i
kedjan, i stället för en knapp per moment. Det beslutet ligger utanför
#235 och är flaggat i FAS 3-rapporten.

### Promptkonkurrensen — mätt, inte gissad (#182 del 3)

`promptkonflikt.spec.luau` bygger hela anläggningen och ställer en spelare
vid sin egen boxfront. Mätningen där:

> **elva prompter inom räckhåll samtidigt**, byggda av fem filer som inte
> känner varandra — tre dörrar, två grannboxars sadlar, två tränsen,
> hästens fyra egna. **Sex av dem delade `E`.**

Roblox standard `Exclusivity = OnePerButton` visar bara den **närmaste**
av flera på samma knapp. Fem av de sex fanns alltså utan att spelaren
kunde se att de fanns. Det är den andra halvan av #235:s rotorsak — den
första var att promptlagret inte renderade alls på telefon.

**Två ändringar, och båda behövs:**

1. **`Exclusivity = AlwaysShow` på varje prompt.** Ingenting döljs.
2. **Distinkt knapp per HANDLING.** Samma handling på olika föremål — tre
   dörrar, två sadlar — delar knapp med flit: närheten avgör, och det är
   så en världsprompt ska fungera. Två OLIKA handlingar får aldrig dela,
   för då kan spelaren inte välja utan att gå.

**Dörren är den enda prompten som lever i båda lägena.** Man öppnar en
dörr både till fots och från hästryggen, så den kan inte bära
kontextregeln — det finns inget läge där den är släckt. Roblox standard
`E`/`ButtonX` var därför en verklig krock: `E` är **avsittning** i sadeln
och `ButtonX` är **se ritten**. Att öppna en dörr från hästryggen hade
gjort båda sakerna i samma tryck.

Dörren får därför `X` och `ButtonR3` — de enda som är lediga i hela
matrisen, i båda lägena. Just för att den är den enda som behöver det
kunde `MountPrompt` behålla sitt `E`/`ButtonX`.

Alla övriga markprompter bär kontextregeln mot en bindning som bara lever
i sadeln, och `promptkonflikt.spec` mäter att ingen av dem krockar med en
annan handling där spelaren faktiskt står.

### Avsittningen (#162 blockerare 2)

Fram till #162 fanns **ingen** gamepadväg av hästen. `begarAvsittning`
var bunden till `E` och inget annat, medan uppsittningen går genom en
ProximityPrompt som handkontrollen når utan problem. En spelare med bara
handkontroll kom alltså upp på hästen och satt kvar där. Kontrollhjälpen
gjorde det värre genom att skriva `E` i gamepadkolumnen — en tangent
presenterad som ett reglage.

`DPadDown` är resten av styrkorset efter hjälpen, och paret läser sig
självt: hjälpen upp, av hästen ned. Ingen befintlig rid-, hopp-,
replay-, lektions- eller hjälpbindning ändrades.

Ledtexten i panelen **härleds** numera ur bindningen
(`KontrollHjalp.AVSITTNING_GAMEPAD` → `PADNAMN`), så texten och
reglaget kan inte glida isär igen. Det var den andra halvan av samma
blockerare.

**Ingen befintlig rid-, hopp- eller replaybindning har flyttats** för att
göra plats. Det var ett uttryckligt krav i #161.

`roblox/tests/klient.spec.luau` läser `KontrollHjalp.GAMEPADKNAPP` ur
modulen, kontrollerar att den inte finns i listan ovan, och fyrar den
genom klientens egen `InputBegan` — så tabellen här går att kontrollera
mot källan i stället för mot minnet.

## Skötselns moment (#161)

Skötseln kvitteras inte längre med ett tryck per fas. Varje fas har
**moment**, och de trycks på i skötsel-HUD:en:

| Fas | Moment | Ordningskrav |
|---|---|---|
| Hälsa lugnt | de tre framgångssätten | ett **val**, inte en lista |
| Visitera | fem punkter | strikt, framifrån och bakåt |
| Rykta | tre redskap × sina zoner | **redskapsordningen** är strikt, zonordningen fri |
| Gör i ordning | fyra hovar, sedan fyra utrustningssteg | strikt |
| Led till ridhuset | ett moment | — |
| Eftervård | fem steg efter avsittning | strikt |

Momenten **härleds ur `src/spel/skotsel.js`**, inte ur en Luau-lista. En
ny visitpunkt i JS-källan blir ett moment på Roblox utan att en rad Luau
ändras.

Momentknapparna är 44 px höga (`PreparationController.TRAFFYTA`).
Fasraderna ovanför dem är **inte** tryckbara — de är en lägesvisning, och
behöver därför inte samma yta.

### Var HUD:en ligger (PO-order 09:36)

Skötsel-HUD:en är **två ytor med olika livslängd**, inte en panel:

| yta | plats | när |
|---|---|---|
| spåraren | uppe till höger, hopfälld 300×60 px | alltid |
| spåraren utfälld | samma hörn, högst 45 % av skärmhöjden | när spelaren fäller ut den |
| interaktionspanelen | centralt nedtill, högst 420×300 px | **bara** medan spelaren står inom räckhåll och har något att välja på |

Hopfälld visar spåraren målet och `3/5`. Hela huvudraden är växlingsknappen
— 44 px, ett tryck var som helst på rubriken. Utfälld lägger den till
faslistan (som rullar när den inte ryms) och en kort hjälptext.

`PreparationController.SIKTRUTA` är kontraktet i tal: mitten av skärmen
(x 0,30–0,70, y 0,25–0,85), där avataren står och dit man tittar. Den
**hopfällda** spåraren får aldrig gå in i den, och `varldshud.spec` mäter
det på iPad (liggande och stående), laptop, skrivbord och telefon. Den
utfällda spåraren och interaktionspanelen får — båda är tillfälliga och
båda är spelarens eget beslut.

Spåraren börjar under `KontrollHjalp`s `?`-knapp: topbarens inset + 12 px
marginal + 48 px knapp + 8 px luft. Modulerna känner inte varandra, så
`klient.spec` mäter i stället att rutorna inte krockar — i skärmens
koordinater, eftersom de två ScreenGui:erna hanterar topbaren olika.

## Not tested

Matrisen är läst ur källan och provad headless. Att tangenterna känns
rätt i handen, att gamepadens knappar sitter där fingret väntar sig dem,
och att pekknapparna går att träffa under en ritt på en riktig iPad är
`NOT_TESTED` — Studio, fysisk touch och fysisk gamepad är separata
manuella grindar.

Särskilt `NOT_TESTED` efter #161, och uttryckligen inte omskrivet till
PASS:

- att `DPadUp` faktiskt fyrar på en fysisk handkontroll (bänken fyrar
  `InputBegan` själv — den provar bindningen, inte hårdvaran),
- att `?`-knappen uppe till höger går att träffa med tummen medan man
  håller i en iPad, och att den inte hamnar under Roblox egen topbar på
  en enhet med hak,
- att skötselns momentlista går att rulla och trycka på under ett riktigt
  pass, med två tummar samtidigt.

Och efter #182, uttryckligen `NOT_TESTED`:

- att Roblox **egen prompt-UI ritar en styrkorssymbol** för `DPadLeft` och
  `DPadRight`. Bänken har ingen rendering; den mäter bindningen, inte
  glyfen. Ritas ingen symbol är knappen fortfarande rätt bunden, men
  spelaren får läsa sig till den — det är en Studio-grind,
- att de tre knapparnas 64 px-kolumn ser åtskild ut på dator och iPad,
- att styrkors vänster/höger faktiskt fyrar prompten på en **fysisk**
  handkontroll.
