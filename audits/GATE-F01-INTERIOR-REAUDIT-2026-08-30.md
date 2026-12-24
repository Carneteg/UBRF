# Om-audit av interiörerna mot rätt klassade bilder — issue #23

Datum: 2026-08-30
Status: **AKTUELL SANNING per 2026-08-30.**

> Den här filen skrevs i lager: först om-auditen, sedan rättningarna, sedan
> stallets genomgång. Punkt A, B och C stod därför två gånger med
> MOTSATT status — först som `KNOWN MISMATCH`, längre ner som åtgärdade.
> Review 06 blocker 4 underkände det, och med rätta: en auditfil som säger
> emot sig själv är värdelös som facit.
>
> Filen är omskriven till EN status per fynd. Historiken ligger i
> git-loggen, inte här.

## Det viktigaste först

Gatens största dokumenterade lucka är stängd. `IMG_0179`, `IMG_0183` och
`IMG_0198` låg bara i Drive, och hela ridhusinteriören byggdes ur ChatGPTs
textbeskrivning av dem. Jag har nu hämtat dem ur Drive-mappen **Ridhuset**,
sett dem, och migrerat dem till repot:

| I repot | Ur Drive | Fil-ID |
|---|---|---|
| `references/buildings/ridhus/ridhus-inne-01-glasrummen.jpg` | `IMG_0179.HEIC` | `1dJratW5hQ2g128lypzhPFbxeSxbLUbhu` |
| `references/buildings/ridhus/ridhus-inne-02-langsidan.jpg` | `IMG_0183.HEIC` | `1Anp0_PYPWZr9RAeHZ0rZQVLGpDSCOKHI` |
| `references/buildings/ridhus/ridhus-inne-03-baset-vid-E.jpg` | `IMG_0198.HEIC` | `1gq6KdDtYxod3C9EIJ4J2NW3JNQ77ermp` |

Auditens § 10 och § 14 kan därmed skrivas om: de raderna är inte längre
*"implementation jämförd med ett verifierat textderivat"*. De är riktiga
bildjämförelser nu.

## Klassificeringen — kontrollerad, inte antagen

Issue #23 säger att stallbilder har behandlats som ridhusmaterial. Jag
kontrollerade båda uppsättningarna visuellt:

| Bilder | Vad de faktiskt visar | Stämmer med #23 |
|---|---|---|
| `IMG_0145`, `0149`, `0161`, `0162` | Stallgång: boxar på båda sidor, grå metallfronter och galler, träbalkar i taket, marksten i mitten | Ja — **stall** |
| `IMG_0179`, `0183`, `0198` | Ridbana, vit sarg med svart sockel, läktare, glasade rum, takinstallationer, båset vid E | Ja — **ridhus** |

Klassificeringen i #23 är alltså riktig. Jag hittar inget spår av att
stallbilder har använts som ridhusunderlag i `src/`, men det kan jag inte
utesluta för arbete som gjordes innan bilderna fanns tillgängliga för mig.

## De fem motsägelserna — nu mot riktiga bilder

| # | Byggt efter textderivatet | Vad fotot visar | Utfall |
|---|---|---|---|
| 1 | Mörkröd övre långvägg med vita läkt | **Delvis rätt.** `-02` visar rostbrun/vinröd liggande panel med **tre vita vågräta band** — men bara på en del av långsidan. Längre bort övergår väggen i **ljus/vit** panel | **DELVIS** |
| 2 | Stålprofiler, kabelstegar, ventilationskanaler | **Ventilationen är klart bekräftad** — `-01` visar stora runda spiralkanaler i taket. Balkar i limträ och stålstag syns också. **Kabelstegar syns inte tydligt** i någon av bilderna | **DELVIS** |
| 3 | Klocka vid centrala trappan | **Bekräftad.** `-01` visar en rund vit klocka på den vita väggen, mellan **två** trappor upp till övre planet | **JA** |
| 4 | Mörkt träbås vid E med trappa, räcken och exit-skylt | **Bekräftad i detalj.** `-03` visar båset i mörkt trä, trappan med räcken, och den **gröna exit-skylten** på båsets framsida | **JA** |
| 5 | Glasade rum bakom sargen | **Bekräftad.** `-01` visar en rad fönsterpartier med bruna karmar på **övre planet**, ovanför läktaren | **JA** |

