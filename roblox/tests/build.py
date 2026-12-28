#!/usr/bin/env python3
"""Fogar ihop en körbar testfil av stubbar + produktionskod.

luau-CLI:t sandboxar varje modul: globaler som sätts i en fil syns inte i en
require:ad fil. Roblox-stubbarna måste alltså ligga i samma miljö som koden de
stubbar. Lösningen är densamma som tools/build.py använder för JS-spåret —
foga ihop till en fil — med skillnaden att produktionskoden inlinas ORDAGRANT.
Varje modul blir en `local X = (function() ... end)()` och dess require-rader
byts mot namnen på de moduler som redan laddats.

Kör: python3 roblox/tests/build.py && luau roblox/tests/.build/movement.luau
"""
import re, sys, pathlib, typing

ROT = pathlib.Path(__file__).resolve().parent.parent      # roblox/
UT = ROT / "tests" / ".build"

# Ordningen är beroendeordningen: en modul får bara referera det som står över.
#
# Geometrispecen mäter en annan del av spåret — anläggningen, inte hästen — och
# behöver därför inte hästsystemets moduler. Den får sin egen lista; att foga
# ihop hela hästsystemet för att kontrollera var en dörr sitter vore bara
# långsamt och skulle koppla ihop två spår som inte har med varandra att göra.
#[[ #248 Fas B: den serveragda livscykeln. Katalogen FORST -- tjansten
#   require:ar den och far inte ha nagon egen kopia av seten. Ingen varld,
#   inga andra tjanster: livscykeln ror varken ridning, GameplayService
#   eller ledning, och en storre bunt hade dolt om den borjade gora det. ]]
TAVLINGSSESSION = [
    ("Tavlingsklader",        "src/shared/HorseCore/Tavlingsklader.luau"),
    ("TavlingskladerService", "src/server/TavlingskladerService.luau"),
]

GEOMETRI = [
    ("Geometri",    "buildings/Geometri.luau"),
    ("UBRFKomplex", "buildings/UBRFKomplex.luau"),
]

# Byggbänken kör själva byggskriptet. Anlaggningen.luau är inte en modul utan
# ett skript som körs för sin verkan, så det inlinas sist och returnerar inget.
BYGGE = GEOMETRI + [
    ("BuildKit",     "buildings/BuildKit.luau"),
    ("Anlaggningen", "buildings/Anlaggningen.luau"),
]

#[[ Ljuset: den byggda varlden plus modulen som tander den. ]]
BELYSNING = BYGGE + [
    ("Belysning", "src/server/Belysning.luau"),
]

#[[ Stallgangens ytor: den byggda varlden plus modulen som lagger dem. ]]
YTMATERIAL = BYGGE + [
    ("Ytmaterial", "src/server/Ytmaterial.luau"),
]

#[[ Spelbarhetsbanken: varlden, dorrtjansten OCH speldatan, sa att den
#   gangbara kedjan spawn -> dorr -> Jacks box kan matas i EN korning.
#   Det ar den grind som saknades nar Tobias fick hitta felen fysiskt. ]]
#   Definieras efter SPEL, se nedan.

#[[ First Playable-bänken: varlden PLUS dorrtjansten, sa att spawn- och
#   dorrkontraktet ur #162 kan matas i samma korning som bygget. Det ar
#   den enda vagen att fa evidens for att dorren oppnas utan Studio. ]]
FORSTAPLAYABLE = BYGGE + [
    #[[ Sprakuppslaget: DorrService laser promptens svenska standardtext ur
    #   katalogen sa att texten och nyckeln inte kan glida isar. Bada maste
    #   darfor ligga FORE tjansten i bunten. ]]
    ("UBRFSprak",   "game/UBRFSprak.luau"),
    ("Sprak",       "src/shared/HorseCore/Sprak.luau"),
    ("DorrService", "src/server/DorrService.luau"),
]

# Speldatan: hästdata och skötseldata genereras var för sig. UBRFSpel är den
# tunna runtime-fasaden som fogar ihop dem innan Stallet läser kontraktet.
SPEL = GEOMETRI + [
    # RidKanon ar ren data utan beroenden och ligger med sa att
    # spelkanon.spec kan korsprova hastarnas `profil` mot de profiler som
    # faktiskt finns (G02-B punkt 3). Ett profilnamn i hastdatan som inte
    # finns i kanonen ar en tyst degradering till utgangslaget.
    ("RidKanon",     "src/shared/HorseCore/RidKanon.luau"),
    ("UBRFSpelData", "game/UBRFSpelData.luau"),
    ("UBRFSkotsel",  "game/UBRFSkotsel.luau"),
    ("UBRFSpel",     "game/UBRFSpel.luau"),
    ("Stallet",      "game/Stallet.luau"),
    #[[ SPRAKET (#162): den genererade texttabellen och uppslaget. Ligger i
    #   SPEL sa att varje bank som ritar nagot spelaren LASER far dem med;
    #   Sprak.luau require:ar UBRFSprak och maste darfor sta efter den. ]]
    ("UBRFSprak",    "game/UBRFSprak.luau"),
    ("Sprak",        "src/shared/HorseCore/Sprak.luau"),
]

SPELBARHET = BYGGE + [
    ("RidKanon",     "src/shared/HorseCore/RidKanon.luau"),
    ("UBRFSpelData", "game/UBRFSpelData.luau"),
    ("UBRFSkotsel",  "game/UBRFSkotsel.luau"),
    ("UBRFSpel",     "game/UBRFSpel.luau"),
    ("Stallet",      "game/Stallet.luau"),
    ("UBRFSprak",    "game/UBRFSprak.luau"),
    ("Sprak",        "src/shared/HorseCore/Sprak.luau"),
    ("DorrService",  "src/server/DorrService.luau"),
    ("Types",        "src/shared/HorseCore/Types.luau"),
    ("RigAdapter",   "src/shared/HorseCore/RigAdapter.luau"),
    ("Riggprofiler", "src/shared/HorseCore/Riggprofiler.luau"),
    ("Utseende", "src/shared/HorseCore/Utseende.luau"),
    ("HastVisual",   "src/server/HastVisual.luau"),
    ("HastRigg",     "src/server/HastRigg.luau"),
    #[[ TESTMODUL, inte produktionskod: avatarens matt och
    #   konfigurationsrymden pa ETT stalle. Tva specar mater samma spelare
    #   och far inte ha var sin kopia av hennes matt. ]]
    ("Varldsmatning", "tests/varldsmatning.luau"),
    #[[ #171: identiteten och integritetsgrinden. Networking ligger fore
    #   Integritet eftersom facit over fjarrobjekten lases DARIFRAN och inte
    #   ur en egen kopia, och Integritet fore Preflight eftersom punkt 9 och
    #   10 ar dess rader. ]]
    ("Networking",   "src/shared/HorseCore/Networking.luau"),
    ("UBRFBuild",    "game/UBRFBuild.luau"),
    ("Integritet",   "src/server/Integritet.luau"),
    #[[ Preflighten matas pa den BYGGDA varlden: en ren UBRF ska passera
    #   markplansgrinden, och en kvarglomd baseplate ska falla den. Utan
    #   varlden hade specen bara kunnat prova den tomma vagen. ]]
    ("Preflight",    "src/server/Preflight.luau"),
    #[[ Utrustningen som hanger pa boxfronterna. Den behover den BYGGDA
    #   varlden for att veta var fronterna star, och varldskoherensen
    #   mater att den hamnar i gangen och inte inne i boxen. ]]
    ("TackForradService", "src/server/TackForradService.luau"),
]

# QA-panelen provas ovanpa hela bygget: den behover en fardigbyggd anlaggning
# att stalla kameran mot, och Vyer for att veta vilka vyerna ar.
QA = BYGGE + [
    ("Vyer",    "buildings/Vyer.luau"),
    ("QAPanel", "buildings/QAPanel.luau"),
]

# Siktgrinden (issue #78) provar de fasta reviewkamerorna i Vyer mot det
# byggda och behover klientens Genomsikt-regel for att veta vad som tonas.
SIKT = QA + [
    ("Genomsikt", "src/client/Genomsikt.luau"),
    #[[ #252 DEL B: HastGang require:ar Riggprofiler (ledernas ordning).
    #   Den saknades i bunten, sa `Riggprofiler` var nil i sikt.spec. ]]
    ("Riggprofiler", "src/shared/HorseCore/Riggprofiler.luau"),
    #[[ #264: HastGang laser benfoljden ur Gangfas (RidKanon.GANGFAS) och
    #   cykellangden ur Gaits/Config. ]]
    ("Config",       "src/shared/HorseCore/Config.luau"),
    ("Gaits",        "src/shared/HorseCore/Gaits.luau"),
    ("RidKanon",     "src/shared/HorseCore/RidKanon.luau"),
    ("Gangfas",      "src/shared/HorseCore/Gangfas.luau"),
    ("HastGang", "src/client/HastGang.luau"),
]

