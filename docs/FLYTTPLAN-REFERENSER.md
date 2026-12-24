# Flyttplan: referensbilderna till privat förvaring

Status 2026-12-14: Tobias har sagt ja till steg 2–4 (#316). Steg 2 är klart:
`references/` finns i det privata repot `Carneteg/ubrf-referenser`, kontrollsummorna
gröna. Steg 3 är mergat (#335). Steg 4 levereras i två PR:er: 4a (grenen
`claude/flytt-steg4-media`) tar bort de 432 mediafilerna under `references/` och de
81 exakta kopiorna i `docs/visual-gate/` och lägger spärren i `tools/kolla-referenser.py`;
4b (grenen `claude/flytt-steg4b-jamforelsebilder`) flyttar de tio jämförelsebilderna (se sist). Steg 5 är inte gjort.
Underlag: ägarbeslut 2026-12-13 i #316 («källbilderna ska förvaras privat,
speldistributionen hålls separat och publik, ingen radering, vänta med att
ändra synlighet eller historik tills planen är granskad»). Ersätter
[BESLUT-BILDMATERIAL](BESLUT-BILDMATERIAL.md) från 2026-08-31 när Tobias sagt ja.
Mätt på main `cc08723`, 2026-12-14.

JEV_DECISION: `JEV_NOT_NEEDED` – flytt av filer och CI-åtkomst, inget beslutslager.

## Det viktigaste först

**Att flytta filerna ur main gör dem inte privata.** Repot är publikt och
varje bild finns kvar i git-historiken, i redan hämtade kloner och i
GitHubs cache. Bara en omskrivning av historiken tar bort dem därifrån, och
den räknas som radering och ändrad historik. Den ingår inte i planen och
kräver ett eget beslut (steg 5). Steg 1–4 minskar exponeringen framåt,
inte bakåt.

## Nuläge (fakta, uppmätt)

| Plats | Innehåll | Storlek |
| --- | --- | --- |
| `references/buildings/` | 215 foton (ridhus 102, stall 113) | 103 MB |
| `references/video/` | 5 filmer (.mov) och 192 nyckelrutor | 68 MB |
| `references/omnejd/` | 14 foton | 13 MB |
| `references/plans/` | 6 planritningar och derivat | 6,1 MB |
| `docs/visual-gate/` | 193 bilder, varav 37 exakta kopior av filer i `references/` | 56 MB |
| `assets/textures/` | 34 texturer, 17 med källa `ubrf-foto` (fotopixlar, klubbens samtycke) | – |
| `audits/bilder/`, `qa/`, `docs/golden-views/` | jämförelsebilder, inga exakta kopior | – |

Inga forkar (2026-12-14). Ingen enskild fil över 26 MB, så ingen Git LFS behövs.
Integritetsunderlaget i #316: 28 manifestposter har flaggan personer och 4
flaggan skyltar. 26 foton och alla 24 originalfilmer är redan `[DRIVE-ONLY]`.

Verktyg och grindar som läser bildfilerna (inte bara text):

- `grindar.yml` steget «Referenschecksummor» (`sha256sum -c` i `references/`)
- `tools/kolla-referenser.py` (CHECKSUMS och Drive-manifestet mot filerna)
- `tools/kolla-nyckelbilder.py` (VERIFIED kräver granskad nyckelbild)
- `tools/kolla-visuell-grind.mjs` via `qa/visual-gate/kameror.json` (filen finns)
- `tools/testa-texturbygge.py` (fotokällan till varje `ubrf-foto`-textur finns, obligatorisk i `grindar.yml`)
- `tools/fototexturtest.mjs` (samma för stallgångens fotomaterial, obligatorisk i `grindar.yml`)
- `tools/gor-stalltexturer.py` (gör stallets och ridhusets texturer, körs för hand)
- `tools/f02-planmatning.py` (planritningen)
- `tools/convert-photos.sh` (skriver nya foton till `references/`)

Webbpaketet och Roblox läser inga referensbilder vid körning. `tools/testa-webbpaket.py`
fäller redan ett paket som innehåller `references/`.

