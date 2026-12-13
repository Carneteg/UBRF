--!strict
--[[
	Hovljud och hästljud.

	Hovarna slår i takt med gångarten, inte med en timer: fasen kommer från
	rörelsemodulen, som räknar den ur farten. Det gör att ljudet stämmer med
	benen även när animationen sträcks eller hästen bromsar.

	Underlaget läses av med samma strålkastning som marken redan gör, och
	byter ljudmapp. Saknas ett ljud spelas inget — tystnad är bättre än fel
	ljud, och ett saknat ljud får aldrig stoppa något.
]]

local Core = require(game:GetService("ReplicatedStorage").HorseCore)
local Types = require(game:GetService("ReplicatedStorage").HorseCore.Types)
local Config = Core.Config
local Gangfas = Core.Gangfas

local SoundController = {}
SoundController.__index = SoundController

--[[ Ljud-id:n sätts som attribut på en Configuration som heter Sounds i
     hästmodellen, med namn som Hoof_Grass, Hoof_Stone, Snort, Neigh. ]]
local SURFACES = {
	[Enum.Material.Grass] = "Grass", [Enum.Material.LeafyGrass] = "Grass",
	[Enum.Material.Ground] = "Dirt", [Enum.Material.Mud] = "Dirt",
	[Enum.Material.Sand] = "Sand", [Enum.Material.Sandstone] = "Sand",
	[Enum.Material.Wood] = "Wood", [Enum.Material.WoodPlanks] = "Wood",
	[Enum.Material.Asphalt] = "Asphalt", [Enum.Material.Concrete] = "Concrete", [Enum.Material.Slate] = "Stone",
	[Enum.Material.Cobblestone] = "Stone", [Enum.Material.Rock] = "Stone",
}

function SoundController.new(rig: Types.Rig, stats: { [string]: any })
	local self = setmetatable({}, SoundController)
	self.rig = rig
	self.stats = stats
	self.temperament = Config.TEMPERAMENTS[stats.Temperament] or Config.TEMPERAMENTS.Calm
	self.config = rig.model:FindFirstChild("Sounds")
	self.lastPhase = 0
	--[[ Slagräknarens minne. `monster = nil` betyder "ingen takt igång",
	     alltså seedas nästa rörelse utan att fyra ett slag. `lopande` är
	     läget i cykler + fas sedan seedningen. ]]
	self.monster = nil :: string?
	self.lopande = 0
	self.surface = "Dirt"
	self.kanal = 0
	self.serie = 0
	self.stangd = false
	local filter = RaycastParams.new()
	filter.FilterType = Enum.RaycastFilterType.Exclude
	filter.FilterDescendantsInstances = { rig.model }
	self.filter = filter
	self.nextVocal = os.clock() + 12
	self.pool = {} :: { [string]: Sound }
	return self
end

local reserv = { Fiber="Sand", Asphalt="Stone", Concrete="Stone" } :: { [string]: string }

local function ljudId(config: Instance?, key: string): string?
	local eget = Config.attr(config, key, "")
	local id = if eget ~= "" then eget else Config.HOVLJUD[key]
	if type(id) ~= "string" then return nil end
	return string.match(id, "^([1-9]%d*)$") or string.match(id, "^rbxassetid://([1-9]%d*)$")
end

function SoundController:_sound(key: string, kanal: number?): Sound?
	local plats = if kanal then key .. tostring(kanal) else key
	if self.pool[plats] then return self.pool[plats] end
	local id = ljudId(self.config, key)
	if not id then return nil end
	local s = Instance.new("Sound")
	s.Name = key
	s.SoundId = "rbxassetid://" .. id
	s.RollOffMaxDistance = 120
	s.RollOffMode = Enum.RollOffMode.InverseTapered
	s.Parent = self.rig.root
	self.pool[plats] = s
	return s
end

function SoundController:_yta(): string
	local hit = workspace:Raycast(self.rig.root.Position, Vector3.new(0,-8,0), self.filter)
	if not hit then return "Dirt" end
	local del = hit.Instance
	local plats = del and del:GetAttribute("PlatsId")
	-- Båda ytorna använder Roblox-materialet Sand men spelets
	-- ridhus har fiber enligt ytaForRitt i src/site.js.
	if plats == "ridhus_bana" or plats == "ridhus_dressyr" then return "Fiber" end
	return SURFACES[hit.Material] or "Dirt"
end

function SoundController:_hoof(tung: boolean, vantan: number)
	-- Fyra överlappande röster per underlag räcker för en hel cykel.
	-- Ett tätt diagonalpar i trav har redan slagits samman av Gangfas.
	self.kanal = self.kanal % 4 + 1
	local yta = self.surface
	local alt = reserv[yta]
	local s = self:_sound("Hoof_" .. yta, self.kanal)
		or (alt and self:_sound("Hoof_" .. alt, self.kanal))
		or (yta ~= "Dirt" and self:_sound("Hoof_Dirt", self.kanal))
	if not s then return end
	local serie = self.serie
	local function spela()
		if self.stangd or serie ~= self.serie or not s.Parent then return end
		s.PlaybackSpeed = 0.92 + math.random() * 0.16
		-- Exporten förstärker webbens torra signal fyra gånger.
		s.Volume = (if tung then Core.RidKanon.HOV_BETONING else 1) / 4
		s.TimePosition = 0
		s:Play()
	end
	if vantan > 0 then task.delay(vantan, spela) else spela() end