# Forberedelsen provas ovanpa speldatan: reglerna laser fasordningen ur den
# exporterade skotseln, och reservationen ligger i Stallet. Hastsystemets
# rorelsemoduler behovs inte -- Preparation ror dem inte.
# HorseService ar med for att uppsittningsgrindens INKOPPLING ska ga att prova,
# inte bara dess regel: specen registrerar en grind och kor riktiga tryMount.
# Config/Gaits/RigAdapter maste ligga fore, de fylls in i __Core i den ordningen.
FORBEREDELSE = SPEL + [
    ("Types",        "src/shared/HorseCore/Types.luau"),
    ("RigAdapter",   "src/shared/HorseCore/RigAdapter.luau"),
    ("Riggprofiler", "src/shared/HorseCore/Riggprofiler.luau"),
    ("Utseende", "src/shared/HorseCore/Utseende.luau"),
    ("Config",       "src/shared/HorseCore/Config.luau"),
    ("Gaits",        "src/shared/HorseCore/Gaits.luau"),
    #[[ #264: MovementController laser Core.Gangfas (varv och galoppsida).
    #   RidKanon ligger redan i SPEL. ]]
    ("Gangfas",      "src/shared/HorseCore/Gangfas.luau"),
    ("Ridtrappa",    "src/shared/HorseCore/Ridtrappa.luau"),
    # HorseService rakner numera energin med G02-B:s kanon (blocker 3),
    # och laser den tilldelade hastens profil (blocker 1).
    ("Hjalper",      "src/shared/HorseCore/Hjalper.luau"),
    ("Svar",         "src/shared/HorseCore/Svar.luau"),
    ("Preparation",  "src/shared/HorseCore/Preparation.luau"),
    # #161: skotselns moment, passets eftervard och sparschemat. Rena
    # datamoduler; de ligger fore tjansterna for att SparService require:ar
    # Sparning och GameplayService require:ar bada.
    ("Pass",         "src/shared/HorseCore/Pass.luau"),
    ("Sparning",     "src/shared/HorseCore/Sparning.luau"),
    ("Networking",   "src/shared/HorseCore/Networking.luau"),
    #[[ #259 Gate 1A: den delade takten framfor fjarrfunktionerna.
    #   FORE tjansterna: HorseService, StallService, LedService och
    #   GameplayService require:ar den alla fyra. ]]
    ("Skopa",        "src/server/Skopa.luau"),
    ("RidLogg",      "src/server/RidLogg.luau"),  # #264 INFRA-2A: HorseService require:ar den
    ("RidObservation", "src/server/RidObservation.luau"),  # #264 INFRA-2B1
    ("HinderObservation", "src/server/HinderObservation.luau"),  # #264 INFRA-2B2
    ("Ridhusplats",   "src/shared/HorseCore/Ridhusplats.luau"),  # #264 INFRA-OBS-PLATS1: RidPlatsObservation require:ar den
    ("RidPlatsObservation", "src/server/RidPlatsObservation.luau"),  # #264 INFRA-OBS-PLATS1
    ("VoltObservation", "src/server/VoltObservation.luau"),  # #264 INFRA-VOLT1
    ("RidForsok", "src/server/RidForsok.luau"),  # #264 INFRA-FORSOK1
    ("VoltLektion", "src/server/VoltLektion.luau"),
    ("HaltLektion", "src/server/HaltLektion.luau"),  # start/halt-lektionen
    ("OvergangLektion", "src/server/OvergangLektion.luau"),  # overgangslektionen
    ("SerpentinLektion", "src/server/SerpentinLektion.luau"),  # serpentinlektionen
    ("TempoLektion", "src/server/TempoLektion.luau"),  # jamn fart i skritt
    ("VagLektion", "src/server/VagLektion.luau"),  # ridvagar: mittlinje, diagonal
    ("HalvvoltLektion", "src/server/HalvvoltLektion.luau"),  # halvvolt tillbaka till sparet
    ("GaloppLektion", "src/server/GaloppLektion.luau"),  # galoppfattning i ringen (delvis)
    ("MarkbomLektion", "src/server/MarkbomLektion.luau"),  # bom pa marken i skritt
    ("HornLektion", "src/server/HornLektion.luau"),  # genom hornet (egen typ hornet)
    ("Klassprofil", "src/shared/HorseCore/Klassprofil.luau"),  # D1: regelprofilen A: Clear Round
    ("ClearRoundUnderlag", "src/server/ClearRoundUnderlag.luau"),  # B4c: skuggbedomningen
    ("Tavlingsklader", "src/shared/HorseCore/Tavlingsklader.luau"),  # D5: katalogen (#248)
    ("TavlingskladerService", "src/server/TavlingskladerService.luau"),  # D5: livscykeln (#248)
    ("Dressyrbokstaver", "src/shared/HorseCore/Dressyrbokstaver.luau"),  # #289: ClearRoundLektion kontrollerar sina bokstavs-id mot den vid laddning
    ("ClearRoundLektion", "src/server/ClearRoundLektion.luau"),  # D2a: forsta clear round-ritten
    # AKTOREN (#252 DEL C) FORE tjansterna: GameplayService, HorseService
    # och LedService fragar den om aktoren har en klient att skicka till.
    ("Aktor",        "src/shared/HorseCore/Aktor.luau"),
    # SparService FORE StallService: StallService.hastminnen laser saven ur
    # den. Ordningen ar samma som init.server.luau har.
    # C4: och FORE HorseService, som via LektionsMinne require:ar den.
    ("SparService",  "src/server/SparService.luau"),
    ("LedService",     "src/server/LedService.luau"),  # C4 ledning: fore LektionsMinne, som kraver LedLektion
    ("LektionsMinne", "src/server/LektionsMinne.luau"),  # C4: forsta-klarad-minnet
    ("HorseService", "src/server/HorseService.luau"),
    ("StallService", "src/server/StallService.luau"),
    # Klientsidan: prompt-beslutet (krav 8) provas har, inte i en lokal funktion.
    ("InteractionController", "src/client/InteractionController.luau"),
    ("PreparationController", "src/client/PreparationController.luau"),
    # StateMachine + MovementController ligger med sedan blocker 2 i senior
    # re-review av #87: cross-platform-scenariot spelas upp genom en RIKTIG
    # controller med den hast Stallet faktiskt delar ut, inte genom
    # direktanrop av svarsmodellen.
    ("Telemetri",    "src/shared/HorseCore/Telemetri.luau"),
    ("StateMachine", "src/shared/HorseCore/StateMachine.luau"),
    ("MovementController", "src/client/MovementController.luau"),
    # GameplayService laddas SIST och ar poangen med hela listan: utan den
    # bevisade specen bara att HorseService-kroken fungerar, inte att
    # produktionen faktiskt registrerar GameplayService.farSittaUpp i den.
    #[[ LedService laddas FORE GameplayService: den senare require:ar
    #   den, och grinden pa "leda" ar hela poangen med blockerare 2. ]]
    #[[ TackRigg FORE TackService (som require:ar den) och bada FORE
    #   GameplayService, som prover utrustningen fysiskt. ]]
    ("TackRigg",       "src/server/TackRigg.luau"),
    ("TackService",    "src/server/TackService.luau"),
    #[[ #235 FAS 1: boxfrontens upphangning. FORE GameplayService, som
    #   require:ar den for att kunna slacka en tagen sadel.
    #
    #   RADEN LAG I EN DOD KOPIA (#246). `FORBEREDELSE` var definierad TRE
    #   ganger i den har filen, och bara den sista levde — Python later den
    #   sista tilldelningen vinna. #235:s tillagg gjordes i den FORSTA, och
    #   kordes darfor aldrig. Foljden var att `TackForradService` var nil i
    #   varje spec som anvander integrationsbunten, alltsa i hela
    #   forberedelsekedjan, och att QA-scenariot i #246 inte gick att mata
    #   i banken alls. Dubbletterna ar borttagna; det finns nu EN definition
    #   av varje bunt. ]]
    ("TackForradService", "src/server/TackForradService.luau"),
    #[[ #252 DEL B: GameplayService require:ar DorrService (dorrkroken i
    #   `start`). Raden saknades har, sa `DorrService` var nil i varje spec
    #   pa forberedelse-/integrationsbunten — tyst, tills banken slutade
    #   acceptera en require som inte har nagon modul bakom sig. ]]
    ("DorrService",    "src/server/DorrService.luau"),
    ("GameplayService", "src/server/GameplayService.luau"),
    #[[ #263 Gate 2A: First Ride. EFTER tjansterna den anropar —
    #   GameplayService, HorseService, LedService och TackService. ]]
    ("ForstaRitten",  "src/server/ForstaRitten.luau"),
]

#[[ INTEGRATIONSBANKEN (#162, END_TO_END punkt 7-11).
#
#   Skillnaden mot FORBEREDELSE ar VAD kedjan mats MOT: har byggs den
#   RIKTIGA riggen ur HastRigg, med en riktig Seat, och skotseln,
#   uppsittningen, doden, respawnen och passet gar genom tjansterna mot
#   just den modellen. Forberedelsebanken matte reglerna; den har mater
#   att spelaren kan ga igenom dagen. ]]
INTEGRATION = FORBEREDELSE + [
    #[[ #252 DEL B: HastRigg require:ar HastVisual (natet i pcall). Modulen
    #   lag i INGEN bunt, sa `HastVisual` var nil overallt. ]]
    ("HastVisual",      "src/server/HastVisual.luau"),
    ("HastRigg",        "src/server/HastRigg.luau"),
    # Markkontakten raknar om HipHeight mot det dekorlager hasten STAR PA.
    # Den ligger i integrationsbunten for att hasthojd.spec ska kunna mata
    # samma rakning som servern kor, inte en avskrift av den.
    ("Markkontakt",     "src/server/Markkontakt.luau"),
    ("RiderController", "src/client/RiderController.luau"),
]