## Mål

1. Foton, filmer och nyckelrutor från UBRF ligger i en privat förvaring.
2. Det publika repot behåller det som behövs för att bygga och granska utan
   bilderna: byggnadskort (`KORT.md`), `SITEPLAN.md`, manifest, kontrollsummor,
   licenser och spelets texturer.
3. Alla grindar fungerar som i dag för den som har åtkomst, och faller stängt
   (rött, aldrig grönt) när åtkomst saknas.
4. Inget raderas. Varje fil går att återskapa byte för byte (sha256).

## Rekommendation: privat GitHub-repo

Förvaring: nytt privat repo, till exempel `Carneteg/ubrf-referenser`, med samma
sökvägar som i dag under `references/`. Samma mönster som Zeus-private.

Skäl: ingen ny kostnad (privata repon ingår i nuvarande konto), versionshistorik
och kontrollsummor fungerar som i dag, och granskare med åtkomst öppnar bilderna
på samma sätt.

Alternativet Supabase Storage (privat bucket i UBRF-projektet) passar
`public.reference_assets`, men ger en ny lagringsyta att styra och kan kosta
pengar över gratisnivån. Väljs bara om Tobias vill det.

**Viktigaste risk:** CI behöver en hemlig nyckel (deploy-nyckel eller
finkornig token med läsrätt till bara det privata repot) för att hämta
bilderna. Tobias skapar den; den skrivs aldrig i repot eller i PR:er. Fel nyckel
eller utgången nyckel gör grindarna röda tills den byts.

## Steg

Varje steg är en egen PR eller ett eget Tobias-moment. Steg 2 och senare kräver
Tobias ja till planen.

**Steg 1 – Planen granskas (denna PR).** Bara dokument. Ändrar ingen synlighet.

**Steg 2 – Privat kopia (Tobias).** Tobias skapar det privata repot och CI-nyckeln
(lagras som Actions-hemlighet, till exempel `UBRF_REFERENSER_NYCKEL`). Claude
kopierar `references/` dit med oförändrade sökvägar och visar att
`sha256sum -c CHECKSUMS.sha256` är grönt i kopian. Det publika repot ändras inte.

**Steg 3 – Verktygen läser en konfigurerbar rot (PR).**
- En gemensam rot för referensmedia: miljövariabeln `UBRF_REFERENSER`, standard
  `references/` (oförändrat beteende tills steg 4).
- CI hämtar det privata repot till `references-privat/` med nyckeln och sätter
  variabeln. Saknas nyckel eller filer: steget faller med tydligt fel. Aldrig
  hoppa över.
- Textfilerna (`KORT.md`, `SITEPLAN.md`, manifest, CHECKSUMS) stannar publikt;
  verktygen läser text från repot och media från roten.
- Alla konsumenter i listan ovan läser media via roten, även
  `testa-texturbygge.py` och `fototexturtest.mjs`.
- Test: i en isolerad kopia där mediafilerna under `references/` och de 37
  kopiorna i `docs/visual-gate/` är borttagna och roten pekar på den privata
  kopian ska alla grindar vara gröna. Annars kan en grön körning bero på att
  den publika kopian finns kvar. Negativ kontroll: saknad rot ger rött.
- Steg 4 godkänns inte förrän det isolerade provet är grönt.

**Steg 4 – Media bort ur main i det publika repot (PR, Tobias ja).**
- Ta bort jpg/mov/png under `references/` och de 37 exakta kopiorna i
  `docs/visual-gate/` ur main. Filerna finns kvar i det privata repot och i
  historiken – det är därför inte radering.
- Lägg en grind som fäller PR:er som åter lägger referensmedia i det publika
  repot (samma kontrollsummor som i `CHECKSUMS.sha256`).
- `docs/visual-gate/` och `audits/bilder/`: gå igenom övriga jämförelsebilder.
  Bilder som visar foton från UBRF flyttas på samma sätt; bilder som bara visar
  spelet stannar.
