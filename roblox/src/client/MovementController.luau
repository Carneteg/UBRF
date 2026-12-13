--!strict
--[[
	Rörelsen — den modul som avgör om hästen känns som ett djur eller ett fordon.

	Körs hos den som äger nätverket, alltså ryttarens egen klient. Servern
	validerar resultatet men simulerar det inte, för annars ligger latensen
	i varje styrutslag och hästen känns som en båt.

	Fyra saker gör skillnaden mot ett fordon:

	  1. Tempot dras mot gångartens hemtempo, inte mot en knapp. Släpper man
	     W stannar hästen inte — den rullar ned i skritt.
	  2. Styraxeln ber om en KURVATUR, inte om en vridhastighet. Radien
	     blir 1/kurvatur oavsett fart, så en snabbare gångart ger en
	     vidare båge av sig själv i stället för genom en motkraft.
	  3. Svängen tar tag gradvis, så inget snäpper till 90 grader.
	  4. Accelerationen är olika uppåt och nedåt, och tyngre hästar är trögare.
	  5. Styrutslaget rampas innan det används. En tangent är av eller på,
	     och utan rampen finns bara tre lägen: helt vänster, rakt, helt
	     höger. Med den doserar man svängen genom hur länge man håller, och
	     en gamepadspak som redan står halvvägs rampas mot just halvvägs.

	Marken sköts av Humanoid. Det är medvetet: Roblox löser sluttningar,
	kanter och trappor bättre än en egen strålkastning gör, och det som
	känns fordonsaktigt kommer från styrmodellen — inte från Humanoid.
]]

local RunService = game:GetService("RunService")

local Core = require(game:GetService("ReplicatedStorage").HorseCore)
local Types = require(game:GetService("ReplicatedStorage").HorseCore.Types)
local Config, Gaits, RigAdapter = Core.Config, Core.Gaits, Core.RigAdapter
--[[ Samma trappa servern stegar i. Klienten PREDIKTERAR steget för att
     knappen ska kännas omedelbar; servern avgör. Två kopior av trappan
     hade gjort prediktionen till en andra sanning i stället för en
     gissning som rättas. ]]
local Ridtrappa = Core.Ridtrappa
local StateMachine = Core.StateMachine
local RidKanon, Hjalper, Svar = Core.RidKanon, Core.Hjalper, Core.Svar
local Gangfas = Core.Gangfas

local MovementController = {}
MovementController.__index = MovementController

local function approach(current: number, target: number, up: number, down: number, dt: number): number
	if target > current then
		return current + math.min(target - current, up * dt)
	end
	return current - math.min(current - target, down * dt)
end

