# Active gate

Read [WORKING-AGREEMENT](WORKING-AGREEMENT.md) for roles, permissions and test policy.

## 2026-12-28 · Kontorutan lovar inte spel på mobilen (#506)

Webbens kontoruta sa att framstegen följer med mellan datorn och mobilen, fast webbspelet är spärrat på telefon sedan 2026-12-06. Nu säger den dator och surfplatta, på båda språken. Ledtexten i lösenordsfältet är kortad så att den ryms på stående iPad mini. Konton, synkning och telefonspärren är oförändrade. Roblox har ingen kontoruta. `sprakgrind` prövar det. Status: **READY_FOR_REVIEW**. Inte provat: riktig iPad. `JEV_DECISION: JEV_NOT_NEEDED`.

## 2026-12-27 · Ridhusets svarta list följer gaveln (#498)

Listen på cafégaveln är på fotona en låg bruten linje som slutar vid cafédörren. Webben ritade den rak och runt hela huset, och Roblox hade ingen. Punkterna står i `FASADLIST` i `src/site.js` och är `[DERIVED]`; ridhusets kort har mätningen. Husens låsta geometri är orörd, och listen ändrar inte kollisionen. `gardtest` och `bygge.spec` prövar läget, och Roblox-provet i den riktiga motorn prövar lutningen. Plåtens ribbor finns fortfarande bara på webben, eftersom Roblox behöver uppladdade bilder. Status: **READY_FOR_REVIEW**, väntar på Tobias bildgodkännande. Inte provat: riktig iPad och utseendet i Roblox Studio. `JEV_DECISION: JEV_NOT_NEEDED`.

## 2026-12-27 · Stallets panel ligger nederst och står överst (#496)

Material, steg 2 i `ART_STYLE.md`, för stallets ytterväggar. Fotona visar liggande bräder upp till en smal mörk list på cirka 3,45 m, och stående bräder ovanför och i gavelspetsarna. Webben hade liggande panel överallt och Roblox släta väggar. Höjden och brädbredden står i `FASADPANEL` i `src/site.js` och är `[DERIVED]`; kortet har källorna. Webben målar bräderna i verkliga mått (`src/fasadyta.js`). Roblox får det inbyggda trämaterialet, med vridna skivor utanpå väggen över listen; brädbredden där är materialets egen. Väggfärg, öppningar, mått och kollision är oförändrade. `gardtest` och `bygge.spec` prövar det. Status: **READY_FOR_REVIEW**, väntar på Tobias bildgodkännande. Inte provat: riktig iPad och Roblox Studio, där brädernas riktning måste ses. `JEV_DECISION: JEV_NOT_NEEDED`.

## 2026-12-27 · Marken ute som på UBRF (#493)

Material, steg 2 i `ART_STYLE.md`, för marken på gården och utebanorna. Färgen står i `MARKYTOR` (`src/site.js`) och läses av båda plattformarna; förut hade Roblox en egen handskriven lista. Sand, grus och gräs är mätta ur foton: grå till beige sand, ljusgrått grus, olivgrönt gräs. Åker, asfalt och betong är `[antagande]`. Webben målar korn, hovspår, sten och tuvor i verkliga mått (`src/markyta.js`); Roblox behåller sina inbyggda material med struktur. Hagarnas gräs är inte mätt för sig. Ingen geometri och inget ljus är ändrat. `gardtest` och `mark.spec` prövar det. Status: **READY_FOR_REVIEW**, väntar på Tobias bildgodkännande. Inte provat: riktig iPad och Roblox Studio. `JEV_DECISION: JEV_NOT_NEEDED`.

## 2026-12-27 · Samma sväng på webben som i Roblox (#479)

Tobias beslut A: Roblox styrning är facit. Webben når nu full sväng (förut 72 %), svarar lika snabbt och låter hästens utbildning avgöra hur snävt hon kan svänga, som i Roblox. Den tidigare dämpningen av korta tryck på webben (Batch 0.3, D3) är borta; ett kort tryck är fortfarande en liten rättning för att det är kort. Tangent och pekspak går genom samma filter. Roblox ridning är oförändrad. Styrningens matematik ligger i rena funktioner som webben kör, och `RidKanon.STYRPROV` är facit ur dem: `movement.spec` rider 15 ritter och jämför bågen bildruta för bildruta. Status: **READY_FOR_REVIEW**. Inte provat: riktig iPad och Roblox Studio. `JEV_DECISION: JEV_NOT_NEEDED`.

## 2026-12-27 · Kvittot skyller inte på en lugn häst (#490)

När inget växte under ritten sa webbens kvitto alltid att hästen var för spänd, även när den stod lugn hela tiden. Nu står det bara när spänningen varit över 0,70. Annars säger kvittot vad som får färdigheterna att växa. Hur de växer är oförändrat. Roblox har ingen sådan rad. `passkvitto-test` prövar båda fallen. Status: **READY_FOR_REVIEW**. Inte provat: riktig iPad. `JEV_DECISION: JEV_NOT_NEEDED`.

## 2026-12-27 · Korta besked under spelet på spelarens språk (#488)

Tre korta besked på webben var svenska för alla: när en färdighet växer under ritten («Hand 20 — Mjuk tygelkontakt», redan i första ritten), när ljudet slås av och på, och när ridläraren visar (P). Nu läser de språkkanonen. Ljudbeskedet nämner inte längre tangenten M, som saknas på iPad. När beskeden visas och hur färdigheterna växer är oförändrat. Roblox har inget av beskeden. `sprakgrind` kör funktionerna på båda språken. Status: **READY_FOR_REVIEW**. Inte provat: riktig iPad. `JEV_DECISION: JEV_NOT_NEEDED`.
## 2026-12-27 · Inga råd om skötsel och ledning som är borttagen (#486)

Tre texter bad om sådant som togs bort 2026-10-04. Efter ett stopp utan frisk häst stod det att spelaren kunde sköta om hästarna (webben och Roblox), tävlingsdagens hästkort bad om extra noggrann skötsel, och egenskapen Pondus lovade att hästen följer när man leder (båda bara på webben). Regler och effekter är oförändrade. `sprakgrind` prövar texterna. Status: **READY_FOR_REVIEW**. Inte provat: riktig iPad och Roblox Studio. `JEV_DECISION: JEV_NOT_NEEDED`.

## 2026-12-26 · «Ingen häst för dig i dag» på spelarens språk (#484)

Beskedet från ridläraren när alla hästar på spelarens nivå vilar var bara på svenska, och det bad spelaren sköta om hästarna fast manuell skötsel är borttagen. Nu läser det språkkanonen, och listan delar text med schemat. Regeln är oförändrad: en vilande häst delas aldrig ut. Roblox har ingen sådan skärm. `sprakgrind` prövar texten och `valfardstest` regeln. Status: **READY_FOR_REVIEW**. Inte provat: riktig iPad. `JEV_DECISION: JEV_NOT_NEEDED`.

## 2026-12-26 · Ljuset enligt stilen (ART_STYLE steg 1)

Stallet lyser varmare, och gården är svalare med lätt dis på avstånd när vädret är klart. Mulet, regn och ridhuset ser ut som förut på webben. Webben: `src/ljus.js` och pendelskärmarna i `src/varld3d.js`. Roblox: `Belysning.luau` ger stallampan samma ton, låter fyra av trettio stallampor kasta skugga och sätter atmosfär, färgton, glöd och solstrålar. Atmosfären och färgtonen i Roblox gäller hela världen, alltså även inne i ridhuset. Ljusläget som ger lampskuggor måste ställas in i Studio och går inte att sätta från kod. `linjartest` och nya `belysning.spec` prövar det. Tobias godkände ljuset på webben och i Roblox Studio 2026-12-26. Inte provat: bildfrekvensen på riktig iPad. Alla ljusvärden är `[antagande]`. `JEV_DECISION: JEV_NOT_NEEDED`.

## 2026-12-26 · Reservnamnet på spelarens språk i namnfälten (#475)

En engelsk spelare utan eget namn såg «Ryttaren» när hon ändrade sin ryttare och när hon skapade konto. Nu visar skaparens fält, namnet under figuren, kontorutans fält och beskedet efter registreringen «The rider». Sparfilen och kontot bär fortfarande «Ryttaren», och ett eget namn är oförändrat. Bara webben: Roblox har varken namnfält eller kontoruta. `skapartest` och `sprakgrind` prövar det. Status: **READY_FOR_REVIEW**. Inte provat: riktig iPad och en riktig registrering mot servern. `JEV_DECISION: JEV_NOT_NEEDED`.

## 2026-12-26 · Kvittot efter passet på engelska (#473)

Den utfällbara raden på webben hette «Ride details (in Swedish)» fast innehållet är på engelska. Nu heter den «Ride details», och `lang` följer språket så att skärmläsare uttalar rätt. En enda hämtning skrivs i ental på båda språken. Reservordet på knappar i Roblox är rättstavat: «Använd». Roblox har ingen utfällbar rad. `passkvitto-test` och `sprakgrind` prövar det. Status: **READY_FOR_REVIEW**. Inte provat: riktig iPad och Roblox Studio. `JEV_DECISION: JEV_NOT_NEEDED`.

## 2026-12-26 · Rätt form när antalet är ett (#477)

Menyns profilrad sa «1 hästar du känner» och ridschemat på engelska «(1 sessions left)». Nu står «hästar du känner: 1» och «(sessions left: 1)». Texterna är gemensamma; bara webben visar dem i dag. `sprakgrind` prövar det. Status: **READY_FOR_REVIEW**. Inte provat: riktig iPad. `JEV_DECISION: JEV_NOT_NEEDED`.

## 2026-12-26 · «Se ritten» på spelarens språk (#467)

Roblox-panelen «Se ritten» var svensk för alla och visade ibland utvecklartext om övningens version. Nu läser den webbens nycklar (`replay.*`) och byter språk medan den står uppe. Decimaltecknet följer språket: komma på svenska, punkt på engelska. Det gäller klockan på båda plattformarna, webbens mening om volten och «Felfritt på … sekunder», och hinderhöjden i Roblox egen bana. På webben bryts ett tal aldrig från sin enhet. `replaytest`, `klient-replay-sprak` och `klient-egen-bana` körs nu i CI. Mätningen och uppspelningen är oförändrade. Status: **READY_FOR_REVIEW**. Inte provat: riktig iPad och Roblox Studio. `JEV_DECISION: JEV_NOT_NEEDED`.

## 2026-12-25 · Varje tryck på DRIV räknas på webben (#465)

Tre tryck på DRIV från halt, 0,6 s isär, gav trav på webben och galopp i Roblox. Nu är varje tryck på DRIV, W eller ↑ ett steg upp på båda, när det gått 0,6 s sedan förra hjälpen (`K.TRYCK_SPARR`, delad med BROMS, samma tal som `Config.RIDINPUT.ImpulsSparr`). Hästen går genom varje gångart. Ett tryck räknas även när skänkeln redan ligger på. Hållen skänkel är fortfarande ett steg, och DRIV tar inget steg upp medan stallet stannar hästen vid SITT AV. Roblox ridning är oförändrad; `driv-broms.spec` har fått samma prov. Status: **READY_FOR_REVIEW**. Inte provat: riktig iPad och Roblox Studio. `JEV_DECISION: JEV_NOT_NEEDED`.

## 2026-12-25 · Varje tryck på BROMS räknas på webben (#461)

Tre tryck på BROMS från galopp, med en sekund emellan, gav två steg ned på webben och tre i Roblox. Nu är varje tryck ett steg på båda, när det gått 0,6 s sedan förra hjälpen (`K.TRYCK_SPARR`, samma tal som `Config.RIDINPUT.ImpulsSparr`). Hästen går genom varje gångart på vägen ned. Tätare hamrande, F, hållen tygel och stallets nedtagning vid SITT AV är oförändrade. DRIV följer i #465. Roblox ridning är oförändrad; `driv-broms.spec` har fått samma prov. Status: **READY_FOR_REVIEW**. Inte provat: riktig iPad och Roblox Studio. `JEV_DECISION: JEV_NOT_NEEDED`.

## 2026-12-25 · Ridlärarens råd följer gångarten (#459)

I fri träning stod övningens råd «Halt → skritt» kvar när hästen travade eller galopperade. Nu tiger raden medan hästen går fortare än övningens högsta gångart och kommer tillbaka när gångarten passar. Gränsen står i `UGNETA_OVNINGAR` (`src/larare.js`) och exporteras till `RidKanon.luau`; webben och Roblox har samma regel. Volt, hörn och galoppfattning har ingen gräns. Status: **READY_FOR_REVIEW**. Inte provat: riktig iPad och Roblox Studio. `JEV_DECISION: JEV_NOT_NEEDED`.

## 2026-12-24 · Flyttplanen steg 4b (#336)

Tio jämförelsebilder med foton från UBRF är borta ur main och ligger i det privata repot `Carneteg/ubrf-referenser` med samma sökvägar och samma sha256. `tools/kolla-referenser.py` fäller en kopia i det publika repot och en saknad eller ändrad fil i det privata. Historiken och synligheten är orörda. Status: **READY_FOR_REVIEW**. `JEV_DECISION: JEV_NOT_NEEDED`.

## 2026-12-21 · Stallkartans hästnamn (#401)

