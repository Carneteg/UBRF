# UBRF — Product Canon

Det här dokumentet är den överordnade produktvisionen för UBRF-spelet. Vid konflikt mellan en bekväm implementation och den här visionen vinner visionen, om inte Product Owner uttryckligen beslutar något annat.

Nuvarande roller, behörigheter och testpolicy: se
[WORKING-AGREEMENT](WORKING-AGREEMENT.md). Daterade beslut nedan bevarar
produktens historia, men äldre personuppdrag eller testordrar återstartas inte.

## North Star

**Bygg ett rid- och hästspel där spelaren har roligt samtidigt som hon lär sig hur hästar faktiskt fungerar, hur man rider och vilket ansvar och vilka plikter som följer med hästlivet. Allt utspelar sig på UBRF, som ska återskapas så verklighetstroget som det tillgängliga källmaterialet tillåter.**

Det ska kännas som att få vara på en riktig ridskola — inte som att läsa en digital lärobok och inte som att köra ett generiskt hästfordon.

## De fyra produktpelarna

### 1. Fun first — men aldrig tomt

Spelet måste vara roligt att spela även för någon som inte öppnar det för att studera.

Ridningen ska kännas mjuk, levande och tillfredsställande. Hästarna ska ha personlighet och beteende. Spelaren ska vilja rida en gång till, förbättra något, lära känna en häst, klara en övning eller hjälpa till i stallet.

Ingen mekanik får försvaras enbart med att "så fungerar det i verkligheten" om den i spel blir monoton, otydlig eller onödigt frustrerande. Den verkliga handlingen ska översättas till ett bra spelmoment utan att dess innebörd förvanskas.

### 2. Learning by doing

Kunskap ska i första hand läras genom handling och konsekvens, inte genom långa texter eller quiz.

Spelaren ska successivt kunna lära sig bland annat:

- hästens beteende, signaler och temperament,
- säkerhet runt hästar,
- visitering och daglig kontroll,
- ryktning och hovvård,
- sadling, tränsning och utrustning,
- fodring, vatten och grundläggande hästvälfärd,
- stallrutiner och ordning,
- hur man leder och hanterar en häst från marken,
- gångarter, hjälper, balans, sits och kontakt,
- ridvägar, ridbanans regler och ridlärarens instruktioner,
- dressyrens grundprinciper,
- hoppning och anridning,
- uteritt och underlag,
- hästens dagsform, stress, trötthet och återhämtning,
- ansvar före och efter ridning,
- etikett och säkerhet på en riktig ridskola.

Listan är långsiktig produktomfattning, inte ett krav att bygga allt samtidigt. Funktioner ska införas stegvis och först när kärnupplevelsen förblir tydlig och rolig.

### 3. Responsibility is gameplay

Att ha med hästar att göra innebär plikter. De ska inte ligga som dekoration runt ridningen — de är en del av spelet.

Spelaren ska förstå sambandet:

**hur jag tar hand om hästen → hur hästen mår → hur hästen beter sig → hur ridningen känns och går.**

Exempel: dålig förberedelse kan ge sämre dagsform eller obehag; rätt visitering kan upptäcka ett problem; felaktig utrustning ska märkas; efterarbete ska ha betydelse.

Konsekvenser ska vara pedagogiska och begripliga, inte slumpmässiga straff. Spelet ska förklara vad som hände genom världen, hästen och handledningen.

### 4. UBRF is the world

UBRF är inte inspiration till spelplatsen. **UBRF är spelplatsen.**

Målet är maximal verklighetstrohet i:

- anläggningens layout,
- byggnadernas placering och proportioner,
- fasader, tak, portar, fönster och färger,
- stallgång, boxar och relevanta interiörer,
- ridhus och ridbanor,
- vägar, hagar, parkering, entréer och omgivning,
- verkliga namn på platser och funktioner,
- hur man rör sig mellan platser,
- stallrutiner och den sociala logiken på en svensk ridskola.

**Verkligheten är facit.** Foton, film, ritningar, satellitbilder, platsdata och verifierade uppgifter väger högre än estetisk bekvämlighet.

