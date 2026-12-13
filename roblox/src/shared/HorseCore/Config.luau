--!strict
--[[
	Konfigurationen — hästens siffror, raserna och animations-id:na.

	Ingen siffra för en enskild häst finns hårdkodad i logiken. Allt läses
	ur Configuration-instanser på modellen, med värdena här som fallback.
	Det är det som gör att en ny ras eller en ny modell fungerar direkt, och
	att en enskild häst går att trimma i Studio utan att kod ändras.

	Tre konfigurationsblock, som i den föreslagna hierarkin:
	  HorseStats      — lynne och förmåga
	  GaitConfig      — avvikelser från standardgångarterna
	  AnimationConfig — animations-id per tillstånd
]]

local Config = {}

-- Gemensam ljudbank för hästar utan eget Sounds-attribut för ytan.
-- Fyll först efter godkänd uppladdning. Inga id:n finns i underlaget.
-- Nycklarna motsvarar filnamnen från tools/exportera-hovljud.mjs utan .wav.
Config.HOVLJUD = {} :: { [string]: string }

--[[ ── HorseStats ────────────────────────────────────────────────────
     Normaliserade 0..1 där inget annat anges. Fälten är samma som den
     befintliga hästdatan använder, så en häst går att flytta över utan
     att värdena tolkas om. ]]
Config.STATS = {
	HorseName = "Namnlös",
	Breed = "Warmblood",
	Level = 1,

	Speed = 0.50,         -- skalar gångarternas maxtempo
	Acceleration = 0.50,  -- skalar accel/retard
	Agility = 0.50,       -- skalar svarvheten
	Endurance = 0.50,     -- skalar uthållighetens storlek och återhämtning
	JumpStrength = 0.50,
	Temperament = "Calm", -- Calm | Energetic | Sensitive | Brave | Stubborn

	--[[ G02-B punkt 3: SKOLHÄSTPROFILEN. Namnet slås upp i
	     RidKanon.PROFILER och avgör hur hästen svarar — fördröjning, hur
	     mycket hon bryr sig om att hjälpen är tydlig, hur lätt hon tappar
	     balansen, hur mycket hon orkar.

	     Värdet kommer från UBRFSpelData (fältet `profil`), tilldelat ur
	     ridskolans egna beskrivningar av hästarna. Som attribut går det
	     att sätta per modell i Studio, precis som Breed. `skolhast` är
	     utgångsläget: en häst utan profil beter sig som modellen alltid
	     gjort. ]]
	Profil = "skolhast",

	--[[ Senior review #87: FÖRLÅTANDE och SKYGGHET som riktiga stats.
	     Spänningen behöver dem, och hästdatan i UBRFSpelData har dem
	     redan per häst — de saknades bara här. Defaultvärdena är samma
	     som webbens BAS_GAMEPLAY. ]]
	Forlatande = 0.60,
	Skygghet = 0.20,

	--[[ Senior re-review #87, blocker 2: KÄNSLIGHET som riktig stat.
	     Den räknades förut ur Temperament, och det KVANTISERADE hästen:
	     0,78 och 0,71 blev båda "Sensitive" och därmed 1,00. Cross-
	     platform-scenariot mätte upp följden — samma ritt gav crokino
	     spänning 0,28 på Roblox mot 0,16 på webben, och mac_kenzie
	     svarade 0,067 s för segt. Temperamentet finns kvar och styr
	     fortfarande accelBias och animation; känsligheten läser hästens
	     eget tal när det finns. Defaulten är webbens BAS_GAMEPLAY. ]]
	Kanslighet = 0.50,

	MaxStamina = 100,
	BondLevel = 0,
}

