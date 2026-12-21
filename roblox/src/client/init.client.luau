--!strict
--[[
	Klientens start och den enda uppdateringsloopen.

	En loop, inte en per delsystem. Det är skillnaden mellan tio hästar och
	hundra: varje extra Heartbeat-koppling kostar även när den inte gör
	något, och ordningen mellan delsystemen blir odefinierad om de har varsin.

	Ordningen här är inte godtycklig:
	  1. inmatning   — avsikten läses en gång per bildruta
	  2. rörelse     — tillstånd och fart räknas fram
	  3. animation   — läser tillståndet, skriver benen
	  4. ryttare     — IK ovanpå benen
	  5. ljud, damm  — läser fasen
	  6. kamera      — sist, så den ser slutgiltig position
]]

local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local ContextActionService = game:GetService("ContextActionService")

local Core = require(game:GetService("ReplicatedStorage").HorseCore)
local Config, RigAdapter, Net = Core.Config, Core.RigAdapter, Core.Networking
local Ridtrappa = Core.Ridtrappa
local Telemetri = require(game:GetService("ReplicatedStorage").HorseCore.Telemetri)

local Input = require(script.Input)
local TouchControls = require(script.TouchControls)
local DinHast = require(script.DinHast)
local Naromrade = require(script.Naromrade)
local MovementController = require(script.MovementController)
--[[ HORSE_VISUAL_QUALITY_GATE: benen på de hästar som bär ett riktigt nät
     drivs procedurellt härifrån. Modulen rör bara `Motor6D.Transform`,
     som är lokalt och oreplikerat — den kan inte påverka lokomotionen. ]]