- `assets/textures/` stannar: texturerna är spelets distribution och har klubbens
  samtycke (`assets/textures/KALLOR.tsv`). De 17 texturerna med fotokälla
  kontrolleras för hand en gång på person, skylt och namn i samma PR.
- Uppdatera `ASSET-SOURCE-OF-TRUTH.md`, `CLAUDE.md` (avsnitten om `references/`)
  och `references/README.md` i samma PR.

**Steg 5 – Historiken (eget beslut, ingår inte).** Ta bort bilderna ur den
publika historiken (till exempel `git filter-repo` och tvingad push), eller göra
hela repot privat med en separat publik speldistribution. Båda är radering eller
ändrad synlighet och väntar på Tobias. Underlag tas fram först när han ber om det.

## Utanför planen

- Ingen ändring av repots synlighet, ingen tvingad push, ingen omskrivning av historik.
- Inga nya köp. Supabase Storage bara efter Tobias val.
- Ingen ändring av spelet, webbpaketet eller Roblox. Paritet påverkas inte.
- Drive-materialet rörs inte.

## Frågor till Tobias

1. Ja till privat GitHub-repo som förvaring (rekommenderat), eller Supabase Storage?
2. Ja till steg 2–4 i den här ordningen?
3. Ska steg 5 (historiken) utredas nu eller vänta?

Verifierat i molnet: storlekar, antal, kopior (sha256) och vilka verktyg som läser
bilderna. Inte verifierat: att GitHubs cache och externa kloner saknas (går inte
att se härifrån).

## Steg 3 – så fungerar det (2026-12-14)

- `tools/referensrot.py` och `tools/referensrot.mjs`: foton och filmer (jpg, jpeg,
  png, mov, mp4) under `references/` läses från `UBRF_REFERENSER` om den är satt,
  annars från `references/` i repot. Textfilerna läses alltid ur repot. Satt men
  saknad rot avbryter med `REFERENSROT SAKNAS`.
- CI (`grindar.yml`, jobben grindar och ridning, och `visuell-grind.yml`) hämtar
  det privata repot till `references-privat/` med `UBRF_REFERENSER_NYCKEL` och
  sätter `UBRF_REFERENSER=references-privat/references`. Utan nyckel faller hämtningen.
- Screenshot-paketet (publik artifact) kopierar bara bilder som finns i det publika
  repot. Media ur det privata repot läggs aldrig i en artifact.
- Lokalt: utan variabeln används den publika kopian som förut, tills steg 4.
  Med en lokal klon av det privata repot: `export UBRF_REFERENSER=<klon>/references`.
- Kontrollen av de exakta kopiorna i `docs/visual-gate/` hittade 81 filer (37 unika
  bilder, flera av dem i flera kopior). Alla 81 ingår i steg 4.

## Steg 4b – genomgång av jämförelsebilder och fototexturer (2026-12-16)