"100 % likt" är ett fidelity-mål, inte tillåtelse att hitta på. Om underlag saknas ska delen markeras som `[REFERENCE GAP]` eller `[antagande]` och inte presenteras som verifierad verklighet. När nytt källmaterial kommer ska antagandet ersättas.

Regel mot falsk precision: exakt kodvärde får inte beskrivas som exakt verklighetsmått
om källan bara stödjer proportion eller intervall.

## Hästen är spelets kärna

Hästen får aldrig kännas som ett fordon med hästmodell ovanpå.

Kärnan som alltid prioriteras före nya features:

1. input,
2. respons,
3. acceleration och inbromsning,
4. sväng och viktförskjutning,
5. gångartsövergångar,
6. animation och hovkontakt,
7. ryttarens rörelse,
8. kamera,
9. ljud och fysisk feedback.

En spelare ska kunna känna skillnad mellan halt, skritt, trav och galopp utan att behöva läsa HUD:en.

## Realism vs spelbarhet

När realism och spelbarhet verkar krocka ska teamet inte automatiskt välja den ena.

Först ska frågan vara: **kan den verkliga principen uttryckas på ett enklare och roligare sätt utan att bli fel?**

Bra förenkling:
- komprimerar tid,
- minskar upprepning,
- gör återkoppling tydligare,
- behåller orsak och konsekvens.

Dålig förenkling:
- lär spelaren något som är fel,
- gör hästen till ett fordon,
- tar bort ansvar utan anledning,
- låter riskfyllda handlingar passera som korrekta,
- hittar på UBRF-detaljer som inte är verifierade.

## Progression

Progression ska i första hand vara **ökad kompetens och självständighet**, inte större siffror.

En ny spelare får hjälp och gör en sak i taget. Med erfarenhet förväntas hon själv komma ihåg fler moment, förbereda hästen bättre, läsa hästens signaler, rida mer precisa övningar och ta större ansvar.

Det ska kännas som att gå från nybörjare på ridskola till en trygg och kunnig hästmänniska.

## Plattform: Roblox + HTML/webb

**Roblox är den primära spelplattformen. Det är där UBRF-spelet i första hand ska spelas och där Roblox-versionen är ett förstaklassresultat — inte en senare port.**

Samtidigt ska samma kärnupplevelse vara **spelbar via HTML/webben**. Webbversionen är alltså inte bara ett internt prototypverktyg. Den ska kunna öppnas, provas och spelas utan Roblox-klienten och fungerar samtidigt som en snabb utvecklings-, QA- och delningsyta.

Plattformskontrakt:

- Roblox = primär spelplattform.
- HTML/webb = riktig spelbar parallell distribution.
- Kärnloop, hästlogik, lärande, ansvar, UBRF-värld och centrala gameplayregler ska motsvara varandra.
- Input, rendering, UI och teknisk implementation får vara plattformsspecifika.
- Gameplayparametrar och acceptance criteria ska hållas motoroberoende där det är rimligt.
- Ingen ny funktion får betraktas som fullständigt produktklar om den gör den avsedda kärnupplevelsen omöjlig att hålla fungerande på den andra spelbara ytan utan uttryckligt produktbeslut.
- Webb får användas för snabb iteration, men beslut får inte leda till att Roblox behandlas som en framtida eftertanke.
- Roblox får inte heller bli skäl att låta HTML/webbversionen förfalla till en icke-spelbar demo.

### Tidsbegränsat produktbeslut 2026-09-22: Roblox först

> Historik. Webbpausen upphörde 2026-09-28. Tobias bekräftade samtidig leverans 2026-12-13.

**Under etappen fram till verifierad First Playable är Roblox det enda aktiva
leveransmålet.** Beslutet är Tobias och förmedlat i PR #264, kommentar
`5779749429`. Det tar tillfälligt företräde framför kravet ovan att en ny
kärnfeature måste hållas möjlig på båda ytorna innan Roblox går vidare.
Tvåplattformsmålbilden står kvar; det är ordningen som ändras, inte målet.

**1 · Aktivt mål och vad pausen omfattar.** PC och iPad är två kontrollsätt i
samma Roblox-spel, inte två spelimplementationer. Pausat: nya webbfeatures, och
kravet att varje ny Roblox-funktion samtidigt implementeras på webben. Webben
bevaras i befintligt skick som spelbar referens och framtida distribution.
Pausen är **inte** tillstånd att radera, avveckla, publicera om eller medvetet
försämra webbversionen.