--[[ ── HJÄLPERNA UR AVSIKTEN ────────────────────────────────────────
     Enhetens axlar → ridningens ord, med talen ur RidKanon.KONTAKT.

     REN FUNKTION, och den ligger utanför `step()` av ett skäl (Jules
     QA-fynd, #89): konstruktorn behöver EXAKT samma översättning för att
     kunna sätta ett giltigt utgångsläge. Räknades den bara inne i
     `step()` var `self.hjalper` nil fram till första bildrutan, och en
     telemetriläsning dessförinnan saknade hela hjälpblocket. Att skriva
     neutralvärdena en andra gång i konstruktorn hade varit två sanningar
     om samma sak; nu är det en. ]]
function MovementController.semantik(intent: Types.Intent): { [string]: any }
	local KN = RidKanon.KONTAKT
	local framat = math.clamp(intent.forward or 0, -1, 1)
	local skankel = if framat >= 0
		then KN.SKANKEL_NEUTRAL + framat * (0.78 - KN.SKANKEL_NEUTRAL)
		else KN.SKANKEL_NEUTRAL + framat * (KN.SKANKEL_NEUTRAL - 0.05)
	local tygel = KN.TYGEL_NEUTRAL
		+ math.clamp(intent.rein or 0, 0, 1) * (KN.TYGEL_MAX - KN.TYGEL_NEUTRAL)
	--[[ Sitsen: −1 lätt … 0 normal … 1 djup, skalad till modellens spann
	     kring SITS_NEUTRAL på samma sätt som webbens inputlager gör det. ]]
	local seat = math.clamp(intent.seat or 0, -1, 1)
	local sits = if seat >= 0
		then KN.SITS_NEUTRAL + seat * (KN.SITS_MAX - KN.SITS_NEUTRAL)
		else KN.SITS_NEUTRAL + seat * (KN.SITS_NEUTRAL - (-0.6))
	--[[ Styraxeln skalas till samma spann som webbens inputlager, så att
	     böjkravet betyder samma sak på båda ytorna. ]]
	local hj = Hjalper.semantik({
		skankel = skankel, tygel = tygel, sits = sits,
		styrning = math.clamp(intent.steer or 0, -1, 1) * RidKanon.HJALP.STYR_FULLT,
		parad = intent.parad or 0,
	})
	--[[ Hjalper.semantik lämnar redan skankel/tygel/sits vidare, så
	     anroparen läser dem därifrån i stället för att räkna om dem. ]]
	return hj
end

--[[ Ryttaren som INTE gör något. Neutralläget är inte nollor — en häst
     rids aldrig med släppt skänkel — utan KONTAKT:s egna mittvärden, och
     de kommer härifrån så att de inte kan skilja sig från runtime. ]]
local NEUTRAL_INTENT: Types.Intent = {
	forward = 0, steer = 0, rein = 0, seat = 0, parad = 0,
	gaitUp = false, gaitDown = false, jump = false,
}

--[[ Exponentiell utjämning som är oberoende av bildfrekvens. Ett rakt
     lerp med fast faktor ger olika känsla vid 30 och 144 Hz. ]]
local function smooth(current: number, target: number, tau: number, dt: number): number
	if tau <= 0 then return target end
	return current + (target - current) * (1 - math.exp(-dt / tau))
end

--[[ ── VARVET OCH GALOPPENS LEDANDE SIDA (#264 GAIT_READABILITY_AND_UGNETA)

	Varvet avgör lättridningens yttre framben och galoppens sida. Det räknas
	i BANANS koordinater — ligger ridbanans mitt till höger eller vänster
	om kursen — aldrig ur kamerans sida, och bara inne på banan. Utanför
	finns ingen bana att rida ett varv på, och då är svaret okänt.

	Galoppens sida väljs NÄR galoppen börjar och hålls tills den tar slut:
	ett litet styrutslag byter inte ledande ben. Okänd sida ritas som höger
	galopp men redovisas okänd, så att ingen text påstår en sida som inte
	valts. ]]
local banMitt: Vector3? = nil
local banRekt: { x0: number, z0: number, x1: number, z1: number }? = nil
local stor: any = nil
local spar: any = nil
local banLast = false
local function ridbanan(): (Vector3?, any)
	if banLast then return banMitt, banRekt end
	banLast = true
	pcall(function()
		local K = require(game:GetService("ReplicatedStorage"):FindFirstChild("UBRFKomplex") :: any)
		-- Anlaggningen speglar HELA modellen med BuildKit.speglaModell.
		-- Norr är därför -Z, med sydkanten vid K.djup.
		local M = Config.STUDS_PER_METRE
		local b = K.banor and K.banor.paddock
		if b then
			stor = { x=b.x, z=K.djup-b.y, w=b.w, h=b.h,
				mitt=Vector3.new((b.x+b.w/2)*M, 0, (K.djup-b.y-b.h/2)*M) }
			spar = K.faltspar
		end
		local R = K.ridhus
		if R and R.origo and R.bana then
			local x0 = (R.origo.x + R.bana.x) * M
			local z1 = (K.djup - R.origo.y - R.bana.y) * M
			local x1, z0 = x0 + R.bana.w * M, z1 - R.bana.h * M
			banRekt = { x0 = x0, z0 = z0, x1 = x1, z1 = z1 }
			banMitt = Vector3.new((x0 + x1) / 2, 0, (z0 + z1) / 2)
		end
	end)
	return banMitt, banRekt
end

--[[ Provets fönster in: sätt banan direkt, utan `UBRFKomplex`. ]]
function MovementController._satBanaForProv(x0: number, z0: number, x1: number, z1: number)
	banLast = true
	banRekt = { x0 = x0, z0 = z0, x1 = x1, z1 = z1 }
	banMitt = Vector3.new((x0 + x1) / 2, 0, (z0 + z1) / 2)
end

-- Samma lokala meter och gränser som faltLage i src/site.js.
-- 0 spärr, 1 bara pågående fyrsprång, 2 även ny begäran.
local function faltLage(pos: Vector3, fram: number): number
	if not stor or not spar then return 0 end
	local M = Config.STUDS_PER_METRE
	local x, y = pos.X / M - stor.x, stor.z - pos.Z / M
	local sid = math.min(x, stor.w - x)
	local kvar = if fram > 0 then stor.h - y else y
	if not (sid >= spar.kant and sid <= spar.bredd and math.abs(fram) >= spar.kurs
		and kvar > spar.broms and kvar <= stor.h - spar.start) then return 0 end
	return if kvar >= spar.kvar then 2 else 1
end

function MovementController._varvOchLedande(loco: any, pos: Vector3, framat: Vector3,
	forraGangart: string?)
	local mitt, rekt = ridbanan()
	local varv: string? = nil
	local M = Config.STUDS_PER_METRE
	local ute = stor and pos.X >= stor.x*M and pos.X <= (stor.x+stor.w)*M
		and pos.Z >= (stor.z-stor.h)*M and pos.Z <= stor.z*M
	if ute then
		varv = Gangfas.varv(pos, framat, stor.mitt)
	elseif mitt and rekt and pos.X >= rekt.x0 and pos.X <= rekt.x1
		and pos.Z >= rekt.z0 and pos.Z <= rekt.z1 then
		varv = Gangfas.varv(pos, framat, mitt)
	end
	--[[ Okänt i ett ögonblick (rakt mot mitten) behåller det senast giltiga
	     så länge hon är kvar på banan; utanför banan är det okänt. ]]
	if varv ~= nil then
		loco.varv = varv
	elseif not ute and not (mitt and rekt and pos.X >= rekt.x0 and pos.X <= rekt.x1
		and pos.Z >= rekt.z0 and pos.Z <= rekt.z1) then
		loco.varv = nil
	end
	local galopp = loco.gait == "canter" or loco.gait == "gallop"
	local varGalopp = forraGangart == "canter" or forraGangart == "gallop"
	if galopp and not varGalopp then
		local val=loco.valdFattning
		loco.lead = if val=="left" or val=="right" then val else loco.varv
	elseif not galopp then
		loco.lead = nil
	end
end

function MovementController.new(rig: Types.Rig, stats: { [string]: any })
	local self = setmetatable({}, MovementController)
	self.rig = rig
	self.stats = stats
	self.temperament = Config.TEMPERAMENTS[stats.Temperament] or Config.TEMPERAMENTS.Calm
	self.machine = StateMachine.new()
	self.jumpReady = 0
	self.ceiling = Gaits.SPELBAR_TOPP

	local heading = math.atan2(rig.root.CFrame.LookVector.X, rig.root.CFrame.LookVector.Z)
	self.loco = {
		speed = 0, heading = heading, turnRate = 0, lean = 0,
		gait = "halt", targetGait = "halt", state = "Idle",
		phase = 0, ryggar = false, airborne = false, grounded = true,
		slope = Vector3.yAxis, stamina = stats.MaxStamina,
		--[[ G02-B punkt 2. `beddGangart` är vad ryttaren bad om,
		     `targetGait` vad hästen svarat på — under svarstiden skiljer
		     de sig, och det är hela skillnaden mot före G02-B, då cue:n
		     startade förloppet i samma bildruta den föll. ]]
		beddGangart = "halt", svarstid = 0, overgangstid = 0, etableringstid = 0,
		--[[ UTGÅNGSLÄGET ÄR KANON (senior re-review #87, blocker 2).
		     Stod som literaler här — mjukhet 1, spänning 0, energi 1 —
		     medan webben satte upp på 0,5 / 0,15 / 0,835. Samma formler
		     på olika ritt är inte samma produkt, och det var blockeraren.
		     Talen läses nu ur RidKanon.START, exporterad ur webbens
		     SVAR_START. ]]
		mjukhet = RidKanon.START.MJUKHET,
		spanning = RidKanon.START.SPANNING,
		fokus = RidKanon.START.FOKUS,
		balans = RidKanon.START.BALANS,
		energi = Svar.startEnergi(), paradKvalitet = 0,
	} :: Types.Locomotion

	--[[ Ryttarens rang hos hästen. VÄXER under ritten sedan blocker 2,
	     med webbens formel: en stadig hand bygger den, spänning river
	     den. Den låg låst på 0,5 här, och eftersom spänningen läser
	     rangen var det en tyst skillnad i hela spänningsmodellen. ]]
	--[[ HJÄLPERNA ÄR GILTIGA REDAN HÄR (Jules QA-fynd, #89). `self.hjalper`
	     sattes förut först inne i `step()`, så allt som läste controllern
	     före första bildrutan — telemetrin i synnerhet — fick nil och
	     tappade hela hjälpblocket. Utgångsläget är ryttaren som ännu inte
	     gjort något, räknat med SAMMA funktion som runtime använder. ]]
	self.hjalper = MovementController.semantik(NEUTRAL_INTENT)
	self.rang = RidKanon.START.RANG
	self.slopePitch = 0
	self.steerInput = 0        -- rampat styrutslag, se _steer nedan
	--[[ RYGGA ÄR EN PINNE I TRAPPAN, inte ett spakutslag.

	     Arkitekturbeslut 2026-09-17: stegen går
	         Rygga ↔ Halt ↔ Skritt ↔ Trav ↔ Galopp
	     och BROMS ur halt är alltså ett steg NED till rygga, precis som
	     BROMS ur trav är ett steg ned till skritt.

	     Pinnen bor här och inte i `Gaits.ORDER`. Att skjuta in den där
	     hade flyttat varje index med ett — taket, uthålligheten,
	     serverns validering och paritetsprovet läser alla `Gaits.index`,
	     och ingen av dem handlar om rygga. Trappan är trappstegen; den
	     här flaggan är det enda steget som saknar en egen gångartsrad,
	     för hon RYGGAR i halt. Det gjorde hon före beslutet också. ]]
	self.ryggar = false
	self.curvature = 0         -- aktuell kurvatur, 1/m
	self.lastPos = nil         -- förra bildrutans läge, driver fasen
	return self
end

--[[ Styrutslaget mellan tangent och sväng. Tar snabbare än det släpper:
     att börja svänga ska kännas omedelbart, att sluta svänga ska kännas
     som att hästen rätar upp sig — inte som att någon släpper ett reglage. ]]
function MovementController:_steer(raw: number, dt: number): number
	local M = Config.MOVEMENT
	local tau = if math.abs(raw) > math.abs(self.steerInput)
		then M.SteerTauPress else M.SteerTauRelease
	self.steerInput = smooth(self.steerInput, raw, tau, dt)
	if math.abs(self.steerInput) < 0.004 then self.steerInput = 0 end
	return self.steerInput
end

--[[ Vilken gångart spelaren begär. DRIV stegar upp, BROMS stegar ned,
     och ett steg ned ur halt är rygga. Spelaren väljer alltså gångart,
     aldrig ett exakt tempo — det är skillnaden mot en gaspedal, och det
     är därför hästen känns som en häst.

     INGEN AV VÄGARNA HIT ÄR ETT HÅLLET REGLAGE längre. Det var två förut:
     `intent.gaitTo` (pekytans namngivna knappar) och `intent.forward`
     (W ur halt startade skritt, S rullade ned). Båda är borta. En hjälp
     är en impuls; att hålla en knapp är inte att rida. ]]
--[[ Pinnen under `Gaits.index("halt")`. Stod som en literal här; sedan
     #233 Fas 4b kommer den ur den delade trappan, som servern läser ur
     samma modul. ]]
local RYGGA = Ridtrappa.RYGGA
function MovementController:_targetGait(intent: Types.Intent, paradFlank: boolean?): string
	local index = Gaits.index(self.loco.beddGangart or self.loco.targetGait)
	--[[ Stegar från den gångart ryttaren SENAST BAD OM, inte från den
	     hästen hunnit svara på (G02-B punkt 2). Två hjälper ska ge två steg
	     även om hästen ännu inte börjat på det första — annars äter
	     svarstiden upp hjälper, och den ska skjuta svaret i tid, inte ta
	     bort det. Spärren i `Input` är det som skiljer två hjälper från
	     hamrande; den här raden är det som gör att båda räknas. ]]
	if self.ryggar then index = RYGGA end

	--[[ HÄR LÅG DEN NAMNGIVNA GÅNGARTEN och HALT-LÅSET.

	     `intent.gaitTo` bar pekytans HALT/SKRITT/TRAV/GALOPP: en begäran om
	     en PLATS i trappan i stället för ett steg. Låset fanns för att den
	     namngivna halten annars upphävdes av samma bildrutas framåtutslag.

	     Båda är borta med panelen. Trappan stegas nu på ett enda sätt, av
	     ett enda slags händelse, från alla tre inmatningsslagen — och då
	     finns varken en plats att hoppa till eller ett utslag att låsa
	     emot. Det är en regel mindre, inte en regel flyttad. ]]

	if intent.gaitUp then index += 1 end
	if intent.gaitDown then index -= 1 end
	--[[ PARADEN ÄR EN NEDÅTGÅENDE HJÄLP (G02-B punkt 1), inte bara en
	     kvalitetsmätare. På webben är halvhalten den ridmässigt rätta
	     vägen ned och tar ett steg i gångartstrappan; här gör den
	     detsamma, vid sidan av gångartsknappen. Kanalen är en impuls, så
	     flanken räknas en gång — att hålla F ger inte en oändlig parad. ]]
	--[[ FLANKEN, inte nivån (senior re-review #87, blocker 2). Raden
	     läste `intent.parad > 0` varje bildruta, så att HÅLLA F stegade
	     ned hela trappan på tre bildrutor — precis det kommentaren ovan
	     påstod inte kunde hända. Den var osynlig så länge blocket runt
	     bara kördes när gångarten redan bytt. ]]
	if paradFlank == nil then paradFlank = (intent.parad or 0) > 0 end
	if paradFlank then index -= 1 end

	--[[ FRAMÅTAXELN VÄLJER INTE LÄNGRE GÅNGART.

	     Här stod två rader: ett framåtutslag ur halt startade skritt, och
	     ett bakåtutslag rullade ned ett steg. De gjorde spaken och W till
	     en gaspedal med gångartsbyten inbyggda, och de var skälet att
	     HALT behövde ett lås för att över huvud taget nå noll.

	     `intent.forward` finns kvar och gör fortfarande en sak: den
	     skjuter tempot INOM gångartens band, i `step()`. Att välja band
	     och att röra sig inom det är två olika beslut, och det är först
	     nu de är två. ]]

	--[[ Två tak, och det yttre går inte att förhandla bort: uthålligheten
	     kan sänka spelarens tak, men ingenting kan höja det över
	     Gaits.SPELBAR_TOPP. Utan min() här hade en felaktig eller
	     manipulerad GaitCeiling från servern öppnat fyrsprånget. ]]
	local ceilingIndex = Ridtrappa.takIndex(self.ceiling)
	--[[ GOLVET ÄR RYGGA, inte halt. Taket är oförändrat — rygga är ett
	     steg NED och kan aldrig öppna en gångart uthålligheten stängt. ]]
	index = math.clamp(index, RYGGA, ceilingIndex)
	self.ryggar = (index == RYGGA)
	--[[ Rygga har ingen egen gångartsrad: hon ryggar i halt, och allt som
	     läser gångarten — animation, ljud, kamera, serverns validering —
	     ska fortsätta läsa "halt". Det är `self.ryggar` som bär pinnen,
	     och `step()` är det enda som frågar efter den. ]]
	return Gaits.byIndex(math.max(index, 1))
end

--[[ ── RECONCILE MOT SERVERNS SVAR (#233 Fas 4b) ──────────────────────

     Allt ovanför den här raden är PREDIKTION. Klienten stegar trappan i
     samma bildruta som knappen trycks, därför att en hjälp som väntar på
     ett tur-och-retur över nätet inte känns som en hjälp — den känns som
     att spelet hänger sig. Men prediktionen är en gissning, och servern
     är facit.

     Tre fall, och bara ett av dem gör något:

       servern höll med        vanligaste fallet — ingen ändring, ingen
                               ryckighet, ingen kod som körs
       servern nekade steget   klienten står en pinne fel och dras
                               tillbaka
       servern sänkte taket    hästen rullar ned av trötthet utan att
                               ryttaren bett om det

     VERSIONEN ÄR INTE DEKOR. Nätet garanterar inte ordningen, och ett
     omkastat paket som lyds skulle dra tillbaka ryttaren till en gångart
     hon redan lämnat — en rättelse som gör fel. Gamla svar kastas.

     Den VÄNTANDE övergången måste rivas, och det är den subtila delen:
     `_vantar` bär hästens svarstid på en hjälp som ännu inte börjat
     verka. Lämnas den kvar fyrar den om en stund och sätter tillbaka
     precis det `targetGait` servern nyss nekade. Reconcilen hade då
     hållit i en halv sekund och sedan tyst upphävt sig själv. ]]
function MovementController:reconcile(gangart: string?, ryggar: boolean?, version: number?)
	if typeof(gangart) ~= "string" or not Gaits.BY_NAME[gangart] then return end
	if version ~= nil then
		if typeof(version) ~= "number" or version ~= version then return end
		if version <= (self._ridVersion or 0) then return end
		self._ridVersion = version
	end

	local loco = self.loco
	local serverIndex = Ridtrappa.index(gangart, ryggar)
	local minIndex = Ridtrappa.index(loco.beddGangart or loco.targetGait, self.ryggar)
	if serverIndex == minIndex then return end

	self.ryggar = Ridtrappa.ryggar(serverIndex)
	loco.beddGangart = gangart
	loco.targetGait = gangart
	--[[ Tempot rörs INTE här. Hästen bromsar eller ökar mot sitt nya mål
	     med gångartens egen `accel`/`retard` i `step()`, precis som vid en
	     vanlig övergång. Att skriva `loco.speed` hade varit en teleport i
	     farten, och det är den sortens ryck som gör att en rättelse känns
	     som ett fel i stället för som en häst. ]]
	self._vantar = nil
	self._ov = nil
end

function MovementController:step(intent: Types.Intent, dt: number)
	--[[ ── TIDEN MÅSTE GÅ FRAMÅT (Jules QA-fynd, #89) ─────────────────
	     En negativ eller icke-finit `dt` är en klockanomali, och bildrutan
	     hoppas över hel. Utan vakten sprack `math.clamp(steg, -takSteg,
	     takSteg)` i kurvaturens takstegsberäkning: `takSteg` blir negativt
	     vid negativ dt, och då är min > max. Uppmätt: `step(intent, -0.5)`
	     kastade "invalid argument #3 to 'clamp'" mitt i bildrutan, med
	     halva tillståndet redan skrivet.

	     `dt == 0` släpps IGENOM med flit och är mätt säker: allt rör sig
	     noll, kurvaturens tak blir noll, och tillståndet är oförändrat och
	     finit efteråt. Att hoppa över nolldeltat hade tappat bildrutans
	     hjälper och en gångartsbegäran som råkar falla där. ]]
	if not (dt >= 0) then return end
	local loco = self.loco
	local rig = self.rig
	local stats = self.stats
	local M = Config.MOVEMENT

	--[[ CUE OCH ÖVERGÅNGSTID (G02-A, PO 2026-09-05). Modellen fanns redan
	     — spelaren väljer gångart, inte tempo — men den mättes inte. Här
	     bokförs NÄR begäran ändrades och hur lång tid hästen tog på sig,
	     så telemetrin kan visa samma sak som webben. Ingen regel ändras. ]]
	loco.tid = (loco.tid or 0) + dt

	--[[ ── HJÄLPERNA I RIDNINGENS ORD (G02-B punkt 1) ────────────────
	     Axlarna översätts en gång per bildruta med den DELADE semantiken
	     i HorseCore.Hjalper, som läser talen ur RidKanon.HJALP —
	     genererad ur webbens modul. Inga tal skrivs av här.

	     Skänkeln byggs av framåtavsikten kring modellens neutralläge, på
	     samma sätt som webbens inputlager gör det: en häst rids inte med
	     släppt skänkel, så nollan i mitten är ett mittvärde och inte 0. ]]
	local hj = MovementController.semantik(intent)
	local skankel, tygel = hj.skankel, hj.tygel
	self.hjalper = hj

	--[[ ── MJUKHET OCH SPÄNNING (senior review #87, blocker 1) ────────
	     Mjukheten är handens stadga över tid: hjälpernas avvikelse från
	     sitt eget glidande medel. Spänningen läser den, och fokus läser
	     båda. Formlerna är webbens och talen ligger i RidKanon.SVAR. ]]
	self._medel = self._medel or { skankel = hj.skankel, tygel = hj.tygel,
		sits = hj.sits, styrning = hj.styrning }
	loco.mjukhet = Svar.mjukhet(loco.mjukhet or 1, self._medel, hj, dt)
	do
		local hast = {
			kanslighet = Svar.kanslighet(self.temperament, stats),
			forlatande = stats.Forlatande or 0.60,
			skygghet = stats.Skygghet or 0.20,
		}
		--[[ SADELLAGE OCH DAGSFORM ÄR KANON sedan blocker 2 — samma
		     utgångsläge som webben, ur RidKanon.START, i stället för
		     två egna neutrala element. STALLRO och UNDERLAG saknar
		     fortfarande källa och står i Svar.KONTEXT_SAKNAS; de körs
		     på sina neutrala element och fylls inte med gissningar. ]]
		local spMal = Svar.spanningMal(hj, hast, loco.mjukhet, self.rang,
			self.gangartWebb or "halt",
			{ stallro = 1, underlag = 1,
				sadellage = RidKanon.START.SADELLAGE,
				dagsform = RidKanon.START.DAGSFORM,
				utomhus = self.utomhus == true })
		--[[ Rangen växer av handen och rivs av spänningen. Läses av
		     spänningen NÄSTA bildruta, precis som på webben där raden
		     ligger sist i stepRide. ]]
		self.rang = Svar.rangSteg(self.rang, loco.mjukhet, loco.spanning or 0, dt)
		loco.spanning = Svar.spanningSteg(loco.spanning or 0, spMal, hast, dt)
	end

	--[[ ── HALVHALTEN LÄSES ALLTID (senior re-review #87, blocker 2) ──
	     Den här läsningen låg INNE i "begäran ändrades"-blocket nedan.
	     En halvhalt som inte råkade byta gångart registrerades därför
	     aldrig: ingen paradkvalitet, ingen fokuslyft, ingen `halvhalt`
	     i telemetrin. På webben är en halvhalt en hjälp i sig och läses
	     när den ges — och det är hela poängen med G02-B punkt 1.

	     Cross-platform-scenariot hittade det: mac_kenzie parerades vid
	     10,0 s och bad om halt först vid 10,23 s, och tappade då hela
	     fokuslyftet — 0,738 mot webbens 0,785. En halvhalt är inte
	     mindre välriden för att hästen redan gick i den gångart
	     ryttaren ville ha.

	     EN PARAD PER TRYCK. `paradFlank` är kanalens stigande flank, så
	     att hålla knappen inne inte blir en oändlig rad halvhalter. Det
	     var vad koden PÅSTOD att den gjorde; den läste nivån. ]]
	local paradNu = (intent.parad or 0) > RidKanon.HJALP.PARAD_TROSKEL
	local paradFlank = paradNu and not self._paradHalls
	self._paradHalls = paradNu
	if paradFlank then
		loco.paradKvalitet = Hjalper.paradKvalitet({ skankel = skankel, tygel = tygel })
		loco.paradTid = loco.tid
		loco.cue = "halvhalt"
	end

	local forraMal = loco.beddGangart or loco.targetGait
	loco.beddGangart = self:_targetGait(intent, paradFlank)
	if loco.beddGangart ~= forraMal then
		local upp = Gaits.index(loco.beddGangart) > Gaits.index(forraMal)
		loco.cue = if upp then "framåt" else "nedåt"
		loco.cueTid = loco.tid
		loco._overgangKlar = false
		--[[ FÖRLOPPET STARTAS HÄR, från det tempo hästen FAKTISKT har.
		     Att utgå från nuvarande tempo och inte från gångartens norm
		     är det som gör förloppet avbrytbart: kommer en motsatt
		     begäran mitt i, börjar nästa förlopp där hon är.

		     Längden är kanon (Config.MOVEMENT.Transition) skalad med
		     hästens egen svarsförmåga. Skalan är 1,0 för en neutral
		     häst, precis som webbens, så basvärdena betyder samma sak
		     på båda ytorna. Nedåt avgör bestämdheten: att bara hålla
		     emot ger det mjuka förloppet, S ger det korta. ]]
		local T = M.Transition
		local kraft = if intent.forward < -0.5 then 1 else 0
		local bas = if upp
			then (T[loco.beddGangart] or T.canter)
			else T.downSoft - (T.downSoft - T.downFirm) * kraft
		local svar = (0.65 + 0.70 * stats.Acceleration) * self.temperament.accelBias
		--[[ HÄSTENS SVARSTID (G02-B punkt 2). Förloppet beräknas här, ur
		     hjälpen som gavs, men STARTAR först när väntan är slut. Att
		     flytta beräkningen till svaret hade betytt att en parad mätte
		     den tygel ryttaren råkar ha en halv sekund senare i stället
		     för den hon parerade med.

		     Tydligheten är samordningen — skänkeln framför tröskeln och
		     handen i kontaktbandet — samma formel som paradens kvalitet,
		     och samma val som webben gjorde efter att marginalmåttet
		     visat sig omöjligt att göra rött genom inputlagret.

		     FOKUS RÄKNAS HÄR sedan #87:s första review och skickas som
		     hästens faktiska fokus. `or 1` nedan är bara en vakt för
		     bildrutan innan fokus fått sitt första värde. ]]
		local klarhet = Hjalper.paradKvalitet({ skankel = skankel, tygel = tygel })
		local vantan = Svar.svarstid(self.stats, Svar.kanslighet(self.temperament, stats),
			loco.fokus or 1, loco.energi or 1, klarhet)
		loco.svarstid = vantan
		self._vantar = { fran_gait = forraMal, till = loco.beddGangart,
			kvar = vantan, langd = bas / math.max(svar, 0.2) }
	end

	--[[ SVARET. Hjälpen tappas aldrig bort: när väntan är slut startar
	     förloppet, och det är först då `targetGait` byter. Övergångens
	     kanon mäter alltså fortsatt FÖRLOPPET och inte fördröjningen,
	     precis som på webben. ]]
	local vantar = self._vantar
	if vantar then
		vantar.kvar -= dt
		if vantar.kvar <= 0 then
			loco.targetGait = vantar.till
			loco.svarTid = loco.tid
			--[[ Förloppets klocka startar med rörelsen, inte med begäran. ]]
			self._ovStart = loco.tid
			self._ov = { fran = loco.speed, t = 0,
				langd = vantar.langd, fran_gait = vantar.fran_gait }
			self._vantar = nil
		end
	end
	--[[ TRE TIDER, TRE LÅSTA BETYDELSER (senior review #87, blocker 3).
	     Fältet mätte förut en tredje sak än kommentarerna påstod, på båda
	     ytorna. Nu: `svarstid` begäran → svar, `overgangstid` förloppets
	     faktiska längd, `etableringstid` begäran → gångarten ÄR den
	     beddna. Alla tre mäts; ingen räknas fram ur de andra. ]]
	--[[ Jämför mot BEDDGANGART och inte mot targetGait. Under svarstiden
	     har targetGait ännu inte bytt, så `gait == targetGait` är sant
	     redan innan hästen börjat svara — villkoret slog då till i samma
	     bildruta som cue:n föll och rapporterade etableringstid 0,000.
	     Uppmätt när provet nedan skrevs; det är precis vad provet finns
	     för. Etablerad är hon när hon går i den gångart ryttaren BAD om. ]]
	if not loco._overgangKlar and loco.cueTid
		and loco.gait == loco.beddGangart and loco.targetGait == loco.beddGangart then
		loco.etableringstid = loco.tid - loco.cueTid
		loco._overgangKlar = true
	end
	local gait = Gaits.get(loco.targetGait)

	--[[ ── Tempo ──────────────────────────────────────────────────────
	     Målet är gångartens hemtempo, med ett litet spann som ryttaren kan
	     skjuta inom. Hästen får aldrig ligga still mellan två gångarter. ]]
	--[[ RYGGNINGEN ÄR TRAPPANS NEDERSTA PINNE, och den läses härifrån.
	     Förut var den ett hållet bakåtutslag; nu är den ett läge man
	     stegat ned i och stegar upp ur.

	     `targetGait == "halt"` står kvar som VILLKOR och inte som
	     definition. Mellan en begäran och hästens svar kan pinnen vara
	     rygga medan hon fortfarande GÅR — två snabba BROMS ur skritt
	     hinner dit — och då skulle ett rent `self.ryggar` ha låtit henne
	     backa i skrittempo. Hon ryggar när hon både är ombedd att rygga
	     och faktiskt står. ]]
	local reverse = self.ryggar and loco.targetGait == "halt"
	--[[ PRESENTATIONSLAGREN FÅR SE RYGGNINGEN (#233, ryggningsljudet).

	     `reverse` är villkoret som faktiskt driver rörelsen bakåt, och
	     det är därför det och inte `self.ryggar` som speglas ut. Mellan
	     en begäran och hästens svar kan pinnen vara rygga medan hon
	     fortfarande går framåt — ljudet ska följa benen, inte begäran. ]]
	loco.ryggar = reverse
	local target = if reverse then -M.ReverseSpeed else gait.norm
	if not reverse and gait.norm > 0 then
		target += intent.forward * (gait.max - gait.norm) * 0.35
		target = math.clamp(target, gait.min, gait.max) * (0.85 + 0.30 * stats.Speed)
	end

	-- gaitUp är en impuls. Att hålla kvar hjälpen som gav galopp
	-- eller att återvända in på spåret ger aldrig ett nytt fyrsprång.
	ridbanan()
	local fri = spar and not self.faltSparrat and loco.gait == "canter" and loco.targetGait == "canter"
		and loco.beddGangart == "canter" and not self._ov and not self._vantar
		and loco.grounded and not loco.airborne and not intent.jump
		and not intent.gaitDown and not paradNu and intent.forward >= 0
		and (intent.seat or 0) <= 0.5 and (intent.rein or 0) <= 0.5
		and (loco.energi or 0) >= spar.energi
	local lage = if fri then faltLage(rig.root.Position, -rig.root.CFrame.LookVector.Z) else 0
	if loco.faltDrar and lage == 0 then self.faltSaktar = true end
	if self.faltSaktar and loco.speed < spar.byte and intent.forward <= 0 then self.faltSaktar = false end
	loco.faltDrar = lage > 0 and (loco.faltDrar == true or (lage == 2 and intent.gaitUp == true))
	loco.faltRedo = lage == 2 and not loco.faltDrar
	if loco.faltDrar then
		target = math.min(gait.max, spar.tempo)
	elseif self.faltSaktar and loco.targetGait == "canter" then
		target = math.min(target, gait.norm)
	end

	local accelScale = (0.65 + 0.70 * stats.Acceleration) * self.temperament.accelBias
	local ov = self._ov
	if ov and ov.t < ov.langd then
		--[[ UNDER FÖRLOPPET styr kurvan, inte approach(). Mjukstegskurvan
		     u²(3−2u) startar och slutar med noll lutning, vilket ger en
		     övergång utan ryck i någon ände och utan platå på mitten.
		     Samma kurva och samma längd som webben. ]]
		ov.t += dt
		local u = math.clamp(ov.t / ov.langd, 0, 1)
		local mjuk = u * u * (3 - 2 * u)
		loco.speed = ov.fran + (target - ov.fran) * mjuk
		if u >= 1 then
			--[[ KLOCKAD, inte avläst ur ov.langd: läses längden ur planen
			     kan provet inte upptäcka att kurvan slutar någon
			     annanstans än den skulle. ]]
			loco.overgangstid = loco.tid - (self._ovStart or loco.tid)
			self._ov = nil
		end
	else
		self._ov = nil
		local up = gait.accel * accelScale
		local down = gait.retard * accelScale
		if intent.forward < -0.5 then
			down += M.BrakeExtra
		end
		loco.speed = approach(loco.speed, target, up, down, dt)
	end

	--[[ ── Sväng ──────────────────────────────────────────────────────
	     Kurvaturen är det spelaren styr: hur snävt hästen böjer sig, i
	     1/meter. Gångartens turn-faktor sätter taket — en häst i fyrsprång
	     böjer sig inte som en häst i skritt — och vridhastigheten faller
	     ut som kurvatur × tempo. Radien blir därmed 1/kurvatur oavsett
	     fart, alltså vidare bågar i högre gångart utan att någon motkraft
	     behöver räknas fram.

	     Kurvaturen tar tag snabbare än den släpper: att lägga sig i en
	     båge går fortare än att räta upp sig ur den, både i verkligheten
	     och i känslan. ]]
	local speedAbs = math.abs(loco.speed)
	local steer = self:_steer(intent.steer, dt)
	--[[ SVÄNGKÄNSLAN FÖLJER DEN FAKTISKA GÅNGARTEN, inte den begärda.

	     Taket och trögheten togs förut ur Gaits.get(loco.targetGait),
	     alltså ur den gångart ryttaren just BAD om. Då bytte svängkänslan
	     i samma bildruta som cue:n föll, medan webben behåller den gamla
	     gångartens sväng ända till 55 %-punkten — hela poängen med att
	     etiketten byter en bit in i förloppet är att hästen inte ÄR i
	     travet förrän hon är det.

	     loco.gait sätts längre ned i step(), så värdet här är förra
	     bildrutans. Webben har exakt samma förhållande: GANGSVANG läses i
	     stegaRitt() innan stepRide() uppdaterar gångarten. ]]
	local svangGait = Gaits.get(loco.gait)
	local kappaCeiling = M.CurvatureMax * svangGait.turn * (0.70 + 0.60 * stats.Agility)
	--[[ ── SVÄNGENS TECKEN ──────────────────────────────────────────

	     `heading = atan2(Look.X, Look.Z)` är en VÄNSTERHÄNT bäring: ökar
	     kursen vrids blicken från +Z mot +X, och det är åt ryttarens
	     VÄNSTER. En positiv styrning är tangent D, alltså höger.

	     Tecknet vänds därför här, vid källan, så att kurvaturen,
	     vridtakten OCH kroppens lutning vänder tillsammans. Vänds det
	     längre ned — på kursintegrationen — svänger hästen rätt men lägger
	     sig åt fel håll i bågen.

	     `hj.styrning` rörs inte: den är ryttarens hjälp och ska fortsätta
	     betyda höger för D, så att `bojSida` och vikten säger samma sak
	     som hästen gör. ]]
	local kappaWanted = -steer * kappaCeiling
	--[[ ── HÄSTEN FALLER IN (G02-B punkt 2) ───────────────────────────
	     Den enda plats där hästens tillstånd ändrar VAR hon hamnar och
	     inte bara vad hon får för betyg. En häst som tappat balansen i en
	     sväng faller in på inre skuldran: bågen blir snävare än ryttaren
	     bad om.

	     Taket ligger på BEGÄRAN och inte på den integrerade kurvaturen,
	     så CurvatureRateTime och kurvaturens tröghet gäller oförändrat —
	     infallet kan inte göra styrningen ryckig, det flyttar var bågen
	     hamnar. Noll på rakt spår och noll i balans. Identiskt med
	     webbens, och avstängbart med SVAR.INFALL_MAX = 0. ]]
	local bojkrav = math.min(1, math.abs(hj.styrning) / RidKanon.HJALP.STYR_FULLT)
	kappaWanted *= 1 + Svar.infall(loco.balans or 1, bojkrav)
	if loco.speed < -0.05 then
		kappaWanted = -kappaWanted                    -- backar man styr man spegelvänt
	end
	--[[ Gångartens egen tröghet i svängen (G02-A.1 P3). Talet ligger i
	     Gaits.svangTau och speglar RID_KANON.SVANGTAU på webben.
	     Skritten rättar sig kvickast, galoppen lägger sig i bågen
	     långsammare och känns därför vidare. ]]
	local kappaTau = (if math.abs(kappaWanted) > math.abs(self.curvature)
		then M.CurvatureTauPress else M.CurvatureTauRelease) * (svangGait.svangTau or 1)
	--[[ Bågen måste ur kroppen innan den läggs åt andra hållet
	     (G02-A.1 P4). Samma regel och samma tal som webben: kurvaturen
	     får inte ändras fortare än gångartens kurvaturtak delat med
	     CurvatureRateTime. En vanlig insvängning ligger under taket. ]]
	local nyKappa = smooth(self.curvature, kappaWanted, kappaTau, dt)
	local takSteg = (kappaCeiling / M.CurvatureRateTime) * dt
	local steg = math.clamp(nyKappa - self.curvature, -takSteg, takSteg)
	self.curvature += steg
	if math.abs(self.curvature) < 0.0015 then self.curvature = 0 end
	loco.turnRate = self.curvature * loco.speed
	--[[ Vändning på stället läggs till där farten är låg. Utan den kan en
	     stående häst inte vrida sig alls, eftersom omega är kurvatur
	     gånger tempo — och tillståndsmaskinen har ett eget läge för just
	     att vända på stället. Termen tonas ut linjärt och är helt borta
	     när hästen går, så den kan aldrig ge en pivot under ritt. ]]
	if speedAbs < M.TurnInPlaceBelow then
		local andel = 1 - speedAbs / M.TurnInPlaceBelow
		loco.turnRate -= steer * M.TurnInPlaceRate
			* (0.70 + 0.60 * stats.Agility) * andel
	end
	loco.heading = (loco.heading + loco.turnRate * dt) % (2 * math.pi)

	--[[ ── HÄSTENS SVAR: BALANS OCH ENERGI (G02-B punkt 2) ────────────
	     Balansen läser yttertygelstödet ur hjälpsemantiken, svängens
	     fartkrav ur samma centripetaluttryck som webben (v²/r) och
	     övergången ur att ett förlopp pågår. SPÄNNINGSTERMEN FINNS sedan
	     #87:s första review och skickas som hästens faktiska spänning.

	     Energin räknas per gångart och sekund ur samma tabell som webben,
	     översatt via RidKanon.MOTSVARIGHET så att tabellen slipper finnas
	     i två nyckelrymder.

	     ENERGIN ÄR SERVERNS (senior re-review #87). Det här är klientens
	     prediktion mellan synkarna, med samma kanon; `setEnergi()` rättar
	     den när StaminaSync kommer. `loco.stamina` är presentationen i
	     0–MaxStamina, inte ett eget tillstånd. ]]
	do
		local S = RidKanon.SVAR
		local radie = if math.abs(self.curvature) > 0.002
			then 1 / math.abs(self.curvature) else math.huge
		local fartkrav = 0
		if speedAbs > 0.5 and radie < 40 then
			fartkrav = math.clamp(((speedAbs * speedAbs) / math.max(radie, 1) - 3.0) / 9.0, 0, 1)
		end
		--[[ FOKUS: handens stadga, lugnet, utomhus och den lästa
		     halvhalten. Paradlyftet ligger i `loco.paradKvalitet` den
		     bildruta paraden lästes. ]]
		local paradLyft = if loco.paradTid == loco.tid then (loco.paradKvalitet or 0) else 0
		local fMal = Svar.fokusMal(loco.mjukhet or 1, loco.spanning or 0,
			self.utomhus == true, paradLyft, self.stats)
		loco.fokus = (loco.fokus or 0.70)
			+ (fMal - (loco.fokus or 0.70)) * math.clamp(dt / S.FOKUS_TAU, 0, 1)
		if paradLyft > 0 then
			loco.fokus = math.clamp(math.max(loco.fokus,
				loco.fokus + S.FOKUS_PARAD * Svar.profil(self.stats).fokus
					* paradLyft * 0.55), 0, 1)
		end
		local bMal = Svar.balansMal(self.stats, stats.Agility or 0.5, bojkrav,
			hj.ytterstod, fartkrav, self._ov ~= nil, loco.spanning or 0, hj.sits,
			--[[ #273 T4: i grundridningen är yttertygel och sits inte
			     ett krav — pekytan har inget reglage för någon av dem. ]]
			S.HJALP_KRAV)
		local bTau = if bMal < (loco.balans or 1) then S.BALANS_TAU_NER else S.BALANS_TAU_UPP
		loco.balans = smooth(loco.balans or 1, bMal, bTau, dt)

		local webbGangart = self.gangartWebb or "halt"
		for w, r in RidKanon.MOTSVARIGHET do
			if r == loco.gait then webbGangart = w end
		end
		self.gangartWebb = webbGangart
		--[[ PREDIKTION mellan serverns synkar, med samma kanon som
		     servern räknar med. Rättas av setEnergi(). ]]
		loco.energi = math.clamp((loco.energi or 1)
			+ Svar.energiTakt(webbGangart, loco.spanning or 0, self.stats) * dt, 0, 1)
		--[[ `stamina` är energins PRESENTATION i 0–MaxStamina, inte ett
		     eget tillstånd. Servern skriver samma tal på modellen. ]]
		loco.stamina = loco.energi * (stats.MaxStamina or 100)
	end

	--[[ ── Lutning ─────────────────────────────────────────────────────
	     Proportionell mot svängkraften, alltså turnRate × fart. Klampad så
	     att den aldrig ser ut som en motorcykel. ]]
	local leanTarget = math.clamp(loco.turnRate * speedAbs * M.LeanGain, -M.LeanMax, M.LeanMax)
	loco.lean = smooth(loco.lean, leanTarget, M.LeanTau, dt)

	--[[ ── Mark ────────────────────────────────────────────────────────
	     En strålkastning per bildruta och häst, inte fyra. Normalen jämnas
	     ut hårt: utan det skakar kroppen på varje liten terrängkant. ]]
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = { rig.model }
	local hit = workspace:Raycast(rig.root.Position, Vector3.new(0, -M.ProbeDepth, 0), params)

	loco.grounded = hit ~= nil
	local normal = if hit then hit.Normal else Vector3.yAxis
	loco.slope = loco.slope:Lerp(normal, 1 - math.exp(-dt / M.SlopeTau))

	local forwardVector = Vector3.new(math.sin(loco.heading), 0, math.cos(loco.heading))
	local grade = -loco.slope:Dot(forwardVector)
	self.slopePitch = smooth(self.slopePitch, grade * M.SlopeAlign, M.SlopeTau, dt)

	--[[ ── Hopp ───────────────────────────────────────────────────────
	     Kräver fart och mark, och har nedkylning. Ingen luftdubbelhopp. ]]
	local hum = rig.humanoid
	local jumpFired = false
	self.jumpReady = math.max(0, self.jumpReady - dt)
	if intent.jump and hum and loco.grounded and self.jumpReady <= 0
		and speedAbs >= M.JumpMinSpeed then
		hum.Jump = true
		self.jumpReady = M.JumpCooldown
		jumpFired = true
	end

	loco.airborne = if hum then
		hum:GetState() == Enum.HumanoidStateType.Freefall
			or hum:GetState() == Enum.HumanoidStateType.Jumping
		else false

	--[[ ── Tillstånd och fas ──────────────────────────────────────────── ]]
	--[[ Den FAKTISKA gångarten räknas här och skickas IN i maskinen, i
	     stället för att skrivas över efteråt. Skillnaden är inte kosmetisk:
	     maskinens tillstånd (och därmed animationen, som väljs ur
	     loco.state) byggde annars på sin egen fartbaserade gångart medan
	     loco.gait redan följde förloppet. Två sanningar i samma bildruta.

	     Etiketten byter en bit in i förloppet — hästen är på väg in i
	     travet en stund innan travet syns. Samma regel som webben. ]]
	--[[ RYGGNINGEN ÄR HALT, och etiketten ska säga det.

	     `StateMachine` räknar annars gångarten ur
	     `Gaits.forSpeed(math.abs(input.speed), …)`, och beloppet gör
	     −1,10 m/s till 1,10 — mitt i skrittbandet. Hon fick etiketten
	     "walk" medan hon backade.

	     Det var inte kosmetik. `init.client` sänder
	     `StateSync(loco.gait, loco.speed)`, och `HorseService.onStateSync`
	     tar negativt tempo ENDAST i halt. Paret på tråden var
	     `("walk", −1,10)`, och servern förkastade varje synk under hela
	     ryggningen — de replikerade `Gait` och `Speed` frös på det som
	     gällde innan hon började backa. Serverns kommentar säger att
	     klienten backar med `targetGait == "halt"`; det gör den, men det
	     är `loco.gait` som ligger på tråden.

	     Kanalen som rättar det finns redan och är den här: gångarten
	     kommer UTIFRÅN när anroparen vet den bättre än tempot gör.
	     Ryggningen är samma slags fall som förloppet. `Gaits.ORDER` är
	     orörd och inget index har flyttats — rygga är fortfarande en
	     pinne i `MovementController`, inte en rad i tabellen.

	     `reverse` är samma villkor som tempot räknades på ovan, och inte
	     `self.ryggar` ensamt: mellan begäran och hästens svar kan pinnen
	     vara rygga medan hon fortfarande GÅR, och då är hon inte i halt. ]]
	local faktiskGangart = nil
	if reverse then
		faktiskGangart = "halt"
	elseif self._ov then
		local u = math.clamp(self._ov.t / self._ov.langd, 0, 1)
		faktiskGangart = if u >= M.Transition.switchAt
			then loco.targetGait
			else self._ov.fran_gait
	end
	loco.state = self.machine:step({
		speed = loco.speed,
		turnRate = loco.turnRate,
		airborne = loco.airborne,
		braking = intent.forward < -0.5,
		jumpFired = jumpFired,
		gait = faktiskGangart,
	}, dt)
	loco.seatAxis = intent.seat or 0
	local forraGangart = loco.gait
	loco.gait = self.machine.gait
	MovementController._varvOchLedande(loco, rig.root.Position,
		rig.root.CFrame.LookVector, forraGangart)

	--[[ ── Fasen följer MARKEN ────────────────────────────────────────
	     Förut drevs fasen av beatRate × dt, alltså av den fart vi BEGÄRT.
	     Nu mäts hur långt hästen faktiskt kom sedan förra bildrutan, och
	     fasen är den sträckan delad med gångartens cykellängd. Krockar
	     hästen med något eller bromsas av terrängen slutar hovarna att
	     trampa i luften, och stillastående häst går inte på stället.

	     Rootens läge är i studs; cykellängden i meter. ]]
	local pos = rig.root.Position
	local moved = if self.lastPos then (pos - self.lastPos).Magnitude else 0
	self.lastPos = pos
	--[[ #264: ETT HOPP ÄR INGEN RÖRELSE. En teleport, ett återinsteg eller
	     en nätverkskorrigering flyttar roten fler meter än hon kan gå på en
	     bildruta. Stegades fasen med det blev det en salva hovslag och ben
	     som slog runt. Tre meter per bildruta är omöjligt i galopp även
	     vid 5 bildrutor/s (5,6 m/s × 0,2 s = 1,1 m). ]]
	if moved > 3 * Config.STUDS_PER_METRE then moved = 0 end
	--[[ RYGGNINGEN HAR EN EGEN CYKEL (#233, ryggningsljudet).

	     `Gaits.cycleLength("halt")` är 0, så fasen slutade växa så fort
	     hon backade — och en fas som står stilla ger inga hovslag hur
	     ljudlagret än räknar. Det var den ena av tystnadens två orsaker;
	     den andra satt i `SoundController`.

	     `moved` är en längd UTAN tecken, precis som kommentaren vid
	     `Config.STATE_ANIMATION` säger. Det är rätt här: fasen ska växa
	     med tillryggalagd sträcka oavsett riktning. Det är just därför
	     `BackUp`-klippet går på klockan och inte på fasen — men ljudet
	     ska följa marken, och då behöver fasen ticka. ]]
	loco.fyrsprang = loco.faltDrar == true and loco.gait == "canter"
		and loco.grounded and not loco.airborne and loco.speed >= spar.byte
	local cycle = if loco.fyrsprang then spar.cykel elseif loco.ryggar then Config.RYGGNING.CycleLength
		else Gaits.cycleLength(loco.gait)
	if cycle > 0 then
		local steg = (moved / Config.STUDS_PER_METRE) / cycle
		loco.phase = (loco.phase + steg) % 1
		--[[ #264 GAIT_UGNETA_REVIEW_R1: samma framsteg LÖPANDE, utan
		     modulo. Ljudet läste förut bara `phase` och räknade tillbaka
		     med en modulo-differens — en bildruta som gick över en hel
		     cykel tappade då hela cykelns slag (mätt i bänken: 0,1 till
		     1,2 gav noll slag i stället för två). En ägare, två vyer. ]]
		loco.fasLopande = (loco.fasLopande or loco.phase) + steg
	end

	--[[ ── Ut i världen ───────────────────────────────────────────────
	     VRIDNINGEN HAR EN ÄGARE, OCH DET ÄR DEN HÄR RADEN.

	     `HorseService` sätter `AutoRotate = false` med motiveringen att
	     spelet äger vridningen. Den här modulen räknade fram `loco.heading`
	     och lämnade sedan över till en AutoRotate som inte fanns — så bara
	     vändning på stället vred faktiskt riggen. Under ritt kunde
	     rörelsevektorn böja av medan hästen fortsatte peka rakt fram: en
	     häst som åker i sidled genom svängen.

	     Nu skrivs kursen på roten varje bildruta, i alla lägen. Positionen
	     lämnas orörd — `Humanoid:Move` sköter förflyttningen, fysiken sköter
	     höjden — och roten hålls upprätt: kroppens lutning och sluttningens
	     pitch ligger i `rootJoint.C0`, inte här. Skriver man dem på samma
	     ställe går den ena inte att trimma utan att den andra ändras.

	     `loco.heading` är redan utjämnad genom kurvaturens tidskonstanter,
	     så det finns ingen snärt att dämpa här. Att i stället slå på
	     AutoRotate igen vore att lämna vridtakten till Roblox, och det är
	     precis den fordonskänsla gaten ska bort ifrån. ]]
	--[[ ── KURSEN SKRIVS SOM BLICKRIKTNING ────────────────────────────

	     Rad 106 DEFINIERAR kursen ur blickriktningen:
	         heading = atan2(LookVector.X, LookVector.Z)
	     och därmed är `(sin heading, 0, cos heading)` exakt `LookVector`.
	     `forwardVector` ovan följer den definitionen.

	     Den här raden gjorde det INTE. `CFrame.Angles(0, h, 0)` har
	     `LookVector = (-sin h, 0, -cos h)`, alltså rakt motsatt den kurs
	     som just räknats fram — och från den bildrutan var de två oense
	     för alltid. Mätt i Studio: ekipaget färdades med svansen före,
	     ridd (ryttarens LookVector -1,00 mot färdriktningen), ledd och
	     driven. Riggen var oskyldig: `HastRigg` bygger hals, huvud och man
	     på lokalt -Z och svansen på +Z, alltså Roblox egen konvention.

	     `CFrame.lookAt` skriver blickriktningen DIREKT i stället för via
	     en vinkel vars teckenkonvention går att missa. Positionen lämnas
	     orörd — `Humanoid:Move` sköter förflyttningen — och uppvektorn är
	     lodrät, så kroppens lutning ligger kvar i `rootJoint.C0` precis
	     som förut. ]]
	local root = rig.root
	root.CFrame = CFrame.lookAt(root.CFrame.Position,
		root.CFrame.Position + forwardVector, Vector3.yAxis)

	if hum then
		--[[ Vändning på stället: farten noll, men kursen ändras ändå av
		     raden ovan. Golvet på 0,35 studs/s som fanns förut gav en
		     synlig sidledsglidning i alla stillastående lägen. ]]
		local studs = Config.toStuds(math.abs(loco.speed))
		local turningInPlace = math.abs(loco.turnRate) > 0.05 and studs < 0.35
		hum.WalkSpeed = if turningInPlace then 0 else studs
		local dir = if loco.speed < -0.05 then -forwardVector else forwardVector
		hum:Move(dir, false)
	end

	RigAdapter.setBodyTilt(rig, loco.lean, self.slopePitch)
end

function MovementController:setCeiling(gait: string)
	self.ceiling = gait
end

--[[ Serverns energi. Klienten predikterar mellan synkarna med samma
     kanon; det här är rättelsen som gör att de två inte kan glida isär.
     Att det är en SETTER och inte ett eget tillstånd är hela poängen med
     blocker 3: en sanning, med prediktion. ]]
function MovementController:setEnergi(energi: number)
	self.loco.energi = math.clamp(energi, 0, 1)
end

function MovementController:release()
	self.faltSaktar = false
	self.loco.faltDrar, self.loco.fyrsprang, self.loco.faltRedo = false, false, false
	self.steerInput = 0
	self.curvature = 0
	--[[ Pinnen får inte överleva ritten: nästa uppsittning ska inte börja
	     med en häst som backar utan att någon bett om det. ]]
	self.ryggar = false
	self._ov = nil
	self.lastPos = nil
	local hum = self.rig.humanoid
	if hum then
		hum.WalkSpeed = 0
		hum:Move(Vector3.zero, false)
	end
	RigAdapter.setBodyTilt(self.rig, 0, 0)
end

return MovementController