local HastGang = require(script.HastGang)
local JackVisuell = require(script.JackVisuell)
local AnimationController = require(script.AnimationController)
local CameraController = require(script.CameraController)
local SoundController = require(script.SoundController)
local EffectsController = require(script.EffectsController)
local RiderController = require(script.RiderController)
local InteractionController = require(script.InteractionController)
local PreparationController = require(script.PreparationController)
local UgnetaController = require(script.UgnetaController)
local LektionController = require(script.LektionController)
local EgenBana = require(script.EgenBana)
local ValdLektion = require(script.VoltLektionController)
local KontrollHjalp = require(script.KontrollHjalp)
--[[ #264 GAIT_READABILITY_AND_UGNETA: Ugnetas ridrad utanför lektionen. ]]
local UgnetaRad = require(script.UgnetaRad)
--[[ Batch 0.11: avsittning bara från halt. Regeln är ren och delad med
     webben (src/riding/avsittning.js). ]]
local Avsittning = require(script.Avsittning)
--[[ #263: vilken build sitter jag i? Egen liten yta, se modulhuvudet. ]]
local Byggidentitet = require(script.Byggidentitet)
--[[ #162: världens prompter skrivs om till spelarens språk på klienten —
     en ProximityPrompt replikeras till alla och kan inte ha ett språk
     på servern. ]]
local Prompttext = require(script.Prompttext)
local Debug = require(script.Debug)
local Genomsikt = require(script.Genomsikt)

local player = Players.LocalPlayer
local ride: { [string]: any }? = nil
local hogerDrag = false   -- #399: höger musknapp nere och dragningen tillhör ritten

--[[ POSEN TILL INSPELNINGEN (G02-D).

     Inspelningen behöver VAR hästen var och ÅT VILKET HÅLL hon stod. Båda
     läses ur riggens root, och båda kan saknas i den bildruta där riggen
     håller på att rivas.

     Kontrollerna är explicita typtest, inte ett pcall. Ett pcall runt den
     här avläsningen hade svalt varje annat fel i samma andetag — och det
     är precis så en riktig krasch blir osynlig i stället för åtgärdad.

     Fälten valideras var för sig i HorseCore/Inspelning: en pose där
     positionen är omätbar men riktningen är ett riktigt tal BEHÅLLER
     riktningen. Att kasta hela posen för ett trasigt fält hade tappat en
     yaw som faktiskt var mätt. ]]
local function poseAv(rig: { [string]: any }?): { [string]: any }?
	if type(rig) ~= "table" then return nil end
	local root = rig.root
	if not root then return nil end
	local pos = root.Position
	local cf = root.CFrame
	if pos == nil or cf == nil then return nil end
	local _, yaw = cf:ToOrientation()
	return { x = pos.X, z = pos.Z, yaw = yaw }
end

--[[ VARFÖR RITTEN TOG SLUT, och inte bara ATT den gjorde det.

	`dismount` hade inget skäl, och därför kunde ingenting nedströms
	skilja «spelaren steg av» från «karaktären dog» eller «riggen
	försvann ur workspace». För rivningen spelade det ingen roll — allt
	ska ner ändå — men Teaching Loop behöver skillnaden: en summering
	efter en ritt man avslutat är en belöning, samma summering efter en
	respawn är förvirrande.

	Skälet är därför ett argument, och den som ANROPAR vet det. Utan
	argument antas det otrygga fallet: ingen summering. En ny anropare
	som glömmer skälet får alltså tystnad, inte en felaktig summering. ]]
export type Slutskal = "avsittning" | "avbrott"

--[[ ── DEN AVBRUTNA RITTENS IDENTITET ──────────────────────────────

	Re-review runda 2 av `f6ff67d`, blockerare 1.

	`begarAvsittning` river lokalt innan servern svarat. Svarar servern
	NEJ återförenar den oss med `MountChanged`, och klientens lyssnare
	anropade då `mount()` — en HELT NY ritt: `ridSekvens = 0`, nytt pass,
	nytt tema.

	Servern hade INTE nollat något. Den nekade ju. `session.sekvens` stod
	kvar på N, och regeln i `onRidingIntent` är `sekvens > session.sekvens`.
	Klientens nästa hjälp gick alltså ut med 1, lästes som ett återspelat
	paket och KASTADES TYST. Hästen slutade svara på DRIV och BROMS, och
	ingenting i loggen sa varför.

	Ritten som just revs sparas därför här, en enda post, och `mount`
	plockar upp den igen om det är SAMMA häst och SAMMA rittmärke. Är
	märket ett annat är det en ny ritt och posten ska inte användas —
	servern har då nollat sin räknare och 0 är rätt. ]]
--[[ VILKEN RITT ETT SENT SVAR HÖR TILL.

	Räknas upp vid varje avsittningsbegäran och vid varje uppsittning.
	En coroutine som väntar på servern fångar värdet när den startar och
	jämför före den rör någon yta: har siffran flyttat sig har spelaren
	gått vidare, och svaret gäller en ritt som inte finns längre.

	En siffra, inte två: samma räknare avgör både om en summering får
	visas och om ett misslyckat avsittningsanrop fortfarande är värt att
	försona. ]]
local sessionGen = 0

--[[ SERVERN HAR TAGIT HENNE IFRÅN OSS, och det måste gå att minnas.

	En återkallelse kunde landa i en glugg: `avbrytAterforening` rörde
	bara en REDAN startad återförening, och kom beskedet innan undantags-
	grenen i avsittningen hunnit köra fanns ingen loop att avbryta. Grenen
	startade då en återförening mot attribut som ligger kvar på modellen
	från före — de är CACHADE, inte sanna — och klienten satte upp sig
	själv på en häst servern redan tagit ifrån henne.

	POSTEN HÖR TILL BEGÄRAN, inte till klienten i allmänhet. Första
	versionen var ett enda fält, med motiveringen att spelaren har en häst
	i taget. Det är sant om vad hon RIDER och irrelevant för vad hon FÅR
	FÖR HÄNDELSER: `MountChanged` går ut med `FireAllClients`, så beskedet
	om en helt orelaterad häst skrev över återkallelsen av vår — och sedan
	återauktoriserade den främmande hästen en återhämtning av vår.

	Därför en post om den avsittning som faktiskt väntar på svar, och
	ingenting annat. Den sätts när begäran skickas, märks bara av ett
	besked om SAMMA häst, och rivs när svaret är färdigbehandlat. ]]
local vantandeAvsittning: { hast: Model, aterkallad: boolean }? = nil

--[[ FRAMATDEKLARATION. `startaAterforening` definieras langre ned, vid
     de andra aterhamtningsdelarna, men `begarAvsittning` hogre upp
     behover den nu. Lokalen finns har; `function startaAterforening(...)`
     nedan tilldelar DEN, inte en global. ]]
local startaAterforening: (Model) -> ()

local avbrutenRitt: { model: Model, rittId: any, ridSekvens: number }? = nil

local function dismount(skal: Slutskal?)
	if not ride then return end
	avbrutenRitt = {
		model = ride.model,
		rittId = ride.rittId,
		ridSekvens = ride.ridSekvens,
	}
	Telemetri.sittAv(ride.ritt)
	Input.unbind()
	--[[ Avsittningens handling rivs med ritten, av samma skäl som `E`
	     förut satt bakom `if not ride`: tangenten ska vara fri till fots.
	     `UnbindAction` river också pekknappen. ]]
	ContextActionService:UnbindAction(Input.AVSITT)
	ContextActionService:UnbindAction(Input.KAMERA)
	--[[ #399: en pågående högerdragning hör till ritten. ]]
	hogerDrag = false
	TouchControls.unmount()
	--[[ Valet av vy hör till ritten: nästa uppsittning börjar i sadeln. ]]
	TouchControls.nollstallKamera()
	--[[ Dagsformslyssnaren först: den skriver i lektionens kontext, och
	     ska inte kunna skriva i nästa ritts. ]]
	if ride.dagsformLyssnare then
		ride.dagsformLyssnare:Disconnect()
		ride.dagsformLyssnare = nil
	end
	ride.movement:release()
	ride.animation:release()
	ride.camera:release()
	ride.sound:release()
	ride.effects:release()
	ride.rider:release()
	--[[ SÄKERHET FÖRE UNDERVISNING (G02-C). Ritten är slut — av vilket
	     skäl som helst, och flera av dem ÄR säkerhetshändelser: karaktären
	     försvinner, riggen är borta ur workspace, servern flyttar
	     uppsittningen. Lärarytan släcks här, i samma andetag som resten av
	     ekipaget rivs, så att "Bra rytm" aldrig blir kvar på skärmen. ]]
	local summering = LektionController.avbryt(skal)
	HastGang.mata(ride.model,nil)
	JackVisuell.slut()
	EgenBana.slut()
	--[[ Batch 0.11: «vi stannar först» hör till en ritt som pågår. Den
	     släcks här och väntar inte på att matningen ska bli gammal. ]]
	UgnetaController.sakerhetsrad(nil)
	--[[ Hjälpen hör till ritten. Den ska inte ligga kvar över en spelare
	     som just klivit av. ]]
	KontrollHjalp.dolj()
	Debug.clear()
	InteractionController.setEnabled(true)
	--[[ Skylten svarar på "vilken av dem?". Den frågan är inte aktuell
		medan man sitter på henne. ]]
	DinHast.satDold(false)
	--[[ #235: till fots agar naromradet skarmen igen. ]]
	Naromrade.satRider(false)
	ride = nil
	--[[ Underlaget till efterrittens summering, OVISAT. Rivningen ovan
	     har hänt oavsett; undervisningens avslut har det inte. Bara
	     `begarAvsittning` vet om servern godtog avsittningen, så bara
	     den får visa det. Alla andra vägar hit är avbrott och får ändå
	     `nil` ur `efterrittFor`. ]]
	return summering
end

--[[ SPELAREN BEGÄR AVSITTNING — lokalt först, servern sedan.

	Förut gjorde både E-vägen och touchkontrollen `InvokeServer()` FÖRE
	`dismount()`. `InvokeServer` yieldar, så ett långsamt eller uteblivet
	serversvar lämnade lektionen igång, den väntande fortsättningen kvar
	och lärarytan uppe — efter att spelaren bett om att få sitta av. Det
	är oförenligt med att säkerhet går före undervisning (senior review av
	b303530, punkt 1).

	Ordningen är därför omvänd:

	  1. `dismount()` städar LOKALT och omedelbart — lärarytan släcks, den
	     väntande fortsättningen kastas, touchkontrollerna rivs och
	     inmatningen kopplas ur. Inget av det behöver serverns tillstånd.
	  2. Serveranropet läggs i en egen tråd, så att svarstiden aldrig kan
	     hålla kvar något lokalt.

	SERVERN ÄGER FORTFARANDE SANNINGEN. Den validerar avsittningen, och
	nekar den skickar den `MountChanged` — då sätter klienten upp igen på
	serverns ord, vilket är en legitim rättelse och inte en egen
	uppsittning. `dismount` är idempotent (`if not ride then return end`),
	och vakten här gör att upprepade tryck varken städar två gånger eller
	skickar en andra begäran. ]]
local function begarAvsittning()
	if not ride then return end
	--[[ DEN ENDA GILTIGA VAGEN UT. Spelaren tryckte sjalv, och servern
	     far begaran direkt efterat. Summeringen hor hit och ingen
	     annanstans. ]]
	local hast = ride.model
	--[[ VILKEN RITT DET HÄR SVARET HÖR TILL. Se noten vid `sessionGen`. ]]
	sessionGen += 1
	local minSession = sessionGen
	--[[ Den här begäran är nu den som kan återkallas. Se noten vid
	     `vantandeAvsittning`. ]]
	local vantande = { hast = hast, aterkallad = false }
	vantandeAvsittning = vantande
	local summering = dismount("avsittning")
	task.spawn(function()
		local ok, svar, skal = pcall(function()
			return Net.get("DismountRequest"):InvokeServer()
		end)
		if not ok then
			--[[ ── ETT KAST ÄR INTE ETT SVAR ──────────────────────────

				Förut blev det `warn` och `return`. Men rivningen har
				redan skett — kontrollerna, bindningen och HUD:en är
				borta — och ett kastat anrop betyder att servern kanske
				ALDRIG behandlade begäran. Då kommer ingen `MountChanged`
				som rättar oss, och spelaren står kvar utan väg tillbaka
				bredvid en häst servern anser att hon rider.

				Ett kast är varken en godkänd avsittning eller ett bevis
				att ryttaren ska sättas upp igen. Därför frågas serverns
				egen sanning i stället: `startaAterforening` prövar
				`RiderUserId`, `RidSession` och medlemskap i världen före
				varje försök, och är bunden till `ATERFORENING_FORSOK`.
				Har servern faktiskt satt av oss stämmer inte längre
				attributen, och då sätter den ingen upp igen. ]]
			warn("[Horse] DismountRequest misslyckades: " .. tostring(svar))
			--[[ HAR SERVERN HUNNIT SÄGA IFRÅN OM DEN HÄR HÄSTEN? Då är
			     attributen på modellen cachade och bevisar ingenting.
			     Se noten vid `vantandeAvsittning`. ]]
			if vantandeAvsittning == vantande then vantandeAvsittning = nil end
			if sessionGen == minSession and not ride
				and not vantande.aterkallad then
				startaAterforening(hast)
			end
			return
		end
		--[[ ── SERVERNS NEJ ÄR ETT NEJ ────────────────────────────────

			QA-review av `082062c`, blockerare 1. `pcall` svarar `true`
			så länge fjärranropet inte KASTADE — och `HorseService.
			dismount` kastar inte när den nekar, den svarar
			`false, "pass.rider_inte"` eller `false, "hast.oregistrerad"`.
			`Skopa.grind` lägger till `false, "takt.for_snabbt"`. Alla
			tre kom förut ut som en fullbordad ritt med summering.

			Två frågor, inte en: gick anropet fram (`ok`), och sa servern
			ja (`svar`)? Bara när båda är sanna har ritten avslutats
			auktoritativt, och bara då får undervisningen sitt avslut.

			Rivningen står kvar oavsett. Nekar servern skickar den
			`MountChanged` och klienten sätter upp igen på serverns ord
			— en legitim rättelse, och en ritt som fortsätter ska inte
			ha fått en summering. ]]
		if svar ~= true then
			--[[ Servern återförenar oss: den skickar `MountChanged` med
			     oss själva som ryttare om den fortfarande anser att vi
			     sitter upp, och klientens lyssnare sätter upp igen. Det
			     PÅSTOD den här koden förut utan att det var sant — se
			     `HorseService.aterforena`, som lades till för att göra
			     påståendet till en funktion. ]]
			warn("[Horse] avsittningen nekades: " .. tostring(skal))
			if vantandeAvsittning == vantande then vantandeAvsittning = nil end
			return
		end
		--[[ ── PRESENTATIONEN HÖR TILL SIN EGEN RITT ─────────────────

			Ett fördröjt ja från ritt A la förut upp A:s efterritt rakt
			över ritt B: coroutinen bar med sig summeringen och frågade
			aldrig vilken ritt som pågår nu. Har en ny ritt, en respawn
			eller ett avbrott hunnit emellan är det här svaret en
			eftersläntrare, och en eftersläntrare ska vara inert.

			Ett giltigt avslut UTAN efterföljande ritt räknar inte upp
			`sessionGen` och visar därför fortfarande sin summering,
			exakt en gång. ]]
		if vantandeAvsittning == vantande then vantandeAvsittning = nil end
		if sessionGen ~= minSession then
			warn("[Horse] efterritten hör till en tidigare ritt — visas inte")
			return
		end
		LektionController.visaEfterritt(summering)
	end)
end

--[[ ══ SITT AV BARA FRÅN HALT (Batch 0.11, E2) ═══════════════════════

	`E`, styrkorset ned och pekknappen SITT AV går HIT, inte längre rakt
	till `begarAvsittning`. Står hästen sker avsittningen direkt, exakt
	som förut. Rör hon sig blir trycket en BEGÄRAN: bildrutans steg
	(nedan, i `RenderStepped`) tar ner henne med ridtrappans egna
	BROMS-steg och sitter av när hon står — eller när nödutgången löser
	ut. Regeln själv bor i `Avsittning` och är densamma på webben.

	`begarAvsittning` är oförändrad och är fortfarande den enda väg som
	river ritten och frågar servern. ]]
local function onskarAvsittning()
	local r = ride
	if not r then return end
	local loco = r.movement.loco
	if Avsittning.begar(r.avsitt, loco.gait, loco.speed) == "nu" then
		begarAvsittning()
	end
end

local function mount(model: Model, rittId: string?, plats: string?)
	--[[ EN NY RITT GOR VARJE VANTANDE SVAR INERT. Se noten vid
	     `sessionGen`: en coroutine som star och vantar pa serverns
	     besked om en TIDIGARE ritt far inte rora nagon yta efter
	     det har. ]]
	sessionGen += 1
	--[[ RITTMARKET kommer ur `MountRequest`-svaret och binder varje
	     avsikt till DEN HAR ritten (#233, ChatGPT-review av #241). Utan
	     det kunde ett fordrojt paket fran en tidigare ritt landa efter
	     nasta uppsittning och accepteras mot fel ritt eller fel hast. ]]
	if ride then dismount("avbrott") end

	local rig, err = RigAdapter.build(model)
	if not rig then
		--[[ SVARET ÄR INTE KOSMETIK. Den som återförenar oss efter ett
		     nekat nej behöver veta om ritten faktiskt kom tillbaka —
		     annars går ett misslyckande inte att skilja från ett lyckat
		     försök. `avbrutenRitt` rörs INTE här: identiteten ska
		     överleva ett byggfel så att omförsöket kan använda den. ]]
		warn("[Horse] " .. tostring(err))
		return false
	end
	local stats = Config.resolveStats(rig.stats)
	-- MountChanged och svaret på MountRequest kan hinna först var för sig.
	-- Vid återanslutning finns samma uppgift kvar på den ridna hästen.
	local utomhus = (plats or model:GetAttribute("RidStart")) == "stor"

	ride = {
		model = model,
		rig = rig,
		stats = stats,
		movement = MovementController.new(rig, stats),
		animation = AnimationController.new(rig, stats),
		camera = CameraController.new(rig),
		sound = SoundController.new(rig, stats),
		effects = EffectsController.new(rig),
		rider = RiderController.new(rig),
		--[[ #264: Ugnetas ridrad börjar om för varje ritt. ]]
		ugnetaRad = UgnetaRad.ny(),
		--[[ Batch 0.11: en väntande avsittning hör till ritten och börjar
		     om med den. ]]
		avsitt = Avsittning.ny(),
		--[[ G02-A: ridningens tillstånd och telemetri, samma kontrakt som
		     webbens src/riding/telemetri.js. Sätts FÖRE första bildrutan
		     av samma skäl som på webben — annars finns ett fönster där
		     loopen kan läsa en avsutten ryttare mitt i en ritt. ]]
		ritt = Telemetri.sittUpp(Telemetri.nyRitt(), model.Name, if utomhus then "stor" else "ridhus"),
		telemetri = nil :: { [string]: any }?,
		syncTimer = 0,
		--[[ #233 Fas 4b. Monotont löpnummer på avsikterna, så att servern
		     kan kasta ett återspelat paket. Börjar om vid varje
		     uppsittning, precis som serverns räknare gör i
		     `nollstallRitt` — de två måste nollas ihop, annars läser
		     servern den nya rittens första hjälp som en gammal. ]]
		ridSekvens = 0,
		--[[ Serverns märke på DEN HÄR ritten. Följer med varje avsikt, och
		     varje svar måste bära samma märke för att få rätta klienten.

		     ATTRIBUTET ÄR SANNINGEN, handskakningen bara en tidig antydan.
		     `MountChanged` fyras inne i serverns `setRider`, alltså FÖRE
		     `tryMount` returnerar — en ritt som startar den vägen har
		     inget handskakningsvärde alls, och utan attributet hade den
		     ritten fått `rittId = nil` och servern hade nekat varje
		     hjälp. ]]
		rittId = rittId or model:GetAttribute("RidSession"),
	}

	--[[ SAMMA RITT IGEN? Då fortsätter räknaren där den var. Se noten
	     vid `avbrutenRitt`. Posten konsumeras oavsett utfall: den gäller
	     exakt en återförening, inte varje framtida uppsittning. ]]
	local avbruten = avbrutenRitt
	avbrutenRitt = nil
	local sammaRitt = avbruten ~= nil
		and avbruten.model == model
		and avbruten.rittId ~= nil
		and avbruten.rittId == ride.rittId
	if sammaRitt and avbruten then
		ride.ridSekvens = avbruten.ridSekvens
	end

	local character = player.Character
	if character then
		ride.rider:attach(character)
	end

	Input.bind()
	--[[ AVSITTNINGEN ÄR EN KONTEXTUELL HANDLING (#233, arkitekturbeslut
	     2026-09-17). Den låg förut i `InputBegan`-lyssnaren längst ned,
	     och pekytan hade en egen `SITT AV`-knapp i panelen. Panelen är
	     riven, och en tangentlyssnare kan inte ge en iPad någon knapp.

	     `ContextActionService` ger alla tre ytorna samma handling: `E`,
	     styrkorset ned, och en pekknapp som `TouchControls` kläder. Den
	     binds vid uppsittningen och rivs vid avsittningen, så att `E` är
	     fri till fots — det var den förut också, genom `if not ride`. ]]
	--[[ #399: KAMERAVALET. K och en pekknapp stegar sadel → följ → sido →
	     sadel. Rör bara bilden; etiketten på knappen säger vilken vy som
	     visas. Bunden hela ritten, riven i `dismount`. ]]
	ContextActionService:BindAction(Input.KAMERA,
		function(_, inputState: Enum.UserInputState)
			if inputState == Enum.UserInputState.Begin then
				local r = ride
				if r then
					r.camera:nastaVy()
					TouchControls.klaKamera(r.camera:vald())
				end
			end
			return Enum.ContextActionResult.Sink
		end, true, Enum.KeyCode.K)
	ContextActionService:BindAction(Input.AVSITT,
		function(_, inputState: Enum.UserInputState)
			if inputState == Enum.UserInputState.Begin then onskarAvsittning() end
			return Enum.ContextActionResult.Sink
		end, true, Enum.KeyCode.E, KontrollHjalp.AVSITTNING_GAMEPAD)
	--[[ Pekkontrollerna byggs först här, och bara på en pekenhet: en
	     spelare vid tangentbordet ska inte få en spak över bilden. De river
	     sig själva i `dismount`, så de kan aldrig ligga kvar och styra en
	     häst man klivit av. ]]
	--[[ `blick` går till kameran och INGEN ANNANSTANS: pekytan vrider
	     bilden, inte hästen. ]]
	TouchControls.mount(Input, {
		dismount = onskarAvsittning,
		blick = function(dYaw, dPitch)
			local r = ride
			if r then r.camera:vridBlick(dYaw, dPitch) end
		end,
		--[[ #227: hjälpknappen viker undan för reglagen på en telefon i
		     landskap. Reserven rapporteras härifrån, i samma andetag som
		     reglagen byggs, byggs om (#208) eller rivs. ]]
		--[[ TVÅ lyssnare, inte en. `Byggidentitet` viker undan för
		     samma reserv och genom samma kontrakt (#263); slotten bär
		     en funktion, så de kopplas ihop här i stället för att
		     `TouchControls` får en lista. Ordningen spelar ingen roll —
		     båda räknar bara om sin egen knapps plats. ]]
		efterLayout = function(bredd: number, topp: number)
			KontrollHjalp.reservAndrad(bredd, topp)
			Byggidentitet.reservAndrad(bredd, topp)
		end,
	})
	InteractionController.setEnabled(false)
	DinHast.satDold(true)
	--[[ #235: medan man rider ager `TouchControls` skarmen. ]]
	Naromrade.satRider(true)
	Debug.attach(rig, stats)

	--[[ G02-C: lektionen börjar när man sitter upp i ridhuset. Ugneta
	     ställer sig vid sargen och undervisningen kör i den ordinarie
	     loopen nedan — det är hela skillnaden mot en HUD som bara går att
	     anropa. Gestalten placeras mot den BYGGDA banan; hittas den inte
	     körs lektionen ändå, utan figur. ]]
	--[[ Hela anläggningen är EN modell, "UBRF" i mappen "Anläggning"
	     (BuildKit.newBuilding i roblox/buildings/Anlaggningen.luau).
	     Ridbanan och sargen hänger direkt under den. ]]
	local anlaggning = workspace:FindFirstChild("Anläggning")
	JackVisuell.start(rig)
	if not utomhus then
		EgenBana.start(anlaggning and anlaggning:FindFirstChild("UBRF"),player)
	end
	--[[ HÄSTEN FÖRE LEKTIONEN. `UgnetaTema` behöver veta vem hon är för
	     att kunna säga «det där kom från henne», och behöver hennes lynne
	     för att kunna avgöra OM det gjorde det.

	     DE TVÅ FÄLTEN KOMMER FRÅN OLIKA HÅLL, och det är inte en
	     inkonsekvens:

	       `skygghet`  är en EGENSKAP hos hästen och ligger i riggens
	                   stats, samma väg som `MovementController` läser den.
	       `dagsform`  är ett TILLSTÅND servern räknar ut vid uppsittning
	                   ur spelarens egen skötsel. Den finns inte i stats
	                   och får inte gissas — servern replikerar den som
	                   attributet `Dagsform` (HorseService.setRider).

	     Re-review av `269bec5`: jag läste förut `stats.Dagsform`, som
	     ingen någonsin satt. Fältet var alltid `nil`, och regeln föll
	     tillbaka på skyggheten utan att någon kunde se det.

	     Saknas attributet blir fältet `nil` — och `hastensEgen` svarar då
	     «går inte att avgöra» i stället för att frikänna hästen. ]]
	LektionController.satHast(model.Name, {
		skygghet = tonumber(stats.Skygghet),
		dagsform = tonumber(model:GetAttribute("Dagsform")),
	})
	--[[ …OCH LYSSNA VIDARE. Att läsa attributet en gång här räcker inte:
	     `MountChanged` och attributreplikeringen är två kanaler utan
	     garanterad inbördes ordning, så värdet kan mycket väl landa efter
	     den här raden. Då hade dagsformen varit okänd hela ritten, och
	     `hastensEgen` hade tigit — säkert, men tyst fel.

	     Kopplingen rivs med ritten (`ride.dagsformLyssnare`), så att en
	     avsutten häst inte fortsätter skriva i någon annans kontext. ]]
	ride.dagsformLyssnare = model:GetAttributeChangedSignal("Dagsform")
		:Connect(function()
			LektionController.satDagsform(tonumber(model:GetAttribute("Dagsform")))
		end)
	--[[ RITTMÄRKET VIDARE. Lektionen hör till EN ritt, och märket är hur
	     den vet om en ny uppsittning är samma ritt igen — en
	     återförening efter ett nekat nej — eller en ny. ]]
	if utomhus then
		-- Fri ritt. Inga uppgifter vid ridhusets bokstäver ute på banan.
		UgnetaController.satLektionsVal(nil)
		UgnetaController.dolj()
	else
		LektionController.start(anlaggning and anlaggning:FindFirstChild("UBRF"),
			ride and ride.rittId, EgenBana)
	end
	--[[ #273 S1: kontrollistan öppnas inte av sig själv vid uppsittningen.
	     Vänstermenyns fyra kärnrader står redan där. ]]

	--[[ ══ EN VARNING SOM ALLTID FYRAR ÄR INGEN VARNING ═══════════════

		Raden varnade förut så fort NÅGOT klipp saknades. I den här builden
		saknas ALLA arton, och det är ett beslut: `HastGang` driver benen
		procedurellt just för att hästens kärnrörelse inte ska hänga på en
		annan skapares assets (se modulens egen not). `AnimationConfig`
		skapas därför tom av `HorseService`, och ingenting fyller den.

		Följden var en `warn` med arton namn vid VARJE uppsittning, i ett
		läge som fungerar som avsett. Mätt i Studio 2026-09-20, två gånger
		i samma pass:

		    [Horse] Saknade animationer (18): Idle, …, Graze

		Det är inte gratis. Runtime-QA:s fråga är "varnar den här builden
		om något?", och en varning som alltid fyrar gör svaret värdelöst —
		den drunknade två riktiga `led.`-rader i samma logg.

		Nu varnar raden bara för det den kan betyda något om: en
		AnimationConfig som är HALVFYLLD. Då är ett saknat id ett riktigt
		paketeringsfel. Är den tom körs det procedurella läget, och det
		sägs i klartext en gång i stället. ]]
	local missing = (ride.animation :: any).missing
	local laddade = (ride.animation :: any).laddade or 0
	if missing and #missing > 0 and laddade > 0 then
		warn(("[Horse] Saknade animationer (%d av %d): %s")
			:format(#missing, #missing + laddade, table.concat(missing, ", ")))
	elseif missing and #missing > 0 then
		print("[Horse] Inga animationsklipp konfigurerade — benen drivs "
			.. "procedurellt av HastGang. Det är avsett.")
	end
	return true
end

--[[ ══ ÅTERFÖRENINGEN KAN BEHÖVA MER ÄN ETT FÖRSÖK ════════════

	Robustness Slice G.

	Klienten river ritten INNAN `DismountRequest` svarat. Nekar servern
	skickar den `MountChanged(model, player)` tillbaka, och lyssnaren
	monterar om. Men `mount` gav upp tyst om `RigAdapter.build` föll —
	och då stod klienten avsutten medan servern hade en levande ritt.
	Ingen väg tillbaka.

	Riggen kan vara tillfälligt ofullständig i just det ögonblicket:
	replikeringen av en modells delar är inte atomär, och återföreningen
	kommer ofta mitt i. Ett bundet omförsök låter det läka.

	IDENTITETEN ÄR INTE NY. `avbrutenRitt` bär redan modellen, rittmärket
	och sekvensen; det enda som behövs här är tålamod och en vakt.

	GENERATIONEN GÖR GAMLA TRÅDAR INERTA. Varje start räknar upp den, och
	en tråd som ser ett annat tal lägger av. Det är både avbrottet
	(punkt 8) och skyddet mot dubbla loopar (punkt 7) i samma tal. ]]
local ATERFORENING_FORSOK = 12
local aterforeningModell: Model? = nil
local aterforeningGen = 0

local function avbrytAterforening()
	aterforeningModell = nil
	aterforeningGen += 1
end

--[[ Säger serverns REPLIKERADE fakta fortfarande att det här är samma
     ritt? Fail closed: allt som inte längre stämmer stoppar. ]]
local function sammaAuktoritativaRitt(model: Model, marke: any): (boolean, string?)
	--[[ MEDLEMSKAP, INTE FORALDER. `model.Parent ~= nil` bevisar
	     ingenting om varlden: en modell vars FORFADER kopplats bort har
	     kvar sin egen foralder hela vagen ner. ChatGPT reproducerade
	     det genom den riktiga lyssnaren — hasten under en bortkopplad
	     mapp gav ETT riggbygge och en ateruppvackt lektion UTANFOR
	     workspace. `RenderStepped` stadade efterat, men da hade den
	     ogiltiga rekonstruktionen redan hant. ]]
	if not model:IsDescendantOf(workspace) then
		return false, "modellen ar inte langre i varlden"
	end
	local agare = model:GetAttribute("RiderUserId")
	if agare ~= player.UserId then
		return false, ("RiderUserId är %s, inte vår"):format(tostring(agare))
	end
	local nu = model:GetAttribute("RidSession")
	if nu ~= marke then
		return false, ("RidSession är %s, inte %s"):format(tostring(nu), tostring(marke))
	end
	return true
end

function startaAterforening(model: Model)
	--[[ ── OCKSÅ DEN FÖRSTA UPPSITTNINGEN ──────────────────────────

		Förut krävdes en `avbrutenRitt` för just den här hästen, annars
		returnerade funktionen direkt. Den posten skrivs bara i
		`dismount`, så den finns per definition INTE vid den första
		uppsittningen — och då fick en halvreplikerad rigg ett enda
		byggförsök och sedan ingenting. Spelaren blev stående bredvid en
		häst som servern säger att hon rider. Det var Slice G:s
		återhämtning, men bara för den som redan haft en ritt.

		MÄRKET KOMMER UR SERVERNS SANNING. Attributet `RidSession` på
		modellen är vad servern säger NU; `avbrutenRitt` är bara reserv
		för det som ännu inte replikerat. Förut var ordningen den omvända,
		och då ärvde en ANDRA ritt på samma häst den förstas märke — posten
		överlever ju en avslutad ritt. Återhämtningen mätte sig då mot ett
		märke som inte fanns längre och kom aldrig tillbaka.

		Märket LÅSES vid första observationen och gäller sedan resten av
		väntan, så en ändring under tiden fortfarande stoppar oss.

		SAKNAS IDENTITETEN HELT väntar vi i stället — bundet. Servern har
		redan auktoriserat uppsittningen genom att fyra händelsen; att
		`RidSession` och `RiderUserId` inte kommit fram är en replikerings-
		fördröjning, inte ett nej. Ingenting hittas på: vi väntar tills
		märket dyker upp, tar det som det är, och först då gäller vakterna
		— som är helt oförändrade. Kommer det aldrig ger vi upp lika tyst
		som förut. ]]
	local avbruten = avbrutenRitt
	local marke = model:GetAttribute("RidSession")
	if marke == nil and avbruten ~= nil and avbruten.model == model then
		marke = avbruten.rittId
	end
	--[[ EN I TAGET. Ett dubblerat `MountChanged` ska inte ge en andra loop. ]]
	if aterforeningModell == model then return end

	aterforeningGen += 1
	local min = aterforeningGen
	aterforeningModell = model

	task.spawn(function()
		for _ = 1, ATERFORENING_FORSOK do
			RunService.Heartbeat:Wait()
			--[[ Avbruten, eller ersatt av en nyare återförening. ]]
			if aterforeningGen ~= min then return end
			--[[ En annan ritt hann börja lokalt. Serverns nästa besked
			     får ställa det till rätta; vi ska inte tränga oss in. ]]
			if ride then
				aterforeningModell = nil
				return
			end
			--[[ Identiteten kan ha kommit fram sedan sist. Första
			     observationen blir märket; därefter rörs det inte. ]]
			if marke == nil then
				marke = model:GetAttribute("RidSession")
			end
			--[[ ── SAKNAT ÄR INTE FRÄMMANDE ────────────────────────────

				Väntan gällde först bara `RidSession`. Fanns märket men
				inte `RiderUserId` föll vakten nedan på ett `nil ~= vårt`
				och loopen var slut efter EN Heartbeat — trots att servern
				redan auktoriserat uppsittningen. De två fälten replikerar
				inte nödvändigtvis i samma bildruta.

				Ett SAKNAT fält betyder «har inte kommit fram än» och
				väntas in inom samma budget. Ett fält som FINNS och säger
				något annat stoppar oss direkt, som förut — det är vakten
				nedan som avgör det, och den är orörd. ]]
			if marke == nil or model:GetAttribute("RiderUserId") == nil then
				--[[ Vänta vidare inom budgeten — men bara så länge
				     hästen är kvar i världen. ]]
				if not model:IsDescendantOf(workspace) then
					aterforeningModell = nil
					warn("[Horse] återföreningen avbröts — modellen "
						.. "lämnade världen innan identiteten kom")
					return
				end
				continue
			end
			local ok, skal = sammaAuktoritativaRitt(model, marke)
			if not ok then
				aterforeningModell = nil
				warn(("[Horse] återföreningen avbröts — %s"):format(tostring(skal)))
				return
			end
			if mount(model) == true then
				aterforeningModell = nil
				return
			end
		end
		aterforeningModell = nil
		--[[ EGEN, LETBAR RAD. Det här är inte «riggen var trasig» i
		     allmänhet — det är att servern påstod att spelaren satt upp
		     och klienten inte kunde följa med dit. ]]
		warn(("[Horse] ÅTERFÖRENINGEN MISSLYCKADES efter %d försök: servern "
			.. "säger att %s fortfarande rider %s, men riggen gick inte att "
			.. "bygga här."):format(ATERFORENING_FORSOK, player.Name, model.Name))
	end)
end

--[[ Inomhusläsbarhet, till fots och till häst: väggar mellan kameran och
     karaktären tonas på den här klienten. ]]
Genomsikt.start()

--[[ Gånglagret startas EN gång och lever hela sessionen: det animerar alla
     hästar i sikte, inte bara den man rider. En häst som leds ska röra
     benen lika mycket som en som bär ryttare. ]]
HastGang.start(JackVisuell.askadare)

InteractionController.start(mount)

--[[ Förberedelsen. Prompten "Sitt upp" får bara finnas på den häst servern
     säger att spelaren är klar med — och `redo` läses ur den senast
     mottagna `PreparationSync`, aldrig ur något klienten räknat ut själv. ]]
InteractionController.setReadyCheck(function(model: Model): boolean
	local id = PreparationController.hastId()
	if not id then return false end
	if model:GetAttribute("HorseId") ~= id then return false end
	--[[ ══ «MOUNT» VIKER FÖR ETT VÄNTANDE SKÖTSELSTEG (2026-09-20) ═════

	     Det finns exakt ETT läge där `redo` och en full panel möts, och
	     det är EFTERVÅRDEN: `Pass.farSittaUpp` släpper med flit en andra
	     uppsittning så länge inget eftervårdsmoment är gjort, så «Sitt
	     upp» stod bredvid «Lossa sadelgjorden». Det är bilden i PO-orderns
	     acceptansstycke, och punkt 3 avgör den: knappen ska inte stå där
	     «merely because a second ride is technically allowed».

	     HANDLINGEN TAS INTE BORT. `MountRequest` svarar precis som förut,
	     och `Pass.farSittaUpp` är orörd — det här är en
	     interaktionsprioritet, inte en behörighet. Så fort eftervårdens
	     moment är gjorda är uppgiften "rida" igen och knappen är tillbaka.

	     EN TIDIGARE VERSION AV DEN HÄR GRINDEN MÄTTES SOM ONÖDIG, och den
	     mätningen var riktig så länge regeln bara frågade «väntar ett
	     steg?»: i förberedelsen är `redo` falskt ändå, så en mutation som
	     rev grinden kom ut grön. Skillnaden nu är eftervården, och
	     `klient-uikontext.spec` avsnitt 3c mäter just den — inte det läge
	     där `redo` redan svarat nej. ]]
	if PreparationController.skotselstegAgerFokus() then return false end
	--[[ #292: ett RÄKNAT pass är stängt. «Sitt upp» hör till ett nytt pass,
	     och det öppnas av «Rida nu» — inte av en uppsittning servern nekar. ]]
	if PreparationController.passRaknat() then return false end
	return PreparationController.redo()
end)
--[[ Ledningen öppnas av att `leda` är spelarens tur — inte av `redo`.
	Se noten i `InteractionController.farVisasLed`: den gamla regeln låste
	loopen, eftersom `leda` måste vara avbockad för att `redo` ska bli sant
	och kopplet måste fästas för att `leda` ska kunna bockas av. ]]
--[[ RIDE FIRST: «Rida nu» visas så länge förberedelsen ÄTERSTÅR. Är den
     klar är uppsittningsprompten svaret i stället — två knappar som gör
     nästan samma sak vore precis den valfrihet som bromsar. ]]
InteractionController.setRidaCheck(function(model: Model): boolean
	local id = PreparationController.hastId()
	if not id then return false end
	if model:GetAttribute("HorseId") ~= id then return false end
	-- #274: ett öppet fynd eller ett stopp äger fokus; servern nekar «Rida nu» då.
	if PreparationController.valfardAgerFokus() then return false end
	--[[ #292: efter ett RÄKNAT pass är förberedelsen «färdig» (`nastaFas` nil)
	     men dagen är inte slut — ett nytt uttryckligt «Rida nu» öppnar nästa
	     pass (#290). Under RIDER och EFTERVARD visas inget: ofärdigt rörs inte. ]]
	return PreparationController.nastaFas() ~= nil or PreparationController.passRaknat()
end)

--[[ Nejet från «Rida nu» ska läsas av SPELAREN, inte av Output-fönstret.
	Panelen äger meddelanderaden; knappen skickar dit sitt skäl. ]]
--[[ #182: kvittensen och den bestaende statusraden. Knapparna ager
	ingen text-yta sjalva — panelen ager meddelanderaden och `DinHast`
	statusraden, precis som avslagen redan var kopplade. ]]
InteractionController.setBekraftelseVisare(function(text: any)
	PreparationController.visaBekraftelseFor(text)
end)

InteractionController.setLedStatus(function(model: Model?)
	DinHast.satLedstatus(if model
		then tostring(model:GetAttribute("HorseName") or model.Name)
		else nil)
	--[[ PO-order 2026-09-20: skötselns framstegskort hör till boxen, inte
	     till kopplet. Ledningens ENDA övergång driver HUD-kontexten —
	     samma väg statusraden redan gick, så de två kan inte glida isär.
	     Se noten vid `PreparationController.kontext`. ]]
	PreparationController.satLeder(model ~= nil)
	--[[ Och prompterna räknas om DIREKT. `aktuellUppgift` svarar
	     annorlunda nu — ledningen äger fokus, eller släppte det — och utan
	     den här raden hade knapparna burit föregående läges svar tills
	     nästa `PreparationSync` råkade komma. Servern kan släppa kopplet
	     utan att spelaren tryckt (för långt, fastnat, satte sig upp), och
	     då finns ingen sådan sync att vänta på. ]]
	InteractionController.uppdatera()
end)

InteractionController.setAvslagVisare(function(skal: any, extra: any?)
	PreparationController.visaAvslagFor(skal, extra)
end)

--[[ ══ RIDE FIRST: LEDNINGEN AR INTE LAST BAKOM TEORIN ═══════════════

     Produktbeslut 2026-09-17, efter fysisk QA. Villkoret lod förut
     `nastaFas() == "leda"` — alltså fas FEM av fem. Spelaren kunde inte
     röra hästen förrän hon hälsat, visiterat, ryktat och gjort i ordning,
     och fick ingen som helst indikation om varför ledknappen saknades.

     Det bröt mot FUN FIRST / RIDE FIRST: skötseln ska göra ritten bättre,
     inte vara en vägspärr. Att leda sin häst är dessutom en av de
     handlingar man naturligast vill göra direkt.

     KLIENTEN RITAR NU KNAPPEN på spelarens egen häst, oavsett fas.
     SERVERN AVGÖR FORTFARANDE ALLT annat — rätt häst, avstånd, om hon
     leds av någon annan, om hon rids, om spelaren redan leder. Den här
     raden flyttar ingen behörighet; den slutar bara gömma knappen. ]]
--[[ ══ LEDKNAPPEN VIKER FÖR ETT VÄNTANDE SKÖTSELSTEG — MED GRÄNS ════

     PO-order 2026-09-20 PRODUCT CLARIFICATION: «Treat prompt visibility
     by current task relevance, not by «care panel visible» as a blanket
     rule.»

     Ett första försök (`8aba0f3`) gjorde just det som ordern förbjuder:
     det frågade om PANELEN. Mätningen som fällde det står kvar, för den
     är fortfarande sann och den är hela skälet till gränsen nedan:

         skötselpanelen visas      `Config.STEG_RACKVIDD` = 12 studs
         servern släpper ledning   `LedService.RACKVIDD` 4,0 m × M 3
                                   = 12 studs

     SAMMA RADIE. Innanför 12 studs finns knappen bara om regeln släpper
     den; utanför svarar servern `led.for_langt`. En ytregel lämnar därför
     ingen position alls där ledningen både syns och fungerar.

     DÄRFÖR FRÅGAR REGELN UPPGIFTEN I STÄLLET. `aktuellUppgift` svarar
     "leda" i de två lägen där ledningen ÄR handlingen — `leda` står på
     tur, eller repet är redan i handen — och knappen finns då mitt inne i
     radien, där servern också säger ja. Ordern punkt 2 och 4 är alltså
     uppfyllda i själva regeln, inte som undantag bredvid den.

     Det som SMALNAS mot 2026-09-17 är faserna före `leda`, och bara i det
     ögonblick de själva står i nederkanten och ber om ett tryck. Går man
     ifrån hästen, eller gör steget, är knappen tillbaka.

     BEHÖRIGHETEN FLYTTAS INTE. `LedBorja` svarar som förut; servern äger
     rätt häst, avstånd, om hon leds av någon annan, om hon rids. ]]
-- Produktbeslut 2026-10-04: ledningen är borttagen, ingen ledknapp.
InteractionController.setLedCheck(function(_model: Model): boolean return false end)
--[[ Prompt-uppdateringen hänger på ATT EN NY VY ACCEPTERATS, inte på
     RemoteEvent-händelsen. Skillnaden är hela rättelsen efter senior review
     runda 2: handskakningens svar kommer inte som en `PreparationSync`, så
     en andra listener på det eventet missade det helt och en sent
     initierad klient fick aldrig sin "Sitt upp"-prompt. ]]
PreparationController.vidNyVy(function()
	InteractionController.uppdatera()
end)
--[[ #182: den beständiga statusraden för buren utrustning. Driven av
     SERVERNS vy och inte av boxfrontens knapptryck, av exakt samma skäl
     som ledningens rad lyssnar på `LedSync`: hämtningen kan ändras av
     något annat än det senaste trycket — «Rida nu» hämtar också, och
     varje påsatt del släcker sin egen del av raden — och två vägar in
     hade kunnat glida isär. ]]
PreparationController.vidNyVy(function(vy: any)
	DinHast.satBurenstatus(if type(vy) == "table" then vy.burenUtrustning else nil)
end)

--[[ #235 FAS 2: «Sadla». Knappen far bara finnas nar spelaren FAKTISKT
     bar sadeln, och servern ar den enda som vet det.

     `vy.burenUtrustning` ar redan precis den sanningen och behover ingen
     ny kanal: `Preparation.buren` drar bort det som redan ligger pa
     hasten, sa «sadel» star kvar i listan exakt sa lange den ar i
     handerna. Nar servern byggt den pa ryggen forsvinner den ur listan i
     samma sync, och knappen med den.

     Det ar samma val som ledningens statusrad gjorde: LYSSNA PA SERVERNS
     VY, inte pa det senaste knapptrycket. Tva vagar in hade kunnat glida
     isar — och «Rida nu» hamtar ocksa utrustning, utan att ga via
     sadelknappen. ]]
local barSadelNu = false
--[[ #235 FAS 3: transet foljer samma vag. Listan bar bada delarna, och
     `Preparation.buren` drar bort det som redan sitter pa hasten — sa
     varje del star kvar exakt sa lange den ar i handerna. ]]
local barTransNu = false
PreparationController.vidNyVy(function(vy: any)
	local buren = if type(vy) == "table" then vy.burenUtrustning else nil
	local har, harTrans = false, false
	if type(buren) == "table" then
		for _, typ in ipairs(buren.delar or {}) do
			if tostring(typ) == "sadel" then har = true end
			if tostring(typ) == "trans" then harTrans = true end
		end
	end
	barSadelNu = har
	barTransNu = harTrans
	--[[ OCH RITA OM DIREKT. `vidNyVy`-hookarna kors i den ordning de
	     registrerats, och promptuppdateringen ovan star FORE den har — sa
	     utan raden nedan hade sadelknappen alltid speglat FOREGAENDE sync.
	     Spelaren hade sett knappen forst efter nasta serverbesked, och den
	     hade statt kvar ett varv efter att sadeln lagts pa. ]]
	InteractionController.uppdatera()
end)
-- Produktbeslut 2026-10-04: stallet sadlar åt spelaren, ingen «Sadla»-knapp.
InteractionController.setSadlaCheck(function(_model: Model): boolean return false end)

--[[ #235 FAS 3. Samma fraga, en annan del. Att knapparna inte kan vara
     uppe samtidigt avgors inte har utan av KANON: transet kraver att hon
     ar sadlad, och nar hon ar det har `burenUtrustning` redan slappt
     sadeln. Servern bar regeln (`tack.sadeln_forst`); den har raden ritar
     bara knappen. ]]
-- Produktbeslut 2026-10-04: stallet tränsar åt spelaren, ingen «Transa»-knapp.
InteractionController.setTransaCheck(function(_model: Model): boolean return false end)
PreparationController.satNastaPass(ValdLektion.nastaPass)
PreparationController.start()
DinHast.start()
--[[ #235: den gemensamma touchytan. Returnerar direkt utan pekskarm. ]]
Naromrade.start()
--[[ P0-3: HUD:ens KONTEXT stegas av sin egen loop, inte av ridloopen längst
     ned — den återvänder direkt när man inte rider, och det är precis då
     frågan "står jag vid min häst?" spelar roll. Heartbeat räcker: det är
     ett avståndsmått, och HUD:en ritas bara om när svaret FAKTISKT byter. ]]
--[[ ONBOARDING (docs/ONBOARDING-STEP-CARD-CONTRACT.md): hästens prompter
     («Rida nu», «Sitt upp», ledningen) räknades bara om vid en NY VY. Vid
     join kom vyn innan hästens modell strömmat in, så «Rida nu» fanns inte
     alls förrän spelaren gjort något — mätt i Studio. Nu räknas de också om
     när en häst DYKER UPP, och en gång i sekunden (uppdateringen är
     idempotent: finns prompten görs ingenting). ]]
local promptSvep = 0
RunService.Heartbeat:Connect(function(dt)
	PreparationController.uppdateraKontext()
	promptSvep += (if type(dt) == "number" then dt else 0)
	if promptSvep >= 1 then
		promptSvep = 0
		InteractionController.uppdatera()
	end
end)
game:GetService("CollectionService"):GetInstanceAddedSignal("Horse"):Connect(function()
	task.defer(InteractionController.uppdatera)
end)
--[[ G02-C: Ugnetas lärar-UX byggs vid uppstart så att den finns när
     första ritten börjar. Själva LEKTIONEN startas av `mount` och stegas
     av loopen längst ned — HUD:en är ytan, LektionController är kedjan. ]]
UgnetaController.start()
--[[ Ledningslektionen till fots: en sekundär ingång i Ugnetas val när ingen
     ridlektion är installerad (docs/LEADING-LESSON-CONTRACT.md). ]]
-- Produktbeslut 2026-10-04: ledlektionen är borttagen, så den startas inte.
--[[ #161: `?`-knappen byggs vid uppstart och lever hela sessionen. Att
     bygga den vid uppsittning hade gett samma hål vi just stängde — hjälpen
     ska finnas i stallet också. ]]
KontrollHjalp.start()
--[[ #263: byggidentiteten lever hela sessionen, av samma skäl som
     hjälpknappen — QA ska kunna läsa av builden i stallet också, inte
     bara i sadeln. ]]
Byggidentitet.start()
Prompttext.start()

--[[ Servern talar om när uppsittningen ändras — även när den ändras av
     något annat än oss, som respawn eller att hästen tas bort. ]]
Net.get("MountChanged").OnClientEvent:Connect(function(model: Model, rider: Player?, plats: string?)
	if rider == player then
		--[[ Ett nytt auktoritativt JA om DEN HÄR hästen upphäver en
		     tidigare återkallelse av henne. ]]
		local vantande = vantandeAvsittning
		if vantande ~= nil and vantande.hast == model then
			vantande.aterkallad = false
		end
		if not ride or ride.model ~= model then
			--[[ Gick det inte nu kan riggen vara halvreplikerad. Se
			     noten vid `startaAterforening`. ]]
			if mount(model, nil, plats) ~= true then
				startaAterforening(model)
			end
		end
	else
		--[[ SERVERN HAR GÅTT VIDARE. Ett väntande omförsök får inte
		     sätta upp oss igen efter att servern sagt att någon annan —
		     eller ingen — rider henne. Avbrottet sker oavsett om vi
		     själva har en ritt just nu. ]]
		--[[ MINNS DET, oavsett om någon lyssnade just nu — men bara för
		     den häst beskedet faktiskt gäller. Se noten vid
		     `vantandeAvsittning`. ]]
		local vantande = vantandeAvsittning
		if vantande ~= nil and vantande.hast == model then
			vantande.aterkallad = true
		end
		if aterforeningModell == model then
			avbrytAterforening()
		end
	end
	if rider ~= player and ride and ride.model == model then
		--[[ Serverns besked, inte spelarens tryck. Skalet «avbrott» ger
		     tystnad ur `efterrittFor`, sa den har vagen kan aldrig
		     summera. Den egna avsittningen summerar i `begarAvsittning`
		     — efter serverns ja — och tva besked om samma ritt gar
		     darfor inte att fa. ]]
		dismount("avbrott")
	end
end)

--[[ Servern äger energin; klienten predikterar mellan synkarna och
     RÄTTAS här (senior re-review #87, blocker 3). Utan rättelsen hade
     klienten och servern varit två trötthetssanningar igen — nu är
     klientens värde en prediktion av serverns, inte en egen modell. ]]
Net.get("StaminaSync").OnClientEvent:Connect(function(stamina, max, ceiling, energi)
	if ride then
		ride.movement:setCeiling(ceiling)
		if energi ~= nil then ride.movement:setEnergi(energi) end
		Debug.setStamina(stamina, max, ceiling)
	end
end)

--[[ ── SERVERNS ACCEPTERADE GÅNGART (#233 Fas 4b) ─────────────────────

     Svaret på varje avsikt, och på varje gångart uthålligheten sänkt av
     sig själv. Klienten predikterade steget när knappen trycktes; det här
     är facit.

     Lyssnaren sitter på MODULNIVÅ och inte i `mount()`, av samma skäl som
     `StaminaSync` gör det: en lyssnare som kopplas per uppsittning
     kopplas också EN GÅNG PER uppsittning, och den som glömmer riva den
     får två. `if ride` är hela grinden som behövs — ett svar som kommer
     efter avsittningen hör inte till någon ritt och ska falla. ]]
Net.get("RidTillstand").OnClientEvent:Connect(function(tillstand)
	if not ride then return end
	if typeof(tillstand) ~= "table" then return end
	--[[ ── SVARET MÅSTE HÖRA TILL DEN RITT SOM PÅGÅR ──────────────────
	     Krav ur ChatGPT-reviewen av #241. Lyssnaren låg på modulnivå och
	     reconcilade VILKET svar som helst mot den ritt som råkade vara
	     aktiv när paketet kom. `version` ordnar paket inom en
	     hästsession; den säger ingenting om vilken häst eller vilken
	     ritt svaret gäller.

	     BÅDA kontrollerna behövs, och det är inte dubbelarbete:

	       hästen   fångar svar från en ANNAN häst efter hästbyte,
	       ritten   fångar svar från en TIDIGARE ritt på SAMMA häst —
	                det fallet ser identiskt ut i hästledet.

	     Ett svar som kommer efter avsittningen faller redan på `ride`. ]]
	if tillstand.hast ~= ride.model then return end
	if tillstand.ritt ~= ride.rittId then return end
	ride.movement:reconcile(tillstand.gangart, tillstand.ryggar, tillstand.version)
end)

--[[ #399: HÖGER MUSDRAG VRIDER BLICKEN — på PC, som fingret på pekytan.
     Dragningen startar bara när högerklicket INTE träffade gränssnittet
     (`processed`), så ett klick på en knapp vrider aldrig kameran. Samma
     känslighet som `TouchControls` (radianer respektive studs per pixel).
     Rensas när knappen släpps, när fönstret tappar fokus och vid
     avsittning. Rör bara kameran — styrningen läser hästens kurs. ]]
local MUS_YAW, MUS_PITCH = 0.006, 0.02
UserInputService.InputBegan:Connect(function(input, processed)
	if input.UserInputType == Enum.UserInputType.MouseButton2 then
		hogerDrag = (not processed) and ride ~= nil
	end
end)
UserInputService.InputEnded:Connect(function(input)
	if input.UserInputType == Enum.UserInputType.MouseButton2 then hogerDrag = false end
end)
UserInputService.InputChanged:Connect(function(input)
	if not hogerDrag or input.UserInputType ~= Enum.UserInputType.MouseMovement then return end
	local r = ride
	if not r then hogerDrag = false return end
	r.camera:vridBlick(input.Delta.X * MUS_YAW, -input.Delta.Y * MUS_PITCH)
end)
UserInputService.WindowFocusReleased:Connect(function() hogerDrag = false end)

--[[ Sitt av med E, och alltid om karaktären dör. Lektionens fortsättning
     ligger före avsittningen: den är ett svar på ett kort som står uppe,
     och får aldrig kunna tolkas som något annat. ]]
UserInputService.InputBegan:Connect(function(input, processed)
	if processed then return end

	--[[ HJÄLPEN LIGGER FÖRE `not ride`-GRINDEN, och det är rättelsen i
	     #161 (P2-4b ur #153).

	     Hela den här lyssnaren började med `if processed or not ride then
	     return end`, vilket var rätt för avsittning och lektionskort — de
	     betyder ingenting när man står i stallet. Men det gällde alltså
	     ÄVEN `H`: kontrollhjälpen gick bara att öppna medan man satt upp,
	     och att stänga den och sitta av var samma sak som att bli av med
	     den. Det var precis den oåterkalleliga stängningen QA rapporterade.

	     `DPadUp` är gamepadens väg in, kontrollerat ledig: Input.luau tar
	     Thumbstick1, ButtonA/B/R1/L1/R2/L2 och den här filen tar
	     ButtonY/ButtonX. Till skillnad från ButtonStart/ButtonSelect är
	     det inte reserverat av Roblox egna menyer. Ingen befintlig rid-,
	     hopp- eller replaybindning har flyttats.

	     STYRKORSET ÄR NUMERA FULLT (#182 omtag): ned är avsittningen,
	     vänster och höger är hästens två nya prompter
	     (`InteractionController.GAMEPAD`). Hjälpen är den ENDA bindningen
	     som lever i båda lägena — den ligger ju före `not ride`-grinden —
	     och just därför får ingen prompt röra `DPadUp`. ]]
	if input.KeyCode == Enum.KeyCode.H
		or input.KeyCode == KontrollHjalp.GAMEPADKNAPP then
		KontrollHjalp.vaxla()
		return
	end

	--[[ #279: «Done (R)» efter avsittningen.

	     Efter-ritten-kortet visas först när ritten är riven (`ride = nil`,
	     `pass = nil`), så R-blocket längre ned — bakom `not ride` — nådde
	     det aldrig: etiketten lovade en tangent som inte fanns, medan
	     panelknappen gick rakt till `UgnetaController.fortsatt()`.

	     Samma handling som knappen, ingen ny: `fortsatt` returnerar false
	     när inget kort väntar, så R/Y stjäl ingenting till fots. Bara när
	     hon INTE rider — under ridningen äger R-blocket nedan tangenten
	     oförändrat, och `LektionController.fortsatt` har kvar sin
	     `pass`-vakt. ]]
	if not ride
		and (input.KeyCode == Enum.KeyCode.R or input.KeyCode == Enum.KeyCode.ButtonY)
		and UgnetaController.fortsatt() then
		return
	end

	if not ride then return end
	--[[ G02-C: spelaren går vidare i lektionen. R och gamepadens Y är
	     valda för att de INTE är bundna i ridningen — Input.luau tar
	     W A S D, Space, Shift, Ctrl, Q, F, Z, C och ButtonA/B/R1/L1, och
	     E betyder redan sitt av. Musen och fingret går in genom knappens
	     eget Activated, inte här.

	     `fortsatt` returnerar false när inget kort väntar, så tangenten
	     stjäl ingenting när lektionen inte frågar. ]]
	if input.KeyCode == Enum.KeyCode.R or input.KeyCode == Enum.KeyCode.ButtonY then
		--[[ Står ridanalysen uppe betyder R "tillbaka", inte "vidare":
		     panelen ligger ovanpå kortet, och den översta ytan äger
		     tangenten. Utan det hade ett R stängt kortet BAKOM panelen och
		     lämnat analysen kvar över nästa försök. ]]
		if LektionController.replayAktiv() then
			LektionController.stangReplay()
			return
		end
		if LektionController.fortsatt() then return end
	end
	--[[ G02-D: "Se ritten". T och gamepadens X är valda av samma skäl som
	     R och Y — Input.luau tar dem inte, och E betyder redan sitt av. ]]
	if input.KeyCode == Enum.KeyCode.T or input.KeyCode == Enum.KeyCode.ButtonX then
		if LektionController.replayAktiv() then
			LektionController.stangReplay()
			return
		end
		if LektionController.replay() then return end
	end
	--[[ "Gå vidare": nöj dig med försöket. Momentet bedöms ändå. ]]
	if input.KeyCode == Enum.KeyCode.G then
		if LektionController.gaVidare() then return end
	end
	--[[ H och styrkorset hanteras ovanför `not ride`-grinden — se noten
	     där. Tangenten är fri: Input.luau tar W A S D, Space, Shift, Ctrl,
	     Q, F, Z, C och spakarna, och E/R/T/G är tagna här. ]]
	--[[ AVSITTNINGEN LIGGER INTE LÄNGRE HÄR. `E` och styrkorset ned är
	     `Input.AVSITT` i `mount()` ovan — en `ContextActionService`-
	     handling, samma på alla tre ytorna, och den enda som kan ge en
	     iPad en knapp. Tangenterna är oförändrade; det som ändrats är vem
	     som äger dem. #162 blockerare 2 mäts fortsatt av klientprovet. ]]
end)

--[[ Dod eller respawn. INGEN summering: en ritt som tog slut for att
     karaktaren forsvann ar inget att gratulera till. Wrappen finns for
     att signalen annars skickar karaktaren som forsta argument — och
     det hade lasts som ett skal. ]]
--[[ KARAKTÄREN DÖR — OCH DÅ ÄR ALLT SOM ÄR I LUFTEN INERT.

	`dismount("avbrott")` räcker inte. Har spelaren redan bett om en
	avsittning är `ride` nollad, funktionen returnerar direkt, och
	`sessionGen` rör sig inte — då vinkade vakten i `begarAvsittning`
	igenom en summering för en ritt vars ryttare inte finns längre.
	Räknaren måste gå upp ÄVEN när det inte finns någon lokal ritt att
	riva, och ett väntande omförsök måste avbrytas.

	En vanlig accepterad avsittning rör inte den här vägen, så dess
	summering visas fortfarande exakt en gång. ]]
player.CharacterRemoving:Connect(function()
	dismount("avbrott")
	sessionGen += 1
	avbrytAterforening()
end)

RunService.RenderStepped:Connect(function(dt)
	if not ride then return end
	if not ride.rig.root:IsDescendantOf(workspace) then
		dismount("avbrott")
		return
	end

	--[[ PAUS: världen ritas fortfarande — spelaren ska se var hon står —
	     men hästen stegas inte. Utan det red hon vidare bakom kortet och
	     bakom ridanalysen, och det försök spelaren just tittade på hann bli
	     ogiltigt medan hon tittade.

	     `Input.consume()` körs ÄNDÅ och kastas. Den nollställer
	     engångsflankerna (gångart upp/ner, parad); låg de kvar hade varje
	     tryck under pausen fyrat på en gång när pausen släppte. En impuls
	     ska verka en gång, i den bildruta den gjordes — inte sparas. ]]
	--[[ ══ EN VÄNTANDE AVSITTNING (Batch 0.11) ═══════════════════════

	     Står hon nu — eller har nödutgången löst ut — sitter spelaren av
	     i den här bildrutan, genom samma `begarAvsittning` som förut.

	     Annars tar STALLET ner hästen, med ridtrappans egna steg och
	     genom `Input`s egen spärr: en impuls i taget, i samma takt som
	     servern godtar. Över halt är det BROMS; ryggar hon är det ett
	     DRIV, som är trappans väg från rygga upp till halt. Står trappan
	     redan på halt ges INGENTING — ett BROMS till hade fått henne att
	     börja rygga — och farten får sjunka av sig själv.

	     Impulsen läggs FÖRE `Input.consume()`, så att den är med i
	     bildrutans avsikt och går hela den vanliga vägen: `movement:step`,
	     trappan, `RidingIntent` till servern. Ingen ny ridfysik. ]]
	local avsittVantar = false
	local avsittMot = 0 -- −1 = trappan ska ned, +1 = upp (ur rygga), 0 = står på halt
	do
		local l = ride.movement.loco
		local svar = Avsittning.steg(ride.avsitt, l.gait, l.speed, dt)
		if svar == "sitt_av" then
			begarAvsittning()
			return
		end
		if svar == "bromsa" then
			avsittVantar = true
			local haltIndex = Core.Gaits.index("halt")
			local nu = Ridtrappa.index(l.beddGangart or l.targetGait, ride.movement.ryggar)
			if nu > haltIndex then
				avsittMot = -1
				Input.bromsImpuls()
			elseif nu < haltIndex then
				avsittMot = 1
				Input.drivImpuls()
			end
			UgnetaController.sakerhetsrad("avsittning.bromsar")
		end
	end

	local intent = Input.consume()
	--[[ Medan stallet tar ner henne går bara steg MOT halt igenom. En
	     hållen framåttangent driver inte emot, en parad stegar inte förbi
	     halt ned i ryggning, och ett DRIV från spelaren tar henne inte
	     upp igen. ]]
	if avsittVantar then
		if avsittMot >= 0 then intent.gaitDown = false end
		if avsittMot <= 0 then intent.gaitUp = false end
		intent.parad = 0
		intent.forward = 0
	end
	--[[ Vad ryttaren bad om den här bildrutan. Räknas FÖRE pausgrenen
	     sedan #263: grenen behöver veta om det kom en hjälp. Samma
	     uttryck som förut, bara flyttat hit. ]]
	local hjalp = intent.gaitUp or intent.gaitDown or (intent.parad or 0) > 0

	--[[ ══ EN HJÄLP ÄR ETT SVAR (#263 P1) ═══════════════════════════

	     Uppmätt i Studio: `vantar()` är SANT i samma ögonblick spelaren
	     sätter sig upp — First Ride sätter henne i sadeln rakt framför
	     kortet «Continue to start the lesson». Varje DRIV hon gav
	     försvann här, tyst: inmatningen gick hela vägen till `consume`
	     och kastades sedan. Hästen stod kvar i halt och ingenting sa
	     varför.

	     Det var inte en trasig inmatningskedja. Kedjan var hel —
	     `drivImpuls` svarade `true`, servern hade `ActionDriv` bunden,
	     och ett tryck på kortets knapp gav omedelbart `halt → walk`.
	     Det som fattades var att kortet åt hjälpen.

	     Bänken visste om det och gick runt det: `klient-ridhandlingar`
	     har en hjälpare `kvitteraKort()` vars kommentar säger att kortet
	     "kastar varje avsikt tills det kvitteras". Varje spec kvitterade
	     först och mätte sedan. Ingen mätte spelarens egen väg.

	     Nu besvarar en hjälp kortet OCH verkar i samma bildruta. Det är
	     det enda rimliga: kortet ber om en skänkelhjälp, och när hon ger
	     den ska hästen gå — inte be henne trycka en knapp först. ]]

	--[[ ══ ETT KORT SOM SYNS ÄR INGET RÖRELSELÅS ════════════════════
	     LESSON_CARD_RIDING_INPUT_ACCEPTANCE (PO-order 2026-09-20).

	     #263 P1 ovan löste halva problemet. En HJÄLP besvarade kortet —
	     men styrning är ingen hjälp, så `vantar() and not hjalp` var
	     sant i varje bildruta där ryttaren bara höll en tygel. Då kördes
	     `release()`, `movement:step` hoppades över, och `step` är enda
	     stället som skriver hästens kurs.

	     Uppmätt i Studio 2026-09-20, uppsutten på Trixie i ridbanan, med
	     `D` bevisligen nere (`UserInputService:IsKeyDown(D) == true`) i
	     2,5 s medan `vantar()` var sann:

	         yaw före  −156,8°      yaw efter  −156,8°      flytt 0,0 studs

	     Samma tangent med kortet kvitterat gav omedelbart en obruten båge
	     −58° → +66°. Hästen var alltså inte trasig; kortet höll henne.

	     REGELN: att visa coaching får aldrig i sig självt stoppa
	     ridningen. Bara en uttrycklig intervention som verkligen kräver
	     skritt eller halt får ta framdrivningen — och en sådan ska säga
	     det själv, inte härledas ur att någon panel råkar vara synlig.

	     I dag finns exakt EN sådan: REPLAYEN. Den är inte ett
	     lektionskort utan en analys spelaren själv öppnat med `R`
	     eller `T` för att titta på sin ritt, och att rida vidare bakom
	     den vore att titta på en inspelning av något annat än det som
	     händer. Den är därför kvar som hård paus, mätt i punkt 4 och 5d
	     i `klient-lektionspaus.spec`.

	     Kortets egen skyddsuppgift är kvar och ligger där den hör hemma:
	     `LektionController.steg` mäter ingenting medan `vantar()` är
	     sann, så försöket kan inte bli ogiltigt av att hon rider under
	     tiden. Att FRYSA hästen var aldrig det som skyddade mätningen. ]]
	if LektionController.replayAktiv() then
		local l = ride.movement.loco
		l.faltDrar, l.fyrsprang, l.faltRedo = false, false, false
		--[[ ══ PAUSEN MÅSTE STANNA HÄSTEN, INTE BARA SLUTA STYRA HENNE ══

		     Stycket ovanför säger "hästen stegas inte", och det stämde —
		     men att sluta stega henne är inte att stanna henne.
		     `movement:step` är enda stället som skriver `Humanoid.WalkSpeed`
		     och `Humanoid:Move`. Hoppas den över ligger BÅDA kvar på
		     förra bildrutans värden, och Roblox humanoid fortsätter gå på
		     dem. Hästen red alltså vidare bakom kortet ändå — utan att
		     spelaren kunde styra henne.

		     Mätt i Studio, ridd, med kortet uppe och spelaren utan kontroll:
		         kurs låst 0,0°, WalkSpeed 4,35, D utan verkan
		         (427,16 · 173,44) -> (427,16 · 161,24) = 12,2 studs på 4,6 s
		     och i ett hörn i stället: noll förflyttning, noll kursändring,
		     full hjälp given — hon stod och tryckte mot sargen. Det är det
		     här som såg ut som "locomotion är död": hon svarar inte, för
		     ingen läser spelarens hjälper, och hon står still för att en
		     vägg tog emot — inte för att pausen höll.

		     `release()` finns redan och gör precis det pausen behöver:
		     nollar WalkSpeed, skickar `Move(0)`, släpper styrutslag och
		     kroppslutning. Ingen ny rörelsekod, ingen ny trimning. ]]
		ride.movement:release()
		local loco = ride.movement.loco
		EgenBana.steg(dt,ride.rig.root.Position,loco,true)
		loco.valdSits,loco.valdFattning=nil,nil
		ride.animation:step(loco, dt)
		HastGang.mata(ride.rig.model, loco)
		JackVisuell.steg(loco,dt,ride.movement.hjalper.tygel)
		ride.rider:step(loco, dt)
		ride.camera:step(loco, dt)
		return
	end

	--[[ Hjälpen besvarar kortet. `fortsatt()` gör exakt det knappen gör
	     och returnerar false när det inte fanns något att kvittera — då
	     har raden ingen verkan, vilket är rätt.

	     `hjalp`-villkoret är NYTT och nödvändigt sedan pausgrenen ovan
	     bara stoppar på replayen: utan det hade varje bildruta med ett
	     kort uppe kvitterat det, och kortet försvunnit av sig självt
	     innan spelaren hunnit läsa en rad. Ett kort ska besvaras av ett
	     SVAR — en hjälp eller ett tryck på knappen — och en tygel är
	     inget svar. Mätt i `klient-lektionspaus.spec` punkt 5b. ]]
	--[[ Batch 0.11: stallets broms inför en avsittning är inte ryttarens
	     hjälp och besvarar inget kort. ]]
	if hjalp and not avsittVantar and LektionController.vantar() then LektionController.fortsatt() end

	--[[ ── AVSIKTEN SKICKAS, INTE RESULTATET (#233 Fas 4b) ─────────────

	     Trappans läge läses FÖRE och EFTER `step`. Flyttade ryttarens
	     hjälp den, är det en avsikt — `driv` uppåt, `broms` nedåt — och
	     den går på tråden som just det ordet.

	     VARFÖR MÄTT OCH INTE AVLÄST UR `intent`: paraden stegar också ned,
	     men bara på sin FLANK, och flanken räknas inne i
	     `MovementController`. Att läsa `intent.parad` här hade krävt en
	     andra kopia av flanklogiken, och två kopior av en flank är två
	     flanker. Mätningen fångar alla tre vägarna — DRIV, BROMS och
	     parad — utan att veta något om dem.

	     `hjalp`-villkoret är inte överflödigt. Trappan kan flytta sig utan
	     att ryttaren rört något: sjunker uthållighetstaket klampar
	     `_targetGait` ned av sig själv. Den rörelsen är INTE en avsikt,
	     och servern gör redan samma sänkning på sin sida — skickades den
	     som `broms` hade hästen stegat ned två pinnar på en trötthet. ]]
	local trappaFore = Ridtrappa.index(
		ride.movement.loco.beddGangart, ride.movement.ryggar)

	local sitsVal,fattningVal=EgenBana.val()
	if ValdLektion.lektion() or avsittVantar then sitsVal,fattningVal=nil,nil end
	ride.movement.faltSparrat = avsittVantar or ValdLektion.lektion() or EgenBana.aktiv()
	ride.movement.loco.valdFattning=fattningVal
	ride.movement.loco.valdSits=sitsVal
	ride.movement:step(intent, dt)

	if hjalp then
		local trappaEfter = Ridtrappa.index(
			ride.movement.loco.beddGangart, ride.movement.ryggar)
		if trappaEfter ~= trappaFore then
			ride.ridSekvens += 1
			--[[ SEN REPLIKERING FÅR INTE DÖDA RITTEN. Hann attributet inte
			     fram när `mount()` kördes står märket som nil, och då
			     hade varje hjälp nekats tyst för resten av ritten. Läs om
			     det en gång till här i stället: en avsikt är sällsynt nog
			     att en attributläsning inte märks, och alternativet är en
			     häst som aldrig svarar. ]]
			if ride.rittId == nil then
				ride.rittId = ride.model:GetAttribute("RidSession")
			end
			--[[ RITTMÄRKET FÖRST i anropet, av samma skäl som servern
			     prövar det först: det är avsiktens adress, inte dess
			     innehåll. Utan märket kunde ett fördröjt paket från en
			     tidigare ritt landa efter nästa uppsittning och stega en
			     annan häst. ]]
			Net.get("RidingIntent"):FireServer(
				ride.rittId,
				if trappaEfter > trappaFore then Ridtrappa.DRIV else Ridtrappa.BROMS,
				ride.ridSekvens)
		end
	end

	local loco = ride.movement.loco

	--[[ G02-A: gångarten följs av övergångskontraktet och telemetrin läggs
	     på ride.telemetri, så att G02-B/C har EN avläsningspunkt på båda
	     ytorna. REN AVLÄSNING — modulen räknar ingen fysik, rör ingen
	     Instance och ligger efter movement:step, så den kan varken ändra
	     rörelsen eller ridkänslan. ]]
	Telemetri.foljGangart(ride.ritt, loco.gait)
	ride.telemetri = Telemetri.las(ride.ritt, loco, ride.movement.curvature,
		ride.movement.hjalper)

	--[[ G02-C: lektionen läser telemetrin som just skrivits. Den ligger
	     EFTER avläsningen och FÖRE renderingen av samma skäl som allt
	     annat i den här ordningen: den ska se bildrutans mätning, inte
	     förra bildrutans, och den rör varken rörelse eller kamera. ]]
	LektionController.steg(dt, ride.telemetri, poseAv(ride.rig))
	EgenBana.steg(dt,ride.rig.root.Position,loco,avsittVantar or ValdLektion.lektion(),ride.rig.root.CFrame.LookVector)
	--[[ #276: hopphandlingen följer lektionens läge, efter att lektionen
	     läst bildrutans serverbild. Binds den kläs pekknappen; rivs den
	     tar `UnbindAction` knappen med sig. ]]
	if Input.satHopp(LektionController.hoppRelevant() or EgenBana.hoppRelevant()) and Input.hoppBunden() then
		TouchControls.klaHopp()
	end
	--[[ #264 GAIT_READABILITY_AND_UGNETA: panelens gångartsrad och Ugnetas
	     ridrad läser samma bildrutas läge. Ugneta säger den knapp spelaren
	     faktiskt har för högre gångart; lektionen äger rösten medan den pågår. ]]
	Naromrade.ridlage(loco)
	do
		local tak = ride.rig.model:GetAttribute("GaitCeiling")
		local nyckel, args = UgnetaRad.steg(ride.ugnetaRad, dt, {
			uppsutten = true,
			lektion = LektionController.pagar(),
			gait = loco.gait,
			driv = KontrollHjalp.reglageFor("hjalp.hogre_gangart"),
			travTillaten = type(tak) == "string" and Core.Gaits.index(tak) >= Core.Gaits.index("trot"),
		})
		if nyckel=="ugneta.rad.lattridning" and (loco.gait~="trot" or sitsVal=="seated"
			or sitsVal=="light" or math.abs(loco.seatAxis or 0)>0.5) then nyckel,args=nil,nil end
		if loco.faltDrar then nyckel,args="falt.rakt",nil
		elseif loco.faltRedo then nyckel,args="falt.driv",nil
		elseif ride.ritt.plats=="stor" and loco.gait=="halt" and not avsittVantar
			and tak=="canter" and loco.paStoraBanan and loco.faltEnergi then
			nyckel,args="falt.rid",nil
		end
		UgnetaController.ridrad(nyckel, args)
	end

	ride.animation:step(loco, dt)
	--[[ #264: ett ekipage, en klocka. Benen i `HastGang` läser samma fas
	     och gångart som ljudet och ryttaren nedan. ]]
	HastGang.mata(ride.rig.model, loco)
	JackVisuell.steg(loco,dt,ride.movement.hjalper.tygel)
	ride.rider:step(loco, dt)
	ride.sound:step(loco, dt)
	ride.effects:step(loco, dt)
	ride.camera:step(loco, dt)
	Debug.step(loco)

	--[[ Servern behöver inte 60 uppdateringar i sekunden för att validera
	     en gångart. Tio räcker, och skillnaden märks direkt i bandbredd när
	     flera spelare rider samtidigt. ]]
	ride.syncTimer += dt
	if ride.syncTimer >= 0.1 then
		ride.syncTimer = 0
		--[[ GÅNGARTEN LIGGER INTE LÄNGRE PÅ TRÅDEN (#233 Fas 4b).
		     Anropet var `FireServer(loco.gait, loco.speed)`, och den
		     första halvan var hela auktoritetshålet: servern hade ingen
		     annan källa till vilken gångart hästen var i än klientens
		     ord. Nu bär remoten farten, som är en OBSERVATION och inte
		     ett beslut — serverns gångart kommer ur `RidingIntent`. ]]
		Net.get("StateSync"):FireServer(loco.speed)
		if loco.gait == "canter" and ride.rittId and not avsittVantar then
			-- Vid okänd fattning visar ryttaren redan höger som reserv.
			Net.get("Ridstil"):FireServer(ride.rittId, ride.model:GetAttribute("RidVersion"),
				loco.lead or "right", loco.faltDrar == true)
		end
	end
end)

print("[Horse] Klienten igång")