# Paritetsspecen jamfor Roblox gangarter och telemetri mot webbens
# exporterade ridkanon. Den behover ingen rorelsemodul: den mater kontrakt,
# inte fysik.
PARITET = [
    #[[ SPRAKET forst: UgnetaController ritar lararkortets text och laser
    #   Sprak, som i sin tur require:ar den genererade texttabellen. ]]
    ("UBRFSprak",  "game/UBRFSprak.luau"),
    ("Sprak",      "src/shared/HorseCore/Sprak.luau"),
    ("Types",      "src/shared/HorseCore/Types.luau"),
    ("Config",     "src/shared/HorseCore/Config.luau"),
    ("Gaits",      "src/shared/HorseCore/Gaits.luau"),
    ("Ridtrappa",    "src/shared/HorseCore/Ridtrappa.luau"),
    ("RidKanon",   "src/shared/HorseCore/RidKanon.luau"),
    ("Hjalper",    "src/shared/HorseCore/Hjalper.luau"),
    ("Svar",       "src/shared/HorseCore/Svar.luau"),
    ("Telemetri",  "src/shared/HorseCore/Telemetri.luau"),
    # G02-C: Ugnetas bedomningskontrakt lases ur RidKanon.UGNETA.
    ("Ugneta",     "src/shared/HorseCore/Ugneta.luau"),
    #[[ QA blockerare 2: ett tema per pass. Ligger EFTER Ugneta, som den
    #   require:ar, och FORE Lektion. ]]
    ("UgnetaTema", "src/shared/HorseCore/UgnetaTema.luau"),
    # Lektionens lifecycle: mater, avgor forsok 1 -> 2.
    ("Lektion",    "src/shared/HorseCore/Lektion.luau"),
    # G02-D: inspelningen och analysen. BADA maste ligga fore
    # LektionController -- den require:ar dem bagge. Ligger de bara i EN av
    # listorna blir require:t nil i den andra bunten, och det syns forst som
    # "attempt to index nil with 'aktiv'" ur RenderStepped-loopen, alltsa
    # langt ifran orsaken. Precis sa foll klient-specen i CI (run 34186458506);
    # darfor star de nu i BADA listorna, i beroendeordning.
    ("Inspelning",       "src/shared/HorseCore/Inspelning.luau"),
    # ... och larar-UX:en pa Roblox provas mot samma kontrakt.
    #[[ TouchControls FORE UgnetaController: lararkortet fragar
    #   `TouchControls.reglageBredd()` for att veta hur mycket fritt
    #   utrymme det har. Modulen saknades har, och det syntes inte sa lange
    #   banken alltid hade AbsoluteSize 0 — da hoppade `if W > 0` over
    #   anropet. #206:s prov satter en riktig bredd, och da ar den nil. ]]
    ("TouchControls",    "src/client/TouchControls.luau"),
    #[[ #244: bannern FORE UgnetaController, som require:ar den. Samma
    #   regel som hela listan: en modul far bara referera det som star
    #   over. ]]
    ("LararInstallning", "src/client/LararInstallning.luau"),  # C2: textinstallningar
    ("CoachBanner",      "src/client/CoachBanner.luau"),
    #[[ #264: sprakflaggan fragar servern genom Networking. ]]
    ("Networking",       "src/shared/HorseCore/Networking.luau"),
    ("UgnetaController", "src/client/UgnetaController.luau"),
    ("Ridhusplats",   "src/shared/HorseCore/Ridhusplats.luau"),  # #264 INFRA-PLATS1: UgnetaGestalt require:ar den
    ("UgnetaGestalt",    "src/client/UgnetaGestalt.luau"),
    ("ReplayController", "src/client/ReplayController.luau"),
    # Kedjan som binder ihop dem. Utan den var HUD:en bara anropbar.
    ("LektionsAterkoppling", "src/client/LektionsAterkoppling.luau"),  # C1: aterkoppling efter ovningen
    ("VoltLektionController", "src/client/VoltLektionController.luau"),
    ("LektionController", "src/client/LektionController.luau"),
]

# Ugnetas GESTALT provas ovanpa det FARDIGBYGGDA huset: hon placeras genom att
# mata mellan "Ridbanan" och "Sarg syd", alltsa mot delar som faktiskt star i
# workspace. Ett prov mot handskrivna koordinater hade mott en andra modell av
# huset, vilket ar precis det placeringen undviker.
GESTALT = BYGGE + [
    ("RidKanon",      "src/shared/HorseCore/RidKanon.luau"),
    ("Ridhusplats",   "src/shared/HorseCore/Ridhusplats.luau"),  # #264 INFRA-PLATS1: UgnetaGestalt require:ar den
    ("UgnetaGestalt", "src/client/UgnetaGestalt.luau"),
]

# KLIENTBANKEN kor init.client.luau pa riktigt. Det ar skillnaden mellan att
# prova att en modul GAR att anropa och att prova att spelaren far det den gor:
# lektionen stegas av klientens enda RenderStepped-loop, och en spec som anropar
# LektionController sjalv hade aldrig sett om den loopen anropar den.
# init.client.luau ar ett skript, inte en modul -- det inlinas sist och
# returnerar ingenting, precis som Anlaggningen.luau i BYGGE.
# Speldatan ligger under: Preparation laser faserna ur UBRFSkotsel, precis som
# i produktionen.
KLIENT = SPEL + [
    ("Types",        "src/shared/HorseCore/Types.luau"),
    ("RigAdapter",   "src/shared/HorseCore/RigAdapter.luau"),
    ("Riggprofiler", "src/shared/HorseCore/Riggprofiler.luau"),
    ("Utseende", "src/shared/HorseCore/Utseende.luau"),
    ("Config",       "src/shared/HorseCore/Config.luau"),
    ("Gaits",        "src/shared/HorseCore/Gaits.luau"),
    #[[ #264: benfoljden. RidKanon ligger redan i SPEL, ovanfor. ]]
    ("Gangfas",      "src/shared/HorseCore/Gangfas.luau"),
    ("Ridtrappa",    "src/shared/HorseCore/Ridtrappa.luau"),
    ("Hjalper",      "src/shared/HorseCore/Hjalper.luau"),
    ("Svar",         "src/shared/HorseCore/Svar.luau"),
    ("Telemetri",    "src/shared/HorseCore/Telemetri.luau"),
    ("StateMachine", "src/shared/HorseCore/StateMachine.luau"),
    ("Preparation",  "src/shared/HorseCore/Preparation.luau"),
    # #161: klientbanken kor init.client.luau, och PreparationController
    # ritar numera bade skotselmoment och passets eftervard.
    ("Pass",         "src/shared/HorseCore/Pass.luau"),
    ("Sparning",     "src/shared/HorseCore/Sparning.luau"),
    ("Networking",   "src/shared/HorseCore/Networking.luau"),
    ("Ugneta",       "src/shared/HorseCore/Ugneta.luau"),
    ("UgnetaTema",   "src/shared/HorseCore/UgnetaTema.luau"),
    ("Lektion",      "src/shared/HorseCore/Lektion.luau"),
    # G02-D: samma tva moduler som i PARITET, av samma skal. Se noten dar.
    ("Inspelning",   "src/shared/HorseCore/Inspelning.luau"),
    # G02-E del 1 (#150): CameraController.new() lasare Core.Kameralage
    # direkt - saknas den kraschar klientbanken redan vid uppsittning.
    ("Kameralage",   "src/shared/HorseCore/Kameralage.luau"),
    ("MovementController",  "src/client/MovementController.luau"),
    ("AnimationController", "src/client/AnimationController.luau"),
    ("CameraController",    "src/client/CameraController.luau"),
    ("SoundController",     "src/client/SoundController.luau"),
    ("EffectsController",   "src/client/EffectsController.luau"),
    ("RiderController",     "src/client/RiderController.luau"),
    ("Input",               "src/client/Input.luau"),
    ("TouchControls",       "src/client/TouchControls.luau"),
    #[[ #263: byggidentiteten. EFTER TouchControls — den viker undan for
    #   samma reserv och laser den genom `reglageBredd`/`reglageTopp`, sa
    #   modulen maste ligga over den i bunten. Och FORE init.client, som
    #   require:ar den; bankens sjalvprov faller annars, vilket det ocksa
    #   gjorde nar den forst hamnade i PARITET i stallet for har.
    #
    #   `UBRFBuild` foljer med: provet jamfor mot den GENERERADE
    #   `kallhash` och `kallor` i stallet for mot avskrivna tal. En
    #   avskriven hash hade blivit fel dagen nagon ror en kallfil, och
    #   provet hade da matt sin egen inaktualitet. ]]
    ("UBRFBuild",           "game/UBRFBuild.luau"),
    ("Byggidentitet",       "src/client/Byggidentitet.luau"),
    ("InteractionController", "src/client/InteractionController.luau"),
    ("PreparationController", "src/client/PreparationController.luau"),
    #[[ #244: se noten i PARITET. Bannern maste ligga fore den modul som
    #   require:ar den, i BADA listorna — ligger den bara i en blir
    #   require:t nil i den andra, och det syns forst som ett
    #   "attempt to index nil" langt fran orsaken. ]]
    ("LararInstallning",    "src/client/LararInstallning.luau"),  # C2: textinstallningar
    ("CoachBanner",         "src/client/CoachBanner.luau"),
    ("UgnetaController",    "src/client/UgnetaController.luau"),
    ("Ridhusplats",   "src/shared/HorseCore/Ridhusplats.luau"),  # #264 INFRA-PLATS1: UgnetaGestalt require:ar den
    ("UgnetaGestalt",       "src/client/UgnetaGestalt.luau"),
    ("ReplayController",    "src/client/ReplayController.luau"),
    ("LektionsAterkoppling", "src/client/LektionsAterkoppling.luau"),  # C1: aterkoppling efter ovningen
    ("VoltLektionController", "src/client/VoltLektionController.luau"),
    ("LektionController",   "src/client/LektionController.luau"),
    ("JackHorn", "src/client/JackHorn.luau"),
    ("JackVikt", "src/client/JackVikt.luau"),
    ("JackYtor", "src/client/JackYtor.luau"),
    ("JackSadel", "src/client/JackSadel.luau"),
    ("JackFalt", "src/client/JackFalt.luau"),
    ("JackSteg", "src/client/JackSteg.luau"),
    ("JackVisuell", "src/client/JackVisuell.luau"),
    ("EgenBana",           "src/client/EgenBana.luau"),
    # Kontrollhjalpen: bara init.client.luau require:ar den, sa den behovs
    # bara i KLIENT. Star har och inte i PARITET av det skalet -- inte av
    # forbiseende. Jamfor noten vid Inspelning/ReplayController ovan.
    ("KontrollHjalp",       "src/client/KontrollHjalp.luau"),
    #[[ #162: prompttexten pa klienten. Bara init.client require:ar den. ]]
    ("Prompttext",          "src/client/Prompttext.luau"),
    ("Debug",               "src/client/Debug.luau"),
    ("Genomsikt",           "src/client/Genomsikt.luau"),
    ("HastGang",            "src/client/HastGang.luau"),
    #[[ #180: `DinHast` SAKNADES HELT i varje bank. Modulen finns i
    #   src/client/ och require:as av init.client.luau rad 28, men lades
    #   aldrig till i modullistan har. Varje spec som inlinar klienten fick
    #   darfor `DinHast = nil` och dog pa `DinHast.start()` — sprak,
    #   varldshud och klient, alla tre med samma
    #   "attempt to index nil with 'start'".
    #
    #   Bankens modullista foljer inte med automatiskt nar en ny klientfil
    #   laggs till; produktionen hittar den via `script.DinHast`, banken
    #   maste fa den namngiven. Det ar ett hal i harnessen, inte i spelet. ]]
    ("DinHast",             "src/client/DinHast.luau"),
    #[[ #235: den gemensamma touchytan. Som DinHast ovan maste den
    #   namnges har - banken hittar den inte sjalv. ]]
    ("Naromrade",           "src/client/Naromrade.luau"),
    #[[ #264: Ugnetas ridrad utanfor lektionen. Bara init.client require:ar den. ]]
    ("UgnetaRad",           "src/client/UgnetaRad.luau"),
    #[[ Batch 0.11: avsittning bara fran halt. Bara init.client require:ar den. ]]
    ("Avsittning",          "src/client/Avsittning.luau"),
    ("Init",                "src/client/init.client.luau"),
]