--[[ ── Rörelse ──────────────────────────────────────────────────────── ]]
Config.MOVEMENT = {
	--[[ ── Svängen som kurvatur ──────────────────────────────────────
	     Styraxeln ber om en KURVATUR i 1/meter — hur snävt hästen böjer
	     sig — och vridhastigheten faller ut som kurvatur × tempo. Det
	     betyder att svängradien blir 1/kurvatur oavsett fart, alltså att
	     en snabbare gångart automatiskt ger en vidare båge.

	     Förut räknades vridhastigheten direkt och växte med farten
	     (TurnRateBase + TurnRateGain × tempo, tak 2,20 rad/s). I
	     fyrsprång gav det 126 grader i sekunden, vilket gör att man viker
	     hästen genom en sväng i stället för att rida den. De gamla
	     fälten är borta; gångartens turn-faktor lever kvar och skalar
	     kurvaturtaket i stället för vridhastigheten.

	     CurvatureMax är satt så att full styrning i skritt ger 2,4 m
	     radie, samma som webbens kanon. Meningen ovanför sa tidigare
	     3,3 m och "samma som webbversionens modell" — den var sann före
	     harmoniseringen och motsade sedan raden rakt under. ]]
	-- HARMONISERAT MOT WEBBENS KANON (PO-beslut 2026-09-05): A är kanon,
	-- och Roblox följer den i stället för att bära en egen produktfysik.
	-- Var 0.30 (3,3 m radie i skritt), nu 0.42 (2,4 m) som webben.
	CurvatureMax = 0.42,   -- 1/m vid full styrning i skritt
	CurvatureTauPress = 0.13,   -- sekunder att lägga sig i bågen
	CurvatureTauRelease = 0.19, -- längre: att räta upp sig tar tid
	--[[ Sekunder från rakt till full båge (G02-A.1 P4). Ett TAK på hur
	     fort kurvaturen får ändras: gångartens kurvaturtak delat med den
	     här tiden. En vanlig insvängning ligger under taket och rörs
	     inte; ett riktningsbyte, som annars sveper bågen igenom snabbare
	     än hästen någonsin lägger sig i en, begränsas.
	     Samma tal som RidKanon.KAPPA_RAT_TID på webben. ]]
	CurvatureRateTime = 0.32,
	--[[ ÖVERGÅNGSFÖRLOPPET (senior review 2026-09-05).

	     Ett gångartsbyte är ett FÖRLOPP, inte en ny måltempo som
	     approach() rör sig mot. Tempot följer mjukstegskurvan u²(3−2u)
	     från det tempo hästen faktiskt har till den nya gångartens, över
	     en längd som beror på riktningen och på hur bestämt ryttaren ber.

	     Roblox körde tidigare bara linjär approach() med accel/retard.
	     Tabellerna hade paritet men KÄNSLAN hade det inte — ett byte tog
	     olika lång tid och hade olika form på de två ytorna. Det är
	     kärnrörelse, och kärnrörelse får inte vara plattformsspecifik.

	     Sekunder för en NEUTRAL häst. Samma tal som RidKanon.OVERGANG,
	     och paritetsspecen faller om de glider isär. ]]
	Transition = {
		walk = 0.80, trot = 0.95, canter = 1.20,   -- uppåt, per gångart man går TILL
		downSoft = 0.98,                            -- nedåt när ryttaren bara håller emot
		downFirm = 0.78,                            -- nedåt vid full broms
		switchAt = 0.55,                            -- var i förloppet ETIKETTEN byter
	},
	TurnAccel = 6.0,       -- hur snabbt svängen får fäste, rad/s²

	--[[ Vändning på stället. Kurvaturmodellen ger noll vridning vid noll
	     fart — omega är kurvatur GÅNGER tempo — och det är rätt under
	     ritt: en häst i rörelse ska inte kunna snurra på fläcken. Men en
	     häst som STÅR ska kunna vrida sig, och tillståndsmaskinen har ett
	     eget läge för det. Den här termen blandas in där farten är låg
	     och tonas ut helt när hästen går. ]]
	TurnInPlaceRate = 0.85,   -- rad/s vid full styrning från stillastående
	TurnInPlaceBelow = 0.55,  -- m/s: över detta finns den inte alls

	--[[ Rampen på styrutslaget, sekunder. En tangent är av eller på, så
	     utan den finns bara tre lägen: helt vänster, rakt, helt höger.
	     Press är kortare än Release: svängen ska ta direkt men lämnas
	     mjukt. Hålls tiderna under ~0,2 s känns styrningen fortfarande
	     omedelbar — över det börjar den kännas trög. ]]
	SteerTauPress = 0.11,
	SteerTauRelease = 0.17,

	--[[ Lutningen samordnad med webbversionen. Signalen är densamma på
	     båda — centripetalkraften, alltså vridhastighet × tempo, vilket
	     är samma storhet som kurvatur × tempo² — men Roblox tillät 0,26
	     rad (15°) mot webbens 0,075 (4,3°). Femton grader läser som
	     motorcykel; en häst lutar sig knappt. ]]
	LeanMax = 0.075,       -- radianer roll i skarp sväng ≈ 4,3°
	LeanGain = 0.012,      -- roll per (rad/s × m/s)
	LeanTau = 0.16,        -- utjämning, sekunder

	ReverseSpeed = 1.1,    -- m/s bakåt
	BrakeExtra = 2.4,      -- m/s² extra retardation vid begärt stopp

	JumpPower = 42,        -- studs/s uppåt
	JumpMinSpeed = 1.6,
	JumpCooldown = 0.85,
	JumpStamina = 6,

	SlopeAlign = 0.55,     -- hur mycket av markens lutning kroppen tar
	SlopeTau = 0.25,       -- utjämning, sekunder — utan den skakar hästen
	ProbeDepth = 8,        -- studs, markavkänningens räckvidd
}

