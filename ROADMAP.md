# Utvecklingsplan — Ridskolan

**Aktuell inriktning 2026-12-13.** [Planen för Strideway-klass](docs/PLAN-STRIDEWAY-KLASS.md) föreslår den första spelbara delen för webb och Roblox tillsammans. [Produktbesluten](docs/PRODUCT-CANON.md) gäller framför äldre steg, exempelvis om ”Rida nu” och borttagen ledning och manuell förberedelse. Byggstart inväntar Tobias ”kör”.

## Historisk färdplan

Spelets idé: du är ryttaren och gör **alla** momenten — sköter hästen,
städar, tränar, får instruktioner och lär dig. Du börjar längst ner i
kedjan och utvecklas. Anläggningen är UBRF på Husbyvägen 1A.

Varje steg är spelbart när det är klart. Vi bygger uppifrån och ner i
listan och håller `main` grön: ett steg mergas först när kedjan
meny → stall → lektion fungerar i test.

## Klart hittills

- ✅ **Grunden** — ridmodellen (utbildningsskalan, fyra hjälper,
  gångarter, hoppning med domarprotokoll), skötselns fyra handgrepp,
  hästtilldelningen.
- ✅ **Anläggningen** — gå-läge till fots, gården och stallet byggda
  efter 103 referensfoton, kedjan infart → ridlärare → box → skötsel →
  leda → lektion.
- ✅ **Träningsboken** — 16 övningar och 11 kunskapskapitel efter
  Markus Ridhandbok, viktade mot utbildningsskalan.
- ✅ **Grafikpasset** — anatomiska hästar, materialtexturer på
  byggnaderna, gyllene hösttema.

## Steg 1 · Anläggningen exakt (finslipning)

**Mål:** att den som rider på UBRF känner igen varje meter.

- ⏳ Flygbild/karta → korrekta mått och lägen för alla byggnader och
  banor. **Väntar på en flygbild i Drive-mappen** — måtten är tills
  vidare rekonstruerade ur referensfotona.
- ✅ Ridhuset invändigt i gå-läge: läktaren, sponsorväggarna, speglarna,
  domarbåset, trappan till Café Krubban.
- ✅ Stallets servicedel spelbar: spolspiltan med slangvinda (leriga ben
  efter hagen spolas av) och sadelkammaren där varje häst har sin egen
  sadelbygel och tränskrok med namnskylt.
- ✅ Fler foton ur Drive-mappen vävs in (interiörer, detaljer, hästarna).

**Klart när:** kartvyn kan läggas bredvid en flygbild utan att skämmas.

## Steg 2 · Stallmomenten på riktigt

**Mål:** hela dagsrutinen i stallet — inte bara före lektionen.

- Mocka boxen (eget minispel), halm/spån från spånförrådet.
- Fodra efter varje hästs foderschema (hö, kraftfoder, vatten) — fel
  foder märks på hästen.
- Leda till och från hagen; täcke på/av efter väder.
- Stallschemat på whiteboarden: dagens sysslor som uppgiftslista.
- Allt kopplas till dagsform och stallro — som skötseln redan gör.

**Klart när:** en hel stalldag kan spelas utan att sitta upp en enda gång.

## Steg 3 · Ryttarens utveckling

**Mål:** "du börjar längst ner och utvecklas" på riktigt.

- Framsteg sparas (localStorage): ryttare, nivå, hästrelationer.
- Gruppstegen: ledlektion → knatte → minior → grupp 1–5 → hoppgrupp
  (förväntansnivåerna finns redan i modellen).
- Ridlärarens omdömen ackumuleras till uppflyttning.
- Hästrotation och belöning: skickligare ryttare får känsligare hästar.
- Hästminne: rang och förtroende per häst består mellan pass.

**Klart när:** att flyttas upp en grupp känns förtjänat.

## Steg 4 · Lektioner ur träningsboken

**Mål:** varje lektion är unik och lärorik — som en riktig ridskola.

- Lektionsbyggare: ridläraren sätter ihop dagens lektion av övningar
  ur banken efter grupp och gångart.
- Banguider ritas för varje övning: volter, serpentiner, diagonaler,
  skänkelvikningens linje.
- Bedömning per övning med övningens egna skala-vikter.
- Teorilektioner i teorisalen: frågor ur kunskapskapitlen.

**Klart när:** två lektioner i rad aldrig är likadana.

## Steg 5 · Hästarna som individer

**Mål:** alla UBRF-hästar, med egenheter man lär sig.

- Hela hästlistan från ubrf.se med beskrivningar och flaggor
  (som Crokinos spörädsla — fler sådana).
- Dagsform påverkas av gårdagens skötsel och vila.
- Händelser: sten i hoven, skav, hovslagardag, veterinärbesök —
  och vägen tillbaka (efter ridhandbokens "Från hälta till hälsa").

**Klart när:** man väljer favorithäst av rätt skäl.

## Steg 6 · Utomhus

**Mål:** anläggningen runt omkring används.