#[[ KOHERENSBANKEN (#162 PHYSICAL_WORLD_COHERENCE punkt 1, 3 och 6).
#
#   Skillnaden mot alla andra bankar: har finns BADE den byggda varlden,
#   HELA serverstacken och KLIENTENS init.client.luau i samma korning. Det
#   ar vad ordern menar med "actual place": HUD:ens kontext ska matas mot
#   spelarens lage i en riktig varld, genom den loop produktionen faktiskt
#   kopplar — inte genom ett direktanrop av den funktion loopen borde ha
#   anropat.
#
#   Varlden ligger FORST, av samma skal som i init.server.luau: tjansterna
#   satter markorer i den och letar dorrblad i den. `Init` ligger SIST och
#   returnerar ingenting, precis som Anlaggningen. ]]
def _utan(lista, namn):
    return [m for m in lista if m[0] not in namn]

_KLIENTDELEN = _utan(KLIENT, {"Geometri", "UBRFKomplex", "Init"})
KOHERENS = GEOMETRI + [
    ("BuildKit",     "buildings/BuildKit.luau"),
    ("Dressyrbokstaver", "src/shared/HorseCore/Dressyrbokstaver.luau"),  # #289: EN uppslagsvag for bokstavernas id och lage
    ("Anlaggningen", "buildings/Anlaggningen.luau"),
] + _KLIENTDELEN + _utan([
    ("RigAdapter",      "src/shared/HorseCore/RigAdapter.luau"),
    ("Riggprofiler",    "src/shared/HorseCore/Riggprofiler.luau"),
    ("Utseende",    "src/shared/HorseCore/Utseende.luau"),
    #[[ #259 Gate 1A: den delade takten framfor fjarrfunktionerna.
    #   FORE tjansterna: HorseService, StallService, LedService och
    #   GameplayService require:ar den alla fyra. ]]
    ("Skopa",        "src/server/Skopa.luau"),
    ("RidLogg",      "src/server/RidLogg.luau"),  # #264 INFRA-2A: HorseService require:ar den
    ("RidObservation", "src/server/RidObservation.luau"),  # #264 INFRA-2B1
    ("HinderObservation", "src/server/HinderObservation.luau"),  # #264 INFRA-2B2
    ("RidPlatsObservation", "src/server/RidPlatsObservation.luau"),  # #264 INFRA-OBS-PLATS1
    ("VoltObservation", "src/server/VoltObservation.luau"),  # #264 INFRA-VOLT1
    ("RidForsok", "src/server/RidForsok.luau"),  # #264 INFRA-FORSOK1
    ("VoltLektion", "src/server/VoltLektion.luau"),
    ("HaltLektion", "src/server/HaltLektion.luau"),  # start/halt-lektionen
    ("OvergangLektion", "src/server/OvergangLektion.luau"),  # overgangslektionen
    ("SerpentinLektion", "src/server/SerpentinLektion.luau"),  # serpentinlektionen
    ("TempoLektion", "src/server/TempoLektion.luau"),  # jamn fart i skritt
    ("VagLektion", "src/server/VagLektion.luau"),  # ridvagar: mittlinje, diagonal
    ("HalvvoltLektion", "src/server/HalvvoltLektion.luau"),  # halvvolt tillbaka till sparet
    ("GaloppLektion", "src/server/GaloppLektion.luau"),  # galoppfattning i ringen (delvis)
    ("MarkbomLektion", "src/server/MarkbomLektion.luau"),  # bom pa marken i skritt
    ("HornLektion", "src/server/HornLektion.luau"),  # genom hornet (egen typ hornet)
    ("Klassprofil", "src/shared/HorseCore/Klassprofil.luau"),  # D1: regelprofilen A: Clear Round
    ("ClearRoundUnderlag", "src/server/ClearRoundUnderlag.luau"),  # B4c: skuggbedomningen
    ("Tavlingsklader", "src/shared/HorseCore/Tavlingsklader.luau"),  # D5: katalogen (#248)
    ("TavlingskladerService", "src/server/TavlingskladerService.luau"),  # D5: livscykeln (#248)
    ("ClearRoundLektion", "src/server/ClearRoundLektion.luau"),  # D2a: forsta clear round-ritten
    # AKTOREN (#252 DEL C) FORE tjansterna: GameplayService, HorseService
    # och LedService fragar den om aktoren har en klient att skicka till.
    ("Aktor",        "src/shared/HorseCore/Aktor.luau"),
    ("SparService",     "src/server/SparService.luau"),  # C4: fore HorseService (LektionsMinne)
    ("LedService",     "src/server/LedService.luau"),  # C4 ledning: fore LektionsMinne, som kraver LedLektion
    ("LektionsMinne",   "src/server/LektionsMinne.luau"),  # C4: forsta-klarad-minnet
    ("HorseService",    "src/server/HorseService.luau"),
    ("StallService",    "src/server/StallService.luau"),
    #[[ LedService laddas FORE GameplayService: den senare require:ar
    #   den, och grinden pa "leda" ar hela poangen med blockerare 2. ]]
    #[[ TackRigg FORE TackService (som require:ar den) och bada FORE
    #   GameplayService, som prover utrustningen fysiskt. ]]
    ("TackRigg",       "src/server/TackRigg.luau"),
    ("TackService",    "src/server/TackService.luau"),
    #[[ #235 FAS 1: boxfrontens upphangning. FORE GameplayService, som
    #   numera require:ar den for att slacka en tagen sadel. ]]
    ("TackForradService", "src/server/TackForradService.luau"),
    #[[ #252 DEL B: DorrService lag EFTER GameplayService, som require:ar
    #   den — alltsa nil vid laddning. HastVisual saknades helt. DinHast
    #   stod dessutom tva ganger (en gang via _KLIENTDELEN); den andra ar
    #   borta, buntar med dubbletter byggs inte langre. ]]
    ("DorrService",     "src/server/DorrService.luau"),
    ("GameplayService", "src/server/GameplayService.luau"),
    #[[ #263 Gate 2A: First Ride. EFTER tjansterna den anropar —
    #   GameplayService, HorseService, LedService och TackService. ]]
    ("ForstaRitten",  "src/server/ForstaRitten.luau"),
    ("HastVisual",      "src/server/HastVisual.luau"),
    ("HastRigg",        "src/server/HastRigg.luau"),
], {m[0] for m in _KLIENTDELEN}) + [
    ("Init",            "src/client/init.client.luau"),
]

