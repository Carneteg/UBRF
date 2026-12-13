# Ridskolan · Star Stable som kvalitetsreferens

**Beslut och plan · 13 december 2026** · [Första delbygget och provläget](JACK-RIDVAG-KONTRAKT.md)

Tobias har valt Star Stable som jämförelse och skrivit ”kör”. UBRF får egen utformning. Filnamnet är kvar för befintliga länkar. Nulägesbilder, brister och grenkontroll nedan avser planeringstillfället. Första milstolpen är fortfarande öppen.

Blackrock Jack blir första hästen. Vi skapar modellen, skelettet och rörelserna själva. Budgeten för externa tillgångar är högst 3 000 kr totalt för M1. Varje köp kräver Tobias godkännande. Hittills 0 kr i inköp. Dressyr och hoppning kommer först, terräng senare. Vi visar belagda delar av anläggningen och håller okända utrymmen stängda.

Utgångspunkt [Carneteg/UBRF vid 3b72e5d](https://github.com/Carneteg/UBRF/tree/3b72e5d54f231ff1902b5764dbfcd9e7af62a9ad). [Arbetsavtal](WORKING-AGREEMENT.md) · [Produktbeslut](PRODUCT-CANON.md) · [Leveransregler](DELIVERY-PROTOCOL.md) · [Aktuellt arbete](ACTIVE-GATE.md).

**Första milstolpen är en spelbar ritt på båda plattformarna.** En häst, en ryttare, en igenkännbar stallgång och ett färdigt ridhus. När man ser ekipaget från sidan ska man kunna säga vilken gångart det är, vilken galopp hästen går i och hur ryttaren sitter, även med all text avstängd. I sadeln ska man kunna hålla vägen och njuta av takten utan att passa en knapp för varje steg.

Rörelserna ska vara verklighetstrogna och styrningen enkel. Spelaren väljer väg, gångart och när det är dags att sakta av eller fatta galopp. Spelet hjälper till med sits, diagonal och galoppsida. Den som vill öva kan själv välja dem. Inga krav på att balansera eller sköta varje steg manuellt.

## 1. Vad behöver förbättras först?

**Star Stable** är referens för kvalitetsnivån enligt svar 8B. Det ersätter den osäkra uppgiften Strideway/Strideaway. Direkt jämförelse med Star Stable är `NOT_TESTED`. Tabellen anger vad vi ska jämföra i motsvarande vy. Den tillskriver inte referensspelet några särskilda funktioner.

| Prioritet | Iakttagelse i Ridskolan | Mål och jämförelse i samma vy |
|---|---|---|
| 1 · Rörelse | Webben stannar i galopp vid nästa ökning. Roblox har data för fyrsprång men stoppar spelaren vid galopp. Stödtiderna i dagens gångartstabell är stiliserade. | Filma hela ekipaget från sidan, framifrån och snett bakifrån i varje gångart. Kontrollera steg, markkontakt, huvud, rygg och taktbyten mot verklig film. Jämför sedan läsbarheten med förebilden i normal fart. |
| 1 · Häst och ryttare | Sidobilderna visar en tunn sadelprofil. Det är svårt att följa tygeln från handen och att se stövelns stöd i stigbygeln. Plattformarna har olika hästkroppar och olika sätt att flytta ryttaren. | Samma närbild vid boxen, sedan trav rakt förbi kameran. Bedöm ögon, mule, bog, has, man och päls i rörelse. Hand, sadel och fot ska behålla sina fästen utan att skära genom kroppen. |
| 1 · Ridkänsla | W/S fungerade i båda riktningarna. Vid provet med genväg till boxen låg texten om att sitta upp på Troy kvar under galopp. Vid direktstart syntes fortfarande ankomsttexten. ”SIDOVY” var grön även över öronen. | Kontrollera normal start tillsammans med #306 innan fel tillskrivs flödet. Följ samma sväng, inbromsning och fattning. Be en ny spelare visa vägen och hur man stannar. Jämför sikt, svarstid och kamerans lugn. |
| 1 · Stallgång | Breda tvärslåar skymmer hästens ögon och skylt från provpositionen. Plan grå vägg längre in. Starkt varmt takljus. Verkliga bilder visar tydliga djup, olika golv, galler, takljus och trä. | Samma blick från gång till box och från box mot takljus. Justera kamera och sikt med bibehållen verklig boxfront. Visa beslag, fogar, slitspår och skuggor där hov möter golv. |
| 1 · Ridhus och ljus | I spelvyn blir höga fönster nästan svarta, fonden blek, skyltarna upprepade och sanden jämn. Filmerna visar diffust fönsterljus, mörk sargfot, läktardjup och spår i underlaget. | Matcha vyn från sargport, långsida och läktare. Läs av ljus mot fönster och från fönster. Hästens ben måste gå att urskilja även framför sargen. |
| 2 · Ljud | Webben syntetiserar slag efter underlag och rum. Roblox har uppspelning men ljudkällorna behöver verifieras. Lyssningsprov saknas. | Jämför samma ritt med slutna ögon. Man ska höra takt, svävpaus, byte av underlag och skillnaden mellan ute och inne. Kontrollera mot hovkontakt i bild. |
| 2 · Gård och omnejd | En stor vit form vid parkeringen skymmer nere till vänster i startvyn. Gräs och röda väggar har få skiftningar. Verklig gård har gruskanter, nivåskillnader och djup vid entréerna. | Jämför samma ankomst till fots, kamerahöjd och fri sikt. Säkra orienteringen mellan husen före nya detaljer i utkanten. |

**Bedömningssätt.** Lägg spelvyer från webb och Roblox bredvid motsvarande verklig vy och en tidsangiven jämförelse från referensspelet när det är identifierat. Samma avstånd, riktning och händelse. Anteckna konkret vad som skiljer, även när UBRF redan räcker. Tobias avgör känslan. En ridkunnig granskare avgör om rörelsen håller. Vid konflikt styr den verkliga anläggningen och hästen. Vi skapar eget material.

## 2. Vad som faktiskt provades

### Webb

Byggde en separat lokal kopia med `python3 tools/build.py --ut /workspace/work/site/index.html`, server på `127.0.0.1:4173`. 4 410 958 byte, 18 modeller och 34 texturer. SHA-256 för hämtad sida `69f6f6a95efdbc193ede10780587b00f730ba9f734e7816a9888ca1743c4334f`. Playwright med Chromium 156.0.8078.79, WebGL via SwiftShader, 1280 × 800, svenska, ny lokal profil, bara läsning från samma ursprung. Inga riktiga sparfiler. Underlaget avser spelkoden vid ovanstående version.

1. Använde spelets startfunktion med återvändande profil i minnet och Troy på ett pass utan vårdstopp. Tog gårdsbild, gick några steg och använde `gaTill` för att ställa spelaren vid rätt box. Höll R till ridhuset och E till lektion i halt. Inga slutsatser om hela promenaden eller normal introduktion.
2. Tangenttryck W gav skritt → trav → höger galopp. Ytterligare W lämnade galoppen oförändrad. S tre gånger gav trav → skritt → halt. Kontrollerade scen, gångart och fattning i spelets tillstånd samt tog bilder. En ny körning med A vid svängen gav vänster galopp. Sidokameran begärdes via spelets kamerafunktion för granskning.
3. Provade även första ritten via startfunktionen med Blackrock Jack och W upp till höger galopp. Höger/vänster i tillståndet bevisar inte att rätt hov landar i bild. Stillbilder avgör varken hovglidning, övergångens mjukhet eller hur kontrollen känns.

**21 lokala PNG-bilder** i `/workspace/work/spel/` i provmiljön, utanför Git. Klamrar nedan anger en fil per alternativ. Ingen uppladdning av bildpaket.

| Motiv | Filer |
|---|---|
| Gård, stallgång, box, ridhus | `{lokal,sida}-gard.png`, `sida-gang.png`, `lokal-stall.png`, `lokal-ridhus.png` |
| I sadeln, upp och ned i gångarterna | `lokal-{halt,skritt,trav,galopp}.png`, `lokal-ned-{extra,trav,skritt,halt}.png` |
| Sidovy med båda fattningarna i olika körningar | `sida-{halt,skritt,trav,galopp}.png`, `ny-{halt,skritt,trav,galopp}.png` |

Fältgalopp saknar spelbar väg och därmed bild. [Netlify](https://ubrf-game.netlify.app/) gav `ERR_TUNNEL_CONNECTION_FAILED` vid upprepade försök. Liveversion, fältgalopp, fysisk pekskärm, verklig prestanda, ljudupplevelse, hopp, full spelresa och mänsklig ridkänsla är **NOT_TESTED**. [Föreningens webbplats](https://www.ubrf.se/) kunde inte läsas om. Inga hästfakta har fyllts i utifrån minne.

### Roblox och skillnader i kod

**Roblox Studio, spelklient, server och publicerad version är NOT_TESTED.** Källgranskning under `roblox/src/` visar följande.

| Område | Befintlig lösning och vad som behöver förenas |
|---|---|
| Gångart | `src/model.js` har halt, skritt, trav och galopp. `shared/HorseCore/Gaits.luau` begränsar spelaren med `SPELBAR_TOPP` till canter. `Gangfas.luau` återanvänder galoppens tretakt för gallop. Att bara låsa upp nästa läge ger inget belägg för korrekt fältgalopp. |
| Fattning | `src/game.js` tar hänsyn till sväng. `MovementController` använder banans mitt för varv och bevarar ledande sida. `HastGang` kan sakna uppgift om annan ryttares sida. Prova fattning på rakt spår, i båda varv och sedd av två spelare. |
| Kropp | `src/scen3d.js` räknar benens böjning med `s3BenForskjut`, hoven följer kotan och `s3HalsNick` ger periodisk nickning. `client/HastGang.luau` styr separata delar med Motor6D. Kontrollera hud vid böjning, hovens rullning och bålen mellan stöden. |
| Sits | Webbens `LATTRIDNING` och val för diagonal, lätt sits och nedsittning ger mer än att flytta hela kroppen. `RiderController` höjer ryttarens sätesfäste automatiskt i trav. Bind höft, knä, fotled, armbåge och hand till samma steg på båda. |
| Hopp | Webbens `ridHoppMatt` ger en automatisk båge och benen dras upp. Roblox hanterar begäran, markkontakt och väntetid i `MovementController`. Luftläget riskerar neutral benställning. Befintlig hinderobservation bevisar varken god teknik eller korrekt landning. |
| Ljud | `src/ljud.js` har syntes och rumsklang. Jämför `SoundController` och ljudmappen `Sounds` med B2 i [leveransmatrisen](LEVERANSMATRIS.md). Saknad eller otillgänglig ljudresurs ska synas som lucka i provet. |

## 3. Så får vi rörelserna rätt

**Utgå från det som går att se.** [SvRF:s lektionshandledning i repo-sammanfattning](../references/education/srf-ridning-lektionshandledning.md) s. 11–14 och 16–18 stödjer korta galoppsträckor, fattning först ur trav och senare skritt, förberedelse och övergångar utan att jaga fram hästen. Den avgör inte lättridningens diagonal. [Gångartstabellen](../src/riding/gangfas.js) hänvisar till SvRF:s dressyrbilaga för grundtakten. Dess tider och stödandelar är `[ASSUMPTION]`. Tabellen är inget oberoende facit för sin egen animation.

**Verkliga jämförelser.** Utöver repots [videor och bildrutor](../references/video/) granskades stickprov ur de saknade originalfilmerna i bilagan. I `IMG_0188.MOV` 1–4 s och `IMG_0189.MOV` 5,5–7 s syns ekipage åt vänster. I den senare förs frambenet fram och åter in under bålen, ryttaren är upprätt och armvinkeln ändras med huvudets och halsens läge. I `IMG_0192.MOV` 7–8,5 s åt höger syns skiftande benvinklar, böjt knä och handen framför sadeln. Jämför samma ögonblick med spelets säteslyft och tygellinje. I `IMG_0191.MOV` 28–29,5 s passerar ekipage bakom hinderstöd. Det belägger inget språng. Mörk sarg, skymda hovar och fyra provbilder per sekund i dessa avsnitt gör exakt kontaktordning, vinklar och tider osäkra.

**Innan vi låser rörelser.** Hämta ur redan verifierade källor en obruten sekvens per rörelse med alla hovar synliga, helst från sidan och kompletterad framifrån eller bakifrån. Saknas en sekvens, begär en ny referens och ridkunnig bedömning. Kontrollera även gångartsbeskrivningarna i SvRF:s aktuella dressyrbilaga eller FEI Dressage Rules i original. De externa reglerna kunde inte läsas i denna miljö. Markera med bildnummer första kontakt, sista stöd, sväv, huvudets vändpunkter, ryttarens höft och hand. Spara tillåten, anonym mätbeskrivning med källa, utsnitt i tid, bildfrekvens, osäkerhet och granskare. Jämför flera steg och båda varv. Lås inga gradtal, steglängder, tempon eller gränser ur stillbilder.

| Situation | Det vi ska kunna se och höra | Kontroll eller lucka |
|---|---|---|
| Halt → skritt | Hästen flyttar vikten och tar första steget. Vänster bak, vänster fram, höger bak, höger fram i fyrtakt utan sväv. Halsen följer steget, ryttarens armbåge ger efter. | Följ en markerad hov i förhållande till golvet under stödet. Mät nickningens fas mot verklig skritt. |
| Trav | Vänster bak + höger fram, sväv, höger bak + vänster fram, sväv. Två tydliga slag. | Jämför lättridningens uppresning när yttre frambenet förs fram med nedsittning där bäckenet följer sadeln. Byt diagonal genom en extra sittakt. Bekräfta med instruktör och film. |
| Höger och vänster galopp | Höger börjar vänster bak → höger bak + vänster fram → höger fram → sväv. Vänster börjar höger bak → vänster bak + höger fram → vänster fram → sväv. | Visa ledande ben även i rakriktning och för medspelare. Ny sväng får inte spegelvända pågående språng. Testa avbrott, ny fattning och omstart. |
| Fältgalopp | Två möjliga avsikter behöver särskiljas. Frisk galopp i lätt sits kan behålla tretakten. Vid snabbare fyrsprång kan diagonalparet delas. | `[REFERENCE GAP]` för avsedd variant, benföljd, tempo och tillåten plats. För en möjlig högerledd fyrtakt granskas vänster bak → höger bak → vänster fram → höger fram och spegelvänd serie. Kräv stöd i tydlig film innan den används. |
| Övergångar | Förberedelse, ändrad balans, första fulla steg i ny takt, sedan jämn rytm. Ingen dubblerad hov, avklippt ljudpuls eller plötslig kameraknyck. | Kör alla intilliggande byten åt båda håll, inklusive avbruten begäran och halt. Låt ny fas utgå från det bärande benet. |
| Lätt sits och hopp | Kortare kontakt med sadeln, vikt över fötterna, följsam hand. Anridning → samling inför avstamp → framdelen lyfts och bakbenen skjuter ifrån → språngkurva med vikta framben och följande bakben → framhovar landar, bakben in och balans tillbaka. | `[REFERENCE GAP]` för helt språng och handens väg. Verifiera med separat serie före animering. Visa även anridning vid sidan av hindret utan språng. Ingen ny domare eller poäng. |

**Föreslagen gräns.** Beräkna var hoven bär och låt kroppen följa, modellera den synliga böjningen från bog till hov och bäcken till hov. Huvud, hals, rygg, man, svans och ryttare följer samma steg men har olika rörelseutslag. Kameran dämpar vertikala rörelser oberoende av hästens nacke. En nybörjare ska kunna rida med riktning och öka/minska. Ge omedelbar återkoppling på en begäran och låt hästen utföra bytet i balans. Behåll valbara hjälper och frivillig träning av diagonal, sits och fattning. Undvik krav på rytmtryck, simulering av enskilda muskler, separat tryck från varje finger och bestraffning för små timingfel. Förslaget kräver Tobias beslut.

## 4. Hästen, skelettet och kostnaden

Tobias har valt Blackrock Jack. [Hästunderlaget](../references/data/ubrf-hastar-2026-09-01.json) och `src/spel/hastar.js` styr kända fakta. Okända mått, tecken och individuell rörelsestil förblir `[REFERENCE GAP]`. En generell modell är `[ASSUMPTION]` för proportioner, även om den ser övertygande ut.

**Historisk väg, ersatt genom 3A.** [G-ASSET och licenskedjan](ASSET-SOURCE-OF-TRUTH.md), #247, anger Horse Rigged All Gaits (HRAG). Originalfil saknas och rättigheterna för delarna är `BLOCKED`. CC0-märkningen för fdoss001 räcker inte för att avgöra en eventuell Tarnyloo-del med CC BY av okänd version. Ingen ny sökning har gjorts. Bara nytt underlag kan öppna det spåret igen. Tobias valde egen modell. Webbens Tripo-häst och ponny i [källistan](../assets/modeller/KALLOR.tsv) och Roblox K3 med separata delar är jämförelseunderlag. Roblox-bundna rättigheter tillåter inte att vi flyttar K3 till webb.

**Kostnader i kronor.** Valt tak är 3 000 kr totalt med separat godkännande före varje köp. Övriga belopp var förslag på inköpstak för första milstolpen, `[ASSUMPTION]` för planering inklusive eventuella avgifter och moms. De är inte offerter. Tobias har godkänt Codex modellkostnad. Externa köp, abonnemang och beställningar saknar godkännande. Arbetstid och möjligheten att hitta något inom taken är okända.

| Väg | Möjlig kostnadsram | Vinst | Risk |
|---|---|---|---|
| Behåll HRAG som villkor | 0 kr i köp | Kan spara omarbete om rätt fil med rättigheter kommer in. | Ingen start på den slutliga hästen så länge underlaget saknas. Befintliga klipp behöver ändå granskas. |
| Egen häst, eget skelett och egna rörelser, valt av Tobias | 0 kr i externa köp, störst eget arbete | En redigerbar modell för båda, kontroll över sadelläge, böjning och steg. | Anatomi, hudveck och trovärdig rörelse tar tid. Verktyg och kompetens måste bekräftas. |
| Licensierad häst eller rörelser, komplettera själv | Högst 3 000 kr totalt, exempelvis 1 800 modell, 900 rörelser, 300 ljud | Kan ge bra grundform eller bättre råljud tidigare. | Saknade gångarter, fel skelett eller otillåten webbleverans kan göra hela köpet oanvändbart. |
| Beställ särskild hjälp med anatomi eller animation | Högst 10 000 kr totalt efter separat offert | En specialist kan förbättra den svåraste delen och lämna redigerbara filer. | Taket kanske inte räcker för en hel häst. Beroende av avtal och leveranstid. |

**Arbetsgång inom första milstolpen**

1. Kontrollera upphov, licensversion, delar, ändringsrätt, krediter, spelanvändning på webb och Roblox, uppladdningsvillkor och om råfiler får finnas i ett publikt repo. Samma kontroll för ljud och klipp. Saknas rättighet stoppas den delen före köp eller import. Inga skyddade källfiler i Git.
2. Gör en redigerbar grundform med tydlig silhuett framifrån, i profil och bakifrån. Låt en ridkunnig person granska proportioner, ledplacering och sadelläge innan päls och utrustning. Prova förenklade varianter på avstånd. Bevara ögon, mule och benens konturer.
3. Bygg ett gemensamt skelett med rot, bäcken, rygg, halskedja, huvud, käke, bogblad, ben, kotor och hovar. Kontrollera hur huden följer leder i ytterlägen. Ge sadel, träns, tyglar och stigbyglar namngivna fästen. Anpassa varje plattforms ryttare till hand- och fotmål och behåll hjälmen.
4. Animera grundsteg och övergångar från granskade sekvenser. Anpassa stödhov till marken och låt den rulla ur stödet. Justera steglängd mot faktisk sträcka i stället för att bara öka uppspelningsfarten. Förhindra dubbel förflyttning från både animation och spelmotor. Kontrollera händer och fötter även i sväng, avsittning och återstart.
5. Härled webbfiler och Roblox-anpassad rigg ur samma godkända original. Prova import, deformation, storlek och prestanda på båda innan fler hästar tas fram. Behåll webbens gränser i `tools/build.py`, 8 MiB totalt och 768 KiB per modell. En större budget eller ny uppladdning kräver separat beslut.
6. Låt varje hovkontakt utlösa ett ljud med rätt underlag, tonvikt och rumsandel. Börja med befintlig syntes eller rättighetsklar egen inspelning. Inga röster eller identifierbara stalljud från dokumentationsfilmerna. Kontrollera ljud mot bilden i långsam och normal fart.

## 5. UBRF, Husbyvägen 1A i Bro

[Situationsplan](../references/SITEPLAN.md) · [Planer och olösta frågor](../references/plans/) · [Ridhuskort](../references/buildings/ridhus/KORT.md) · [Ridhusets interiör](../references/buildings/ridhus/INTERIOR-MATRIS.md) · [Stallkort](../references/buildings/stall/KORT.md) · [Stallets interiör](../references/buildings/stall/INTERIOR-MATRIS.md) · [Banidentitet](../references/site/BANIDENTITET.md).

**Läsnyckel.** Tillräckligt avser det synliga motivet i angiven vy. Mått kräver separat stöd. Delvis betyder att vi kan visa en viss sida eller detalj. Lucka betyder att ny geometri får vänta. Numren är IMG-nummer som kan slås upp i [manifestet](../references/DRIVE-MANIFEST-2026-11-26.tsv) under `repo_sokvag` eller i [videokatalogen](../references/video/README.md). Urval ur intervall avser bara tillgängliga bilder och rutor. En film och ett foto med samma nummer kan vara olika motiv.

| Byggnad eller yta | Underlag som räcker | Återstår, `[REFERENCE GAP]` |
|---|---|---|
| Ridhusets ridbana | **Tillräckligt för första vyerna.** 0095–0116, 0171–0184, rutor ur 0275. Sarg med mörk nederdel, sand, stolpar, höga ljusfält, läktare och glasrum. | Fönsteravstånd, exakta nivåer, trappsteg och dolda hörn. 0275 genom glas ger osäker färg. Ta rak vy från varje kortsida. |
| Ridhusets entrégavel i norr och västsida | **Tillräckligt för fasadkaraktär.** 0246.mov, 0064–0072, 0258–0260. Vinröd plåt, mörka linjer, ståltrappa, entréer, ramp och väg. | Bredd, exakta portlägen, takprofil och plåtdetaljer på avstånd. |
| Ridhus mot gården, söder och tak | **Delvis.** 0129–0131, 0210–0211 och exteriörrutor visar hörn och delar från sned vinkel. | Rak helbild längs östvägg, södra gaveln, takanslutning och möte med hästgången. |
| Café, trappa, klubbdel, kiosk | **Delvis.** 0078–0094, 0118–0125, 0268, 0282–0283 ger material, lucka och orienteringspunkter. | Sammanhängande plan, vilka dörrar som leder vart och övervåningens gränser. |
| Stallgång och boxar | **Tillräckligt för första vyerna.** 0145–0153, 0159–0162 och 0249.mov–0250.mov åt båda håll. Två gångar, fyra boxrader, grå fronter, galvaniserat galler, trä, takljus och stenläggning. | Kontrollera antal och ordning per rad, gångbredder, höjder, armaturer och beslag innan upprepning. Inga avlästa namn på boxar. |
| Stallets klubbgavel och västsida | **Tillräckligt för entré och synlig fasad.** 0132, 0212–0214, 0284 och 0247.mov–0248.mov. Ockradörr, runt fönster, veranda, spiraltrappa, röd panel och huvar. | Exakt förskjutning mot ridhuset, bredd och husets oregelbundna delar. |
| Stallet mot hagarna och södra delen | **Delvis.** 0290–0299, 0247.HEIC och utsidesrutor visar takfot, sidor, förrådsmotiv och serviceytor. | Utbyggnadernas lägen, södra gaveln, silo och gårdsplan. Spegla inte västfasaden. |
| Spolspilta och servicegång | **Tillräckligt för synlig passage.** 0154–0155, 0158 och 0242 visar öppna metallbågar, beläggning och utgång. | Skymda arbetsytor, anslutning till gård och baksidan av avskiljare. |
| Sadelkammare, utrustning, teori och uppehåll | **Delvis.** 0219–0227, 0216, 0236–0237, 0140, 0231–0235 och 0240–0241 ger inredningsmotiv. | Förbindelser, rummens fulla utsträckning, dörrslag och osedda förråd. |
| Hästgång och de två gårdsytorna | **Delvis ute, lucka inne.** 0129–0131, 0210–0211, 0254–0257 och Tobias bekräftelse av förbindelsen. | Båda mynningarna i sammanhang, gångens inre, exakta läge och djup. Behåll befintlig övergång vid ”Rida nu” tills detta är löst. |
| Parkering, infart, lekplats, röd stuga | **Delvis.** 0064, 0206–0209, 0126 och 0073–0074 ger grus, lekhästar, silhuett och vy mot entréer. | Tomtgräns, nivåer, vägbredder, stugans sidor och hållplatsens exakta läge. Utelämna fordonens identitet. |
| Ridytorna i nordost och slänt | **Delvis.** 0163–0165, 0285–0286, 0300–0302 visar staket och tydlig höjdskillnad. Lilla banan vid hagarna är `NO_LITEN`, enbart fri ridning. | Mät slänt och banor var för sig. 33,57 m är en sida på `NO_STOR`. Ingen grund för att flytta måttet eller lägga undervisning här. |
| Hagar, grindar, åker, skog och stigar | **Delvis för bakgrund.** Samma omnejdsbilder och vyer från stallet visar landskapskaraktär. | Full stängsellinje, säker ridväg, lutningar och eventuellt terrängstråk. Ingen belagd sträcka för fältgalopp ännu. |
| Domarkur, låg länga i söder och övriga småhus | **Lucka för närbild.** Situationsplanen anger ledtrådar och arbetslägen. | Saknar säkra vyer runt om, användning och mått. Inga påhittade funktioner, rum eller dörrar. |

### Från underlag till spelbar plats

1. **Förankra husen.** Använd spelets koordinater i meter med café- och klubbgavel åt spelnorr. Satellitmätta längder enligt situationsplanen är 77,18 m för ridhuset och 69,95 m för stallet med kartans mätosäkerhet. Båda bredderna är öppna. Håll ridbanans mått separata från ytterväggarna. Stallet går längre åt norr, okänt hur mycket. 8,10 m är ett lokalt mellanrum i söder. Upprepa det inte som uppmätt längs hela gården. 29,28 m och 39,83 m har återtagits.
2. **Lås samband först.** Läs `ridhus-entreplan-utrymning.jpg`, `stall-plan1-utrymning-rak.jpg` och `OAVGJORT.md` tillsammans. Använd inte den underkända rektifierade ridhusbilden som måttmall. Matcha samma hörn, port och stolpe i flera vyer. Logga källa per sida, säkert mått, härledning och `[ASSUMPTION]` separat. Ett perspektivfoto ensamt ger inget absolut mått.
3. **Följ F02 i ordning.** Först genomskinligt skal och öppet dockskåp med båda våningarnas samband där de är belagda. Sedan inredning, sikt och framkomlighet. Sist egenritade material, slitage, dagsljus, skuggor och ljud. Jämför samma låsta vyer mellan stegen på båda plattformarna. Följ kraven på oberoende granskning och Tobias godkännande för varje steg. Stoppa berörd del vid avvikelse.
4. **Begär en samlad komplettering.** Först filmer i båda riktningarna genom hästgången, raka gavelbilder, mått på bredder och dörrlägen samt fri vy genom båda stallgångarna och ridhuset. Sedan baksidor och mindre hus. Undvik personer, skyltar och namn. Föreslagen väntelösning är att behålla belagda synliga delar och lämna okända utrymmen stängda. Ny förenklad volym kräver Tobias beslut och tydlig märkning av antagandet.

## 6. En källa, två spelbara versioner

Roblox är primär vid avvikelser som kräver utredning. Paritetsbeslutet 2026-09-28, bekräftat 2026-12-13, kräver samma spelarpåverkande ändring i samma leverans. Delbyggen kan ha öppna luckor. Ett plattformsundantag för äldre webbinnehåll täcker inte nya gemensamma funktioner. Den egna modellen och banbygge i ridhuset gäller båda. Lokal lagring på webben behålls.

| Gemensam källa | Hur båda får samma innehåll | Kontroll vid framtida leverans |
|---|---|---|
| `src/site.js` och `src/inredning.js` | Webb läser direkt. `tools/exportera-geometri.js` skriver `roblox/buildings/UBRFKomplex.luau`. BuildKit sköter enhetsbytet. | Ny export ska ge samma fil. Kontrollera dörrar, kollisionsytor, sarg, box och sikt från samma positioner i båda motorerna. |
| `src/spel/hastar.js`, `skotsel.js`, `sprak.js` | `tools/exportera-spel.js` till Roblox. Kontrollera hästfakta mot versionssparat underlag med källa. | Samma häst-id, tillstånd, välfärdsstopp, val, eftervård och svenska/engelska budskap. |
| `src/model.js`, `src/riding/gangfas.js` och `telemetri.js` | Bygg vidare på `tools/exportera-ridkanon.mjs` och RidKanon. Lägg val av fattning, tillåtna övergångar, sits, stegkontakter och hoppfaser i gemensamma data. | Dagens jämförelsemodul garanterar inte att Roblox använder alla värden. Följ varje värde till verklig läsare. Samma styrserie ska ge samma ordning, spärrar och utfall även vid olika bildfrekvens. |
| Ett godkänt redigerbart modelloriginal med rörelser och fästen | Generera versioner för respektive motor. Knyt material, ljud, namn på leder och händelser till gemensamma id:n med licens och versionskontroll. | Jämför markerade poser, kontakttider, hovljud och avstånd mellan hand och tygel på samma steg. Dokumentera synliga undantag med orsak och Tobias beslut. |

Plattformarna sköter inmatning, kamera, grafik och uppspelning. På Roblox avgör servern giltig ritt, häst, tillåtna byten och försök. Klientens animation får inte ge resultat. Stäng gamla händelser vid avsittning, byte av häst, avbrott, död eller omanslutning. Håll återkoppling från Ugneta positiv, på svenska och engelska. Ingen ny lärarröst, sparregel, tävlingsbedömning eller aktivering av försök i bakgrunden.

## 7. Milstolpar och hur vi vet att de håller

### M1 · En komplett spelbar ritt på webb och Roblox

Alla delar nedan ingår i **samma första milstolpe**. Börja efter ”kör” med att säkra referenser, rättigheter och provvillkor för den valda hästen och platserna. Följ sedan hästens och byggnadernas arbetsgång ovan. Lägg tid på nästa häst först när denna ritt håller.

- Vid boxen ska spelaren känna igen stallgången och kunna se hästen. ”Rida nu” sköter förberedelser automatiskt. Ett vårdstopp ska fortfarande hindra ritt. Sitt upp vid sargporten i det färdiga ridhuset. Behåll första rittens direktstart och eftervårdens val. Inga nya krav på att leda eller sadla manuellt.
- Rid halt, skritt, trav, höger och vänster galopp samt beslutad fältgalopp med upp- och nedväxlingar. Se lättridning på båda diagonalerna, nedsittning och lätt sits. Visa en stor volt, rak linje och ett enstaka hinder med hela hoppet. Ingen ny tävlingsgren behövs för detta.
- Bygg en egen bana och välj en egen följd av uppsatta bokstäver, med eller utan hinder. Följ exempelvis A → K → M → C → A. Kontrollera återbesök, omstart, byte till lektion och rätt sida av ridhuset på båda plattformarna.
- **Fyrsprång på stora banan.** Tobias har angett båda långsidorna och avsaktning före hörnen. Se tillägget om plats och rörelsekälla sist i planen. Prova åt båda håll. Kontrollera även att fyrsprång är spärrat på kortsidorna, i ridhuset och på lilla banan.
- Visa samma ritt på webbdator och surfplatta samt i Roblox med tangentbord och pekstyrning. Behåll befintlig telefonspärr på webben. Låt också en andra Roblox-spelare se rätt galoppsida och språng. Granska lagg, skymmande gränssnitt, laddning och bildflyt på faktiska enheter. Programvarurenderingen i nulägesprovet räcker inte.
- En ovan spelare ska kunna hitta hästen, komma i gång, styra en volt och stanna utan muntliga instruktioner. En ridkunnig ska kunna känna igen fotföljd, sits och rytm utan text. Tobias bedömer om stallgång, ridhus och ridkänsla håller ihop. Otydlig hovkontakt, fel sits, genomskärningar, kvarhängande uppmaningar eller saknad plattform kräver åtgärd eller redovisad lucka.

### M2 · Fler hästar och en sammanhängande anläggning

Återanvänd samma skelett där proportionerna medger det. Granska varje häst och ponny mot kända fakta. Utöka entréer, gård, hästgång, service- och klubbrum i takt med säkrade underlag. Följ spelaren från parkeringen till boxen på båda plattformarna. Kontrollera att ny detaljrikedom inte döljer vägen, sänker bildflytet eller ändrar befintliga val.

### M3 · Valda grenar och omnejd

Fördjupa dressyrens vägar, övergångar och sits. Utöka hoppning med följder av hinder om vald. Terräng kräver separat beslut, belagd sträckning och underlag för hinder, lutning, tempo och avbrott. Bevara befintliga lektioner och regelgränser. Utöka ljudmiljö, växtlighet och dagsljus först när marknivåer och placeringar stämmer. Granska hela spelresan sist enligt arbetsavtalet.

### Provplan, roller och stopp

`JEV_DECISION: JEV_NOT_NEEDED` — Källfiler, mätbara steg, matchade bilder och mänsklig ridbedömning räcker för planens frågor. Ingen ny automatiserad bedömare.

Före kod dokumenteras förväntat beteende, vem som får styra, start och slut för varje försök, normala fall, fel och gränser. Skriv framtida prov för fel häst, stoppad ritt, dubbel begäran, förlorad markkontakt, byte av varv och händelse från gammal ritt. Ange förväntat fel när t.ex. en diagonal byts eller fästet flyttas i en isolerad provkopia. Visa senare att kontrollerna då faktiskt slår larm. Ändra aldrig originalet för motprov.

Det beställda webbprovet här ger inget nytt generellt provmandat. Följ [arbetsavtalet](WORKING-AGREEMENT.md) för uppskjutna prov (`BUILT_NOT_VERIFIED` / `TESTS_DEFERRED`), avgränsade riskprov, isolering och evidens. Hela spelresan körs sist på låst version när den är tillåten. Bevis per plattform ska ange version, enhet, scen, inmatning, förväntat och observerat resultat, bild/film och öppna fel. `NOT_TESTED` är aldrig `PASS`.

Codex bygger efter klartecken och rapporterar högst `READY_FOR_REVIEW`. Claude granskar oberoende på exakt version. Följ [visuella grinden](VISUAL-FIDELITY-GATE.md) och aktuella rollbeslut. Tobias avgör produktacceptans. Ingen merkostnad, uppladdning, publicering, Rojo-körning eller ändring av verkliga data genom detta planbeslut.

## 8. Samordning och källskydd

**GitHub kontrollerat 2026-12-13.** 107 fjärrgrenar före den här pushen. En befintlig gren bevisar inte att någon skriver där. `main` och `claude/ridspel-stall-omnejd-zo2zce` pekade på `3b72e5d` efter [#310](https://github.com/Carneteg/UBRF/pull/310). `codex/circle-lesson-20260926` låg på `1281bd9`. [#266](https://github.com/Carneteg/UBRF/issues/266) kvarstår. Planens gren är `codex/plan-strideway-20261213`.

| Öppna förslag, alla utkast | Risk inför byggstart |
|---|---|
| [#306](https://github.com/Carneteg/UBRF/pull/306) · `claude/305-onboarding-atgardskort` · `7a2b0b4` | #305, start, iPad, E/R, språk, närmiljö och prov. Samordna innan text, uppsittning eller pekstyrning ändras. |
| [#272](https://github.com/Carneteg/UBRF/pull/272) · `claude/jev-ugneta-shadow-poc` · `2e656cd` | Ugneta, LektionController, start och nätverk. Delar även versionsfilen UBRFBuild med #306. Håll isär från ridrörelser. |
| [#307](https://github.com/Carneteg/UBRF/pull/307) · `claude/relaxed-dirac-3nts55` · `7332b95` | Endast `.mcp.json`. Lämnas orörd. |

Inget direkt filöverlapp med planens dokument vid kontrollen. Kontrollera grenar, öppna förslag, #299 och uppskjutna prov i #301 på nytt före byggstart. Bevara andra skribenters arbete, ursprungliga spelvärldar och granskningsbevis. Äldre status i ACTIVE-GATE startar inget eget arbete.

**Integritet före eventuell framtida publicering.** [Källpolicyn](ASSET-SOURCE-OF-TRUTH.md) och [migrationsstatus](DRIVE-MIGRATION-STATUS.md) gäller. Ett foto eller en film med person, registreringsskylt eller namn är bara referens. Ingen sådan bild i spelet, texturer, bildpaket eller publicering. Skapa egna ytor och använd bara rättighetsklar grafik. Äldre material finns redan i repot. `netlify.toml` anger hela rotkatalogen som publiceringsyta. Det är en risk att även referenser följer med. Faktisk exponering på live är `NOT_TESTED`. Före nästa publicering behöver befintliga filer och inbakade texturer granskas och publiceringsytan begränsas till uttryckligen tillåtna spelfiler. Inget har raderats eller publicerats här.

## Bilaga · Kontroll av filer och undantag för Drive

Huvudkälla är GitHub-repot Carneteg/UBRF. Kontrollerade repots byggnadskort, situationsplan, utrymningsplaner, fotoöversikter, videorutor och fem egna originalfilmer `references/video/IMG_0246.mov` till `IMG_0250.mov` med bildprov i tre bilder per sekund. [Manifestet](../references/DRIVE-MANIFEST-2026-11-26.tsv) kopplar originalnamn till Git-filer. 185 av 185 hänvisade fotokopior stämde mot manifestets SHA-256 för repot. Kopiorna kan vara omkodade.

För kontroll av luckorna jämfördes fillistor för de fem mediemapparna mot manifestet. 235 poster matchade id och storlek, varav 211 foton och 24 filmer. Det är ingen ny kontrollsumma på hela Drive. De saknade 24 filmoriginalen och 26 fotona fanns inte som identiska original i den kontrollerade Git-versionen. Sökningen omfattade även spårade filer utanför `references/`. Inventeringen avser anläggningens medier. Inget modellarkiv har sökts om.

**Följande 24 filmoriginal öppnades för bildstickprov i Drive.** I 16 fall finns redan utvalda nyckelrutor i Git. Där användes originalet för förloppet mellan stillbilderna. I övriga fall saknades även sådana rutor enligt manifestet. Begränsat urval i varje film, ingen fullständig rörelse- eller ljudanalys. Alla original nedan är `[DRIVE-ONLY]`. Spel och prov får inte bli beroende av Drive. Verifiera och dokumentera tillåtna sakuppgifter i GitHub eller Supabase med ursprung före användning. Ingen mediefil har förts över till repot.

### Filmoriginal med nyckelrutor i repot

- `UBRF/Ridhuset/IMG_0169.MOV`
- `UBRF/Ridhuset/IMG_0185.MOV`
- `UBRF/Ridhuset/IMG_0189.MOV`
- `UBRF/Ridhuset/IMG_0192.MOV`
- `UBRF/Ridhuset/IMG_0196.MOV`
- `UBRF/Ridhuset/IMG_0252.MOV`
- `UBRF/Ridhuset/IMG_0254.MOV`
- `UBRF/Ridhuset/IMG_0255.MOV`
- `UBRF/Ridhuset/IMG_0256.MOV`
- `UBRF/Ridhuset/IMG_0258.MOV`
- `UBRF/Ridhuset/IMG_0259.MOV`
- `UBRF/Ridhuset/IMG_0260.MOV`
- `UBRF/Ridhuset/IMG_0268.MOV`
- `UBRF/Ridhuset/IMG_0275.MOV`
- `UBRF/Ridhuset/IMG_0282.MOV`
- `UBRF/Ridhuset/IMG_0283.MOV`

### Filmoriginal utan nyckelrutor enligt manifestet

- `UBRF/Omnejd/IMG_0308.MOV`
- `UBRF/Ridhuset/IMG_0188.MOV`
- `UBRF/Ridhuset/IMG_0191.MOV`
- `UBRF/Ridhuset/IMG_0195.MOV`
- `UBRF/Ridhuset/IMG_0257.MOV`
- `UBRF/Stallhuset/IMG_0238.MOV`
- `UBRF/Stallhuset/IMG_0239.MOV`
- `UBRF/Stallhuset/IMG_0289.MOV`

### Saknade foton, enbart filuppgifter kontrollerade

Dessa 26 foton öppnades inte i Drive. Inget motivbeslut i planen bygger på deras innehåll. De anges för att skilja ogranskat material från en faktiskt konstaterad lucka i en vy.

- `UBRF/Omnejd/IMG_0249.HEIC`
- `UBRF/Omnejd/IMG_0287.HEIC`
- `UBRF/Parkering/IMG_0306.HEIC`
- `UBRF/Parkering/IMG_0307.HEIC`
- `UBRF/Parkering/IMG_0309.HEIC`
- `UBRF/Parkering/IMG_0310.HEIC`
- `UBRF/Parkering/IMG_0311.HEIC`
- `UBRF/Ridhuset/IMG_0205.HEIC`
- `UBRF/Ridhuset/IMG_0261.HEIC`
- `UBRF/Ridhuset/IMG_0264.HEIC`
- `UBRF/Ridhuset/IMG_0267.HEIC`
- `UBRF/Ridhuset/IMG_0303.HEIC`
- `UBRF/Ridhuset/IMG_0304.HEIC`
- `UBRF/Ridhuset/IMG_0305.HEIC`
- `UBRF/Stallhuset/IMG_0133.HEIC`
- `UBRF/Stallhuset/IMG_0139.HEIC`
- `UBRF/Stallhuset/IMG_0157.HEIC`
- `UBRF/Stallhuset/IMG_0217.HEIC`
- `UBRF/Stallhuset/IMG_0228.HEIC`
- `UBRF/Stallhuset/IMG_0229.HEIC`
- `UBRF/Stallhuset/IMG_0230.HEIC`
- `UBRF/Stallhuset/IMG_0243.HEIC`
- `UBRF/Stallhuset/IMG_0244.HEIC`
- `UBRF/Stallhuset/IMG_0245.HEIC`
- `UBRF/Stallhuset/IMG_0246.HEIC`
- `UBRF/Stallhuset/IMG_0288.HEIC`

## Tillägg 2026-12-13 · fyrsprång på stora banan

Tobias har nu pekat ut båda långsidorna inne på den stora banan längs Husbyvägen. Sakta av före hörnen. Det ersätter den tidigare platsfrågan i M1. Satellitbilden, översiktskartan, `references/site/BANIDENTITET.md` samt `references/omnejd/banan-01..03` skiljer ytan från lilla utebanan. Det enda verifierade längdmåttet på stora banan är fortfarande kortsidan 33,57 m. Långsidans verkliga längd och hörnens exakta lägen är [REFERENCE GAP]. Behåll befintlig spelrektangel [ASSUMPTION]. Ingen bild läggs i spelet.

Rörelsekälla för fyrsprång som saknas i anläggningens filmer är Eadweard Muybridge, [The Horse in Motion, Sallie Gardner, 1878](https://github.com/manya-dev/Ex02-if-else-the-horse-in-motion/blob/fdf73e82ec9c2e3f589abb53d8ad9be815d4633f/assets/Eadweard_Muybridge-Sallie_Gardner_1878.jpg). Originalplanschens bildföljd granskad. Bild 2–3 visar benen samlade i sväv. I 4–6 kommer bakhovarna ned efter varandra. Bild 7–10 visar skiftet till framhovarna och den sista framhovens stöd. Bild 12 är en ståbild. Silhuetten ensam identifierar inte höger och vänster. Använd planens tvärgalopp med sista frambenet som ledande och spegla hela följden vid vänster fattning. Bildserien gäller en annan häst. Använd inte dess uppmätta fart som hästfakta om Jack. Fasandelar, taktbyte och speltempo är [ASSUMPTION]. Oberoende rörelsegranskning kvarstår.