- Lektioner på uteridbanan (utomhusfaktorn finns redan i modellen:
  skygghet väger tyngre ute).
- Framridning före lektion; skrittrunda som avslutning.
- Uteritt: skogsstigen runt anläggningen med moment ur banken
  ("lydighetsövningar behöver ingen bana — grusvägar duger").

**Klart när:** en hel lektion kan ridas utan tak över huvudet.

## Steg 7 · Tävling

**Mål:** klubbtävlingen som säsongsmål.

- Påskhoppet: klasser, startordning, publik på läktaren, sekretariat.
- Dressyr LC på uteridbanan med protokoll och domare i domarkuren.
- Rosetter och resultatlista som sparas i klubbrummet.

**Klart när:** första rosetten hänger på boxdörren.

## Steg 8 · Ljud och liv

**Mål:** anläggningen låter och lever.

- Ljud: hovslag per underlag, gnägg, stallljud, ridlärarens röst.
- Fler människor: elever som sköter sina hästar, föräldrar på läktaren.
- Dagstid och väder (regnet gör underlaget tyngre — modellen har
  redan en underlagsfaktor).

**Klart när:** man hör var man är med ögonen stängda.

## ✅ Riktig 3D

Ridscenen renderas i äkta 3D med en egen WebGL-motor (`src/gl.js`,
`src/scen3d.js`) — perspektiv med djupbuffert, sol och hemisfäriskt
omgivningsljus, dimma och projicerade skuggor. Hästen är riggad:
skuldror, höfter, knän och kotor animeras ur gångartens takt, och
ryttaren lättrider, sitter lätt och tar tygel med hjälperna.

Ingen three.js och inget CDN — motorn är skriven för spelet, så det
förblir en enda fil som fungerar utan nätverk. Saknas WebGL faller
alla vyer tillbaka på den handrullade målarrenderaren.

Gå-läget till fots renderas i samma motor: gården med byggnadernas
sadeltak, fasadöppningar, staket, träd och rekvisita byggda ur ANL:s
egna mått, stallgången med boxfronter, galler, namnskyltar och
hästhuvuden över dörrarna, och ridhuset invändigt med sarg, läktare,
sponsorvägg och cafeteria. Figuren går i tredjeperson.

Webb och Roblox är nu båda spelbara mål med gemensamma regler och geometri.

## ✅ Din egen ryttare

Första gången spelet öppnas frågar det vem du är innan menyn: namn, hy,
hårfärg, frisyr, kavaj, ridbyxor och hjälm — och tre egenskaper av åtta.
Allt bor i `src/jag.js` och sparas i ryttarprofilen, så det följer med
både till localStorage och till molnet.

Utseendet ändrar ingenting i ridningen. Det syns i sadeln, i stallet och
på gården, och de andra eleverna i ridhuset behåller sina egna färger —
det finns två uppsättningar ryttardelar, `S3.del` för dem och
`S3.del.jag` för dig.

Egenskaperna är en **lutning, inte en genväg**. Tre av åtta. Sju kommer
ur artikeln *7 egenskaper hos en skicklig ryttare* (Ophena) — utan dess
produktdelar; det här är ett spel, ingen annonsplats — och den åttonde,
Pondus, ur Ridhandbokens del om hästhantering. Varje kort skriver ut både
vad egenskapen gör och varför källan säger så.

Var och en är mätt mot en körning utan egenskaper:

| Egenskap | Källa | Uppmätt |
|---|---|---|
| Balans och kärnstyrka | artikeln · Ridhandboken del 6 | `halla` +0,10 och `mjukhetFart` +0,22 |
| Oberoende sits | artikeln · Ridhandboken del 6 | `lugn` +0,12 |
| Timing | artikeln · Ridhandboken del 10 | halvhaltens fönster 1,04 → 1,34, gesten 0,97 → 0,85 |
| Självförtroende | artikeln | spänningens fall 0,0221 → 0,0269 per steg (+22 %) |
| Känsla och lyhördhet | artikeln · Ridhandboken del 5 | HUD:en visar spänningen hela tiden — information, ingen kraft |
| Mjukhet | artikeln · Ridhandboken del 7 | tygelbandet +0,035 |
| Kontinuerligt lärande | artikeln | växttakten +15 %, vilket över ett pass ger 7–12 % mer |
| Pondus | Ridhandboken del 2 | spänning 0,186 → 0,143 på den skyggaste hästen |

Ingen av dem gör något moment onödigt. En egenskap som lät dig hoppa
över att lära dig något vore ett designfel, inte en belöning. Två av dem
ger ingen kraft alls: Känsla ger information, Lärande ger bara snabbare
växt av det du redan gör bra.

Kontorutan är samtidigt omgjord: `Skapa konto` och `Logga in` är två
lägen med validering och besked som säger vad som är fel, i stället för
tre fält som misslyckades tyst. Panelens knappar var aldrig kopplade —
`scenes.js` anropade `kopplaSynkPanel`, `synk.js` definierade
`kopplaMolnPanel`. Kvarleva från namnbytet `moln` → `synk`.