MODULER = [
    #[[ Samma skal som i PARITET: TouchControls och InteractionController
    #   ritar spelartext. ]]
    ("UBRFSprak",    "game/UBRFSprak.luau"),
    ("Sprak",        "src/shared/HorseCore/Sprak.luau"),
    ("Types",        "src/shared/HorseCore/Types.luau"),
    ("RigAdapter",   "src/shared/HorseCore/RigAdapter.luau"),
    ("Riggprofiler", "src/shared/HorseCore/Riggprofiler.luau"),
    ("Utseende", "src/shared/HorseCore/Utseende.luau"),
    ("Config",       "src/shared/HorseCore/Config.luau"),
    ("Gaits",        "src/shared/HorseCore/Gaits.luau"),
    ("Ridtrappa",    "src/shared/HorseCore/Ridtrappa.luau"),
    # RidKanon och Telemetri ligger fore MovementController: movement.spec
    # provar att en RIKTIG controller-frame producerar underlaget till
    # telemetrin (G02-A, senior review blocker B).
    ("RidKanon",     "src/shared/HorseCore/RidKanon.luau"),
    #[[ #264: benfoljden per gangart. Ben, hovslag och lattridning laser den. ]]
    ("Gangfas",      "src/shared/HorseCore/Gangfas.luau"),
    ("Hjalper",      "src/shared/HorseCore/Hjalper.luau"),
    ("Svar",         "src/shared/HorseCore/Svar.luau"),
    ("Telemetri",    "src/shared/HorseCore/Telemetri.luau"),
    ("StateMachine", "src/shared/HorseCore/StateMachine.luau"),
    # G02-E del 1 (#150): kameralaget. Rent tillstand utan beroenden - maste
    # bara ligga FORE CameraController, som lasare Core.Kameralage.
    ("Kameralage",   "src/shared/HorseCore/Kameralage.luau"),
    ("MovementController", "src/client/MovementController.luau"),
    ("AnimationController", "src/client/AnimationController.luau"),
    ("CameraController",   "src/client/CameraController.luau"),
    ("RiderController",    "src/client/RiderController.luau"),
    #[[ #233 ryggningsljudet: hovtakten mats i ljud.spec, och den maste
    #   ga genom SoundController:step -- inte genom en avskrift. ]]
    ("SoundController",    "src/client/SoundController.luau"),
    ("Input",              "src/client/Input.luau"),
    ("TouchControls",      "src/client/TouchControls.luau"),
    ("Genomsikt",          "src/client/Genomsikt.luau"),
    ("HastGang",           "src/client/HastGang.luau"),
]

# require-formerna som förekommer i koden, till modulnamn.
# HorseCore star kvar sarskilt: utan barn blir det __Core, tabellen stubbfilen
# bygger. Sista alternativet tar de ovriga ReplicatedStorage-modulerna
# (UBRFSpelData, UBRFSkotsel, UBRFSpel, Stallet, UBRFKomplex).
# Lokalnamnet for ReplicatedStorage varierar i repot: `RS` i vissa filer,
# `ReplicatedStorage` i andra (StallService, GameplayService). Bada maste
# kannas igen -- annars lamnas require:t orort och luau far en nil-sokvag.
REQUIRE = re.compile(
    r'require\(\s*(?:script\.Parent\.(\w+)'
    r'|script\.(\w+)'
    r'|(?:game:GetService\("ReplicatedStorage"\)|RS|ReplicatedStorage)\.HorseCore(?:\.(\w+))?'
    r'|(?:game:GetService\("ReplicatedStorage"\)|RS|ReplicatedStorage)\.(\w+))\s*\)')

MATERIALLISTA = ROT / "tests" / "roblox-material.txt"


def material() -> list:
    """De Enum.Material-namn UBRF far anvanda, ur EN fil.

    Stubbarnas Enum.Material svarade forr pa vilket namn som helst, sa
    Enum.Material.CorrugatedMetal passerade hela sviten och sprack forst i
    Studio. Listan injiceras nu i stubbarna i stallet for att skrivas av."""
    rader = MATERIALLISTA.read_text(encoding="utf-8").splitlines()
    return [r.strip() for r in rader if r.strip() and not r.startswith("#")]


def las(rel: str) -> str:
    return (ROT / rel).read_text(encoding="utf-8")


class BankFel(SystemExit):
    """Ett byggfel i banken (#252 DEL B). Arver SystemExit sa att kor.sh far
    exitkod 1 och texten — inte en Python-traceback — och sa att en spec
    aldrig kan starta pa en bunt som inte hanger ihop."""
    def __init__(self, text: str):
        super().__init__("BANKEN FAIL-CLOSED — " + text)


#[[ Kommentarer i Luau: block (`--[[ ... ]]`, `--[=[ ... ]=]`) och rad. En
#   require som bara star i en kommentar ar ingen require; den varken byts
#   eller kravs. ]]
_KOMMENTAR = re.compile(r"--\[(=*)\[.*?\]\1\]|--[^\n]*", re.S)


def _kommentarspann(kalla: str) -> list:
    return [(m.start(), m.end()) for m in _KOMMENTAR.finditer(kalla)]


def inlina(kalla: str, kanda: set, rel: str, spec_rel: str, har_core: bool) -> str:
    """Byter require-anrop mot modulnamn — och FALLER om namnet inte finns.

    Forr blev en require av en modul som saknades i bunten det nakna namnet,
    alltsa en odefinierad global: `nil`, tyst. DEL A visade vad det kostar
    (`TackForradService` var nil i 14 specar utan att en rad sa ifran).
    Nu kraver varje require att modulen ligger FORE den i bunten; HorseCore
    utan barn blir `__Core` bara om stubbfilen faktiskt bygger ett."""
    spann = _kommentarspann(kalla)

    def byt(m):
        if any(a <= m.start() < b for a, b in spann):
            return m.group(0)
        namn = next((g for g in m.groups() if g), "__Core")
        if namn == "__Core":
            if not har_core:
                raise BankFel(
                    f"{spec_rel}: {rel} require:ar HorseCore som helhet (__Core), "
                    f"men stubbfilen bygger inget __Core. Anvand tests/stubs.luau "
                    f"eller ta modulen ur bunten.")
            return namn
        if namn not in kanda:
            raise BankFel(
                f"{spec_rel}: {rel} require:ar `{namn}`, som inte ligger FORE den i bunten.\n"
                f"  Laddade fore: {', '.join(sorted(kanda)) or '(inga)'}\n"
                f"  Lagg (\"{namn}\", <sokvag>) i bunten fore {rel}, eller ta bort require:t.")
        return namn
    return REQUIRE.sub(byt, kalla)


_BUNTDEF = re.compile(r"^([A-Z][A-Z_]*)\s*=\s", re.M)


#[[ `typing.Optional[str]`, INTE `str | None`. Den korta formen ar Python
#   3.10+ och annoteringen evalueras vid `def`, alltsa redan vid import. Pa
#   Tobias Windows-maskin (Python 3.7) gjorde den att HELA banken dog i en
#   TypeError innan en enda spec byggdes — `bash roblox/tests/kor.sh` gick
#   inte att kora alls. CI kor 3.12 och sag ingenting.
#
#   Det ar samma klass av fel som DEL B finns till for: en grind som ar
#   gron dar den mats och dod dar den behovs. Resten av den har filen har
#   inga versionsberoende konstruktioner; hall det sa. ]]
def kontrolleraBuntdefinitioner(kalla: typing.Optional[str] = None) -> None:
    """Varje bunt far definieras EN gang i den har filen. DEL A: FORBEREDELSE
    stod tre ganger, Python lat den sista vinna, och #235:s tillagg hamnade i
    en dod kopia. Det far inte kunna handa tyst igen."""
    text = kalla if kalla is not None else pathlib.Path(__file__).read_text(encoding="utf-8")
    antal = {}
    for m in _BUNTDEF.finditer(text):
        antal[m.group(1)] = antal.get(m.group(1), 0) + 1
    dubbla = sorted(n for n, k in antal.items() if k > 1)
    if dubbla:
        raise BankFel("bunten definieras mer an en gang i build.py: "
                      + ", ".join(f"{n} ({antal[n]}x)" for n in dubbla)
                      + ". Bara den sista tilldelningen lever; ta bort de andra.")