**2 · Undantaget.** Gemensamma ridregler, hästdata och källstyrd geometri
behåller sin kanoniska källa. Nödvändiga ändringar i delade källfiler,
generering och export är tillåtna inom aktivt scope även när filen ligger under
`src/`. Ingen andra Luau-sanning får skapas och ingen befintlig synkkontroll
kopplas bort. Befintliga tester och regressionsskydd behålls: en fallerande
kontroll får inte raderas, hoppas över eller kallas godkänd, och en
webbregression som våra ändringar orsakar ska fortfarande åtgärdas.

**3 · Nuvarande arbetsorder och ansvarig.** First Playable Session Closure,
PR #264, kommentar `5779419152`. Implementatör: **Claude**, en skrivande ägare.
Review: ChatGPT. Acceptans: Tobias.

**4 · Vad som återstår för First Playable, och vilket bevis som krävs.**
Åtkomlighet för Roblox touchkontroller, inklusive närområdeslistan mot
gåspaken. Därefter ett sammanhängande spelpass i en **fryst, identifierad
testbuild**: start, rörelse, gångarter, styrning, broms, avsittning, ny
ritt/respawn, och stall → utrustning → dörr → ledning → ridhus. PC, fysisk
touch och två spelare redovisas **separat**. Rörelsesäkerheten ska lösas före
öppet multiplayer. Robotkörda tester, DataModel-kontroller, faktisk fysik,
UI-interaktion och Tobias game feel hålls åtskilda; `NOT_TESTED` är inte PASS.

**5 · Återstart.** Att ta upp webbfeatures igen kräver ett **nytt**
produktägarbeslut. Ingen arbetsström startar automatiskt när den här etappen
levererats.

Beskriv aldrig en saknad webbimplementation som genomförd paritet. Under
etappen redovisas den som en **medveten, tidsbegränsad avvikelse** med
hänvisning hit.

### Produktbeslut 2026-09-28: Roblox och webb uppdateras samtidigt

Det tidsbegränsade Roblox-först-undantaget från 2026-09-22 är **avslutat och
ersatt för allt framtida arbete**.

Från och med detta beslut gäller följande stående regel:

- Varje ändring som påverkar produktbeteende, gameplay, spelarföde,
  instruktioner, UI, lokalisering, hästhantering, lektioner, miljöbeteende
  eller annan spelbar upplevelse ska implementeras och verifieras på
  **både Roblox och HTML/webb i samma leverans**.
- Roblox är fortsatt primär spelplattform och är facit när versionerna har
  driftat, men en Roblox-ändring är inte färdiglevererad förrän webben är
  uppdaterad till motsvarande produktutfall.
- En webbändring som påverkar den gemensamma spelupplevelsen ska på samma sätt
  föras över till Roblox i samma leverans.
- Rendering, input och teknisk implementation får skilja sig mellan
  plattformarna, men spelarens avsedda regler, flöde, instruktioner och
  produktutfall ska motsvara varandra.
- Om identiskt beteende verkligen inte är möjligt av tekniska plattformsskäl
  krävs ett **uttryckligt produktägarbeslut från Tobias**. Skillnaden ska
  dokumenteras som ett plattformsundantag med motivering och samma avsedda
  spelarutfall.
- Ingen ensidig plattformsändring får lämnas som normal backlog eller
  "paritet senare".
- Varje handoff ska redovisa Roblox-filer, webbfiler, parity-kontroll,
  relevanta tester/build för båda plattformarna och eventuella uttryckligen
  godkända undantag.

Detta beslut ersätter punkt 1 och 5 i «Tidsbegränsat produktbeslut 2026-09-22»
i den mån de pausar samtidig webbleverans. Den historiska texten ligger kvar
för spårbarhet men är inte längre aktuell arbetsorder.

### Produktbeslut 2026-09-26: completion first

Beslutet är Tobias, förmedlat i PR #264, kommentar `5843082008`.

**Ordning:**
1. infrastruktur
2. instruktör
3. tävling
4. hus
5. byggnader och området
6. utrustning
7. häst
8. ett samlat slutspeltest

