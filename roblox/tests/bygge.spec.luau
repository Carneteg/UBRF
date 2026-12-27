--!nostrict
--[[
	Kör byggskriptet på riktigt och mäter vad det producerade.

	Review 02 krävde bevis för att den generade miljön faktiskt byggs, inte
	bara att den kompilerar. Det här är så nära det går utan Studio: BuildKit,
	Geometri, UBRFKomplex och Anlaggningen körs mot Roblox-stubbar, och sedan
	mäts delarna som kom ut — antal, position, storlek och om något solitt står
	i vägen för cirkulationen.

	Vad den INTE ersätter: Studio. Utseende, material, ljus, prestanda och
	skärmdumparna finns inte här, och gaten är inte parity-ready förrän någon
	kört den där.

	Kör: python3 roblox/tests/build.py tests/bygge.spec.luau
	     && luau roblox/tests/.build/bygge.spec.luau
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

local M = BuildKit.M            -- studs per meter
local modell = workspace:FindFirstChild("Anläggning"):FindFirstChild("UBRF")

print("Byggskriptet kördes utan fel")
check("modellen finns i workspace", modell ~= nil)

--[[ DELARNA, alltså det som har en kropp i världen. Filtret är nytt och
	det behövdes: skyltarna bär sedan #162 en `SurfaceGui` med en
	`TextLabel`, och de har varken `CFrame` eller `CanCollide` — men en
	`UDim2` som `Size`. Utan filtret räknade `fot()` `UDim2.X / 2` och en
	etikett kunde spärra en gångrutt. Varje `fot`-anrop i den här specen
	förutsätter en del; nu får den bara delar. ]]
local delar = {}
for _, d in ipairs(modell:GetDescendants()) do
	if d:IsA("BasePart") then table.insert(delar, d) end
end
check("den byggde faktiskt något", #delar > 200, #delar .. " delar")

--[[ Delarnas fotavtryck i METER, tillbaka i KARTANS koordinater.

	Världen byggs i kartans ram och vänds sedan en gång till en högerhänt
	Y-upp-värld där norr är −Z (se `BuildKit.tomtlage`). Vägen tillbaka går
	genom `BuildKit.tomtkoord`, så att provet läser samma ram som
	`references/SITEPLAN.md` och `src/site.js` — annars hade varje
	nord–syd-jämförelse här mätt en spegelbild.

	Nordkanten och sydkanten byter plats i och med vändningen: den lägsta
	site-y:n ligger nu på delens STÖRSTA världs-Z. ]]
local bas = (modell :: any).PrimaryPart.CFrame
local function fot(d)
	local p, s = d.CFrame.Position, d.Size
	local x, y = BuildKit.tomtkoord(bas, Vector3.new(p.X - s.X / 2, 0, p.Z + s.Z / 2))
	return { x = x, y = y,
		w = s.X / M, h = s.Z / M,
		z0 = (p.Y - s.Y / 2) / M, z1 = (p.Y + s.Y / 2) / M }
end

--[[ ── EN STRUKTUR MÄTS SOM SPANN, INTE SOM ANTAL DELAR ────────────────

	Flera prov här räknade DELAR med ett visst namn som mått på en
	struktur: "panelen byggdes på EN långsida" var `antal == 1`. Det höll
	så länge varje vägg var precis en låda.

	P0-6 ändrade det. En genomgående port måste vara fri hela vägen, också
	från det som står innanför väggen, så `Övre långvägg`, `Väggläkt` och
	sargen delas numera vid portarna. Antalet delar säger därför ingenting
	längre — men LÄNGDEN gör det, och den säger dessutom mer: strukturen
	ska täcka hela sin sida UTOM vid de öppningar som står i kanon.

	`spannFor` läser exakta namn (inte delsträngar, som `raknaNamn`) och
	ger antal, summerad längd och yttre utsträckning längs strukturens egen
	långaxel. ]]
local function spannFor(namn)
	local n, summa, lo, hi = 0, 0, 1e9, -1e9
	for _, d in ipairs(delar) do
		if d.Name == namn and d:IsA("BasePart") then
			local f = fot(d)
			local langs = math.max(f.w, f.h)
			local mitt = if f.w > f.h then f.x + f.w / 2 else f.y + f.h / 2
			n += 1
			summa += langs
			lo = math.min(lo, mitt - langs / 2)
			hi = math.max(hi, mitt + langs / 2)
		end
	end
	if n == 0 then return { n = 0, summa = 0, lo = 0, hi = 0, spann = 0 } end
	return { n = n, summa = summa, lo = lo, hi = hi, spann = hi - lo }
end

--[[ Summan av de genomgående öppningarna på en sida som ligger inom ett
	givet spann. Talen kommer ur UBRFKomplex, inte ur bygget. ]]
local function oppningsbredd(husId, sida, lo, hi)
	local hus
	for _, b in ipairs(UBRFKomplex.byggnader) do
		if b.id == husId then hus = b end
	end
	local summa = 0
	for _, o in ipairs((hus and hus.oppningar) or {}) do
		--[[ Fönsterprovet står utskrivet här: `arFonsterTyp` deklareras
			längre ned i filen, och en local som deklareras EFTER en funktion
			är inte samma namn inuti den. Första versionen kallade därför en
			nil och specen dog mitt i. ]]
		local fonster = o.typ == "fonster" or o.typ == "rund" or o.typ == "valv"
		if o.sida == sida and not fonster and (o.z0 or 0) <= 0.001 then
			local x, z, al = Geometri.oppningsHorn(hus.rekt, o.sida, o.u, o.b)
			local a0 = if al == "X" then x else z
			local a1 = a0 + o.b
			a0, a1 = math.max(a0, lo), math.min(a1, hi)
			if a1 > a0 then summa += a1 - a0 end
		end
	end
	return summa
end

local function raknaNamn(monster)
	local n = 0
	for _, d in ipairs(delar) do
		if string.find(d.Name, monster, 1, true) then n += 1 end
	end
	return n
end
-- Exakt namn, inte delsträng: "Slutet rum sluten_volym" får inte räkna
-- "Slutet rum sluten_volym_v" som en träff.
local function raknaExakt(namn)
	local n = 0
	for _, d in ipairs(delar) do
		if d.Name == namn then n += 1 end
	end
	return n
end

print("\nByggnadsmassan")

--[[ #162: fasaden byggs sedan blockeraren som SEGMENT runt dörrarna, så
	"exakt en del per sida" gäller inte längre. Att bara räkna ner kravet till
	">= 1" hade tappat det specen faktiskt vaktade: att huset är SLUTET.

	Därför mäts nu i stället väggens SUMMERADE LÄNGD per sida. Den ska vara
	sidans längd minus precis de öppningar man går igenom. Blir summan för
	kort är huset öppet någon annanstans än i en dörr; blir den för lång är
	dörren igenmurad — och det senare är exakt felet Tobias hittade i
	Studio, så det är den riktning som måste kunna bli röd. ]]
local function arFonsterTyp(typ)
	return typ == "fonster" or typ == "rund" or typ == "valv"
end

-- Summerad längd (m) av delarna med EXAKT det namnet, längs sin egen axel.
local function vagglangd(namn, along)
	local s = 0
	for _, d in ipairs(delar) do
		if d.Name == namn then
			s += (if along == "X" then d.Size.X else d.Size.Z) / M
		end
	end
	return s
end

--[[ ── OCH GRANNENS DÖRR ÄR OCKSÅ EN LUCKA ────────────────────────────

	P0-6 ur Tobias andra Studio-test. Hästgången — passagen mellan stallet
	och ridhuset — har inga egna öppningar i datan, för den ÄR en passage:
	ridhusets `portbla` i öster och stallets `portbla` i väster är dess
	ändar, och de ligger exakt mitt för varandra. Hästgångens egna väggar
	stod ändå kvar mellan dem, och det här provet var GRÖNT hela tiden
	eftersom det bara räknade byggnadens EGNA öppningar.

	Regeln är därför utvidgad, av samma skäl som stod här från början —
	"en igenmurad dörr är exakt felet Tobias hittade": möts två väggplan
	går en genomgående öppning i den ena genom BÅDA. Talen kommer ur
	`UBRFKomplex`, inte ur byggkoden; provet räknar själv. ]]
local VAGGMOTE_M = 0.6

local function vaggplanFor(r, sida)
	if sida == "S" then return r.y, "X"
	elseif sida == "N" then return r.y + r.h, "X"
	elseif sida == "W" then return r.x, "Z"
	else return r.x + r.w, "Z" end
end

--[[ Spannen längs väggens egen axel, grannarnas inräknade och klippta mot
	väggens utsträckning. Union, så att två sammanfallande öppningar inte
	räknas dubbelt. ]]
local function luckspann(b, sida)
	local plan, along = vaggplanFor(b.rekt, sida)
	local minA = if along == "X" then b.rekt.x else b.rekt.y
	local maxA = minA + (if along == "X" then b.rekt.w else b.rekt.h)

	local spann = {}
	local function las(hus, s2)
		for _, o in ipairs(hus.oppningar or {}) do
			if o.sida == s2 and not arFonsterTyp(o.typ) and (o.z0 or 0) <= 0.001 then
				local x, z, al = Geometri.oppningsHorn(hus.rekt, o.sida, o.u, o.b)
				local a0 = if al == "X" then x else z
				local a1 = a0 + o.b
				a0, a1 = math.max(a0, minA), math.min(a1, maxA)
				if a1 > a0 then table.insert(spann, { a0, a1 }) end
			end
		end
	end
	las(b, sida)
	for _, granne in ipairs(UBRFKomplex.byggnader) do
		if granne.id ~= b.id then
			for _, s2 in ipairs({ "N", "S", "E", "W" }) do
				local plan2, along2 = vaggplanFor(granne.rekt, s2)
				if along2 == along and math.abs(plan2 - plan) <= VAGGMOTE_M then
					las(granne, s2)
				end
			end
		end
	end

	table.sort(spann, function(p, q) return p[1] < q[1] end)
	local summa, kant = 0, -1e9
	for _, sp in ipairs(spann) do
		local a0 = math.max(sp[1], kant)
		if sp[2] > a0 then summa += sp[2] - a0; kant = sp[2] end
	end
	return summa
end

local SIDNAMN = { S = "syd", N = "norr", W = "vast", E = "ost" }
for _, b in ipairs(UBRFKomplex.byggnader) do
	for _, sida in ipairs({ "S", "N", "W", "E" }) do
		local along = if sida == "S" or sida == "N" then "X" else "Z"
		local hel = if along == "X" then b.rekt.w else b.rekt.h
		local hal = luckspann(b, sida)
		local namn = b.id .. " " .. SIDNAMN[sida]
		local matt = vagglangd(namn, along)
		check(("%s: %s är sluten utom i sina dörrar"):format(b.id, SIDNAMN[sida]),
			math.abs(matt - (hel - hal)) < 0.02,
			("%.2f m mur, väntat %.2f (sida %.2f − %.2f dörr)"):format(matt, hel - hal, hel, hal))
	end
end

--[[ Varje lucka ska ha ett överstycke, annars är dörren en glugg upp till
	nocken. Räknas per byggnad: en dörr som är exakt lika hög som väggen får
	inget överstycke, och det finns ingen sådan i datan i dag. ]]
for _, b in ipairs(UBRFKomplex.byggnader) do
	local vantade = 0
	for _, o in ipairs(b.oppningar or {}) do
		if not arFonsterTyp(o.typ) and (o.z0 or 0) <= 0.001 and b.hV > o.h + 0.001 then
			vantade += 1
		end
	end
	if vantade > 0 then
		local fanns = 0
		for _, d in ipairs(delar) do
			if d.Name:find(" överstycke", 1, true) and d.Name:sub(1, #b.id) == b.id then
				fanns += 1
			end
		end
		check(("%s: varje dörrlucka har ett överstycke"):format(b.id), fanns == vantade,
			("%d överstycken mot %d luckor"):format(fanns, vantade))
	end
end

check("taken byggdes", raknaNamn("Takfall") == #UBRFKomplex.byggnader * 2,
	raknaNamn("Takfall") .. " takfall för " .. #UBRFKomplex.byggnader .. " hus")

--[[ ══ STALLETS PANEL (#496) ═══════════════════════════════════════════
	Listen och de stående skivorna mäts mot FASADPANEL ur src/site.js. Stubbens
	CFrame bär bara läge och yaw, så VRIDNINGEN mäts på storleken: skivorna
	har sin höjd på en annan lokal axel än Y. Riktningen på bräderna ser bara Studio. ]]
do
	local st
	for _, b in ipairs(UBRFKomplex.byggnader) do if b.id == "stall" then st = b end end
	local P = UBRFKomplex.fasadpanel.stall
	local listor, langsidor, tackt, fel = 0, 0, { syd = 0, norr = 0 }, {}
	for _, d in ipairs(delar) do
		local s = { X = d.Size.X / M, Y = d.Size.Y / M, Z = d.Size.Z / M }
		local y = d.CFrame.Position.Y / M
		if d.Name == "Panellist" then
			listor += 1
			if math.abs(y - P.listZ) > 0.001 then table.insert(fel, "listens höjd") end
		elseif d.Name:sub(1, #"Stående panel ") == "Stående panel " then
			local sida = d.Name:sub(#"Stående panel " + 1)
			local gavel = tackt[sida] ~= nil
			local hojd = if gavel then s.X else s.Z
			if math.abs(y - hojd / 2 - P.listZ) > 0.001 then table.insert(fel, sida .. " underkant") end
			if gavel then
				--[[ Remsan ska nå takfallet i sin HÖGSTA punkt (annars syns
					släta kilar), men inte sticka upp genom taket: dess
					översida ligger 0,30 m över linjen (utsprång 0,4 m). ]]
				tackt[sida] += s.Y
				local x = BuildKit.tomtkoord(bas, d.CFrame.Position) - st.rekt.x
				local lut = (st.hN - st.hV) / (st.rekt.w / 2)
				local mitt = math.abs(x - st.rekt.w / 2)
				local hogst = st.hN - lut * math.max(0, mitt - s.Y / 2)
				local lagst = st.hN - lut * (mitt + s.Y / 2)
				local topp = y + hojd / 2
				if topp < hogst - 0.001 then table.insert(fel, sida .. " lämnar en slät kil") end
				if topp > lagst + 0.28 then table.insert(fel, sida .. " sticker upp genom taket") end
			else
				langsidor += 1
				if math.abs(s.Y - st.rekt.h) > 0.001 or math.abs(y + hojd / 2 - st.hV) > 0.001 then
					table.insert(fel, sida .. " mått")
				end
			end
			if d.CanCollide or d.CanQuery then table.insert(fel, sida .. " går att ta i") end
			if d.Color ~= st.fargV then table.insert(fel, sida .. " färg") end
			if d.Material ~= Enum.Material.WoodPlanks then table.insert(fel, sida .. " material") end
		end
	end
	check("stallets stående panel täcker allt över listen, på alla sidor",
		listor == 4 and langsidor == 2 and #fel == 0
			and math.abs(tackt.syd - st.rekt.w) < 0.001 and math.abs(tackt.norr - st.rekt.w) < 0.001,
		("%d lister, %d långsidor, gavlar %.2f och %.2f av %.2f m%s"):format(listor, langsidor,
			tackt.syd, tackt.norr, st.rekt.w, if #fel > 0 then (", %d FEL, första: %s"):format(#fel, fel[1]) else ""))
	local slata = 0
	for _, d in ipairs(delar) do
		for _, sida in pairs(SIDNAMN) do
			if d.Name == "stall " .. sida and d.Material ~= Enum.Material.WoodPlanks then slata += 1 end
			if d.Name == "ridhus " .. sida and d.Material == Enum.Material.WoodPlanks then slata += 1 end
		end
	end
	check("bara stallets väggar är av trä, inte ridhusets plåt", slata == 0, slata .. " fel")
end

--[[ ══ RIDHUSETS LIST (#498) ═══════════════════════════════════════════
	Läge och längd mäts mot FASADLIST. LUTNINGENS riktning kan stubben inte
	bära (dess CFrame har bara läge och yaw); den mäts i den riktiga motorn,
	i qa/runtime/smoke.luau. ]]
do
	local rh
	for _, b in ipairs(UBRFKomplex.byggnader) do if b.id == "ridhus" then rh = b end end
	local L, r = UBRFKomplex.fasadlist.ridhus, rh.rekt
	local fel, antal = {}, 0
	for _, d in ipairs(delar) do
		if d.Name == "Fasadlist" then
			antal += 1
			local a, b = L.punkter[antal], L.punkter[antal + 1]
			if not b then break end
			local x, y = BuildKit.tomtkoord(bas, d.CFrame.Position)
			local z = d.CFrame.Position.Y / M
			local langd = math.sqrt((b[1] - a[1]) ^ 2 + (b[2] - a[2]) ^ 2)
			if math.abs(r.x + r.w - x - (a[1] + b[1]) / 2) > 0.001 or math.abs(z - (a[2] + b[2]) / 2) > 0.001 then
				table.insert(fel, "läge " .. antal)
			end
			if math.abs(y - (r.y + r.h + L.ut / 2)) > 0.001 then table.insert(fel, "sitter inte på norra gaveln") end
			if math.abs(d.Size.X / M - langd) > 0.001 or math.abs(d.Size.Y / M - L.listH) > 0.001 then
				table.insert(fel, "mått " .. antal)
			end
			if d.CanCollide or d.CanQuery or d.CanTouch then table.insert(fel, "går att ta i") end
			if d.Color ~= rh.svart then table.insert(fel, "färg") end
		end
	end
	check("ridhusets svarta list sitter på norra gaveln, efter punkterna i site.js",
		antal == #L.punkter - 1 and #fel == 0, antal .. " sträckor " .. table.concat(fel, ", "))
end

check("dörrmarkörerna byggdes", raknaNamn("Dörr ") == #UBRFKomplex.dorrar,
	raknaNamn("Dörr ") .. " st")

do
	-- Ligger hästgångens väggar verkligen mellan husen i den byggda modellen?
	local hg = nil
	for _, d in ipairs(delar) do
		if d.Name == "hastgang vast" then hg = fot(d) end
	end
	-- Läget LÄSES UR ridhusets fotavtryck. 143 stod hårdkodat här och föll när
	-- ridhusets mätta bredd flyttade östväggen till 144,57 — fast gången satt
	-- precis rätt. Tredje testet i sviten med samma sjuka.
	local rh
	for _, b in ipairs(UBRFKomplex.byggnader) do
		if b.id == "ridhus" then rh = b.rekt end
	end
	check("hästgångens västvägg står vid ridhusets östvägg",
		hg ~= nil and rh ~= nil and math.abs(hg.x - (rh.x + rh.w)) < 0.05,
		hg and rh and string.format("gången x = %.2f, ridhusets östvägg x = %.2f",
			hg.x, rh.x + rh.w) or "hittades inte")
end

print("\nStallets insida")

check("fyra boxrader byggdes", raknaNamn("Boxfront W") > 0 and raknaNamn("Boxfront MA") > 0
	and raknaNamn("Boxfront MB") > 0 and raknaNamn("Boxfront E") > 0,
	string.format("W %d, MA %d, MB %d, E %d fronter", raknaNamn("Boxfront W"),
		raknaNamn("Boxfront MA"), raknaNamn("Boxfront MB"), raknaNamn("Boxfront E")))

--[[ Tvärkorridoren (`tvar`) byggs som ett stråk per gång (PO-referens
	stall-efter-pausrum-po-v1), inte som en platta: den räknas som två. ]]
do
	local vantade = 0
	for _, g in ipairs(UBRFKomplex.stall.gangytor) do vantade += (if g.tvar then 2 else 1) end
	check("två gångar och tvärkorridoren fick golv",
		raknaNamn("Stallgång") == vantade,
		raknaNamn("Stallgång") .. " gångytor mot " .. vantade .. " väntade")
end

--[[ De här fyra testerna finns för att KNOWN MISMATCH-en ska smälla om den
	kommer tillbaka. Roblox byggde fronterna i brunt trä medan fotona och
	webben visade mörk antracit i galvad ram, och ingen spec märkte det —
	specen mätte att fronter FANNS, inte vad de var gjorda av.

	Alla fyra läser det delade G.identitet, inte avskrivna tal. Ett test som
	skriver av färgen mäter ett minne av datan i stället för datan. ]]
local function forstaNamn(monster)
	for _, d in ipairs(delar) do
		if string.find(d.Name, monster, 1, true) then return d end
	end
	return nil
end
local function sammaFarg(a, b)
	return a ~= nil and b ~= nil
		and math.abs(a.R - b.R) < 0.01 and math.abs(a.G - b.G) < 0.01
		and math.abs(a.B - b.B) < 0.01
end

local BFI = UBRFKomplex.identitet.stall.boxfront
local SGI = UBRFKomplex.identitet.stall.stallgang

do
	local f = forstaNamn("Boxfront W")
	check("boxfronten har den mätta panelfärgen, inte en egen",
		sammaFarg(f and f.Color, BFI.heldel),
		f and string.format("rgb(%d,%d,%d)", f.Color.R * 255, f.Color.G * 255,
			f.Color.B * 255) or "hittades inte")
end

do
	--[[ Reglarna går över frontens FASTA del (2026-11-28): över öppningen
		sitter skjutdörrens egen ram, som i fotot och på webben. Längden är
		alltså fronten minus dörren — boxdorr.spec mäter sidan. ]]
	local r = forstaNamn("Frontregel")
	local BFD0 = (UBRFKomplex.identitet.stall.boxfront :: any).dorr
	local fastLangd = UBRFKomplex.stall.boxB - 0.16 - (BFD0 and BFD0.bredd or 0)
	check("fronten har vågräta reglar med luft emellan, inte en tät skiva",
		r ~= nil and math.abs(r.Size.Z / M - fastLangd) < 0.01
			and math.abs(r.Size.Y / M - BFI.regelD) < 0.01,
		r and string.format("%.2f x %.2f m", r.Size.Y / M, r.Size.Z / M) or "saknas")
	check("antalet reglar per box följer datan",
		raknaNamn("Frontregel") == raknaNamn("Boxfront ") * BFI.reglar,
		raknaNamn("Frontregel") .. " reglar på " .. raknaNamn("Boxfront ") .. " fronter")
end

do
	local b = forstaNamn("Limträbalk")
	local pl = forstaNamn("Stalltak plåt")
	check("limträstommen byggdes i den mätta tonen",
		sammaFarg(b and b.Color, SGI.limtra),
		b and "finns" or "SAKNAS — taket är stallgångens tydligaste drag")
	check("takplåten byggdes i den mätta tonen",
		sammaFarg(pl and pl.Color, SGI.takplat), pl and "finns" or "SAKNAS")
end

check("pendelarmaturerna över gångarna byggdes",
	raknaNamn("Stallarmatur") > 0,
	raknaNamn("Stallarmatur") .. " st — de gör undertaket läsbart i i05")

do
	local gy = forstaNamn("Stallgång")
	check("gången har den mätta markstensfärgen, inte en egen",
		sammaFarg(gy and gy.Color, UBRFKomplex.stall.gangSten),
		gy and string.format("rgb(%d,%d,%d)", gy.Color.R * 255, gy.Color.G * 255,
			gy.Color.B * 255) or "hittades inte")
end

check("stallklockan byggdes", raknaNamn("Stallklocka") == 1,
	raknaNamn("Stallklocka") .. " st")

--[[ KLUBBRUMMEN är rum: brandplanen ritar dem som rum och stall-inne-01..04
	visar slutna rum. SERVICEBUKTARNA är det inte — det testet krävde förut
	att SPOLSPILTA byggdes som en namngiven volym, alltså precis den täta låda
	som underkändes i spelarvyn. Ett test kan låsa fast ett fel, och det här
	gjorde det. Nu mäts det som källorna visar. ]]
--[[ Omgranskat 2026-09-03: separata fönster per väggfält, inte ett band. ]]
do
	local falt = Geometri.ridhusFalt(UBRFKomplex.ridhus)
	local vantade = 0
	for _, f in ipairs(falt) do
		if math.min(UBRFKomplex.identitet.ridhus.fonsterband.faltBredd or 3.0, (f[2] - f[1]) - 1.0) >= 0.8 then vantade += 1 end
	end
	check("ridhusets fönster byggdes ett per väggfält, inget löpande band",
		raknaNamn("Ridhus fönster ") == vantade and vantade > 5 and raknaNamn("Ridhus fönsterband") == 0,
		string.format("%d fönster mot %d fält", raknaNamn("Ridhus fönster "), vantade))
	check("väggpelarna står på fältgränserna på båda långsidorna",
		raknaNamn("Väggpelare W") == raknaNamn("Väggpelare E") and raknaNamn("Väggpelare W") >= #falt - 1
			and raknaNamn("Väggpelare W") > 5,
		string.format("%d W, %d E, %d fält", raknaNamn("Väggpelare W"), raknaNamn("Väggpelare E"), #falt))
end

--[[ KLUBBDELEN ur utrymningsplanen, rättad av Product Owner 2026-09-03.

	Provet hette "klubbrummen byggdes som rum" och räknade tre lådor med
	rätt namn. Det låste fast fel sak: rummen är golv man går på, och det
	som ska stämma är väggarna, dörrarna, rutten och rummens inbördes lägen
	— det Tobias beskrev från sin egen runda. ]]
do
	local S = UBRFKomplex.stall
	local K = S.klubb
	local function rum(id)
		for _, r in ipairs(K.rum) do if r.id == id then return r end end
		return nil
	end
	local function vagg(id)
		for _, v in ipairs(K.vaggar) do if v.id == id then return v end end
		return nil
	end

	-- 1 · Varje vägg byggdes i precis så många bitar som dess öppningar ger.
	for _, v in ipairs(K.vaggar) do
		local bitar = Geometri.vaggBitar(v)
		local byggda = raknaNamn("Klubbvägg " .. v.id .. ":")
		-- GLASS bygger två delar per bit: bröstningen och glaset över den
		local vantat = #bitar * (if v.primitiv == "GLASS" then 2 else 1)
		check(string.format("klubbväggen %s byggdes i planens bitar", v.id),
			byggda == vantat, string.format("%d byggda mot %d i datan", byggda, vantat))
	end

	--[[ 2 · Den genomgående väggen har BARA planens två dörrar. Samma prov
		som fällde `foljGangar` förra rundan, nu på rätt vägg: öppen bredd i det
		BYGGDA mot summan av de deklarerade öppningarna. Fler hål faller,
		färre likaså. ]]
	local genom = vagg("genomgaende")
	check("den genomgående väggen finns i datan", genom ~= nil)
	local inre = nil
	if genom then
		local murat = 0
		for _, d in ipairs(delar) do
			if string.find(d.Name, "Klubbvägg genomgaende:", 1, true) then murat += fot(d).w end
		end
		local hal = 0
		for _, o in ipairs(genom.oppningar) do
			hal += math.min(o.x1, S.bredd) - math.max(o.x0, 0)
			if o.id == "inre_entre" then inre = o end
		end
		check("den genomgående väggen har bara planens två dörrar",
			#genom.oppningar == 2 and math.abs((S.bredd - murat) - hal) < 0.15,
			string.format("%.2f m öppet, planen anger %.2f m i %d dörrar",
				S.bredd - murat, hal, #genom.oppningar))
		--[[ Tobias: "rakt fram genom den inre entrén kommer man in i
			stallgång A". Dörren måste alltså överlappa gång A:s x-intervall,
			inte en boxrad. Mätt mot samma `gangar` som bygget använder. ]]
		local A = S.gangar.A
		check("den inre entrén mynnar rakt i stallgång A",
			inre ~= nil and inre.x1 > A.x0 + 0.05 and inre.x0 < A.x1 - 0.05,
			inre and string.format("dörren x %.1f–%.1f, gång A x %.2f–%.2f",
				inre.x0, inre.x1, A.x0, A.x1) or "ingen inre entré i datan")
	end

	--[[ 3 · RUTTEN Tobias beskrev, provad mot det BYGGDA: entrén i gaveln →
		uppehållsrummet → lobbyn mellan toaletterna → den inre entrén → gång A.
		Ingen kolliderande del under mankhöjd får stå på någon provpunkt. Muras
		en dörr igen, eller byggs ett rum som låda, faller det här. ]]
	local rutt = {
		{ 4.55, 69.0 }, { 4.55, 66.5 }, { 4.5, 63.0 }, { 4.5, 61.0 }, { 4.9, 58.5 },
		{ 4.55, 57.45 }, { 4.9, 56.0 }, { 5.5, 53.5 }, { 5.5, 50.0 },
	}
	local blockerad = nil
	for _, p in ipairs(rutt) do
		local px, py = S.origo.x + p[1], S.origo.y + p[2]
		for _, d in ipairs(delar) do
			if d.CanCollide then
				local f = fot(d)
				--[[ Golvplattor och trösklar räknas inte: något man snubblar
					på är inte en vägg. Det som spärrar en rutt är delar som når
					över knähöjd och är mer än en platta tjocka. ]]
				local sparrar = f.z1 - f.z0 > 0.3 and f.z1 > 0.6 and f.z0 < 1.7
				if sparrar and px > f.x and px < f.x + f.w and py > f.y and py < f.y + f.h then
					blockerad = blockerad or string.format("%s vid (%.1f, %.1f)", d.Name, p[1], p[2])
				end
			end
		end
	end
	check("rutten entré → uppehållsrum → inre entré → gång A är fri från solitt",
		blockerad == nil, blockerad or (#rutt .. " provpunkter fria"))

	--[[ 4 · Rummens inbördes lägen, som Tobias gav dem. "Vänster" är gående
		riktning söderut från parkeringen, alltså öster. ]]
	local U, T, SK = rum("uppehallsrum"), rum("teorisal"), rum("sadelkammare")
	local W1, W2, SV = rum("wc_v"), rum("wc_o"), rum("sluten_volym")
	check("planens klubbrum finns i datan",
		U and T and SK and W1 and W2 and SV)
	if U and T and SK and W1 and W2 and SV and inre then
		check("teorisalen ligger till vänster om uppehållsrummet (öster)",
			T.rekt.x >= U.rekt.x + U.rekt.w - 0.01,
			string.format("teorisal x %.1f, uppehållsrummets östkant %.1f", T.rekt.x, U.rekt.x + U.rekt.w))
		check("sadelkammaren nås vänster och sedan höger: öster om uppehållsrummet, söder om teorisalen",
			SK.rekt.x >= U.rekt.x + U.rekt.w - 0.01 and SK.rekt.y + SK.rekt.h <= T.rekt.y + 0.01)
		check("toaletterna sitter en på var sida om den inre entrén",
			W1.rekt.x + W1.rekt.w <= inre.x0 + 0.01 and W2.rekt.x >= inre.x1 - 0.01
				and W1.rekt.y < K.y0 + 0.01 and W2.rekt.y < K.y0 + 0.01,
			string.format("WC x %.1f–%.1f | dörr %.1f–%.1f | WC x %.1f–%.1f",
				W1.rekt.x, W1.rekt.x + W1.rekt.w, inre.x0, inre.x1, W2.rekt.x, W2.rekt.x + W2.rekt.w))
		check("planens symbolruta byggs som namnlös sluten volym — inget trapphus, ingen trappa i Stallhuset",
			SV.stangt == true and (SV.label == nil or SV.label == "")
				and raknaExakt("Slutet rum sluten_volym") == 1
				and rum("trapphus") == nil and raknaNamn("Slutet rum trapphus") == 0
				and raknaNamn("Trappsteg") == 0,
			string.format("label %q, %d slutna volymer, %d trapphus, %d trappsteg",
				tostring(SV.label), raknaExakt("Slutet rum sluten_volym"),
				raknaNamn("Slutet rum trapphus"), raknaNamn("Trappsteg")))
		check("Ö-toaletten är sluten tills dess dörr är belagd",
			W2.stangt == true and raknaNamn("Slutet rum wc_o") == 1)
	end
end

--[[ Etikettplattor bara för rum som har ett namn. Rum med `label = ""` är
	avsiktligt namnlösa (funktion REFERENCE GAP): webben ritar ingen text för
	dem, och Roblox får inte bygga en tom "Rumsetikett "-platta — det vore
	Roblox-egen geometri i rum som ska vara tomma. Tom sträng är sann i Luau,
	så bygget måste pröva längden, inte bara att fältet finns. ]]
do
	local S2, R3 = UBRFKomplex.stall, UBRFKomplex.ridhus
	local vantade, namnlosa = 0, 0
	for _, block in ipairs({ S2.klubb, R3.entrehall }) do
		for _, r in ipairs(block.rum or {}) do
			if not r.stangt then
				if r.label ~= nil and r.label ~= "" then vantade += 1 else namnlosa += 1 end
			end
		end
	end
	local tomma, byggda = 0, 0
	for _, d in ipairs(delar) do
		if d.Name == "Rumsetikett " or d.Name == "Rumsetikett" then tomma += 1 end
		if string.find(d.Name, "Rumsetikett", 1, true) == 1 then byggda += 1 end
	end
	check("namnlösa öppna rum får ingen tom etikettplatta i Roblox",
		namnlosa > 0 and tomma == 0,
		string.format("%d namnlösa öppna rum, %d tomma plattor", namnlosa, tomma))
	--[[ Efter review 2026-09-04 08:50 (ChatGPT: "Remove player-facing room
		labels in reviewed interiors") har klubbdelen och entrédelen inga
		namngivna öppna rum alls — då ska antalet plattor vara exakt noll. ]]
	check("etikettplattor byggs för exakt de namngivna öppna rummen",
		byggda == vantade,
		string.format("%d plattor mot %d namngivna öppna rum", byggda, vantade))
end

--[[ Västväggens valvfönster inifrån (review 2026-09-04 08:50, blocker A):
	stall-inne-01:s komposition soffa–fönster–fotovägg kräver att fasadens
	W-valv syns på insidan av uppehållsrummet. Fasaden har två (u 2,6 och
	8,6 från norra gaveln), och rutan klipps under innertaket på 2,8. ]]
do
	local karm, glas = raknaNamn("Valvfönster inifrån, karm"), raknaNamn("Valvfönster inifrån, glas")
	check("västväggens två valvfönster byggs inifrån klubbdelen (karm + glas)",
		karm == 2 and glas == 2, string.format("%d karmar, %d glas", karm, glas))
	local under = true
	for _, d in ipairs(delar) do
		if d.Name == "Valvfönster inifrån, glas" and fot(d).z1 > 2.8 then under = false end
	end
	check("valvfönstrens insida slutar under innertaket (2,8 m)", under)
end

--[[ Inomhusläsbarhet: varje inre väggbit och sluten volym ska bära
	attributet `Genomsiktlig`, annars kan klientens Genomsikt inte tona den
	när den står mellan kameran och karaktären — och då försvinner spelaren
	bakom väggen igen (Product Owner 2026-09-03). ]]
do
	local med, utan = 0, 0
	for _, d in ipairs(delar) do
		local n = d.Name
		if n:find("Klubbvägg", 1, true) == 1 or n:find("Entrévägg", 1, true) == 1
			or n:find("Slutet rum", 1, true) == 1 then
			if d:GetAttribute("Genomsiktlig") == true then med += 1 else utan += 1 end
		end
	end
	check("inre väggbitar och slutna volymer bär attributet Genomsiktlig",
		utan == 0 and med > 20, string.format("%d med, %d utan", med, utan))
end

--[[ SPATIAL CANON v2 i bygget: varje Klubbvägg-bit och slutet rum bär
	CanonId/SourceId/Confidence/Primitiv (SCV2-02, SCV2-05), ingen del står i
	uppehållsrummets öppna yta (SCV2-01), och den återkallade volymen är
	inte byggd. ]]
do
	local S3 = UBRFKomplex.stall
	local o = S3.origo
	local zon = nil
	for _, z in ipairs(S3.klubb.oppna or {}) do if z.id == "stall_uppehall_open" then zon = z end end
	local utan, i_ytan, med = {}, {}, 0
	for _, d in ipairs(delar) do
		local n = d.Name
		if n:find("Klubbvägg", 1, true) == 1 or n:find("Slutet rum", 1, true) == 1 then
			local f = fot(d)
			-- bara stallets delar: klubbväggarna heter Klubbvägg, entrédelens Entrévägg
			local iStall = f.x >= o.x - 1 and f.x <= o.x + S3.bredd + 1 and f.y >= o.y - 1 and f.y <= o.y + S3.langd + 1
			if iStall then
				if d:GetAttribute("CanonId") and d:GetAttribute("SourceId") and d:GetAttribute("Confidence") and d:GetAttribute("Primitiv") then
					med += 1
				else
					table.insert(utan, n)
				end
				if zon then
					for _, q in ipairs(zon.rekt) do
						local ox = math.min(f.x + f.w, o.x + q.x + q.w) - math.max(f.x, o.x + q.x)
						local oy = math.min(f.y + f.h, o.y + q.y + q.h) - math.max(f.y, o.y + q.y)
						if ox > 0.12 and oy > 0.12 then table.insert(i_ytan, n) end
					end
				end
			end
		end
	end
	check("SCV2-02/05: alla klubbväggar och slutna volymer i stallet bär kanon-attribut i Roblox",
		#utan == 0 and med > 10, #utan > 0 and table.concat(utan, ", ") or (med .. " delar med provenance"))
	check("SCV2-01: ingen byggd vägg eller volym står i uppehållsrummets öppna yta",
		#i_ytan == 0, #i_ytan > 0 and table.concat(i_ytan, ", ") or "ytan är fri")
	check("den återkallade volymen och det lilla rummet är inte byggda",
		raknaExakt("Slutet rum sluten_volym_v") == 0 and raknaExakt("Slutet rum litet_rum") == 0)
end

--[[ HÄSTFÖRBINDELSEN bryter BARA västra boxraden — Product Owner 2026-09-03:
	"hästförbindelsen bryter boxraden ungefär på mitten". Planen visar
	mittraderna och östra raden obrutna förbi samma höjd. Spelet hade en
	tvärgång genom alla fyra rader; den är borta. ]]
do
	local S = UBRFKomplex.stall
	local b = S.brott and S.brott[1]
	check("brottet finns och ligger i västra raden", b ~= nil and b.rad == "W")
	if b then
		local rader = {}
		for _, r in ipairs(S.rader) do rader[r.id] = r end
		local nW, nMA = #Geometri.boxfack(S, rader.W), #Geometri.boxfack(S, rader.MA)
		check("västra raden har ett fack färre än mittraden",
			nW == nMA - 1, string.format("W %d, MA %d", nW, nMA))
		--[[ MITTRADERNA är obrutna. Det är planens mätta fakta och den
			hårda regeln: ingen korridor tvärs huset.

			ÖSTRA raden räknades hit fram till 2026-09-11. Tobias gick fram
			till den östra skjutporten i Studio och kom in i ett BÅS — porten
			fanns i fasaden men hade ingen passage bakom sig. Produktbeslutet
			på PR #162 är att den ska mynna i stallgången. Två ytterrader med
			var sitt brott mot var sin gång är inte en tvärkorridor: den
			kontrolleras nedan, rad för rad. ]]
		check("mittraderna är obrutna, lika många fack som planen",
			nMA == S.antalBoxar and #Geometri.boxfack(S, rader.MB) == S.antalBoxar,
			string.format("MA %d, MB %d mot %d", nMA,
				#Geometri.boxfack(S, rader.MB), S.antalBoxar))
		--[[ Och att de två brotten inte möts i en genomgående korridor:
			de ligger på olika höjd, med obruten boxrad mellan sig. ]]
		local bW, bE = nil, nil
		for _, x in ipairs(S.brott) do
			if x.rad == "W" then bW = x elseif x.rad == "E" then bE = x end
		end
		check("östra raden har ett brott, och det ligger vid skjutporten",
			bE ~= nil and bE.id == "ostport",
			bE and string.format("brott %.2f–%.2f", bE.y0, bE.y1) or "inget brott i E")
		check("de två brotten ligger inte i liv med varandra — ingen korridor tvärs huset",
			bW ~= nil and bE ~= nil and (bE.y0 >= bW.y1 - 0.01 or bW.y0 >= bE.y1 - 0.01),
			bW and bE and string.format("W %.2f–%.2f, E %.2f–%.2f",
				bW.y0, bW.y1, bE.y0, bE.y1) or "brott saknas")
		--[[ Mätt i det byggda: ingen boxfront i W-raden står i brottet, och
			minst en boxfront i mittraden gör det — annars är raden inte obruten. ]]
		local iW, iMA = 0, 0
		for _, d in ipairs(delar) do
			local f = fot(d)
			local overlappar = f.y < S.origo.y + b.y1 - 0.05 and f.y + f.h > S.origo.y + b.y0 + 0.05
			if overlappar and string.find(d.Name, "Boxfront W", 1, true) then iW += 1 end
			if overlappar and string.find(d.Name, "Boxfront MA", 1, true) then iMA += 1 end
		end
		--[[ ══ 52 MOT 49 ═══════════════════════════════════════════════

			Rapporterat som "tre saknas, odiagnostiserat" i P0-D. Det är
			ingen brist: den nominella rutan är 13 fack x 4 rader = 52, och
			de tre som inte byggs är EXAKT de moduler de två brotten skär.

			   W  modul 7      hästförbindelsen, 2,40 m
			   E  modul 8, 9   östra skjutporten, 3,60 m — en port som inte
			                   ryms i en 3,50 m modul tar två

			Mätningen räknar ut vilka modulnummer som saknas ur geometrin i
			stället för att skriva talet 49. Flyttas ett brott ändras
			numren, och då faller den här raden i stället för att en
			diskrepans upptäcks av en människa ett halvår senare. ]]
		local MODULER = { W = {}, MA = {}, MB = {}, E = {} }
		for _, r in ipairs(S.rader) do
			local finns = {}
			for _, f in ipairs(Geometri.boxfack(S, r)) do
				finns[math.floor((f.y0 - S.boxStartY) / S.boxB + 0.5) + 1] = true
			end
			for k = 1, S.antalBoxar do
				if not finns[k] then table.insert(MODULER[r.id], k) end
			end
		end
		local byggda = 0
		for _, r in ipairs(S.rader) do byggda += #Geometri.boxfack(S, r) end
		check("nominellt 13 x 4 = 52 boxmoduler",
			S.antalBoxar * #S.rader == 52,
			string.format("%d x %d", S.antalBoxar, #S.rader))
		check("hästförbindelsen tar modul 7 ur västra raden",
			#MODULER.W == 1 and MODULER.W[1] == 7,
			"W saknar " .. (table.concat(MODULER.W, ", ") ~= "" and table.concat(MODULER.W, ", ") or "inget"))
		check("skjutporten tar modul 8 och 9 ur östra raden",
			#MODULER.E == 2 and MODULER.E[1] == 8 and MODULER.E[2] == 9,
			"E saknar " .. (table.concat(MODULER.E, ", ") ~= "" and table.concat(MODULER.E, ", ") or "inget"))
		check("mittraderna tappar ingen modul",
			#MODULER.MA == 0 and #MODULER.MB == 0,
			string.format("MA saknar %d, MB saknar %d", #MODULER.MA, #MODULER.MB))
		check("52 minus de tre brutna modulerna är 49 byggda fack",
			byggda == 52 - 3, string.format("%d byggda", byggda))

		--[[ Och den byggda världen ska ha lika många boxdörrar som fack.
			En dörr utan fack eller ett fack utan dörr är samma sorts
			diskrepans, bara åt andra hållet. ]]
		local dorrar = 0
		for _, d in ipairs(delar) do
			if d:GetAttribute("UBRFBoxdorr") == true then dorrar += 1 end
		end
		check("en boxdörr per byggt fack", dorrar == byggda,
			string.format("%d dörrar mot %d fack", dorrar, byggda))

		check("ingen boxfront står i hästförbindelsens brott i västra raden", iW == 0, iW .. " fronter")
		check("mittraden fortsätter obruten förbi brottet", iMA >= 1, iMA .. " fronter")
		--[[ Samma mätning för östra skjutporten: ingen boxfront i brottet,
			och mittraden MB obruten förbi det. Det är den byggda sidan av
			Tobias fynd — en front kvar i porten är ett bås bakom porten. ]]
		if bE then
			local iE, iMB = 0, 0
			for _, d in ipairs(delar) do
				local f = fot(d)
				local ov = f.y < S.origo.y + bE.y1 - 0.05 and f.y + f.h > S.origo.y + bE.y0 + 0.05
				if ov and string.find(d.Name, "Boxfront E", 1, true) then iE += 1 end
				if ov and string.find(d.Name, "Boxfront MB", 1, true) then iMB += 1 end
			end
			check("ingen boxfront står i östra skjutportens brott", iE == 0, iE .. " fronter")
			check("mittraden MB fortsätter obruten förbi östportens brott", iMB >= 1, iMB .. " fronter")
		end
		--[[ Brottet och fasadens hästgångsdörr är EN förbindelse: dörren in
			till stallet (`dorrar.hastgang`) står inne i brottet. ]]
		local hd = nil
		for _, d in ipairs(S.dorrar) do if d.id == "hastgang" then hd = d end end
		check("hästgångens dörr står i brottet",
			hd ~= nil and hd.pos[2] > b.y0 and hd.pos[2] < b.y1,
			hd and string.format("dörr y %.2f, brott %.2f–%.2f", hd.pos[2], b.y0, b.y1) or "ingen dörr")
		local nE = #Geometri.boxfack(S, rader.E)
		check("webbens facklista och Roblox regel ger samma fack",
			S.fack ~= nil and #S.fack.W == nW and #S.fack.MA == nMA and #S.fack.E == nE,
			S.fack and string.format("webb W %d MA %d E %d, regel W %d MA %d E %d",
				#S.fack.W, #S.fack.MA, #S.fack.E, nW, nMA, nE) or "inget fack-fält")
	end
end

do
	local oppna = 0
	for _, r in ipairs(UBRFKomplex.stall.service) do
		if r.oppen then oppna += 1 end
	end
	check("servicebuktarna byggdes som ÖPPNA bukter, inte som täta lådor",
		oppna > 0 and raknaNamn("SPOLSPILTA") == 0
			and raknaNamn("SPÅNFÖRRÅD") == 0
			and raknaNamn("Buktpanel") == oppna,
		string.format("%d öppna, %d buktpaneler, %d täta volymer",
			oppna, raknaNamn("Buktpanel"),
			raknaNamn("SPOLSPILTA") + raknaNamn("SPÅNFÖRRÅD")))

	check("spolbommarna står fristående i bukten",
		raknaNamn("Spolbom") > 0, raknaNamn("Spolbom") .. " st")
	check("spånsäckarna byggdes", raknaNamn("Spånsäckar") > 0,
		raknaNamn("Spånsäckar") .. " st")
	check("rörstråket längs serviceväggen byggdes",
		raknaNamn("Servicerör") == oppna * 2,
		raknaNamn("Servicerör") .. " rör")
	--[[ PO-referens stall-efter-pausrum-po-v1 § Bortre ände: grå dubbeldörr
		(två blad med var sin ljus ruta) + skylt, och gavelns valvfönster
		inifrån med galler. ]]
	check("gaveldörrens två grå blad, rutorna och exit-skylten byggdes",
		raknaNamn("Gaveldörr blad") == 2 and raknaNamn("Gaveldagsljus") == 2 and raknaNamn("Exitskylt syd") == 1,
		string.format("%d blad, %d rutor, %d skylt", raknaNamn("Gaveldörr blad"), raknaNamn("Gaveldagsljus"), raknaNamn("Exitskylt syd")))
	check("södra gavelns valvfönster byggs inifrån med galler",
		raknaNamn("Gavelfönster inifrån, glas") == 2 and raknaNamn("Gavelfönster inifrån, galler") == 10,
		string.format("%d glas, %d gallerstänger", raknaNamn("Gavelfönster inifrån, glas"), raknaNamn("Gavelfönster inifrån, galler")))
	check("tvärkorridorens golv är gångarnas stråk, inte en heltäckande platta",
		raknaNamn("stråk A") == 1 and raknaNamn("stråk B") == 1)
end

--[[ Den blanka återvändsgränden: väggen mot servicedelen fick sina hål ur
	gångarnas lägen och blev tät framför varje boxrad. Testet mäter att
	planens egna öppningar faktiskt bryter väggen. ]]
do
	--[[ Väggen provet handlar om är den mot SERVICEDELEN — den som ska få hål
		av planen UTÖVER gångarnas. F02-A la till en vägg i klubbdelen som
		också har `oppningar` men som inte följer gångarna, och den plockades
		upp här i stället: 1 bit mot 3, alltså rött. Provet valde "sista
		väggen med öppningar", vilket råkade vara rätt så länge det bara fanns
		en. Villkoret är skärpt, inte lättat. ]]
	local vagg = nil
	for _, v in ipairs(UBRFKomplex.stall.tvarvaggar) do
		if v.oppningar ~= nil then vagg = v end
	end
	local utan = #Geometri.tvarvaggBitar(UBRFKomplex.stall)
	local med = if vagg then #Geometri.tvarvaggBitar(UBRFKomplex.stall, vagg) else utan
	check("tvärväggen öppnas av planens öppningar, inte bara av gångarna",
		vagg ~= nil and med > utan,
		string.format("%d bitar utan planens öppningar, %d med", utan, med))
end

--[[ Review 02: "no overlapping solid geometry blocks the intended
     circulation" och "major entrances/passages are usable". Två mätningar,
     därför att det finns två sätt att stänga en passage.

     1 · En vägg TVÄRS en gång. Den skulle bara nudda gångytans kant på
         djupet och glider igenom ett areamått — det var precis så den
         obrutna tvärväggen först slank förbi. Alltså mäts i stället att
         varje gång har ett verkligt gap i varje tvärvägg.
     2 · Något solitt som står MITT I en gångyta: en box, ett rum, en
         möbel. Där är area rätt mått, mätt mot en yta som krympts med
         väggtjockleken så att väggar längs kanten inte räknas som hinder. ]]
do
	local S = UBRFKomplex.stall

	-- 1 · Går varje gång genom varje tvärvägg?
	local vaggY = {}
	for _, d in ipairs(delar) do
		if string.find(d.Name, "Tvärvägg", 1, true) then
			local f = fot(d)
			local nyckel = string.format("%.1f", f.y)
			vaggY[nyckel] = vaggY[nyckel] or {}
			table.insert(vaggY[nyckel], f)
		end
	end

	local antalVaggar = 0
	for _ in pairs(vaggY) do antalVaggar += 1 end
	check("tvärväggarna byggdes", antalVaggar == #S.tvarvaggar,
		antalVaggar .. " vägglinjer")

	--[[ Tvärväggarna i den här listan ligger alla i boxhallen och ska ha ett
		hål där varje gång passerar. Klubbdelens väggar, som inte följer
		gångarna, ligger i `klubb.vaggar` och provas för sig ovan — det är
		därför flaggan `foljGangar` och dess prov är borta: ingen vägg i den här
		listan behöver undantaget längre. ]]
	for nyckel, bitar in pairs(vaggY) do
		for id, g in pairs(S.gangar) do
			local x0, x1 = S.origo.x + g.x0, S.origo.x + g.x1
			-- Täcker någon vägbit gångens mitt? Då är passagen murad.
			local mitt = (x0 + x1) / 2
			local murad = false
			for _, b in ipairs(bitar) do
				if mitt > b.x + 0.01 and mitt < b.x + b.w - 0.01 then murad = true end
			end
			check(string.format("gång %s går igenom tvärväggen vid y = %s", id, nyckel),
				not murad, string.format("gången x %.1f–%.1f", x0, x1))
		end
	end

	--[[ Ingen trappa och inget trapphus i Stallhuset.

		Planens symbol i klubbdelens ruta lästes en gång som en egen trappa upp,
		och en runda senare som ett "trapphus". Ingen av läsningarna har en
		oberoende källa. Den vertikala förbindelse som är belagd är ridhusets:
		läktarplanet, C-kortändans trappor och den glasade gången
		(`RIDHUSINNE.kortanda.trappor`). Rått foto/film slår en symboltolkning.

		Villkoren för den påhittade trappan är därför borta, inte omskrivna, och
		rutan bär varken namn eller skylt (`sluten_volym`, funktion REFERENCE
		GAP). Om någon vill ge den en funktion igen krävs verifierat underlag —
		inte bara en symbol i utrymningsplanen. ]]

	--[[ 2 · Står en BOX mitt i en gångyta?

	     Bara boxarna mäts här. Rummen — sadelkammare, uppehållsrum, teorisal,
	     spolspilta, spånförråd — ligger med flit inuti klubb- och
	     servicehallarnas gångytor: webbkoden behandlar gångytan som en grov
	     gångbar region och kolliderar sedan mot rummen var för sig
	     (`vandringKollision` i src/world.js). Att räkna dem som hinder vore
	     att mäta fel sak, och gjorde det första gången: sadelkammaren
	     flaggades som ett 9 m² blockage fast den är en vägg man går runt.

	     Att hallarna ändå går att gå i mäts i stället som fri yta nedan. ]]
	local KANT = 0.25                      -- väggtjocklek; kantnära räknas inte
	local varsta, var = 0, nil
	for _, d in ipairs(delar) do
		if d.CanCollide and string.find(d.Name, "Box", 1, true) then
			local f = fot(d)
			if f.z0 < 1.7 then                       -- under mankhöjd
				for i, g in ipairs(S.gangytor) do
					local gv = { x = S.origo.x + g.x + KANT, y = S.origo.y + g.y + KANT,
						w = g.w - 2 * KANT, h = g.h - 2 * KANT }
					local a = Geometri.overlapp(f, gv)
					if a > varsta then varsta, var = a, d.Name .. " i gångyta " .. i end
				end
			end
		end
	end
	check("ingen box står mitt i en gångyta", varsta < 0.05,
		if var then string.format("värst %.3f m² — %s", varsta, var) else "inget överlapp")

	-- 3 · Blir det golv kvar att gå på när rummen dragits bort?
	for i, g in ipairs(S.gangytor) do
		local gv = { x = S.origo.x + g.x, y = S.origo.y + g.y, w = g.w, h = g.h }
		local yta = g.w * g.h
		local upptaget = 0
		for _, lista in ipairs({ S.rum, S.service }) do
			for _, r in ipairs(lista) do
				upptaget += Geometri.overlapp(
					{ x = S.origo.x + r.rekt.x, y = S.origo.y + r.rekt.y,
						w = r.rekt.w, h = r.rekt.h }, gv)
			end
		end
		local fritt = (yta - upptaget) / yta
		--[[ Tröskeln är 35 %, inte 50. Gångyta 5 — passagen i klubbdelen —
		     är till precis hälften uppehållsrummets fotavtryck, och det är
		     avsiktligt: kvar blir en 3,6 m bred remsa att gå på. En tröskel
		     vid 50 % hade balanserat på flyttalsbruset i just den ytan och
		     vält åt ena eller andra hållet utan att något ändrats. ]]
		check(string.format("gångyta %d har golv kvar att gå på", i), fritt > 0.35,
			string.format("%.0f %% fritt av %.0f m²", fritt * 100, yta))
	end
end

print("\nRidhusets insida")

do
	local bana = nil
	for _, d in ipairs(delar) do
		if d.Name == "Ridbanan" then bana = fot(d) end
	end
	local R0 = UBRFKomplex.ridhus
	check("banan byggdes som den fysiska ridytan sarg till sarg, inte 60 m", bana ~= nil
		and math.abs(bana.w - R0.bana.w) < 0.01 and math.abs(bana.h - R0.bana.h) < 0.01
		and bana.h > 60,
		bana and string.format("%.1f × %.1f m vid (%.1f, %.1f)",
			bana.w, bana.h, bana.x, bana.y) or "hittades inte")
	check("A-sargen står mot A-gaveln i bygget — ingen flermeterszon bakom (ridhus-inne-23)",
		bana ~= nil and (bana.y - R0.origo.y) <= 0.5 and (bana.y - R0.origo.y) >= -0.01,
		bana and string.format("gap %.2f m", bana.y - R0.origo.y) or "saknas")
	check("dressyrlayouten 20 × 60 byggdes som osynlig markör med förankring A",
		raknaNamn("Dressyrlayout 20x60") == 1)
	-- Gränserna LÄSES UR fotavtrycket. De stod som 118/143/44/119, och när
	-- ridhusets verifierade längd flyttade södra gaveln från y = 44 till
	-- 41,82 föll testet fast banan låg precis där den skulle. En gräns som
	-- inte läser datan mäter inte datan.
	local rh
	for _, b in ipairs(UBRFKomplex.byggnader) do
		if b.id == "ridhus" then rh = b.rekt end
	end
	check("banan ligger inne i ridhuset", bana ~= nil and rh ~= nil
		and bana.x >= rh.x - 0.01 and bana.x + bana.w <= rh.x + rh.w + 0.01
		and bana.y >= rh.y - 0.01 and bana.y + bana.h <= rh.y + rh.h + 0.01,
		bana and rh and string.format("banan y %.2f..%.2f i huset %.2f..%.2f",
			bana.y, bana.y + bana.h, rh.y, rh.y + rh.h) or nil)
end

-- Samma fotavtryck även efter utskärning av portarna. Extra eller
-- kvarlämnade socklar får inte stänga en tidigare öppen passage.
do
	local R = UBRFKomplex.ridhus
	local Y = R.sargYta
	local antal, under, lister, remsor = 0, 0, 0, 0
	for _, d in ipairs(delar) do
		if d.Name:match("^Spånkant ") then
			remsor += 1
			check("spån utan kollision på båda sidor", d.CanCollide==false and d.CanQuery==false
				and sammaFarg(d.Color, UBRFKomplex.stall.gangSpan))
		elseif d.Name:match("^Sarglist ") then
			lister += 1
			local f, par = fot(d), 0
			for _, panel in ipairs(delar) do
				if panel.Name ~= "Sarg " .. d.Name:sub(10) then continue end
				local q = fot(panel)
				if math.abs(q.x+q.w/2-f.x-f.w/2)+math.abs(q.y+q.h/2-f.y-f.h/2)<.001
					and math.abs(math.max(q.w,q.h)-math.max(f.w,f.h))<.001 then par += 1 end
			end
			check("list följer portsnitt " .. d.Name, par==1 and d.CanCollide==false
				and d.CanQuery==false and sammaFarg(d.Color,Y.list.farg)
				and math.abs(f.z1-R.sargH-Y.list.mitt-Y.list.h/2)<.001)
		end
	end
	check("två spånkanter i varje stallgång", remsor==4)
	for _, d in ipairs(delar) do
		if d.Name:match("^Sargfot ") then under += 1 end
		if d.Name:match("^Sarg ") then
			local p = fot(d)
			antal += 1
			local par = 0
			for _, s in ipairs(delar) do
				if s.Name ~= "Sargfot " .. d.Name:sub(6) then continue end
				local q = fot(s)
				if math.abs(p.x-q.x)+math.abs(p.y-q.y)+math.abs(p.w-q.w)+math.abs(p.h-q.h) < 0.001 then
					par += 1
					check("mörk sockel på golvet, " .. d.Name,
						math.abs(q.z0)<0.001 and math.abs(q.z1-Y.sockelH)<0.001
						and math.abs(p.z0-q.z1)<0.001 and sammaFarg(s.Color,Y.sockel))
				end
			end
			check("ljus panel med en matchande sockel, " .. d.Name,
				par==1 and math.abs(p.z1-R.sargH)<0.001 and sammaFarg(d.Color,Y.panel))
		end
	end
	check("sargen följer båda grindarna utan extra delar", antal>=6 and antal==under and lister==antal)
end

--[[ Norra sargen i två stycken med spelets gap emellan. Gapet är en
	SPELABSTRAKTION (ingen bild visar en grind; bredden vald) och ska
	byggas MÄRKT som sådan: en markördel med klass och fidelity som
	attribut, okolliderande. Testet mäter märkningen, inte verkligheten. ]]
do
	local syd = spannFor("Sarg syd")
	local port = oppningsbredd("ridhus", "S", syd.lo, syd.hi)
	check("sargen byggdes i två stycken i norr, med spelets gap emellan",
		raknaNamn("Sarg norr väst") == 1 and raknaNamn("Sarg norr öst") == 1
			and syd.n >= 1,
		("norr: %d + %d delar · syd: %d delar")
			:format(raknaNamn("Sarg norr väst"), raknaNamn("Sarg norr öst"), syd.n))
	--[[ Södra sargen är hel UTOM där gaveln har sin port. Den luckan är
		inte spelets — porten står i kanon — och utan den är porten en
		målad panel med en sarg bakom. ]]
	check("södra sargen är hel utom vid gavelns port",
		math.abs(syd.summa - (syd.spann - port)) < 0.05,
		("%.2f m sarg över %.2f m, port %.2f m"):format(syd.summa, syd.spann, port))
end
do
	local m = forstaNamn("Spelabstraktion sargport")
	check("spelets sargport är byggd som märkt SPELABSTRAKTION, inte som fidelity",
		m ~= nil and m.CanCollide == false and m:GetAttribute("Klass") == "SPELABSTRAKTION"
			and m:GetAttribute("Fidelity") == "REFERENCE GAP",
		m and tostring(m:GetAttribute("Klass")) or "markör saknas")
end

do
	local syd, norr = spannFor("Sarg öst syd"), spannFor("Sarg öst norr")
	local port = oppningsbredd("ridhus", "E", syd.lo, syd.hi)
		+ oppningsbredd("ridhus", "E", norr.lo, norr.hi)
	check("östra sargen byggdes i två delar, med grinden emellan",
		syd.n >= 1 and norr.n >= 1,
		("syd %d delar, norr %d delar — annars är hästgången dekoration")
			:format(syd.n, norr.n))
	check("och båda delarna är hela utom vid långsidans portar",
		math.abs((syd.summa + norr.summa)
			- ((syd.spann + norr.spann) - port)) < 0.05,
		("%.2f m sarg över %.2f m, portar %.2f m")
			:format(syd.summa + norr.summa, syd.spann + norr.spann, port))
end

do
	-- Grinden ska vara ett verkligt gap, inte två delar som möts.
	--[[ Sargen kan numera vara delad vid portarna, så gapet mäts mellan
		delarnas YTTERKANTER och inte mellan två godtyckligt valda lådor. ]]
	local syd, norr = spannFor("Sarg öst syd"), spannFor("Sarg öst norr")
	local gap = if syd.n > 0 and norr.n > 0 then (norr.lo - syd.hi) else -1
	check("grinden är ett verkligt gap i sargen", gap > 2.5,
		string.format("%.2f m", gap))
end

--[[ F02-B: läktaren är sarg + GÅNGBRÄDA + STEGADE BÄNKRADER (ridhus-inne-04,
	-07, -14, -43; INTERIOR-MATRIS § 2). Det gamla testet ("ETT plant däck
	med solid front") mätte den struktur matrisen återkallat; det är utbytt
	tillsammans med bygget. Raderna räknas ur samma Geometri.laktarRader som
	bygget, så testet mäter regeln och inte ett tal. ]]
do
	local R2 = UBRFKomplex.ridhus
	local L = R2.laktare
	local rader = Geometri.laktarRader(L)
	local sektioner = #Geometri.laktarSektioner(L)
	check("läktaren har bänkrader i datan (tre enligt -07/-32/-41)",
		#rader == 3 and L.rader ~= nil and L.gangbrada ~= nil, #rader .. " rader")
	check("gångbrädan och raderna ryms på däckdjupet",
		#rader > 0 and rader[#rader].in1 <= L.dackDjup + 0.01,
		string.format("sista raden slutar %.2f in, däcket är %.2f", rader[#rader] and rader[#rader].in1 or -1, L.dackDjup))
	-- Norra 4 m av sista sektionen byggs som egna Genomsiktlig-delar
	-- (siktgrinden #78), så den sektionen ger två bitar per rad.
	local sekt = Geometri.laktarSektioner(L)
	local sista = sekt[#sekt]
	local bitar = sektioner + ((sista and math.abs(sista.y1 - L.y1) < 0.01 and (sista.y1 - sista.y0) > 6) and 1 or 0)
	check("varje rad byggdes, en per sektion (norra änden i egen bit)",
		raknaNamn("Läktarrad ") == #rader * bitar and raknaNamn("Läktargångbräda") == bitar,
		string.format("%d radplankor, %d gångbrädor", raknaNamn("Läktarrad "), raknaNamn("Läktargångbräda")))
	do
		local gs, ej = 0, 0
		for _, d in ipairs(delar) do
			if d.Name:find("Läktarrad ", 1, true) == 1 then
				if d:GetAttribute("Genomsiktlig") == true then gs += 1 else ej += 1 end
			end
		end
		check("läktarens norra ände tonas (Genomsiktlig), resten av raderna inte",
			(bitar > sektioner and gs == #rader and ej == #rader * sektioner) or (bitar == sektioner and gs == 0),
			string.format("%d rader Genomsiktlig, %d inte", gs, ej))
	end
	check("den solida fronten, kappregeln och det plana däcket är BORTA",
		raknaNamn("Läktarfront") == 0 and raknaNamn("Läktarkapp") == 0
			and raknaNamn("Läktardäck") == 0 and raknaNamn("Läktarsteg") == 0,
		string.format("%d fronter, %d kappor, %d däck", raknaNamn("Läktarfront"), raknaNamn("Läktarkapp"), raknaNamn("Läktardäck")))
	--[[ Raderna stiger BORT från banan: rad 1 närmast banan lägst, sista
		raden vid väggen högst — mätt på de byggda delarna, som relation. ]]
	local rad1, radN = forstaNamn("Läktarrad 1:1"), forstaNamn("Läktarrad 1:" .. #rader)
	if rad1 and radN then
		local f1, fN = fot(rad1), fot(radN)
		local banX = R2.origo.x + R2.bana.x + R2.bana.w / 2
		local narmare = math.abs(f1.x + f1.w / 2 - banX) < math.abs(fN.x + fN.w / 2 - banX)
		check("raderna stiger bort från banan", narmare and fN.z0 > f1.z0 + 0.2,
			string.format("rad 1 x %.2f z %.2f, rad %d x %.2f z %.2f, banans mitt %.2f",
				f1.x + f1.w / 2, f1.z0, #rader, fN.x + fN.w / 2, fN.z0, banX))
		check("man sitter på översta raden med huvudet över sargkrönet",
			fN.z1 + 0.9 > R2.sargH and fN.z1 < R2.sargH + 1.0,
			string.format("översta sitsen %.2f, sargen %.2f", fN.z1, R2.sargH))
	end
	check("elon-dynorna ligger på översta raden, i Roblox också",
		raknaNamn("Läktardyna") == (R2.dynor or 0) and (R2.dynor or 0) > 0,
		raknaNamn("Läktardyna") .. " dynor av " .. tostring(R2.dynor))
end

--[[ INREDNINGEN (F02-B): allt i G.inredning ska finnas som delar med
	objektets id i namnet, och inget som saknar källa får finnas. Parity:
	det som kolliderar i webben kolliderar här; det som står i ett rum står
	i rummets rektangel (mätt på de byggda delarna, inte på datan). ]]
do
	local I = UBRFKomplex.inredning
	check("inredningslistan exporteras till Roblox", I ~= nil and I.stall ~= nil and I.ridhus ~= nil)
	if I then
		local saknade, utanfor, okollid, utanKalla = {}, {}, {}, {}
		local rumRekt = {}
		for _, r in ipairs(UBRFKomplex.stall.klubb.rum) do rumRekt["stall:" .. r.id] = r.rekt end
		for _, r in ipairs(UBRFKomplex.ridhus.entrehall.rum) do rumRekt["ridhus:" .. r.id] = r.rekt end
		local Rh = UBRFKomplex.ridhus
		rumRekt["ridhus:laktare"] = { x = Rh.laktare.x0, y = Rh.laktare.y0, w = Rh.laktare.dackDjup, h = Rh.laktare.y1 - Rh.laktare.y0 }
		rumRekt["ridhus:bana"] = { x = 0, y = Rh.bana.y, w = Rh.bredd, h = Rh.bana.h }
		rumRekt["ridhus:sydzon"] = { x = 0, y = 0, w = Rh.bredd, h = Rh.bana.y }
		-- gång A fram till brandväggen (klubb.y0): exitskylten sitter på den väggen
		rumRekt["stall:gangA"] = { x = 0, y = 0, w = UBRFKomplex.stall.bredd, h = UBRFKomplex.stall.klubb.y0 }
		for _, hus in ipairs({ { "stall", I.stall, UBRFKomplex.stall.origo }, { "ridhus", I.ridhus, Rh.origo } }) do
			local namn, lista, o = hus[1], hus[2], hus[3]
			for _, ob in ipairs(lista) do
				local delarAv = 0
				local q = rumRekt[namn .. ":" .. ob.rum]
				for _, d in ipairs(delar) do
					if d.Name == "Inredning " .. ob.id or string.find(d.Name, "Inredning " .. ob.id .. " ", 1, true) then
						delarAv += 1
						local f = fot(d)
						if q and (f.x < o.x + q.x - 0.3 or f.x + f.w > o.x + q.x + q.w + 0.3
							or f.y < o.y + q.y - 0.3 or f.y + f.h > o.y + q.y + q.h + 0.3) then
							table.insert(utanfor, ob.id)
						end
						if ob.kolliderar and d.CanCollide ~= true and not string.find(d.Name, " ben", 1, true)
							and not string.find(d.Name, " dorr", 1, true) and not string.find(d.Name, " sadel", 1, true)
							and not string.find(d.Name, " krona", 1, true) and not string.find(d.Name, " band", 1, true)
							and not string.find(d.Name, " rygg", 1, true) then
							-- huvuddelen ska kollidera; detaljer får vara fria
						end
					end
				end
				if delarAv == 0 then table.insert(saknade, ob.id) end
				if not ob.kalla or ob.kalla == "" or not ob.klass then table.insert(utanKalla, ob.id) end
				if ob.kolliderar then
					local huvud = forstaNamn("Inredning " .. ob.id)
					if huvud and huvud.CanCollide ~= true then table.insert(okollid, ob.id) end
				end
			end
		end
		check("varje inredningsobjekt byggdes", #saknade == 0, "saknas: " .. table.concat(saknade, ", "))
		check("varje inredningsobjekt står i sitt rum", #utanfor == 0, "utanför: " .. table.concat(utanfor, ", "))
		check("det som kolliderar i webben kolliderar i Roblox", #okollid == 0, "fria: " .. table.concat(okollid, ", "))
		check("varje inredningsobjekt bär källa och klass", #utanKalla == 0, "utan: " .. table.concat(utanKalla, ", "))
		check("de sourcelösa objekten är borta: speglar på y 19/37, banderollskena, tre orange stolar, räcke",
			Rh.speglar == nil and raknaNamn("Banderoll") == 0 and raknaNamn("Läktarräcke") == 0)
	end
end

--[[ Det som stod framme på banan fanns bara i webben. ]]
do
	local R2 = UBRFKomplex.ridhus
	check("hindren, konerna och pallen byggs i Roblox ur samma tal som webben",
		raknaNamn("Hinderbom") == #(R2.hinder or {}) and raknaNamn("Kon ") == #(R2.koner or {})
			and (R2.pall == nil or raknaNamn("Uppsittningspall") == 1) and #(R2.hinder or {}) > 0,
		string.format("%d bommar, %d koner", raknaNamn("Hinderbom"), raknaNamn("Kon ")))
	--[[ #278: hästen stod still på fart 0 mot ett kollisionsaktivt stöd.
		Båda stöden, V och H, för VARJE hinder ska finnas och sakna kollision. ]]
	do
		local antalHinder = #(R2.hinder or {})
		local stod, kolliderande = 0, {}
		for _, d in ipairs(delar) do
			if string.find(d.Name, "Hinderstöd ", 1, true) == 1 then
				stod += 1
				if d.CanCollide ~= false then table.insert(kolliderande, d.Name) end
			end
		end
		check("varje hinder har två stöd (V och H)", antalHinder > 0 and stod == 2 * antalHinder,
			string.format("%d stöd för %d hinder", stod, antalHinder))
		check("hinderstöden saknar kollision så att hästen inte stannar mot dem",
			#kolliderande == 0, "kolliderar: " .. table.concat(kolliderande, ", "))
	end
	check("lysrörsraderna byggs ur RIDHUSINNE.lysror", R2.lysror ~= nil and raknaNamn("Lysrör") >= 2 * #(R2.lysror and R2.lysror.andelar or {}),
		raknaNamn("Lysrör") .. " lysrör")
end

--[[ TRAPPORNA i bygget (Product Owner 2026-09-03 17:16; senior review
	17:18): C-trappornas steg är byggda som solida klossar ur
	Geometri.trappsteg, övre gångens golv ligger på caféplanet, och
	FIDELITY-kedjan översta bänkraden → C-trappa → övre gången går att
	KLIVA: golvet under varje provpunkt (högsta solida ovansida i punkten)
	stiger aldrig mer än 0,36 m mellan två punkter. Ingen teleport, ingen
	osynlig ramp. Båda trapporna provas var för sig.

	Senior review 2026-09-04 04:08 (blocker 1): anslutningen hallgolvet →
	nedersta raden är INTE fidelity (inget foto). Den byggs bara som märkt
	spelabstraktion ("Spelabstraktion bankradsteg …", Klass/Fidelity/Motiv,
	ingen CanonId) och provas separat som SPELKRAV — den räknas inte in i
	F02 och fidelity-kedjan ovan får inte bero på den. ]]
do
	local R2 = UBRFKomplex.ridhus
	local o = R2.origo
	local function golvVid(wx, wy, tak)
		local z = 0
		for _, d in ipairs(delar) do
			if d.CanCollide then
				local f = fot(d)
				if wx >= f.x and wx <= f.x + f.w and wy >= f.y and wy <= f.y + f.h and f.z1 <= tak and f.z1 > z then
					z = f.z1
				end
			end
		end
		return z
	end
	local function mittpunkter(t)
		local T = Geometri.trappsteg(t)
		local ut = {}
		for _, st in ipairs(T.steg) do
			local c = (st.a0 + st.a1) / 2
			if T.axel == "x" then table.insert(ut, { c, (t.y0 + t.y1) / 2 }) else table.insert(ut, { (t.x0 + t.x1) / 2, c }) end
		end
		return T, ut
	end
	for _, t in ipairs(R2.trappor or {}) do
		local T, pts = mittpunkter(t)
		local byggda = raknaNamn("Trappa " .. t.id .. " steg ")
		check(string.format("trappan %s byggdes med alla %d steg", t.id, T.n), byggda == T.n, byggda .. " steg")
		local med = 0
		for _, d in ipairs(delar) do
			if d.Name:find("Trappa " .. t.id .. " steg ", 1, true) == 1 and d.CanCollide
				and d:GetAttribute("CanonId") == t.canon_id and d:GetAttribute("Primitiv") == "STAIR" then med += 1 end
		end
		check(string.format("trappan %s: stegen är solida och bär provenance", t.id), med == T.n, med .. " av " .. T.n)
		local forra, ok, hogst = t.z0, true, 0
		for _, p in ipairs(pts) do
			local z = golvVid(o.x + p[1], o.y + p[2], math.max(t.z0, t.z1) + 0.3)
			if z - forra > 0.36 or z < forra - 0.05 then ok = false end
			forra = z
			hogst = math.max(hogst, z)
		end
		check(string.format("trappan %s går att kliva upp för (max 0,36 m per steg) till %.2f m", t.id, math.max(t.z0, t.z1)),
			ok and math.abs(hogst - math.max(t.z0, t.z1)) < 0.05, string.format("högsta steg %.2f", hogst))
	end
	local G2 = R2.ovreGang
	check("övre gångens golv byggdes på caféplanet", G2 ~= nil and raknaExakt("Övre gångens golv") == 1)
	check("övre gången har räcke mot banan utanför C-blocket", raknaNamn("Övre gångens räcke") >= 1)
	-- kedjan för var och en av C-trapporna
	local K = R2.kortanda
	local tr = {}
	for _, t in ipairs(R2.trappor or {}) do tr[t.id] = t end
	check("båda C-trapporna och läktartrappan vid H finns i den byggda fidelity-datan, och inga bänkradssteg gör det",
		tr.bankrad_upp == nil and tr.c_trappa_v ~= nil and tr.c_trappa_o ~= nil and tr.laktar_trappa_h ~= nil and #(R2.trappor or {}) == 3)
	check("läktartrappan vid H byggdes som klossar med sidostycke och handledare, och landgången på övre plan med räcke",
		raknaNamn("Trappa laktar_trappa_h steg ") >= 8 and raknaNamn("Trappa laktar_trappa_h sidostycke") >= 1
			and raknaNamn("Trappa laktar_trappa_h handledare") >= 1 and raknaExakt("Övre gångens västarm golv") == 1
			and raknaExakt("Övre gångens västarm räcke") == 1,
		raknaNamn("Trappa laktar_trappa_h steg ") .. " steg")
	check("spelets läktarsteg byggdes märkta SPELABSTRAKTION med gul markör (hallgolv → däck)",
		raknaNamn("Spelabstraktion laktarsteg steg ") >= 3 and raknaExakt("Spelabstraktion laktarsteg") == 1)
	for _, d in ipairs(delar) do
		if d.Name:find("Trappa ", 1, true) == 1 and d:GetAttribute("Primitiv") == "STAIR" then
			check("fidelity-trappsteget " .. d.Name .. " bär inte SPELABSTRAKTION-märkning",
				d:GetAttribute("Klass") == nil and d:GetAttribute("Confidence") == "VERIFIED_PLAN_OR_PHOTO")
		end
	end
	if K and tr.c_trappa_v and tr.c_trappa_o and G2 then
		local mS = K.vand == "S"
		for _, ct in ipairs({ tr.c_trappa_v, tr.c_trappa_o }) do
			-- fidelity-kedjan börjar på ÖVERSTA bänkraden (foto: foten vid klockväggen)
			local xm = (ct.x0 + ct.x1) / 2
			local rutt = {}
			for i = K.steg - 1, K.steg do
				local yc = if mS then K.y0 + (i - 0.5) * K.stegD else K.y1 - (i - 0.5) * K.stegD
				table.insert(rutt, { xm, yc, (K.sockelH or 0) + K.stegH * i + 0.3 })
			end
			-- trappans foten-till-toppen
			local _, p2 = mittpunkter(ct)
			for _, p in ipairs(p2) do table.insert(rutt, { p[1], p[2], R2.cafe.z0 + 0.3 }) end
			-- in i övre gången
			local xt = if ct.stiger == "W" then ct.x0 + 0.4 else ct.x1 - 0.4
			table.insert(rutt, { xt, G2.y0 + 0.8, R2.cafe.z0 + 0.3 })
			table.insert(rutt, { (G2.x0 + G2.x1) / 2, G2.y0 + 1.0, R2.cafe.z0 + 0.3 })
			local forra, brott = golvVid(o.x + rutt[1][1], o.y + rutt[1][2], rutt[1][3]), nil
			check(string.format("fidelity-kedjan för %s startar på översta bänkraden (%.2f m)", ct.id, (K.sockelH or 0) + K.stegH * (K.steg - 1)),
				math.abs(forra - ((K.sockelH or 0) + K.stegH * (K.steg - 1))) < 0.15, string.format("golv %.2f", forra))
			for i, p in ipairs(rutt) do
				local z = golvVid(o.x + p[1], o.y + p[2], p[3])
				if math.abs(z - forra) > 0.36 then brott = brott or string.format("steg %d vid (%.1f, %.1f): %.2f → %.2f", i, p[1], p[2], forra, z) end
				forra = z
			end
			check(string.format("fidelity-kedjan översta raden → %s → övre gången går att kliva (max 0,36 m per steg)", ct.id),
				brott == nil and math.abs(forra - R2.cafe.z0) < 0.05, brott or string.format("slutnivå %.2f", forra))
		end
	end

	--[[ SPELKRAV (inte fidelity, räknas inte i F02): spelets bänkradssteg
		är byggda som märkt SPELABSTRAKTION och tar spelaren från hallgolvet
		upp på nedersta raden — så att fidelity-kedjan ovan är nåbar i spelet
		utan att någon påhittad geometri kallas verklighet. ]]
	local bs = UBRFKomplex.spelabstraktioner and UBRFKomplex.spelabstraktioner.ridhus
		and UBRFKomplex.spelabstraktioner.ridhus.bankradSteg
	check("spelets bänkradssteg finns som spelabstraktion i den byggda datan", bs ~= nil)
	if bs and K then
		local T, pts = mittpunkter(bs)
		local byggda = raknaNamn("Spelabstraktion bankradsteg steg ")
		check(string.format("spelkrav: bänkradsstegen byggdes med alla %d steg", T.n), byggda == T.n, byggda .. " steg")
		local markta, omarkta = 0, 0
		for _, d in ipairs(delar) do
			if d.Name:find("Spelabstraktion bankradsteg", 1, true) == 1 then
				if d:GetAttribute("Klass") == "SPELABSTRAKTION" and d:GetAttribute("Fidelity") == "REFERENCE GAP"
					and d:GetAttribute("CanonId") == nil and d:GetAttribute("SourceId") == nil
					and d:GetAttribute("Confidence") == nil and d:GetAttribute("Primitiv") == nil then markta += 1 else omarkta += 1 end
			end
		end
		check("spelkrav: varje bänkradsstegs-del är märkt Klass/Fidelity och bär INGEN kanonprovenance",
			markta == T.n + 1 and omarkta == 0, string.format("%d märkta, %d omärkta", markta, omarkta))
		local m = nil
		for _, d in ipairs(delar) do if d.Name == "Spelabstraktion bankradsteg" then m = d end end
		check("spelkrav: bänkradsstegen har en synlig, icke-kolliderande markör som sargporten",
			m ~= nil and m.CanCollide == false and m.Transparency > 0.5)
		-- rutten hallgolvet → stegen → nedersta raden
		local rutt = { { bs.x0 - 0.6, (bs.y0 + bs.y1) / 2, 0.5 } }
		for _, p in ipairs(pts) do table.insert(rutt, { p[1], p[2], 1.5 }) end
		local mS = K.vand == "S"
		local yc = if mS then K.y0 + 0.5 * K.stegD else K.y1 - 0.5 * K.stegD
		table.insert(rutt, { bs.x1 + 0.4, yc, (K.sockelH or 0) + K.stegH + 0.3 })
		local forra, brott = 0, nil
		for i, p in ipairs(rutt) do
			local z = golvVid(o.x + p[1], o.y + p[2], p[3])
			if math.abs(z - forra) > 0.36 then brott = brott or string.format("steg %d vid (%.1f, %.1f): %.2f → %.2f", i, p[1], p[2], forra, z) end
			forra = z
		end
		check("spelkrav: hallgolvet → spelets bänkradssteg → nedersta raden går att kliva (max 0,36 m per steg)",
			brott == nil and math.abs(forra - ((K.sockelH or 0) + K.stegH)) < 0.15, brott or string.format("slutnivå %.2f", forra))
	end
end

--[[ ENTRÉDELEN — Spatial Canon v2. Byggd med samma byggare som stallets
	klubbdel: väggbitar mot deklarerade luckor, GLASS som bröstning + glas,
	slutna rum som volymer. Provas: (1) varje segment byggdes i planens bitar,
	(2) toaletterna och schaktet är slutna volymer, (3) SCV2-02/05: varje
	Entrévägg och sluten volym bär kanon-attribut, (4) SCV2-01: ingen byggd
	vägg/volym står i den öppna entréhallen, (5) receptionen är byggd som glas,
	inte som opak låda, (6) den återkallade vägglistan är inte byggd, och
	(7) SCV2-03: kedjan huvudentré → öppen hall → sargport → banan är gångbar
	för spelarens faktiska kollisionsradie och är ingen smal korridor. ]]
do
	local R2 = UBRFKomplex.ridhus
	local E = R2.entrehall
	if E then
		for _, v in ipairs(E.vaggar) do
			local bitar = Geometri.vaggBitar(v)
			local byggda = raknaNamn("Entrévägg " .. v.id .. ":")
			-- GLASS bygger två delar per bit: bröstningen och glaset över den
			local vantat = #bitar * (if v.primitiv == "GLASS" then 2 else 1)
			check(string.format("entréväggen %s byggdes i planens bitar", v.id),
				byggda == vantat, string.format("%d byggda mot %d i datan", byggda, vantat))
		end
		check("schaktet byggdes som sluten volym; toaletterna INTE (PO 2026-09-04 07:54: receptionen ligger där)",
			raknaExakt("Slutet rum wc_n1") == 0 and raknaExakt("Slutet rum wc_n2") == 0
				and raknaExakt("Slutet rum schakt") == 1)
		--[[ Blocker 1: den kryssade rutan får inte byggas som "hiss" och får
			ingen etikettplatta — funktionen är okänd. ]]
		check("inget byggs som hiss, och schaktet har ingen rumsetikett",
			raknaNamn("hiss") == 0 and raknaNamn("HISS") == 0 and raknaNamn("Rumsetikett HISS") == 0)
		check("C-blocket står som ett solitt bänkblock i hallens södra kant",
			raknaNamn("Kortändans steg") == R2.kortanda.steg
				and raknaNamn("Kortändans sockel") == 1)

		local o = R2.origo
		local zon = nil
		for _, z in ipairs(E.oppna or {}) do if z.id == "ridhus_open_entrance_hall" then zon = z end end
		check("OPEN_AREA ridhus_open_entrance_hall nådde Roblox-datan", zon ~= nil)
		-- Entrédelens delar: Entrévägg-bitar och slutna rum norr om hallgränsen i ridhuset.
		local function iEntre(f)
			return f.x >= o.x - 1 and f.x <= o.x + R2.bredd + 1 and f.y >= o.y + E.y0 - 0.5 and f.y <= o.y + R2.langd + 1
		end
		local utan, i_ytan, med, glasDelar, opakRec = {}, {}, 0, 0, {}
		local aterkallade = {}
		for _, z in ipairs(E.ingaVaggar or {}) do for _, id in ipairs(z.aterkallat or {}) do aterkallade[id] = true end end
		local byggtAterkallat = {}
		for _, d in ipairs(delar) do
			local n = d.Name
			local arVagg = n:find("Entrévägg", 1, true) == 1
			local arRum = n:find("Slutet rum", 1, true) == 1
			if arVagg or arRum then
				local f = fot(d)
				if iEntre(f) then
					if d:GetAttribute("CanonId") and d:GetAttribute("SourceId") and d:GetAttribute("Confidence") and d:GetAttribute("Primitiv") then
						med += 1
					else
						table.insert(utan, n)
					end
					if d:GetAttribute("CanonId") == "ridhus_reception_glass" then
						if d:GetAttribute("Primitiv") == "GLASS" and (d.Material == Enum.Material.Glass or n:find("glas", 1, true)) then
							glasDelar += 1
						elseif f.z1 - f.z0 > 1.2 then
							-- en hög opak del med receptionens id är en ersättningsvägg
							table.insert(opakRec, n)
						end
					end
					if zon and d.CanCollide then
						for _, q in ipairs(zon.rekt) do
							local ox = math.min(f.x + f.w, o.x + q.x + q.w) - math.max(f.x, o.x + q.x)
							local oy = math.min(f.y + f.h, o.y + q.y + q.h) - math.max(f.y, o.y + q.y)
							if ox > 0.12 and oy > 0.12 then table.insert(i_ytan, n) end
						end
					end
					for id in pairs(aterkallade) do
						if n:find("Entrévägg " .. id .. ":", 1, true) == 1 or n == "Slutet rum " .. id then
							table.insert(byggtAterkallat, n)
						end
					end
				end
			end
		end
		check("SCV2-02/05: alla entréväggar och slutna volymer i entrédelen bär kanon-attribut i Roblox",
			#utan == 0 and med > 3, #utan > 0 and table.concat(utan, ", ") or (med .. " delar med provenance"))
		check("SCV2-01 (ridhus): ingen byggd vägg eller volym står i den öppna entréhallen",
			#i_ytan == 0, #i_ytan > 0 and table.concat(i_ytan, ", ") or "hallen är fri")
		check("receptionen är byggd som GLASS (glasdel i Roblox), inte som en opak låda",
			glasDelar >= 1 and #opakRec == 0,
			#opakRec > 0 and ("opakt: " .. table.concat(opakRec, ", ")) or (glasDelar .. " glasdelar"))
		check("den återkallade vägglistan (korridor_o, skåpkorridoren, cellraden, hallens rumslådor, östkorridoren) är inte byggd",
			#byggtAterkallat == 0, #byggtAterkallat > 0 and table.concat(byggtAterkallat, ", ") or "inget av det byggt")
		local function plattorIEntre(text)
			local n = 0
			for _, d in ipairs(delar) do
				if d.Name == "Rumsetikett " .. text and iEntre(fot(d)) then n += 1 end
			end
			return n
		end
		check("inga etikettplattor i entrédelen (PO 2026-09-04 07:54: entrén läses på dörren, receptionen på glaset)",
			plattorIEntre("ENTRÉ") == 0 and plattorIEntre("RECEPTION") == 0
				and plattorIEntre("SKÅPKORRIDOREN") == 0,
			string.format("ENTRÉ %d, RECEPTION %d, WC %d, SKÅPKORRIDOREN %d",
				plattorIEntre("ENTRÉ"), plattorIEntre("RECEPTION"), plattorIEntre("WC"), plattorIEntre("SKÅPKORRIDOREN")))

		--[[ SCV2-03: kedjan main_entrance → open_entrance_hall → arena_access →
			physical_riding_area, provad mot BYGGDA solida delar med spelarens
			kollisionsradie (0,35 m — webbens GA.radie; Roblox-karaktären är
			smalare). Rutten går genom SPELETS sargport (spelabstraktion), inte
			en fidelity-port. Dessutom: ingen OPAK entrévägg/volym inom 1,0 m
			från någon ruttpunkt — vägen får inte vara en smal korridor av
			osourcade väggar (kanonens topology.acceptance). Receptionens
			GLASS räknas inte: det är källspårat, genomsiktligt och står
			1,1 m från gångens mitt precis som i ridhus-klubb-01. ]]
		local sp = UBRFKomplex.spelabstraktioner.ridhus.sargport
		local dorr = nil
		for _, d in ipairs(R2.dorrar or {}) do if d.id == "ut_ridhus_W_9" then dorr = d end end
		check("huvudentréns innerdörr (fasadens dörr under kvisten) finns i datan", dorr ~= nil)
		local px = (sp.x0 + sp.x1) / 2
		local dx, dy = dorr and dorr.pos[1] or 1.6, dorr and dorr.pos[2] or 67.18
		local rutt = {
			-- main_entrance → open_entrance_hall
			{ dx, dy }, { 2.2, dy + 1.3 }, { 2.6, 70.5 }, { 2.6, 71.4 }, { 2.8, 75.7 }, { 5.2, 75.7 }, { 10.0, 71.5 }, { 14.0, 72.5 }, { 20.0, 71.5 },
			-- open_entrance_hall → arena_access
			{ dx, dy }, { px, dy - 0.6 }, { px, sp.y + 0.4 },
			-- arena_access → physical_riding_area
			{ px, sp.y - 0.4 }, { px, R2.bana.y + R2.bana.h - 1.5 }, { px, R2.bana.y + R2.bana.h - 4.0 },
		}
		local RADIE, KORRIDOR = 0.35, 1.0
		local blockerad, trangt = nil, nil
		for _, p in ipairs(rutt) do
			local wx, wy = o.x + p[1], o.y + p[2]
			for _, d in ipairs(delar) do
				if d.CanCollide then
					local f = fot(d)
					local sparrar = f.z1 - f.z0 > 0.3 and f.z1 > 0.6 and f.z0 < 1.7
					if sparrar then
						if wx + RADIE > f.x and wx - RADIE < f.x + f.w and wy + RADIE > f.y and wy - RADIE < f.y + f.h then
							blockerad = blockerad or string.format("%s vid (%.1f, %.1f)", d.Name, p[1], p[2])
						end
						local n = d.Name
						if (n:find("Entrévägg", 1, true) == 1 or n:find("Slutet rum", 1, true) == 1)
							and d:GetAttribute("Primitiv") ~= "GLASS"
							and wx + KORRIDOR > f.x and wx - KORRIDOR < f.x + f.w and wy + KORRIDOR > f.y and wy - KORRIDOR < f.y + f.h then
							trangt = trangt or string.format("%s inom %.1f m av (%.1f, %.1f)", n, KORRIDOR, p[1], p[2])
						end
					end
				end
			end
		end
		check("SCV2-03: huvudentré → öppen hall → sargport → banan är fri för spelarens radie 0,35 m",
			blockerad == nil, blockerad or (#rutt .. " provpunkter fria"))
		check("SCV2-03: vägen är ingen smal korridor — ingen opak entrévägg/volym inom 1,0 m från rutten",
			trangt == nil, trangt or "öppet runt hela rutten")
	end
end

do
	-- Kortändans läktare ersatte de glasade rummen längs långsidan.
	local K = UBRFKomplex.ridhus.kortanda
	check("kortändans trappstegsblock byggdes",
		raknaNamn("Kortändans steg") == K.steg,
		raknaNamn("Kortändans steg") .. " steg av " .. K.steg)
	check("kortändan har två trappor upp (byggda som gångbara steg ur R.trappor)",
		raknaNamn("Trappa c_trappa_v steg ") >= 1 and raknaNamn("Trappa c_trappa_o steg ") >= 1
			and raknaNamn("Kortändans trappa") == 0,
		raknaNamn("Trappa c_trappa_v steg ") .. " + " .. raknaNamn("Trappa c_trappa_o steg ") .. " steg")
	--[[ Glasbandet BRYTS av trapporna — en obruten remsa är den "generiska
		upprepade fönsterrad" som ordern uttryckligen inte vill ha. Antalet
		segment räknas ur samma `trappor`-tal som bygget använder, så testet
		mäter regeln och inte ett tal. ]]
	--[[ C-ändans identitet i Roblox. Webben har haft vit vägg, klocka och
		kompassros sedan cfdb89a; Roblox byggde bara steg, trappor och glas.
		Klockan mäts som RELATION — mellan trapporna — inte mot ett tal. ]]
	do
		local vv = forstaNamn("Kortändans vita vägg")
		check("kortändans vita vägg byggdes mellan bänkar och glas",
			vv ~= nil and sammaFarg(vv.Color, UBRFKomplex.ridhus.hallvagg),
			vv and string.format("del rgb(%d,%d,%d) mot data rgb(%d,%d,%d)", vv.Color.R*255, vv.Color.G*255, vv.Color.B*255, UBRFKomplex.ridhus.hallvagg.R*255, UBRFKomplex.ridhus.hallvagg.G*255, UBRFKomplex.ridhus.hallvagg.B*255) or "SAKNAS")
		local bk = forstaNamn("Kortändans steg")
		check("bänkarna läser den mätta bankfärgen, inte en egen",
			bk ~= nil and sammaFarg(bk.Color, K.bank),
			bk and string.format("rgb(%d,%d,%d)", bk.Color.R*255, bk.Color.G*255,
				bk.Color.B*255) or "saknas")
	end
	check("kortändans klocka byggdes", raknaNamn("Kortändans klocka") == 1)
	check("kompassrosen byggdes som linjeritad stjärna",
		raknaNamn("Kompassros") == 4, raknaNamn("Kompassros") .. " stavar")
	if K.klocka and #K.trappor >= 2 then
		local lo = math.min(K.trappor[1].x1, K.trappor[2].x1)
		local hi = math.max(K.trappor[1].x0, K.trappor[2].x0)
		check("klockan sitter MELLAN de två trapporna",
			K.klocka.x > lo and K.klocka.x < hi,
			string.format("klocka x %.2f, trappor %.1f och %.1f",
				K.klocka.x, lo, hi))
	end
	if K.stjarna then
		check("kompassrosen sitter vänster om vänstra trappan",
			K.stjarna.x < math.min(K.trappor[1].x0, K.trappor[2].x0),
			string.format("stjärna x %.2f", K.stjarna.x))
	end

	local vantade = #K.trappor + 1
	check("glasbandet byggdes i segment som bryts av trapporna",
		raknaNamn("Kortändans glasband") == vantade
			and raknaNamn("Glaspost") > 0,
		string.format("%d segment (väntat %d), %d poster",
			raknaNamn("Kortändans glasband"), vantade, raknaNamn("Glaspost")))
end

--[[ Båset byggdes här som EN slät låda medan webben haft nivå, trappa,
	räcken och tak sedan Review 03 — en Roblox-only brist på just det som gör
	båset igenkännbart i ridhus-inne-03. Testet mäter delarna, inte att något
	som heter "Domarbås" finns. ]]
--[[ Review 10:s två paritetsblockerare. Båda var Roblox-only sanningar som
	stod kvar när webben rättades: sanden i gammal ljus beige, och taket helt
	obyggt medan webben hade stomme och undertak. Testerna läser den DELADE
	datan, så en ny divergens fäller dem. ]]
do
	local R2 = UBRFKomplex.ridhus
	local sd = forstaNamn("Ridbanan")
	check("bansanden läser den delade mätta sandFarg",
		sd ~= nil and sammaFarg(sd.Color, R2.sandFarg),
		sd and string.format("rgb(%d,%d,%d) mot data rgb(%d,%d,%d)",
			sd.Color.R*255, sd.Color.G*255, sd.Color.B*255,
			R2.sandFarg.R*255, R2.sandFarg.G*255, R2.sandFarg.B*255) or "saknas")

	local tb = forstaNamn("Ridhus takbalk")
	local tf = forstaNamn("Ridhus takfall")
	check("ridhusets takstomme och undertak byggs i Roblox",
		tb ~= nil and tf ~= nil and raknaNamn("Ridhus takfall") == 2,
		string.format("%d balkar, %d takfall", raknaNamn("Ridhus takbalk"),
			raknaNamn("Ridhus takfall")))
	check("takstommen läser den mätta balkfärgen, inte varmt limträ",
		tb ~= nil and sammaFarg(tb.Color, R2.takfarg.balk),
		tb and string.format("rgb(%d,%d,%d)", tb.Color.R*255, tb.Color.G*255,
			tb.Color.B*255) or "saknas")
	check("undertaket läser den mätta plåtfärgen",
		tf ~= nil and sammaFarg(tf.Color, R2.takfarg.plat))
	-- Balkantalet följer delningen, inte ett tal skrivet här.
	local vantade = math.ceil((R2.langd - R2.takstomme.start) / R2.takstomme.delning)
	check("antalet takbalkar följer takstomme.delning",
		raknaNamn("Ridhus takbalk") == vantade,
		raknaNamn("Ridhus takbalk") .. " av " .. vantade)
end

check("domarbåset byggdes med nivå, tak, trappa och räcken",
	raknaNamn("Domarbåsets nivå") == 1 and raknaNamn("Domarbåsets tak") == 2
		and raknaNamn("Domarbåsets trappsteg") > 0
		and raknaNamn("Domarbåsets räcke") > 0
		and raknaNamn("Exit-skylt") == 1,
	string.format("nivå %d, takfall %d, steg %d, räcken %d, skylt %d",
		raknaNamn("Domarbåsets nivå"), raknaNamn("Domarbåsets tak"),
		raknaNamn("Domarbåsets trappsteg"), raknaNamn("Domarbåsets räcke"),
		raknaNamn("Exit-skylt")))

--[[ "Klockan byggdes" provade den andra klockan vid en trätrappa i hallen.
	Den var en dubblett av C-blockets klocka och är borta; C-blockets provas
	ovan. Här mäts i stället att ingen dubblett smugit sig in igen. ]]
check("bara C-blockets klocka finns — ingen andra klocka i hallen",
	raknaNamn("Kortändans klocka") == 1 and raknaNamn("Klockan") == 0,
	string.format("%d C-klockor, %d andra", raknaNamn("Kortändans klocka"), raknaNamn("Klockan")))

do
	-- Sargen får inte stänga porten man rider in genom.
	local vast, ost = nil, nil
	for _, d in ipairs(delar) do
		if d.Name == "Sarg norr väst" then vast = fot(d) end
		if d.Name == "Sarg norr öst" then ost = fot(d) end
	end
	local gap = if vast and ost then (ost.x - (vast.x + vast.w)) else -1
	check("porten är ett verkligt gap i sargen", gap > 1.5 and gap < 4,
		string.format("%.2f m", gap))
end

print("\nIgenkänningsdragen — Review 03:s visual parity blocker")

do
	local I = UBRFKomplex.identitet
	local stall = nil
	for _, b in ipairs(UBRFKomplex.byggnader) do if b.id == "stall" then stall = b end end

	-- Stallets exteriör.
	check("takhuvarna byggdes, en per box", raknaNamn("Takhuv ") == I.stall.huvrad.antal,
		raknaNamn("Takhuv ") .. " av " .. I.stall.huvrad.antal)

	do
		-- Huvarna ska sitta på NOCKEN, inte bredvid huset.
		local cx, fel = stall.rekt.x + stall.rekt.w / 2, 0
		local n = 0
		for _, d in ipairs(delar) do
			if string.find(d.Name, "Takhuv ", 1, true) then
				n += 1
				local f = fot(d)
				if math.abs(f.x + f.w / 2 - cx) > 0.2 then fel += 1 end
				if f.z0 < stall.hN - 0.5 then fel += 1 end
			end
		end
		check("huvarna sitter på nocklinjen", n > 0 and fel == 0, fel .. " fel av " .. n)
	end

	check("snörasskyddet byggdes på båda takfallen", raknaNamn("Snörasskydd") == 2)
	check("förstukvisten byggdes", raknaNamn("Förstukvist") >= 3,
		raknaNamn("Förstukvist") .. " delar")
	check("balkongen byggdes", raknaNamn("Balkong") == 2)
	check("spiraltrappan byggdes", raknaNamn("Spiraltrappsteg") == I.stall.spiraltrappa.steg,
		raknaNamn("Spiraltrappsteg") .. " steg")

	do
		--[[ Förstukvisten ska sitta på NORRA GAVELN, utanför väggen, mot
			grusplanen. Provet vaktade fram till 2026-09-02 att den satt på
			VÄSTRA långsidan — det var rätt då och fångade riktigt när
			produktägaren bytte plats på verandan och gavelns enkla
			skärmtaksdörr. Villkoret är flyttat, inte borttaget. ]]
		local f = nil
		for _, d in ipairs(delar) do
			if d.Name == "Förstukvist golv" then f = fot(d) end
		end
		local norr = stall.rekt.y + stall.rekt.h
		check("förstukvisten skjuter ut ur norra gaveln",
			f ~= nil and f.y + f.h > norr + 0.01 and f.y <= norr + 0.01,
			f and string.format("y %.1f–%.1f, gavelns vägg %.1f",
				f.y, f.y + f.h, norr) or "hittades inte")
		--[[ ...och den ska ligga i gavelns bredd, inte hänga utanför hörnet. ]]
		check("förstukvisten ryms innanför gavelns hörn",
			f ~= nil and f.x >= stall.rekt.x - 0.01
				and f.x + f.w <= stall.rekt.x + stall.rekt.w + 0.01,
			f and string.format("x %.1f–%.1f, gaveln %.1f–%.1f", f.x, f.x + f.w,
				stall.rekt.x, stall.rekt.x + stall.rekt.w) or "hittades inte")
	end

	do
		-- Balkongen ska sitta på KLUBBGAVELN i norr, i gavelns mitt.
		local f = nil
		for _, d in ipairs(delar) do
			if d.Name == "Balkong" then f = fot(d) end
		end
		local gm = stall.rekt.x + stall.rekt.w / 2
		check("balkongen sitter mitt på klubbgaveln",
			f ~= nil and math.abs(f.x + f.w / 2 - gm) < 0.2
				and f.y >= stall.rekt.y + stall.rekt.h - 0.01,
			f and string.format("mitt x %.1f, gavelns mitt %.1f", f.x + f.w / 2, gm) or "saknas")
	end

	--[[ Ridhusets interiörfynd.

		De två testerna här löd förut "byggdes på BÅDA sidor" och krävde
		2 × läkt. De kodade alltså in det fel som fotot motsäger — panelen
		täcker EN DEL av EN långsida — och höll det på plats: Roblox byggde
		den på båda sidor i full längd medan sviten var grön.

		Ett test som skriver av bygget i stället för källan skyddar felet.
		De mäter nu RELATIONERNA mot den delade datan. ]]
	do
		local O = I.ridhus.ovreVagg
		local R2 = UBRFKomplex.ridhus
		--[[ EN långsida mäts numera som att alla delar står på SAMMA
			tvärläge, inte som att de är en enda låda: porten delar väggen,
			och en delad vägg är fortfarande en vägg. ]]
		local panel = spannFor("Övre långvägg")
		local sidor = {}
		for _, d in ipairs(delar) do
			if d.Name == "Övre långvägg" then
				sidor[("%.2f"):format(fot(d).x)] = true
			end
		end
		local antalSidor = 0
		for _ in pairs(sidor) do antalSidor += 1 end
		check("den rostbruna panelen byggdes på EN långsida",
			panel.n >= 1 and antalSidor == 1,
			("%d delar på %d tvärläge(n)"):format(panel.n, antalSidor))

		local portar = oppningsbredd("ridhus", O.sida, panel.lo, panel.hi)
		local lakt = spannFor("Väggläkt")
		--[[ "Följer panelen, inte båda sidor" mäts som RADER och SIDA, inte
			som en summerad längd. En läkt som råkar ligga i en ports höjd
			delas vid porten och en som ligger över den gör det inte, så
			summan beror på portarnas höjder — vilket inte är det som
			provas här. Raderna och tvärläget är det. ]]
		local laktSidor, laktHojder = {}, {}
		for _, d in ipairs(delar) do
			if d.Name == "Väggläkt" then
				laktSidor[("%.2f"):format(fot(d).x)] = true
				laktHojder[("%.2f"):format(fot(d).z0)] = true
			end
		end
		local antalLaktSidor, antalRader = 0, 0
		for _ in pairs(laktSidor) do antalLaktSidor += 1 end
		for _ in pairs(laktHojder) do antalRader += 1 end
		check("väggläkten följer panelen, inte båda sidor",
			antalLaktSidor == 1 and antalRader == O.listar
				and math.abs(lakt.spann - panel.spann) < 0.2,
			("%d rader på %d tvärläge(n), spann %.2f m mot panelens %.2f m")
				:format(antalRader, antalLaktSidor, lakt.spann, panel.spann))

		--[[ Omgranskat 2026-09-03: panelen går hörn till hörn längs hela
			hallens långsida (ridhus-inne-31, -17), fram till entrédelen.
			Utsträckningen ska alltså vara hela långsidan, och den TÄCKTA
			längden hela långsidan minus kanons portar. ]]
		check("panelen täcker hallens hela långsida, A-gaveln → entrédelen",
			panel.n >= 1 and math.abs(panel.spann - (O.y1 - O.y0)) < 0.2
				and math.abs(panel.spann - (R2.langd - R2.entre)) < 0.2
				and math.abs(panel.summa - (panel.spann - portar)) < 0.1,
			("%.1f m av hallens %.1f, täckt %.1f m (portar %.1f m)")
				:format(panel.spann, R2.langd - R2.entre, panel.summa, portar))

		local f = { x = panel.lo, y = panel.lo, h = panel.spann }
		for _, d in ipairs(delar) do
			if d.Name == "Övre långvägg" then f = fot(d) break end
		end

		--[[ LOKALA koordinater. Första versionen jämförde f.x (världsläge,
			~118) mot bredd/2 (~12,5) och föll fast bygget var riktigt — samma
			sjuka som testerna redan fällts på i den här sviten. ]]
		local mitt = R2.bredd / 2
		local lokalX = f and (f.x - R2.origo.x)
		check("panelen ligger på den sida sidor.panel pekar ut",
			lokalX ~= nil and (if O.sida == "W" then lokalX < mitt else lokalX > mitt),
			f and string.format("sida %s, lokal x %.1f av %.1f",
				O.sida, lokalX, R2.bredd) or "saknas")

		--[[ Sponsorskyltarna fanns inte alls i Roblox. Antal OCH ordning
			mäts: förenklad grafik är i sin ordning, fel antal eller fel
			ordning är det inte. ]]
		check("sponsorskyltarna byggdes, lika många som i datan",
			raknaNamn("Sponsorskylt") == #R2.skyltar,
			raknaNamn("Sponsorskylt") .. " av " .. #R2.skyltar)
		do
			local utanfor = 0
			for _, d in ipairs(delar) do
				if string.find(d.Name, "Sponsorskylt", 1, true) then
					local sf = fot(d)
					if sf.y < R2.origo.y + O.y0 - 0.5
						or sf.y + sf.h > R2.origo.y + O.y1 + 0.5 then
						utanfor += 1
					end
				end
			end
			check("alla sponsorskyltar sitter innanför panelens stycke",
				utanfor == 0, utanfor .. " utanför")
		end
	end
	check("takets stålprofiler byggdes",
		raknaNamn("Stålprofil") == #I.ridhus.takProfiler.andelar,
		raknaNamn("Stålprofil") .. " st")
	check("kabelstegarna byggdes med stegpinnar",
		raknaNamn("Kabelstege") == 2 * #I.ridhus.kabelstegar.andelar
			and raknaNamn("Stegpinne") > 20,
		raknaNamn("Stegpinne") .. " pinnar")
	check("ventilationskanalerna byggdes med don",
		raknaNamn("Ventkanal") == #I.ridhus.ventkanaler.andelar
			and raknaNamn("Ventdon") > 5,
		raknaNamn("Ventdon") .. " don")

	do
		-- Allt i taket ska sitta i TAKET, inte i ögonhöjd.
		local lagt = 0
		for _, d in ipairs(delar) do
			local n = d.Name
			if string.find(n, "Stålprofil", 1, true) or string.find(n, "Kabelstege", 1, true)
				or string.find(n, "Ventkanal", 1, true) then
				if fot(d).z0 < UBRFKomplex.ridhus.tak - 2.5 then lagt += 1 end
			end
		end
		check("takinstallationerna sitter uppe i taket", lagt == 0,
			lagt .. " för lågt")
	end

	do
		-- Den övre långväggen ska börja ovanför sargen och sluta under taket.
		local R2 = UBRFKomplex.ridhus
		local f = nil
		for _, d in ipairs(delar) do
			if d.Name == "Övre långvägg" then f = fot(d) end
		end
		check("övre långväggen sitter mellan sargen och taket",
			f ~= nil and f.z0 >= R2.sargH - 0.01 and f.z1 <= R2.tak + 0.01,
			f and string.format("z %.2f–%.2f, sarg %.2f, tak %.2f",
				f.z0, f.z1, R2.sargH, R2.tak) or "saknas")
	end
end

print("\nBanområdet — staket och belysning")

-- Uteridbanan hade inget staket alls i Roblox: webben ritade två reglar, och
-- primärplattformen ritade ingenting. Fotona i references/omnejd/banan-01..03
-- visar TRE reglar. Mät att det faktiskt kom ut åt båda hållen.
do
	local S = UBRFKomplex.banomrade.staket

	-- Uteridbanans västra långsida går x=176 från y=119 till y=159.
	-- Räkna det liggande virket längs den linjen och kontrollera att det
	-- är EN toppregel, EN sandsyll och eltrådarna — inte en stapel reglar.
	-- Banans rektangel LÄSES ur den exporterade geometrin. Koordinaterna stod
	-- avskrivna här (x = 176, y 119–159) och föll när banans MÄTTA kortsida
	-- flyttade den — fast staketet satt precis rätt. Fjärde stället i den här
	-- sviten med samma sjuka; därför exporteras banorna nu med namn.
	local B = UBRFKomplex.banor.uteridbanan
	local function langsVastraLangsidan(namn)
		local ut = {}
		for _, d in ipairs(delar) do
			if d.Name == namn then
				local f = fot(d)
				if math.abs(f.x + f.w / 2 - B.x) < 0.2 and f.h > B.h * 0.5 then
					table.insert(ut, f.z0 + (f.z1 - f.z0) / 2)
				end
			end
		end
		return ut
	end

	local topp = langsVastraLangsidan("Staketets toppregel")
	check("uteridbanan har en toppregel", #topp == 1, #topp .. " funna")
	check("toppregeln sitter på rätt höjd",
		#topp == 1 and math.abs(topp[1] - S.toppregel.z) < 0.02,
		#topp == 1 and string.format("%.2f m", topp[1]) or "kunde inte mätas")

	local syll = langsVastraLangsidan("Sandsyll")
	check("uteridbanan har sandsyllen som håller sanden", #syll == 1,
		#syll .. " funna")

	local trad = langsVastraLangsidan("Eltrad")
	check("eltrådarna följer BANOMRADE", #trad == #S.tradar,
		#trad .. " trådar av " .. #S.tradar)

	-- Hagarna omsluter gräs, inte sand, och ska INTE ha någon syll.
	-- Hage Ö1 går x=178 från y=65 till y=93.
	local hagsyll = 0
	for _, d in ipairs(delar) do
		if d.Name == "Sandsyll" then
			local f = fot(d)
			local mx, my = f.x + f.w / 2, f.y + f.h / 2
			local vid = false
			for _, r in pairs(UBRFKomplex.banor) do
				if mx >= r.x - 1 and mx <= r.x + r.w + 1
					and my >= r.y - 1 and my <= r.y + r.h + 1 then vid = true end
			end
			if not vid then hagsyll += 1 end
		end
	end
	check("hagarna har ingen sandsyll", hagsyll == 0, hagsyll .. " funna")

	local stolpar = raknaNamn("Staketstolpe")
	check("staketet fick stolpar", stolpar > 40, stolpar .. " stolpar")
	check("isolatorerna sitter på stolparna",
		raknaNamn("Isolator") > 0, raknaNamn("Isolator") .. " isolatorer")
end

-- Belysningsmasterna: dubbel armatur på tvärarm, en mast i vart och ett av
-- uteridbanans fyra hörn.
do
	-- B måste hämtas HÄR också: den var deklarerad i staketblocket ovanför och
	-- syntes inte i det här. Specen kraschade därför på B.x — och min gamla
	-- kontroll räknade rader som börjar med FEL, fick noll, och kallade det
	-- grönt. roblox/tests/kor.sh kräver numera att specen NÅR sin slutrad.
	local B = UBRFKomplex.banor.uteridbanan
	local MA = UBRFKomplex.banomrade.mast
	local master, armaturer = raknaNamn("Belysningsmast"), raknaNamn("Mastarmatur")
	local i_props = 0
	for _, pr in ipairs(UBRFKomplex.props) do
		if pr.typ == "mast" then i_props += 1 end
	end
	check("varje mast i datan blev en mast i modellen",
		master == i_props, master .. " byggda av " .. i_props .. " i datan")
	check("varje mast har två armaturer", armaturer == master * 2,
		armaturer .. " armaturer på " .. master .. " master")

	-- Hörnen på uteridbanan (x 176..196, y 119..159).
		local horn = { { B.x, B.y }, { B.x + B.w, B.y },
		               { B.x, B.y + B.h }, { B.x + B.w, B.y + B.h } }
	local traffar = 0
	for _, h in ipairs(horn) do
		for _, d in ipairs(delar) do
			if d.Name == "Belysningsmast" then
				local f = fot(d)
				if math.abs(f.x + f.w / 2 - h[1]) < 0.5
					and math.abs(f.y + f.h / 2 - h[2]) < 0.5 then
					traffar += 1
					break
				end
			end
		end
	end
	check("uteridbanans fyra hörn har var sin mast", traffar == 4,
		traffar .. " av 4 hörn")

	local hojd = 0
	for _, d in ipairs(delar) do
		if d.Name == "Belysningsmast" then hojd = fot(d).z1 end
	end
	check("masten är lika hög som i datan",
		math.abs(hojd - MA.hojd) < 0.05, string.format("%.2f m", hojd))
end

print("\nHela modellen")

do
	--[[ Ingenting ska ha hamnat utanför tomten. En del som gör det betyder
		att något räknats i studs där det skulle vara meter, eller tvärtom.

		UNDANTAGET ÄR OMGIVNINGEN, och det är ett enda lager. Marken var
		exakt tomtrektangeln, och mätt i Studio gick spelaren rakt norrut
		ut över kanten och föll ur världen — så länge Roblox baseplate låg
		kvar under allt var stupet maskerat. Grässkiktet utanför finns för
		att det inte ska finnas en kant, och det får därför ligga utanför.

		Undantaget är NAMNGIVET och räknat: blir de två, eller får något
		annat hamna utanför, faller raden ändå. ]]
	local ute, omgivning = 0, 0
	local utanfor = {}
	for _, d in ipairs(delar) do
		local f = fot(d)
		if f.x < -5 or f.y < -5 or f.x + f.w > UBRFKomplex.bredd + 5
			or f.y + f.h > UBRFKomplex.djup + 5 then
			--[[ Omgivningen känns igen på att den omsluter HELA tomten. ]]
			if f.x <= 0 and f.y <= 0 and f.x + f.w >= UBRFKomplex.bredd
				and f.y + f.h >= UBRFKomplex.djup then
				omgivning += 1
			else
				ute += 1
				if #utanfor < 4 then table.insert(utanfor, d.Name) end
			end
		end
	end
	check("ingen del hamnade utanför tomten", ute == 0,
		ute == 0 and "bara omgivningen" or (ute .. " utanför: " .. table.concat(utanfor, ", ")))
	check("omgivningen är ETT lager, inte flera", omgivning == 1, omgivning .. " lager")
end

do
	-- Attributnamnen måste vara rena ASCII; stubben kastar annars. Att vi kom
	-- hit betyder att alla SetAttribute-anrop klarade sig.
	check("alla attributnamn är giltiga i Roblox", true,
		"stubben fäller å/ä/ö och skriptet kom igenom")
end

--[[ ── Skärmtaken över entrédörrarna ──────────────────────────────
	`skarm` låg i den delade geometrin och ritades av webben, men
	Anlaggningen.luau läste aldrig fältet — dörrarna stod som nakna luckor i
	Roblox medan de på webben bar ett vitt skärmtak. Ingen grind märkte det,
	för ingen frågade efter delarna.

	Provet räknar mot GEOMETRIN i stället för mot ett fast tal: fäller någon
	bort byggandet blir det noll, och läggs en dörr till i datan följer
	kravet med av sig självt. ]]
do
	local medSkarm = 0
	for _, bg in ipairs(UBRFKomplex.byggnader) do
		for _, o in ipairs(bg.oppningar or {}) do
			if o.skarm then medSkarm += 1 end
		end
	end
	check("geometrin har dörrar med skärmtak", medSkarm > 0, medSkarm .. " st")

	--[[ `raknaNamn` matchar PLAIN (string.find med plain=true), inte mönster.
		Första versionen av det här provet skickade "^Skärmtak$" och fick noll
		— inte för att delarna saknades, utan för att ankarna lästes som
		bokstäver. ]]
	local tak, konsoler = raknaNamn("Skärmtak"), raknaNamn("Skärmkonsol")
	check("varje skärmtaksdörr har fått sin platta", tak == medSkarm,
		tak .. " plattor mot " .. medSkarm .. " dörrar")
	check("varje skärmtak står på två konsoler", konsoler == medSkarm * 2,
		konsoler .. " konsoler mot " .. (medSkarm * 2) .. " väntade")

	--[[ Stallets två entrédörrar, efter att produktägaren bytte plats på
		verandan och den enkla skärmtaksdörren 2026-09-02:

		  · gaveln mot grusplanen har entrédörren UNDER FÖRSTUKVISTEN, och
		    ska därför INTE ha ett eget skärmtak — verandan är dess tak,
		  · långsidan har den enkla dörren, och den SKA ha skärmtaket.

		Provet vaktar bytet åt båda håll. Skrivs bara den ena finns inget
		som hindrar att båda får skärmtak, eller ingen. ]]
	local stall = nil
	for _, bg in ipairs(UBRFKomplex.byggnader) do
		if bg.id == "stall" then stall = bg end
	end
	local gavelSkarm, langsidaSkarm = false, false
	for _, o in ipairs(stall and stall.oppningar or {}) do
		if o.typ == "dorrgul" and o.z0 == 0 then
			if o.sida == "N" and o.skarm then gavelSkarm = true end
			if o.sida == "W" and o.skarm then langsidaSkarm = true end
		end
	end
	check("gavelns entrédörr har INGET eget skärmtak — verandan är dess tak",
		not gavelSkarm)
	check("långsidans enkla dörr bär skärmtaket", langsidaSkarm)

	--[[ Förstukvisten ska stå på gaveln, inte på långsidan. `uFranOst` är
		gavelkonventionen; fanns `uFranNorr` kvar låg den på långsidan. ]]
	local K = UBRFKomplex.identitet.stall.forstukvist
	check("förstukvisten är placerad på gaveln", K.uFranOst ~= nil,
		"uFranOst = " .. tostring(K.uFranOst))
	check("verandan står fri från spiraltrappan",
		UBRFKomplex.identitet.stall.spiraltrappa.franGavelmitt
			> K.bredd / 2 + UBRFKomplex.identitet.stall.spiraltrappa.radie / 2,
		"trappa " .. UBRFKomplex.identitet.stall.spiraltrappa.franGavelmitt
			.. " m mot verandans kant " .. (K.bredd / 2))
end


--[[ ── BOXDÖRREN (#162, blockerare 2: fysisk ledning) ─────────────────

	Fronten byggdes i ETT stycke över hela fackets bredd, och då var varje
	box förseglad. Mätt i Studio: `Boxfront MB 5` var en solid skiva
	0,06 x 1,35 x 3,34 m utan öppning, och hästen kunde fysiskt inte lämna
	sin box. Hela den övriga rutten var fri — gången 2,58 m, E-porten
	3,60 m — så fronten var det ENDA hindret.

	Mätningarna nedan blir röda om någon bygger ihop fronten igen: att
	dörren finns per fack, att den är bred nog för hästen, och att den
	fasta panelen faktiskt KRYMPT med dörrens bredd. Den sista är den som
	fångar en dörr som lagts ovanpå en hel panel. ]]
do
	local BFD = (UBRFKomplex.identitet.stall.boxfront :: any).dorr
	check("boxdörrens mått finns i den delade datan", BFD ~= nil and BFD.bredd > 0,
		BFD and tostring(BFD.bredd) or "saknas")
	if BFD then
		local fronter = raknaNamn("Boxfront ")
		local dorrar = raknaNamn("Boxdörr ")
		check("varje boxfack har en boxdörr", dorrar == fronter,
			string.format("%d dörrar mot %d fronter", dorrar, fronter))

		--[[ Hästen är 0,62 m bred. En dörr som inte rymmer henne är lika
			stängd som ingen dörr alls. ]]
		local d = forstaNamn("Boxdörr ")
		check("boxdörren är bredare än hästen (0,62 m)",
			d ~= nil and math.max(d.Size.X, d.Size.Z) / 3 >= 0.62 + 0.20,
			d and string.format("%.2f m", math.max(d.Size.X, d.Size.Z) / 3) or "ingen")

		local f = forstaNamn("Boxfront ")
		local helBredd = UBRFKomplex.stall.boxB - 0.16
		check("den fasta panelen har krympt med dörrens bredd",
			f ~= nil and math.abs(math.max(f.Size.X, f.Size.Z) / 3 - (helBredd - BFD.bredd)) < 0.05,
			f and string.format("%.2f m, väntat %.2f", math.max(f.Size.X, f.Size.Z) / 3,
				helBredd - BFD.bredd) or "ingen")
	end
end
if fails > 0 then
	print(string.format("\n%d FEL", fails))
	error("bygge.spec: " .. fails .. " fel")
end
print("\nalla gröna")
