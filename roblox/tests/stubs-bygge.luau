--[[ __MATERIAL injiceras har av build.py ]]
local __MATERIAL = {}

--[[ Ett strikt enum: svarar bara pa namn som finns i listan, och kastar
	annars. __MATERIAL injiceras av roblox/tests/build.py ur
	roblox/tests/roblox-material.txt.

	Forsta versionen svarade pa ALLT, och da passerade
	materialnamnet CorrugatedMetal — som inte finns i Roblox — hela sviten och
	sprack forst nar en manniska korde bygget i Studio. En stubb som sager ja
	till allt provar ingenting. ]]
local function __striktEnum(vad, tillatna)
	--[[ Tom lista betyder att filen INTE byggdes via build.py, alltsa att
		injektionen uteblev. Utan den har vakten sag det ut som att VARJE
		material var ogiltigt, och felmeddelandet pekade at helt fel hall. ]]
	assert(#tillatna > 0,
		"__MATERIAL ar tom: bygg specen med roblox/tests/build.py, eller kor "
		.. "paketet med tools/kor-paket.py")
	local m = {}
	for _, n in ipairs(tillatna) do m[n] = n end
	return setmetatable({}, { __index = function(_, k)
		if m[k] then return k end
		error(("%s is not a valid member of \"Enum.%s\" — se roblox/tests/roblox-material.txt")
			:format(tostring(k), vad), 2)
	end })
end

--!nostrict
--[[
	Roblox-stubbar för att FAKTISKT KÖRA byggskriptet utanför Studio.

	Review 02: *"Compilation plus pure-Luau geometry tests are not sufficient
	proof that the generated environment actually builds correctly in Roblox."*
	Det är sant. Den här filen gör skillnaden mellan "koden kompilerar" och
	"koden kör och producerar de här delarna med de här måtten".

	Den ersätter INTE Studio. Den kan inte säga något om utseende, ljus,
	material, prestanda eller om något ser rätt ut — bara att skriptet kör utan
	fel och att delarna hamnar där de ska. Skärmdumparna Review 02 kräver
	kommer bara ur Studio.

	Skillnaden mot stubs.luau: den här behöver riktig CFrame-translation, för
	BuildKit lägger varje del som `base * CFrame.new(x, y, z)`. Rörelsebänkens
	CFrame bär bara vinklar vidare och skulle lägga alla delar i origo.
	Rotationen är begränsad till yaw, vilket är allt byggnaderna använder.
]]

local function vec(x, y, z)
	local v = { X = x or 0, Y = y or 0, Z = z or 0 }
	local mt = {}
	mt.__index = mt
	mt.__add = function(a, b) return vec(a.X + b.X, a.Y + b.Y, a.Z + b.Z) end
	mt.__sub = function(a, b) return vec(a.X - b.X, a.Y - b.Y, a.Z - b.Z) end
	mt.__mul = function(a, b)
		if type(b) == "number" then return vec(a.X * b, a.Y * b, a.Z * b) end
		return vec(a.X * b.X, a.Y * b.Y, a.Z * b.Z)
	end
	mt.__unm = function(a) return vec(-a.X, -a.Y, -a.Z) end
	--[[ Magnitude och Unit tillkom med UgnetaGestalt, som räknar ut var hon
	     står genom att mäta MELLAN två byggda delar. Samma implementation
	     som i tests/stubs.luau; utan dem hade provet mätt stubben i stället
	     för placeringen. ]]
	mt.Magnitude = nil
	local index = mt.__index
	mt.__index = function(t, k)
		if k == "Magnitude" then
			return math.sqrt(t.X * t.X + t.Y * t.Y + t.Z * t.Z)
		elseif k == "Unit" then
			local m = math.sqrt(t.X * t.X + t.Y * t.Y + t.Z * t.Z)
			if m < 1e-9 then return vec(0, 0, 0) end
			return vec(t.X / m, t.Y / m, t.Z / m)
		end
		return rawget(index, k)
	end
	return setmetatable(v, mt)
end
Vector3 = { new = vec, zero = vec(0, 0, 0), yAxis = vec(0, 1, 0) }

Color3 = {
	fromRGB = function(r, g, b)
		return { R = (r or 0) / 255, G = (g or 0) / 255, B = (b or 0) / 255 }
	end,
	new = function(r, g, b) return { R = r or 0, G = g or 0, B = b or 0 } end,
}

