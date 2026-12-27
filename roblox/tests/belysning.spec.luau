--!nostrict
--[[
	LJUSET — ART_STYLE «Ljus och stämning» (Tobias 2026-12-26).

	Provet bygger anläggningen på riktigt och tänder den med samma modul som
	servern kör. Det mäter:
	  · stallets lampor är varma, ridhusets är det inte (undantaget gäller
	    bara stallet),
	  · högst fyra stallampor kastar skugga, och de står utspridda,
	  · stämningen ute finns en gång, också efter en andra körning, och en
	    effekt som redan ligger i platsen används i stället för att dubbleras,
	  · lamporna sitter där bygget ställt dem: modulen flyttar ingenting.

	Hur det SER UT mäts inte här. Det kräver Studio.

	Kör: python3 roblox/tests/build.py tests/belysning.spec.luau
	     && luau roblox/tests/.build/belysning.spec.luau
]]

local fails = 0
local function check(namn, villkor, detalj)
	if villkor then
		print(string.format("  OK   %s%s", namn, detalj and ("  " .. detalj) or ""))
	else
		fails += 1
		print(string.format("  FEL  %s%s", namn, detalj and ("  " .. detalj) or ""))
	end
end

local Lighting = game:GetService("Lighting")
local ubrf = workspace:FindFirstChild("Anläggning"):FindFirstChild("UBRF")

local function lampor(prefix)
	local ut = {}
	for _, d in ipairs(ubrf:GetDescendants()) do
		if d:IsA("BasePart") and d.Name:sub(1, #prefix) == prefix then table.insert(ut, d) end
	end
	return ut
end
local function lagen(l)
	local ut = {}
	for i, d in ipairs(l) do ut[i] = ("%.3f,%.3f,%.3f"):format(d.Position.X, d.Position.Y, d.Position.Z) end
	return table.concat(ut, ";")
end
local function antalAv(klass)
	local n = 0
	for _, b in ipairs(Lighting:GetChildren()) do if b.ClassName == klass then n += 1 end end
	return n
end

--[[ Platsen har redan en egen atmosfär, som om någon lagt den i Studio. ]]
local egen = Instance.new("Atmosphere")
egen.Name = "Studions egen"
egen.Parent = Lighting

local stall, ridhus = lampor("Stallarmatur"), lampor("Lysrör")
local fore = lagen(stall) .. lagen(ridhus)
Belysning.start()

print("Stallet är varmt, ridhuset följer verkligheten")
check("KONTROLL: lamporna finns i bygget", #stall >= 10 and #ridhus >= 10, ("stall %d · ridhus %d"):format(#stall, #ridhus))
local function varme(l)          -- rött minus blått, det svagaste i raden
	local minst, mest = math.huge, -math.huge
	for _, d in ipairs(l) do
		local f = d:FindFirstChild("UBRFLjus").Color
		minst, mest = math.min(minst, f.R - f.B), math.max(mest, f.R - f.B)
	end
	return minst, mest
end
local stallMinst = varme(stall)
local _, ridhusMest = varme(ridhus)
check("varje stallampa är tydligt varm", stallMinst > 0.25, ("rött − blått %.2f"):format(stallMinst))
check("ingen av ridhusets lampor är varm", ridhusMest <= 0, ("rött − blått %.2f"):format(ridhusMest))

print("Skuggorna håller budgeten")
local skugga = {}
for _, d in ipairs(stall) do if d:FindFirstChild("UBRFLjus").Shadows then table.insert(skugga, d) end end
check("fyra stallampor kastar skugga", #skugga == 4, tostring(#skugga))
local ridhusSkugga = 0
for _, d in ipairs(ridhus) do if d:FindFirstChild("UBRFLjus").Shadows then ridhusSkugga += 1 end end
check("ingen av ridhusets gör det", ridhusSkugga == 0, tostring(ridhusSkugga))
local function langd(l)
	local a, b = math.huge, -math.huge
	for _, d in ipairs(l) do a, b = math.min(a, d.Position.Z), math.max(b, d.Position.Z) end
	return b - a
end
check("KONTROLL: stallets lamprad går längs Z", langd(stall) > 60, ("%.0f studs"):format(langd(stall)))
table.sort(skugga, function(a, b) return a.Position.Z < b.Position.Z end)
local minstMellan = math.huge
for i = 2, #skugga do minstMellan = math.min(minstMellan, skugga[i].Position.Z - skugga[i - 1].Position.Z) end
check("de står utspridda längs stallet", minstMellan > langd(stall) / 6, ("minst %.0f studs isär"):format(minstMellan))
for _, fall in ipairs({ { 0, 0 }, { 1, 1 }, { 3, 3 }, { 4, 4 }, { 30, 4 } }) do
	local n = 0
	for i in pairs(Belysning.skuggval(fall[1], 4)) do
		n += 1
		if i < 1 or i > fall[1] then n = -99 end
	end
	check(("skuggvalet för %d lampor"):format(fall[1]), n == fall[2], tostring(n))
end

print("Stämningen ute")
for _, e in ipairs(Belysning.EFFEKTER) do
	check(("en %s"):format(e.klass), antalAv(e.klass) == 1, tostring(antalAv(e.klass)))
	local inst = Lighting:FindFirstChildOfClass(e.klass)
	local ratt = inst ~= nil
	for namn, v in pairs(e.varden) do ratt = ratt and inst[namn] == v end
	check(("%s bär sina värden"):format(e.klass), ratt)
end
check("platsens egen atmosfär används, ingen ny läggs bredvid",
	Lighting:FindFirstChildOfClass("Atmosphere") == egen)
local a = egen.Color
check("diset är svalt", a.B > a.R, ("rött %.2f · blått %.2f"):format(a.R, a.B))
for namn, v in pairs(Belysning.LJUS) do check("Lighting." .. namn, Lighting[namn] == v, tostring(Lighting[namn])) end

print("En andra körning ändrar ingenting")
Belysning.start()
local dubbla = 0
for _, l in ipairs({ stall, ridhus }) do
	for _, d in ipairs(l) do
		local n = 0
		for _, b in ipairs(d:GetChildren()) do if b.Name == "UBRFLjus" then n += 1 end end
		if n ~= 1 then dubbla += 1 end
	end
end
check("en ljuskälla per lampa", dubbla == 0, tostring(dubbla))
for _, e in ipairs(Belysning.EFFEKTER) do check(("fortfarande en %s"):format(e.klass), antalAv(e.klass) == 1) end
local efterSkugga = 0
for _, d in ipairs(stall) do if d:FindFirstChild("UBRFLjus").Shadows then efterSkugga += 1 end end
check("fortfarande fyra skugglampor", efterSkugga == 4, tostring(efterSkugga))
check("ingen lampa har flyttats", lagen(stall) .. lagen(ridhus) == fore)

if fails == 0 then
	print("\nalla gröna")
else
	print(("\n%d FEL"):format(fails))
	error("belysning.spec föll")
end
