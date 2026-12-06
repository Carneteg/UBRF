--!nostrict
--[[
	BOXDÖRRARNA ÄR SKJUTDÖRRAR, PÅ RÄTT SIDA (2026-11-28).

	Kortet (references/buildings/stall/INTERIOR-MATRIS.md § 2, Tobias
	besked och stall-inne-06): varje boxdörr är en skjutdörr som hänger i
	överliggaren. Öppningen sitter till VÄNSTER sett från gången, och dörren
	skjuts åt HÖGER, framför frontens fasta del.

	Förut byggdes en gångjärnsdörr i fackets ände mot hög y i alla rader —
	fel ände för W och MB — och `DorrService` svängde den, för MA och E in i
	boxen.

	Provet bygger världen på riktigt (Anlaggningen mot byggstubbarna), kör
	den riktiga `DorrService` och mäter i KARTANS koordinater genom
	`BuildKit.tomtkoord` — samma ram som src/site.js — inte i den uträkning
	som bygget självt gör:

	  1. Varje boxdörr sitter i fackets ände mot −vetter i plan-y (vänster
	     sett från gången), STÄNGD i frontens plan — gången blir inte
	     smalare (topologi.spec mäter den gångbara cellen vid hästen).
	  2. Öppen: bladet har gått `dorr.ut` ut mot gången och flyttats sin
	     bredd åt +vetter i plan-y (åt höger), har inte vridits, kolliderar
	     inte, och dekoren (ram, plattstänger, handtag) har följt med.
	  3. Stängd igen: exakt det stängda läget, och kollision.
	  4. En fasaddörr svänger fortfarande som förut.

	Kör: bash roblox/tests/kor.sh   (eller: python3 roblox/tests/build.py
	     tests/boxdorr.spec.luau && luau roblox/tests/.build/boxdorr.spec.luau)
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

local modell = workspace:FindFirstChild("Anläggning"):FindFirstChild("UBRF")
check("modellen finns i workspace", modell ~= nil)
local bas = (modell :: any).PrimaryPart.CFrame
local S = UBRFKomplex.stall
local BF = (UBRFKomplex.identitet.stall.boxfront :: any)
local D = BF.dorr.bredd
local UT = BF.dorr.ut
local o = S.origo
check("datan säger skjutdörr", BF.dorr.typ == "skjut", tostring(BF.dorr.typ))

-- Kartans koordinater (m) för en världspunkt.
local function karta(p: Vector3): (number, number)
	return BuildKit.tomtkoord(bas, p)
end
local rader = {}
for _, rad in ipairs(S.rader) do rader[rad.id] = rad end

DorrService.start()
local dorrar = DorrService.boxdorrar()
check("boxdörrarna fick interaktion", #dorrar >= 40, #dorrar .. " dörrar")

print("\n1. Sidan: vänster sett från gången")
local perRad, felSida, felPlan = {}, {}, {}
for _, blad in ipairs(dorrar) do
	local rad = rader[blad:GetAttribute("Rad")]
	local i = tonumber(string.match(blad:GetAttribute("Box"), "(%d+)$"))
	local f = Geometri.boxfack(S, rad)[i]
	local x, y = karta(blad.CFrame.Position)
	local vantadY = if rad.vetter > 0
		then o.y + f.y0 + 0.08 + D / 2
		else o.y + f.y1 - 0.08 - D / 2
	local fx = if rad.vetter > 0 then o.x + rad.x0 + rad.djup - 0.06 else o.x + rad.x0
	-- Stängd i frontens plan: bladet är 0,06 m tjockt, som panelen.
	local vantadX = fx + 0.03
	perRad[rad.id] = (perRad[rad.id] or 0) + 1
	if math.abs(y - vantadY) > 0.03 then
		table.insert(felSida, string.format("%s: y %.2f, väntat %.2f", blad:GetAttribute("Box"), y, vantadY))
	end
	if math.abs(x - vantadX) > 0.03 then
		table.insert(felPlan, string.format("%s: x %.2f, väntat %.2f", blad:GetAttribute("Box"), x, vantadX))
	end
end
for id, n in pairs(perRad) do
	check("rad " .. id .. " har dörrar", n > 0, n .. " st, vetter " .. rader[id].vetter)
end
check("varje dörr sitter i fackets ände mot −vetter i plan-y (vänster sett från gången)",
	#felSida == 0, #felSida == 0 and "alla" or table.concat(felSida, " · ", 1, math.min(4, #felSida)))
check("varje stängd dörr står i frontens plan (gången blir inte smalare)", #felPlan == 0,
	#felPlan == 0 and "alla" or table.concat(felPlan, " · ", 1, math.min(4, #felPlan)))

print("\n2–3. Öppna och stäng: skjuts åt höger, utan vridning")
local provade = {}
for _, blad in ipairs(dorrar) do
	local id = blad:GetAttribute("Rad")
	if not provade[id] then
		provade[id] = true
		local rad = rader[id]
		local stangdCF = blad.CFrame
		local x0, y0 = karta(stangdCF.Position)
		local dekor
		for _, d in ipairs(blad:GetChildren()) do
			if d:IsA("BasePart") and d:GetAttribute("UBRFDorrDekor") == true then dekor = d break end
		end
		local dx0, dy0 = 0, 0
		if dekor then dx0, dy0 = karta(dekor.CFrame.Position) end

		check(id .. ": dörren har dekor (ram och handtag) utan kollision",
			dekor ~= nil and dekor.CanCollide == false)
		DorrService.satLage(blad, true)
		local x1, y1 = karta(blad.CFrame.Position)
		local vridning = math.abs(((blad.CFrame :: any).Yaw or 0) - ((stangdCF :: any).Yaw or 0))
		check(id .. ": öppen — skjuten sin bredd åt +vetter i plan-y (åt höger)",
			math.abs((y1 - y0) - rad.vetter * D) < 0.02,
			string.format("Δy %.2f m, väntat %.2f", y1 - y0, rad.vetter * D))
		check(id .. ": öppen — `ut` ut mot gången och inte vriden",
			math.abs((x1 - x0) - rad.vetter * UT) < 0.005 and vridning < 1e-6,
			string.format("Δx %.3f m (väntat %.2f), vridning %.4f", x1 - x0, rad.vetter * UT, vridning))
		check(id .. ": öppen — kolliderar inte", blad.CanCollide == false)
		if dekor then
			local dx1, dy1 = karta(dekor.CFrame.Position)
			check(id .. ": dekoren följer med bladet",
				math.abs((dy1 - dy0) - (y1 - y0)) < 0.005 and math.abs((dx1 - dx0) - (x1 - x0)) < 0.005,
				string.format("Δy %.2f mot bladets %.2f", dy1 - dy0, y1 - y0))
		end
		local oppningsmitt = blad:GetAttribute("UBRFOppningsmitt")
		check(id .. ": öppningens mitt är det stängda läget",
			oppningsmitt ~= nil and math.abs(oppningsmitt.X - stangdCF.Position.X)
				+ math.abs(oppningsmitt.Y - stangdCF.Position.Y)
				+ math.abs(oppningsmitt.Z - stangdCF.Position.Z) < 1e-6)
		DorrService.satLage(blad, false)
		local x2, y2 = karta(blad.CFrame.Position)
		check(id .. ": stängd igen — exakt där den stod, och kolliderar",
			math.abs(x2 - x0) < 1e-6 and math.abs(y2 - y0) < 1e-6 and blad.CanCollide == true)
	end
end

print("\n4. Fasadens dörrar svänger som förut")
local fasad = DorrService.dorrar()[1]
check("det finns en fasaddörr", fasad ~= nil)
if fasad then
	local yaw0 = (fasad.CFrame :: any).Yaw or 0
	DorrService.satLage(fasad, true)
	local yaw1 = (fasad.CFrame :: any).Yaw or 0
	check("fasaddörren vrids ~85° när den öppnas", math.abs(math.abs(yaw1 - yaw0) - math.rad(85)) < 1e-3,
		string.format("%.1f°", math.deg(yaw1 - yaw0)))
	DorrService.satLage(fasad, false)
end

if fails > 0 then
	print(string.format("\n%d FEL", fails))
	error("boxdorr.spec: " .. fails .. " fel")
end
print("\nboxdorr.spec: alla gröna")