**Arbetet som gjordes i blindo var alltså i huvudsak rätt.** Tre av fem
bekräftas rakt av, två delvis. Det är värt att säga rakt ut, eftersom
motsatsen — att det skulle ha varit fel — var en rimlig farhåga.

## Fynden och deras status

En rad per fynd. Ingen historik, bara vad som gäller nu.

| # | Fynd | Status |
|---|---|---|
| A | Läktarens FRONT mot banan är en hög, solid, mörkbetsad brädvägg med plankdäck ovanpå — inte öppna ljusa trappsteg | **RESOLVED** — `IDENTITET.ridhus.laktarfront`, byggd |
| A2 | Läktarens topologi: ett trappstegsblock med TVÅ trappor och glasband ovanför ligger vid **kortändan där C sitter**, inte längs långsidan | **RESOLVED** — `RIDHUSINNE.kortanda`, byggd i webb och Roblox |
| A3 | Långsideläktarens exakta utbredning i meter | `REFERENCE GAP` |
| B | Den mörkröda panelen täcker en DEL av EN långsida, inte båda i full längd | **RESOLVED** — `IDENTITET.ridhus.ovreVagg.sida/y0/y1` |
| B2 | Var panelens stycke börjar och slutar i meter | `REFERENCE GAP` |
| C | Sponsorskyltarna hänger på den rostbruna panelen ovanför sargen | **RESOLVED** — skyltarna samlade innanför panelens stycke |
| D | E har en elefant som bild (`-03`) | **RESOLVED** — uppgraderad från antagande till verifierad |
| E | C har en cykel (`-01`) | **RESOLVED** — bekräftad igen |
| F | Sargen är vit/gräddvit med svart sockelband | **RESOLVED** — verifierad i alla tre bilderna |
| G | Kabelstegar i taket syns inte tydligt i någon bild | `REFERENCE GAP` — byggda, men underlaget bekräftar dem inte |

## Stallinteriören mot `IMG_0159–0162`

Issue #23 punkt 2. Alla fyra öppnade en och en, med `IMG_0145–0149` och
`0152` ur samma serie.

**De motsäger ingenting i den byggda stallgången.** Gallerfronter över mörka
heldelar, genomgående topplist, orangebruna limträåsar, korrugerad plåt som
undertak, markstensgången i mitten och boxar på båda sidor stämmer allihop.
Om-auditens syfte var att pröva, och prövningen föll ut till byggets fördel.

| Fynd | Status |
|---|---|
| Limträets och plåtens färg, mätta ur fotot till `#C39575` och `#878783` | **RESOLVED** — `IDENTITET.stall.stallgang` |
| Klockan i gångens bortre ände, i två oberoende bildrutor | **RESOLVED** — `STALLINNE.klocka`, byggd |
| Gångens bredd i meter | `REFERENCE GAP` — ärver den återtagna husbredden |
| Antalet boxar | `REFERENCE GAP` — bilderna visar aldrig hela längden i en ruta |
| Balkarnas täthet och dimension (var fjärde meter, snedstag) | `REFERENCE GAP` — avläst ur `IMG_0249`/`0250`, som varken finns i repot eller är granskade av mig |

## Kvar för att stänga issue #23

Inget av det nedan går att lösa från befintligt material:

- **Roblox Studio.** Utseende, material, ljus och prestanda är oprövade där.
  Stub- och byggbänksbevis är inte visuellt Studio-bevis.
- `IMG_0249` och `IMG_0250` in i repot, så att takstommen vilar på granskade
  bilder i stället för på en beskrivning.
- Nyckelbildrutor ur ridhusfilmerna (`IMG_0191.MOV` m.fl.), som fortfarande
  är `[DRIVE-ONLY]`.

---

# Interiör-P0, steg 1–2: stallet

Nuläge efter passet. Inte historik — den står ovanför.

## Vad som faktiskt var fel