def modulblock(namn: str, rel: str, kropp: str) -> str:
    """Ett modulblock i den ihopfogade filen.

    Egen funktion av ETT skal: falsifierbarhet. Efterkontrollen i `foga` —
    att varje deklarerad modul star exakt en gang i den KORDA filen — var
    den enda grinden i kontraktet som gick att koppla ur utan att ett enda
    prov blev rott, eftersom emissionen lag inbakad i loopen och ingen
    kunde simulera en emission som tappar en modul. En grind som aldrig
    visats kunna bli rod ar inte evidens; det ar hela slutsatsen i DEL A,
    och den galler lika hart for grindarna i den har filen.

    `testa-build.py: deklarerad_men_ej_emitterad` byter ut funktionen och
    kraver att bygget faller."""
    block = f"--[[ ══ {rel} ══ ]]\nlocal {namn} = (function()\n{kropp}\nend)()\n"
    #[[ FJARRKONTRAKTET VIDARE TILL STUBBEN.
    #
    #   Modulerna emitteras som LOKALER, sa stubbarna -- som ligger forst i
    #   filen -- kan inte na `Networking`. Utan den har raden gissade
    #   bankens fjarrfabrik `RemoteEvent` for VARJE fjarrobjekt, aven de
    #   tva som ar `RemoteFunction` i produktion. Det gjorde ett nekat
    #   fjarranrop omojligt att mata: stubbens `InvokeServer` svarade
    #   hardkodat `true`.
    #
    #   Listan kopieras inte hit. Den lamnas ut ur modulen sjalv via
    #   `Networking.definitioner()`, som redan finns for `Integritet`. ]]
    if namn == "Networking":
        block += "__fjarrdefinitioner = Networking.definitioner()\n"
    return block


_PRODUKT = ("src/", "game/", "buildings/")


def kontrolleraBunt(spec_rel: str, moduler) -> None:
    """Bunten ska vara uttalad och hel: minst en produktmodul, inga
    dubbletter, och varje deklarerad fil ska finnas."""
    if not moduler:
        raise BankFel(f"{spec_rel}: bunten ar tom — en spec utan produktmoduler ar inget prov.")
    namn = [n for n, _ in moduler]
    dubbla = sorted({n for n in namn if namn.count(n) > 1})
    if dubbla:
        raise BankFel(f"{spec_rel}: bunten deklarerar samma modul mer an en gang: "
                      + ", ".join(dubbla) + ". Den sista skuggar den forsta; ta bort en.")
    for n, rel in moduler:
        if not (ROT / rel).is_file():
            raise BankFel(f"{spec_rel}: bunten deklarerar {n} = {rel}, men filen finns inte.")
    if not any(rel.startswith(_PRODUKT) for _, rel in moduler):
        raise BankFel(f"{spec_rel}: bunten laddar noll produktmoduler "
                      f"(bara {', '.join(rel for _, rel in moduler)}). Ett tomt pass ar inget pass.")

