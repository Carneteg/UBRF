# Blackrock Jack och egen ridväg · 2026-12-13

Tobias har valt Star Stable som kvalitetsreferens. Originalarbete för UBRF. Arbetsavtalet innehåller svaren och klartecknet. Den här delen ingår i M1. Helheten är fortfarande öppen.

## Före kod

- JEV_DECISION: JEV_NOT_NEEDED — skyltarnas läge, ordningsföljden, höjder och stegfaser har entydiga källor.
- Spelaren kan i ridhuset lägga ut en egen bana och välja skyltar i önskad ordning, även utan hinder. Exempel A → K → M → C → A. Förhandsvisa vägen. Följ den på egen häst. Visa nästa mål och hur långt man kommit. Ett passerat mål i fel ordning ska inte förbruka nästa steg. Efter sista målet kan man börja om eller lämna. Ingen ny bedömning, kursförmån eller lagring på servern.
- Följ faktiska skyltar. C sitter på norrsargen, utanför dressyrlayoutens 60-meterslinje. Lektionsmål och prov får inte flyttas. Bokstäver och geometrin kommer från data.js och site.js genom geometri-exporten. Spelradie och antal val är [ASSUMPTION] för användbarhet, inga UBRF-mått. Begränsa giltiga val till skyltar och tillåt återbesök via annan bokstav. Ogiltig följd får inte bli en annan giltig följd vid inläsning.
- Egen väg är en frivillig hjälp i fri ridning. Behåll lektionsmeny, välfärdsstopp, avsittning och tävling intakta. Redigera uppsuttet i halt. Spara med webbens befintliga lokala bana. På Roblox tillhör vy och markeringar den egna ritten. Inga nya nätverksanrop eller serverresultat. Avbrott, avslut och ny ritt river den aktiva ledningen. Inget bokstavsläge utomhus.
- Jack är D-ponny enligt hästregistret. Färg, man, mule och frånvaro av bläs har källa. Strumpor och individuell höjd är [REFERENCE GAP]. Kroppens modellproportioner är [ASSUMPTION]. Granska silhuett, ledböjning, markkontakt, huvudlag, sadel och ryttare innan modellen kan ersätta tidigare standard. Ingen import till Roblox-tjänsten. Snabb fyrtakt spärrad tills riktig väg, fotföljd och referens finns.
- Byggnader följer F02 per zon. Ingen ny rumsgeometri före visuell granskning. Uppgifter som saknar belägg får vänta.

## Provfall

Dokumentera exakt version och miljö. Prova gammal sparning, tom följd, för lång följd, okänd bokstav, upprepad bokstav, byt plats, avbryt i halt, byt häst, avsittning under färd och ny ritt. Kontrollera A → K → M → C → A med C vid rätt sarg, först förbi fel mål. Kontrollera svenska, engelska, tangentbord och pekskärm. Kontrollera spegling i Roblox på plats mot E och B. Ingen annan spelare ska se eller kunna ändra den egna ridordningen. Kontrollera hinder utan att påverka lektionshinder. Motprov i isolerad kopia vid tillåten verifiering ska upptäcka flyttat C, omkastade skyltar och kvarhängande ritt. För Jack ska omkastat benpar ge fel. Full spelresa sist. Utan motorbevis gäller NOT_TESTED.

## Delbygge på codex/jack-ridvag-20261213

**BUILT_NOT_VERIFIED / TESTS_DEFERRED** · 2026-12-13 · utgår från `667b32e`. Tobias godkände avgränsade lokala prov. Inga riktiga spelardata. Ingen uppladdning av tillgångar. Inga inköp.

### Spelarens väg

I fri ridning i ridhuset, gör halt och välj **Min bana**. Välj skyltar i den ordning du vill rida. Du kan välja samma skylt igen efter en annan. Välj högst 24 mål. Se linjen på kartan. Lägg till hinder, bommar eller koner om du vill. Välj **Rid banan**. Nästa bokstav och nummer visas medan du rider. Du kan starta om en avklarad väg. Avsluta eller byt till lektion för att återställa ridhuset. Ridordningen styr bokstäverna. Hindren numreras separat i utläggningsordning.