**1. Roblox hade en egen sanning om boxfronterna.** `INRE.box` byggde
fronter och mellanväggar i brunt trä (`rgb(126,96,66)`, `WoodPlanks`) medan
fotona visar mörk antracitpanel i galvad stålram och webben redan ritade dem
grå. Färgen fanns bara i `Anlaggningen.luau`.

**2. Exporten kunde inte bära färger den inte kände igen vid namn.**
`ARFARG` var en handskriven lista över NYCKELNAMN. Varje ny färgnyckel i
`site.js` exporterades tyst som en sträng, och Roblox fick ingen färg. Det är
mekanismen som gör att en separat Roblox-sanning uppstår, inte ett symptom.
Nu känns färger igen på VÄRDET: `^#RRGGBB$`. Exportdiffen visade fem nycklar
som tyst varit strängar (`takfot`, `limtra`, `takplat`, `heldel`, `ram`,
`fogFarg`) och ingenting annat.

**3. Gallret var en tät skiva.** Roblox byggde `DiamondPlate` som en solid
platta. Fotona visar vågräta runda reglar med luft emellan — man ser in i
boxen. Webben hade i sin tur sju LODRÄTA spjälor och inga vågräta alls. Båda
var felläsningar av samma bild.

**4. Taket över boxhallen fanns inte i Roblox.** `gableRoof` lägger ett
yttertak i fasadkortets kulör, och undersidan blev den kulören. Limträstommen
och den galvade plåten — stallgångens tydligaste inre drag — saknades helt.
Armaturerna och klockan likaså.

**5. Byggnadsfakta låg i renderaren.** Takresningen var `RESN=2.1` inne i
`varld3d.js`; gångens golvfärger var lokala tal där. Roblox kunde inte läsa
något av det.

**6. `kor.sh` byggde inte specarna.** Den körde `.build/` och rapporterade om
den, inte om koden på disk. Under ett falsifieringspass gav det både falskt
rött och falskt grönt beroende på vilken mutation som råkade ligga kvar.
Bygget görs nu i körningen.

## Mätmetod, och varför den ändrades

Färgerna är mätta genom att ytan **lokaliseras, beskärs, tittas på, och mäts
först därefter**. Rena tröskelvärden gav `#48`…`#41` för samma panel beroende
på var tröskeln sattes — de mätte tröskeln. Beskärningarna är visuellt
kontrollerade mot rätt yta innan medianen togs; två prov som såg ut att sitta
på en stolpe men mest fångade bakgrund förkastades.

Varje färg är mätt i **två oberoende bildrutor** (i05 och i06, olika ljus,
olika riktning). Spridningen redovisas i `site.js` där den är stor.

| yta | i05 | i06 | satt värde |
|---|---|---|---|
| panel | `#43474A` | `#454B53` | `#454A4F` |
| galvad ram | `#999C97` | `#9A998F` | `#9A9B93` |
| limträ | `#987B65` | `#C2987B` | `#AD8A70` |
| takplåt | `#6B6C68` | `#767574` | `#70716E` |
| marksten | `#867D6C` | — | `#867D6C` |
| spånremsa | `#A79679` | — | `#A79679` |

## Korrektionspassen mot webben

Mätta värden räcker inte: renderaren ändrar dem. Två pass, mätta på
skärmdump, inte bedömda.

| yta | före | efter | mål |
|---|---|---|---|
| panel | `#303130` | `#4B4D4B` | `#44494E` |
| limträ | `#C6926E` | `#AF876B` | `#AD8A70` |
| takplåt | `#868682` | `#6F706D` | `#70716E` |
| marksten | `#A79E89` | `#877E6C` | `#867D6C` |
| spånremsa | `#CBA962` | `#A7977F` | `#A79679` |

**Första försöket förkastades.** Att invertera dämpningen per kanal, på både
panel och ram, konvergerade enligt medianen — men skärmdumpen visade att
reglarna sköt i vitt och panelen drog i blått. Runda reglar fångar mycket mer
ljus än en plan panel, och en kanalvis invertering förstärker ljusets
färgstick i stället för att ta bort det. Kvar blev ett skalärt ljushetslyft,
bara på panelen. Medianen sa grönt; ögat sa nej, och ögat hade rätt.