**Scope:** hela anläggningen och alla arbetspaket i #266, inklusive F1–F3,
NPC-medtävlare och multiplayer.

**Ersätter:**
- punkt 3–4 ovan, som krävde upprepade speltest inför varje steg,
- kravet att #264 ska vara accepterad och mergad innan #266 påbörjas. Det
  gäller för implementation, inte för release.

**Historik.** Webbpausen som gällde 2026-09-26 upphörde 2026-09-28. Punkt 2 om gemensamma källor och regressionsskydd består.

Status, grindar och slutprovfall per komponent finns i den låsta
leveransmatrisen, `docs/LEVERANSMATRIS.md`.

Se även `docs/ASSET-SOURCE-OF-TRUTH.md` för material- och datakällor.

### Produktbeslut 2026-10-04: ledning och manuell skötsel tas bort

Beslutet är Tobias, efter att ledningsfelet i #265 reproducerats
(`265_LEADING_BLOCKER_REPRO_READY_FOR_CHATGPT_REVIEW`).

**Beslut:**
1. **Ledning tas bort helt** ur spelet, på både Roblox och webb: ingen
   ledprompt, inget koppel, ingen ledlektion, inget ledningsminne.
2. **Manuell skötsel tas bort** som spelarhandling: hälsa, känn över, ryktning,
   hovar, sadling och tränsning görs inte längre av spelaren.
3. Spelaren väljer **«Rida nu»**. Stallet gör hästen redo och hästen står i
   ridhuset när ritten börjar. Spelaren leder den inte dit.
4. Ledlektionen och ledningsminnet tas bort helt.

**Gäller oförändrat — får aldrig tas bort:**
- välfärdsstopp: en häst som stallet ser är sjuk, halt eller inte redo rids inte,
- säkerhetsgrindar och fysisk sanning om var hästen står,
- hästen är alltid korrekt och säkert förberedd när ritten börjar,
- spelet lär aldrig ut fel hästhantering.

**Ersätter:**
- pelare 3 «Responsibility is gameplay» i den del som kräver att spelaren
  själv utför plikter, och raden «hur man leder och hanterar en häst från
  marken» i pelare 2,
- «manuellt utförande är frivilligt» i FUN FIRST-beslutet 2026-09-14: det
  manuella utförandet finns inte längre, bara det som stallet gör åt spelaren,
- ledningssteget i punkt 4 ovan: stall → utrustning → dörr → ledning → ridhus
  blir stall → «Rida nu» → ridhus.

**Hästkunskap (Tobias, senare 2026-10-04):** skötsel före ritten förblir
borta ur ridflödet. Hästkunskapen kommer tillbaka som interaktiva
teorirumslektioner; första genomförandet ger en permanent kunskapsrosett.
Rosetter är samlar-/progressionsbelöning, inte direkt ridbonus. Teorirummet är
inte byggt än och ingår inte i #288.