def valjBunt(spec_rel: str):
    """Vilken bunt och vilka stubbar en spec far, ur namnet."""
    # Ordningen ar viktig: "forberedelse" far inte falla igenom till MODULER,
    # dar varken UBRFSkotsel eller Stallet finns. Testas forst av det skalet.
    # #161: skotselpass.spec provar skotselns moment, passets eftervard och
    # DataStore-lagret. Den behover HELA FORBEREDELSE-bunten, och maste
    # testas FORE "spel" — filnamnet innehaller inte "spel", men den ska
    # heller inte falla igenom till MODULER dar varken UBRFSkotsel,
    # Sparning eller SparService finns.
    #[[ FORST av alla: "integration" ska inte kunna falla igenom till nagon
    #   annan bunt. Den behover BADE tjanstestacken och riggen. ]]
    #[[ Sprakgrinden kor pa KLIENTBANKEN: den mater att HUD:en, hjalpen,
    #   pekknapparna och prompterna FAKTISKT ritas om, alltsa mot samma
    #   controllers som init.client startar. ]]
    #[[ FORE "sprak": nej-vagssvepet behover TJANSTERNA och klientens
    #   rendering i samma korning, alltsa integrationsbanken. Ligger den
    #   efter faller den igenom till KLIENT dar GameplayService inte finns. ]]
    #[[ Ledningsspecen behover tjanstestacken: LedService och
    #   GameplayService. Samma bunt som integration. ]]
    #[[ Tackspecen behover riggen OCH tjansterna: den bygger en riktig
    #   hast ur HastRigg och satter fysisk utrustning pa henne.
    #   `buren-tack.spec` (#182) fangas av samma gren och SKA gora det:
    #   den mater utrustningen mellan boxfronten och hasten och behover
    #   exakt samma bunt. `klient-burenstatus.spec` far daremot KLIENT
    #   via "klient"-grenen langre ned — den mater HUD-raden, inte
    #   tjansterna, och DinHast finns bara i klientbunten. ]]
    #[[ Hojdspecen bygger RIKTIGA riggar i tre storlekar och kor
    #   markkontaktens egen rakning; samma bunt som tackspecen. ]]
    #[[ #176: spelbygget. Samma varld som bygge.spec, men med QA-flaggan AV
    #   (se injektionen nedan). Maste sta FORE "bygge", som annars fangar
    #   den — den ar den enda spec som mater vad SPELAREN ser. ]]
    #[[ #246 A: avslagets argument genom hela forberedelsekedjan. Samma
    #   bunt som ridefirst — den mater REGELN i Preparation plus tjansten,
    #   och den behover darfor bade modulen och GameplayService. Grenen
    #   star FORST sa att den inte kan falla igenom till MODULER, dar
    #   varken Preparation eller Sprak finns. ]]
    if "ridanu" in spec_rel:
        #[[ KOHERENS: varlden PLUS tjansterna. QA-sekvensen i #246 borjar
        #   med att spelaren TAR sadeln ur boxfronten, och fronterna hangs
        #   av `TackForradService` pa den BYGGDA varlden. Utan hus svarar
        #   `tagSadel` med `tack.ingen_mottagare`, och da mater provet sin
        #   egen avsaknad av varld i stallet for spelarens vag. ]]
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    #[[ #FUN FIRST: ridefirst.spec mater regeln, inte varlden — samma bank
    #   som forberedelsen, dar Preparation, Svar och RidKanon finns. ]]
    #[[ #248 Fas A: tavlingsklader-katalogen ar en REN datamodul utan
    #   beroenden — ingen varld, inga tjanster, ingen klient. Den far
    #   darfor sin EGEN minimala bunt med bara modulen i. En storre bunt
    #   hade dolt om katalogen borjat krava nagot den inte ska krava.
    #
    #   `elif`, inte `if`: efter merge av #249 ar `ridanu` forsta grenen
    #   i kedjan. Ett andra `if` hade brutit kedjan och gjort varje gren
    #   under den oåtkomlig. ]]
    #[[ #248 Fas B: livscykeln. FORE grenen nedan -- strangen
    #   "tavlingsklader-session" INNEHALLER "tavlingsklader", och foll
    #   annars igenom till Fas A:s minimala bunt dar tjansten inte finns.
    #   Exakt den genomfallning kommentarerna om "forberedelse" och
    #   "spelbarhet" varnar for. ]]
    elif "tavlingsklader-session" in spec_rel:
        moduler = TAVLINGSSESSION
        stubbar = "tests/stubs.luau"
    elif "tavlingsklader" in spec_rel:
        moduler = [("Tavlingsklader", "src/shared/HorseCore/Tavlingsklader.luau")]
        stubbar = "tests/stubs.luau"
    #[[ D1 (#266): klassprofilen ar en REN regelmodul utan beroenden. Egen
    #   minimal bunt av samma skal som tavlingsklader-katalogen. ]]
    elif "regelprofil" in spec_rel:
        moduler = [("Klassprofil", "src/shared/HorseCore/Klassprofil.luau")]
        stubbar = "tests/stubs.luau"
    elif "ridefirst" in spec_rel:
        #[[ INTEGRATION, inte FORBEREDELSE: provet kor den VERKLIGA
        #   GameplayService.ridaNu-kedjan med rigg, fysisk utrustning och
        #   valfardsgrind. Agarskapsbuggen syntes inte i ett rent regelprov. ]]
        moduler, stubbar = INTEGRATION, "tests/stubs.luau"
    elif "spelbuild" in spec_rel:
        moduler, stubbar = BYGGE, "tests/stubs-bygge.luau"
    #[[ #169 P1: StateSync-auktoriteten provas mot TJANSTEN med en riktig
    #   rigg — samma bank som integrationen, eftersom spoofen bara gar att
    #   mata om hasten faktiskt kan flyttas i varlden. ]]
    elif "statesync" in spec_rel:
        moduler, stubbar = INTEGRATION, "tests/stubs.luau"
    #[[ #233 Fas 4b. Samma bank som statesync och av samma skal: den
    #   auktoritativa vagen gar genom HorseService pa en RIKTIG rigg, och
    #   reconcile-matningen behover MovementController ur samma bunt. ]]
    #[[ #264 INFRA-2A: ridloggen mats genom HorseService pa en riktig rigg,
    #   samma bank som ridinput. ]]
    #[[ #264 INFRA-2B2: KOHERENS, for att hindren ska komma ur det RIKTIGA
    #   anlaggningsbygget (med speglingen) och registreras av HorseService. ]]
    #[[ #264 INFRA-OBS-PLATS1: det riktiga ridhuset och tjansterna. ]]
    #[[ #264 INFRA-FORSOK1: samma bank — voltdata ur den riktiga ramen. ]]
    elif "forsok" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    #[[ Start/halt-lektionen: samma bank som voltlektionen. ]]
    elif "markbomlektion" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    #[[ D2c: kedjan clear round -> eftervard behover ridhuset OCH
    #   tjanstestacken (GameplayService finns i KOHERENS). ]]
    #[[ D5: tavlingsklader vid clear round-anmalan: ridhuset, tjansterna och klienten. ]]
    elif "clearround-klader" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    elif "clearround-eftervard" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    elif "clearroundlektion" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    elif "galopplektion" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    elif "halvvoltlektion" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    elif "vaglektion" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    elif "tempolektion" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    elif "serpentinlektion" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    elif "overganglektion" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    elif "haltlektion" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    #[[ #264 INFRA-VOLT1: samma bank som ridplats — den riktiga ramen. ]]
    elif "volt" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    elif "ridplats" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    #[[ B4a: nedslagshandelsen ar ett MODULKONTRAKT -- bara HinderObservation. ]]
    #[[ B4b: olydnadsklassificeringen, samma modulkontrakt som nedslaget. ]]
    #[[ B4c: skuggbedomningen ar ren -- bara modulen. ]]
    elif "clearroundunderlag" in spec_rel:
        moduler = [("ClearRoundUnderlag", "src/server/ClearRoundUnderlag.luau")]
        stubbar = "tests/stubs.luau"
    elif "hinderolydnad" in spec_rel:
        moduler = [("HinderObservation", "src/server/HinderObservation.luau")]
        stubbar = "tests/stubs.luau"
    elif "hindernedslag" in spec_rel:
        moduler = [("HinderObservation", "src/server/HinderObservation.luau")]
        stubbar = "tests/stubs.luau"
    elif "hinderobservation" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    elif "ridobservation" in spec_rel:
        moduler, stubbar = INTEGRATION, "tests/stubs.luau"
    elif "ridlogg" in spec_rel:
        moduler, stubbar = INTEGRATION, "tests/stubs.luau"
    elif "ridinput" in spec_rel:
        moduler, stubbar = INTEGRATION, "tests/stubs.luau"
    elif "hasthojd" in spec_rel or "avsittning" in spec_rel:
        moduler, stubbar = INTEGRATION, "tests/stubs.luau"
    #[[ FORE den bredare "tack"-grenen: strangen "tack-fas1" INNEHALLER
    #   "tack", och hamnade annars i integrationsbanken utan varld. Samma
    #   genomfallning som noten om "spelbarhet" varnar for. ]]
    elif "tack-fas1" in spec_rel or "tack-fas2" in spec_rel or "tack-fas3" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    elif "tack" in spec_rel:
        moduler, stubbar = INTEGRATION, "tests/stubs.luau"
    #[[ FORE den bredare "ledning"-grenen: "ledning-integration"
    #   INNEHALLER "ledning" och hamnade annars i integrationsbanken,
    #   som saknar bade varlden och klientens InteractionController. ]]
    elif "promptkonflikt" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    #[[ MULTI_HORSE: flera ledningar samtidigt. FORE "ledning"-grenen ar
    #   inte nodvandigt — "flerhast" innehaller inte "ledning" — men den
    #   behover SAMMA bunt som ledning.spec, alltsa INTEGRATION. ]]
    elif "flerhast" in spec_rel:
        moduler, stubbar = INTEGRATION, "tests/stubs.luau"
    #[[ M3: ankarets takt. Samma bunt som ledning.spec av samma skal —
    #   provet driver `LedService._steg` pa en riktig rigg. ]]
    elif "ledtakt" in spec_rel:
        moduler, stubbar = INTEGRATION, "tests/stubs.luau"
    #[[ M3: sparet som rutthistorik. Samma bunt, samma skal. ]]
    elif "ledspar" in spec_rel:
        moduler, stubbar = INTEGRATION, "tests/stubs.luau"
    #[[ M3.1: navvagens livslangd i hornet. Samma bunt, samma skal. ]]
    elif "ledvag" in spec_rel:
        moduler, stubbar = INTEGRATION, "tests/stubs.luau"
    elif "hornlektion" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    elif "tempocoachning" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    elif "ledningsminne" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    elif "skotselminne" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    elif "instruktorstart" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    elif "lektionsminne" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    elif "lektionsaterkoppling" in spec_rel:
        moduler, stubbar = KLIENT, "tests/stubs.luau"
    elif "utrustning-rattelse" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    elif "ledlektion" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    elif "ledning-integration" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    elif "ledning" in spec_rel:
        moduler, stubbar = INTEGRATION, "tests/stubs.luau"
    elif "sprak-en" in spec_rel:
        moduler, stubbar = INTEGRATION, "tests/stubs.luau"
    elif "sprak" in spec_rel:
        moduler, stubbar = KLIENT, "tests/stubs.luau"
    elif "integration" in spec_rel or "roster" in spec_rel:
        moduler, stubbar = INTEGRATION, "tests/stubs.luau"
    #[[ Skotselpass flyttades till INTEGRATION nar blockerare 5 lade
    #   utrustningen fysiskt i uppsittningsgrinden: passets livscykel
    #   borjar med ett mount, och ett mount kraver nu en RIKTIG rigg att
    #   sadla. INTEGRATION ar FORBEREDELSE plus riggen, sa inget tappas. ]]
    elif "skotselpass" in spec_rel:
        moduler, stubbar = INTEGRATION, "tests/stubs.luau"
    #[[ Kontraktsgrinden for DRIV/BROMS mater KEDJAN Input ->
    #   MovementController -> TouchControls och behover darfor hela
    #   klientbunten. Grenen star fore "klient" av ren tydlighet: namnet
    #   innehaller inte strangen, och en lasare ska inte behova rakna ut
    #   vilken bunt den hamnar i. ]]
    #[[ #244: bannerspecen mater BADE lektionsytan och att den gamla
    #   hjalprutan ar slackt i en touch-session (kontraktets krav 7).
    #   `KontrollHjalp` finns bara i klientbunten, sa specen kor dar.
    #   Grenen star FORE "klient" av samma skal som `driv-broms` nedanfor:
    #   namnet innehaller inte strangen, och en lasare ska inte behova
    #   rakna ut vilken bunt den hamnar i. ]]
    elif "coachbanner" in spec_rel:
        moduler, stubbar = KLIENT, "tests/stubs.luau"
    elif "driv-broms" in spec_rel:
        moduler, stubbar = KLIENT, "tests/stubs.luau"
    elif "klient-fyrsprang" in spec_rel:
        moduler, stubbar = KLIENT + [("BuildKit", "buildings/BuildKit.luau")], "tests/stubs.luau"
    elif "klient" in spec_rel:
        moduler, stubbar = KLIENT, "tests/stubs.luau"
    #[[ #264 INFRA-PLATS1: platsgrunden provas ovanpa det byggda, med
    #   Ugnetas riktiga vag, alltsa samma bank som gestalten. ]]
    elif "ridhusplats" in spec_rel:
        moduler, stubbar = GESTALT, "tests/stubs-bygge.luau"
    elif "gestalt" in spec_rel:
        moduler, stubbar = GESTALT, "tests/stubs-bygge.luau"
    elif "paritet" in spec_rel or "ugneta" in spec_rel:
        # ugneta.spec provar larar-UX:en ovanpa samma moduler som
        # paritetsspecen: RidKanon, Ugneta och UgnetaController.
        moduler, stubbar = PARITET, "tests/stubs.luau"
    #[[ #259 Gate 1A: taktgrinden mater HELA kedjan — `Skopa` sjalv, och de
    #   tva konkreta amplifieringsvagarna ur #258 genom RIKTIGA
    #   `OnServerInvoke`-handlare i LedService och GameplayService. Den
    #   behover darfor integrationsbunten, inte en egen minimal.
    #   Grenen star FORE "forberedelse" av samma skal som `coachbanner`
    #   star fore "klient": en lasare ska inte behova rakna ut vilken bunt
    #   ett namn hamnar i. ]]
    elif "takt" in spec_rel:
        moduler, stubbar = INTEGRATION, "tests/stubs.luau"
    #[[ #263 Gate 2A: First Ride mater HELA vagen — tilldelning, rigg,
    #   utrustning, malzon och uppsittning genom riktiga tjanster. Samma
    #   bunt som takt, av samma skal. ]]
    elif "forstaritten" in spec_rel:
        moduler, stubbar = INTEGRATION, "tests/stubs.luau"
    #[[ #264 INFRA-1: sparschemat v2 och SparService mot den stubbade
    #   DataStore. FORBEREDELSE ar minsta bunt med bade Sparning och
    #   SparService; ingen tjanstestack eller rigg behovs. ]]
    elif "sparning" in spec_rel:
        moduler, stubbar = FORBEREDELSE, "tests/stubs.luau"
    elif "forberedelse" in spec_rel:
        moduler, stubbar = FORBEREDELSE, "tests/stubs.luau"
    #[[ FORE "spel": strangen "spelbarhet" INNEHALLER "spel", sa den hamnar
    #   annars i speldatans bank utan BuildKit och Anlaggningen — samma
    #   genomfallning som kommentaren om "forberedelse" varnar for. Den
    #   traffade mig direkt: forsta korningen dog pa `BuildKit.M` som nil. ]]
    #[[ PHYSICAL_WORLD_COHERENCE_GATE: varlden PLUS tjansterna. Den behover
    #   samma bank som spelbarheten -- byggd varld, DorrService, Stallet och
    #   HastRigg -- och star fore "spel" av samma skal som spelbarheten. ]]
    #[[ Topologigrinden mater ZONER i den byggda varlden och behover samma
    #   bank som spelbarheten. ]]
    #[[ Manifestet behover varlden, tjansterna och speldatan — samma bank
    #   som spelbarheten. ]]
    elif "varldsmanifest" in spec_rel:
        moduler, stubbar = SPELBARHET, "tests/stubs-bygge.luau"
    elif "preflight" in spec_rel:
        moduler, stubbar = SPELBARHET, "tests/stubs-bygge.luau"
    #[[ #171: integritetsgrinden mater preflightens punkt 9 och 10 och
    #   behover darfor samma bank som preflighten — inklusive Networking,
    #   den genererade UBRFBuild och Integritet. ]]
    #[[ ROBLOX_RUNTIME_ROUTING: MinHast far inte bli tva. Provet startar
    #   SparService och StallService pa riktigt och mater ReplicatedStorage,
    #   sa det behover samma bunt som forberedelsen -- men INTEGRATION valjs
    #   for att specen ocksa lasar StallService.hastIdFor mot en riktig
    #   tilldelning. Ingen annan spec har "fjarrdublett" i namnet. ]]
    elif "fjarrdublett" in spec_rel:
        moduler, stubbar = INTEGRATION, "tests/stubs.luau"
    elif "integritet" in spec_rel:
        moduler, stubbar = SPELBARHET, "tests/stubs-bygge.luau"
    elif "topologi" in spec_rel:
        moduler, stubbar = SPELBARHET, "tests/stubs-bygge.luau"
    elif "varldskoherens" in spec_rel:
        moduler, stubbar = SPELBARHET, "tests/stubs-bygge.luau"
    #[[ HUD-koherensen (PHYSICAL_WORLD_COHERENCE punkt 1, 3 och 6) behover
    #   BADE den byggda varlden och klientens HUD. Den bunten ar
    #   integrationsbanken PLUS varlden, och den kor pa de RIKA stubbarna
    #   eftersom PreparationController ritar GUI. ]]
    elif "varldshud" in spec_rel:
        moduler, stubbar = KOHERENS, "tests/stubs.luau"
    elif "spelbarhet" in spec_rel:
        moduler, stubbar = SPELBARHET, "tests/stubs-bygge.luau"
    elif "spel" in spec_rel:
        moduler, stubbar = SPEL, "tests/stubs.luau"
    elif pathlib.Path(spec_rel).name == "sikt.spec.luau":
        moduler, stubbar = SIKT, "tests/stubs-bygge.luau"
    elif "qa" in spec_rel:
        moduler, stubbar = QA, "tests/stubs-bygge.luau"
    #[[ Markgrinden (P0 efter det fysiska testet): varlden och inget mer.
    #   Den mater STOD over hela tomten, inte gangbarhet mellan vaggar, och
    #   behover darfor varken speldata eller tjanster. Ingen annan spec har
    #   "mark" i namnet, sa grenen kan sta har. ]]
    #[[ Handighetsgrinden: samma bank som markgrinden — den byggda varlden
    #   och inget mer. Ingen annan spec har "handighet" i namnet. ]]
    elif "belysning" in spec_rel:
        moduler, stubbar = BELYSNING, "tests/stubs-bygge.luau"
    elif "ytmaterial" in spec_rel:
        moduler, stubbar = YTMATERIAL, "tests/stubs-bygge.luau"
    elif "handighet" in spec_rel:
        moduler, stubbar = BYGGE, "tests/stubs-bygge.luau"
    elif "mark" in spec_rel:
        moduler, stubbar = BYGGE, "tests/stubs-bygge.luau"
    #[[ Boxdorrarna (2026-11-28): den byggda varlden plus dorrtjansten,
    #   samma bank som First Playable. Ingen annan spec har "boxdorr" i
    #   namnet. ]]
    elif "boxdorr" in spec_rel:
        moduler, stubbar = FORSTAPLAYABLE, "tests/stubs-bygge.luau"
    elif "forstaplayable" in spec_rel:
        moduler, stubbar = FORSTAPLAYABLE, "tests/stubs-bygge.luau"
    elif "bygge" in spec_rel:
        moduler, stubbar = BYGGE, "tests/stubs-bygge.luau"
    elif "geometri" in spec_rel:
        moduler, stubbar = GEOMETRI, "tests/stubs.luau"
    else:
        moduler, stubbar = MODULER, "tests/stubs.luau"
    return moduler, stubbar