local function cframe(pos, yaw, look)
	local c = { Position = pos or vec(), Yaw = yaw or 0 }
	--[[ BLICKRIKTNINGEN, med Roblox tecken. Det stod `(sin, 0, cos)` har,
	     alltsa MOTSATT riktning mot vad en riktig CFrame ger: for R_y(th)
	     ar LookVector = (-sin th, 0, -cos th), eftersom den ar minus tredje
	     kolumnen. Tillsammans med ett `lookAt` som kastade bort malpunkten
	     gjorde det spawnens riktning omatbar i bankan — och det ar just den
	     riktningen som kom ut 180 grader fel i fyra Studio-builds. ]]
	c.LookVector = look or vec(-math.sin(c.Yaw), 0, -math.cos(c.Yaw))
	--[[ `ToOrientation` ger (pitch, yaw, roll) i radianer, som i Roblox och
	     som i stubs.luau. Byggstubben bär bara girning, så lutning och
	     rullning är noll. Ugnetas blick (C2) läser girningen härur. ]]
	c.ToOrientation = function(self) return 0, self.Yaw or 0, 0 end
	-- Exact relative transform for the yaw-only building test model.
	c.ToObjectSpace = function(self, other)
		local p = other.Position - self.Position
		local co, si = math.cos(self.Yaw), math.sin(self.Yaw)
		return cframe(vec(p.X * co - p.Z * si, p.Y, p.X * si + p.Z * co), other.Yaw - self.Yaw)
	end
	--[[ Rotationsmatrisen for ren girning. `BuildKit.speglaCF` har tva
	     grenar, och utan den har foll bankan alltid till girningsfallbacken
	     — alltsa provades aldrig den kod Studio faktiskt kor. ]]
	c.GetComponents = function(self)
		local th = self.Yaw or 0
		local ct, st = math.cos(th), math.sin(th)
		local p = self.Position or vec()
		return p.X, p.Y, p.Z, ct, 0, st, 0, 1, 0, -st, 0, ct
	end
	c.__mul = function(a, b)
		-- Rotera b:s förskjutning med a:s yaw och lägg till. Det är allt
		-- byggnaderna behöver: de står axelriktade, och rotY är 0.
		local s, co = math.sin(a.Yaw), math.cos(a.Yaw)
		local p = b.Position
		--[[ Girningen summeras, och blickriktningen HARLEDS ur summan.
		     Att bara bara `a.LookVector` vidare gjorde ett halvt varv
		     osynligt — och ett halvt varv var precis felet. ]]
		return cframe(vec(a.Position.X + p.X * co + p.Z * s,
			a.Position.Y + p.Y,
			a.Position.Z - p.X * s + p.Z * co), a.Yaw + b.Yaw)
	end
	return setmetatable(c, c)
end

CFrame = {
	new = function(a, b, c, ...)
		if type(a) == "number" then
			local m = { ... }
			--[[ Tolvtalsformen `CFrame.new(x, y, z, R00 … R22)`. Stubben tog
			     bara tre tal och kastade tyst rotationen: `speglaCF`:s
			     matrisgren gav en ovriden del har och en vriden i Studio. ]]
			if #m >= 9 then
				local r02, r12, r22 = m[3], m[6], m[9]
				return cframe(vec(a, b, c), math.atan2(r02, r22),
					vec(-r02, -r12, -r22))
			end
			return cframe(vec(a, b, c))
		end
		return cframe(a)
	end,
	Angles = function(_, y, _) return cframe(nil, y or 0) end,
	--[[ `lookAt` gav forut bara `from` tillbaka — malpunkten foll bort, och
	     med den hela riktningen. Nu raknas en riktig enhetsriktning och en
	     girning som stammer med den. ]]
	lookAt = function(from, to)
		local dx = (to.X or 0) - (from.X or 0)
		local dy = (to.Y or 0) - (from.Y or 0)
		local dz = (to.Z or 0) - (from.Z or 0)
		local L = math.sqrt(dx * dx + dy * dy + dz * dz)
		if L < 1e-9 then return cframe(from) end
		dx, dy, dz = dx / L, dy / L, dz / L
		return cframe(from, math.atan2(-dx, -dz), vec(dx, dy, dz))
	end,
	identity = cframe(),
}

--[[ Enum svarar pa vad som helst. Byggskriptet och QA-panelen slar upp en
	handfull olika, och en handskriven lista hade bara blivit en till sak att
	halla i synk — samma fel som redan fallit fargexporten och objektantalet.
	Priset ar att ett FELSTAVAT enum-namn inte marks har; det star i README
	som en av bankens granser. ]]