De mätta värdena står i `site.js`. Kompensationen står i `varld3d.js`, som
LYFT redan gjorde — den är en egenskap hos renderarens ljus, inte hos
byggnaden. **Ändras `src/ljus.js` eller texturerna måste de mätas om.**

## Bevis

- `roblox/tests/kor.sh` — sex specar gröna, byggda från disk i samma körning.
- Åtta nya tester i `bygge.spec.luau`, **alla falsifierade**: varje test
  körts röd genom att mutera byggaren (brunt trä tillbaka, reglarna till en
  tät skiva, fel antal reglar, taket borta, limträ i egen kulör, armaturerna
  borta, gången i egen färg, klockan borta) och sedan grön igen.
- `node tools/exportera-geometri.js --kontrollera` — i synk.
- Webben utan konsolfel, skärmdumpar av gången mätta mot i05.

## Vad som INTE är verifierat

- **Roblox Studio är inte körd.** Utseende, material, ljus och prestanda i
  Roblox är overifierade. Testbänken mäter vad byggaren producerar, inte hur
  det ser ut.
- Limträets delning var 4:e meter är `ASSUMPTION` och tar för mycket av
  taket i webben.
- Reglarnas grovlek är stiliserad, inte mätt.
- Ridhusets interiör är inte påbörjad — det är nästa steg i ordern.

---

# P0 VISUAL REJECTION — spelarvyn från servicedelen

Underkännandet reproducerades först, från exakt samma dörr spelaren kommer
in genom (`ut_s`, lokalt läge 5,6 / 1,6). Bilden stämde med beskrivningen.

## Vad som faktiskt orsakade den underkända vyn

**1. Väggen mot servicedelen fick sina hål ur GÅNGARNA, inte ur planen.**
`tvarvaggBitar` öppnade väggen bara där gångarna gick. Står spelaren mitt
för en boxrad — och det gör man när man kommer in genom södra gaveln — möts
man av en tät vägg rakt fram. Det var den blanka återvändsgränden.
Brandplanen ritar utrymningsvägen rakt igenom väggen och i09 visar ett
sammanhängande rum. Väggen har nu egna öppningar ur planen, på båda ytorna.

**2. Servicerummen var aldrig visuellt verifierade.** De byggdes som 2,6 m
höga täta lådor på tre sidor. i07 och i09 visar öppna bukter: fristående
spolbommar, spånsäckar på pall, mörk antracitpanel mot ytterväggen, rörstråk
längs den vita väggen. Rektanglarna passade planen och navigeringen, och det
räckte för att ingen skulle titta efter. `oppen:true` bygger nu innehållet i
bukten i stället för dess väggar. Id, rekt och etikett är orörda, så
navigering och interaktioner är oförändrade.

**3. Stallscenen byggde varken ytterväggar eller golv.** Ingenting utanför
boxraderna fanns; utomhusmarken lyste igenom. Nu finns golvplatta och fyra
ytterväggar, med gaveldörrens öppning utsparad.

## Två felspår, redovisade

**Jag hävdade först att ytterväggarna saknades även i vyer där de finns.**
Ett magentatest visade att de renderas korrekt när de är i bild; att de inte
syntes i entrévyn var vanligt perspektiv. Diagnosen var fel och rättas här.

**Jag upprepade överkorrigeringen jag redan förkastat.** Väggen
kompenserades kanalvis (0,826/0,775/0,660) för renderarens dämpning.
Mätning av resultatet: `#EAEFDC`, nästan vit, mot fotots `#C1C0C3`. Exakt
samma sprängning som reglarna på boxfronten tidigare i samma pass.
Kompensationen är borttagen; väggen ligger på sitt mätta värde och avviker
hellre nedåt. En kanalvis invertering hör inte hemma på en belyst yta.

## Bevis

- Underkänd vy reproducerad, och samma kamera används för jämförelsen.
- Efter: den centrala öppningen visar boxhallen bakom väggen — den blanka
  återvändsgränden är borta.
- Sex specar gröna, export i synk, webben utan konsolfel.

## Vad som INTE är klart

Vyn är **förbättrad men inte färdig**, och rapporteras inte som godkänd:

- servicedelens väggar och golv läser ljusare än i09,
- en sandfärgad yta med liggande linjer i entrévyn är **inte identifierad**;
  den står som öppen fråga och inte som en gissning,
- buktinnehållet syns dåligt från entrén eftersom panelen löper LÄNGS väggen
  och därför ses på kant — det är geometriskt riktigt men ger vyn lite,
- Roblox bygger ännu inte buktinnehållet, gaveldörren eller rörstråken; bara
  väggöppningarna är portade,
- Roblox Studio är inte körd,
- ridhusets interiör är **inte påbörjad**, enligt stoppregeln.

---

# Underkännandets punkter, en och en

Reviewen bad om varje synlig avvikelse klassad som `RESOLVED`,
`[REFERENCE GAP]` eller kvarstående `KNOWN MISMATCH`. Här är listan, mot
Product Owners egen beskrivning av den underkända bilden.

Bevis: `audits/bilder/stall-entre-fore-efter.png` och
`stall-service-fore-efter.png` — samma kamera i före och efter (spelarens
ingång genom södra gaveln, lokalt 5,6 / 1,6, och mitt i servicedelen).
`stall-service-mot-kalla.png` (i det privata repot `Carneteg/ubrf-referenser`)
ställer efterbilden mot `stall-inne-09`.

| Underkännandets punkt | Utfall | Vad som gjordes |
|---|---|---|
| Stora täta kritvita `SPÅNFÖRRÅD`/`SPOLSPILTA`-väggar i full höjd | `RESOLVED` | Byggs som öppna bukter ur i07/i09. Väggarna finns inte kvar på någon yta. |
| Visuellt blank återvändsgränd rakt fram | `RESOLVED` | Tvärväggen får sina öppningar ur brandplanen i stället för ur gångarnas lägen. Efterbilden visar boxhallen genom öppningen. |
| Nästan inget av boxfronternas gråa formspråk syns | `RESOLVED` | Fronterna läser mörk antracit i galvad ram med vågräta reglar, delad data. |
| Lite eller ingen övertygande metallreglar/galler | `RESOLVED` | Fem vågräta reglar per box, mätta ur i05. |
| Överdimensionerade mörkbruna/röda tvärbalkar | `RESOLVED` | Limträet ommätt i två bildrutor: `#C39575` → `#AD8A70`. Balkarnas DELNING är fortfarande `ASSUMPTION`. |
| Mestadels vit takvolym | `RESOLVED` | Undertaket är mätt galvplåt `#70716E` (var `#878783`). |
| Blek randig/ljus golvyta | **delvis `KNOWN MISMATCH`** | Marksten och spån är mätta och rättade. Servicedelens betongplatta ritades först över hela bukten och var den stora ljusa ytan; den är nu en remsa längs väggen. Vänstra bildhalvan läser ändå ljusare än i09. |
| Saknad överliggande stallinstallation | `RESOLVED` | Rörstråk längs serviceväggen och pendelarmaturer, båda ytorna. |
| Ytterväggar och golv i stallscenen | `RESOLVED` | Fanns inte alls; byggs nu. |
| Buktens panel syns dåligt från entrén | `[REFERENCE GAP]` som byggfråga | Panelen löper LÄNGS väggen och ses därför på kant. Det är geometriskt riktigt enligt i09; att den ger entrévyn lite är en följd av var dörren sitter, och byggnaden flyttas inte för en kameravinkel. |
| Servicedelens ljushet totalt | `KNOWN MISMATCH` | Kvarstår. Väggen ligger på sitt mätta `#C1C0C3` utan kompensation efter att en kompensation sprängde den till `#EAEFDC`. |

## Den oidentifierade ytan är identifierad

Förra passet lämnade en "sandfärgad yta med liggande linjer" som öppen fråga.
Två hypoteser prövades och FÖLL: att ytterväggarna saknades (magentatest
visade att de renderas), och att golvet z-stred med utomhusmarken (lyftet
ändrade ingenting).