def foga(spec_rel: str, moduler, stubbar: str) -> pathlib.Path:
    """Fogar ihop stubbar + bunten + specen till EN korbar fil — fail-closed
    (#252 DEL B): bunten kontrolleras fore, varje require maste ha sin modul
    fore sig, och efterat maste varje deklarerad modul finnas i utdatan."""
    kontrolleraBuntdefinitioner()
    kontrolleraBunt(spec_rel, moduler)
    stubbtext = las(stubbar).replace(
        "local __MATERIAL = {}",
        "local __MATERIAL = { " + ", ".join(f'"{m}"' for m in material()) + " }",
        1)
    har_core = "__Core" in stubbtext
    delar = [stubbtext]
    #[[ Bankens varld ar QA-varlden: bygge.spec raknar de gula dorrmarkorerna
    #   mot antalet dorrar i datan. Sedan #162 byggs de bara nar flaggan ar
    #   satt, sa banken satter den. En spelbuild gor det inte.
    #
    #   DARFOR FANNS ETT HAL (#176): varje spec kordes som QA-build, sa
    #   ingen spec kunde se vad SPELAREN ser. De gula spelabstraktions-
    #   markorerna byggdes villkorslost och syntes i spelet i manader utan
    #   att en enda grind kunde mata det. `spelbuild.spec` far darfor
    #   flaggan AV och ar den enda specen som mater produktvagen. ]]
    spelbuild = "spelbuild" in spec_rel
    delar.append("local UBRF_QA_MARKORER = %s\n"
                 % ("false" if spelbuild else "true"))
    kanda: set = set()
    for namn, rel in moduler:
        kropp = inlina(las(rel), kanda, rel, spec_rel, har_core)
        delar.append(modulblock(namn, rel, kropp))
        kanda.add(namn)
        # Hjalper/Svar/RidKanon ligger med sedan G02-B: MovementController
        # laser dem ur Core, precis som produktionen gor.
        # ...men bara nar stubbfilen faktiskt bygger ett __Core. Byggstubbarna
        # (stubs-bygge.luau) gor inte det: de stubbar huset, inte hastsystemet.
        if har_core and namn in ("Config", "Gaits", "Ridtrappa", "StateMachine", "RigAdapter",
                                "Riggprofiler", "Utseende",
                    "Networking", "RidKanon", "Gangfas", "Hjalper", "Svar", "Telemetri",
                    "Inspelning", "Kameralage", "Pass", "Sparning"):
            delar.append(f"__Core.{namn} = {namn}\n")
    delar.append(f"--[[ ══ {spec_rel} ══ ]]\n{inlina(las(spec_rel), kanda, spec_rel, spec_rel, har_core)}\n")
    text = "\n".join(delar)
    #[[ Efterkontroll: varje deklarerad modul ska sta EXAKT en gang i den
    #   korda filen. Det ar den rad som gor deklarationen till ett kontrakt
    #   och inte en onskan. ]]
    for namn, rel in moduler:
        n = text.count(f"\nlocal {namn} = (function()\n")
        if n != 1:
            raise BankFel(f"{spec_rel}: {namn} ({rel}) ar deklarerad i bunten men star "
                          f"{n} ganger i den korda filen (ska vara 1).")
    UT.mkdir(parents=True, exist_ok=True)
    mal = UT / (pathlib.Path(spec_rel).stem + ".luau")
    mal.write_text(text, encoding="utf-8")
    return mal


def bygg(spec_rel: str) -> pathlib.Path:
    return foga(spec_rel, *valjBunt(spec_rel))

if __name__ == "__main__":
    specar = sys.argv[1:] or ["tests/movement.spec.luau"]
    for s in specar:
        p = bygg(s)
        # encoding="utf-8" ar inte kosmetiskt: specarna innehaller a, a och
        # o, och pa en Windows-varddator dar Python defaultar till cp1252
        # kastade den har raden UnicodeDecodeError och FALLDE HELA BYGGET
        # innan en enda spec kordes. Samma klass av portabilitetsfel som
        # #159 rattade for sokvagarna.
        print(f"{p.relative_to(ROT.parent)}: {len(p.read_text(encoding='utf-8'))} tecken")