local function __allt()
	return setmetatable({}, { __index = function(_, k) return k end })
end
Enum = setmetatable({
		CameraType = { Scriptable = 1, Custom = 2 },
		--[[ Material ar STRIKT; ovriga enum svarar fortfarande pa allt.
			Materialnamnen ar de som faktiskt faller bygget i Studio. ]]
		Material = __striktEnum("Material", __MATERIAL),
	},
	{ __index = function(t, k) local v = __allt(); rawset(t, k, v); return v end })

--[[ UDim/UDim2 baras bara vidare; panelen laser dem aldrig tillbaka. Racker
	for att bevisa att den BYGGS, inte for att bevisa hur den ser ut. ]]
UDim = { new = function(skala, offset) return { Scale = skala or 0, Offset = offset or 0 } end }
Enum.NormalId = Enum.NormalId or { Top = 1, Front = 2, Back = 3 }
Enum.SurfaceGuiSizingMode = Enum.SurfaceGuiSizingMode or
	{ FixedSize = 1, PixelsPerStud = 2 }

UDim2 = {
	new = function(xs, xo, ys, yo)
		return { X = { Scale = xs or 0, Offset = xo or 0 },
		         Y = { Scale = ys or 0, Offset = yo or 0 } }
	end,
	fromOffset = function(x, y)
		return { X = { Scale = 0, Offset = x or 0 }, Y = { Scale = 0, Offset = y or 0 } }
	end,
}

--[[ Instanser. Bara det BuildKit och byggskriptet rör: egenskaper, Parent som
     bygger trädet, attribut, GetDescendants och Destroy. Sätter någon en
     egenskap som inte finns i Roblox märks det inte här — det är en av
     gränserna, och den står i README. ]]
--[[ En signal som MINNS sina lyssnare, sa att ett prov kan trycka pa
	knapparna. Utan _fire gar det bara att bevisa att panelen byggs, inte att
	den gor nagot nar man klickar. ]]
local function signal()
	local lyssnare = {}
	return {
		Connect = function(_, f) table.insert(lyssnare, f); return { Disconnect = function() end } end,
		_fire = function(...) for _, f in ipairs(lyssnare) do f(...) end end,
	}
end

--[[ GRAFIKLAGRET ÄR INTE DELAR — OCH ATT LÄSA DERAS `CFrame` KASTAR.

     Det här är rättat två gånger, och andra gången är den som betyder något.

     Första gången gav stubben varje instans `CFrame`, `Size` och
     `CanCollide`. Världssvepen plockar ut delar på olika sätt — några med
     `d.CFrame and d.Size`, andra med bara `d.CanCollide` — och med de
     defaulterna tog de skyltarnas text för en vägg: en räknade `UDim2.X / 2`,
     en annan lät etiketten spärra en gångrutt. Klasserna nedan fick då
     ingen av de tre, och stubben svarade `nil`.

     DET VAR FEL, och Studio visade det: i Luau **kastar** indexering av en
     egenskap som inte finns på klassen. Den ger inte `nil`.

         CFrame is not a valid member of SurfaceGui "…Skylt skylt.Skyltyta"

     Vakten `if d.CFrame and d.Size` är alltså osund för varje icke-`BasePart`
     — den fungerade av en slump så länge modellen bara innehöll delar. Med
     `nil` i bänken och ett kast i Studio kunde bänken aldrig se det, och
     världsbygget föll i runtime med grön svit.

     Nu KASTAR bänken likadant, med samma meddelande. Den sunda formen är
     `d:IsA("BasePart")`, och den är billig att skriva.

     Listan är den som faktiskt byggs i anläggningen; tillkommer fler
     GUI-klasser hör de hemma här. ]]
local __UTAN_CFRAME = {
	SurfaceGui = true, BillboardGui = true, ScreenGui = true,
	TextLabel = true, TextButton = true, Frame = true, ImageLabel = true,
	ScrollingFrame = true, UIListLayout = true, UICorner = true,
	UIPadding = true, UISizeConstraint = true,
}
--[[ Egenskaper som klassen inte HAR, och som därför kastar vid läsning.
     `Size` står inte här för TextLabel och liknande: de har en `Size`, den
     är bara en `UDim2`. En `SurfaceGui` har ingen alls. ]]
local __SAKNAS = {
	CFrame = true, CanCollide = true, Anchored = true, Position = true,
}
local __SAKNAR_SIZE = { SurfaceGui = true, BillboardGui = true,
	ScreenGui = true, UIListLayout = true, UICorner = true,
	UIPadding = true, UISizeConstraint = true }