end

function SoundController:step(loco: Types.Locomotion, dt: number)
	if self.stangd then return end
	--[[ Ett hovslag varje gång fasen passerar en delning. Antalet delningar
	     är gångartens takt: skritt fyra, trav två, galopp tre, fyrsprång fyra. ]]
	--[[ RYGGNINGEN HAR EN EGEN TAKT (#233).

	     `Gaits.get("halt").steps` är 0, och hon ryggar i halt — så den
	     här raden hoppade över slaget och ryggningen var tyst. Det var
	     den ena av tystnadens två orsaker; den andra var att fasen inte
	     växte, och den sitter i `MovementController`.

	     TVÅ SLAG, inte fyra: ryggningen är en tvåtaktig diagonal gångart.
	     Talet står i `Config.RYGGNING` tillsammans med cykellängden, så
	     att takt och steglängd inte kan glida isär — de är två halvor av
	     samma kadens och hör ihop på ett ställe.

	     `loco.ryggar` speglar den `reverse` som driver rörelsen, alltså
	     samma sanning som benen. Ingen egen gångartsstate här. ]]
	--[[ ── SLAGEN KOMMER UR BENFÖLJDEN (#264 GAIT_READABILITY_AND_UGNETA) ──

	     Förut delades fasen jämnt i `steps` delar: `floor(phase × steps)`.
	     Det gav galoppen tre LIKA långa slag — men galopp är tre slag och
	     en paus — och ljudet hade ingen koppling till vilka ben som
	     faktiskt sattes i. Nu läser ljudet samma rad i `RidKanon.GANGFAS`
	     som benen, med samma fas: ett slag hörs när en isättning passeras,
	     och ett diagonalpar är ETT slag.

	     Läget bärs som ett LÖPANDE tal (cykler + fas), så att flera slag i
	     en lång bildruta räknas i ordning och en faswrap inte tappar något.

	     ── TAKTBYTET FÅR INTE GE ETT EXTRA SLAG (oförändrat krav) ───────

	     Byter raden — halt ↔ rygga ↔ skritt ↔ trav ↔ galopp, eller
	     galoppens sida — SEEDAS läget om utan att fyra. Det gör övergången
	     ren i båda riktningarna: inga dubbla eller kvarhängande steg. ]]
	local namn = Gangfas.monsterNamn(if loco.fyrsprang then "gallop" else loco.gait, loco.lead, loco.ryggar)
	local monster = Gangfas.monster(namn)
	local rullar = monster ~= nil and loco.grounded and not loco.airborne
	if not rullar or monster == nil then
		--[[ Tystnad nollar minnet. Annars ligger ett gammalt läge kvar och
		     kan fyra på första bildrutan hon börjar röra sig igen — ett
		     kvarhängande steg ur förra rörelsen. ]]
		if self.monster then self.serie += 1 end
		self.monster = nil
		self.forraLopande = loco.fasLopande
	else
		--[[ #264 GAIT_UGNETA_REVIEW_R1: läget kommer LÖPANDE från rörelsens
		     enda ägare (`fasLopande`). Utan det — en äldre rigg — faller
		     läsningen tillbaka på modulo-differensen, som bara kan se
		     mindre än en cykel per bildruta. ]]
		local lopandeNu = loco.fasLopande
		local steg = if lopandeNu ~= nil and self.forraLopande ~= nil
			then lopandeNu - self.forraLopande
			else (loco.phase - self.lastPhase) % 1
		self.forraLopande = lopandeNu
		if self.monster ~= namn or steg < 0 or steg > Gangfas.MAX_CYKLER then
			--[[ Ny rad — eller ett läge som gått bakåt eller hoppat längre än
			     en häst hinner på en bildruta (återställning, teleport):
			     seed, inget slag. Ingen obegränsad eftersläpning spelas upp. ]]
			self.serie += 1
			self.monster = namn
			self.lopande = loco.phase
		else
			local fran = self.lopande
			local till = fran + steg
			self.lopande = till
			local slag = Gangfas.passerade(monster, fran, till)
			if #slag > 0 then
				self.surface = self:_yta()
				for _, kontakt in ipairs(slag) do
					-- Om flera isättningar hamnar i samma bildruta ska
					-- de inte låta som ett enda slag. Håll kön kort.
					local tid = math.clamp(dt, 0, 0.1) * (kontakt.lage - slag[1].lage) / steg
					self:_hoof(monster.takt == 3 and kontakt.fas == 0, tid)
				end
			end
			--[[ Talet hålls litet; bara skillnaden mellan två lägen räknas. ]]
			if self.lopande > 1e6 then self.lopande = self.lopande % 1 end
		end
	end
	self.lastPhase = loco.phase

	--[[ Läten kommer sällan och aldrig i rad. En häst som gnäggar var femte
	     sekund blir outhärdlig efter en minut. ]]
	if os.clock() > self.nextVocal then
		local key = if math.abs(loco.speed) > 5 then "Snort" else "Breath"
		local sound = self:_sound(key)
		if sound then sound:Play() end
		self.nextVocal = os.clock() + (14 + math.random() * 16) / self.temperament.soundRate
	end
end

function SoundController:release()
	self.stangd = true
	for _, sound in self.pool do
		sound:Stop()
		sound:Destroy()
	end
	table.clear(self.pool)
end

return SoundController
