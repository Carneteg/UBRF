--!nostrict
--[[
	STALLGÅNGENS YTOR — ART_STYLE «Material», steg 2.

	Bygger anläggningen på riktigt och mäter:
	  · utan varianter i platsen ändras ingen del,
	  · en variant med fel basmaterial används inte,
	  · med varianterna får stallets delar rätt yta, blir vita (rutan bär
	    kortets färg) och ingen annan del ändras,
	  · ingen del flyttas, och en andra körning ändrar inget mer,
	  · varje namn i tabellen träffar minst en byggd del.

	Hur det SER UT, och åt vilket håll mönstret går, kräver Studio.
]]

local fails = 0
local function check(namn, villkor, detalj)
	if not villkor then fails += 1 end
	print(("  %s %s%s"):format(if villkor then "OK  " else "FEL ", namn, detalj and ("  " .. detalj) or ""))
end

local MS = game:GetService("MaterialService")
local ubrf = workspace:FindFirstChild("Anläggning"):FindFirstChild("UBRF")
local delar = {}
for _, d in ipairs(ubrf:GetDescendants()) do
	if d:IsA("BasePart") then table.insert(delar, d) end
end
local function bild()
	local ut = {}
	for i, d in ipairs(delar) do
		ut[i] = { farg = d.Color, mat = d.Material, var = d.MaterialVariant or "",
			lage = ("%.3f,%.3f,%.3f"):format(d.Position.X, d.Position.Y, d.Position.Z) }
	end
	return ut
end
local function andrade(a, b)
	local n = 0
	for i in ipairs(a) do
		if a[i].farg ~= b[i].farg or a[i].mat ~= b[i].mat or a[i].var ~= b[i].var then n += 1 end
	end
	return n
end
local function variant(yta, bas)
	local v = Instance.new("MaterialVariant")
	v.Name = yta.variant
	v.BaseMaterial = bas
	v.Parent = MS
	return v
end

--[[ Egen lista: tas en del bort ur modulens tabell ska provet märka det. ]]
for namn, variant in pairs({ ["Stallgång 1"] = "UBRFMarksten", ["Boxvägg A 1"] = "UBRFBoxpanel",
	["Boxfront A 1"] = "UBRFBoxpanel", ["Boxdörr A 1"] = "UBRFBoxpanel", ["Kappregel A 1"] = "UBRFGalv",
	["Dörrram A 1"] = "UBRFGalv", ["Dörrhandtag A 1"] = "UBRFGalv", ["Frontstolpe A 1"] = "UBRFGalv",
	["Frontregel A 1:1"] = "UBRFGalv", ["Stalltak plåt"] = "UBRFTakplat", ["Limträbalk"] = "UBRFLimtra",
	["Limträstag"] = "UBRFLimtra", ["Nockbalk"] = "UBRFLimtra" }) do
	local yta = Ytmaterial.ytaFor(namn)
	check(namn .. " → " .. variant, yta ~= nil and yta.variant == variant)
end
for _, yta in ipairs(Ytmaterial.YTOR) do
	for _, namn in ipairs(yta.namn) do
		local n, fel = 0, 0
		for _, d in ipairs(delar) do
			if d.Name:sub(1, #namn) == namn then
				n += 1
				if d.Material ~= yta.bas then fel += 1 end
			end
		end
		check(("«%s» finns i bygget med rätt basmaterial"):format(namn), n > 0 and fel == 0, ("%d delar, %d fel"):format(n, fel))
	end
end

local fore = bild()
Ytmaterial.start()
check("utan varianter ändras ingen del", andrade(fore, bild()) == 0)

local fel = variant(Ytmaterial.YTOR[1], Enum.Material.Grass)
Ytmaterial.start()
check("fel basmaterial används inte", andrade(fore, bild()) == 0)
fel:Destroy()

local function vit(c) return c.R == 1 and c.G == 1 and c.B == 1 end
local varianter = {}
for i, yta in ipairs(Ytmaterial.YTOR) do varianter[i] = variant(yta, yta.bas) end
Ytmaterial.start()
local efter = bild()
local ratt, ovriga, flyttade, traffar = true, 0, 0, 0
for i, d in ipairs(delar) do
	local yta = Ytmaterial.ytaFor(d.Name)
	if yta then
		traffar += 1
		if efter[i].var ~= yta.variant or not vit(d.Color) then ratt = false end
	elseif efter[i].var ~= "" or efter[i].farg ~= fore[i].farg then
		ovriga += 1
	end
	if efter[i].lage ~= fore[i].lage then flyttade += 1 end
end
check("stallets delar har sin yta och är vita", ratt and traffar > 100, traffar .. " delar")
check("ingen annan del ändras", ovriga == 0, ovriga .. " st")
check("ingen del flyttas", flyttade == 0, flyttade .. " st")
for i, yta in ipairs(Ytmaterial.YTOR) do
	check(yta.variant .. " har webbens rutstorlek", math.abs(varianter[i].StudsPerTile - yta.meter * 3) < 1e-6,
		tostring(varianter[i].StudsPerTile))
end
Ytmaterial.start()
check("en andra körning ändrar inget mer", andrade(efter, bild()) == 0)

if fails == 0 then
	print("\nalla gröna")
else
	print(("\n%d FEL"):format(fails))
	error("ytmaterial.spec föll")
end