- Webben sparar lokalt som tidigare och bedömer hinder med befintliga regler. Roblox har en privat bana under ritten. Egna hinder där är visuella träningsmarkeringar som aktiverar befintlig hoppkontroll. De saknar bedömning, rivning och sparning mellan ritter. Kontrollera detta i Studio före paritetsbeslut.
- Gemensamma värden finns i `src/data.js` och `src/site.js`. Använd `node tools/exportera-geometri.js` för Roblox. Bokstävernas sidordning läses mot byggda skyltar. Spelreglernas gränser och banbyggarens delar är spelvärden [ASSUMPTION]. C följer sargen. Lektionslayouten är oförändrad.
- Jacks första egna form finns i `tools/gor-jack.py` och `assets/modeller/jack.glb`. Källan är redigerbar i Blender via skriptet. 8 938 hörn, 17 656 trianglar och 24 leder. Kända drag kommer från hästregistret. Färger sitter i modellen. Rörelsen använder spelets gångartsfaser. Benens räckvidd anpassas i modellens egen skala [ASSUMPTION]. Hud, man, hovrullning, tyglarnas och sadelns läge kräver ytterligare visuell granskning. Webbens ridhusfönster har fått glaset framför den mörka baksidan. Ingen ändring av rummets mått.

### Lokala kontroller

Linux, Node 24.22.3, Chromium 156.0.8078.79 med Playwright och SwiftShader, Luau CLI med isolerade ersättningar för Roblox-motorns objekt. Ingen provning av driftsatt kod. Reproducera i en separat kopia med `python3 tools/build.py --ut <lokal-html>`. Kör `CHROMIUM=<sökväg> BILDER=<privat-katalog> node tools/egen-ridvag-test.mjs <lokal-html>`. Skriptet omdirigerar nätverket till den lokala filen och startar vid första ritten. Skärmbilder hålls utanför Git.

- `node tools/hastmodelltest.mjs --jack` mäter två cykler, 128 lägen per cykel. Största avstånd från golvet för beräknad sula inne i stödperioden blev 2,1 cm i skritt, avrundat 0,0 cm i trav och 1,2 cm i vardera galoppen. Gräns 3 cm. Största glidning 1,6 cm. Detta mäter en punkt under kotan, inte varje hörn i hovens yta. Första provet vid lägre upplösning gav 6,5 cm i skritt och 4,4 cm i trav. Efter korrigering klarades samma gränser vid tätare mätning. Motprov `--jack --muter-jack` bytte frambenen och gav väntat fel. `node tools/gangposetest.mjs` klarade 51 kontroller av rörelselogiken.
- `tools/banbyggetest.mjs` kördes mot samma HTML i en separat lokal kopia. Äldre sparning, hinderföljd, bedömning, omstart, fasta hinder och utebanans befintliga byggyta kontrollerades utan fel.
- Luau-bänken kördes via `python3 roblox/tests/build.py tests/<namn>.spec.luau` och `luau roblox/tests/.build/<namn>.spec.luau`. Sex prov avslutades utan fel. `klient-egen-bana` täcker knappval, kryss, hoppkontroll, fel mål, sarg-C, omstart, speglad långsida och rensning. Även `klient-naromrade`, `klient-lektionspaus`, `gangfas`, `rider` och `bygge-dressyrbokstaver` kördes. Ändrade Luau-filer kompilerade. Geometri, speldata och byggidentitet kontrollerade med `--kontrollera`. Roblox källhash `7aef66cd167f77fa236a8d4bfd56708a061ce64b1176afcb70ba374f1693dd89`.
- Playwright på webbfil med SHA-256 `3d63303e9018ce32cbb48469c4f464069b3b07eeb1dae16b01032fa0b310efe3` gav inga sidfel. Valde kon och kryss, A → K → M → C → A, nedsittning och vänster galopp. Provade ångra, spara, felaktiga listor, ny start, stängning, språkbyte och lektionsbyte. Skyltpassager provades genom att mata in utvalda koordinater i spelets funktion. Red separat med W genom skritt, trav och galopp och tog sidobilder inklusive halt. Rubriken visade först lättridning vid nedsittning. Omprovet visade korrekt sits och registrerade vänster fattning. Ugnetas starttips kunde ännu ligga kvar i bild under trav i detta korta prov.

### Öppet inför granskning

- **NOT_TESTED** i Roblox Studio, inklusive faktisk rigg, knappytor, kameravinklar, sarg, rörelser, språng och isolering mellan spelare. Roblox använder tidigare hästmodell. Överföring av Jack och anpassning av skelett och sadelfästen återstår. Ingen tillgång har laddats upp.
- **NOT_TESTED** för hela vägen med faktisk styrning, fullständig spelresa, byte av häst, avsittning mitt i banan, verklig pekskärm, ljud, jämförelse med Star Stable, visuell bedömning av hela hoppet och oberoende granskning mot rörelsefilm. Nätversionen är oförändrad. Fortsätt med motprov av flyttad skylt och kvarhängande ritt.
- Fyrsprång är spärrat tills Tobias pekat ut sträckan och referenser granskats. Stallgång och färdigt ridhus kräver F02, belagda mått och granskning zon för zon enligt [planen](PLAN-STRIDEWAY-KLASS.md). Inga nya rum i den här ändringen. Claude granskar oberoende. Tobias bedömer känsla, likhet och produkt.