local function instance(klass)
	local barn = {}
	local attr = {}
	local i
	i = {
		ClassName = klass, Name = klass, Children = barn,
		Size = if __UTAN_CFRAME[klass] then nil else vec(),
		CFrame = if __UTAN_CFRAME[klass] then nil else cframe(),
		Transparency = 0,
		CanCollide = if __UTAN_CFRAME[klass] then nil else true,
		--[[ GUI-klasserna ovan får inga fält alls för de egenskaperna, och
		     `__index` kastar när någon läser dem. ]]
		--[[ #162: en Motor6D har en `C0`. Utan den föll riggkontraktet på
		     `setRiderLean`, alltså på mätverktyget och inte på koden. ]]
		C0 = if klass == "Motor6D" then cframe() else nil,
		Enabled = true,
		--[[ Knappsignalerna. Bara de tva panelen anvander; en generisk
		     signalfabrik hade dolt en felstavning. ]]
		Activated = signal(),
		MouseButton1Click = signal(),
		--[[ #162: dörrarnas prompt. Utan signalen i stubben kan bänken inte
		     trycka på dörren, och då är den enda evidensen för att den
		     öppnas Studio — som ingen agent här kommer åt. ]]
		Triggered = signal(),
		--[[ `GetPropertyChangedSignal` finns på varje Instance i Roblox.
		     Byggstubben saknade den, och `HastRigg`s vakt mot att hästen
		     sätter sig på sin EGEN sits kunde därför inte ens byggas här.
		     Signalerna sparas per egenskap så att samma namn ger samma
		     signal två gånger — annars kan ingen fyra den i ett prov. ]]
		_egenskapsSignaler = {},
		GetPropertyChangedSignal = function(self, egenskap)
			local t = rawget(self, "_egenskapsSignaler")
			if not t then t = {}; rawset(self, "_egenskapsSignaler", t) end
			if not t[egenskap] then t[egenskap] = signal() end
			return t[egenskap]
		end,
		--[[ #162: `RigAdapter.findByName` anropar
		     `model:FindFirstChild(namn, true)` — REKURSIVT. Stubben ignorerade
		     andra argumentet, så leder och attachmentpunkter som ligger under
		     BodyCollider hittades inte, och riggkontraktet blev rött på ett
		     fel i mätverktyget. Flaggan respekteras nu. ]]
		FindFirstChild = function(self, namn, rekursivt)
			for _, b in ipairs(self.Children) do
				if b.Name == namn then return b end
			end
			if rekursivt then
				for _, b in ipairs(self.Children) do
					local traff = b:FindFirstChild(namn, true)
					if traff then return traff end
				end
			end
			return nil
		end,
		WaitForChild = function(self, namn)
			for _, b in ipairs(barn) do if b.Name == namn then return b end end
			return nil
		end,
		Massless = false,
		Destroy = function(self)
			if self.__parent then
				for k, b in ipairs(self.__parent.Children) do
					if b == self then table.remove(self.__parent.Children, k) break end
				end
			end
			--[[ Som i Roblox: en riven instans har `Parent == nil`. Stubben tog
			     bort den ur förälderns barn men lät `Parent` peka kvar, så kod
			     som frågar "är jag riven?" (UgnetaGestalt.steg) fick fel svar. ]]
			rawset(self, "__parent", nil)
		end,
		SetAttribute = function(_, k, v)
			assert(string.match(k, "^[A-Za-z0-9_]+$"),
				"Roblox tillåter bara [A-Za-z0-9_] i attributnamn, fick: " .. tostring(k))
			attr[k] = v
		end,
		GetAttribute = function(_, k) return attr[k] end,
		GetChildren = function(self)
			local ut = {}
			for _, b in ipairs(self.Children) do table.insert(ut, b) end
			return ut
		end,
		--[[ `IsDescendantOf` och `GetFullName` kom till med
		     markplansgrinden: den skiljer anläggningens EGNA delar från
		     främmande, och den skriver ut sökvägen så att den som ska rensa
		     slipper leta. Utan dem kunde regeln inte mätas här. ]]
		IsDescendantOf = function(self, mojlig)
			local p = rawget(self, "__parent")
			while p do
				if p == mojlig then return true end
				p = rawget(p, "__parent")
			end
			return false
		end,
		GetFullName = function(self)
			local delar = { self.Name }
			local p = rawget(self, "__parent")
			while p do
				table.insert(delar, 1, p.Name)
				p = rawget(p, "__parent")
			end
			return table.concat(delar, ".")
		end,
		GetDescendants = function(self)
			local ut = {}
			local function ner(nod)
				for _, b in ipairs(nod.Children) do
					table.insert(ut, b); ner(b)
				end
			end
			ner(self)
			return ut
		end,
		--[[ #162: DorrService letar dörrblad med `IsA("BasePart")`, och
		     preflighten letar prompten med `FindFirstChildOfClass`. Utan de
		     två i stubben går dörrkontraktet inte att mäta i bänken — och då
		     hade den enda evidensen för att dörren öppnas varit Studio, som
		     ingen agent här kommer åt.

		     `IsA` är medvetet grunt: bara det arv den här bänken behöver.
		     En `Part` ÄR en `BasePart`; en `SpawnLocation` är också en
		     `BasePart`, och det är precis den skillnaden spawnkontraktet
		     hänger på. ]]
		IsA = function(self, fragad)
			if self.ClassName == fragad then return true end
			if fragad == "BasePart" then
				--[[ `Terrain` ÄR en BasePart i Roblox, och det spelade roll:
					preflightens markplansregel läser `Size`, och en TOM
					terräng rapporterar 2044 x 2044 studs. Stubben sa nej
					och lät därför en falsk positiv passera bänken — den
					fälldes först i en riktig place. En stubb som är
					snällare än motorn mäter fel sak. ]]
				return self.ClassName == "Part" or self.ClassName == "SpawnLocation"
					or self.ClassName == "MeshPart" or self.ClassName == "WedgePart"
					or self.ClassName == "Terrain"
			end
			--[[ `LuaSourceContainer` ar basklassen for allt som bar kallkod.
				`Integritet.kallantal` RAKNAR den over de Rojo-agda traden for
				att kunna svara pa om identiteten beskriver placens EGEN kod
				(#171). Den raknar just instanser, inte tecken, darfor att ett
				spelskript inte far lasa `Source`. Utan arvet svarade banken 0
				kallor, och provet matte stubben i stallet for grinden. ]]
			if fragad == "LuaSourceContainer" then
				return self.ClassName == "ModuleScript" or self.ClassName == "Script"
					or self.ClassName == "LocalScript"
			end
			return false
		end,
		FindFirstChildOfClass = function(self, klass)
			for _, b in ipairs(self.Children) do
				if b.ClassName == klass then return b end
			end
			return nil
		end,
	}
	return setmetatable(i, {
		--[[ `Position` är inte ett eget fält på en riktig BasePart heller —
		     den läses ur CFrame. Stubben gjorde det inte, och en modul som
		     placerar något genom att MÄTA mellan två byggda delar fick då
		     nil i stället för ett läge. ]]
		__index = function(_, k)
			if k == "Parent" then return rawget(i, "__parent") end
			--[[ Samma kast som Roblox, med samma meddelande. Se noten vid
			     `__UTAN_CFRAME`: den här raden är hela skillnaden mellan en
			     bänk som kan se vakten och en som inte kan. ]]
			if __UTAN_CFRAME[klass]
				and (__SAKNAS[k] or (k == "Size" and __SAKNAR_SIZE[klass])) then
				error(("%s is not a valid member of %s \"%s\"")
					:format(k, klass, tostring(rawget(i, "Name"))), 2)
			end
			if k == "Position" then
				local cf = rawget(i, "CFrame")
				return cf and cf.Position or vec()
			end
			return rawget(i, k)
		end,
		__newindex = function(t, k, v)
			if k == "Parent" then
				local old = rawget(t, "__parent")
				if old == v then return end
				if old then
					for n, child in ipairs(old.Children) do
						if child == t then table.remove(old.Children, n) break end
					end
				end
				rawset(t, "__parent", v)
				if v then table.insert(v.Children, t) end
			else
				rawset(t, k, v)
			end
		end,
	})
end

Instance = { new = function(klass) return instance(klass) end }

--[[ #171: `Integritet.identitet()` läser build-identiteten med `require()`
	på en INSTANS den hittat i ReplicatedStorage. Det är ett dynamiskt
	anrop, så byggfilen skriver inte om det till ett modulnamn, och
	luau-CLI:t kan inte requira en stubbad ModuleScript.

	Bänken lär därför `require` att svara på stubbar som bär `__modul`.
	Sömmen ligger HÄR och inte i `Integritet`: produktionskoden ska inte ha
	en gren som bara finns för provet — då mäter provet till slut sin egen
	testväg i stället för den kod som kör i Studio. ]]
local __riktigRequire = require
require = function(mal)
	if type(mal) == "table" and rawget(mal, "__modul") ~= nil then
		return rawget(mal, "__modul")
	end
	return __riktigRequire(mal)
end

workspace = instance("Workspace")
workspace.Name = "Workspace"
workspace.CurrentCamera = { CFrame = cframe(), CameraType = 1 }

--[[ game:GetService, minimalt.

	Byggskripten behöver det inte, men Studio-paketet gör det: QA-panelen
	frågar RunService om den kör i Studio. Utan stubben kraschar hela paketet
	på rad ett i stället för att bygga, och då går det inte att verifiera
	härifrån att filen Tobias klistrar in faktiskt kör.

	IsStudio är FALSKT här med flit. Panelen ska vägra starta utanför Studio,
	och den regeln vill jag kunna prova, inte bara påstå. ]]
--[[ warn saknades helt. Studio har den; luau-CLI:t inte. Utan stubben dog
	paketet pa QA-panelens VAGRAN-gren — alltsa exakt den gren som ska fungera
	utanfor Studio. ]]
warn = function(...) print("[warn]", ...) end

local __tjanster = {
	RunService = { IsStudio = function() return false end,
	               IsClient = function() return false end,
	               IsServer = function() return true end },
	--[[ Spelarregistret behovdes for #171:s runtimeregler. `Integritet`
	     fragar `GetPlayerFromCharacter` for att skilja spelarens egen
	     karaktar i Workspace fran en frammande modell — utan uppslaget
	     svarade banken alltid nej, och regeln kunde inte matas alls.
	     `_spelare` ar samma som i `stubs.luau`: provet lagger sin spelare
	     dar, och uppslaget slar i just det registret. ]]
	Players = {
		LocalPlayer = nil,
		_spelare = {},
		GetPlayers = function(self) return self._spelare end,
		GetPlayerFromCharacter = function(self, karaktar)
			if karaktar == nil then return nil end
			for _, sp in ipairs(self._spelare) do
				if sp.Character == karaktar then return sp end
			end
			return nil
		end,
	},
	CoreGui = instance("CoreGui"),
	--[[ #162: spelbarhetsbänken kör UBRFSpel, som hämtar ReplicatedStorage
	     vid require. Tjänsten behöver inte innehålla något här — modulerna
	     är redan inlinade som lokala variabler — men den måste FINNAS,
	     annars kastar GetService innan en enda mätning gjorts. ]]
	ReplicatedStorage = instance("ReplicatedStorage"),
	--[[ Preflighten mäter BUILDEN och frågar därför efter paketets egna
	     hyllor. De ska vara TOMMA här: en preflight som blir grön i bänken
	     mäter ingenting, och det är just den sortens falska PASS grinden
	     finns för att hindra. Specen läser bara markplansraden. ]]
	ServerScriptService = instance("ServerScriptService"),
	--[[ Belysningen skriver egenskaper och hänger effekter i `Lighting`. ]]
	Lighting = instance("Lighting"),
	--[[ Ytmaterial letar upp sina varianter här. ]]
	MaterialService = instance("MaterialService"),
	StarterPlayer = instance("StarterPlayer"),
	--[[ #171: `Integritet` inventerar ServerStorage också — där låg
	     `__MCPGeneratedModels`, `__HastGranskning` och en gammal
	     UBRF-backup i den granskade placen. Hyllan ska vara TOM här av
	     samma skäl som de två ovan. ]]
	ServerStorage = instance("ServerStorage"),
	CollectionService = {
		--[[ #162: HastRigg taggar hästen; utan AddTag i stubben kan riggen
		     inte byggas i bänken och då kan dess kontrakt inte mätas. ]]
		__taggade = {},
		AddTag = function(self, inst, tag)
			self.__taggade[tag] = self.__taggade[tag] or {}
			table.insert(self.__taggade[tag], inst)
		end,
		HasTag = function(self, inst, tag)
			for _, i in ipairs(self.__taggade[tag] or {}) do
				if i == inst then return true end
			end
			return false
		end,
		GetTagged = function(self, tag) return (self.__taggade or {})[tag] or {} end,
		GetInstanceAddedSignal = function() return { Connect = function() end } end,
		GetInstanceRemovedSignal = function() return { Connect = function() end } end,
	},
}
game = {
	GetService = function(_, namn)
		local t = __tjanster[namn]
		if not t then error("stubben saknar tjänsten " .. tostring(namn)) end
		return t
	end,
}