Ett tredje magentatest avgjorde det: **138 535 pixlar, hela vänstra
bildhalvan — ytan var servicedelens egen betongplatta**, som jag själv lagt in
i samma pass och ritat över hela buktens rektangel. `stall-inne-09` visar en
smal remsa längs väggen med marksten i stråket bredvid. Plattan är nu
`serviceGolvBredd` 2,2 m, `DERIVED`.

Tre hypoteser, två falsifierade, en bekräftad med mätning. Det är metoden;
gissningen hade varit att måla om väggen.

---

# Kalibreringspasset på servicezonen

Reviewens sista blockerare: zonen läste ljusare än `stall-inne-09`. Regeln var
att identifiera VILKA ytor som orsakade det, inte att mörka ner scenen.

## Metod: ID-rendering

Jag slutade gissa på provrutor och renderade en **ID-bild** där varje
kandidatyta fick en unik platt färg. Masken ur den bilden lades sedan på den
riktiga renderingen, så varje yta mättes exakt där den faktiskt syns.

Det avgjorde på en gång vad tre tidigare hypoteser missat.

## Vad som faktiskt orsakade ljusheten

**1. Ytterväggarna låg på ren vit botten.** `v3dStall` byggde
`vagg.lada(..., "#FFFFFF", ...)` under pärlspontstexturen. Vit är inte ett
mätt värde, och en vit botten under en ljus textur ÄR den krämfärgade
korridoren. Väggen läser nu det mätta `#C1C0C3`.

**2. Golvplattan låg också på vit botten**, under betongtexturen. Läser nu
`STALLINNE.golv`.

**3. Väggen hade fel MATERIAL, inte fel ljus.** Renderad `#B9AE93` mot fotots
kalla `#C1C0C3` — skillnaden satt nästan helt i blått. Orsaken var
`T.parlspont`, en varm träpaneltextur, på en vägg som i i09 och i07 är slät
och målad. Att kompensera färgen hade varit att laga ett materialfel med en
färgjustering. Texturen är borttagen i stället.

**4. Betongremsan var 1,11 gånger för ljus** — den vetter uppåt och fångar mer
ljus än väggarna. Ett skalärt avdrag i renderaren räcker och klipper
ingenting.

## RÄTTELSE: jag byggde en dubblett

I föregående pass skrev jag att stallscenen "byggde varken ytterväggar eller
golv". **Det var fel.** Båda fanns sedan tidigare, på rad 81–90 i `v3dStall`.
Jag byggde en andra uppsättning ovanpå dem. Dubbletten är borttagen, och
felet står här därför att det förklarar varför min första färgändring inte
gav något utslag: jag ändrade väggar som låg bakom de riktiga.

Det är tredje gången i det här arbetet som en gissad diagnos kostat ett varv,
och andra gången ID-/magentatestet var det som avgjorde. Mät ytan först.

## RENDERING LIMITATION — väggen

Mätt genom ID-masken efter rättningarna:

| yta | render | foto | utfall |
|---|---|---|---|
| yttervägg | `#8E887E` | `#C1C0C3` | **RENDERING LIMITATION** |
| betongremsa | `#AFA189` | `#AEA28C` | `RESOLVED` |
| golvplatta | `#655B48` | ingen direkt motsvarighet | — |

Väggen renderas nu **mörkare** än fotot, inte ljusare. Den vetter inåt, bort
från armaturerna, och får nästan bara ambient: renderat/råvara är
0,74 / 0,71 / 0,65. För att nå fotots `#C1C0C3` skulle råvaran behöva ligga
kring rgb(262, 271, 302) — **utanför 8 bitar**. Det går inte att korrigera
utan att förfalska det mätta värdet, och en kanalvis invertering har redan
sprängt två ytor i det här arbetet.

Väggen ligger därför kvar på sitt mätta `#C1C0C3` och avvikelsen redovisas
som `RENDERING LIMITATION` enligt reviewens punkt 7. Den hör till
webbrenderarens inomhusljus, inte till byggnaden, och ska inte lösas med
geometri.

## Bevis

`audits/bilder/stall-entre-fore-efter.png`, `stall-service-fore-efter.png`
och `stall-service-mot-kalla.png`. Samma kamera i före och efter. Sex specar
gröna, export i synk, inga konsolfel.