[#401](https://github.com/Carneteg/UBRF/issues/401) kommer från Tobias provspel på PC: hästnamnen på stallets 2D-karta låg ovanpå varandra och var svårlästa. Claude bygger på `claude/ridspel-stall-omnejd-zo2zce`, med bas `main` på `024d6e9`. Status: **READY_FOR_REVIEW**.

- **Orsak:** namnet skrevs ut i gången, åt boxdörrens håll. Raderna på var sin sida vetter mot samma smala gång, cirka 24 px bred på 1280×720, så två namn hamnade på samma ställe.
- **Rättelse (bara webben, `src/world.js`):**
  - Namnet står inne i hästens egen box, på en mörk platta. Hästen ritas i boxens övre del.
  - Högst två rader. Typsnittet krymps till boxens bredd men aldrig under 7 px. Det som ändå inte ryms kortas med «…».
  - Ett namn kan alltså inte nå grannboxen.
- **Roblox:** har ingen 2D-karta över stallet. Där står namnen på skyltar vid boxarna i 3D, och de rörs inte. Det finns alltså ingen motsvarighet att ändra.
- **Prov:** nytt `stallkartatest` i jobbet `ridning`, på PC 1280×720 och 1920×1080 och på iPad 1180×820:
  - varje häst har sitt namn inne i sin box;
  - inga namn överlappar;
  - typsnittet är minst 7 px;
  - kortade namn är början av rätt ord.
  - `--muter-gang`, som återställer den gamla placeringen, ger rött.
- **Inte verifierat:** läsbarheten på riktig iPad. På 1280×720 visas 26 av 33 namn hela, och resten kortas.
- `JEV_DECISION: JEV_NOT_NEEDED`.

## 2026-12-21 · Rid Jack i sadelvy, följvy och sidovy (#399)

[#399](https://github.com/Carneteg/UBRF/issues/399), Tobias beslut 21 december: starta i sadeln, men låt spelaren välja vy. Det gäller både Roblox och webben, och på både PC och iPad. Claude bygger på `claude/ridspel-stall-omnejd-zo2zce`. Basen är `main` på `6f288a4` (kvitterat i issuet). Status: **READY_FOR_REVIEW**.

- **Tre vyer:** sadelvy, följvy och sidovy. Det finns en gemensam vytabell på båda plattformarna: `src/riding/kameralage.js` och `HorseCore/Kameralage.luau` har samma tal, och ett paritetsprov jämför dem.
- **Valet och feedbacken hålls isär:**
  - Spelarens val är basen.
  - Tillfällig feedback lånar bilden och lämnar tillbaka den till det valda, inte till sadeln. Tidsgränserna är oförändrade.
  - Valet ligger kvar under ritten: efter overlay (karta, menyer, kort), tempoändring och tidsgräns.
  - Avsittning, scenbyte, återgång till menyn och ny uppsittning börjar i sadeln.
- **Byten glider på 0,35 s,** också vid täta tryck. Varje byte startar där bilden står.
- **Vid sargen** väljer följvyn och sidovyn själva den öppna sidan, och kameran åker runt bakom hästen när den byter.
- **PC:**
  - K byter vy. Tangenten var ledig; C är sits.
  - Höger musdrag på bilden vrider blicken. Ett drag som börjar på gränssnittet vrider ingenting.
  - Fokusförlust och avsittning släpper dragningen.
  - V och kartan är oförändrade.
- **iPad:**
  - En kameraknapp. Etiketten är den vy som visas (svenska och engelska).
  - Roblox: knappen sitter till vänster om SITT AV. Blocket växer i sidled, så att det inte når hjälpknappen.
  - Webben: knappen sitter i ridraden.
  - Ett finger på bilden vrider blicken medan spaken styr.
- **Webbens vyknapp:** säger nu Sadelvy, Följvy eller Sidovy. Förut stod det «Sidovy» också i sadeln.
- **Gångarten:** Jack håller vald gångart med ett tryck per steg, åt båda håll. Det fanns redan och är nu provat i webbläsaren.
- **Prov:**
  - Webben:
    - `kameralagetest`: 56 kontroller, varav 4 nya mutationer som ger rött. Provet låg inte i CI förut och är nu registrerat där.
    - Nya `kameravaltest`: ritt i webbläsaren med Jack, med mutationerna `--muter-styr`, `--muter-start` och `--muter-ui`, som alla ger rött.
    - Inget av 546 kameraanrop ändrar ridtillståndet.
    - Vägen med och utan kamerabyten skiljer sig mindre än modellens eget brus mellan två körningar.
  - Roblox: `camera.spec` mäter vyerna genom den riktiga kameran och sidbytet vid sargen. Tre mutationer ger rött.
- **Inte verifierat:**
  - Roblox Studio och faktisk PC och iPad.
  - Byte mitt i ett hopp.
  - Hur vyerna känns.
- `JEV_DECISION: JEV_NOT_NEEDED`. Styrningen och kameran är deterministiska.

## 2026-12-13 · Ridkarta och omstart

[#313](https://github.com/Carneteg/UBRF/pull/313) är nu sammanslagen med `main` vid `c460531`. Vercel rapporterade färdig publicering. [Roblox serverprov på testplatsen](https://github.com/Carneteg/UBRF/actions/runs/49123326731) kördes på version 88. Ordinarie startplats är oförändrad.

`codex/ridvag-karta-20261213` fortsätter från markkontakten och ljudarbetet på `e6e3ffc`. [Ridkarta, omstart och lokala prov](JACK-RIDVAG-KONTRAKT.md#ridväg-i-sadeln-2026-12-13). Separat provbygge. M1 är **BUILT_NOT_VERIFIED / TESTS_DEFERRED**.

## 2026-12-13 · Markkontakt på utebanorna

`codex/jack-markkontakt-20261213` bygger vidare på ljudgrenen. [Jacks hovar och skugga syns över sanden](JACK-RIDVAG-KONTRAKT.md#utfall-för-markkontakt-ute). Lokal webbversion, separat från #313. Samlad status för M1 är **BUILT_NOT_VERIFIED / TESTS_DEFERRED**.

## 2026-12-13 · Hovljud

[Lokala prov och återstående ljudbehörigheter](JACK-RIDVAG-KONTRAKT.md#utfall-för-hovljuden-2026-12-13) på `codex/hovljud-20261213`. Roblox saknar fortfarande uppladdade hovljud. Ljudarbetet ingår inte i #313. **BUILT_NOT_VERIFIED**.

## 2026-12-13 · Publicering och uppsittning på stora banan

[#312](https://github.com/Carneteg/UBRF/pull/312) gick in i `main` med `dacda83`. Vercel rapporterade färdig produktionspublicering. Direkt åtkomst för kontroll av webbsidan saknades. Netlifys förhandsbygge misslyckades. Roblox [körde serverproven](https://github.com/Carneteg/UBRF/actions/runs/49120073116) på testplatsen i version 87. 187 mätningar, nio ej mätbara. Ordinarie startplats är oförändrad.

Uppföljning på `codex/stora-banan-uppsittning-20261213`. Roblox får samma val av uppsittning som webben och fri ridning på stora banan. [Kontrakt och prov](JACK-RIDVAG-KONTRAKT.md). **BUILT_NOT_VERIFIED / TESTS_DEFERRED** för M1. Två samtidiga spelare i Studio, fysisk enhet, F02, oberoende granskning och full spelresa kvarstår.

## 2026-12-13 · Jack sedd av en annan spelare i Roblox

Gren `codex/jack-askadare-20261213` ovanpå `f70c682`. Åskådarens vy använder Jacks modell när den går att ladda. Servern kontrollerar ritt, galoppsida och villkoren för fyrsprång på stora banan. Samma rörelsekälla som på webben. [Kontrakt och lokala prov](JACK-RIDVAG-KONTRAKT.md). **BUILT_NOT_VERIFIED / TESTS_DEFERRED** för M1. Studio med två spelare, verklig nätfördröjning och fysisk enhet är **NOT_TESTED**. F02, oberoende granskning och Tobias bedömning kvarstår. Ingen sammanslagning eller publicering.

## 2026-12-13 · Jack och stora banan efter #311

På `codex/jack-fyrsprang-20261213`, ovanpå `codex/jack-form-20261213` vid `41efd7f`, finns svarta Jack med omarbetad modell, träns, sadel och stöd för fyrsprång i egen ritt. Se [beslutet](WORKING-AGREEMENT.md), [planens tillägg](PLAN-STRIDEWAY-KLASS.md) och [bevis och luckor](JACK-RIDVAG-KONTRAKT.md). Båda långsidorna på den stora banan vid Husbyvägen är valda. Spelaren ber om fyrsprång i etablerad galopp. Spelet sänker farten före hörnen. Ingen höjning av serverns farttak.

Avgränsade lokala prov på webb och Luau. M1 är fortfarande öppen. Roblox Studio, två samtidiga spelare, fysisk pekskärm och full spelresa är **NOT_TESTED**. F02, belagda mått, platsgranskning och oberoende bedömning kvarstår. Ingen ny sammanslagning eller publicering.

## 2026-12-13 · Efter sammanslagning av #311

Tobias godkände sammanslagningen med det avgränsade webbpaketet, inklusive automatiska uppdateringar av webben och Roblox testmiljö. GitHub sammanfogade `1993fef` till `6f1e334`. Båda obligatoriska kontrollerna gick igenom. Vercel rapporterade lyckad produktionsdistribution. Netlifys förhandsbygge av `1993fef` misslyckades, orsak okänd. Ingen uppgift om att Netlifys publika version är uppdaterad. Roblox automatiska motorprov gick igenom på huvudgrenen. Studio och manuell genomgång är fortfarande **NOT_TESTED**. Beslutet om sammanslagning gällde #311. Nästa del är Jack på `codex/jack-form-20261213`.

### Rättelse av utvecklingsbyggets reservytor efter #311

Ridprovet på 1993fef fann tre fel vid borttaget bildmanifest. Utvecklingsbygget visade de nya ritade ytorna även när den avsiktligt enkla färgreserven skulle visas. Ladda endast ritverktyget i det avgränsade webbpaketet. Kör samma fototexturprov lokalt, utan ändrade jämförelsegränser, och prova även att de 14 ritade ytorna finns i webbpaketet. Håll fotografier utanför webbpaketet även vid fel.

Lokalt omprov på den nya grenen med Chromium och Playwright. `tools/fototexturtest.mjs` gick igenom med samma gränser och servern bunden till 127.0.0.1. `tools/webb-ytor-test.mjs` gick igenom för alla 14 material. Det avgränsade webbpaketets filavtryck med nya Jack var identiskt före och efter rättelsen. [Modell och prov](JACK-RIDVAG-KONTRAKT.md). Rättelsen och den nya närbildsmodellen ingår inte i #311.

## 2026-12-13 · Blackrock Jack och egen ridväg före sammanslagningen

Tobias har sagt ”kör”. [Arbetsavtal](WORKING-AGREEMENT.md) · [Plan](PLAN-STRIDEWAY-KLASS.md) · [Kontrakt, prov och kvarstående arbete](JACK-RIDVAG-KONTRAKT.md). Gren `codex/jack-ridvag-20261213`, ovanpå planens `667b32e`. **BUILT_NOT_VERIFIED / TESTS_DEFERRED**. Del av M1. Separat gren och avgränsade lokala prov godkända. Ingen merge, uppladdning av tillgångar eller publicering.

I delbygget ingår Jacks modell med förbättrad hovkontakt, lokal visning för ryttaren i Roblox när motorn stöder den, egen bana och valbar vägvisning. Roblox Studio är **NOT_TESTED**. Vid uteblivet stöd och för andra spelare behålls den äldre hästen. Fyrsprång var då spärrat i väntan på val av sträcka. Platsgranskning och F02 återstår.

Vid integrering krävs ny kontroll av #306 (start vid boxen) och #272 (Ugneta), inklusive nygenererad byggidentitet för den samlade koden. #307 gäller verktygsinställning. #310 finns i basen `3b72e5d`. Inget annat arbete har införlivats.

## Ridhus och stall · ytor vid integration av 2e55dc4

Kontrakt före kod 2026-12-13. JEV_DECISION: JEV_NOT_NEEDED. Den nuvarande publiceringskatalogen för Netlify är hela repot. Den inbakade webbsidan har även texturer tagna ur foton. Vid en webbleverans får bara en självständig spelfil följa med. Inga referensfoton, filmer, planschbilder, råmodeller eller filer med personuppgifter. Utgå från KALLOR.tsv och granskade filavtryck. Testa isolerat att en tillagd fil, ändrat bildinnehåll eller extra filer i målmappen inte slinker med. Behåll källkontroll, storleksgränser och lokala utvecklingsprov. Ingen manuell publicering eller ändring av behörigheter.

Målet i ridhuset är att kunna urskilja vit liggande panel, mörk sockel och sand vid skyltarna. På Roblox är sargen nu enhetligt ljus. I stallet ska gångens sten skilja sig från boxfronternas panel och metall även utan foto. Källor är byggnadskorten, ridhus-inne-14, -26, -31, -43, stall-inne-05 och IMG_0153 i references/buildings samt befintlig spelgeometri. Färger från befintlig modell, ådring och slitage [ASSUMPTION]. Inga nya verkliga mått. Skyltarnas lägen, dörrpassager, framkomlighet, kameran och fysiken ska bevaras. Lokalt prov på isolerad HTML och Luau med byggda delar. Webbläsarbild är inte Studio-bevis. Oberoende granskning, Tobias visuella bedömning, F02 och hela spelresan återstår.

### Lokala resultat på codex/ridhus-ytor-20261213

**BUILT_NOT_VERIFIED / TESTS_DEFERRED**. Lokal sammanslagning av Jacks gren från `3b72e5d` till `2e55dc4` utan konflikt. Det här delbygget utgår från den senare versionen.

- `python3 tools/bygg-webb.py` ger en fristående `dist/webb/index.html`. SHA-256 `0f984b853eadabc24d94f0fe6334ee4c7eea13261ed4d1659c185c67573e8916`. Bara den katalogen anges för Vercel och Netlify. Kontrollen `python3 tools/testa-webbpaket.py` avkodade och jämförde 17 texturer och 18 modeller mot tillåtna filavtryck. Inga av de 17 fototexturerna var inbakade. Extra filer i rotkatalogen lämnades utanför. Ändrat material och extra fil i målmappen stoppades.
- I Chromium med Playwright kördes `tools/webb-ytor-test.mjs` mot den fristående filen. Markstenens mörka fogar sänkte först medelvärdet med 7,66 färgsteg. Korrigerad mot färgkortet. Samtliga 14 ritade material klarade kontrollen av färg och variation. Visuell stickkontroll inne i stallgången och ridhuset. Även `tools/egen-ridvag-test.mjs dist/webb/index.html` gick igenom med A → K → M → C → A vid provpunkter och skritt fram till A med byte av mål till K. Skåp och planscher kan se enklare ut. Höger och vänster skyltläge och rörelser behöver fortsatt oberoende granskning.
- I Roblox följer sockeln samma utskärningar som panelen. Färger från `src/site.js`. Höjden kommer från befintlig spelgeometri i `v3dRidhus` [ASSUMPTION]. Exportören läser de två delarna och stoppar vid avvikelse. Flytta på sikt höjden till `src/site.js` tillsammans med den som förvaltar `src/varld3d.js`. Den filen är orörd.
- Luau lokalt med isolerade data, källhash `82aec3c487f0bff4142a63fb2b32ab7805933a30bece5217a87ef642e07e70e1`. Första försöket räknade mörka och vita delar tillsammans i äldre namnkontroll. Sockeln har nu ett eget namn. `bygge`, `bygge-dressyrbokstaver`, `ridhusplats` och `klient-egen-bana` gick igenom. Byte från `yta.sockel` till `yta.panel` i isolerad kopia gav åtta väntade fel. Kontrollerad byggidentitet, Jack och geometri.
- **NOT_TESTED** för Roblox Studio, verklig webbdistribution, fysisk pekskärm och full spelresa. Ingen granskning av vad tidigare webbdistributioner faktiskt serverar. Inga ändrade produktionsbehörigheter, inga nya mått och inga inköp.

## Äldre arbetslägen och kvarstående prov

Grenar, roller och order nedan avser respektive datum. De återstartas inte av planen.

Status date: 2026-09-28. This document records the current delivery gate. It is **not** product acceptance.

### Work recorded on 2026-09-28

- Active issue: **#266** — riding quality, constructive teaching and competition-day progression.
- Active branch: **`codex/circle-lesson-20260926`**.
- PR #264 is merged at `7922d70090f3b968af23a9e080c0e5df1cfcb59a` and is historical.
- Review model: **CLAUDE BUILDS → CHATGPT REVIEWS → TOBIAS ACCEPTS**.
- Standing delivery rule: **BUILD NOW / PHYSICAL TEST LAST**.
- Coordination source of truth: GitHub issue #266 + the remote branch.
- Claude review handoff marker: **`HANDOFF_READY_FOR_CHATGPT`**.

### Spår från 2026-11-23: webb-realism-utvecklingsplanen (Steg 0)

Tobias bad om och godkände en utvecklingsplan (genom `ExitPlanMode`) för att
föra webbspelet från Minecraft-aktigt till verklighetstroget, byggd på en
156-agents jämförelseanalys av Drive-mappen UBRF mot `src/*.js`. Planfilen
ligger kvar i den session som skrev den; dess sju faser (A–G, ~60 steg) och
deras beslutsspärrar är auktoritativa för det här arbetet.

- Aktivt spår: **webb-realism-utvecklingsplanen, Fas 0** (inget beslut krävs,
  inga Roblox-beroenden för de batcher som redan är levererade).
- Aktiv gren: **`claude/ridspel-stall-omnejd-zo2zce`** — löper vid sidan av
  `codex/circle-lesson-20260926`; de rör olika filer (motor/rendering kontra
  #266:s ridkvalitet/tävling) och ska inte blandas i samma PR.
- Testpolicy för det här spåret: `WORKING-AGREEMENT.md`:s "bygg utan att
  testa, Tobias speltestar allt i slutet"-regel (2026-09-27) är skriven mot
  namngivna #266-paket och gäller **inte** automatiskt här. Full
  `DELIVERY-PROTOCOL.md`-regim (bevis, falsifiering) gäller för varje batch.
- Levererat hittills: **Batch 0.1** — de två motorbuggarna (felvänd
  ljusnormal i `s3Svep` och `glPlatta`, båda i produktionskod, inte i
  triangelvarvet/kulningen — se kommentarerna i `src/scen3d.js` och
  `src/gl.js`), ny falsifierbar `tools/kullningsgrind.mjs` registrerad i
  `grindar.yml` och i `tools/testa-grindar-workflow.py`:s
  INVENTARIE-kontrakt. Ingen Roblox-motsvarighet krävs (ren
  WebGL-korrekthetsfix, inget delat beteende).
- Levererat: **Batch 0.2** — D1 (hästen fastnade permanent i ett hörn när
  spelaren släppte all styrning; de två en-väggs-redirect-grenarna i
  `stegaRitt` (`src/game.js`) skrev över varandra vid en riktig hörnkollision
  med ett tie-break som jämförde samma bildrutas redan klippta position mot
  föregående bildrutas — i ett hörn nästan identiska) och D2 (halt glider
  ~6,8 cm/s i stället för att stå still; `mal` i `stepRide` (`src/model.js`)
  klampades till lägst 0 men lämnade ändå ett litet, stabilt positivt mål via
  spänning×framåtbjudning även när gångarten saknade norm, dvs. i halt).
  Båda rättade; ny falsifierbar hörn- och halt-regression i
  `tools/ridtest.mjs`. Roblox-kontroll genomförd (läsande, ingen ändring):
  `roblox/src/client/MovementController.luau` löser kollision via riktig
  Humanoid-fysik (ingen hand-skriven väggklamp, alltså ingen motsvarande
  hörnbugg möjlig), och dess halt-formel (rad ~546–573) hoppar hela
  nyanstermen när `gait.norm<=0`, så målet är redan exakt 0 där — ingen
  Roblox-ändring behövs eller är gjord.
- Levererat: **Batch 0.3** — D3 (tangentbordet kan rida skolfigurer).
  `InputFeel.RIDE.digitalGain` (0,42) var ett PERMANENT tak på
  tangentbordsstyrningen i `src/input-feel.js`, oavsett hur länge A/D hölls:
  full digital styrning gav högst κ≈0,127 i skritt (minsta volt ~15,7 m i
  diameter), aldrig en 10 m volt. Rättat: ett hållet tryck ligger kvar på
  42 % de första 0,3 s (oförändrat, "korta tryck förblir små
  korrigeringar") men trappar sedan upp mot full styrka. Hålltiden räknas
  i SIMULERAD tid (ackumulerad `dt` i `src/game.js`, `IN.styrHallt`), inte
  väggklocka — annars blir rampen bildrutetaksberoende, vilket bröt mot
  CLAUDE.md:s släppspärr och gjorde det första försöket (väggklocka via
  `performance.now()`) obrukbart i en syntetisk testmiljö med snabbt
  stegad `dt`. `IN.styrHallt`/`IN._styrForra` nollställs i
  `ridNollstallHjalp()`, samma läckagelektion som D1:s `G._fastDt`.
  Nya falsifierbara prov i både `tools/control-feel-test.mjs` (ren
  styrlagertest, uppdaterar även det gamla "ligger kvar på 42 % i 2 s"-
  provet som kodade den gamla buggen som korrekt) och `tools/ridtest.mjs`
  (full kedja: 10 m volt i skritt och trav med hållet A/D, upprepade
  korta tryck som fortsatt ger små korrigeringar, ett stabilt
  galoppvarv). Roblox-kontroll genomförd (läsande, ingen ändring):
  `roblox/src/client/MovementController.luau:_steer` rampar redan mot
  FULL styrkraft (`SteerTauPress`/`SteerTauRelease`, inget
  `digitalGain`-liknande permanent tak) — bekräftat att detta alltid
  varit en webb-bara bugg, ingen Roblox-ändring behövs.
  **Beslutsspärr (acceptans, inte bygg) kvarstår:** `READY_FOR_PRODUCT_ACCEPTANCE`
  kräver Tobias godkännande av själva tangentbordskänslan (öppnar om
  2026-09-08-beslutet) — byggt och verifierat, men inte produktaccepterat.
- Levererat: **Batch 0.4** — C1, C2, C3 (rätt bentakt, små
  rörelsekorrigeringar, övergångar, markkontakt). Webbens häst hade en
  egen benföljdstabell (`S3FAS`) som var fel, inte förenklad: skritten
  satte i vf → hb → vb → hf, galoppen slog i fel ordning i tre lika slag
  utan sväv och utan fattning. Benen läser nu den delade tabellen
  `GANGFAS` (`src/riding/gangfas.js`, som förut inte ens var med i
  webbygget) genom uppslag portade från `Gangfas.luau`. Tabellens tal är
  orörda (`node tools/exportera-ridkanon.mjs --kontrollera` grön).
  - **C1:** lateral fyrtakt i skritt, diagonalpar med sväv i trav, tretakt
    med sväv och fattning i galopp. `G.varv` och `G.fattning` är port av
    `MovementController._varvOchLedande` och är BARA bild.
  - **C2:** en uppresning per travcykel på yttre framben (fel diagonal
    syns), häl och knä stannar vid stigbygeln, nick i skritt/galopp,
    halsen ställs inåt i sväng, språnget lyfter bogen först (`lut` hade
    fel tecken). `s3MittEkipage` är nu den enda beskrivningen av din häst.
  - **C3:** den visuella gångarten (`ridVisGang`) läser faktisk markfart:
    fastklämd ritas som halt, rörelse med etiketten «halt» som skritt, och
    byten korsblandas över ett halvt steg, linjärt i tid. Hovens mål löses
    nerifrån golvet genom hästens riktiga grundmatris; svepet är
    `stod × cykellängd`, så stödhoven står still. Skenbenen var 6 cm för
    korta (hästen svävade i varje scen) och är rättade — mankhöjd, sadel
    och ögonhöjd är orörda.
  - **Uppmätt:** stödhovens glid 0,00 / 0,11 / 0,55 cm i skritt / trav /
    galopp (med det gamla fasta svepet 33–53 cm); största hovflytt per
    bildruta i ett gångartsbyte 12,2 cm mot 73,2 cm utan korsblandning.
  - **Prov:** ny `tools/gangposetest.mjs` (51 mätningar mot ridlärans
    facit, inte mot tabellen själv; i `grindar.yml` + frysta inventariet)
    och nya block i `tools/ridtest.mjs` (varv, fattning och hals mot en
    volts uppmätta mitt; övergångar vid 30 och 120 bilder/s med
    kontrollmätning). Falsifierad med sex mutationer som alla blir röda:
    `--muter-fas`, `--muter-latt`, `--muter-hopp`, `--muter-glid`,
    `--muter-kontakt`, `--muter-ben`.
  - **Avvikelser från planen, redovisade:** (1) «apex ur hinderhöjd» är
    flyttat till Batch 0.5 (D4), som ändå bygger om avstampet. (2) Planen
    sade «sänk kroppen» — i stället är benen förlängda, så att ingenting
    annat (kamera, ryttare, stall) flyttas. (3) Benet töjs upp till 12 %
    i stödets ytterlägen: riggens ben är för korta för ett 1 m långt
    stöd, och utan töjning når hoven inte marken.
  - **Paritet:** webben hinner ikapp Roblox; inga Roblox-filer ändrade.
    Roblox läser redan tabellen och har ingen språnglutning alls (hoppet
    är fysik där), alltså ingen motsvarande bugg. **En plattformsskillnad
    kräver Tobias ställningstagande:** webben låter svängen avgöra varvet
    i en båge och banans mitt bara på rakt spår; Roblox läser bara banans
    mitt, och byter därför varv två gånger per varv i en volt som rids
    utanför mittlinjen. Föreslagen åtgärd: samma regel i Roblox
    `_varvOchLedande`, som eget steg.
  - **Kvar och inte verifierat:** hur rörelsen KÄNNS och ser ut i fart
    går inte att bedöma automatiskt. Knäets vikriktning (bakåt fram,
    framåt bak) är oförändrad och ser anatomiskt omvänd ut — eget fynd för
    C5, inte rört här. NPC-hästarnas fas går på tid, inte sträcka, så de
    kan fortfarande glida. Alla amplituder, trösklar och blandningstiden
    är `[ANTAGANDE]`.
  **Beslutsspärr (acceptans, inte bygg) kvarstår:** Tobias namnger en
  ridkunnig person som bedömer skritt, trav och galopp i rörelse innan
  `PRODUCT_ACCEPTED`. `JEV_DECISION: JEV_NOT_NEEDED`.
- Levererat: **Batch 0.5** — D4 (hopp som startar före hindret). Över
  ridhusets stående hinder började språnget när hon KORSADE bommen: hon
  gick igenom den på marken och flög sedan över tom sand, och varje hinder
  fick samma 1,15 m höga, 0,55 s långa båge. Nu räknas avstampet ur
  samma avsprångszon som anridningsmodellen redan använder
  (`Approach.zon`), bågens längd ur farten och lyftet ur hinderhöjden
  (`ridHoppMatt`, `ridHinderSprang`, `ridHoppSteg` i `src/game.js`).
  Banans språng begärs som förut när utfallet avgörs, och bilden väntar
  till avstampet (`ridHoppBegar`). BARA BILD: vägran, rivning, felpoäng och
  `HinderObs` är orörda. 2D-vyn och kartan läser bågen genom
  `ridLuftNorm()`, så formen är densamma i alla vyer.
  - **Uppmätt (`tools/ridtest.mjs`, riktig ritt mot 0,68 m-hindret):**
    trav — avstamp 1,31 m före, toppen 0,15 m från bommen, landning 1,39 m
    efter; galopp — 1,88 m före, toppen 0,24 m från bommen, 2,08 m efter.
    Bågen 2,70 m i trav mot 3,97 m i galopp. Lyft 0,83 m över 0,68 m och
    0,68 m över 0,52 m.
  - **Falsifiering (kontrollmätning i samma prov):** med den gamla regeln
    börjar hoppet 0,05 m efter bommen och toppen hamnar 1,60 m efter den.
  - **Utanför den här batchen:** «i skritt stannar hon vid hindret med en
    rad från instruktören» (ur fyndet D4) är en ändring av spelbeteendet
    och kräver Roblox i samma leverans — inte gjord, behöver beslut.
  - **Paritet:** ingen Roblox-ändring. Roblox hoppar med Space och riktig
    fysik; webben hoppar av sig själv över hindret. Det är en befintlig
    plattformsskillnad i själva mekaniken, inte införd här, men den bör
    tas upp i paritetsgenomgången.
  - **Inte verifierat:** hur språnget ser ut i fart. Tidsklämman
    (0,45–0,85 s) och lyftets `0,25 + 0,9 × höjd` är `[ANTAGANDE]`.
  `JEV_DECISION: JEV_NOT_NEEDED`.
- Levererat: **Batch 0.6** — F1 (hovslagstakt från den delade
  fottabellen). `ljudRittSteg` delade förut fasen jämnt: skritten fick TVÅ
  slag per cykel (den har fyra) och galoppen tre lika långa (den har tre
  slag och en paus). Nu läser ljudet samma rad i `GANGFAS` som benen, med
  samma fas — port av Roblox `SoundController` (`gangSlag`,
  `gangPasserade` i `src/riding/gangfas.js`). Slagen läggs på
  ljudklockan (`AudioContext.currentTime`) i stället för på bildrutan,
  ett gångartsbyte seedar om utan extra slag, och ljudet följer den
  visuella gångarten och tystnar i språnget.
  - **Prov:** ny `tools/ljudtakttest.mjs` (15 mätningar med en attrapp av
    ljudklockan, i `grindar.yml` + frysta inventariet): fyra / två / tre
    slag per cykel, galoppens paus, under 1 ms fel vid 30, 60 och 120
    bilder/s, inga tappade slag vid 5 bilder/s. Falsifierad:
    `--muter-takt` (56 ms fel) och `--muter-klocka` (22 ms fel) blir röda.
    Detta stänger planens kända lucka «inget ljudtestverktyg finns» för
    just takten.
  - **Paritet:** webben hinner ikapp Roblox; ingen Roblox-ändring.
  - **Inte verifierat:** provet HÖR ingenting. Klang, styrka, betoningen
    på galoppens första slag (`[ANTAGANDE]`, oförändrad) och hur takten
    låter på en riktig telefon kan bara en människa avgöra. Bildrutans
    fördröjning på takten (en bildruta) är ett medvetet val.
  `JEV_DECISION: JEV_NOT_NEEDED`.
- Levererat: **Batch 0.7** — F2 (mobilljudshygien och riktiga UI-toner).
  - **Tonerna:** åtta anrop (`src/framsteg.js`, `src/moment.js`,
    `src/efter.js`) skickade «sine» som FILTERTYP till brusstöten. Det är
    en vågform, inte ett filter; det som hördes var samma brusstöt för 240
    och 990 Hz, så rätt och fel svar lät likadant. Ny `ljudTon` i
    `src/ljud.js` är en riktig sinuston med mjuk in- och uttoning.
  - **Upplåsningen:** ljudet väcktes bara på `pointerdown`/`keydown`.
    Safari på iPhone räknar inte `pointerdown` som en gest som får starta
    ljud; nu lyssnar spelet också på `touchend`, `pointerup` och `click`.
  - **Avbrott:** kontexten återupptas när sidan syns igen
    (`visibilitychange`, `pageshow`), även ur iOS-tillståndet
    `interrupted` — men aldrig i bakgrunden och aldrig på en sida som inte
    rörts. Fortfarande exakt EN `AudioContext`.
  - **Prov:** `tools/ljudtakttest.mjs` utökad till 23 mätningar.
    Falsifierad: `--muter-vack`, `--muter-avbrott` och `--muter-ton` blir
    alla röda.
  - **Medvetet INTE gjort, redovisat:** planens «förrenderade
    engångsbuffertar» och «ljudinbäddning i `tools/build.py`». Det finns
    ingen mätning som visar att nodskapandet kostar något, och inga
    ljudfiler att bädda in. Båda hör hemma efter enhetsmätningen
    (Batch 1.2) respektive inspelningarna (6.6) — att bygga dem nu vore
    infrastruktur utan användare.
  - **Paritet:** webb-specifik ljudmotor; ingen Roblox-motsvarighet.
  - **INTE VERIFIERAT — det här är den viktiga raden:** ingenting av
    detta är provat på en riktig iPhone eller iPad. Provet kör en attrapp
    av ljudklockan och kan inte veta hur Safari faktiskt beter sig.
  **Beslutsspärr (acceptans, inte bygg):** Tobias provar på sin egen
  iPhone, och avgör om spelljudet ska lyda ljudlös-knappen (Web Audio gör
  det av sig självt på iOS; koden försöker inte kringgå det).
  `JEV_DECISION: JEV_NOT_NEEDED`.
- Levererat: **Batch 0.8** — F3 (underlaget styr fotsteg och hovslag,
  och engångsljuden går att nå).
  - **Underlaget:** fotstegen visste bara «sten» i stallet och «grus»
    överallt annars; hovslagen valde underlag ur plats och väder. Nytt
    uppslag `ytaVid(scen, x, y, z)` i `src/site.js` läser SAMMA markdata
    som ritas — `ANL.mark` och `ANL.cirklar` på gården («senare vinner»),
    stallets gångar/service/klubbdel, ridhusets bana. Ingen ny geometri
    och ingen ny exporterad nyckel (`exportera-geometri.js --kontrollera`
    oförändrat grön).
  - **Belägg per yta:** marksten i stallgångens mittstråk och betong
    längs servicedelens yttervägg (`references/buildings/stall/
    INTERIOR-MATRIS.md` rad 81–82, 121–122), ridbanans sand-/flisblandning
    (`references/buildings/ridhus/INTERIOR-MATRIS.md` rad 73). Spån i
    boxarna är `DERIVED` ur rad 83–84.
  - **`[REFERENCE GAP]`, inget påhittat:** ridhusets läktare, klubbdel
    och kafé samt skogsstigen har inget belagt underlag knutet till en yta
    och svarar `okand`, som låter som förut (grus).
  - **Klangen:** en rad per underlag i `LJUD_YTA` (`src/ljud.js`). Fiber,
    grus, vått grus och stallgångens fotsteg har EXAKT sina gamla värden;
    det nya är att sand, gräs, åker, asfalt, betong och spån inte längre
    låter som grus. Regnet läggs ovanpå underlaget och når inte in i
    ridhuset.
  - **Engångsljuden:** fnys, stamp, gnägg och fågel låg bakom brusbäddens
    typ och spelades därför aldrig (bädden är avstängd med flit och är det
    fortfarande). De väljs nu ur scenen och kräver en synlig källa: en
    häst i en box (`boxHast`) respektive i en hage (`ANL.hagar`). Fågeln
    tiger i regn. Ridhusets inre har inga.
  - **Prov:** `tools/ljudtakttest.mjs` utökad till 34 mätningar (17 kända
    punkter mot facit ur datans kommentarer och INTERIOR-MATRIS).
    Falsifierad: `--muter-yta`, `--muter-senare`, `--muter-puls` och
    `--muter-kalla` blir alla röda.
  - **Utanför batchen:** steg utlösta ur gångcykeln till fots (kräver en
    fotfas som inte finns), stereo/avstånd/rumsklang (0.9).
  - **Paritet:** ingen Roblox-ändring. Roblox väljer redan underlag ur
    markens material (`SoundController.SURFACES`, raycast) i fem klasser;
    webben har nu nio. Att samma punkt ger samma klass på båda ytorna är
    INTE mätt — det kräver Studio.
  - **Inte verifierat:** hur underlagen låter. Klangerna är syntetiska
    `[ANTAGANDE]` tills riktiga inspelningar finns (Batch 6.6).
  `JEV_DECISION: JEV_NOT_NEEDED`.
- Levererat: **Batch 0.9** — F4 (rumsklang: hall, stall och utomhus).
  Varje ljud kopplades rakt till huvudvolymen: torrt, i mitten, på fast
  nivå — ridhuset, stallet och gården lät identiskt.
  - **En väg ut, tre rum** (`ljudUt`, `ljudByggRum`, `ljudRum` i
    `src/ljud.js`): torr signal plus en sändning till rummets efterklang.
    Hallen (ridhuset, till fots och till häst) lång och mörk, stallet kort
    och ljust, ute ingen alls. Bytet tonas över 0,3 s. Noderna byggs en
    gång.
  - **Källa med läge:** stalljuden och gårdens gnägg (som fick en synlig
    källa i 0.8) placeras nu vid EN av de synliga hästarna —
    panorering ur vinkeln mot blickriktningen, styrka som avtar med
    avståndet (`ljudPlacera`). Egna hovslag och fotsteg ligger i mitten.
  - **Gränssnittets toner är torra**; en knapp ekar inte.
  - **Strömbrytare** `LJUD.rum` (på som standard) om enhetsmätningen
    (Batch 1.2) visar att efterklangen kostar för mycket.
  - **Prov:** `tools/ljudtakttest.mjs` utökad till 47 mätningar och läser
    nu själva ljudgrafen. Falsifierad: `--muter-rum`, `--muter-pan` och
    `--muter-ui` blir röda (totalt tolv mutationer i filen). Rökprov i
    riktig Chromium: rummen byggs med webbläsarens egna noder, 1,6 s och
    0,35 s, impulsen genereras på 4 ms, inga sidfel.
  - **Avvikelse från planen, redovisad:** fyndet sade «tuned by ear».
    Det har inte gjorts och kan inte göras av kod. Efterklangens längd,
    mörkhet och nivå samt avståndskurvan är uttalade `[ANTAGANDE]` och ska
    ersättas av en riktig klappinspelning (G7, Batch 6.6).
  - **Paritet:** webbens egen ljudmotor, ingen delad data, ingen
    Roblox-ändring. Läst: Roblox har avståndsdämpning på sina ljud
    (`RollOffMaxDistance` i `SoundController`) men ingen rumsklang. Det är
    en plattformsskillnad att ta ställning till.
  - **INTE VERIFIERAT — och det är det som avgör batchen:** hur det
    låter. Provet visar att rätt rum väljs och att höger är höger, inte att
    hallen låter som UBRF:s ridhus.
  **Beslutsspärr (acceptans, inte bygg):** Tobias lyssnar, helst i
  hörlurar och på telefon. `JEV_DECISION: JEV_NOT_NEEDED`.
- Levererat: **Batch 0.12** — inga moln inomhus. Molnnätet ritades först
  i varje scen, utan djupskrivning, och syntes därför inomhus i varje
  springa mellan vägg och tak: klotmoln inne i ridhuset och stallgången.
  `s3RitaMoln(k, inne)` i `src/scen3d.js` är nu EN funktion för båda
  ritvägarna (ritten och till fots i `src/varld3d.js`) och ritar bara ute.
  Himlens gradient ritas som förut, så fönster och portar visar himmel.
  - **Prov** (`tools/kameratest.mjs`, riktiga bildrutor): molnnätet ritas
    8 av 8 bildrutor på gården, 0 i stallet, 0 i ridhuset till fots och 0
    i sadeln i ridhuset; kontrollmätning på ett direkt anrop.
  - **INTE gjort, redovisat:** planens «flytta släpvagnsrekvisitan».
    Hästtransportens läge (`src/site.js`, `ANL` rekvisita, `pos:[133,125]`)
    nämns inte i `SITEPLAN.md` eller något `KORT.md`, och det finns inget
    belagt läge att flytta den till. Att flytta den för en jämförelsebilds
    skull bryter mot byggnadsregel 10. Den står kvar; beslutet är Tobias.
  - **Paritet:** ingen Roblox-ändring. Roblox har inget motsvarande
    molnnät i koden (läst `roblox/buildings`, `roblox/src`, `roblox/game`).
  - **Visuellt:** varje innebild ändras (molnen är borta). Skärmdumps-
    paketet behöver ses om medvetet.
  `JEV_DECISION: JEV_NOT_NEEDED`.
- Levererat: **Batch 0.10** — E1 (ordval och pronomen). Texterna ligger i
  den delade språkkatalogen `src/spel/sprak.js`; `roblox/game/UBRFSprak.luau`
  och `UBRFSkotsel.luau` är omgenererade ur den (`tools/exportera-spel.js`),
  så båda plattformarna har samma ord i samma commit.
  - **Ordval:** «mittlinjen» → «medellinjen» (17 rader), «ett halt» →
    «en halt» (3 rader).
  - **Pronomen:** 63 katalograder kallade en ospecificerad häst «hon» —
    alltså även varje valack. De säger nu «hästen» / «din häst» (en:
    «your horse»). Texter om en NAMNGIVEN häst behåller mekanismen som
    redan fanns (`harledPronomen`, `hastPron`): han/hon ur hästens egen
    beskrivning, namnet när källan saknas. Samma genomgång i webbens egna
    rader (`humor.js`, `efter.js`, `moment.js`, `intro.js`, `scenes.js`,
    `sysslor.js`, 22 rader).
  - **Kvarlevor från före 2026-10-04:** «Du hittade något» → «Stallet
    hittade något» (stallet gör visitationen), «Lös det själv och sadla» →
    «…och rid ändå», och hästbytets «börja om med boxen, sadeln och
    skötseln» → «stallet gör den nya hästen redo».
  - **Spärr:** `tools/sprakgrind.mjs` steg 7 nekar «mittlinje», «ett halt»
    och könat pronomen i katalogens strängar på båda språken. Ingen
    undantagslista behövdes. Falsifierad: `--muter-ordval` blir röd.
  - **Prov som uppdaterats:** sju prov citerade de gamla lydelserna
    ordagrant (fem Luau-specar, `simplifytest`, `stegkorttest`,
    `ridpaneltest`). Citaten är bytta till de nya texterna; inga krav är
    ändrade. `roblox/tests/kor.sh` grön lokalt (luau hämtad som i CI).
  - **INTE gjort, kräver beslut:** gruppnamnet «Ledlektion» och ordlistan
    bakom «?»-knappen (ny yta på båda plattformarna, innehåll att
    godkänna).
  **Beslutsspärr (acceptans, inte bygg):** Tobias granskar ordvalen. De är
  ett förslag, skrivna i egna meningar — särskilt valet att säga «hästen»
  i stället för att lägga in hästens namn i varje rad.
  `JEV_DECISION: JEV_NOT_NEEDED`.
- Levererat: **Batch 0.11** — E2 (avsittning bara från halt), **båda
  plattformarna i samma leverans**. Före batchen satt SITT AV av i vilken
  fart som helst — uppmätt galopp 5,76 m/s på webben, och Roblox klient
  hade samma väg (`begarAvsittning` direkt ur knappen).
  - **Regeln, samma på båda ytorna:** står hästen (gångart halt och högst
    0,05 m/s) sker avsittningen direkt, som förut. Rör hon sig blir trycket
    en BEGÄRAN: stallet tar ner henne genom de nedåtgående steg som redan
    finns, en rad säger «Vi stannar först. Du sitter av när hästen står
    still.», och avsittningen sker när hon står. Efter 6 s sitter spelaren
    av ändå (nödutgång). Ett andra tryck startar inte om klockan och
    sitter inte av i förtid; ett DRIV från spelaren tar henne inte upp
    igen; stallets broms besvarar inget lektionskort och räknas inte som
    spelarens hjälp.
  - **Webb:** regeln i `src/riding/avsittning.js` (ren, tre funktioner);
    `ridAvsittning`/`ridAvsittSteg`/`ridAvsittningNu` i `src/game.js`;
    nedtagningen är samma halvhaltsförlopp som BROMS/S. Pekknappen
    SITT AV går samma väg (`data-tap="KeyE"`).
  - **Roblox:** samma tre funktioner i `roblox/src/client/Avsittning.luau`;
    `init.client.luau` låter `E`, styrkorset ned och pekytans SITT AV gå
    genom `onskarAvsittning`, och bildrutans steg ger ridtrappans egna
    BROMS-impulser genom `Input`s spärr (ryggar hon: ett DRIV upp till
    halt, aldrig ett BROMS till). `UgnetaController.sakerhetsrad` går före
    allt annat hon säger. **Servern är orörd** — `HorseService.dismount`
    måste kunna sätta av vid frånkoppling och städning oavsett fart.
  - **Delade tal:** `RID_KANON.AVSITTNING` (webb) → exporteras som
    `RidKanon.AVSITTNING`; Roblox egna tal i `Config.AVSITTNING`, och
    specen faller om de glider isär. Ny språknyckel `avsittning.bromsar`
    (sv/en) i den delade katalogen.
  - **Mätt (webb, `tools/avsittningtest.mjs`):** skritt → halt 1,30 s,
    trav → halt 2,65 s, galopp → halt 3,85–4,00 s; hon står (0,02 m/s)
    när ritten lämnas. Falsifierad: `--muter-halt`, `--muter-nod`,
    `--muter-omstart` blir röda, och kontrollmätningen med den gamla
    regeln sitter av i 5,76 m/s.
  - **Mätt (Roblox-bänken, `klient-sittav-halt.spec`):** galopp → halt
    2,27 s i tre BROMS-steg, `DismountRequest` först vid 0,04 m/s; ur
    ryggning ett DRIV; nödutgången vid 6,03 s. Kontrollmätning med den
    gamla regeln: `DismountRequest` vid 5,73 m/s.
  - **Avvikelse mot arbetsordern:** nödutgången är 6 s, inte 5. Mätningen
    visade ett fall på 5,20–5,35 s (trav, drivande hjälp given strax före
    SITT AV: modellen tappar aldrig bort en hjälp, så hästen fullföljer
    övergången upp till galopp innan stallet tar ner henne). Med 5 s
    löste nödutgången ut vid 0,37 m/s i just det fallet.
  - **Ändrat prov:** ett fall i `klient-ridhandlingar.spec` satt av i
    skritt och väntade sig avsittning i samma tryck. Kravet på vad som ska
    vara rivet efteråt är oförändrat; fallet stegar nu fram till halten.
  - **Känd begränsning, lika på båda ytorna:** ett pågående lektionsförsök
    bedöms som vanligt under de sekunder stallet bromsar och avbryts först
    vid själva avsittningen. En halt som stallet rider kan alltså i
    princip räknas som ryttarens i en haltövning. I Roblox bedöms försöken
    av servern, som den här batchen inte rör; därför är webben lämnad
    likadan i stället för att bli ensam strängare. Föreslagen följd:
    servern får veta att avsittning är begärd och avbryter försöket då.
  - **Inte verifierbart härifrån:** Roblox-delen är stubbad Luau-evidens.
    Att servern godtar BROMS-stegen i klientens takt, att nedtagningen
    känns rätt och att pekknappen beter sig på en riktig enhet är ett
    Studio-prov — NOT TESTED. På webben mäts nödutgången i regeln (30, 60
    och 120 bilder/s) men inte hela vägen i webbläsaren: inget prov får
    där en häst att vägra halt i sex sekunder.
  `JEV_DECISION: JEV_NOT_NEEDED`.
- Levererat: **Batch 0.15** — G8 (lektionshandledningens sammanfattning
  rättad). `references/education/srf-ridning-lektionshandledning.md`
  påstod att Drive-filen `1.pdf` var 2026 års uppdaterade upplaga och gav
  stöd för lektionens upplägg och säkerhet. Alla 32 sidor är lästa som
  bilder: det är «Ridning – lektionshandledning, dressyr» av Bo Tibblin,
  © 2005 Svenska Ridsportförbundet (tryckort s. 4), ett övningshäfte för
  instruktören. Det har **inget** om lektionens upplägg, uppsittning,
  avsittning, uppvärmning, hjälm, avstånd eller lättridning — filen säger
  nu det uttryckligen, sida för sida, och bär i stället de fakta häftet
  faktiskt innehåller (volter, serpentin, galoppfattning, halvhalt,
  övergångar, skänkelvikning), med sidhänvisning och egna ord. UBRF:s
  eget lektionsformat är märkt `[REFERENCE GAP]`. PDF:en förblir
  `[DRIVE-ONLY]`: s. 4 förbjuder kopiering utan förbundets medgivande.
  Tryckorten och s. 9 är kontrollerade två gånger, oberoende; övriga
  sidor en gång. Ingen kod, inget spelbeteende ändrat.
  `JEV_DECISION: JEV_NOT_NEEDED`.
- Levererat: **Batch 0.14** — G2, så långt det går utan Tobias: ett
  **utkast** till samtyckesförfrågan till klubben,
  `references/licenses/SAMTYCKE-FORFRAGAN-UTKAST.md`. Sex frågor som kan
  besvaras var för sig (fotografera/mäta, igenkännbar återgivning,
  sponsorskyltar, klubbmärket, hästarna, ljud), tre utfästelser (inga
  personer, inga barnröster, fotona publiceras inte), hur svaret ska
  sparas, och en tabell över vilka batcher som väntar på vilket svar.
  **Ingenting är skickat.** Fem fält är lämnade åt Tobias (mottagare,
  hur spelet sprids, betalning/reklam, privatägda hästar, kontaktväg).
  Inget i spelet eller referensbiblioteket är ändrat i väntan på svaret.
  `JEV_DECISION: JEV_NOT_NEEDED`.
- Levererat: **Batch 0.13** — G1 (Drive-materialet in i
  referensbiblioteket), den del som inte kräver samtycke.
  - **Manifest för allt:** `references/DRIVE-MANIFEST-2026-11-26.tsv` har en
    rad per fil i Drive-mappen — 211 foton, 24 filmer, 64 övriga — med
    Drive-id, sha256 för originalet, byggnad och zon, om personer,
    registreringsskyltar eller läsbara personnamn syns, status och
    repo-filens sökväg och sha256.
  - **92 foton migrerade** som JPEG-derivat (2048 px, kvalitet 85,
    EXIF/XMP borttagna, 52,6 MB) till `buildings/ridhus/drive-2026-11-26/`
    (26), `buildings/stall/drive-2026-11-26/` (60) och
    `omnejd/drive-2026-11-26/` (6). 93 foton låg redan i repot. 185 av 211
    har därmed en repo-motsvarighet.
  - **26 foton och alla 24 filmer är kvar som `[DRIVE-ONLY]`** tills
    samtycket finns: 10 foton med en person, 11 med registreringsskylt, 5
    med läsbara personnamn.
  - **Granskat för hand:** alla 92 på kontaktkartor, med utsnitt i full
    upplösning av bilar, whiteboard, boxskyltar och anslag. Fem bilder som
    maskinläsningen släppt igenom hölls tillbaka — whiteboarden i
    teorisalen bär ett lägerschema med förnamn, och ett anslag en
    kontaktlista. Gränsen: varje skylt och papper är inte läst i full
    upplösning.
  - **Ny grind:** `tools/kolla-referenser.py` (i CI). `CHECKSUMS.sha256`
    hänvisade till verktyget utan att det fanns, och åtta bilder under
    `references/omnejd/` stod aldrig i listan; den täcker nu alla 432
    mediafiler. Grinden faller också om en `IN_REPO`-rad pekar fel, om ett
    foto med person, skylt eller namn fått ett derivat, eller om ett
    derivat bär EXIF. Falsifierad med sex manipulerade kopior.
  - **Supabase:** raderna står som förslag i
    `references/manifest/reference_assets-2026-11-26.sql`. **Inte körd**,
    och med avsikt utanför `supabase/migrations/`.
  - **Ingenting är ändrat i Drive.**
  - **Avvikelser mot arbetsordern:** planen sade 12 felsorterade foton;
    med definitionen «Drive-mappen säger en byggnad, bilden visar en annan»
    är de sex. Planen räknade med upp till ~100 migrerade bilder; det blev
    92. `Ridhuset/IMG_0098.HEIC` gick inte att hämta som original men
    finns redan i repot.
  - **Noterat, inte ändrat:** 28 av de tidigare migrerade bilderna visar en
    person och 4 en registreringsskylt; `stall-inne-07-spolspiltan.jpg`
    ligger upp och ner. Båda står i `references/DRIVE-SOURCE-INDEX.md`.
  - **Inte verifierat:** bildernas innehållsbeskrivningar («visar:») är
    maskinlästa och på engelska; byggnad och zon är min läsning av bilden.
  `JEV_DECISION: JEV_NOT_NEEDED`.
- Levererat: **Batch 1.1** (delvis) — byggnadskorten rättade mot foton som
  migrerades i Batch 0.13. Bara det bilderna belägger; **ingen kod är
  ändrad**, och varje ställe där bygget nu avviker från kortet är utskrivet.
  - **Ridhuskortet:** fasadraderna «Långsida N/S, Gavel Ö» (alla
    `[saknas foto]`, med väderstreck som inte stämde med SITEPLAN) är
    ersatta. Långsidan mot grusvägen är fylld ur fem närbilder. Tre
    uppgifter rättas: den svarta listen går **inte** runt huset; dörrarna
    under entrétaket är svarta, inte vita; raden höga fönster sitter på
    gårdssidan, inte på skyltsidan. **Takfoten är mätt till 5,5 m
    (5,2–5,9)** mot en dörr i samma väggplan — byggt värde är 6,2 m.
  - **Stallkortet:** östra långsidan var `[saknas foto]` och byggd som
    spegling av den västra. Tio närbilder visar en gavlad utbyggnad med hög
    grå pardörr och ett fönsterband under takfoten. Utbyggnadens läge
    längs huset förblir `[REFERENCE GAP]`.
  - **Stallets INTERIOR-MATRIS, taket:** raden «tvärbalkar + snedstag +
    nockbalk» är rättad. Tre bilder (varav den raden själv hänvisade till)
    visar lutande limträsparrar och en lanternin i nocken.
  - **SITEPLAN:** underlagstabellens rader för de berörda fasaderna.
  - **Avvikelser mot bygget som korten nu säger ut** (att rätta i 1.6, 3.3
    och 3.4, inte här): svart list runt hela ridhuset, tvärbalkar i
    stalltaket, speglad östfasad på stallet, takfot 6,2 m.
  - **Inte gjort:** bokstaven H:s bild i ridhuset (ingen av de migrerade
    bilderna visar skylten läsbart), ridhusets INTERIOR-MATRIS, stallets
    södra gavel (underlaget är filmer, som är `[DRIVE-ONLY]`), och
    interiörerna i klubbdelarna. Alla 92 bilder är sedda på kontaktkartor;
    15 är öppnade var för sig för korten.
  - **Min läsning, inte bekräftad:** att «hagsidan» är den östra följer av
    SITEPLAN; mätningen av takfoten vilar på ett antaget dörrblad på 2,05 m.
  Kontroller: `kolla-nyckelbilder.py`, `kolla-dorrfarg.py`,
  `kolla-referenser.py` gröna. `JEV_DECISION: JEV_NOT_NEEDED`.
- Levererat: **Batch 1.2, kodhalvan** — strömbrytaren och bildrutemätaren.
  Enhetsmätningen (Tobias iPad och iPhone) och valet av lägsta stödda
  enhet är INTE gjorda; de är batchens andra halva och kräver beslut.
  - **`?realism=1`** — strömbrytaren för allt Fas 1 ska bygga. AV som
    standard. I den här batchen läser ingenting den: provet faller om någon
    annan källfil än `src/bildmatare.js` nämner `REALISM`.
  - **`?fps=1`** — bildrutemätaren: bilder per sekund över de senaste 60
    rutorna, sämsta rutan i millisekunder, och hur många rutor som slog i
    spelets dt-tak på 0,05 s (det tak som fällde FXAA-försöket i 0.1).
    Syns bara när den är påslagen och tar inga tryck från spelet.
  - **Spelet är orört:** spelloopen har fått EN rad, som lämnar över
    bildrutans längd; `dt` räknas som förut. `tools/bildmataretest.mjs`
    (nytt i CI) mäter det statiskt, räknar mätarens tal i regeln och
    öppnar spelet med och utan parametrarna. Falsifierad: `--muter-pa`,
    `--muter-synlig`, `--muter-klipp` blir röda. Hela ridsviten går också
    med brytaren på: `UBRF_FRAGA='?realism=1&fps=1' node tools/ridtest.mjs`.
  - **Paritet:** ren webbteknik för mätning och jämförelse; ingen
    spelregel, ingen text och inget spelaren ser utan att be om det. Ingen
    Roblox-motsvarighet behövs för ett mätverktyg, men varje senare batch
    som låter brytaren ändra bilden behöver det undantag planen beskriver.
  - **Ett tal ur provet, inte en mätning:** den huvudlösa provwebbläsaren
    här ritar ~7 bilder/s med mjukvarurendering. Det säger ingenting om en
    riktig enhet.
  `JEV_DECISION: JEV_NOT_NEEDED`.
- Levererat: **Batch 1.1, resten** — interiörerna och bokstaven H. Bara
  dokument; **ingen kod är ändrad**.
  - **H är en häst, inte ett hus.** Ridhuskortet hade «H = hus» som
    `[antagande]`. `ridhus-inne-30-sargen-vid-h.jpg`, som redan låg i
    repot, visar skylten på nära håll: svart «H» och intill den en grå häst
    i profil. Bilden sitter till höger om bokstaven sedd inifrån banan.
    `src/data.js` har kvar `bild:"hus"` — delad kanondata, att rätta på
    båda plattformarna i samma leverans (planens Batch 2.3).
  - **Stallets klubb- och servicedel:** nytt avsnitt i stallkortet som
    inventerar sju rum ur 28 bilder (sadelkammaren, lektionssalen,
    uppehållsrummet, besökshörnan, låneutrustningen, toaletterna,
    servicepassagen). Matrisens rad «Rummens inredning» är inte längre
    `[REFERENCE GAP]`; rummens läge i planen är det fortfarande.
  - **Ridhusets klubbdel, läktare och C-ände:** nytt avsnitt i ridhuskortet
    som inventerar sexton bilder.
  - **Boxgångarna:** namnskyltarna på boxfronterna, storsäckarna i gången
    och de vita rören i takhöjd är tillagda.
  - **Gränser:** det här är inventeringar av vad som syns, inte en
    avstämning rad för rad mot `INTERIOR-MATRIS.md` — ridhusets matris
    (750 rader) är inte genomgången. Färger är namngivna, inte mätta.
    Skyltar jag inte själv läst i bilden är märkta som maskinlästa.
    Bilderna är sedda på kontaktkartor; H-skylten och en boxskylt är
    öppnade i full upplösning.
  - En bruten tabell i stallets matris (min egen rättelse i förra halvan
    hade hamnat mitt i tabellen) är lagad.
  `JEV_DECISION: JEV_NOT_NEEDED`.
- Levererat: **Batch 1.6 (webb, bakom strömbrytaren)** — stallgångens tak
  efter kortet. **Standardutseendet är orört.**
  - **Med `?realism=1`:** lutande limträsparrar som följer takfallet, en
    lanternin längs nocken med två ljusa glasband, takskivor som slutar vid
    lanterninen. Inga vågräta tvärbalkar, ingen nockbalk, inga takfönster
    i fallet. Allt i `v3dStall`, `src/varld3d.js`.
  - **Utan brytaren:** exakt samma bygganrop i samma ordning som förut.
    Mätt: stallscenens fingeravtryck (alla 1 286 lådor och cylindrar, mått,
    färg och läge) är `fb5652bdf25b3fac` både före och efter ändringen.
  - **Prov:** `tools/stalltaktest.mjs` (nytt i CI) lyssnar på varje del som
    byggs. Av-läget har den gamla stommen; på-läget har 20 sparrar per
    takfall med 3,5 m delning, lutade 11,3° åt var sitt håll, och en
    lanternin; allt under takfoten är detsamma i båda lägena.
    Falsifierat: `--muter-lacka` (brytaren läcker in i standardvägen) och
    `--muter-balk` (tvärbalkarna byggs ändå) blir röda.
  - `tools/bildmataretest.mjs` krävde att ingen fil läste brytaren. Det
    kravet är nu en uttrycklig lista med `src/varld3d.js`, och filen får
    läsa den på en enda rad.
  - **Bild:** `audits/bilder/stalltak-1.6-av-pa-foto.jpg`
    (i det privata repot `Carneteg/ubrf-referenser`) — av, på och
    `stall-inne-05` sida vid sida från kamera STALL-GANG-A:s läge.
  - **Tre tal är `[antagande]`:** sparrarnas delning (en per boxmodul),
    deras tvärsnitt (0,14 × 0,42 m) och lanterninens mått (1,6 m bred,
    0,45 m glas). Ingen bild ger ett mått.
  - **Det jag ser i bilden och inte har löst:** sparrarna läser bredare och
    ljusare än på fotot. Tonen är den mätta; delningen och tvärsnittet är
    gissade. Samma iakttagelse står redan som öppen punkt 1 i stallets
    `INTERIOR-MATRIS.md`.
  - **Paritet:** Roblox bygger samma gamla stomme (`Anlaggningen.luau`)
    och är **inte** rättad. Med brytaren av ser plattformarna likadana ut.
    När brytaren blir standard ska Roblox rättas i samma leverans.
  - **Inte gjort:** valvfönstren per box (planens andra halva av 1.6) —
    ordern gällde taket.
  `JEV_DECISION: JEV_NOT_NEEDED`.
- Levererat: **Batch 2.3, delen H** — bilden vid bokstaven H är en häst,
  på **båda plattformarna i samma leverans**. Det enda ur 2.3 som går att
  bygga utan att ridhallen byts ut (2.2), och den enda ändringen i den här
  omgången som syns utan strömbrytaren.
  - **Före:** `src/data.js` hade `bild:"hus"` vid H, märkt `[antagande]`.
  - **Belägg:** `references/buildings/ridhus/ridhus-inne-30-sargen-vid-h.jpg`
    (låg redan i repot) visar skylten: svart «H» och intill den en grå
    häst i profil. Samma par i `ridhus-inne-28` och `drive-2026-11-26/IMG_0274`.
  - **Webb:** `bild:"hast"`, `bildKalla:"foto"` i `src/data.js`; en ny
    ritning `case"hast"` i `s3BokstavsBild` (`src/scen3d.js`) — grå häst i
    profil, vänd åt vänster som på skylten.
  - **Roblox:** `roblox/buildings/UBRFKomplex.luau` genererad om ur samma
    lista (`tools/exportera-geometri.js`); skyltens attribut `Bild` blir
    `hast`. Roblox ritar ingen bild på skylten i dag, varken före eller
    efter — det är en skillnad som fanns redan och inte rörs här.
    `roblox/game/UBRFBuild.luau` omräknad.
  - **Prov:** `tools/dressyrbokstavertest.mjs` kräver nu att H är en häst
    ur foto, att ingen bokstav har kvar «hus», att varje bild i listan har
    en ritning, och att Roblox-exporten säger samma sak.
  - **Inte ändrat:** skyltens SIDA. Vid H sitter bilden till höger om
    bokstaven sedd inifrån banan; spelet lägger alla bilder till vänster.
    Det är belagt för H men inte kontrollerat för de andra, och en flytt
    av en enda skylt hade gjort raden ojämn. Sju bokstäver har kvar
    antagna bilder (A, K, V, E, S, P, R).
  - Ritningen är min, gjord för att läsas på håll. Den är inte bedömd av
    någon.
  `JEV_DECISION: JEV_NOT_NEEDED`.
- Levererat: **Batch 1.3** — bildtexturernas väg in i enfilsbygget.
  **Bara röret: ingen yta i spelet byter utseende, och ingen bildfil är
  incheckad.**
  - **Produktbeslut, Tobias 2026-11-26:** (1) webbygget FÅR innehålla
    bildfiler, inbäddade i den enda HTML-filen och fortfarande utan
    nätverk vid körning; (2) den byggda filen får vara högst **4 MB** och
    bygget ska bli rött annars — taket prövas om efter mätningen på riktig
    iPad och iPhone; (3) **bara röret nu**: stallgångens fem material
    (Batch 1.4) väntar på klubbens svar, och brevutkastet ändras inte.
  - **Bygget** (`tools/build.py`): varje fil i `assets/textures/` (JPEG,
    PNG, WebP) bakas in i `window.TEXTUR_DATA`. Bygget AVBRYTS och skriver
    ingen fil när filen går över 4 MB, när en textur inte har sidor som är
    tvåpotenser, när en enskild textur är över 256 kB `[antagande]`, eller
    när en textur saknar rad i `assets/textures/KALLOR.tsv`. En ruta ur
    ett UBRF-foto kräver klubbens sparade svar
    (`references/licenses/SAMTYCKE-UBRF-<datum>.md`); utkastet räknas inte.
    Beslutet «bara röret nu» är alltså en kontroll i bygget, inte en
    minnesregel.
  - **Motorn** (`src/gl.js`): `GL.bildTextur(namn, reserv, upprepa)` ger
    genast en textur med den målade reserven och lägger in bilden i samma
    texturobjekt när den är avkodad. Okänt namn eller trasig bild →
    reserven står kvar. Ingen av de 21 `glCanvasTex`-anropen är utbytt.
  - **Avvikelse från arbetsordern, redovisad:** manifestet skrivs ALLTID,
    också tomt (`window.TEXTUR_DATA={}`, 40 byte). Ordern sade att en tom
    mapp inte skulle lägga till något. Skälet: den byggda filen måste veta
    att den är byggd, annars hade ett okänt texturnamn fått motorn att
    fråga nätet — tvärt emot regeln om inget nätverk.
  - **Storlek:** `dist/ridskolan.html` 1 745 078 → 1 748 111 byte (41 % av
    taket). Ökningen är motorkoden och det tomma manifestet.
  - **Prov:** `tools/testa-texturbygge.py` (23 mätningar; falsifierat med
    `--muter-tak` och `--muter-kalla`) och `tools/texturtest.mjs` (12
    mätningar i webbläsare: reserven direkt, bilden rättvänd i samma
    objekt, okänt och trasigt, aldrig nätet i byggd fil, obyggd version
    läser `assets/textures/`; falsifierat med `--muter-vand` och
    `--muter-reserv`). Båda i `grindar.yml` och inventariet.
  - **Paritet:** ren webbrendering och inget levererat ändras — båda
    plattformarna ser ut som före. Inga Roblox-filer rörda. Ett
    plattformsundantag behövs först när en yta byter utseende (1.4).
  - **Inte verifierbart härifrån:** avkodningstid och minne på en riktig
    telefon. 4 MB och 256 kB är `[antagande]` tills Batch 1.2:s mätning
    på Tobias egna enheter är gjord.
  - Status `READY_FOR_REVIEW`. `JEV_DECISION: JEV_NOT_NEEDED`.
- Levererat: **Batch 1.5 (webb, bakom strömbrytaren)** — linjär färg,
  neutral ton och neutralt omgivningsljus. **Utan `?realism=1` är
  ingenting ändrat.**
  - **Beslut, Tobias 2026-11-27:** «Resten av Fas 1 bakom brytaren».
    Mulet ljus och mjuka figurer får PROVAS bakom `?realism=1`; om de ska
    bli standard avgörs i jämförelsen sida vid sida (Batch 1.10).
  - **Motorn** (`src/gl.js`): en ljusförinställning med `linjar:true` får
    sin belysning räknad i linjärt ljus (`uLinjar`): ytfärgen avkodas,
    ljuset läggs på, resultatet kodas tillbaka. Utan fältet går skuggaren
    samma väg som förut. `gl.js` läser inte brytaren.
  - **Ljuset** (`src/ljus.js`): tre provförinställningar — `realUte`
    (mulet), `realStall`, `realInne` — utan höjd mättnad, utan extra
    exponering och med grått i stället för grönt återsken. `ljusFor`
    väljer dem bara med brytaren på. De fyra gamla är orörda. Alla tal
    `[antagande]`.
  - **Stallet** (`src/varld3d.js`): handkompensationerna mot det gamla
    ljuset (`LYFT`, `PANELLYFT`, golvets dämpning) kopplas förbi med
    brytaren på. Golvet delas då bara med texturens egen medelton
    (uppmätt: marksten 0,592/0,577/0,547, spån 0,826/0,774/0,629).
  - **Mätt på skärmdump från `STALL-GANG-A` med brytaren på**, mot kortets
    färger: markstenen 133/122/103 (kort 134/125/108), spånremsan
    171/151/118 (167/150/121), boxpanelen 64/67/69 (69/74/79), ramen
    166/163/158 (154/155/147), takplåten 111/112/109 (112/113/110).
    Limträet 150/125/106 mot 173/138/112 och väggen 177/164/154 mot
    193/192/195 ligger för mörkt — väntar på innerljuset (1.7).
    **Utan brytaren** ligger boxpanelen på 101/104/101 mot kortets
    69/74/79: provljuset träffar alltså kortet bättre utan någon
    handjustering.
  - **Bevis för «oförändrat utan brytare»:** `tools/linjartest.mjs`
    (fryst avtryck av de fyra gamla förinställningarna, `uLinjar` = 0 i
    alla scener); `tools/stalltaktest.mjs` har kvar fingeravtrycket
    `fb5652bdf25b3fac`. Samma tre kameror renderade på commiten före och
    efter: medelavvikelsen före↔efter (0,0026 / 0,0023 / 0,0039) ligger
    inom bruset mellan två körningar av SAMMA bygge (0,0032 / 0,0021 /
    0,0039), och bildernas medelfärg är lika på 0,1 enheter när.
    **Renderingen är inte reproducerbar pixel för pixel** — slumpade
    texturer och animation — så en exakt pixeljämförelse går inte att göra.
  - **Prov:** `tools/linjartest.mjs` — 15 mätningar; räkningen i båda
    lägena stämmer exakt mot det handräknade (184/156/211 som förut,
    200/189/217 linjärt). Falsifierat: `--muter-lacka` 3 FEL,
    `--muter-kodning` 1 FEL.
  - **Två befintliga prov är ändrade, medvetet:**
    `tools/bildmataretest.mjs` — regeln «en fil, en rad» är nu en
    uttrycklig lista av filer och rader (`src/ljus.js`: `REALLJUS`;
    `src/varld3d.js`: `V3DREAL`, `REALTAK`).
    `tools/stalltaktest.mjs` del 3 — jämför FORMEN under takfoten (typ,
    mått, läge) och kräver att bara boxpanelen bytt färg, i stället för
    att kräva identisk färg överallt.
  - **Med brytaren på är ridhuset och gården halvfärdiga:** de får
    provljuset men har kvar sina handkompensationer. Bara stallgången är
    milstolpen.
  - **Paritet:** webb bakom brytaren; inget levererat skiljer
    plattformarna åt. Inga Roblox-filer rörda.
  - **Inte verifierbart härifrån:** om det ser rätt ut. Det är Tobias
    bedömning, i jämförelsen efter Batch 1.7.
  - Status `READY_FOR_REVIEW`. `JEV_DECISION: JEV_NOT_NEEDED`.
- Levererat: **Batch 1.8 (webb, bakom strömbrytaren)** — mjuka figurer,
  och hela hästar i de närmaste boxarna. **Utan `?realism=1` är ingenting
  ändrat.**
  - **Formspråket** (`src/ljus.js`): `STIL` är «svept» med brytaren på,
    annars «kloss» som förut. Hästen, ryttaren och figurerna hade redan
    en svept form — ingen ny geometri är byggd.
  - **Boxhästarna** (`src/varld3d.js`): de sex bebodda boxar som ligger
    närmast spelaren visar en HEL stående häst (`s3RitaHast`, pose
    «halt») i stället för det lösa huvudet. Boxar längre bort behåller
    huvudet. VILKA boxar som har en häst avgörs av samma villkor som
    förut; bara formen byts. Hästen står vänd mot gången med mitten
    1,35 m från bakre väggen — 2,39–3,04 m från fronten, så att mulen
    också ryms innanför. Sex åt gången och 1,35 m är `[antagande]`.
  - **Skuggan under figuren:** den svepta figuren kastade en projicerad
    skugga per kroppsdel, som överlappade till en fläckig klump under
    fötterna. Med brytaren på får den samma mjuka fläck som klossfiguren.
    Det syntes först när formspråket byttes.
  - **Utgår ur planen:** «släpp mättnadsförstärkningen på pälsar». Någon
    sådan finns inte; pälsen följer den neutrala efterbehandlingen i 1.5.
  - **Inte gjort:** hela hästar i varje box (beslutet om svaga enheter,
    Batch 4.2), vilobeteenden, variation i hur hästarna står.
  - **Prov:** `tools/boxhasttest.mjs` — 15 mätningar: av → 33 huvuden,
    inga hela hästar, «kloss»; på → sex hela hästar i de närmaste
    boxarna, 27 huvuden i de övriga, aldrig båda i samma box, varje häst
    innanför sin box och samma häst som boxen hade; 30 m längre in är det
    sex ANDRA boxar. Falsifierat: `--muter-lacka` 2 FEL, `--muter-dubbel`
    1 FEL. `tools/stalltaktest.mjs` har kvar fingeravtrycket
    `fb5652bdf25b3fac`.
  - **Paritet:** webb bakom brytaren; inget levererat skiljer
    plattformarna åt. Inga Roblox-filer rörda.
  - **Inte verifierbart härifrån:** kostnaden för sex hela hästar på en
    telefon, och om hästarna ser rätt ut. Det senare är Tobias bedömning.
  - Status `READY_FOR_REVIEW`. `JEV_DECISION: JEV_NOT_NEEDED`.
- Levererat: **Batch 1.7 (webb, bakom strömbrytaren)** — innerljus i
  stallgången. **Utan `?realism=1` räknas ingen karta och ingen läses.**
  - **Ljuskällorna** (`src/varld3d.js`, `v3dStallLampor`): EN funktion
    ger pendlarnas och lanterninens lägen. `v3dStall` ritar armaturerna
    ur den och ljuskartan räknas ur den — de kan inte glida isär.
    `src/site.js` är orörd, så ingenting exporteras om till Roblox.
  - **Ljuskartan** (`v3dStallLjuskarta`): 64×256 texlar över stallets
    planyta, ljusnivån vid golvet och i brösthöjd, räknad när stallet
    byggs. 26 pendlar och lanterninen bidrar efter avstånd och
    infallsvinkel, plus en jämn grundnivå. 1,0 är medelnivån på gångens
    golv. Räknetid på den här maskinen: 29–46 ms.
  - **Motorn** (`src/gl.js`): skuggaren skalar scenens ljus med kartan
    efter var ytan ligger. Det gäller allt som ritas i stallet — också
    hästar och figurer. Pendelskärmarna ritas som lysande ytor.
  - **Uppmätt i kartan:** rakt under en pendel 1,05, mitt emellan två
    1,01, i brösthöjd under pendeln 1,48, i en boxes bakre hörn 0,55.
  - **Avvikelse från planen, sagd i förväg i arbetsordern:** kartan
    räknas vid start i webbläsaren och läses per bildpunkt — inte bakad i
    byggsteget och inte per hörn med uppdelade ytor.
  - **Förenklingar, sagda rakt ut:** boxarnas skiljeväggar skuggar inte.
    Klubbdelen norr om den genomgående väggen har inga belagda
    armaturlägen och får en jämn nivå `[REFERENCE GAP]`. Alla styrkor är
    `[antagande]`.
  - **Känd brist som syns i bilden:** ytterväggarna blir mörka (138/126/117
    mot kortets 193/192/195). Kortet säger ett fönster per box längs båda
    långsidorna, men de är inte byggda på insidan (Batch 3.2). Ljus från
    en källa som inte syns har jag inte lagt in.
  - **Prov:** `tools/ljuskartatest.mjs` — 20 mätningar: av → ingen karta;
    på → två räkningar ger samma byte, ljusare under en pendel än
    emellan, gången ljusare än boxens hörn, avtagande ut mot ytterväggen,
    bara grundnivån bakom den genomgående väggen, de 26 pendlar som
    ljussätter är de 26 som ritas, och samma yta RITAS 1,94 gånger
    ljusare under pendeln än i hörnet mot kartans 1,91. Falsifierat:
    `--muter-lacka` 2 FEL, `--muter-lampa` 1 FEL.
    `tools/stalltaktest.mjs` har kvar fingeravtrycket `fb5652bdf25b3fac`.
  - **Underlaget till Batch 1.10:**
    `audits/bilder/fas1-stallgangen-av-pa-foto.jpg`
    (i det privata repot `Carneteg/ubrf-referenser`) — i dag, provet och
    fotot sida vid sida från `STALL-GANG-A`. Bildrutetakt på den här
    maskinen (mjukvarurendering, säger inget om en telefon): 6,3 bilder/s
    utan brytaren, 5,7 med.
  - **Min läsning av bilden, inte en bedömning:** provet är neutralare,
    hästarna står hela i boxarna och figurerna är mjuka — men det är
    fortfarande långt från fotot. Golvet är ljusare och varmare än
    fotots mörka marksten, boxfronterna saknar fotots dörrparti (rättat
    2026-11-28: de vågräta rören stämmer, se Batch 1.4), och alla ytor är målade, inte fotograferade (1.4 väntar på
    klubben). **Om det övertygar avgör Tobias.**
  - **Paritet:** webb bakom brytaren; inget levererat skiljer
    plattformarna åt. Inga Roblox-filer rörda.
  - Status `READY_FOR_REVIEW`. `JEV_DECISION: JEV_NOT_NEEDED`.
- **Rättelse 2026-11-27 — två skuggare i stället för en** (efter rött
  `ridning` på `09e87bc`, run 45944571668: `lektion-e2e-test`, «fram till
  X i skritt», hästen hann inte fram på 60 s).
  - **Orsak, mätt:** Batch 1.5 och 1.7 lade sina tillägg i den enda
    skuggaren, bakom `if(uLinjar…)` och `if(uLjuskartaPa…)`.
    Mjukvarurenderaren räknar ändå båda grenarna. Bildrutetakt UTAN
    brytare, samma maskin, två mätningar var: före provarbetet
    (`2ac2942`) 12,8/12,9 i ridhuset och 8,9/8,4 i stallet; på `09e87bc`
    9,0/9,0 och 7,3/6,0 — **ungefär 30 % långsammare i ridhuset.**
    Påståendet «utan brytaren är ingenting ändrat» i posterna för 1.5,
    1.8 och 1.7 var alltså sant för UTSEENDET men inte för HASTIGHETEN,
    och det hade jag inte mätt. 1.5 och 1.8 gick igenom CI på marginalen.
  - **Rättning** (`src/gl.js`): två skuggare. Standardskuggaren är
    ordagrant den som fanns före Batch 1.5; provskuggaren görs av samma
    text med fem tillägg (avkodning, återkodning, ljuskartan). Vilken som
    används väljs en gång per bildruta i `GL.start`, av förinställningens
    `linjar`. Efter rättningen: 12,3/11,9 i ridhuset och 8,7/8,2 i
    stallet — tillbaka på nivån före provarbetet, inom mätbruset.
  - **Prov:** `tools/linjartest.mjs` kräver nu att scenerna utan brytare
    ritas med standardskuggaren OCH att dess källtext har det frysta
    avtrycket `c720b40d803d602b` från `2ac2942`. `tools/ljuskartatest.mjs`
    kräver standardskuggaren när brytaren är av. Alla fyra mutationer i de
    två proven är fortfarande röda.
  - **Lärdom för resten av Fas 1:** «bakom brytaren» ska betyda en egen
    kodväg, inte en gren i den gemensamma — och «oförändrat» ska mätas i
    bildrutetakt också, inte bara i färg.
- **Klubbens samtycke, noterat 2026-11-28.** Tobias meddelar att
  samtycket redan är givet, av ridskolechefen. Det täcker alla fyra
  områden: foto, film och mätning · igenkännbar återgivning med
  föreningens namn, också med ytor ur foton · sponsorskyltar och
  klubbmärke · skolhästarna och ljud.
  - **Sparat** i `references/licenses/SAMTYCKE-UBRF-2026-11-28.md`, utifrån
    Tobias besked; själva meddelandet från klubben finns inte i repot, och
    datum och form (skriftligt/muntligt) är inte angivna.
  - **Förfrågan från Batch 0.14 behövdes inte** och är borttagen
    (`SAMTYCKE-FORFRAGAN-UTKAST.md`; finns i historiken). Posten för 0.14
    ovan står kvar som historik.
  - **Står kvar, oberoende av samtycket:** inga igenkännbara personer, inga
    registreringsskyltar eller läsbara namn, inga röster eller
    lektionsljud. De 26 Drive-fotona med sådant och alla 24 filmer
    stannar `[DRIVE-ONLY]`; skälet är nu personerna i bild, inte klubben.
    Privatägda hästar omfattas inte.
  - **Följd:** stallgångens fotomaterial (Batch 1.4) kan byggas; byggets
    spärr släpper in UBRF-fotorutor som pekar på samtyckesfilen.
- **Batch 1.4 — stallgångens fotomaterial, bakom `?realism=1`
  (2026-11-28, READY_FOR_REVIEW).** Tobias: «Bygg Batch 1.4 på riktigt».
  - **Fem rutor ur repots egna foton** (`assets/textures/`, 53 816 byte
    totalt): marksten och limträ ur `stall-inne-05-stallgangen.jpg`;
    boxpanel, galvad ram och takplåt ur
    `drive-2026-11-26/IMG_0153-stall-boxgangar.jpg`. Båda är enligt
    Drive-manifestet utan personer, skyltar och läsbara namn. Varje ruta har
    en rad i `KALLOR.tsv` med källa, utsnittets fyrhörning och samtycket.
    Rutorna görs om med `tools/gor-stalltexturer.py` (Pillow): uträtat
    utsnitt, ljusfallet bortdelat, sömlösa kanter, och medelfärgen satt till
    kortets uppmätta färg — **fotot ger strukturen, kortet färgen.**
  - **Motorn:** provskuggaren (bara den, `GL._prov`) kan lägga en ruta efter
    läget i meter i stället för efter nätets UV (`varld:[bredd,höjd]`), så
    att en ruta får samma storlek på varje yta. Standardskuggaren är
    oförändrad. I `v3dStall` tar golvet, boxfronternas panel och ram,
    takplåten och sparrarna sin ruta via `GL.bildTextur` med kortets färg som
    reserv; ytans egen färg blir vit där fotot bär färgen. Allt på raderna
    `V3DREAL`/`REALTAK` som redan får läsa brytaren.
  - **Utan brytaren:** samma nät och samma skuggare som förut; ingen ruta
    begärs. Bildrutetakten här (SwiftShader, 960×540, två omgångar):
    stallgången 16,4/16,5 b/s före, 16,1/16,4 efter; ridhuset 24,0/25,5
    före, 23,5/24,3 efter — inom spridningen mellan omgångarna. **Filen
    växer i alla byggen**, också utan brytare: 1 765 512 → 1 841 167 byte
    (44 % av taket 4 MB). Med brytaren på i stallgången: 9,7 → 8,7 b/s.
  - **Prov:** nytt `tools/fototexturtest.mjs` (CI, jobb `ridning`): AV
    ingen ruta begärs eller ritas; PÅ alla fem «klar», på sina ytor med sin
    storlek i meter, rutornas medelfärg = kortets (avvikelse 0), och från
    `STALL-GANG-A` har golv och boxpanel samma medelfärg som reserven
    (skillnad ≤ 3) men 5–20 gånger så mycket struktur. Källorna: varje rad
    pekar på ett foto i repot utan personer. Mutationerna `--muter-lacka`
    (2 FEL) och `--muter-kalla` (1 FEL) blir röda.
  - **Medvetet ändrade prov:** `tools/testa-texturbygge.py` krävde att
    `assets/textures/` var tom — nu kräver det att varje bildfil har en
    källrad, att varje UBRF-ruta kommer ur ett foto utan personer, och att
    det riktiga bygget bara skiljer sig från ett tomt i manifestet.
    `tools/stalltaktest.mjs` del 3 tillåter nu, utöver panelen, att ramen
    blir vit med brytaren på — inget annat; fingeravtrycket AV
    `fb5652bdf25b3fac` står kvar.
  - **Inte gjort:** boxfronternas dörrparti — en smalare dörr med
    stegliknande rutnät upptill och panel nedtill. *Rättelse 2026-11-28:*
    jag skrev först «stående galler, skjutdörrar». Den fasta delens rör är
    vågräta, som kortet säger och spelet bygger — «stående galler» var fel.
    Om dörren är en skjutdörr går inte att avgöra ur stillbilderna; min
    läsning lutar åt skjutdörr på överliggaren (IMG_0151, IMG_0152, i05).
    Dörrtypen och vilken sida av boxen dörren sitter på står som
    `[REFERENCE GAP]` i stallets INTERIOR-MATRIS (Batch 3.2). Inte heller
    gjort: andra rum, Roblox. Rutorna är grova: ljusfall,
    förvrängning och upprepning kan synas, och färgerna är relativa tills
    gråkortsproverna (G4) finns. **Paritet:** webb bakom brytaren; inget
    levererat skiljer plattformarna åt. Samtycket öppnar också för texturer
    i Roblox, som en egen leverans.
  - `JEV_DECISION: JEV_NOT_NEEDED` — deterministisk rendering och data.
- **Stallets skjutdörrar, bakom `?realism=1` (2026-11-28, READY_FOR_REVIEW).**
  Tobias valde boxfronternas form. Efter min felbeskrivning (rättad i
  `abda65c`/`d9c6226`) gav Tobias besked om dörrarna: det är
  **skjutdörrar**; öppningen sitter till **vänster** sett från gången, och
  dörren skjuts **åt höger** för att öppnas, i alla boxar. `stall-inne-06`,
  tagen från gången in i en öppen box, visar exakt det.
  - **Kortet först:** stallets INTERIOR-MATRIS § 2 har nya rader för
    dörrtyp, sida och överdel (`VERIFIED`, Tobias besked + bilder). Bredden
    är `ASSUMPTION`; luckor kvar: egna pinnar i dörrens överdel, och vilka
    dörrar som står öppna.
  - **Avvikelse som hittades, inte rättad:** den delade datan
    (`IDENTITET.stall.boxfront.dorr`, `src/site.js`) och Roblox
    (`Anlaggningen.luau`) bygger en gångjärnsdörr som «slår ut i gången»,
    alltid i fackets ände mot högre y. Bilden visar en skjutdörr, och
    öppningen till vänster hamnar i olika ände i de två raderna. Det är
    `KNOWN MISMATCH` i kortet. Rättningen ändrar Roblox och den delade
    datan, och är en egen leverans på båda plattformarna — Tobias beslut.
  - **Koden:** `v3dBoxfrontMedDorr` i `src/varld3d.js`, bara med
    `V3DREAL`. Varje front blir en fast del (panel, kappregel och de
    vågräta reglarna över sin egen bredd) och en stängd skjutdörr till
    vänster, 0,06 m utanför frontens plan `[antagande]`: panel, egen
    kappregel, handtag, och en galvad ram med två plattstänger. Bredden är
    den delade datans 1,20 m. Dörren hamnar i panel- och galvnäten och får
    fotomaterialen från Batch 1.4. Utan brytaren går koden exakt den gamla
    vägen. Spelets bild är spegelvänd i x, så «vänster» är −ut i y — uppmätt
    i skärmdump och i provet, inte räknat.
  - **Prov:** nytt `tools/boxdorrtest.mjs` (CI, jobb `ridning`): AV ingen
    dörr och en hel panel i alla 49 boxar; PÅ exakt en dörr med den delade
    bredden i varje box, reglarna slutar vid dörren, dörr och fast del
    fyller fronten, och i alla fyra raderna ligger dörren till vänster på
    skärmen, mätt genom `GL.proj`/`GL.vy`. `--muter-sida` ger 4 FEL och
    `--muter-lacka` 2 FEL. `tools/stalltaktest.mjs` del 3 undantar nu
    boxfronternas zon (inom 0,3 m från frontlinjen, under överliggaren);
    607 delar utanför den är identiska i båda lägena, och fingeravtrycket
    AV `fb5652bdf25b3fac` står kvar.
  - **Inte gjort:** öppna dörrar, hjulupphängningen, skyltarnas läge på den
    smala delen, Roblox. **Paritet:** webb bakom brytaren; inget levererat
    skiljer plattformarna åt.
  - `JEV_DECISION: JEV_NOT_NEEDED`.
- **Boxdörren rättad i Roblox och i den delade datan (2026-11-28,
  READY_FOR_REVIEW).** Tobias valde att stänga `KNOWN MISMATCH`-raden från
  posten ovan på båda plattformarna.
  - **Delad data** (`src/site.js`, `boxfront.dorr`): `{bredd:1.20,
    typ:"skjut", ut:0.08}`. `vidSkiljevagg` (läst ingenstans) är borttagen, och
    noten om att dörren «slår UT i gången» är rättad. Sidan är en regel: öppningen
    ligger i fackets ände mot −vetter i plan-y, och dörren öppnas åt +vetter.
    `UBRFKomplex.luau` och `UBRFBuild.luau` är omgenererade.
  - **Roblox** (`Anlaggningen.luau`):
    - öppningen och dörren sitter i rätt ände per rad. Förut låg de mot hög y i alla
      rader, vilket var fel för W och MB;
    - stängd står dörren i frontens plan som förut. Öppen går den `ut` (0,08 m)
      ut mot gången och skjuts framför den fasta delen. Ett första försök med
      dörren `ut` utanför planen även stängd gjorde `topologi.spec` röd: gången
      blev 6 cm smalare och den gångbara cellen vid dagens häst försvann.
      Grinden ändrades inte;
    - dörren har en överdel som dekor (ram, två plattstänger, handtag), utan kollision;
    - reglarna går bara över den fasta delen, som på webben;
    - nya attribut `Typ="skjut"`, `Skjut` (riktning i världens Z = −vetter)
      och `UtX` (hur långt dörren går ut när den öppnas, i världens X).
  - **`DorrService`:** ett blad med `Typ="skjut"` går `UtX` ut och förskjuts
    sin bredd, utan rotation. Fasaddörrarna svänger som förut. Felet att MA och E svängde in i
    boxen försvann med det. `LedService` har bara fått en kommentar rättad;
    attributkontraktet (`UBRFBoxdorr`, `Langs`, `Utat`, `UBRFOppningsmitt`) står kvar.
  - **Webben:** den stängda dörren står i frontens plan, som i Roblox. Webbens
    egen konstant (0,06 m utanför planen) är borttagen.
  - **Prov:**
    - Ny `roblox/tests/boxdorr.spec.luau` i `kor.sh`. Den mäter i kartans
      koordinater: alla 49 dörrar sitter till vänster sett från gången, och
      stängda i frontens plan. Den kör den riktiga `DorrService` i varje rad:
      öppen dörr har gått 0,08 m ut och skjutits 1,20 m åt +vetter, är inte
      vriden, kolliderar inte och dekoren följer med; stängd dörr står exakt på sin plats och kolliderar. En
      fasaddörr vrids fortfarande 85°.
    - Två mutationer ger rött: dörren mot hög y i alla rader (det gamla felet,
      1 FEL) och skjutning åt fel håll (4 FEL).
    - `bygge.spec`: reglarnas längd är nu den fasta delens.
    - `tools/boxdorrtest.mjs` mäter den stängda dörren i frontens plan.
  - **Inte provat:** Roblox Studio. Hur skjutningen ser ut och känns, och att
    prompten sitter rätt, kräver Tobias i Studio. Luau-specarna mäter läge,
    riktning och kollision, inte utseende eller känsla.
  - **Paritet:** samma regel på båda plattformarna. Roblox visar dörrarna alltid;
    webben bara bakom `?realism=1`. Så har det varit sedan dörren infördes i
    Roblox, och det är ingen ny skillnad.
  - `JEV_DECISION: JEV_NOT_NEEDED`.
- **Webbens prestanda med `?realism=1`, första steget (2026-12-06,
  READY_FOR_REVIEW).** Tobias 2026-12-06: «skippa roblox delen och fokusera
  på webben». Roblox-rättningen av boxdörren ligger kvar, men inget mer byggs
  i Roblox nu (Tobias beslut, ett uttryckligt undantag från paritetsregeln
  tills vidare). Tobias valde prestandan.
  - **Mätning först.** `GL.rita` räknar ritanrop och trianglar per bildruta;
    `?fps=1` visar dem. Nytt `tools/prestandatest.mjs` (CI, jobb `ridning`)
    mäter stallgången från `STALL-GANG-A`, och med `--ablation` en del i taget.
  - **Utgångsläge** (SwiftShader, 960×540, molnet):

    | Läge | b/s | Ritanrop | Trianglar |
    |---|---|---|---|
    | Utan brytare | 30,3 | 273 | 30k |
    | Med brytare | 16,9 | 480 | 99k |
    | med brytare, utan boxhästar | 18,8 | 282 | 68k |
    | med brytare, utan figurer | 18,8 | 392 | 73k |
    | med brytare, utan provskuggaren | 22,0 | 480 | 99k |

  - **Gjort, utan synlig ändring:**
    - De sex hela boxhästarna bakas till ett nät per häst. De ritas en gång
      genom `s3RitaHast` och cachas per box och häst; skuggskivorna ritas
      som förut. `GL.nat` sparar en CPU-kopia av hästens delar medan de byggs
      (`GL.behallCpu`).
    - Den osynliga nionde skuggringen (alfa 0) ritas inte.
    - Uniform-platserna i efterbehandlingen slås upp en gång.
  - **Efter:** med brytaren 332 ritanrop i stället för 480 (+62 mot
    standardläget, förut +207). Bildrutetakten ändrades inte mätbart här:
    16,6–16,8 b/s mot 16,1–16,9. I mjukvarurenderingen är det arbetet per
    bildpunkt som bromsar, inte ritanropen. På en riktig telefon är
    ritanrop och JavaScript-arbete ofta en större del; det är inte mätt.
  - **Bildpunktsjämförelse** före och efter (`STALL-GANG-A` och snett
    ovanifrån in i boxarna): skillnaderna ligger i ströets och kanternas
    brus, och syns lika mycket mellan två körningar av samma bygge.
    Hästarna är oförändrade.
  - **Prov:** `prestandatest` budgeterar ritanropen med brytaren (högst
    +110 mot standardläget) och trianglarna (högst 115k). `--muter-budget`
    ritar boxhästarna del för del igen och ger rött (+201).
    `tools/boxhasttest.mjs` läser nu vilka hela hästar som ritades
    (`V3D.boxHastar`) i stället för att lyssna på `s3RitaHast`, med samma
    krav, plus att alla är bakade.
  - **Inte gjort, och varför:**
    - Steg 3, att baka de stillastående figurerna: ritanrop kostar lite här.
      Ablationen visar att figurerna kostar genom trianglar och bildpunkter.
    - Steg 4, att räkna texturens världsläge vid bygget: grenen kostar ungefär
      1 b/s (17,7 mot 16,6). Att flytta den riskerar mönstret på de runda
      rören.
  - **Det som återstår ändrar utseendet** och är Tobias beslut:
    - provskuggarens färgkurva (`pow` ×6 per bildpunkt, ungefär 30 % av rutan);
    - färre trianglar i boxhästar och figurer (lågpoly eller färre hela hästar);
    - lägre upplösning eller kvalitetsnivåer (Fas 3.0a).
  - `JEV_DECISION: JEV_NOT_NEEDED`.
- **Ridhusets fotomaterial bakom `?realism=1` (2026-12-06,
  READY_FOR_REVIEW).** Tobias valde «Fotomaterial i ridhuset». Bara
  webben (Tobias 2026-12-06, se posten ovan).
  - **Fyra rutor, alla ur `ridhus-inne-26-panelvaggen-narbild.jpg`** (rakt
    mot F-långsidan, utan personer, skyltar eller läsbara namn):
    banans underlag, sargens vita brädor, sargens svarta sockel och den
    rödbruna panelen på sponsorsidan. Gjorda med samma skript som
    stallets (`tools/gor-stalltexturer.py`), med medelfärgen satt till
    kortets färg i `src/site.js` (`RIDHUSINNE.sandFarg`, `vagg`, `sockel`,
    `IDENTITET.ridhus.ovreVagg.panel`). Stallets fem rutor genereras om
    byte för byte lika.
  - **Inte med:** takplåten. `ridhus-inne-14` är fotad snett underifrån,
    och varje utsnitt får med balkar och kablar på tvären. Taket behåller
    sin målade yta.
  - **Var:** ridhuset man går i (`v3dRidhus`: underlaget, sargen och
    panelen) och ridscenen (`s3ByggPlats("ridhus")`: underlaget och
    sargen). Ridscenen läser inte brytaren själv utan `V3DREAL`.
    `rita3D` skickar nu `varld`/`platt` vidare för de statiska ytorna, som
    vandringsritaren redan gör.
  - **Utan brytaren oförändrat, bevisat på näten:** varje nät som laddas
    upp hashades i standardläget, före och efter. Ridscenen har 27 av 27
    identiska nät. Ridhuset till fots (ARENA-A) har alla 122 nät som är
    stabila mellan två körningar av det gamla bygget, och inga nya. En
    bildpunktsjämförelse går inte här: figurerna rör sig, och två
    körningar av samma bygge skiljer sig lika mycket som före och efter.
  - **Prov:** `tools/fototexturtest.mjs` har två nya delar. Ridhuset till
    fots (ARENA-A) och ridscenen från sadeln. AV begärs ingen ruta. PÅ är
    alla «klar», sitter på sina ytor med sin storlek i meter, och rutans
    medelfärg är kortets. `--muter-ridscen` (ridscenen tar rutorna utan
    brytare) och `--muter-lacka` ger rött. Bygget ligger på 47 % av taket
    4 MB.
  - **Prestanda i ridhuset** (ARENA-A, 960×540, SwiftShader), med brytaren:
    28,6 b/s före och 28,8 efter, 85 → 88 ritanrop. Utan brytaren 35–38 b/s
    i båda byggena (brus). Hela regressionen grön, `prestandatest`
    oförändrat (+62 ritanrop i stallgången).
  - **Känt och inte rättat:** ridscenen är fortfarande den egna hallen
    30×72 m med läktaren på fel sida (Batch 2.2, kräver Tobias beslut).
    Fotorutorna gör den bara mer lik i ytan.
  - Jämförelsebild: `audits/bilder/fas2-ridhuset-av-pa-foto.jpg`
    (i det privata repot `Carneteg/ubrf-referenser`).
  - `JEV_DECISION: JEV_NOT_NEEDED`.
- **Jack som riggad modell i sin box, bakom `?realism=1` (2026-12-06,
  READY_FOR_REVIEW).** Tobias: «kör riggningen men använd jack istället
  som modell», sedan «ja, kör steg 1» (läsare för modellformatet i
  webbspelet). Bara webben.
  - **Modellen:** Tripo3D via Composio. Text till 3D (20 krediter),
    fyrbent rigg (25), Tripos färdiga skritt (10). Det kostade 0,55 dollar
    på Tobias Tripo-konto. Färgen svart och inga kända tecken är Tobias
    besked 2026-12-06. Det finns inget foto av Jack i Drive eller i repot,
    så kroppen är modellens `[antagande]`. Källfilen ligger i
    `assets/modeller/kalla/`. `tools/gor-hastmodell.py` flyttar ut bilden
    (512×512, genom texturröret) och lämnar geometri, skelett och
    animation i `assets/modeller/hast-jack.glb` (456 kB). Rättigheten
    `tripo-genererad` är ny i bygget, och varje modell har en rad i
    `assets/modeller/KALLOR.tsv`.
  - **Motorn:** `src/modell.js` läser GLB:n och skinnar på processorn
    (6 959 hörn, 22 leder, högst fyra ben per hörn). Resultatet ritas med
    den vanliga `GL.rita`; skuggaren är oförändrad. Varje pose lyfts så
    att den lägsta punkten står på golvet, eftersom animationen annars
    sjunker upp till 6 cm. Viloposen blandas in och ut vid start och stopp.
  - **Var:** i Jacks box ur datan (`STALLINNE.boxar`, i dag MB[4]). Han
    går inte lös i stallgången: en lös häst i gången är fel hästhantering.
    Han står i viloposen i 10 s, går sedan två skrittcykler och vänder en
    kvarts varv kring boxens mitt. Tiderna och radien är `[antagande]`.
    Kommentaren i `src/site.js` som säger W[9] är inaktuell och är inte
    rättad här.
  - **Prov:** nytt `tools/hastmodelltest.mjs` (CI, jobb `ridning`).
    - Viloposen återger modellens hörn på 0,001 mm.
    - Skritten flyttar benen 54 cm, och cykeln sluter sig.
    - Utan brytaren läses ingen modell.
    - Med brytaren ritas Jack i rätt box, och texturen blir «klar».
    - Hela kroppen ligger inne i boxen under fyra perioder.
    - `--muter-ibm`, `--muter-lacka` och `--muter-radie` ger rött.
  - **Storlek:** bygget är 2,68 MB, 63 % av taket på 4 MB.
  - **Prestanda:** från `STALL-GANG-A` med brytaren är det nu 108k
    trianglar mot budgeten 115k (förut 98k), med samma ritanrop och
    oförändrade bildrutor här. Budgeten är nästan full: en häst till av
    det här slaget ryms inte utan en lättare modell.
  - **Ändrade prov, med skäl:**
    - `tools/boxhasttest.mjs` räknar Jacks box som eget fall: riggad
      modell, inget löst huvud och ingen bakad häst. Allt annat krävs som
      förut. Mutationen `--muter-dubbel` pekade på en rad som
      bakningen (`c2302d8`) skrev om och kunde inte bli röd. Den pekar nu
      på rätt rad och ger rött.
    - `tools/fototexturtest.mjs` prövar bara fotorutor: rader märkta
      `ubrf-foto` och alla fotomaterial koden använder. Jacks textur är
      inte ett foto och skrivs ut som «prövas inte här».
  - Klipp ur spelet: `audits/bilder/jack-modell-i-boxen.gif`.
  - **Känt och inte rättat:**
    - Svansen står ut under skritten; riggen är ojämn mellan benen.
    - Ingen skugga under Jack.
    - Skritten är Tripos allmänna fyrbenta gång. Om fotföljden är rätt
      skritt är inte bedömt; det kräver en ridkunnig person.
    - Det finns ingen trav eller galopp.
    - Mjukvaruskinningen är inte mätt på telefon.
  - `JEV_DECISION: JEV_NOT_NEEDED`.
- **Telefoner spärrade i webbspelet (2026-12-06, READY_FOR_REVIEW).**
  Tobias: stöd bara dator och iPad-stora enheter. Telefonen ska vara helt
  spärrad, och beslutet gäller bara webben. Se `docs/PRODUCT-CANON.md`.
  - `src/enhet.js` laddas först. En pekskärm med kortaste skärmsida under
    600 CSS-pixlar `[antagande]` får ett helsidesmeddelande på svenska och
    engelska, och inget annat i sidan syns. `loop` i `src/game.js`
    startar aldrig.
  - Nytt `tools/telefonsparrtest.mjs` (CI, jobb `ridning`):
    - spärrade: telefon stående, liggande och 320×568;
    - inte spärrade: iPad liggande, iPad mini stående, dator och ett litet
      datorfönster utan pek, där spelet går;
    - `--muter-sparr` och `--muter-loop` ger rött.
  - **Ändrade prov, med skäl:** telefonvyerna är borttagna ur
    `replaylayouttest`, `skapartest`, `uppdragsetikett-test`,
    `inputsemantiktest`, `ugneta-ui-test` och `stegkorttest`.
    `simplifytest` del B och `forstadagentest MOBIL=1` provar pekkedjan på
    iPad liggande i stället för på telefon. iPad- och datorvyerna är
    orörda.
  - Roblox rörs inte (Tobias, plattformsundantag).
  - `JEV_DECISION: JEV_NOT_NEEDED`.
- **Personerna som riggade modeller, som standard (2026-12-06,
  READY_FOR_REVIEW).** Tobias: ryttaren ska vara realistisk i stället för
  klossar, med AI-modell, för alla personer och som standard. Se
  `docs/PRODUCT-CANON.md`. Bara webben.
  - **Modellerna:** två generiska personer från Tripo3D: ryttare (hjälm,
    kavaj, ridbyxor, stövlar) och instruktör (utan hjälm). Båda har
    mixamo-skelett och Tripos `idle` och `walk`. Det kostade 130 krediter
    (1,30 dollar).
    - `tools/gor-folkmodell.py` lägger texturen i texturröret och
      samplar om animationerna (gång 15, vila 10 rutor/s).
    - Vikter och UV lagras som normaliserade heltal.
    - Varje hörn får en klädregion: kavaj, byxa, stövel, hy, hjälm eller
      hår. Regionen kommer ur hörnets dominanta ben och, där det behövs,
      texturfärgen.
    - Modellerna är 331 och 336 kB. Bygget är 3,63 MB, 88 % av taket på
      4 MB.
  - **Motorn** (`src/modell.js`):
    - flera instanser av samma modell;
    - `sikta` riktar en led mot en punkt, `flytta` och `skala` styr
      enskilda noder;
    - färger per region, som förhållandet mål/medelfärg;
    - **varvriktningen vänds** i läsaren. Spelets vy är spegelvänd, och
      utan vändningen ritades modellernas insida, även Jacks från förra
      leveransen.
  - **Ryttaren** (`s3RitaRyttare`): modellens lår, vader, fötter och
    armar riktas mot samma punkter som klossryttaren ritades mellan (höft,
    knä, häl, axel, armbåge och hand ur `s3Sits`). Lättridning, lutning
    och tygeltag följer därmed med. Tyglar och stigbyglar utgår från
    modellens händer och fötter. Ditt huvud göms i sadelvyn.
  - **Till fots** (`v3dFigur`): spelaren går i ryttarmodellen med
    karaktärsskaparens färger, stallfolket i instruktörsmodellen med sin
    jackfärg. Ugneta vid sargen har instruktörsmodellen med grått hår och
    är vänd mot dig. En stående person skinnas bara när vilans pose
    ändras.
  - **Prov:** nytt `tools/folkmodelltest.mjs` (CI, jobb `ridning`) kräver:
    - vilopose inom 1 cm, varvriktning, ansiktet framåt;
    - riktade lår inom 2°;
    - att en ny kavajfärg bara ändrar kavajen;
    - att ett gömt huvud ligger under ögonhöjd;
    - i spelet: att spelaren vänder ryggen mot en kamera bakom sig och att
      huvudet är gömt i sadelvyn.
    - `--muter-varv`, `--muter-sikta` och `--muter-farg` ger rött.
  - **Ändrade prov, med skäl:**
    - `hastmodelltest` kräver att Jacks modell (inte alla modeller) bara
      läses med brytaren.
    - `texturtest` tillåter att personernas texturer (`folk-*`) begärs i
      standardläget.
  - **Prestanda** (SwiftShader 960×540, standardläget):
    - stallgången 32,4 → 29,8 b/s;
    - ridhuset 38,7 → 33,6 b/s;
    - +17k respektive +5k trianglar.
    - `lektion-e2e-test` är grön.
  - **Inte gjort:**
    - Publiken på läktaren och tävlingsfolket är kvar som enkla figurer.
    - Ugneta saknar glasögon.
    - Hästarna i standardläget är fortfarande klossar, och en realistisk
      ryttare på en klosshäst är en tydlig stilskillnad.
    - Den visuella baslinjen ändras och behöver godkännas om.
  - `JEV_DECISION: JEV_NOT_NEEDED`.
- **Hästarna som riggad modell, som standard (2026-12-06,
  READY_FOR_REVIEW).** Tobias: «gör hästarna också till AI-modeller som
  standard». Se `docs/PRODUCT-CANON.md`. Bara webben.
  - **Modellen:** en generisk ljusgrå häst från Tripo3D. Text till 3D med
    ~12 000 trianglar, fyrbent rigg, ingen animation; 45 krediter.
    - `tools/gor-hastgenerisk.py` gör bilden neutral: gråskala, suddad
      bara inom UV-öarna, så att äppelmönstret och de mörka benen inte
      följer med till varje häst.
    - Varje hörn får en region ur sitt dominanta ben och läge: päls, man,
      hov, bläs eller strumpa per ben.
    - Positioner och normaler lagras som 16- och 8-bitars heltal.
    - Modellen är 245 kB och bilden 43 kB.
  - **Jacks egen modell är borttagen** (`hast-jack.glb`, 108 000
    trianglar, 456 kB). Jack ritas med den gemensamma modellen, svart.
    Med brytaren rör han sig fortfarande i sin box, nu i spelets skritt.
    Bygget är 3,41 MB, 81 % av taket.
  - **Rörelsen är spelets** (`s3HastStyr` i `src/scen3d.js`):
    - Benen sätts i med `s3BenForskjut`, samma GANGFAS-räkning som den
      svepta hästen. De löses i modellens ben med en tvåledskedja.
    - Bogen och höften sjunker högst 8 cm mot hoven där modellens nästan
      raka ben inte når fram `[antagande]`.
    - Kotan hålls i vilans vinkel (`styr.behall`), så att hoven står plant.
    - Halsen och huvudet vrids lika mycket som `s3HuvudLokal` vrider dem,
      och svansen svänger med takten.
    - Sadel, gjord, träns och tygelfäste ritas mot modellen.
  - **Standard:** din häst, lektionshästarna, hagens hästar och hela
    hästar i de sex närmaste boxarna (förut bara med brytaren). Boxar
    längre bort har kvar huvudet över dörren.
  - **Läsaren** (`src/modell.js`):
    - tar även Tripos bennamn;
    - tar modellens egna regionnamn;
    - skalar om vikter som lagrats som bytes, så att de summerar till 1.
  - **Prov:** `tools/hastmodelltest.mjs` är omskrivet för modellen (CI,
    jobb `ridning`):
    - vilopose 0,0006 mm;
    - sidan: LF och LH på BEN_FASTE:s sida;
    - skritt, trav och galopp åt båda håll: bärande hovar inom 3 cm från
      golvet (uppmätt 0,0–2,3 cm), svängande hovar lyfta minst 2 cm,
      glidning högst 6 cm (uppmätt 0,1–1,5 cm);
    - en betande häst har mulen 0,88 m lägre;
    - bläs och strumpor vita bara när hästen har dem, och på rätt ben;
    - i spelet: sex hela boxhästar och din häst som modell.
    - `--muter-sida`, `--muter-ik`, `--muter-farg` och `--muter-box` ger
      rött.
  - **Ändrade prov, med skäl:**
    - `texturtest` tillåter att `hast-generisk.jpg` begärs i standardläget.
    - `boxhasttest`: utan brytaren väntas nu sex hela hästar (modellen)
      och huvuden över övriga boxar. En hel häst får vara bakad eller
      ritad som modell, båda är ett nät. `--muter-standard` ersätter
      `--muter-lacka`.
    - `prestandatest`: triangeltaket med brytaren höjs från 115k till
      150k.
  - **Prestanda** (stallgången, SwiftShader 960×540, samma maskin och
    följd):
    - utan brytaren 21,1 → 20,1 b/s och 47k → 118k trianglar;
    - med brytaren 14,6 → 12,6 b/s och 101k → 144k trianglar.
    - Ritanropen är oförändrade med brytaren (272 → 280).
  - **Inte gjort och inte verifierat:**
    - Modellens proportioner är Tripos och inte uppmätta på någon
      UBRF-häst.
    - Ponnyerna är samma häst i mindre skala.
    - Hovskägg ritas som förut men är inte avstämt mot modellen.
    - Rörelsen har inte bedömts av en ridkunnig person.
    - Prestandan är inte mätt på telefon eller iPad.
    - Den visuella baslinjen ändras och behöver godkännas om.
  - `JEV_DECISION: JEV_NOT_NEEDED`.
- **Ponnyerna mindre och ponnylika (2026-12-06, READY_FOR_REVIEW).**
  Tobias: «gör ponnyerna mindre och mer ponnylika också». Bara webben.
  - **Egen ponnymodell** (`hast-ponny.glb`): Tripo, text till 3D med
    ~10 000 trianglar, fyrbent rigg, 45 krediter. Kortare ben, rundare
    bål, tjockare hals och man. Den är 210 kB och bilden 47 kB. Bygget är
    3,76 MB, 89 % av taket.
  - **Riggen skiljer sig från hästens**, så modellerna har egen
    konfiguration (`S3HM`, `S3HM_PONNY`):
    - framåt längs +Z i stället för −Z;
    - egna benkedjor (högra bakbenet `Spine_4`/`bone_6–8`, frambenen
      utan knäled);
    - halsen i två ben;
    - svansen `1_Right_Limb_*`.
    - `tools/gor-hastgenerisk.py` tar båda modellerna; hästens utdata är
      byte för byte oförändrad.
  - **Storleken följer kategorin** (`s3Mankhojd`, hästdatans `kategori`):
    B 1,19 m, C 1,355 m, D 1,445 m, mitten av SvRF:s spann.
    - Ingen ponnys mankhöjd finns i källan, så talen är `[antagande]` ur
      kategorin.
    - Hästarna är kvar på 1,62 m.
    - Ryttaren och kameran följer hästens skala som förut. På Marabou (B)
      sitter alltså en mindre ryttare.
  - **Prov:** `hastmodelltest` prövar nu båda modellerna med samma krav:
    sida, hovar i alla gångarter (ponnyn 0,0–1,6 cm från golvet, glid
    0,0–0,8 cm), betning och färger. Nya kontroller:
    - ponnyn får ponnymodellen;
    - B < C < D < häst.
    - `texturtest` tillåter `hast-ponny.jpg` i standardläget.
  - **Prestanda** (stallgången): 21,7 b/s utan brytaren och 14,5 med.
  - **Inte verifierat:**
    - Tränset på ponnyn är bara avstämt i bild. Nosgrimman ser lodrät ut
      från sidan.
    - Fjordhästen (Toblerone) och haflingern (Westside) har samma ponny
      som Connemaran.
  - `JEV_DECISION: JEV_NOT_NEEDED`.
- **Interiörerna får fotorutor: pärlspont och golv (2026-12-10, READY_FOR_REVIEW).**
  Tredje punkten i Tobias val («även på husen och interiören»).
  - **Gjort (fotoläget, alltså standard):**
    - stallets klubbdel: väggarnas målade pärlspont är ersatt av en ruta ur
      `stall-inne-04` (teorisalen), och golvet av en betongruta ur samma foto;
    - ridhusklubben: plastgolvet är en ruta ur `ridhus-klubb-20`. Väggarna
      är släta målade väggar, som på fotona (`ridhus-klubb-02`, `-20`);
      den tidigare pärlsponten där var inte belagd;
    - rutorna läggs i världens mått (`V3D_VARLD`). Provet hittade
      dörröverstycken och slutna rum som saknade måttet, och de är rättade.
  - **Källor:** båda fotona är enligt Drive-manifestet utan personer,
    skyltar och läsbara namn. Rutorna görs av `tools/gor-stalltexturer.py`.
    De befintliga rutorna blev byte för byte desamma.
  - **Pärlsponten jämnas längs brädorna** (kolumnmedel, fogarna dubblade),
    annars läste ljusfallet som fläckig puts. Det är en bearbetning av
    fotot, och fogdjupet är `[antagande]`.
  - **Prov:** `fototexturtest` del 5 (STALL-UPPEHALL och RIDHUS-SKAPRUM,
    av och på). `--muter-inne` (rutorna utan brytare) ger rött; de tre
    gamla mutationerna ger fortfarande rött.
  - **CI-rättning i samma leverans:** `lektion-e2e-test` blev rött på
    `e2ff510` («fram till X i skritt», y 31,89). Orsak: CI:s
    mjukvarurenderare ritar ridscenen med 2–3 bilder/s, och spelet klipper
    `dt` vid 0,05 s. Speltiden går då ungefär en tiondel så fort som
    väggklockan, och 60 s väggklocka räckte inte efter fotoläget. Väntan
    räknas nu i speltid (60 respektive 30 s, med väggklockan bara som tak).
    En kopia med 2 s speltid ger rött (y 47,87).
  - **Inte gjort:** stallets fasadruta. Ett nytt utsnitt ur `stall-entre-16`
    provades, men räckets skuggor ger ett mörkt band. Den gamla rutan står
    kvar tills ett rent parti finns.
  - **Inte verifierat:** riktig iPad; hur rummen upplevs.
  - `JEV_DECISION: JEV_NOT_NEEDED`.
- **Fotoläget är standard och startskärmen visar den riktiga ryttaren (2026-12-10, READY_FOR_REVIEW).**
  Tobias: «när man loggar in så är det fortfarande roblox design och även
  på husen och interiören». Han valde alla fyra förslagen; den här posten
  gäller de två första. Husen utvändigt och interiörerna kommer som egna
  leveranser.
  - **Fotoläget som standard:** `REALISM` i `src/bildmatare.js` är nu PÅ
    utan parameter; `?realism=0` slår av det. Fototexturer, linjärt ljus,
    svepta figurer och fasadskal syns alltså för alla. Proven som mäter
    det avstängda läget öppnar `?realism=0` uttryckligen
    (`boxdorrtest`, `boxhasttest`, `ljuskartatest`, `linjartest`,
    `prestandatest`, `stalltaktest`, `fototexturtest`, `texturtest`).
  - **Startskärmen:** förhandsbilden i «Skapa din ryttare» ritar den
    riggade 3D-ryttaren (`folk-ryttare.glb`) i de valda färgerna i stället
    för klossfiguren (`ritaSkapDuk3D` i `src/jag.js`; klossfiguren är kvar
    som reserv om WebGL saknas). Det lila temat i `src/skin.css` är bytt
    mot ett lugnt mörkgrönt stalltema med mässing och grädde. `src/ui.css`
    rörs inte.
  - **Prov:**
    - `bildmataretest`: utan parameter är fotoläget på; `?realism=0` av.
      `--muter-pa` ger rött.
    - `utforskatest`: ny kontroll att förhandsbilden är `3d`;
      `--muter-forhand` (klossfiguren) ger rött.
    - Gröna: hela sviten (28 prov), bl.a. `lektion-e2e-test` (62 s lokalt),
      `forstadagentest`, `siktgrind`, `gangtest`, `avsittningtest`,
      `telefonsparrtest` och `testa-grindar-workflow`.
  - **Mätt:** ritten 21–22 b/s med fotoläget mot 22–25 utan (SwiftShader).
  - **Risk:** `lektion-e2e-test` är känsligt för bildrutetakt i CI.
  - **Inte verifierat:** riktig iPad; hur temat upplevs.
  - `JEV_DECISION: JEV_NOT_NEEDED`.
- **Människan går i rätt takt (2026-12-07, READY_FOR_REVIEW).** Tobias:
  «Människan går extremt fnattigt och tar 100 steg för att gå ett steg
  framåt».
  - **Orsak:** personmodellens gångklipp har två hela gångcykler (fyra
    steg om ≈ 0,63 m) per varv. Det är uppmätt på fötterna i
    `folk-ryttare.glb` och `folk-instruktor.glb`. Ändå gick `VD.fas` 1,9
    varv per meter (`src/world.js`). I gångfart 1,8 m/s blev det omkring
    14 steg per sekund, med 0,13 m per steg.
  - **Rättning:** fasen går nu ett varv per `GA.stegVarv` = 2,5 m, så
    steglängden blir klippets egna 0,63 m.
    - Den ledda hästen får en egen fas, `VD.hastFas`, med en hel
      skrittcykel per `GA.hastCykel` = 1,7 m `[antagande]`.
    - Klossfiguren och den gamla 2D-figuren svänger två gånger per varv.
  - **Prov:**
    - `tools/folkmodelltest.mjs` låter spelaren gå med W i 3 s och räknar
      fasens varv mot sträckan. Mätt 0,62–0,63 m per steg i tre körningar.
    - `--muter-steg` (den gamla takten) ger rött med 0,13 m per steg.
    - `--muter-varv` hittade inte sin rad, eftersom raden fanns två gånger
      sedan den statiska läsaren kom till. Den pekar nu på den riggade
      läsaren och ger rött igen.
    - Gröna: `gangtest`, `gardtest`, `forstadagentest`, `utforskatest`,
      `kameratest`, `ljudtakttest`, `siktgrind`, `stegkorttest`, `ridtest`,
      `boxhasttest` och `testa-grindar-workflow`.
  - **Inte verifierat:** hur gången känns på riktig skärm.
  - `JEV_DECISION: JEV_NOT_NEEDED`.
- **Sajten visar det riktiga spelet, läktaren flimrar inte, och man kan gå runt (2026-12-06 kväll, READY_FOR_REVIEW).**
  Tobias efter sammanslagningen av PR #308:
  - «rid nu så flimrar spelet»;
  - «när man startar det så är det fortfarande lego figurer»;
  - «man kan inte upptäcka ubrf som stall och ridhus».
  - **Legofigurerna.**
    - Netlify hade ingen byggkonfiguration och serverade repots
      `index.html`. Det är utvecklingsversionen, som laddar `src/*.js` men
      saknar `window.MODELL_DATA` och `TEXTUR_DATA`. Hästen, personerna,
      inredningen och fotorutorna ur Tripo syntes därför aldrig på sajten,
      och `STIL` stod på «kloss». Uppmätt mot ubrf-game.netlify.app:
      `MODELL_DATA` null.
    - Nytt `netlify.toml`: `python3 tools/build.py`, och den byggda filen
      kopieras till `index.html` i byggkatalogen. Repot skrivs inte över,
      och resten av repot serveras som förut.
    - `tools/build.py` använder bara Pythons standardbibliotek.
    - Vercel-projektet har ingen motsvarande konfiguration och är orört.
  - **Flimret i sadeln.**
    - Enkla bänklådor i sadeln (`V3D.ridscen`, samma eftermiddag) och
      utvecklingsversionen lade sittplankor, sättsteg och gångbräda i
      exakt samma plan som läktarstegen
      (`SPELABSTRAKTIONER.ridhus.laktarSteg`). Det gällde 15 plan längs
      hela långsidan, och på riktiga skärmar kämpade de om djupet.
    - Lådorna ligger nu `V3D_ZF` = 6 mm från stegen.
    - En sökning efter överlappande ytor i samma plan och riktning i
      ridscenen hittar inga kvar på läktaren.
    - **Kvar:** mindre överlapp i entrédelen och klubbrummen norr om
      banan (tak, golvremsa vid norra sargen, väggpartier). De fanns före
      i dag och är inte rättade.
  - **Gå runt.**
    - Första gången tar «Rid nu» spelaren rakt upp i sadeln (First Ride),
      och gångvärlden kom först efter det första passet.
    - Menyn har nu en knapp till, «Gå runt på UBRF», bara för den som inte
      har ridit än (`G.utforska`). Den börjar till fots på gården, och
      dagens häst är tilldelad. «Rid nu» är oförändrad.
    - Bara webben, enligt Tobias.
  - **Prov:**
    - Nytt `tools/utforskatest.mjs` i jobbet `ridning` och i inventariet.
      `--muter-utforska` ger rött.
    - Gröna: `forstadagentest`, `lektion-e2e-test`, `ridscentest`,
      `inredningsmodelltest`, `prestandatest`, `ridtest`, `kameratest`,
      `hastmodelltest`, `boxhasttest`, `siktgrind`, `stegkorttest`,
      `kolla-forstadagen` och `testa-grindar-workflow`.
  - **Inte verifierat:**
    - Att Netlify-bygget går igenom på Netlify. Det syns först i
      förhandsvisningen.
    - Flimret på en riktig skärm. Den här miljön har 24-bitars djup och
      mjukvarurendering.
  - **Känt sedan tidigare och orört:** vid starten på gården står kameran
    tätt intill en vit yta under det första steget. Startpunkten är delad
    data och flyttas inte för att lösa ett kameraproblem.
  - `JEV_DECISION: JEV_NOT_NEEDED`.
- **Ridhuset i sadeln blir lättare att rita (2026-12-06, READY_FOR_REVIEW).**
  `lektion-e2e-test` föll i CI-jobbet `ridning` på `525b276` och `62a7c67`.
  Hästen hann bara till y 31,8 på 60 s, när målet är X ± 1 m. Den gamla
  hallen klarade sträckan på 38 s. Orsaken är att det riktiga ridhuset ritade
  69 000 trianglar mot den gamla hallens 26 000. Under 20 bildrutor/s
  klipps `dt`, så spelets tid går långsammare på CI:s mjukvarurendering.
  - **Läktarens bänksteg i sadeln** är de enkla lådorna i stället för 81
    Tripo-steg (`V3D.ridscen`, satt av `s3ByggPlats`). Det sparar ungefär
    19 000 trianglar. Till fots står Tripo-stegen kvar, och raderna är
    desamma.
  - **Siktgallring i sadeln (`GL.isikte`):** ett nät vars gränslåda ligger
    helt utanför kamerans synfält ritas inte. Det sparar ytterligare
    3 000–14 000 trianglar beroende på vinkeln.
    - Från fem kameror är bilden med och utan gallring densamma: högst
      några hundra bildpunkter skiljer, i sanden och hos hästen.
  - **Prövat och förkastat:** att inte rita det som ligger bortom norra
    sargen. Det syntes, för kortsidan är öppen mot entrén.
  - **Lokalt:** 22,2 → cirka 26 bildrutor/s. Den gamla hallen ger 28,6.
    `lektion-e2e-test` går på 45 s.
  - **Prov:**
    - `ridscentest` provar nu att bänkstegen i sadeln är lådor, och
      gallringen: en låda bakom kameran hoppas över, en framför och en runt
      kameran ritas. Kravet att ridscenen ska ha Tripo-steg är ersatt.
    - `fototexturtest --muter-ridscen` träffade den gamla hallens reservrad,
      som inte längre nås. Mutationen sitter nu i `v3dRidhus` och ger rött
      igen.
    - Gröna: `ridtest` med och utan `?realism=1`, `kameratest`,
      `ryttarvytest`, `prestandatest`, `banbyggetest`,
      `inredningsmodelltest`, `fototexturtest`, `texturtest`, `boxhasttest`,
      `folkmodelltest`, `stalltaktest`, `gangposetest`, `avsittningtest` och
      `testa-grindar-workflow`.
  - Om CI håller kan bara CI visa.
  - `JEV_DECISION: JEV_NOT_NEEDED`.
- **Hästarna, steg 1: liv i stillhet och svansen (2026-12-06, READY_FOR_REVIEW).**
  Tobias ville att hästarna skulle se ut och röra sig som i ett annat
  Roblox-spel. Det kopieras inte: varken modeller eller rörelser läses av.
  Han valde fyra saker att förbättra med riktiga hästar som förebild:
  mjukare rörelser, snyggare päls och man, ädlare proportioner och mer
  liv i stillhet. Det här är steg 1.
  - Står din häst still börjar hon vila efter 3 s, tonat in under 1,5 s
    (`s3Vila` i `src/scen3d.js`):
    - ett bakben vilar på tån, och benet byts var 14:e sekund;
    - huvudet sänks och hon nosar ungefär var 11:e sekund;
    - svansen slår mot flugorna i skurar ungefär var 7:e sekund.
  - Svansen svänger starkare och bärs högre i galopp.
  - Alla tal är `[antagande]`, valda för att synas utan att störa.
  - Boxhästarna är bakade och står stilla som förut, av prestandaskäl.
  - **Prov:** nytt `tools/hastvilatest.mjs` (jobbet `ridning`). `--muter-vila`
    ger rött. `hastmodelltest`, `boxhasttest`, `ryttarvytest`, `ridtest`,
    `gangposetest`, `lektion-e2e-test`, `kameratest`, `folkmodelltest`,
    `prestandatest`, `ridscentest` och `banbyggetest` är gröna.
  - **Steg 2, glans i pälsen (samma dag):** `tools/gor-hastgenerisk.py`
    bakar in en glans per triangel ur normalen i vilan, för både hästen och
    ponnyn. Uppåtvända ytor (rygg, kors, bog och halskam) blir upp till
    28 % ljusare och buken upp till 15 % mörkare, mjukt övertonat.
    - Man, hovar och bläs undantas.
    - Modellfilerna är byte för byte desamma; bara texturerna ändras.
    - Talen är `[antagande]`.
    - `texturtest`, `hastmodelltest`, `boxhasttest`, `hastvilatest` och
      `fototexturtest` är gröna.
  - **Steg 3, en atletisk provhäst (samma dag), bara bakom `?hast=sport`:**
    - Ny Tripo-modell `63db882c` (text till 3D, ~8 000 ytor): längre och
      smalare ben, längre välvd hals och finare huvud.
    - Riggen är `cabe5c8b`. Två tidigare riggförsök (`e2bf5684`, `47d3ce51`)
      var trasiga: ett bakben eller svansen saknades, och benen nådde inte
      hovarna. De används inte.
    - Modellen är gjord med `tools/gor-hastgenerisk.py sport` och ger
      `hast-sport.glb` och `hast-sport.jpg`. Konfigurationen är `S3HM_SPORT`
      i `src/scen3d.js`.
    - **Utan `?hast=sport` ritas samma häst som förut.**
    - `hastmodelltest` provar provhästen som hästen och ponnyn: alla leder
      finns, sidorna stämmer, hovarna står på golvet i alla gångarter,
      och bläs och strumpor sitter rätt. Provet är grönt.
    - Jämförelsebild: `audits/bilder/hast-sport-jamforelse.jpg`, med dagens
      häst till vänster och provhästen till höger, i halt, skritt, trav
      och galopp.
    - Tränsets punkter är `[antagande]`, avstämda i bild.
  - **Den atletiska hästen är standard (samma kväll).** Tobias svarade
    2026-12-06: «yes it replaces».
    - `S3_HASTMODELL` är nu `hast-sport.glb`, och `S3HM`, `S3_HASTBEN` och
      `S3_TRANS` beskriver sportriggen. Flaggan `?hast=sport` är borttagen.
    - `hast-generisk.glb`, `hast-generisk.jpg` och deras källfil är
      borttagna. Bygget blev ungefär 380 kB mindre.
    - Ponnyerna har kvar sin egen modell.
    - Boxhästarna i stallgången: `audits/bilder/hast-sport-stallgangen.png`.
    - Prov:
      - `hastmodelltest` provar hästen och ponnyn. `--muter-sida`, som nu
        byter sportriggens framben, ger rött, liksom `--muter-ik` och
        `--muter-farg`.
      - Gröna: `hastvilatest`, `boxhasttest`, `folkmodelltest`,
        `texturtest`, `ryttarvytest`, `gangposetest`, `ridscentest`,
        `lektion-e2e-test`, `prestandatest`, `kameratest`, `ridtest`,
        `fototexturtest`, `avsittningtest`, `stalltaktest`,
        `testa-texturbygge` och `testa-grindar-workflow`.
  - **Den visuella baslinjen är godkänd av Tobias 2026-12-06:** «Approved».
  - **Inte provat på riktig enhet.** Tobias har inte provat på iPad eller
    iPhone (2026-12-06). Prestanda och känsla på surfplatta och telefon är
    fortsatt omätta.
  - **Svansen smalnar mot spetsen (samma kväll).** Tobias: «fix the tail».
    - Tripos svans var en jämntjock korv med trubbig ände.
    - `tools/gor-hastgenerisk.py` formar nu om hårdelen (`svans_form`):
      - sidled 80 %;
      - från modellens y 0,32 ner till spetsen dras tvärsnittet mjukt in
        till 28 %.
    - Roten, längden, skelettet och vikterna är orörda. Ponnyns filer är
      byte för byte desamma.
    - Talen är `[antagande]`, avstämda i bild.
    - Bild: `audits/bilder/hast-svans-fore-efter.jpg`.
    - **Prov:** `hastmodelltest` mäter att de nedersta 4 cm av svansen är
      högst 45 % av den bredaste skivan. Mätt 34 %. Som kontroll ska Tripos
      oformade källsvans INTE klara samma krav; den ger 73 % och fångas.
  - **Kvar:**
    - Öronen kan inte röras, eftersom modellen saknar ben i dem.
  - `JEV_DECISION: JEV_NOT_NEEDED`.
- **Banbyggaren (2026-12-06, READY_FOR_REVIEW).** Tobias: egna banor med
  hinder och koner, i ridhuset och på utebanan, bara webben, sparat lokalt
  (`docs/PRODUCT-CANON.md`, plattformsundantag).
  - **Byggvyn:** `src/banbygge.js`. Man öppnar den vid ridhusets sargport
    («Bygg egen bana») och vid utebanans grind. Byggvyn visar banan uppifrån,
    med bokstäverna i ridhuset.
    - Delarna placeras, väljs, dras, vrids 45° åt gången och får sin höjd.
    - Banan sparas i högst fem platser (`SPAR.banor`, som rensas vid laddning
      med `banorRensa`).
    - «Rid banan» kräver en hämtad och iordningställd häst.
  - **Ritten:**
    - `aktivBana()`, `hinderHojd()` och `stegaBana`, med Påskhoppets
      bedömning, går nu också i P3-ritten.
    - Protokollet räknar banans hinder; förut stod «/ 6» hårdkodat.
    - Efter sista hindret visas resultatet, och banan börjar om.
    - Kryss och oxer har egen geometri. Markbommar och koner är bara bild.
    - Ridhusets fasta hinder och koner bakas inte in medan den egna banan rids.
    - Lektionsmenyn är dold under den egna banan.
  - **Prov:** nytt `tools/banbyggetest.mjs`, i jobbet `ridning`.
    - `--muter-spara`, `--muter-fasta` och `--muter-ordning` ger rött.
    - Följande är gröna: `ridscentest`, `ridtest`, `lektionstest`,
      `lektionsparitet`, `lektion-e2e-test`, `kameratest`, `gardtest`,
      `gangtest`, `sprakgrind`, `sprakblandningtest`, `ljudtakttest`,
      `dressyrbokstavertest`, `uppdragstest`, `avsittningtest`,
      `ryttarvytest`, `bildmataretest`, `prestandatest`,
      `inredningsmodelltest`, `telefonsparrtest` och
      `testa-grindar-workflow`.
  - **Inte gjort:**
    - Byggvyns texter är bara på svenska, som tävlingens överlägg.
    - Banor kan inte delas mellan spelare.
    - Inget nummer syns vid hindren i 3D. Numret syns i byggvyn och på 2D-kartan.
    - Måtten på utebanan är `[REFERENCE GAP]`.
  - `JEV_DECISION: JEV_NOT_NEEDED`.
- **Fri ridning på den lilla utebanan, del B (2026-12-06, READY_FOR_REVIEW).**
  Tobias: «den lilla vid hagarna» och «fri ridning ute» (`docs/PRODUCT-CANON.md`,
  `references/site/BANIDENTITET.md`, som nu är LÖST för spelet).
  - Ridscenen ute är gårdens riktiga värld (`v3dGard`), förskjuten till hörnet
    av `UTEBANA` (`NO_LITEN`). Den generiska 20 × 60-banan med koner och grönt
    staket finns kvar bara som reserv.
  - Väggarna är banans mått, 18 × 24 m (`[REFERENCE GAP]`, inte uppmätt).
    Man sitter upp vid grinden (förut i hörnet av den stora ytan, `NO_STOR`).
  - Fri ridning: ingen lektionsmeny, ingen lektionsgrupp och ingen Ugneta ute.
    Dressyrtävlingen rids i ridhuset, och texterna är ändrade därefter.
  - **Prov:** `ridscentest` provar också utebanan. `--muter-ute` ger rött.
    Regressionen är grön: `ridtest`, `kameratest`, `lektion-e2e-test`,
    `dressyrbokstavertest`, `ljudtakttest`, `gardtest`, `gangtest`,
    `sprakblandningtest`, `prestandatest`, `inredningsmodelltest`, `laktartest`,
    `ryttarvytest` och `testa-grindar-workflow`.
  - **Bildrutetakt i ritten** (SwiftShader): 28,3 b/s ute. I ridhuset varierar
    mätningen mellan 22,9 och 27,0 b/s.
  - **Inte gjort:**
    - Underlagets färg (gul sand i spelet, ljusgrått grus på fotona) och
      staketets färg. De är delad data som också ändrar Roblox. Det tas som
      eget steg.
    - Banans mått är inte uppmätt.
    - 2D-kartan ritar fortfarande 20 × 60.
  - **Paritet:** Roblox har ingen ridning ute. Webbens uteridning har alltid
    varit bara webben. `JEV_DECISION: JEV_NOT_NEEDED`.
- **Rida i det riktiga ridhuset, del A (2026-12-06, READY_FOR_REVIEW).**
  Tobias: «ja» till att rida i samma ridhus som man går i, och på hela banan
  som i Roblox (`docs/PRODUCT-CANON.md`). Det här är Batch 2.2 i planen.
  - `s3ByggPlats("ridhus")` bygger gångvärldens ridhus (`v3dRidhus`) och
    ritar det förskjutet med dressyrlayoutens ankare (4,4; 0,15). Ridramen,
    lektionerna och hindren är oförändrade. Den gamla hallen (30 × 72 m,
    läktaren på fel sida) finns kvar bara som reserv när `varld3d.js` saknas.
  - `rita3D` ritar glas och halvgenomskinligt i ett andra pass och hoppar
    över granskningsytorna. Publiken sitter på läktarens bänkrader (K–H-sidan).
  - Väggarna i ridhusritten följer banan, 20 × 65,53 m (`ridBanMatt` i
    `src/game.js`). `RID_KANON` (20 × 60, som exporteras till Roblox) är
    orörd, och Ugneta står kvar 1,4 m bortom C, nu på banan.
  - **Prov:** nytt `tools/ridscentest.mjs` (jobbet `ridning`). `--muter-hall`
    och `--muter-langd` ger rött. `ridtest`, `kameratest`, `lektion-e2e-test`,
    `dressyrbokstavertest`, `ljudtakttest`, `kameralagetest`,
    `control-feel-test`, `avsittningtest`, `uppdragstest`, `gangposetest` och
    `kullningsgrind` är gröna.
  - `tools/ryttarvytest.mjs` (inte i CI) var redan rött före ändringen. Ögats
    gräns på 1,9 m skrevs innan ponnyerna blev mindre, och provet rider en
    knatteponny (1,35 m i manken, ögat 1,86 m). Gränsen räknas nu från
    mankhöjden, och provet är grönt.
  - **Bildrutetakt i ritten** (SwiftShader): 27,0 b/s mot 28,2 b/s med den
    gamla hallen.
  - **Paritet:** Roblox rider redan i det byggda ridhuset. Inga Roblox-filer
    ändras. `JEV_DECISION: JEV_NOT_NEEDED`.
- **Läktarbänkarna och tavlorna (2026-12-06, READY_FOR_REVIEW).** Tobias:
  «Gör läktarbänkarna och tavlorna också».
  - **Teorisalens två planscher:**
    - De är platta tryck. Det som gör dem lika är motivet, och det kan varken
      Tripo eller en målad ruta återge. Därför används fotot:
      `stall-inne-04` (inga personer) rätas upp med ramen
      (`tools/gor-stalltexturer.py`, `plansch-1.jpg` och `plansch-2.jpg`,
      `ubrf-foto` med samtycket).
    - Bilden läggs på framsidan av en tunn låda som fyller postens mått
      (`v3dPlanschModell` i `src/varld3d.js`). Planschernas ordning och åt
      vilket håll hästarna vetter är kontrollerat mot fotot.
  - **Läktarens bänkrader:**
    - Ett bänksteg ur Tripo (`8ab1a2ff`) skalas in i varje rads låda ur
      `laktarRader`, i längder om högst 2,5 m. Det ger 81 bänksteg.
    - Raderna och gåendet är oförändrade (delad regel med Roblox). Bara
      utseendet byts, och bara på webben.
    - Den norra delen har samma toning och golvflagga som förut, och siktgrinden
      och `laktartest` är gröna.
    - Tripos första bänk (`669ac118`) hade en fläckig textur. Även den andra är
      fläckig. Medelfärgen har skalats till `#5E4E38` [antagande: fotona är för
      mörka att mäta i]. Bedömningen är Tobias, och den gamla bänken kommer
      tillbaka om modellfilen tas bort.
    - Bänkarna lägger till ungefär 21 000 trianglar i ridhuset. Det är inte
      mätt på enhet.
  - **Inte gjort:**
    - Fotoväggen i uppehållsrummet och receptionens tavlor. Tripo misslyckades
      två gånger med vardera, och det enda fotot av fotoväggen (`stall-inne-01`)
      visar en person.
    - Whiteboardtavlorna, som är vita och därför inte kan bli mer lika.
  - **Prov:** `inredningsmodelltest` har ett nytt krav: bänkarna fyller sina
    lådor inom 2 cm, och `--muter-matt` ger rött. `laktartest`, `kameratest`,
    `ridtest`, `gangtest`, `lektion-e2e-test` och `prestandatest` är gröna.
    Stallgången går i 19,9 b/s utan brytaren och 14,3 med. Bygget är
    4 421 534 byte.
  - Inte bedömt på riktig enhet. Baslinjen ändras. Roblox rörs inte.
    `JEV_DECISION: JEV_NOT_NEEDED`.
- **Fler föremål ur Tripo (2026-12-06 eftermiddag, READY_FOR_REVIEW).**
  Tobias svarade «Då gör vi det!» på förslaget om fler föremål. Samma väg som
  inredningen nedan: datan styr läge, mått och kollision, och modellen skalas in i
  postens låda.
  - **Rättelse:** fotot av sadelkammaren (`stall-inne-03`, Drive `IMG_0137`) visar
    inga sadlar och inga träns. Där finns säkerhetsvästar på träpinnar och en
    stövelhylla. Sadlar ritas inte.
  - **Fyra nya modeller för sex poster:**
    - västraden (`sadel_vastkrokar`);
    - läktarens två orange stolar (`ridhus-inne-40`);
    - skåpgångens två vita stolar med röd-vit klädsel (`ridhus-klubb-01`);
    - stövelbänken (`ridhus-klubb-01`, `-14`).
    - Alla är gjorda ur text som beskriver fotot.
  - **Stövelhyllan** misslyckades tre gånger hos Tripo: två gånger ur text och en
    gång ur ett utsnitt av fotot. Den har kvar sin vanliga form.
  - **Inte gjort:**
    - Tavlorna: platta ramar, och Tripo kan inte återge motiven.
    - Läktarens bänkar: byggnadens stomme, som delas med Roblox via `laktarRader`.
    - `zon_hylla`: underlaget är ett antagande och det finns inget foto.
  - `tools/gor-inredning.py` tar nu materialets färgbild, eftersom en PBR-export
    har fler bilder. De gamla modellerna blir byte för byte desamma.
  - **Prov:** `inredningsmodelltest` ger 19 av 19 poster i stallet och 9 av 9 i
    ridhuset. Båda mutationerna ger rött.
  - **Prestanda:** 154 694 trianglar mot taket 160 000. Stallgången går i
    18,9 b/s utan brytare och 12,2 b/s med. Bygget är 4 373 544 byte.
  - Inte bedömt på riktig enhet. Baslinjen ändras. Roblox rörs inte.
    `JEV_DECISION: JEV_NOT_NEEDED`.
- **Inredningen ur Tripo och fasadskal (2026-12-06, READY_FOR_REVIEW).**
  Tobias: «använd tripo för att [göra] byggnaderna, stallet, ridhuset så
  likt som möjligt fotona … och även interiören». Han valde tre saker:
  inredning och fasadskal, taket 8 MB, bara webben. Se
  `docs/PRODUCT-CANON.md`.
  - **Vad och var står kvar i datan.** `src/inredning.js` är oförändrad:
    läge, mått, källfoto och klass per post, samma lista som Roblox bygger
    ur.
    - En Tripo-modell byter bara formen. Den skalas in i postens låda
      (bredd b, djup d, höjd h) på postens golvmitt och i dess riktning
      (`V3D_INRED`, `v3dInredNat` i `src/varld3d.js`).
    - Kollisionen ändras inte.
    - Saknas modellen ritas den vanliga formen.
  - **Nio föremål, 22 poster:**
    - uppehållsrummets två soffor, två bord och träponny;
    - teorisalens tre bord och tio stolar;
    - läktarens bommar, hinderstöd och returtunna;
    - ridhusets gröna skåp.
    - De gröna skåpen är gjorda ur ett beskuret foto
      (`ridhus-klubb-20`, utan personer). Texturen är Tripos projektion
      av fotot och märkt `ubrf-foto`.
    - Övriga är gjorda ur text som beskriver det fotot visar.
    - `stall-inne-01` har en person och används inte som bildkälla:
      träponnyn och soffan gjordes om ur text. Den första bildbaserade
      soffan fick dessutom med bråte ur fotot.
    - Växten misslyckades två gånger hos Tripo och har kvar sin vanliga
      form.
    - `tools/gor-inredning.py` gör modellerna: positioner som 16-bitars
      och normaler som 8-bitars heltal, bilden till texturröret.
  - **Fasadskalen** (`tools/gor-stalltexturer.py`, bara med
    `?realism=1`): stallets liggande panel ur `stall-entre-16` och
    ridhusets korrugerade plåt ur `ridhus-langsida-01`, båda utan
    personer och skyltar.
    - Rutorna är neutrala. Väggens färg står kvar, och rutan ger
      strukturen.
    - Taken har inget rent foto (det enda har registreringsskyltar) och
      behåller den målade plåten.
  - **Taket 8 MB** (`tools/build.py`, `tools/testa-texturbygge.py`).
    Bygget är 4 265 960 byte (50 % av taket).
  - **Prov:** nytt `tools/inredningsmodelltest.mjs` (CI, jobb `ridning`):
    - varje post med en modell ritas med den;
    - varje modells gränslåda är postens låda inom 2 cm;
    - varje modell används;
    - texturerna blir «klara».
    - `--muter-matt` och `--muter-lage` ger rött.
  - **Prestanda** (stallgången, SwiftShader): 20,9 b/s utan brytaren och 13,5
    med. Med brytaren ritas 153 926 trianglar. Taket i `tools/prestandatest.mjs`
    höjs från 150 000 till 160 000, med skälet skrivet i provet: stallets 18
    modeller lägger till cirka 13 000 trianglar. Stolen är omgjord med högst
    400 ytor (350 trianglar mot 1 328).
  - **Inte gjort och inte verifierat:**
    - Hela byggnader ur Tripo (Tobias valde bort det).
    - Takens fotoruta.
    - Växten.
    - Bokstavsstället och skyltarna, eftersom Tripo inte kan återge text.
    - Övrig inredning (skåp, hyllor, tavlor) har kvar sin form.
    - Utseendet är inte bedömt på riktig enhet.
    - Den visuella baslinjen ändras och behöver godkännas om.
  - `JEV_DECISION: JEV_NOT_NEEDED`.
- **A2 (kantutjämning) uppskjuten, inte löst i 0.1:** en FXAA-shader
  provades i post-kompositeringen men orsakade en mätbar, reproducerbar
  CI-regression i `tools/lektion-e2e-test.mjs` (headless, mjukvaru-
  rastrerad SwiftShader) — bekräftat två gånger på PR #308 och frånvarande
  på oförändrad `main` samma dag. Grundorsaken: `src/game.js:1311`
  klipper `dt` vid 0,05 s (≈20 fps); sjunker bildrutetakten under det på
  CI:s mjukvaruräknade rendering förlorar den ridna sträckan mot riktig
  tid, exakt det testets 60 s skrittfas mätte. Kantutjämning för den här
  rendervägen kräver ett prestandabudgeterat svar (nivåer, se planens
  Fas 3.0a) innan det kan läggas till utan risk för det låsta kravet
  "frame-rate-oberoende beteende" i CLAUDE.md. Kvarstår som öppen del av
  A2, inte avskriven.
- Nästa batcher (0.2 och framåt) kräver ingen ytterligare uppdatering av det
  här dokumentet förrän de öppnar en PR, men varje batch som rör delad
  `src/site.js`-geometri, ridkanon eller spelarbeteende måste redovisa
  Roblox-paritet enligt planens egna regler innan den är klar.

## Locked physical-test candidate

The current runtime candidate is re-locked after the assigned-horse guide fix.

- Runtime HEAD: **`7fdee3061898456631a914c9902e2363c6fd33a1`**.
- Checklist: [FINAL-PLAYTEST-CHECKLIST.md](FINAL-PLAYTEST-CHECKLIST.md).
- Roblox build identity `kallhash`: **`0ce4b14c93e2e7ef15e082c5dfd89120c010fa719099356f99b5c5a1f99540f7`**.
- In-game diagnostics must show prefix **`0ce4b14c93e2`**.
- Any later mapped Roblox-source change invalidates this lock and requires a new identity/checklist lock.

The candidate includes the reviewed lesson/teaching work, D1, D2a, D2b, D2c, D5 Option A/R1, B4a knockdown evidence, B4b R1 neutral disobedience evidence, B4c course-aware shadow judgment, D4a prize persistence foundation and the assigned-horse guide. Physical rows remain **NOT_TESTED** except where Tobias explicitly reports them.

## Physical gate A3

A3 is now in progress with Tobias.

Use only [FINAL-PLAYTEST-CHECKLIST.md](FINAL-PLAYTEST-CHECKLIST.md). PC, physical iPad and physical iPhone remain separate evidence. Local tests, source review and emulator evidence do not mark physical rows PASS.

## Current #266 package status

### A — first pass
- A2 candidate lock: current and re-locked through assigned-horse guide.
- A3 physical PC/iPad/iPhone test: **IN PROGRESS**.

### B — riding feel and measurement
- **B4a knockdown event: CHATGPT_REVIEW_ACCEPTED.**
- **B4b R1 neutral disobedience evidence: CHATGPT_REVIEW_ACCEPTED.**
- **B4c course-aware shadow consumer: CHATGPT_REVIEW_ACCEPTED.**
- Remaining B4 gaps are physical or later-scope: real pole behaviour/replication/calibration, circle/track logic and any balking decision.
- Shadow judgment remains non-official until a separate reviewed promotion after physical evidence.

### C — teaching and learning
- Concrete feedback, selected comparisons, event-bound advice, free-practice framing and multiple task lessons are built.
- Less-guidance is built where source geometry supports it.
- Remaining gaps require product choice, persistence/schema work, new measurement or final physical judgment.

### D — competition day
- **D1 A: Clear Round base rule profile: CHATGPT_REVIEW_ACCEPTED.**
- **D2a clear-round training ride: CHATGPT_REVIEW_ACCEPTED through R2.**
- **D2b pre-ride flow: CHATGPT_REVIEW_ACCEPTED.**
- **D2c aftercare handoff: CHATGPT_REVIEW_ACCEPTED.**
- **D5 Option A competition clothing: CHATGPT_REVIEW_ACCEPTED through R1.**
- **D4a prize/trophy persistence foundation: CHATGPT_REVIEW_ACCEPTED.**
- Warm-up remains blocked on verified mapping of UBRF's real "Lilla utebanan" or an explicit Tobias game-simplification decision.
- Real Clear Round rosette award remains blocked until physical knockdown/refusal evidence is verified and D2 is explicitly promoted from shadow to official.

### Runtime blocker fixes during Tobias QA
- **Assigned-horse guide: CHATGPT_REVIEW_ACCEPTED.**
  - one local marker only, on the assigned horse;
  - large gold ▼ plus horse name;
  - visible from spawn, hidden close/leading/mounted;
  - survives respawn and delayed/replaced horse model;
  - Studio engine properties verified; human visual quality still requires Tobias.

## Produktbeslut 2026-10-04 (ledning och manuell skötsel borttagna)

- Beslutet finns i [PRODUCT-CANON](PRODUCT-CANON.md), «Produktbeslut 2026-10-04».
- Genomförandet ligger på branch `claude/ta-bort-ledning-skotsel` (#265) och är
  `READY_FOR_REVIEW` först när den granskats; det är inte produktacceptans.
- P1 (ledd häst genom öppningar) är **NO_PORT**.
- Den fysiska testlistan i [FINAL-PLAYTEST-CHECKLIST.md](FINAL-PLAYTEST-CHECKLIST.md)
  innehåller rader för ledning och skötsel som inte längre gäller; den låsta
  kandidaten ovan är därför äldre än beslutet och måste låsas om.

## Limits

- No merge, publication or product acceptance is implied by source review.
- Do not award an official Clear Round rosette while knockdowns/refusals are not truthfully established.
- Do not let HinderObservation make course-aware sporting judgments.
- Do not promote B4c shadow output to official D2 judging without a separate review/decision.
- Do not silently map `UTEBANA` or `PADDOCK` to UBRF's "Lilla utebanan".
- Prize persistence may exist before awarding; no source path currently awards a real Clear Round prize.
- Competition results must stay deterministic, versioned and source-backed.

Historical gate material from #264 is preserved in [history/ACTIVE-GATE-20260926](history/ACTIVE-GATE-20260926.md).