--[[ ── RYGGNINGENS TAKT (#233, ryggningsljudet) ────────────────────

     UPPMÄTT UTGÅNGSLÄGE, inte antaget. Ryggningen var TYST, och det var
     två oberoende saker som gjorde den det:

       `Gaits.cycleLength("halt")` är 0, så `loco.phase` slutade växa,
       `Gaits.get("halt").steps` är 0, så ljudlagret hoppade över slaget.

     Före #239 klampade hon i SKRITTENS takt medan hon backade — fel
     takt, men inte tyst. Rättelsen där flyttade etiketten till halt och
     tystnaden följde med. Det var en känd bieffekt, redovisad i #239,
     och det här är dess order.

     TVÅ SLAG PER CYKEL, OCH DET ÄR HÄSTKUNSKAP, inte en ljudsmak.
     Ryggningen är en tvåtaktig diagonal gångart: hästen går bakåt i
     diagonala par, som i trav. Fyra slag hade varit skrittens takt
     baklänges, och spelet får aldrig lära ut fel hästhantering för att
     det låter fylligare.

     CYKELLÄNGDEN ÄR SPELKÄNSLA och alltså ett [antagande] tills Tobias
     hört den. 1,40 m per diagonalpar vid backtempot 1,1 m/s ger
     1,1 / 1,40 × 2 ≈ 1,6 hovslag i sekunden — en tydligt långsammare,
     mer deliberat takt än skrittens 2,7 slag/s vid samma fart. Kortare
     steg än skritten är också det ridmässigt riktiga: en häst som ryggar
     tar korta, bestämda steg, inte fulla skrittsteg baklänges.

     Talen står HÄR och inte i `Gaits`. Rygga har ingen gångartsrad och
     ska inte få en: en femte rad i `Gaits.BY_NAME` hade kunnat nås av
     `forSpeed`, och en rad i `Gaits.ORDER` hade flyttat varje index —
     taket, uthålligheten, serverns validering och paritetsprovet läser
     alla `Gaits.index`. Pinnen bor i `Ridtrappa`, takten här. ]]
Config.RYGGNING = {
	CycleLength = 1.40,  -- meter per diagonalpar
	Steps = 2,           -- hovnedslag per cykel — tvåtaktig diagonal
}

--[[ ── RIDINPUTENS TAKT (#233, Fas 4b) ─────────────────────────────
     Impulsspärren låg i `Input.IMPULS_SPARR` på klienten, och det var
     rätt så länge spärren bara var UX: den hindrade hamrande på den yta
     spelaren själv rörde.

     Fas 4b flyttar auktoriteten till servern, och då behöver servern
     samma tal. Ett andra `0.60` på serversidan hade varit en andra
     UX-takt som glider ifrån den första vid första trimningen — precis
     den sortens dubbla sanning kontraktet förbjuder. Talet står därför
     HÄR, i delad kod, och `Input` läser det.

     `ServerMarginal` är inte en uppmjukning av regeln utan en
     erkänd mätskillnad: klientens spärr mäts på klientens klocka och
     serverns på serverns, och paketen färdas inte lika fort. Två ärliga
     hjälper 0,60 s isär kan nå servern 0,56 s isär. Utan marginal hade
     grinden ätit legitima hjälper, och en grind som stryper ärlig
     ridning läses som trasig styrning och plockas bort i stället för
     justeras. Marginalen är liten nog att hamrande fortfarande faller:
     spam ligger på millisekunder, inte på 0,52 s.

     Skopan är samma slags DoS-vakt som `StateSync` redan har. Ärlig
     ridning ger som mest 1/0,60 ≈ 1,7 avsikter i sekunden; fyra i skopan
     med sex i påfyllning per sekund är långt över det och långt under
     vad en spammande klient försöker med. ]]
Config.RIDINPUT = {
	ImpulsSparr = 0.60,     -- sekunder mellan två hjälper, kanon
	ServerMarginal = 0.08,  -- serverns tolerans för nätverksjitter
	SkopaTak = 4,           -- avsikter i skopan
	SkopaPafyll = 6,        -- påfyllning per sekund
}

--[[ ── Avsittning bara från halt (Batch 0.11, E2) ─────────────────────

     `Stilla` är gränsen för «står»: gångarten är halt OCH farten är högst
     så här många m/s. `Nodutgang` är hur många sekunder spelaren som mest
     väntar efter ett SITT AV i rörelse innan hon sitter av ändå.

     KANON ÄR WEBBENS `RID_KANON.AVSITTNING` (src/riding/telemetri.js),
     exporterad som `RidKanon.AVSITTNING`. Talen står här för att
     RidKanon inte styr något i Roblox — men de ska vara IDENTISKA, och
     `klient-sittav-halt.spec` faller om de glider isär. ]]
Config.AVSITTNING = {
	Stilla = 0.05,   -- m/s
	Nodutgang = 6,   -- sekunder
}

--[[ ── Studs per meter ──────────────────────────────────────────────
     All spellogik räknar i meter för att matcha den befintliga
     ridmodellen. Roblox räknar i studs. Omräkningen sker på ett ställe. ]]
--[[ ── RÄCKVIDD FÖR SKÖTSELMOMENT ───────────────────────────────────
     Så nära hästen man måste stå för att få göra ett steg, i studs.

     Talet låg i `GameplayService` och var serverns ensamma sanning — och
     det var rätt så länge bara servern behövde det. P0-3 i Tobias andra
     Studio-test ändrade det: HUD:en visade "Greet her calmly" medan
     spelaren stod någon annanstans, alltså lovade den en handling servern
     samtidigt nekade. För att HUD:en ska kunna säga sanningen måste
     klienten känna SAMMA gräns, och två kopior av ett tal är en gräns som
     glider.

     12 studs är valt: närmare än uppsittningens 14, och samma tal som den
     tidigare S2-specen använde. Game feel avgörs i Studio, inte här. ]]
Config.STEG_RACKVIDD = 12

Config.STUDS_PER_METRE = 3.0

function Config.toStuds(metres: number): number
	return metres * Config.STUDS_PER_METRE
end

function Config.toMetres(studs: number): number
	return studs / Config.STUDS_PER_METRE
end

--[[ ── Raser ─────────────────────────────────────────────────────────
     En ras är enbart data. Ingen ras får egen controllerkod — behöver en
     ras något systemet inte kan, är det systemet som ska växa. ]]
Config.BREEDS = {
	Arabian      = { Speed = .62, Acceleration = .66, Agility = .74, Endurance = .78, JumpStrength = .55, Temperament = "Sensitive", Height = 1.52 },
	Thoroughbred = { Speed = .84, Acceleration = .74, Agility = .52, Endurance = .58, JumpStrength = .62, Temperament = "Energetic", Height = 1.63 },
	Friesian     = { Speed = .48, Acceleration = .42, Agility = .46, Endurance = .56, JumpStrength = .48, Temperament = "Calm",      Height = 1.65 },
	Icelandic    = { Speed = .44, Acceleration = .58, Agility = .70, Endurance = .82, JumpStrength = .40, Temperament = "Brave",     Height = 1.38 },
	Warmblood    = { Speed = .58, Acceleration = .55, Agility = .58, Endurance = .62, JumpStrength = .72, Temperament = "Calm",      Height = 1.66 },
	QuarterHorse = { Speed = .66, Acceleration = .82, Agility = .68, Endurance = .54, JumpStrength = .50, Temperament = "Calm",      Height = 1.52 },
	Andalusian   = { Speed = .54, Acceleration = .60, Agility = .66, Endurance = .60, JumpStrength = .54, Temperament = "Brave",     Height = 1.60 },
	Mustang      = { Speed = .60, Acceleration = .64, Agility = .72, Endurance = .74, JumpStrength = .56, Temperament = "Stubborn",  Height = 1.50 },
	Shetland     = { Speed = .30, Acceleration = .52, Agility = .76, Endurance = .70, JumpStrength = .30, Temperament = "Stubborn",  Height = 1.02 },
}

--[[ Lynnet styr uttryck, inte svårighet. Det ska märkas på hur hästen
     beter sig när den står still — aldrig på att den blir jobbig att rida. ]]
Config.TEMPERAMENTS = {
	Calm      = { idleInterval = 9.0, reactGain = 0.80, accelBias = 1.00, soundRate = 0.6 },
	Energetic = { idleInterval = 5.0, reactGain = 1.25, accelBias = 1.08, soundRate = 1.3 },
	Sensitive = { idleInterval = 6.0, reactGain = 1.35, accelBias = 1.04, soundRate = 1.1 },
	Brave     = { idleInterval = 10.0, reactGain = 0.70, accelBias = 1.02, soundRate = 0.5 },
	Stubborn  = { idleInterval = 8.0, reactGain = 0.90, accelBias = 0.92, soundRate = 0.8 },
}

--[[ ── Animationer ───────────────────────────────────────────────────
     Namnen är nycklar, inte id:n. De verkliga rbxassetid-strängarna sätts
     som attribut på AnimationConfig i modellen, så att varje ras kan ha
     egna klipp utan att koden vet om det. ]]
Config.ANIMATION_KEYS = {
	"Idle", "IdleLookAround", "IdleTailSwish", "IdleEarFlick", "IdlePawGround",
	"Walk", "Trot", "Canter", "Gallop",
	"JumpStart", "JumpAir", "JumpLand",
	"Stop", "BackUp", "TurnLeft", "TurnRight",
	"Rear", "Graze",
}

--[[ Vilket klipp ett tillstånd spelar, och hur lång övertoningen är.
     Övertoningarna är olika långa med flit: uppåt i gångart går snabbt
     (hästen tar i), nedåt går mjukare (den rullar ut). ]]
--[[ `phase = true` betyder att klippet INTE spelas av sin egen klocka utan
     spolas av `loco.phase`, alltså av tillryggalagd sträcka. Se
     `AnimationController:step` för varför, och `HASTRIGG-KRAVSPEC.md` § 4.

     Bara de fyra cykliska gångarterna är fasdrivna. `Jump`, `Landing`,
     `Stopping` och `TurningInPlace` är händelser: de ska ta lika lång tid
     varje gång oavsett hur långt hästen kom under dem, och en fas som
     inte tickar när hästen står still skulle låsa dem i första bildrutan.
     `BackingUp` lämnas på klockan därför att fasen bara växer med
     `moved`, som är en längd utan tecken — baklänges ser ut som framåt. ]]
Config.STATE_ANIMATION = {
	Idle           = { key = "Idle",      fade = 0.35, looped = true },
	Walk           = { key = "Walk",      fade = 0.30, looped = true, phase = true },
	Trot           = { key = "Trot",      fade = 0.22, looped = true, phase = true },
	Canter         = { key = "Canter",    fade = 0.20, looped = true, phase = true },
	Gallop         = { key = "Gallop",    fade = 0.18, looped = true, phase = true },
	Jump           = { key = "JumpAir",   fade = 0.12, looped = true },
	Landing        = { key = "JumpLand",  fade = 0.10, looped = false },
	Stopping       = { key = "Stop",      fade = 0.16, looped = false },
	BackingUp      = { key = "BackUp",    fade = 0.25, looped = true },
	TurningInPlace = { key = "TurnLeft",  fade = 0.28, looped = true },
}

Config.IDLE_VARIANTS = { "IdleLookAround", "IdleTailSwish", "IdleEarFlick", "IdlePawGround" }

--[[ ── Kamera ────────────────────────────────────────────────────────
     Basvärden; gångarterna lägger till sina egna avstånd och fov. ]]
Config.CAMERA = {
	BaseFov = 70,
	MaxFov = 80,
	Tau = 0.35,          -- hur trögt kameran följer gångartsbytet
	YawTau = 0.13,       -- hur trögt kameran följer hästens kurs
	                     -- Kort: hästen ska svänga först och bilden hinna
	                     -- ifatt. Över ~0,2 s tappar man känslan av att
	                     -- styra, under ~0,08 s rycker bilden igen.
	Shoulder = 2.0,      -- studs åt sidan
	LookAhead = 6.0,     -- studs framför hästen som kameran siktar mot
}

--[[ ── Sadelkameran (G02-E del 1, issue #150) ────────────────────────
     Ridningens STANDARDVY. Config.CAMERA ovan beskriver inte längre hur
     ridningen ser ut — den beskriver den utifrånvy som lånas ut som
     feedbackvinkel `utifran`. Talen där är oförändrade; det är
     betydelsen som flyttat.

     TRE AV TALEN HÄR BÄR PARITETEN mot webbens KAM_SADEL i
     src/scen3d.js och är därför enhetslösa — sekunder är sekunder, och
     en kvot är en kvot:

       YawTau, TauXZ, TauY   sekunder, identiska med webben
       FovKvot               × basfov, identisk med webben
       NedKvot               fall delat med siktavstånd = 3,5° under
                             horisonten, identisk med webben

     LÄNGDERNA kan inte vara lika — webben räknar i meter, Roblox i
     studs — och räknas därför ur den här ytans EGNA bomvärden i stället
     för att kopieras: siktavståndet är en multipel av CAMERA.LookAhead,
     och fallet är siktavståndet gånger NedKvot. Det gör att blickens
     VINKEL blir densamma på båda ytorna, vilket är det man känner.

     INGEN SKAKNING. Kommentaren överst i CameraController gäller dubbelt
     nära förstaperson: sadelvyn lägger inte till någon rörelse alls, den
     DÄMPAR den riggen redan har. ]]
Config.CAMERA.Saddle = {
	YawTau = 0.10,       -- s  — blicken hinner ifatt hästens kurs
	TauXZ = 0.05,        -- s  — ögat sitter nästan stelt i sadeln i sidled
	TauY = 0.30,         -- s  — taktens studs dämpas hårt i höjdled
	CapY = 0.40,         -- studs — ögat får aldrig glida längre från huvudet
	FovKvot = 1.128,     -- × BaseFov: hals, öron OCH väg ska rymmas
	BlickKvot = 5.38,    -- × LookAhead
	NedKvot = 0.0607,    -- fall / siktavstånd = 3,5° under horisonten
}

--[[ Längderna HÄRLEDS ur den här ytans egna bomvärden i stället för att
     kopieras från webben. Det är hela paritetstricket: kvoterna är lika,
     alltså blir synfältet och blickens vinkel lika, medan studs förblir
     studs och meter förblir meter. Räknas här och inte i kameran, så att
     det finns ett enda ställe att läsa dem på. ]]
Config.CAMERA.Saddle.Fov = Config.CAMERA.BaseFov * Config.CAMERA.Saddle.FovKvot
Config.CAMERA.Saddle.LookAhead = Config.CAMERA.LookAhead * Config.CAMERA.Saddle.BlickKvot
Config.CAMERA.Saddle.Fall = Config.CAMERA.Saddle.LookAhead * Config.CAMERA.Saddle.NedKvot

--[[ ── Uthållighet ───────────────────────────────────────────────────
     Får aldrig tvinga hästen till stopp. Den sänker taket, hästen rullar
     ned en gångart, och spelaren ser varför i HUD:en. ]]
Config.STAMINA = {
	LowThreshold = 0.35,   -- under detta börjar taket sjunka
	FloorGait = "trot",    -- lägsta tak uthållighet kan pressa ned till
	RecoveryDelay = 1.2,   -- sekunder efter ansträngning innan påfyllning
}

--[[ Läser ett attribut ur en Configuration med fallback och typkontroll.
     Fel typ i Studio ska aldrig krascha spelet — då används standardvärdet
     och en varning skrivs en gång per nyckel. ]]
local warned: { [string]: boolean } = {}

function Config.attr(container: Instance?, key: string, fallback: any): any
	if not container then return fallback end
	local value = container:GetAttribute(key)
	if value == nil then return fallback end
	if typeof(value) ~= typeof(fallback) then
		if not warned[key] then
			warned[key] = true
			warn(("[Horse] %s är %s, förväntade %s. Använder standardvärdet.")
				:format(key, typeof(value), typeof(fallback)))
		end
		return fallback
	end
	return value
end

--[[ Slår ihop ras och individ till en färdig statistiktabell. Individens
     attribut vinner över rasens; rasens vinner över standard. ]]
function Config.resolveStats(statsConfig: Instance?): { [string]: any }
	local out = table.clone(Config.STATS)

	local breed = Config.attr(statsConfig, "Breed", out.Breed)
	local breedRow = Config.BREEDS[breed]
	if breedRow then
		out.Breed = breed
		for key, value in breedRow do
			out[key] = value
		end
	end

	for key, fallback in out do
		out[key] = Config.attr(statsConfig, key, fallback)
	end
	return out
end

--[[ Fyller en Configuration med de attribut som saknas, så att allt går
     att se och skruva i Studio i stället för att ligga dolt i kod. ]]
function Config.writeDefaults(container: Configuration, source: { [string]: any })
	for key, value in source do
		if container:GetAttribute(key) == nil and typeof(value) ~= "table" then
			container:SetAttribute(key, value)
		end
	end
end

return Config
