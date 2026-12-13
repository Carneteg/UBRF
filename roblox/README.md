# UBRF — hästsystem för Roblox

Ett ridsystem för Roblox Studio, byggt för riggade skinnade hästmodeller. Systemet
bygger aldrig en häst av delar; det tar emot en färdig modell och kör den.

**Roblox och webb utvecklas tillsammans.** Båda ska vara spelbara och verifieras i samma leverans. Hästsystemet och byggnaderna använder gemensamma källor för ridregler, hästdata och geometri via `tools/exportera-ridkanon.mjs`, `tools/exportera-spel.js` och `tools/exportera-geometri.js`. Se [produktbesluten](../docs/PRODUCT-CANON.md) och [arbetsavtalet](../docs/WORKING-AGREEMENT.md) före arbete i Studio.

## Installation

Med [Rojo](https://rojo.space):

```bash
rojo serve roblox/default.project.json
```

Utan Rojo: kopiera in för hand enligt trädet i `default.project.json` —
`src/shared/HorseCore` till ReplicatedStorage, `src/server` till
ServerScriptService, `src/client` till StarterPlayer/StarterPlayerScripts.

Sedan: lägg in en hästmodell, sätt taggen `Horse` på den, kör.
`docs/HORSE-MODEL-SPEC.md` är kontraktet för vad modellen måste innehålla.

## Styrning

| Tangent | Gör |
|---|---|
| `W` | framåt — ur halt startar skritt |
| `S` | ned en gångart, sedan stopp, sedan backa |
| `A` `D` | styr |
| `Shift` | upp en gångart |
| `Ctrl` | ned en gångart |
| `Q` | tygel — håll för kontakt |
| `Z` `C` | sits — lätt / djup |
| `F` | halvhalt/parad |
| `Space` | hoppa |
| `E` | sitt av |
| `F8` | felsökningsrutan |

Gamepad: vänsterspak styr, `R1`/`L1` byter gångart, `A` hoppar, **`R2` är
tygeln och `L2` sitsen — båda analoga**, så halvt utslag ger halv kontakt
respektive halvt djup, och `B` ger halvhalten.

Pekskärm: spak till vänster, knapparna `▲ FRAMÅT` / `▼ LUGNARE` / `TYGEL` /
`DJUP SITS` / `HALVHALT` / `HOPP` / `SITT AV` till höger. Tygeln och sitsen
hålls, halvhalten är ett tryck.

**Sitsen är inte en knapp för att sitta ned.** Den är ryttarens vikt. Sitter
du ned i bågen bär du hästen; sitter du lätt får hon bära den själv, och
balansen faller. Tillsammans med tygeln är det de två hjälper som avgör om
en volt blir ridd eller bara genomförd.

**Tygeln är inte en broms.** Den är kontakten ryttaren håller, och det är den
som avgör om yttertygeln bär svängen. Rider man en volt med släppt tygel
faller hästen in på inre skuldran och bågen blir snävare än man bad om; håller
man kontakten genom svängen bär hon sig själv. Se `docs/G02-B-HJALPER.md`.

Spelaren väljer **gångart**, aldrig ett exakt tempo. Det är skillnaden mot en
gaspedal, och det är den enskilt viktigaste orsaken till att hästen känns som en
häst i stället för som ett fordon.

## Arkitektur

```
ReplicatedStorage/HorseCore     delat, ingen sidoeffekt
  Types          typerna alla talar i
  Config         statistik, raser, lynnen, animationsnycklar
  Gaits          gångarternas band, takt och kamera
  StateMachine   fart och mark in, tillstånd ut. Rör aldrig en Instance.
  RigAdapter     enda stället som vet hur en hästmodell ser ut inuti
  Networking     fjärrobjekten

ServerScriptService/Horse       auktoritet
  HorseService   ägarskap, uppsittning, uthållighet, validering

StarterPlayerScripts/Horse      responsivitet
  init.client    EN uppdateringsloop, i bestämd ordning
  Input          knappar → avsikt
  Movement       avsikt → fart, sväng, lutning, tillstånd
  Animation      tillstånd → spår, övertoning, procedurell påbyggnad
  Rider          IK för händer och fötter
  Camera, Sound, Effects, Debug
```

Två regler bär hela uppdelningen:

1. **Ingen modul utanför `RigAdapter` rör en MeshPart, ett Bone eller ett
   AnimationTrack.** Därför går hästmodellen att byta utan att ridlogiken skrivs om.
2. **`StateMachine` och `Gaits` har inga sidoeffekter.** De går att testa utan att
   spelet körs.

## Auktoritet

Servern äger: vem som rider vad, om uppsittning får ske, uthålligheten, hästarnas
beständiga statistik. Klienten äger: kamera, inmatning, animation, och — via
nätverksägarskap — sin egen hästs rörelse.

Det sista är ett medvetet val. Simuleras rörelsen på servern ligger latensen i
varje styrutslag och hästen känns som en båt. Klienten skickar tio tillstånds-
uppdateringar i sekunden; servern klampar gångarten mot uthållighetstaket och
avvisar orimliga värden.

## Vad som är byggt, och vad som inte är det

Byggt och kompilerar (`luau-compile` rent på alla filer):

- Gångartsmaskin med hysteres, tio tillstånd, minimitider mot flimmer
- Rörelse: accelerationskurvor, momentum, fartberoende svarvhet, lutning, backning
- Mark via Humanoid, med utjämnad sluttningsnickning
- Hopp med minimifart, nedkylning och uthållighetskostnad
- Animation: övertoning, fartföljande uppspelning, slumpade idle-varianter,
  procedurell hals, svans och öron
- Uppsittning via ProximityPrompt och Seat, IK för händer och fötter
- Kamera som ändras med gångarten, med väggkontroll
- Hovljud i gångartens takt, med underlagsdetektering
- Damm i trav och uppåt, bara på mark som dammar
- Uthållighet som sänker gångartstaket i stället för att tvinga fram stopp
- Raser och lynnen som ren data
- Felsökningsruta på F8
- Mätbänk för rörelse och kamera utanför Studio (`tests/`), som kör
  produktionskoden mot stubbade Roblox-globaler

Inte byggt, medvetet:

- **Beständig hästdata.** `BondLevel` och statistiken finns som fält men sparas
  inte mellan sessioner. Det kräver DataStore och en profilmodul, och att bygga
  det halvvägs är värre än att inte bygga det.
- **Hästvård** (borstning, hovar, fodring). Arkitekturen står redo — statistiken
  finns, lynnet finns — men ingen kod är skriven.
- **NPC-hästar och avståndsoptimering.** Serverloopen är redan centraliserad och
  klarar många hästar; en LOD-nivå för hästar långt bort finns inte.
- **Tyglar som syns.** Attachment-punkterna finns och händerna hittar dem. Ingen
  Beam eller RopeConstraint är dragen mellan dem.
- **Egen fysik för AnimationController-riggar.** Systemet kräver Humanoid.

Ingen av de här sakerna finns som tom stomme som ser färdig ut. Saknas något
säger konsolen det med namn.

### Egna hovljud för Roblox

Från repots rot med Playwright och Chromium installerade, välj en ny katalog utanför repot.

```sh
CHROMIUM=/usr/bin/chromium node tools/exportera-hovljud.mjs /tmp/ubrf-ljud
```

Exporten spelar in webbens syntetiska hovslag offline, utan mikrofon. Den ger sju separata `Hoof_*.wav` i mono med 44,1 kHz och 16 bitar. `Gångarter.wav` är endast för lyssning. I tur och ordning hörs skritt, trav, galopp och fyrsprång i fyra sekunder vardera.

**Ingen uppladdning görs.** Efter godkännande måste ägaren ge spelet tillgång till de enskilda ljuden i Roblox. Lägg respektive ljud-id som en siffersträng i `Config.HOVLJUD` i `src/shared/HorseCore/Config.luau`. Använd filnamnet utan ändelse som nyckel. Ett giltigt eget attribut i hästens `Sounds` har företräde. För närvarande saknas behöriga id:n. Utan dem är hovarna tysta i Roblox. Prova åtkomst, fördröjning och ljudnivå i en riktig klient innan ljuddelen bedöms.