**Eftervård efter ritten gäller oförändrat (#273 S3):** valet «Stallet tar
hand om henne» (utan straff) eller «Ta hand om henne själv» är kvar på båda
plattformarna. Beslutet om ledning och skötsel gäller bara förberedelsen före
ritten.

**Konsekvens för #265:** P1 (topologi för ledd häst) förlorar sin grund och är
**NO_PORT, obsolet genom produktbeslut** (ChatGPT-order 2026-10-04 på #265). Den
äldre trafik-/gångzonstopologin för ledda hästar portas inte. P2 och P5
påverkas inte.

**Genomfört (branch `claude/ta-bort-ledning-skotsel`):** på både Roblox och webb
har startskärmen ett enda val, «Rida nu»; hälsa, kolla, rykta, kratsa,
hämtning och påläggning av sadel och träns samt ledning finns inte som
spelarhandlingar; ledlektionen och ledningsminnet är borta; hästen står kvar vid
sargporten i ridhuset. Välfärdsstopp och säkerhetsgrindar är oförändrade.
Kvarvarande, medvetet orörda delar redovisas i leveransrapporten på #265.

**Leverans:** Roblox och webb i samma leverans (se 2026-09-28). Äldre
sparfiler som innehåller ledningsdata ska tåla att läsas: datat ignoreras,
spelaren förlorar ingenting annat. Plan och steg: kommentar på #265.
Historiska dokument (`docs/LEADING-LESSON-CONTRACT.md`,
`docs/LEADING-MEMORY-CONTRACT.md`) ligger kvar för spårbarhet men gäller inte.

### Produktbeslut 2026-12-06: webbspelet stöder dator och surfplatta, inte telefon

Tobias 2026-12-06: «I en mobil är spelet ospelbart men stöd bara dator och
ipad och liknande enheter i den storleken.» Han svarade samma dag på två
följdfrågor:

- Webbspelet är **helt spärrat på telefon**. Det visar ett meddelande om
  att spelet spelas på dator eller surfplatta, och spelet startar inte.
  Det finns inget kringgående.
- Beslutet gäller **bara webben**. Roblox mobilapp lämnas som den är. Det
  är ett uttryckligt plattformsundantag från paritetsregeln.

En telefon är här en pekskärm vars kortaste sida är under 600 CSS-pixlar
`[antagande]`. Den minsta iPaden (mini) har 744. Ett litet fönster på en
dator utan pekskärm spärras inte. Implementation: `src/enhet.js`. Prov:
`tools/telefonsparrtest.mjs`. Telefonlayouten underhålls inte längre, och
proven mäter iPad och dator.

### Produktbeslut 2026-12-06: personerna är realistiska modeller, som standard

Tobias 2026-12-06: «Now the rider needs to be more realistic and
humanized instead of blocks». Han svarade samma dag på tre följdfrågor:

- **Metod:** AI-modeller som Jack (Tripo), riggade och animerade.
- **Omfattning:** alla personer.
- **Synlighet:** som standard, inte bakom `?realism=1`.

Ryttaren bär alltid hjälm. Kläderna följer karaktärsskaparen: kavaj,
byxa, hy och hjälm. Modellerna är generiska personer och föreställer
ingen verklig person. Gäller webben. Roblox-avatarerna lämnas som de är,
ett plattformsundantag i linje med att webben är i fokus (Tobias
2026-12-06).

### Produktbeslut 2026-12-06: hästarna är modeller, som standard

Tobias 2026-12-06: «gör hästarna också till AI-modeller som standard».
Alla hästar ritas ur en gemensam, riggad Tripo-modell. Varje häst får sin
päls, man, bläs och sina strumpor ur spelets hästdata. Det gäller också
Jack, vars egen modell ersattes av den gemensamma (byggets tak och
prestandan).

**Rörelsen är spelets, inte modellens.** Benen, halsen och svansen styrs
av samma gångartsräkning som förut (`GANGFAS`, `s3BenForskjut`,
`s3HuvudLokal`). Fotföljden i skritt, trav och galopp är alltså
oförändrad. Modellens proportioner är Tripos `[antagande]` och inte
uppmätta på någon UBRF-häst. Gäller webben; Roblox lämnas som det är
(Tobias 2026-12-06).

### Produktbeslut 2026-12-06: ponnyerna är mindre och ponnylika

Tobias 2026-12-06: «gör ponnyerna mindre och mer ponnylika också».
Ponnyerna har en egen modell och ritas i sin kategoris mankhöjd. Talen
är mitten av kategorins spann (B, C eller D), eftersom källan saknar
ponnyernas mankhöjd.

### Produktbeslut 2026-12-06: inredningen ur Tripo, fasadskal, taket 8 MB

Tobias 2026-12-06: «använd tripo för att [göra] byggnaderna, stallet,
ridhuset så likt som möjligt fotona och bilderna och även interiören».
Samma dag valde han tre saker:

- **Metod:** inredning och fasadskal, inte hela byggnader. Byggnadernas
  form, dörrar, fönster och kollision ligger kvar i datan.
- **Storlek:** taket för den byggda filen höjs från 4 MB till 8 MB.
- **Plattform:** bara webben.

Inredningen är kvar i `src/inredning.js`: vad som står var, hur stort det
är och från vilket foto. Tripo ger bara formen, och modellen skalas in i
postens egen låda. Fasadernas fotorutor följer de andra fotomaterialen och
visas bara med `?realism=1`.

### Produktbeslut 2026-12-06: man rider där man går — det riktiga ridhuset och den lilla utebanan

Tobias, 2026-12-06:

1. **Man rider i samma ridhus som man går i.** Webbens egna ridhall
   (30 × 72 m, spegelvänd) tas bort. Ridscenen är gångvärldens ridhus,
   förskjuten till dressyrlayoutens ankare vid A — som i Roblox
   (`Ridhusplats.luau`).
2. **Man rider på hela banan**, 20 × 65,53 m, fram till norra sargen, som
   i Roblox. Dressyrlayouten 20 × 60 och lektionerna ligger kvar
   förankrade vid A.
3. **Spelets utebana är den lilla banan vid hagarna** (`NO_LITEN`). Måttet
   är fortfarande `[REFERENCE GAP]` (ca 18 × 24 m). Där rider man fritt;
   lektioner och dressyrtävling rids i ridhuset, eftersom volter,
   serpentiner och dressyrprogram inte ryms på den lilla banan.

Referens: Drive-bilderna av banorna, flyttade till `references/` (de utan
personer). Roblox rider redan i det byggda ridhuset; webben kommer ikapp.

### Produktbeslut 2026-12-06: spelaren bygger egna banor (ursprunglig webbversion)

Tobias, 2026-12-06: «gör så att spelaren kan bygga sina egna banor också».
Han valde hinder och koner, i ridhuset och på utebanan, bara webben,
sparat lokalt.

- Banbyggaren (`src/banbygge.js`) har följande delar: rakt hinder, kryss,
  oxer, markbom och kon. Hindren numreras i den ordning de läggs ut, med höjd
  0,30–1,00 m. Banorna sparas i profilen, högst fem per plats.
- En egen bana rids med samma bedömning som Påskhoppet: vägran, rivning,
  ordning och tid. Ridhusets framställda hinder och koner står inte kvar
  medan den rids.
- **Plattformsundantag (Tobias uttryckliga val «webben, sparas lokalt»):**
  lokal sparning och utebana på webben. Beslutet om ridhuset utökades 13 december.

### Produktbeslut 2026-12-13 om paritet och rörelse

Både Roblox och webb är aktiva. Tobias bekräftar 2026-09-28 års regel om samma leverans och gör realistiska rörelser och ridstilar till uttryckliga mål. Styrningen ska vara lätt och rolig. Tidigare särskilda plattformsbeslut bedöms var för sig. Se [arbetsavtalet](WORKING-AGREEMENT.md) och [planen](PLAN-STRIDEWAY-KLASS.md).

Star Stable är kvalitetsreferens. Blackrock Jack är först, med egen modell. Enkel styrning och valfri kontroll av sits, diagonal och fattning. Dressyr och hoppning först. Tobias har valt båda långsidorna inne på stora banan vid Husbyvägen för fyrsprång i spelet. Sakta av före hörnen. Behåll spärren i ridhuset, på lilla banan och utanför dessa sträckor. I ridhuset ska spelaren kunna bygga och rida en egen bana samt välja en följd av de uppsatta bokstäverna på båda plattformarna. En egen ridväg är frivillig träning, utan ny betygsättning. [Delbyggets status och skillnader](JACK-RIDVAG-KONTRAKT.md).

## Beslutsfilter

Före en större feature eller ändring ska ChatGPT och Claude kunna svara ja på minst följande:

1. Gör detta spelet roligare, tydligare eller mer levande?
2. Lär spelaren något sant om hästar, ridning, ansvar eller UBRF — eller stödjer det tydligt en sådan upplevelse?
3. Stämmer det med verkligheten eller är eventuella antaganden tydligt markerade?
4. Förbättrar det kärnloopen snarare än att bara öka mängden innehåll?
5. Är designen rimligt konsekvent mellan Roblox och den spelbara HTML/webbversionen?

Om svaret är nej på flera punkter ska arbetet normalt inte prioriteras.

## Definition of success

UBRF är framgångsrikt när en spelare kan säga båda dessa saker:

> "Det är kul att vara här och rida. Jag vill spela igen."

och

> "Jag kan faktiskt mer om hästar och vad det innebär att ta hand om dem än innan jag började spela."

En person som känner den verkliga UBRF-anläggningen ska dessutom känna igen var hon är utan att behöva få det förklarat.