Gjord på main `61ffd67` (efter steg 4a, #337). Varje bild öppnad och bedömd för hand.
JEV_DECISION: `JEV_NOT_NEEDED` – genomgång av filer, inget beslutslager.

**Jämförelsebilder.** 150 bilder i `docs/visual-gate/` (106), `audits/bilder/` (22),
`qa/` (16) och `docs/golden-views/` (6). 140 visar bara spelet och stannar.
10 innehåller foton från UBRF och ska flyttas till det privata repot med samma sökväg:

```
ac94c65052047dd6d162e75cf51109df135353a13036804236eb0fa59b54e344  audits/bilder/fas1-stallgangen-av-pa-foto.jpg  # foto från stallgången (spalten «Fotot»)
073378f7278bd329ee74ecfb0468533a7fdfe1f31f3b647a155d5bef6c016a27  audits/bilder/fas2-ridhuset-av-pa-foto.jpg  # foto från ridhuset under jämförelsen
af30f4505064e5980f5670885b4ffa9727ee463c19953fd18b0040603cd5e7e0  audits/bilder/inredning-tripo-2.jpg  # foton från sadelkammaren och skåpgången
433f1c1e1b365dcec82f369de34dfad82dd39975b9d2063f726915265e2d4b6e  audits/bilder/inredning-tripo-3.jpg  # foton från teorisalen och läktaren
da541b783f22c4e94058f1a7e0f045c6703fd24a1c3c3b4212b2d0a33f082d86  audits/bilder/ridhus-jf-01.png  # foto från ridhuset, ryttare syns
f1c98f7b812a98148928fb78e06cef992c8ccde3243436c3f7554b52c1581bfd  audits/bilder/ridhus-jf-02.png  # foto från ridhuset, ryttare syns
fbd75e8d299d02c00b1c8fb59b1140bb420bea08958e4e06de4795a386d3c14a  audits/bilder/ridhus-jf-03.png  # foto från ridhuset, häst med sadel
6bea36ce10a10c9707f090f2823d1d3303d7c13e6aae0e393e4df457a133f16f  audits/bilder/stall-service-mot-kalla.png  # foto från stallets servicegång
3c83bf5b57b64f43b0f37d7ab0551ce84e4ba9f51521711689c97f8f9452f0c2  audits/bilder/stalltak-1.6-av-pa-foto.jpg  # foto från stallgången (tredje rutan)
22cb0aeccd1dd4a22a6f98b622cf71f2b43a7b9f8d869846f966fea3fb3a903e  docs/visual-gate/packs/0848366976de118f35ba1c4200948aafa2462e5e/sources/drive/IMG_0268-contact.jpg  # kontaktark med fyra foton från stallet
```

**Flyttade 2026-12-24.** Alla tio ligger på det privata repots main (`19fa449`) med
samma sha256 och samma byte som kopiorna här, och är borttagna ur det publika
repots main. Listan finns som `references/JAMFORELSEBILDER.sha256` och prövas av
`tools/kolla-referenser.py`. Historiken är orörd. Stycket nedan är läget 2026-12-16.

Flytten var då inte gjord. Den schemalagda körningen hade ingen
åtkomst till `Carneteg/ubrf-referenser`, och en fil tas inte bort ur main förrän
kopian finns i det privata repot (mål 4: ingen radering, allt återskapbart).
Flytten görs i en egen PR av en körning som har åtkomst: kopiera filerna byte för
byte, jämför sha256 mot listan, ta sedan bort dem ur main och uppdatera länkarna i
`docs/ACTIVE-GATE.md`, `references/buildings/ridhus/INTERIOR-MATRIS-HISTORIK.md`,
`audits/GATE-F01-INTERIOR-REAUDIT-2026-08-30.md` och
`docs/visual-gate/CORRIDOR-REVIEW-0848366.md`.
Steg 5 (historiken) får inte göras innan de här tio finns i det privata repot.

**De 17 fototexturerna** (`assets/textures/KALLOR.tsv`, källa `ubrf-foto`): ingen
person, ingen registreringsskylt, inga läsbara personnamn och ingen skylt med
klubbens eller någons namn. 15 är ytor (mark, panel, fasad, tak, sand, golv, skåp).
Två, `plansch-1.jpg` och `plansch-2.jpg`, är foton av tryckta planscher på
teorisalens vägg (en anatomisk hästplansch och «Hästens förutsättningar för arbete»).
De är 128 och 256 pixlar och texten går knappt att läsa, men planschernas motiv är
någon annans tryck, och klubbens samtycke gäller klubbens lokaler, inte förlagets
bild. [antagande] Det ändrar inget i steg 4b; texturerna stannar enligt planen.
**Tobias beslut 2026-12-21.** Byt båda planscherna mot egna illustrationer.

De två JPEG-filerna innehåller nu en stående fux och en svart häst i rörelse.
Motiven är skapade för spelet utan fotoförlaga. De föreställer inga specifika
individer. De kvadratiska texturerna visas på de befintliga tavlorna i 4:3.
Fotogeneratorn hanterar inte längre planscherna. Av de 17 granskade
fototexturerna återstår därför 15. De tio jämförelsebilderna ovan är
flyttade för sig (2026-12-24).
