# ART_STYLE.md — facit för allt visuellt i Ridskolan

**`ui-kit-demo.html` i projektroten är den visuella sanningen.** Öppna den innan
något ändras. Variablerna och komponenterna där återanvänds i hela spelet — de
skrivs inte om, de importeras. Den här filen beskriver dem; vid konflikt vinner
`ui-kit-demo.html`.

Filen har två delar med olika genre:

- **Gränssnittet** (HUD, menyer, knappar, paneler) ska bli *lugnt och
  stallnära*: platta paneler i mörkt brunt och vit fet rundad text. Kitet nedan
  gäller tills det är ombyggt. Se
  [Gränssnittet — beslut B](#gränssnittet--beslut-b).
- **3D-världen** (ljus, material, miljö, hästar) är *stämningsfull, texturerad
  semirealism*: varmt ljus i stallet, kallt dis utomhus, ytor med struktur och en
  plats som ser använd ut. Se [3D-världen](#3d-världen).

Vi härmar en genre, aldrig ett enskilt spels bilder, modeller, texturer,
logotyper eller namn. Inget material hämtas ur ett annat spel, varken som fil,
skärmdump eller uttag ur klienten.

Läs också `references/` innan något visuellt görs.

## Variablerna

Alla färger ligger i `:root`. Ändra dem där — aldrig inline, aldrig en hex i en
komponent.

```css
--sky-top:#4EA8DE;   --sky-bottom:#9BD4F5;
--grass:#5CBB3F;     --grass-dark:#2E8B2E;   --grass-light:#8FD65A;
--panel-top:#8A3BD4; --panel-bottom:#4A1B6D; --panel-border:#F6C445;
--gold:#F6C445;      --gold-dark:#C99424;    --cream:#F5EFE0;
--emerald:#3DDC97;   --heart:#FF5A79;        --brown:#8B5A2B;
--btn-green-top:#7ED957;  --btn-green-bottom:#3E9E2E;
--btn-gold-top:#FFD966;   --btn-gold-bottom:#E0A62E;
--btn-purple-top:#A55BE8; --btn-purple-bottom:#6A2C91;
--text-outline: 0 2px 0 rgba(40,10,60,.55);
```

Typsnitt: `"Arial Rounded MT Bold", "Trebuchet MS", Verdana, Arial, sans-serif`.
Rundat, tjockt, inget annat.

## Komponenterna

Klassnamnen kommer från kitet och används som de är:

| Klass | Vad |
|---|---|
| `.scene` | hela spelytan: himmelsgradient, sol, moln, kullar |
| `.sun` `.cloud .c1 .c2` | sol med glow, moln som driver långsamt i sidled |
| `.hills` `.hill .h1 .h2 .h3` | tre rundade kullager i gräsfärgerna |
| `.hud` | översta raden: nivåbricka, XP-mätare, pillren |
| `.badge-lvl` | rund nivåbricka, lila radial med guldkant |
| `.pill` | valuta/liv: mörk lila kapsel med guldkant och `+`-knapp |
| `.coin.gold` `.gem` `.heart` `.plus` | mynt, ädelsten (roterad ruta), hjärta, plusknapp |
| `.xp` `.bar` `.fill` `.fill.mint` `.gloss` `.txt` | mätare med glansreflex och text i mitten |
| `.gametitle` `.subtitle` | speltiteln som guldgradient med lila drop-shadow |
| `.panel` `.panel h2` `.inner` | lila panel med guldram och rundad rubrikflik |
| `.quest` `.icon` `.info` | uppdragsrad: rund guldikon, text, liten mätare |
| `.btn` + `.green` `.gold` `.purple` `.big` `.round` | knappar |
| `.btnstack` `.btnrow` `.menu-center` `.row` | layout |

**Knappen är signaturen:** 6 px hård skugga under, inre vit glans upptill, inre
mörk skugga nedtill, och en indragen vit outline (`outline-offset:-6px`). Vid
tryck sjunker den 4 px och skuggan krymper till 2 px. `.big` pulsar långsamt.

**Mätaren** har alltid tre lager: `fill`, `gloss` och `txt`.

**Rubrikfliken** i panelen har `border-radius:18px 18px 40% 40%` — den rundade
underkanten är en del av uttrycket.

## Formspråk

- Inga skarpa hörn. Paneler 22 px, knappar 18 px, runda knappar 50 %.
- Chunky: 4 px guldram runt paneler, 2,5 px runt piller och mätare.
- All text är fet (800–900) och vit med `--text-outline`.
- Ikoner är runda med vit kant och skugga under.

## Gränssnittet — beslut B

**Tobias beslut 2026-12-26: B, lugnare paneler.** Gränssnittet ska smälta in i
stallmiljön i stället för att sticka ut från den.

- **Paneler:** platta, i mörkt trä- eller lädertonat brunt. Ingen guldram och
  ingen gradient, bara en tunn mörkare kant.
- **Text:** vit, fet och rundad, med samma typsnitt som idag. Ingen lila skugga.
- **Knappar:** samma bruna ton, något ljusare än panelen. Vid tryck mörknar
  knappen. Ingen glans, ingen puls och ingen hård skugga under.
- **Effekter:** få. Mätare får behålla en enkel fyllnad. Glans och partiklar
  tas bort.
- **Formspråket behålls:** rundade hörn, fet text och stora träffytor för iPad.

Startvärden `[antagande]`, trimmas mot 3D-världen när ljuset är på plats:

```css
--ui-panel:#4A2E1E;      --ui-panel-kant:#2E1C12;
--ui-knapp:#6B4430;      --ui-knapp-tryck:#55351F;
--ui-text:#FFFFFF;       --ui-text-dampad:#E8DCCB;
--ui-accent:#D9A441;     /* sparsamt: aktivt val, framsteg */
```

Kitet ovan (`ui-kit-demo.html`) gäller tills det är ombyggt. Ombyggnaden görs
i ett eget steg, på webben och i Roblox samtidigt, med kitet som första
leverans så att resten av spelet kan importera de nya variablerna.

## 3D-världen

**Tobias beslut 2026-12-26: stilen godkänd.** Gäller Roblox och webbens 3D-scen.
Spelarens egen figur omfattas inte.

### Grundregler

1. **Verkligheten är facit för vad som finns och var.** Stilen styr ljus,
   material och detaljnivå. Den flyttar, lägger till eller hittar aldrig på
   byggnader, öppningar, möbler eller rekvisita. Byggnadskorten och
   `references/SITEPLAN.md` gäller som förut (`CLAUDE.md`).
2. **Ljuset är det första verktyget.** Det ger störst skillnad per arbetstimme
   och ändrar ingen geometri.
3. **Ytor har struktur.** Trä har ådring, tegel har fogar, gatsten har mönster och
   djup, sand har korn och spår. Släta enfärgade ytor används bara där
   verkligheten är slät: glas, lackad metall och plast.
4. **Platsen ser använd ut.** Detaljer som finns på UBRF i verkligheten visas,
   till exempel hinkar, sadelbockar, grimskaft, täcken på tork, krukor och
   lyktor. Saknas evidens: `[REFERENCE GAP]`, inte en påhittad detalj.
5. **Ingen skakning, ingen överdriven efterbehandling.** Glöd och färgton ska
   kännas som väder och tid på dagen, inte som ett filter.

### Ljus och stämning

Grundläget är **dag** som i dag. Varmt inomhus och kallare utomhus är
stilens signatur:

- **Inomhus i stallet (även sadelkammaren):** varmt ljus från de lampor som finns
  på riktigt, med mjuka skuggor. Väggarnas lyktor och taklampor syns som
  ljuskällor och lyser upp sin närmaste omgivning.
  **Tobias beslut 2026-12-26: varm stämning styr stallets ljus.** Lampornas färg
  och styrka får vara varmare än i verkligheten. Det är ett medvetet undantag
  från regeln att verkligheten är facit, och det går före anmärkningen om
  «starkt varmt takljus» i `docs/PLAN-STRIDEWAY-KLASS.md`. Undantaget gäller bara
  ljusets färg och styrka i stallet. Vilka lampor som finns, var de sitter och
  hur de ser ut följer fortfarande referenserna. Ytornas egna färger ändras inte,
  och hästar, skyltar och golv ska gå att urskilja tydligt.
- **Ridhuset** följer referenserna: diffust ljus från fönstren, utan stallets
  varma undantag.
- **Utomhus:** svalt, klart ljus med lätt dis på avstånd. Träd och berg bleknar
  mot horisonten. Solens skuggor är tydliga men inte svarta.
- **Kontrasten** mellan varmt inne och svalt ute ska synas i dörröppningar och
  genom fönster.

Startvärden i Roblox. De är `[antagande]` och trimmas i Studio mot referensfoton
från UBRF:

| Inställning | Startvärde | Varför |
|---|---|---|
| Ljusläge | `Future` eller Studios nuvarande motsvarighet | lampor kastar skuggor och lyser upp rummet |
| `Lighting.EnvironmentDiffuseScale` / `EnvironmentSpecularScale` | 1 / 1 | ytor tar färg och glans från himlen |
| `Lighting.ShadowSoftness` | 0,2 | tydliga men mjuka kanter |
| `Atmosphere.Density` / `Haze` | 0,30 / 1,0 | dis på avstånd, nära bild orörd |
| `Atmosphere.Color` / `Decay` | svalt blågrå / något mörkare blå | kall luft utomhus |
| `ColorCorrectionEffect.Saturation` / `Contrast` | −0,05 / 0,05 | något dämpat, lite djup |
| `BloomEffect.Intensity` / `Threshold` | 0,4 / 1,8 | lyktor glöder, himlen gör det inte |
| `SunRaysEffect.Intensity` | 0,03 | knappt synligt, bara i motljus |
| Lyktor (`PointLight`/`SpotLight`) | varmvit, `Shadows = true` på de som syns | varmt inomhusljus |

Ljusläget kan inte sättas från ett skript under körning. Det ställs in i Studio
och sparas i platsfilen. Vilken inställning som gäller i den Studio-version som
används bekräftas när ljuset byggs.

Webben har en egen WebGL-motor (`src/gl.js`) med sol, omgivningsljus, dimma och
plana skuggor, men inga skuggande punktljus. Samma avsikt nås där med:

- en ny förinställning i `src/ljus.js` med svalare dimfärg, kortare dimavstånd
  och något dämpad mättnad;
- lyktor som självlysande ytor med glöd, och ett varmare omgivningsljus inne;
- samma glödtröskel som idag (`bloomTroskel`) så att bara ljuskällor blommar.

**Godkänd plattformsskillnad (Tobias 2026-12-26):** lyktors skuggor finns bara i
Roblox. Spelarutfallet ska ändå vara detsamma: varmt, upplyst stall och svalt
dis ute.

Byggt i `src/ljus.js` (`realUte` i klart väder, `realMulet` i mulet och regn,
`realStall`, `realInne`) och i `roblox/src/server/Belysning.luau`. Stallampans
färg och disets färg är samma tal på båda, och `tools/linjartest.mjs` jämför dem.

### Material

Samma uppsättning ytor på båda plattformarna, med grundfärger från
byggnadskorten:

| Yta | Struktur som ska synas |
|---|---|
| Trä (panel, boxar, balkar) | ådring och plankskarvar |
| Tegel (sockel, väggar) | fogar och lätt färgvariation |
| Gatsten och betong | mönster, fogar, slitage |
| Ridsand och ridhusunderlag | korn och hovspår |
| Plåt (tak) | falsar |
| Gräs och mark | variation, inte en jämn färg |

- **Roblox:** egna `MaterialVariant` (PBR: färg, normal, grovhet) för varje yta i
  tabellen, satta på `MaterialService`. Texturerna görs själva eller licensieras
  med dokumenterad licens i `references/` eller `assets/`.
- **Webben:** canvastexturerna i `src/ytmaterial.js` byggs ut till samma ytor,
  med samma grundfärger.
- `SmoothPlastic` används bara där verkligheten är slät.

### Miljön

- **Vegetation:** gräs, buskar och träd med variation i färg och höjd. Årstiden
  följer spelets väder; frost och snö bara när vädret är vinter.
- **Rekvisita:** bara föremål som finns på UBRF enligt referenserna, placerade
  där de står.
- **Avstånd:** dis och förenklade former långt bort. Detaljer läggs där spelaren
  faktiskt är.

### Hästarna

- Proportioner och färger efter de verkliga hästarna i hästdatan. Ingen
  fantasipäls.
- Pälsen har mjukt ljus och lätt glans. Skäck, tigrering och tecken syns tydligt.
- Man och svans har volym. Hovar, ögon och mule har egen färg.
- Ändringar i modell eller rigg följer `roblox/docs/HORSE-MODEL-SPEC.md` och får
  inte ge hovglidning.

### Prestanda

Stilen måste fungera på iPad.

- Högst fyra skuggande punktljus synliga samtidigt i Roblox `[antagande]`.
  Övriga lampor lyser utan skugga.
- Texturer högst 1024 × 1024 per yta `[antagande]`.
- Mät bildfrekvensen på iPad i stallet och på gårdsplanen före och efter varje
  steg. En ändring som sänker bildfrekvensen märkbart backas eller förenklas.

### Ordning

1. Ljuset: Roblox-inställningarna och webbens förinställning.
2. Material: trä, tegel, gatsten och ridsand först.
3. Lyktorna, där de finns på riktigt.
4. Detaljer och vegetation enligt referenserna.
5. Hästarnas päls och ljus.
6. Gränssnittet enligt beslut B, med kitet först.

Varje steg levereras på båda plattformarna i samma leverans, med bilder från
samma vinkel före och efter och jämförelse mot referensfoton.

## Arbetsdelning — vad som ritas hur

**Ritas ALDRIG med kod** (hästar, karaktärer, byggnader, träd, buskar, rekvisita):
PNG-sprites i `assets/`, inlagda med `<img>` eller `drawImage`. Saknas en asset
används en tydligt markerad platshållare (emoji duger i demon) och den förs upp i
`ASSETS_NEEDED.md`.

**Ritas med kod:** himmel, sol, moln, kullar och mark, allt UI, HUD, knappar,
paneler, mätare, partiklar, övergångar och animationer.

## Arbetssätt

1. Läs `ui-kit-demo.html` och `references/` först.
2. Bygg med kitets variabler och klasser. Skriv inte nya varianter av en
   komponent som redan finns.
3. Efter varje visuell ändring: skärmdump med Playwright, jämför själv mot
   `references/` och mot kitet, justera avvikelserna innan något visas upp.
4. Kritik ska peka: inte "snyggare", utan *"himlen är för blek, gräset ska vara
   mer mättat grönt som i referensen"*.
