--!strict
-- Bygger hela UBRF-anläggningen i Studio ur den genererade geometrin.
--
-- Kör i ett run_code-anrop tillsammans med BuildKit och UBRFKomplex, eller lägg
-- båda som ModuleScripts i ServerStorage. Skriptet river sin gamla modell och
-- bygger om från grunden, precis som byggnadsskripten i _exempel.luau.
--
-- SKRIV INGA MÅTT HÄR. Alla tal kommer ur UBRFKomplex.luau, som i sin tur
-- genereras ur src/site.js — samma kod som webbspelet bygger sin värld av. Det
-- är hela poängen: Roblox och webben kan inte glida isär om anläggningens mått,
-- färger, öppningar eller om vilka hus som sitter ihop. Behöver ett mått ändras
-- ändras det i src/site.js, sedan körs `node tools/exportera-geometri.js`.
--
-- Det här skriptet får däremot ha egna åsikter om SÅDANT SOM INTE ÄR GEOMETRI:
-- material, tjocklekar, hur en öppning tecknas. Sådant är rendering, och
-- rendering får vara plattformsspecifik enligt paritetsregeln i CLAUDE.md.

local BK = BuildKit             -- inklistrad ovanför, eller require(...)
local G = UBRFKomplex           -- likaså
local GEO = Geometri            -- likaså; ren geometri, mätt i roblox/tests/

--[[ #162: i det inklistrade paketet ligger modulerna redan som lokala
	variabler ovanför den här raden — studio-paket.py inlinar dem. I en
	RIKTIG place (Rojo-synk eller den genererade .rbxlx) finns de i stället
	som syskonmoduler, och då är de tre ovan nil.

	Fallbacken gör att SAMMA fil bygger världen i båda vägarna. Det är hela
	poängen med blockeraren: förut byggde paketet en värld utan gameplay och
	Rojo-synken en gameplay utan värld, och då kan ingen testa First
	Playable. Nu finns det en enda världsbyggare, och den kan köras från
	båda hållen. ]]
if not BK then
	local syskon = script.Parent
	BK = require(syskon.BuildKit)
	GEO = require(syskon.Geometri)
	--[[ Geometrin ligger redan i ReplicatedStorage för klienten. Att mappa
		samma modul en andra gång hade gett två kopior av samma sanning, och
		det är precis vad projektet inte ska ha. Syskonet vinner om det finns,
		annars tas den delade. ]]
	local eget = syskon:FindFirstChild("UBRFKomplex")
	G = require(eget or game:GetService("ReplicatedStorage"):WaitForChild("UBRFKomplex"))
end

local YTOR = G.interiorytor     -- F02-C: delade interiörmaterial, inte en andra färglista

--[[ De gula dörrmarkörerna hör till den VISUELLA GRANSKNINGEN, inte till
	spelet. Blockeraren #162: Tobias stod på en av dem och väntade sig att
	något skulle hända. I QA-paketet ska de vara kvar — de är QA-hjälp och
	flera grindar räknar dem — men en spelbuild ska inte visa gula plattor
	som inte går att använda.

	`studio-paket.py --lage qa` sätter flaggan; `--lage spel` och den
	genererade placen gör det inte, och då blir den nil. ]]
local QA_MARKORER = UBRF_QA_MARKORER == true

local VAGGT = 0.3               -- väggtjocklek, rendering
local M3 = BK.M                 -- studs per meter, för passen som läser byggd geometri
local MARKT = 0.2               -- marklagrets tjocklek

--[[ Markens färg kommer ur MARKYTOR i src/site.js, samma tabell som webben
	målar av. En handskriven lista här gled isär från webbens (#493). ]]
local MARKFARG: { [string]: Color3 } = {}
for typ, yta in pairs(G.markytor) do
	MARKFARG[typ] = yta.farg
end

local MARKMATERIAL: { [string]: Enum.Material } = {
	gras   = Enum.Material.Grass,
	grus   = Enum.Material.Ground,
	asfalt = Enum.Material.Asphalt,
	sand   = Enum.Material.Sand,
	betong = Enum.Material.Concrete,
	aker   = Enum.Material.Ground,
}

-- Öppningarnas färger. Namnen kommer ur src/site.js och beskriver vad man ser:
-- portbla = de blågrå skjutportarna, portplat = durkplåtsdörrarna, dorrgul =
-- den ockragula stalldörren under förstukvisten.
local OPPNINGSFARG: { [string]: Color3 } = {
	--[[ Paletträttelsen ur `c40849e`, återförd 2026-09-24 sedan G8 visade
	     att `tools/kolla-dorrfarg.py` aldrig körts: kontrollen kom i samma
	     omergade gren som rättelsen, och `if [ -f ]`-skölden dolde att
	     ingen av dem fanns i main.

	     `dorr` stod på (228, 226, 218) — nästan vit. Kortet mäter
	     ridhusets entrédörr som svart. `dorrgul` stod på (206, 158, 62),
	     en mättad gul; kortet mäter den ockragula furun. Båda följer nu
	     korten, och korten följer verifierat originalmaterial. ]]
	-- VERIFIED: references/buildings/ridhus/KORT.md — Entrédörr (24, 24, 26)
	dorr       = Color3.fromRGB(24, 24, 26),
	-- VERIFIED: references/buildings/stall/KORT.md — Entrédörr (168, 118, 80)
	dorrgul    = Color3.fromRGB(168, 118, 80),
	--[[ [REFERENCE GAP] korten ger inget mätt värde för de här. Tonerna är
	     valda så att typerna går att skilja åt och så att de matchar
	     webbens. ATT DE ÄR I PARITET GÖR DEM INTE FOTOMÄTTA — märkningen
	     står kvar tills verkligheten kan verifieras. ]]
	portbla    = Color3.fromRGB(126, 147, 166),
	portplat   = Color3.fromRGB(180, 183, 185),
	portsilver = Color3.fromRGB(196, 199, 201),
	dorrvit    = Color3.fromRGB(232, 226, 212),
	dorrmork   = Color3.fromRGB(70, 63, 56),
}

local function arFonster(typ: string): boolean
	return typ == "fonster" or typ == "rund" or typ == "valv"
end

--[[ Går man igenom öppningen? Avgör både att fasaden får en lucka där och
	att dörrbladet blir en dörr med interaktion i stället för en målad panel.
	Ett fönster går man inte igenom, och inte en öppning med bröstning. ]]
local function garIgenom(o): boolean
	return not arFonster(o.typ) and (o.z0 or 0) <= 0.001
end

--[[ ── MARKEN BÄR ──────────────────────────────────────────────────

	P0 ur Tobias fysiska Studio-test: spawnen låg rätt, men den som gick
	ut från förstukvisten föll genom marken och dog. Orsaken stod på en
	rad här: varje marklager byggdes med `CanCollide = false`. Marken var
	DEKOR. Det som bar spelaren var husens golv — och utanför dem fanns
	ingenting.

	Att alla sex marktyper är gångbara är inte ett antagande: gräs, grus,
	asfalt, sand, betong och åker är de ytor anläggningen faktiskt består
	av, och en spelare som leder en häst mellan stallet och ridhuset går
	på dem. Listan är ändå EXPLICIT, inte ett globalt `true`: ett
	dekorlager som läggs till i framtiden ska tas bort ur den med ett
	beslut, inte ärva gångbarhet av misstag.

	── OCH MARKEN LIGGER UNDER GOLVEN ──────────────────────────────────

	P1-4 ur Tobias andra Studio-test: gräs syns inne i byggnaderna.

	Mätt, inte gissat: 1416 av 1748 provade punkter inne i ridhuset och
	1188 av 1292 i stallet hade ett MARKLAGER överst. Två orsaker, båda på
	en rad var.

	1. Alla femton marklager låg på EXAKT samma nivå — ovansidan y = 0.
	   Gräsmattan täcker hela tomten (210×170 m) och ligger alltså under
	   grusplanen, sanden och åkern. Coplanära ytor är odefinierade för
	   djupbufferten: renderaren visar en slumpmässig blandning, och det
	   syns som fläckar av gräs mitt i grusplanen.

	2. Husens grundplattor toppade också på y = 0, samma nivå igen. Inne i
	   ett hus fanns alltså ingen yta som var högre än gräset.

	Lagren staplas nu i datans ordning med en millimeter mellan sig och
	HELA stapeln ligger under noll. Översta marklagret toppar på -0,005 m;
	husens grundplattor står kvar på 0. Då finns det en entydig ordning:
	senare marklager vinner över tidigare, och varje husgolv vinner över
	all mark. Steget in genom en dörr blir en halv centimeter.

	Detta rör INTE vilken mark som ligger var — bara i vilken ordning
	ytorna staplas. Ingen rektangel flyttas. ]]
local GANGBAR_MARK: { [string]: boolean } = {
	gras = true, grus = true, asfalt = true, sand = true,
	betong = true, aker = true,
}
local MARKSTEG = 0.001          -- mellanrum mellan två marklager
local MARKTOPP = -0.02          -- det understa lagrets ovansida

local function byggMark(model: Model, base: CFrame)
	for i, m in ipairs(G.mark) do
		local topp = MARKTOPP + (i - 1) * MARKSTEG
		local p = BK.box(model, base, "Mark " .. m.typ,
			m.rekt.x, topp - MARKT, m.rekt.y, m.rekt.w, MARKT, m.rekt.h,
			MARKFARG[m.typ] or Color3.fromRGB(120, 120, 120),
			MARKMATERIAL[m.typ] or Enum.Material.Ground)
		p.CanCollide = GANGBAR_MARK[m.typ] == true
		p:SetAttribute("UBRFMark", m.typ)
	end
end

--[[ ══ ÖPPNINGAR SOM INTE ÄR PASSAGER ══════════════════════════════════

	P0-6 säger att ingen prompt får lova en passage som inte finns. Det
	lämnar två vägar när en öppning är blockerad: frigör passagen, eller
	sluta lova den. Den första är gjord ovan för allt som går att frigöra
	utan att hitta på geometri. Den här listan är den andra vägen, och den
	är AVSIKTLIGT obekväm: varje rad måste ha ett skäl, och
	`varldskoherens.spec` kräver dessutom att raden BEHÖVS — en öppning som
	går att passera får inte stå här.

	Öppningen byggs som förut; den syns i fasaden, för den finns i
	verkligheten. Den bär bara ingen prompt. ]]
local ICKE_PASSAGER: { { byggnad: string, sida: string, typ: string, u: number, skal: string } } = {
	{
		byggnad = "ridhus", sida = "W", typ = "dorr", u = 40,
		skal = "[REFERENCE GAP] Öppningen ligger bakom läktarens bänkrader. "
			.. "Att såga hål i läktaren för att dörren ska gå att använda vore "
			.. "påhittad geometri. VILKEN långsida läktaren ligger på är ännu "
			.. "inte avgjord (se noten i buildings/Vyer.luau); visar sig den "
			.. "ligga på östra sidan blir den här dörren fri och raden ska bort.",
	},
}

local function ickePassage(b, o): string?
	for _, r in ipairs(ICKE_PASSAGER) do
		if r.byggnad == b.id and r.sida == o.sida and r.typ == o.typ
			and math.abs(r.u - o.u) < 0.01 then
			return r.skal
		end
	end
	return nil
end

local stallEntreBlad: BasePart? = nil

local function byggOppning(model: Model, base: CFrame, b, o)
	-- Var öppningen sitter är geometri och ligger därför i Geometri.luau, som
	-- är mätt mot webbkoden. Hur den tecknas är rendering och ligger här.
	local x, z, along, side = GEO.oppningsHorn(b.rekt, o.sida, o.u, o.b)

	local namn = (o.label or o.typ) .. (if o.intern then " (intern)" else "")
	if arFonster(o.typ) then
		BK.window(model, base, x, z, o.z0, o.b, o.h, along, side,
			Color3.fromRGB(238, 236, 228))
	else
		local f = OPPNINGSFARG[o.typ] or Color3.fromRGB(200, 200, 200)
		local blad = BK.opening(model, base, namn, x, z, o.z0, o.b, o.h, along, side, f,
			Enum.Material.SmoothPlastic)
		--[[ #162: dörrbladet märks upp med det som behövs för att öppna det,
			så att serverns DorrService inte behöver gissa ur ett namn som
			"dorrvit" (flera dörrar delar namn). Attribut, inte tagg: den här
			filen körs också i byggbänkens stubbar, där CollectionService inte
			finns. Måtten kommer ur öppningen — inget nytt hittas på. ]]
		local skal = ickePassage(b, o)
		if skal then
			--[[ Syns i fasaden, lovar ingenting. Skälet står som attribut
				så att det går att läsa i Studio utan att leta i koden. ]]
			blad:SetAttribute("IngenPassage", skal)
			blad:SetAttribute("Byggnad", b.id)
			blad:SetAttribute("Sida", o.sida)
			blad:SetAttribute("Oppningstyp", o.typ)
		elseif garIgenom(o) then
			if b.id == "stall" and o.sida == "N" and o.typ == "dorrgul" then
				assert(stallEntreBlad == nil, "Flera blad for stallets nordentre")
				stallEntreBlad = blad
			end
			blad:SetAttribute("UBRFDorr", true)
			blad:SetAttribute("Byggnad", b.id)
			blad:SetAttribute("Sida", o.sida)
			blad:SetAttribute("Bredd", o.b)
			blad:SetAttribute("Hojd", o.h)
			blad:SetAttribute("Langs", along)
			blad:SetAttribute("Utat", side)
			--[[ ÖPPNINGSTYPEN ÄR INTERN och går till logiken, inte till
				spelaren. `Etikett` bar förut `o.typ`, så prompten skrev
				"dorrgul" ovanför "Öppna" — ett geometritoken i spelarens
				gränssnitt. Ingen öppning i datan har en riktig `label`, så
				ALLA dörrar läckte sitt token, inte bara den Tobias såg.
				`DorrService` väljer nu en människoläsbar, översatt text ur
				typen i stället. ]]
			blad:SetAttribute("Oppningstyp", o.typ)
			if typeof(o.label) == "string" and o.label ~= "" then
				blad:SetAttribute("Etikett", namn)
			end
		end
	end

	--[[ Skärmtaket över en entrédörr.

		`skarm` fanns i den delade geometrin och ritades av webben, men den
		här filen läste aldrig fältet — så varje dörr som på webben bar ett
		vitt skärmtak stod i Roblox som en naken lucka i väggen. Det är just
		det som avgör om något LÄSER som en entré på håll, och stallets
		klubbdörr mot grusplanen är en av dem.

		Förenklat mot webbens `v3dSkarmtak`: där är taket en gavelform med
		två sneda sidobalkar; här är det en platta med två konsoler. Samma
		mått och samma läge — stiliserat betyder förenklat, inte påhittat. ]]
	if o.skarm then
		local UT, TJOCK, OVER = 0.80, 0.13, 0.30
		local V = Color3.fromRGB(238, 236, 228)
		local y = o.z0 + o.h + OVER
		--[[ `side` är +1/-1 och pekar ut från fasaden längs den axel väggen
			INTE löper i. Plattan skjuter ut åt det hållet. ]]
		local ut = if side > 0 then 0 else -UT
		if along == "X" then
			BK.box(model, base, "Skärmtak", x + (o.b - o.skarm) / 2, y, z + ut,
				o.skarm, TJOCK, UT, V, Enum.Material.SmoothPlastic)
			for _, s in ipairs({ 0, 1 }) do
				BK.box(model, base, "Skärmkonsol",
					x + (o.b - o.skarm) / 2 + s * (o.skarm - 0.11), y - 0.62, z + ut,
					0.11, 0.62, 0.11, V, Enum.Material.SmoothPlastic)
			end
		else
			BK.box(model, base, "Skärmtak", x + ut, y, z + (o.b - o.skarm) / 2,
				UT, TJOCK, o.skarm, V, Enum.Material.SmoothPlastic)
			for _, s in ipairs({ 0, 1 }) do
				BK.box(model, base, "Skärmkonsol", x + ut, y - 0.62,
					z + (o.b - o.skarm) / 2 + s * (o.skarm - 0.11),
					0.11, 0.62, 0.11, V, Enum.Material.SmoothPlastic)
			end
		end
	end
end

--[[ ══ FASADEN SOM SEGMENT RUNT DÖRRARNA ═══════════════════════════════

	Blockerare i #162, funnen av Tobias i Studio: han stod på den gula
	markören vid den vita dörren och kom inte in. Orsaken satt inte i
	markören och inte i en saknad prompt — fasaden byggdes som FYRA HELA
	LÅDOR, och öppningarna MÅLADES på utsidan som 6 cm tunna paneler. Dörren
	fanns alltså att se men väggen bakom den kolliderade. Ingen kom in i
	något hus, med eller utan interaktion.

	Interiörväggarna var redan segmenterade med dörrarna som luckor
	(entréhallen, klubbdelen). Fasaden var inte det. Det här rättar just den
	skillnaden.

	INGEN BYGGNAD, DÖRR ELLER FÖNSTER FLYTTAS. Luckan läggs där öppningen
	redan står, räknad ur samma verifierade `b.oppningar` och samma
	`GEO.oppningsHorn` som panelen ritas ur. Väggen får en lucka; öppningen
	behåller sitt läge, sin bredd och sin höjd.

	Fönster segmenteras INTE — man går inte genom ett fönster — och inte
	heller en öppning med bröstning (`z0 > 0`). ]]

--[[ Luckornas spann längs väggens EGEN axel, sorterade.

	`oppningsHorn` räknar N och W baklänges, så spannet måste hämtas därifrån
	och inte räknas ut på nytt här — det är precis den detalj som annars
	lägger luckan i fel ände av fasaden. ]]
--[[ Var ligger väggen, och längs vilken axel löper den? ]]
local function vaggplan(r, sida: string): (number, string)
	if sida == "S" then return r.y, "X"
	elseif sida == "N" then return r.y + r.h, "X"
	elseif sida == "W" then return r.x, "Z"
	else return r.x + r.w, "Z" end
end

--[[ ── EN ÖPPNING I GRANNENS VÄGG ÄR EN ÖPPNING OCKSÅ HÄR ───────────────

	P0-6 ur Tobias andra Studio-test: "Gate/Öppna visas men spelaren kommer
	inte ut."

	Hästgången — hela skälet till att man kan leda hästen mellan stallet
	och ridhuset — byggdes som en sluten låda. Den har inga egna öppningar
	i datan, för den ÄR en passage: det är ridhusets `portbla` i öster och
	stallets `portbla` i väster som är dess ändar. De två portarna ligger
	dessutom exakt mitt för varandra, y 83,4–85,8 båda två.

	Ridhuset fick sin lucka, stallet sin, och hästgångens egna väggar stod
	kvar mellan dem. Två portar, tre väggar, ingen väg.

	Regeln här är härledd, inte påhittad: möts två byggnaders väggar och
	den ena har en genomgående öppning, så går den öppningen genom BÅDA.
	Ingen ny öppning skapas, ingen flyttas — grannens lucka kopieras till
	den vägg som annars murar igen den.

	Toleransen är 0,6 m: väggarna är 0,3 m tjocka och möts liv mot liv, så
	två väggplan som hör ihop ligger alltid närmare än så, och två som
	inte hör ihop längre bort. ]]
local VAGGMOTE = 0.6

local function egnaLuckor(b, sida: string): { { number } }
	local ut = {}
	for _, o in ipairs(b.oppningar or {}) do
		if o.sida == sida and garIgenom(o) then
			local x, z, along = GEO.oppningsHorn(b.rekt, o.sida, o.u, o.b)
			table.insert(ut, { (if along == "X" then x else z), o.b, o.h })
		end
	end
	return ut
end

local function luckor(b, sida: string): { { number } }
	local ut = egnaLuckor(b, sida)

	local plan, along = vaggplan(b.rekt, sida)
	local minA = if along == "X" then b.rekt.x else b.rekt.y
	local maxA = minA + (if along == "X" then b.rekt.w else b.rekt.h)

	for _, granne in ipairs(G.byggnader) do
		if granne.id ~= b.id then
			for _, s2 in ipairs({ "N", "S", "E", "W" }) do
				local plan2, along2 = vaggplan(granne.rekt, s2)
				if along2 == along and math.abs(plan2 - plan) <= VAGGMOTE then
					for _, l in ipairs(egnaLuckor(granne, s2)) do
						--[[ Bara den del av grannens lucka som faktiskt
							ligger längs den här väggen. ]]
						if l[1] + l[2] > minA and l[1] < maxA then
							table.insert(ut, { l[1], l[2], l[3] })
						end
					end
				end
			end
		end
	end

	table.sort(ut, function(p, q) return p[1] < q[1] end)
	return ut
end

--[[ En fasadvägg byggd som segment, med överstycke över varje lucka.

	`langd` löper längs `along`; `x`/`z` är väggens hörn som i `BK.wall`. ]]
local function vaggMedLuckor(model: Model, base: CFrame, namn: string,
	x: number, z: number, langd: number, hojd: number, t: number,
	along: "X" | "Z", farg: Color3, hal: { { number } }, material: Enum.Material?)
	local start = if along == "X" then x else z
	local slut = start + langd
	local kant = start

	local function segment(fran: number, till: number)
		if till - fran <= 0.001 then return end
		if along == "X" then
			BK.wall(model, base, namn, fran, z, till - fran, hojd, t, "X", farg, material)
		else
			BK.wall(model, base, namn, x, fran, till - fran, hojd, t, "Z", farg, material)
		end
	end

	for _, l in ipairs(hal) do
		local a0 = math.max(l[1], start)
		local a1 = math.min(l[1] + l[2], slut)
		if a1 > a0 then
			segment(kant, a0)
			--[[ Överstycket. Utan det blir luckan en glugg upp till nocken,
				och då är dörren inte längre en dörr. ]]
			local h = l[3]
			if hojd > h + 0.001 then
				if along == "X" then
					BK.box(model, base, namn .. " överstycke", a0, h, z,
						a1 - a0, hojd - h, t, farg, material)
				else
					BK.box(model, base, namn .. " överstycke", x, h, a0,
						t, hojd - h, a1 - a0, farg, material)
				end
			end
			kant = math.max(kant, a1)
		end
	end
	segment(kant, slut)
end

--[[ ══ STALLETS STÅENDE PANEL (#496) ═══════════════════════════════════

	Under listen ligger panelen, över listen och i gavelspetsarna står den
	(IMG_0250, stall-fasad-04). Höjden kommer ur FASADPANEL i src/site.js.

	Ett inbyggt material följer delens egna axlar. Den stående panelen är
	därför tunna skivor VRIDNA ett kvarts varv kring väggens normal, utanpå
	den vanliga väggen. Väggen själv är orörd: samma mått, dörrluckor och
	kollision. Skivorna är 2 cm och går inte att ta i; fönster och dörrar
	sticker ut 6 cm och ligger alltså kvar ovanpå.

	Att bräderna går vågrätt på en ovriden del kan bara Studio visa. ]]
local PANELSKIVA = 0.02
local function byggStaendePanel(model: Model, base: CFrame, b)
	local P = G.fasadpanel[b.id]
	local r, z = b.rekt, P.listZ
	local M, h = BK.M, b.hV - z
	assert(b.nock == "NS", "Den stående panelen är byggd för en nock i nord–syd")

	local function skiva(namn: string, storlek: Vector3, cf: CFrame)
		local del = Instance.new("Part")
		del.Name = "Stående panel " .. namn
		del.Anchored = true
		del.Color = b.fargV
		del.Material = Enum.Material.WoodPlanks
		del.Size = storlek * M
		del.CFrame = base * cf
		del.CanCollide, del.CanTouch, del.CanQuery = false, false, false
		del.Parent = model
	end

	--[[ Gavlarna: remsor om två bräder, från listen upp till takfallet. Varje
		remsa når takfallets högsta punkt inom sin bredd, så att ingen slät
		vägg syns. Yttre hörnet når då 19 cm över linjen och döljs i taket,
		som ligger 13–30 cm ovanför den. Remsor i stället för kilar: då
		hänger formen inte på hur en WedgePart är vänd. ]]
	local antal = math.floor(r.w / (2 * P.bradB) + 0.5)
	local bredd = r.w / antal
	for _, s in ipairs({
		{ "syd", r.y - PANELSKIVA / 2 }, { "norr", r.y + r.h + PANELSKIVA / 2 },
	}) do
		for i = 1, antal do
			local u = (i - 0.5) * bredd
			local franMitt = math.max(0, math.abs(u - r.w / 2) - bredd / 2)
			local hojd = h + (b.hN - b.hV) * (1 - franMitt / (r.w / 2))
			-- Lokala X pekar uppåt, lokala Y längs väggen.
			skiva(s[1], Vector3.new(hojd, bredd, PANELSKIVA),
				CFrame.new((r.x + u) * M, (z + hojd / 2) * M, s[2] * M)
					* CFrame.Angles(0, 0, math.pi / 2))
		end
	end
	for _, s in ipairs({
		{ "vast", r.x - PANELSKIVA / 2 },
		{ "ost", r.x + r.w + PANELSKIVA / 2 },
	}) do
		-- Lokala Z pekar nedåt, lokala Y längs väggen.
		skiva(s[1], Vector3.new(PANELSKIVA, r.h, h),
			CFrame.new(s[2] * M, (z + h / 2) * M, (r.y + r.h / 2) * M)
				* CFrame.Angles(math.pi / 2, 0, 0))
	end

	-- Listen runt huset, 4 cm ut: utanpå skivorna, innanför fönstren.
	local ut, lh = 0.04, P.listH
	for _, l in ipairs({
		{ r.x - ut, r.y - ut, r.w + 2 * ut, ut }, { r.x - ut, r.y + r.h, r.w + 2 * ut, ut },
		{ r.x - ut, r.y, ut, r.h }, { r.x + r.w, r.y, ut, r.h },
	}) do
		local d = BK.box(model, base, "Panellist", l[1], z - lh / 2, l[2], l[3], lh, l[4],
			b.svart, Enum.Material.Metal)
		d.CanCollide = false
	end
end

--[[ LISTEN PÅ RIDHUSETS NORRA GAVEL (#498), samma punkter som webben ritar.
	u mäts från östra hörnet, alltså mot fallande x. Listen går inte att ta i. ]]
local function byggFasadlist(model: Model, base: CFrame, b)
	local L, r, M = G.fasadlist[b.id], b.rekt, BK.M
	for i = 2, #L.punkter do
		local u0, z0 = L.punkter[i - 1][1], L.punkter[i - 1][2]
		local u1, z1 = L.punkter[i][1], L.punkter[i][2]
		local del = Instance.new("Part")
		del.Name = "Fasadlist"
		del.Anchored = true
		del.Color = b.svart
		del.Material = Enum.Material.Metal
		del.Size = Vector3.new(math.sqrt((u1 - u0) ^ 2 + (z1 - z0) ^ 2), L.listH, L.ut) * M
		del.CFrame = base * CFrame.new((r.x + r.w - (u0 + u1) / 2) * M, (z0 + z1) / 2 * M,
			(r.y + r.h + L.ut / 2) * M) * CFrame.Angles(0, 0, math.atan2(z0 - z1, u1 - u0))
		del.CanCollide, del.CanTouch, del.CanQuery = false, false, false
		del.Parent = model
	end
end

local function byggHus(model: Model, base: CFrame, b)
	local r = b.rekt
	local fasad = b.fargV
	local tak = b.fargT or fasad

	BK.box(model, base, b.id .. " grund", r.x, -0.25, r.y, r.w, 0.25, r.h,
		Color3.fromRGB(120, 120, 115), Enum.Material.Concrete)

	-- #496: bara stallet står i `fasadpanel`. Övriga hus behåller den släta väggen.
	local vaggmaterial: Enum.Material? = if G.fasadpanel[b.id] then Enum.Material.WoodPlanks else nil
	vaggMedLuckor(model, base, b.id .. " syd",  r.x, r.y, r.w, b.hV, VAGGT, "X", fasad, luckor(b, "S"), vaggmaterial)
	vaggMedLuckor(model, base, b.id .. " norr", r.x, r.y + r.h - VAGGT, r.w, b.hV, VAGGT, "X", fasad, luckor(b, "N"), vaggmaterial)
	vaggMedLuckor(model, base, b.id .. " vast", r.x, r.y, r.h, b.hV, VAGGT, "Z", fasad, luckor(b, "W"), vaggmaterial)
	vaggMedLuckor(model, base, b.id .. " ost",  r.x + r.w - VAGGT, r.y, r.h, b.hV, VAGGT, "Z", fasad, luckor(b, "E"), vaggmaterial)

	for _, o in ipairs(b.oppningar or {}) do
		byggOppning(model, base, b, o)
	end

	-- gableRoof vill ha nocken som "X" eller "Z". Spelets nock "NS" löper längs
	-- y, alltså längs z i Roblox.
	model:SetAttribute("GavelFarg", fasad)
	BK.gableRoof(model, base, r.x, r.y, r.w, r.h, b.hV,
		GEO.taklutning(r, b.hV, b.hN, b.nock),
		if b.nock == "NS" then "Z" else "X", 0.4, tak)
	if G.fasadpanel[b.id] then byggStaendePanel(model, base, b) end
	if G.fasadlist[b.id] then byggFasadlist(model, base, b) end
end

--[[ ══ IGENKÄNNINGSDRAGEN ═══════════════════════════════════════════

	Review 03:s tillägg: verifierade identitetsdrag fanns bara i webbens
	renderare, så primärplattformen saknade just det som avgör om någon
	känner igen UBRF. Måtten ligger nu i G.identitet, exporterade ur
	src/site.js — inte avskrivna hit.

	Bara det som gör att man känner igen huset. Dekor utan källa hör inte
	hemma här, och listar och skruvar hör inte till en fidelity-gate. ]]

local IDFARG = {
	huv     = Color3.fromRGB(78, 84, 92),
	svart   = Color3.fromRGB(38, 41, 46),
	vit     = Color3.fromRGB(238, 236, 228),
	betong  = Color3.fromRGB(194, 191, 182),
	stal    = Color3.fromRGB(154, 160, 166),
	kabel   = Color3.fromRGB(180, 185, 190),
	vent    = Color3.fromRGB(194, 199, 204),
	panel   = Color3.fromRGB(94, 44, 51),
	list    = Color3.fromRGB(238, 236, 228),
	trappa  = Color3.fromRGB(58, 62, 68),
}

local function byggStallIdentitet(model: Model, base: CFrame)
	local b = nil
	for _, x in ipairs(G.byggnader) do if x.id == "stall" then b = x end end
	if not b then return end
	local r, I = b.rekt, G.identitet.stall
	local cx = r.x + r.w / 2

	-- Huvraden på nocken, en per box. Det tydligaste draget på håll.
	local H = I.huvrad
	for i = 1, H.antal do
		local z = r.y + r.h - (H.forstaFranNorr + H.delning * (i - 1))
		BK.box(model, base, "Takhuv " .. i, cx - H.sida / 2, b.hN + 0.28 - H.hojd / 2,
			z - H.sida / 2, H.sida, H.hojd, H.sida, IDFARG.huv, Enum.Material.Metal)
		BK.box(model, base, "Huvhatt " .. i, cx - H.hattB / 2, b.hN + 0.62,
			z - H.hattB / 2, H.hattB, 0.09, H.hattB, IDFARG.huv, Enum.Material.Metal)
	end

	-- Snörasskyddet på båda takfallen, en tredjedel upp.
	local N = I.snorasskydd
	local halv, res = r.w / 2, b.hN - b.hV
	for _, sida in ipairs({ -1, 1 }) do
		local px = cx + sida * halv * N.andelUt
		local py = b.hV + res * N.andelUpp
		BK.box(model, base, "Snörasskydd " .. (if sida < 0 then "väst" else "öst"),
			px - 0.03, py + 0.14, r.y + 0.6, 0.06, 0.06, r.h - 1.2,
			IDFARG.svart, Enum.Material.Metal)
	end

	-- Förstukvisten på västra långsidan. u mäts från norra gaveln söderut.
	--[[ Förstukvisten sitter på NORRA GAVELN och skjuter ut mot grusplanen.

		Den låg på västra långsidan till 2026-09-02, då produktägaren bytte
		plats på verandan och gavelns enkla skärmtaksdörr. Spegelvänt mot
		förut: den sträcker sig nu längs x och skjuter ut i +z, i stället för
		tvärtom. `uFranOst` mäts från östra gavelhörnet, samma konvention som
		öppningarnas u på N-sidan. ]]
	local K = I.forstukvist
	local kx = r.x + r.w - K.uFranOst          -- verandans mitt längs gaveln
	local kn = r.y + r.h                       -- gavelns yttervägg
	BK.box(model, base, "Förstukvist golv", kx - K.bredd / 2, 0, kn,
		K.bredd, 0.14, K.djup, IDFARG.betong, Enum.Material.Concrete)
	BK.box(model, base, "Förstukvist tak", kx - K.bredd / 2 - 0.2, K.takfot, kn,
		K.bredd + 0.4, 0.12, K.djup + 0.2,
		b.fargT or IDFARG.huv, Enum.Material.Metal)
	for _, sida in ipairs({ -1, 1 }) do
		BK.box(model, base, "Förstukvist stolpe",
			kx + sida * (K.bredd / 2 - 0.2), 0, kn + K.djup - 0.25,
			0.15, K.takfot, 0.15, IDFARG.vit, Enum.Material.WoodPlanks)
	end
	-- Ribbräcket, med öppningen mitt för dörren. Spegelvänt med verandan:
	-- löper längs x vid gavelns yttre kant i stället för längs z.
	local sido = (K.bredd - 0.34 - K.oppning) / 2
	for _, sida in ipairs({ -1, 1 }) do
		BK.box(model, base, "Förstukvist räcke",
			kx + sida * (K.oppning / 2 + sido / 2) - sido / 2, 0.26,
			kn + K.djup - 0.21,
			sido, 1.2, 0.06, IDFARG.vit, Enum.Material.WoodPlanks)
	end

	-- Balkongen och spiraltrappan på klubbgaveln i norr.
	local BA, SP = I.balkong, I.spiraltrappa
	local gm = r.x + r.w / 2
	BK.box(model, base, "Balkong", gm - BA.bredd / 2, BA.z - 0.12,
		r.y + r.h, BA.bredd, 0.12, BA.djup, IDFARG.trappa, Enum.Material.Metal)
	BK.box(model, base, "Balkongräcke", gm - BA.bredd / 2, BA.z,
		r.y + r.h + BA.djup - 0.06, BA.bredd, BA.rackeH, 0.06,
		IDFARG.svart, Enum.Material.Metal)

	local sx = gm + SP.franGavelmitt
	BK.box(model, base, "Spiraltrappa spindel", sx - 0.09, 0, r.y + r.h + 0.53,
		0.18, BA.z + 0.5, 0.18, IDFARG.svart, Enum.Material.Metal)
	for i = 1, SP.steg do
		local vinkel = (i - 1) * 0.40
		BK.box(model, base, "Spiraltrappsteg " .. i,
			sx + math.cos(vinkel) * SP.radie / 2 - SP.radie / 2,
			BA.z * i / SP.steg,
			r.y + r.h + 0.62 + math.sin(vinkel) * SP.radie / 2 - 0.15,
			SP.radie, 0.05, 0.30, IDFARG.trappa, Enum.Material.Metal)
	end
end

local function byggRidhusIdentitet(model: Model, base: CFrame)
	local R, I = G.ridhus, G.identitet.ridhus
	local o = R.origo

	--[[ DEN ROSTBRUNA ÖVRE LÅNGVÄGGEN.

		`KNOWN MISMATCH`, rättad: Roblox byggde den på BÅDA långsidorna i
		nästan hela hallens längd. Det verifierade är motsatsen —
		`ridhus-inne-02` visar den på EN DEL av EN långsida, och resten av
		samma vägg är ljus. Webben har läst `ovreVagg.sida/y0/y1` sedan
		Review 03; Roblox gjorde det inte, och det var en av de tydligaste
		Roblox-only sanningarna som fanns kvar.

		Sidan kommer ur `sidor.panel` via `ovreVagg.sida`, så en framtida
		spegling flyttar väggen på båda ytorna samtidigt.

		Färgen läser den MÄTTA `R.panel` (#765B59 ur en färgmask på -02), inte
		IDFARG.panel — den senare var det gamla mättade rödlila. ]]
	local O = I.ovreVagg
	local y0, y1 = R.sargH + O.overSarg, R.tak - O.underTak
	local px = if O.sida == "W" then 0.16 else R.bredd - 0.16
	local pL = O.y1 - O.y0
	BK.box(model, base, "Övre långvägg", o.x + px - O.tjocklek / 2, y0,
		o.y + O.y0, O.tjocklek, y1 - y0, pL,
		R.panel or IDFARG.panel, Enum.Material.Metal)
	for i = 1, O.listar do
		local yy = y0 + 0.25 + (y1 - y0 - 0.5)
			* (if O.listar > 1 then (i - 1) / (O.listar - 1) else 0.5)
		BK.box(model, base, "Väggläkt", o.x + px - 0.05, yy, o.y + O.y0,
			0.10, 0.07, pL, R.panelList or IDFARG.list,
			Enum.Material.SmoothPlastic)
	end

	--[[ FÖNSTERBANDET byggs redan i byggRidhusInre. SPONSORSKYLTARNA byggdes
		INTE alls i Roblox — de fanns bara i webben. De hänger på panelen, i
		den ordning ridhus-inne-02 visar dem, och deras läge härleds ur
		panelens stycke i den delade datan. Förenklad grafik är i sin
		ordning; fel antal eller fel ordning är det inte. ]]
	local inat = if O.sida == "W" then 1 else -1
	for i, sk in ipairs(R.skyltar or {}) do
		local skylt = BK.box(model, base, "Sponsorskylt " .. i,
			o.x + px + inat * 0.06, y0 + (y1 - y0) * 0.30,
			o.y + sk.y - sk.b / 2, 0.05, 0.62, sk.b,
			sk.bg or Color3.fromRGB(242, 237, 226), Enum.Material.SmoothPlastic)
		skylt.CanCollide = false
		skylt:SetAttribute("Text", sk.text)
	end

	--[[ TAKSTOMMEN OCH UNDERTAKET.

		Roblox byggde stål, kabelstegar och ventilation men varken trästomme
		eller undertak — de talen fanns bara som literaler inne i webbens
		v3dRidhus. Review 10 har rätt i att en andra geometrisanning inte ska
		handkopieras hit: fakta ligger nu i `R.takstomme` och `R.takfarg`, och
		båda ytorna läser dem.

		Färgerna är MÄTTA: ridhusets takstolar är mörkt gråbruna och nästan
		neutrala, INTE varmt limträ som stallets. ]]
	local TS, TF = R.takstomme, R.takfarg
	if TS and TF then
		local halvS = R.bredd / 2
		local takL = math.sqrt(halvS ^ 2 + TS.resning ^ 2)
		local takV = math.atan2(TS.resning, halvS)
		for _, sida in ipairs({ -1, 1 }) do
			local fall = Instance.new("Part")
			fall.Name = "Ridhus takfall"; fall.Anchored = true
			--[[ Innertaket spärrar — se noten vid klubbdelens innertak. ]]
			fall.CanCollide = true
			fall.Color = TF.plat; fall.Material = Enum.Material.Metal
			fall.Size = Vector3.new(BK.M * takL, BK.M * TS.platT,
				BK.M * (R.langd + 0.6))
			fall.CFrame = base
				* CFrame.new(BK.M * (o.x + halvS + sida * halvS / 2),
					BK.M * (R.tak + TS.resning / 2),
					BK.M * (o.y + R.langd / 2))
				* CFrame.Angles(0, 0, -sida * takV)
			fall.Parent = model
		end
		local z = TS.start
		while z < R.langd do
			BK.box(model, base, "Ridhus takbalk", o.x, R.tak - 0.2 - TS.balkH / 2,
				o.y + z - TS.balkD / 2, R.bredd, TS.balkH, TS.balkD,
				TF.balk, Enum.Material.Wood).CanCollide = false
			BK.box(model, base, "Ridhus kungstolpe",
				o.x + halvS - TS.kungB / 2, R.tak - 0.05,
				o.y + z - TS.kungB / 2, TS.kungB, TS.kungH, TS.kungB,
				TF.balk, Enum.Material.Wood).CanCollide = false
			z += TS.delning
		end
	end

	-- MOTSÄGELSE 3: takets stål, kabelstegar och ventilation.
	local P = I.takProfiler
	for i, a in ipairs(P.andelar) do
		BK.box(model, base, "Stålprofil " .. i, o.x + R.bredd * a - P.b / 2,
			R.tak - P.underTak - P.h, o.y + 0.5, P.b, P.h, R.langd - 1,
			IDFARG.stal, Enum.Material.Metal)
	end

	local K = I.kabelstegar
	for i, a in ipairs(K.andelar) do
		local x = o.x + R.bredd * a
		for _, d in ipairs({ -K.bredd / 2, K.bredd / 2 - 0.05 }) do
			BK.box(model, base, "Kabelstege " .. i, x + d, R.tak - K.underTak,
				o.y + 1, 0.05, 0.16, R.langd - 2, IDFARG.kabel, Enum.Material.Metal)
		end
		-- Stegpinnarna. Utan dem läser stegen som ännu en balk.
		local z = 2
		while z < R.langd - 2 do
			BK.box(model, base, "Stegpinne", x - K.bredd / 2, R.tak - K.underTak,
				o.y + z, K.bredd, 0.03, 0.05, IDFARG.kabel, Enum.Material.Metal)
			z += K.pinnDelning
		end
	end

	local V = I.ventkanaler
	for i, a in ipairs(V.andelar) do
		local x = o.x + R.bredd * a
		BK.box(model, base, "Ventkanal " .. i, x - V.radie, R.tak - V.underTak - V.radie,
			o.y + 1.5, V.radie * 2, V.radie * 2, R.langd - 3,
			IDFARG.vent, Enum.Material.Metal)
		local z = 5
		while z < R.langd - 4 do
			BK.box(model, base, "Ventdon", x - 0.16, R.tak - V.underTak - 0.63,
				o.y + z - 0.16, 0.32, 0.42, 0.32, IDFARG.vent, Enum.Material.Metal)
			z += V.donDelning
		end
	end
end

-- Staketen runt banorna och hagarna. Sträckorna kommer ur G.staket, måtten
-- ur G.banomrade.staket. Trästaketet har TRE reglar — mätt i
-- references/omnejd/banan-03. Webben ritade tidigare två, och Roblox ritade
-- inga alls: uteridbanan stod helt utan inhägnad på primärplattformen.
--
-- Alla sträckor i src/site.js är axelparallella, så box räcker. Skulle en
-- diagonal sträcka läggas till måste den här funktionen byggas om.
local STAKETFARG: { [string]: { regel: Color3, stolpe: Color3 } } = {
	tra  = { regel = Color3.fromRGB(176, 161, 132), stolpe = Color3.fromRGB(138, 122, 94) },
	rail = { regel = Color3.fromRGB(122, 46, 40),  stolpe = Color3.fromRGB(106, 40, 34) },
	el   = { regel = Color3.fromRGB(140, 133, 120), stolpe = Color3.fromRGB(110, 106, 94) },
}

--[[ STAKETENS SOLIDA BITAR — grindöppningarna bortsubtraherade.

     Motsvarigheten till `staketSegment()` i src/site.js, och den finns
     av samma skäl: en grind som bara är en markör är ingen grind.
     Tobias produkttest 2026-09-06 fällde webben på precis det, och en
     rättelse som bara gällde webben hade lämnat Roblox med slutna
     hagar — paritetsregeln säger att spelvärlden ska motsvara sig
     själv på båda ytorna.

     Grinden anges som en punkt på staketlinjen plus en bredd; punkten
     projiceras på det segment den ligger på och segmentet delas. ]]
local function staketSegment(st): { { number } }
	local ut = {}
	for i = 1, #st.p - 1 do
		local x0, y0 = st.p[i][1], st.p[i][2]
		local x1, y1 = st.p[i + 1][1], st.p[i + 1][2]
		local dx, dy = x1 - x0, y1 - y0
		local L = math.sqrt(dx * dx + dy * dy)
		if L >= 1e-9 then
			local hal = {}
			for _, g in ipairs((st :: any).grindar or {}) do
				local t = ((g.p[1] - x0) * dx + (g.p[2] - y0) * dy) / (L * L)
				if t >= 0 and t <= 1 then
					local px, py = x0 + dx * t, y0 + dy * t
					--[[ Punkten måste ligga PÅ linjen, inte bara projiceras
					     på den — annars öppnar en grind på en annan sida
					     fel sträcka. ]]
					if math.sqrt((px - g.p[1]) ^ 2 + (py - g.p[2]) ^ 2) <= 0.35 then
						local halv = (g.bredd or 2.0) / 2 / L
						table.insert(hal, { math.max(0, t - halv), math.min(1, t + halv) })
					end
				end
			end
			table.sort(hal, function(a, b) return a[1] < b[1] end)
			local t0 = 0
			for _, h in ipairs(hal) do
				if h[1] > t0 then
					table.insert(ut, { x0 + dx * t0, y0 + dy * t0, x0 + dx * h[1], y0 + dy * h[1] })
				end
				t0 = math.max(t0, h[2])
			end
			if t0 < 1 then
				table.insert(ut, { x0 + dx * t0, y0 + dy * t0, x1, y1 })
			end
		end
	end
	return ut
end

local function byggStaket(model: Model, base: CFrame)
	local S = G.banomrade.staket
	for _, st in ipairs(G.staket) do
		local farg = STAKETFARG[st.typ] or STAKETFARG.tra
		-- Trästaketet vid banan är inte en stapel likadana reglar: EN kraftig
		-- toppregel, eltråd på svarta isolatorer under, och där staketet
		-- omsluter sand en grov syll i marknivå som håller sanden. Mätt i
		-- references/omnejd/banan-01. Rail och el är enklare.
		local reglar, stolpH, delning, tj
		if st.typ == "tra" then
			reglar, stolpH, delning, tj = {}, S.stolpH, S.stolpDelning, S.stolpTvarsnitt
		elseif st.typ == "rail" then
			reglar, stolpH, delning, tj = { 0.38, 0.80 }, 0.85, 3.0, 0.12
		else
			reglar, stolpH, delning, tj = { 0.70, 1.05 }, 1.0, 6.0, 0.07
		end

		for _, bit in ipairs(staketSegment(st)) do
			local a, b = { bit[1], bit[2] }, { bit[3], bit[4] }
			local dx, dz = b[1] - a[1], b[2] - a[2]
			local len = math.sqrt(dx * dx + dz * dz)
			if len >= 0.01 then
				local langsX = math.abs(dx) >= math.abs(dz)
				local x0 = math.min(a[1], b[1])
				local z0 = math.min(a[2], b[2])

				--[[ ── VAD I ETT STAKET SOM FAKTISKT SPÄRRAR ──────────────

					Mätt i P0-A: ALLT liggande virke bar `CanCollide = false`,
					så bara stolparna spärrade — med 2,60 m mellan sig. En
					häst är 0,62 m bred. Hagarna höll alltså ingenting: man
					gick, och hästen gick, rakt emellan stolparna.

					Det är inte en fråga om osynliga väggar utan om vilken
					del av staketet som är virke. Toppregeln är 13 x 9 cm
					och sandsyllen 26 x 11 cm — grovt virke man inte går
					igenom. Eltråden är 2,5 mm och ISOLERAR, den spärrar
					inte: att göra en tråd solid vore just den grova
					lösningen som inte ska väljas när riktig geometri
					räcker.

					Toppregeln ligger på 1,235–1,365 m. Hästens hölje står
					på 0,67–1,45 m och spelarens bål på ungefär samma höjd,
					så regeln tar dem båda. Grindarna är redan bortskurna ur
					sträckorna av `staketSegment()`, alltså blir öppningarna
					öppna även nu.

					Sista kolumnen säger om delen spärrar. ]]
				-- Liggande virke: (namn, mitthöjd, höjd, djup, färg, material, spärrar)
				local liggande = {}
				if st.typ == "tra" then
					local T = S.toppregel
					table.insert(liggande, { "Staketets toppregel", T.z, T.h, T.d,
						farg.regel, Enum.Material.WoodPlanks, true })
					if st.sandkant then
						local Y = S.sandsyll
						table.insert(liggande, { "Sandsyll", Y.z, Y.h, Y.d,
							Color3.fromRGB(156, 138, 110), Enum.Material.Wood, true })
					end
					for _, y in ipairs(S.tradar) do
						table.insert(liggande, { "Eltrad", y, S.tradTjocklek, S.tradTjocklek,
							Color3.fromRGB(58, 54, 46), Enum.Material.Metal, false })
					end
				else
					--[[ `el` är tomtgräns och SPÄRRAR. `rail` är vägledande
						och gör det inte.

						Klassningen följer datans egen beskrivning: rail är
						"låg falurödmålad trärail (parkering/lekhage)" — en
						markering, inte en inhägnad. Mätt när den gjordes
						spärrande: railen framför klubbgaveln ligger på
						y = 121,5, alltså INNE i stallets klubbdel, och en
						solid rail där stänger entréhallen. Att den ligger
						inne i huset är ett placeringsfel som hör till
						miljöägaren; att göra den genomsläpplig för att
						dölja det vore fel väg. Den spärrar inte därför att
						den inte ska spärra. ]]
					local sparrar = st.typ == "el"
					for _, y in ipairs(reglar) do
						table.insert(liggande, { "Staketregel " .. st.typ, y, 0.10, 0.05,
							farg.regel, Enum.Material.WoodPlanks, sparrar })
					end
				end

				for _, L in ipairs(liggande) do
					local namn, y, hojd, djup = L[1], L[2], L[3], L[4]
					local w = if langsX then len else djup
					local d = if langsX then djup else len
					local px = if langsX then x0 else x0 - djup / 2
					local pz = if langsX then z0 - djup / 2 else z0
					local r = BK.box(model, base, namn,
						px, y - hojd / 2, pz, w, hojd, d, L[5], L[6])
					r.CanCollide = L[7] == true
				end

				local n = math.max(1, math.floor(len / delning + 0.5))
				for k = 0, n do
					local t = k / n
					local sx = a[1] + dx * t - tj / 2
					local sz = a[2] + dz * t - tj / 2
					BK.box(model, base, "Staketstolpe " .. st.typ,
						sx, 0, sz, tj, stolpH, tj,
						farg.stolpe, Enum.Material.Wood)
					-- De svarta isolatorerna som bär eltråden.
					if st.typ == "tra" then
						for _, y in ipairs(S.tradar) do
							local iso = BK.box(model, base, "Isolator",
								sx + (tj - S.isolatorB) / 2, y - S.isolatorH / 2,
								sz + (tj - S.isolatorB) / 2,
								S.isolatorB, S.isolatorH, S.isolatorB,
								Color3.fromRGB(38, 36, 31), Enum.Material.SmoothPlastic)
							iso.CanCollide = false
						end
					end
				end
			end
		end
	end
end

--[[ ══ SKYLTARNA UR PROPS ══════════════════════════════════════════════

	Blockerare ur Tobias tredje Studio-test, punkt 4: skylten
	UPPLANDS-BRO RYTTARFÖRENING saknas i Roblox trots att den ligger i
	källkanon. Det är ett PARITETSFEL, inte ett designönskemål.

	Orsaken var bredare än en skylt. `G.props` har 26 poster — skyltar,
	silon, flaggan, vägvisaren, stenhästarna, balarna, busskylten — och
	Roblox byggde EN typ av dem: `mast`. Webben ritar dem alla.

	Här byggs de som är SKYLTAR, alltså det ordern gäller. Måtten portas
	ur webbens `v3dTextPanel`-anrop i `src/varld3d.js` — 5,0 × 0,7 m på
	3,4 m för `skylt`, 1,6 × 0,4 m på 3,0 m för `cafeskylt`, vriden
	`atan2(norm.x, norm.y)`. Inget hittas på: läge, normal och text
	kommer ur samma exporterade data webben läser.

	TEXTEN RENDERAS, sedan den lokala Studio-körningens §7. Den stod förut
	bara som ATTRIBUT, med motiveringen att en `SurfaceGui` vore att byta
	renderingsteknik i en paritetsrättelse. Runtime-mätningen avgjorde
	frågan: båda skivorna hade **noll** barn, hela `workspace` hade noll
	`SurfaceGui`, och skylten var en blank benvit platta på ridhusets
	fasad. Webben ritar texten; Roblox gjorde det inte.

	En `SurfaceGui` med en `TextLabel` ÄR vägen att skriva text på en del i
	Roblox — det är inte en ny teknik, det är den enda. Orden kommer ur
	samma kanon som förut och hittas inte på här.

	FACE:EN ÄR INTE GODTYCKLIG. Delen vrids `atan2(n[1], n[2])`, vilket
	lägger dess lokala +Z längs propens utåtriktade normal — alltså är
	`Back` den utåtvända sidan medan modellen ännu står i kartans ram.
	Speglingen vänder lokala Z (se `BuildKit.speglaCF`), och `speglaModell`
	byter därför Front mot Back så att texten blir kvar på samma FYSISKA
	sida. Utan det bytet hade skylten haft sin text vänd in i väggen — och
	det är samma felklass som spawnen råkade ut för.

	De övriga proptyperna är fortfarande obyggda. Det är miljöarbete och
	redovisas som ett mätt fynd i stället för att smygas in här. ]]
local SKYLTMATT: { [string]: { b: number, h: number, y: number } } = {
	skylt = { b = 5.0, h = 0.7, y = 3.4 },
	cafeskylt = { b = 1.6, h = 0.4, y = 3.0 },
}
local SKYLTTEXT: { [string]: string } = {
	cafeskylt = "CAFÉ KRUBBAN",
}

local function byggSkyltar(model: Model, base: CFrame)
	for _, p in ipairs(G.props or {}) do
		local matt = SKYLTMATT[p.typ]
		if matt then
			local x, z = p.pos[1], p.pos[2]
			local n = p.norm or { 0, -1 }
			local vin = math.atan2(n[1], n[2])
			local del = Instance.new("Part")
			del.Name = "Skylt " .. tostring(p.typ)
			del.Anchored = true
			del.CanCollide = false
			del.Size = Vector3.new(matt.b * BK.M, matt.h * BK.M, 0.08 * BK.M)
			del.CFrame = base * CFrame.new(x * BK.M, matt.y * BK.M, z * BK.M)
				* CFrame.Angles(0, vin, 0)
			del.Color = Color3.fromRGB(239, 232, 216)
			del.Material = Enum.Material.SmoothPlastic
			local text = SKYLTTEXT[p.typ] or tostring(p.text or "")
			del:SetAttribute("Text", text)
			del:SetAttribute("Propstyp", tostring(p.typ))
			del.Parent = model

			local yta = Instance.new("SurfaceGui")
			yta.Name = "Skyltyta"
			--[[ `Back` = lokala +Z = normalens håll, före speglingen. ]]
			yta.Face = Enum.NormalId.Back
			yta.AlwaysOnTop = false
			--[[ Fast pixeltäthet: skylten ska vara lika läsbar på 5 m som
				på 1,6 m, och en `SurfaceGui` utan den här skalar texten
				efter delens studs. ]]
			yta.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
			yta.PixelsPerStud = 40
			yta.Parent = del

			local etikett = Instance.new("TextLabel")
			etikett.Name = "Text"
			etikett.Size = UDim2.new(1, 0, 1, 0)
			etikett.BackgroundTransparency = 1
			etikett.Font = Enum.Font.GothamBold
			--[[ Skalad text: skivorna är 5,0 × 0,7 m och 1,6 × 0,4 m, och
				ett fast `TextSize` hade fyllt den ena och spillt ur den
				andra. ]]
			etikett.TextScaled = true
			etikett.TextColor3 = Color3.fromRGB(38, 42, 46)
			etikett.Text = text
			etikett.Parent = yta
		end
	end
end

--[[ ── DRESSYRBOKSTÄVERNA (#289) ─────────────────────────────────────

	De tolv fasta bokstäverna A C K V E S H F P B R M på ridhusets sarg.
	Id och läge kommer ORDAGRANT ur `G.ridhus.dressyrBokstaver`, som
	`tools/exportera-geometri.js` genererar ur `DRESSYRBOKSTAVER` i
	`src/data.js` — ingen egen lista här. Regeln för vilken sarg en bokstav
	sitter på är densamma som webbens `bokstavLage` (src/world.js): x == 0
	västra långsidan, x == bredden östra, y == 0 södra kortsidan, annars
	norra; `paSarg` sätter skylten på den fysiska sargen (C hänger på norra
	sargen framför C-blocket, där fotot visar den).

	Skylten är en liten skiva på sargens insida med bokstaven som stor
	`TextLabel`. Bildgåtan finns bara som ATTRIBUT (`Bild`, `BildKalla`):
	endast C, F, B och M är verifierade ur foto, och inga nya bilder
	ritas. Det lösa bokstavsstället bakom sargen (`bokstavsstall`) är en
	annan sak och rörs inte. ]]
local BOKSTAV_B, BOKSTAV_H, BOKSTAV_Y = 0.9, 0.7, 1.0
local function byggDressyrBokstaver(model: Model, base: CFrame)
	local R = G.ridhus
	local lista = R.dressyrBokstaver
	if not lista or not R.dressyr then return end
	local o, dr, ba = R.origo, R.dressyr, R.bana
	for _, bo in ipairs(lista) do
		local x, y = dr.x + bo.x, dr.y + bo.y
		local nx, nz -- normalen: INÅT mot banan
		if bo.paSarg == "N" then
			y = ba.y + ba.h
			nx, nz = 0, -1
		elseif bo.paSarg == "S" then
			y = ba.y
			nx, nz = 0, 1
		elseif bo.x == 0 then
			nx, nz = 1, 0
		elseif bo.x == dr.w then
			nx, nz = -1, 0
		elseif bo.y == 0 then
			nx, nz = 0, 1
		else
			nx, nz = 0, -1
		end
		local vin = math.atan2(nx, nz)
		local del = Instance.new("Part")
		del.Name = "Dressyrbokstav " .. bo.b
		del.Anchored = true
		del.CanCollide = false
		del.Size = Vector3.new(BOKSTAV_B * BK.M, BOKSTAV_H * BK.M, 0.05 * BK.M)
		del.CFrame = base * CFrame.new((o.x + x + nx * 0.04) * BK.M, BOKSTAV_Y * BK.M, (o.y + y + nz * 0.04) * BK.M)
			* CFrame.Angles(0, vin, 0)
		del.Color = Color3.fromRGB(244, 244, 240)
		del.Material = Enum.Material.SmoothPlastic
		del:SetAttribute("BokstavId", bo.b)
		del:SetAttribute("Bild", tostring(bo.bild))
		del:SetAttribute("BildKalla", tostring(bo.bildKalla))
		del:SetAttribute("Layout", string.format("%g,%g", bo.x, bo.y))
		del.Parent = model

		local yta = Instance.new("SurfaceGui")
		yta.Name = "Bokstavsyta"
		yta.Face = Enum.NormalId.Back
		yta.AlwaysOnTop = false
		yta.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
		yta.PixelsPerStud = 40
		yta.Parent = del

		local etikett = Instance.new("TextLabel")
		etikett.Name = "Text"
		etikett.Size = UDim2.new(1, 0, 1, 0)
		etikett.BackgroundTransparency = 1
		etikett.Font = Enum.Font.GothamBold
		etikett.TextScaled = true
		etikett.TextColor3 = Color3.fromRGB(38, 42, 46)
		etikett.Text = bo.b
		etikett.Parent = yta
	end
end

-- Belysningsmasterna runt uteridbanan. Dubbel armatur på en tvärarm — se den
-- närmaste masten i references/omnejd/banan-03. Lägena står i G.props.
local function byggMaster(model: Model, base: CFrame)
	local MA = G.banomrade.mast
	for _, p in ipairs(G.props) do
		if p.typ == "mast" then
			local x, z = p.pos[1], p.pos[2]
			local d = MA.stamOver * 2
			BK.box(model, base, "Belysningsmast", x - d / 2, 0, z - d / 2,
				d, MA.hojd, d, Color3.fromRGB(140, 143, 146), Enum.Material.Metal)
			local arm = BK.box(model, base, "Mastarm", x - MA.armB / 2, MA.hojd,
				z - MA.armD / 2, MA.armB, MA.armH, MA.armD,
				Color3.fromRGB(140, 143, 146), Enum.Material.Metal)
			arm.CanCollide = false
			for _, dx in ipairs({ -MA.lampDelning / 2, MA.lampDelning / 2 }) do
				local lampa = BK.box(model, base, "Mastarmatur",
					x + dx - MA.lampB / 2, MA.hojd + MA.armH - MA.lampH,
					z - MA.lampD / 2, MA.lampB, MA.lampH, MA.lampD,
					Color3.fromRGB(58, 61, 64), Enum.Material.Metal)
				lampa.CanCollide = false
			end
		end
	end
end

--[[ ══ FIRST PLAYABLE-SPAWNEN ═══════════════════════════════════════════

	Blockerare i #162, punkt C: Tobias spawnade för långt från starten.
	Orsaken var att INGEN `SpawnLocation` skapades någonstans i repot, så
	Roblox spawnade på sitt eget standardläge.

	FÖRSTA FÖRSÖKET VAR FEL, och felet var mitt: jag la spawnen på
	`STALL-ANKOMST`:s kameraläge, 6,0 m norr om stallets nordfasad. Mätt i
	bänken finns det INGEN kolliderande yta där — den nordligaste byggda
	ytan vid dörrens x är verandagolvet, som når 2,80 m ut. Spawnen låg
	alltså 3,2 m ut över tomrummet, och Tobias föll och dog.

	Att en KAMERA står 6 m ut är riktigt: en kamera behöver ingen mark. Att
	en SPAWN gör det är inte det. Läget härleds därför nu ur verandan
	(`I.forstukvist`, verifierad data): mitt på verandagolvet, i räckets
	öppning, som är gjord "mitt för dörren". Det är där en besökare
	faktiskt står när hon kommit upp på verandan och vänt sig mot den
	ockragula entrédörren — och det är byggd, kolliderande betong.

	Plattan är GENOMSKINLIG och kolliderar INTE. Den är en spawnpunkt, inte
	dekor och inte golv: verandagolvet under bär kroppen. Att det finns
	kolliderande mark under spawnen mäts nu av `forstaplayable.spec` — det
	är den mätning som saknades och som hade fångat det här utan en
	människa i Studio. ]]

local FORSTUKVIST_GOLVTOPP = 0.14   -- som golvet byggs i byggStallIdentitet

local function byggSpawn(model: Model, base: CFrame)
	local stall
	for _, b in ipairs(G.byggnader) do
		if b.id == "stall" then stall = b end
	end
	if not stall then
		warn("[UBRF] Ingen byggnad 'stall' — First Playable-spawnen hoppas över.")
		return
	end

	local dorr
	for _, o in ipairs(stall.oppningar or {}) do
		if o.sida == "N" and o.typ == "dorrgul" then dorr = o end
	end
	local K = G.identitet and G.identitet.stall and G.identitet.stall.forstukvist
	if not dorr or not K then
		warn("[UBRF] Stallets entrédörr eller förstukvist saknas i datan — "
			.. "spawnen hoppas över hellre än att gissa ett läge.")
		return
	end

	local r = stall.rekt
	--[[ Samma härledning som verandan byggs ur: mitten längs gaveln, och
		gavelns yttervägg som nollpunkt norrut. Flyttas verandan följer
		spawnen med. ]]
	local sx = r.x + r.w - K.uFranOst
	local sz = r.y + r.h + K.djup / 2
	local dx, dz = GEO.oppningsMitt(r, "N", dorr.u, dorr.b)

	local M = BK.M
	local sp = Instance.new("SpawnLocation")
	sp.Name = "UBRFStart"
	sp.Anchored = true
	sp.CanCollide = false
	sp.Transparency = 1
	sp.Size = Vector3.new(4, 0.2, 4)
	sp.Neutral = true
	sp.Duration = 0
	--[[ Riktningen tas som en BLICK MOT DÖRREN i stället för som en vinkel.
		Webbens `rikt` och Roblox yaw har olika konvention, och en vinkel som
		räknas om för hand är precis den sorts detalj som tystnar fel. Ser man
		dörren när man spawnar är riktningen rätt, oavsett konvention. ]]
	local h = FORSTUKVIST_GOLVTOPP + 0.1
	local har = (base * CFrame.new(sx * M, h * M, sz * M)).Position
	local dit = (base * CFrame.new(dx * M, h * M, dz * M)).Position
	sp.CFrame = CFrame.lookAt(har, Vector3.new(dit.X, har.Y, dit.Z))
	sp:SetAttribute("UBRFStart", true)
	sp:SetAttribute("MotDorr", "stall N dorrgul")
	sp:SetAttribute("Star", "förstukvistens golv")
	sp:SetAttribute("AvstandM", K.djup / 2)
	sp.Parent = model
end

local function byggDorrmarkorer(model: Model, base: CFrame)
	for _, d in ipairs(G.dorrar) do
		local p = BK.box(model, base, "Dörr " .. d.id,
			d.pos[1] - 0.5, 0, d.pos[2] - 0.5, 1, 0.1, 1,
			Color3.fromRGB(240, 210, 90), Enum.Material.Neon)
		p.CanCollide = false
		p:SetAttribute("Mot", d.mot)
		p:SetAttribute("Text", d.text)
	end
end

--[[ ══ INSIDORNA ═════════════════════════════════════════════════════════

	Review 02: att datan finns i den generade modulen räcker inte om byggaren
	struntar i den. Fyra boxrader och två gångar ska gå att SE i Roblox, inte
	bara stå i en tabell.

	Det som byggs är Gate F01:s STRUKTUR — planformen, gångarna, tvärkorridoren,
	de namngivna rummen, ridbanan, läktaren. Inte möblering: ingen spånremsa,
	inga namnskyltar, inga hinder. Det är rendering och hör inte till en
	fidelity-gate.

	Interiörernas lokalkoordinater sitter i husets sydvästra hörn. Offseten
	kommer ur exporten (G.stall.origo) och räknas inte om här. ]]

local INRE = {
	golv    = Color3.fromRGB(140, 136, 128),
	gang    = Color3.fromRGB(154, 150, 142),
	vagg    = Color3.fromRGB(207, 200, 188),
	box     = Color3.fromRGB(126, 96, 66),
	front   = Color3.fromRGB(150, 150, 155),
	sand    = Color3.fromRGB(206, 186, 148),
	laktare = Color3.fromRGB(112, 84, 60),
	glas    = Color3.fromRGB(170, 205, 225),
	rum     = Color3.fromRGB(186, 180, 170),
}

--[[ Väggar och rum ur ett planblock (stallets klubbdel, ridhusets entrédel).

	Blocket är samma tabell som webben kolliderar mot (STALLINNE.klubb,
	RIDHUSINNE.entrehall i src/site.js): väggar som segment med planens
	öppningar, rum som gångbara rektanglar. Bitarna mellan öppningarna kommer
	ur Geometri.vaggBitar — samma regel som src/world.js klubbVaggBitar — så
	att en dörr som finns i spelet finns i Roblox och en som saknas saknas på
	båda ställena.

	Rum som är `stangt` (inget läsbart dörrhål på planen) byggs som hela,
	halvgenomskinliga volymer: man ska se att de finns men inte gå in.
	Namngivna gångbara rum får en tunn, okolliderande etikettplatta med
	namnet som attribut, så att Studio kan visa vad som är vad utan att
	något solitt tillkommer. Rum med tom etikett (`label = ""`) är avsiktligt
	namnlösa — funktion REFERENCE GAP — och får ingen platta alls; webben
	ritar heller ingen text för dem. Tom sträng är sann i Luau, därför
	prövas längden uttryckligen. ]]
--[[ Spatial Canon v2 — provenance på varje vägg/glas/sluten volym i de
	omtvistade ytorna: Primitiv (WALL/GLASS), CanonId, SourceId, Confidence.
	Samma fält som webben läser ur src/site.js; bygge.spec kräver att de
	finns (SCV2-02) och att de matchar datan (SCV2-05). ]]
local function kanonAttribut(p, v)
	if v.primitiv then p:SetAttribute("Primitiv", v.primitiv) end
	if v.canon_id then p:SetAttribute("CanonId", v.canon_id) end
	if v.source_id then p:SetAttribute("SourceId", v.source_id) end
	if v.confidence then p:SetAttribute("Confidence", v.confidence) end
end

local function byggVaggarOchRum(model: Model, base: CFrame, o, h: number, K, prefix: string, farg: Color3)
	for _, v in ipairs(K.vaggar) do
		local t = v.tjock or 0.16
		local mat = if v.brand then Enum.Material.Concrete else Enum.Material.Plaster
		for j, bit in ipairs(GEO.vaggBitar(v)) do
			local namn = prefix .. " " .. v.id .. ":" .. j
			--[[ Spatial Canon v2: GLASS är en låg bröstning med en glasruta
			     över; WALL är hel. Båda bär provenance-attributen. ]]
			local glas = v.primitiv == "GLASS"
			local bh = if glas then (v.brostning or 0.95) else h
			local p
			if v.typ == "tvar" then
				p = BK.box(model, base, namn,
					o.x + bit.a0, 0, o.y + v.y - t / 2, bit.a1 - bit.a0, bh, t, farg, mat)
			else
				p = BK.box(model, base, namn,
					o.x + v.x - t / 2, 0, o.y + bit.a0, t, bh, bit.a1 - bit.a0, farg, mat)
			end
			--[[ Inomhusläsbarhet: klientens Genomsikt tonar den här biten när
			     den står mellan kameran och karaktären. Samma regel som webben. ]]
			p:SetAttribute("Genomsiktlig", true)
			kanonAttribut(p, v)
			if glas then
				local g
				if v.typ == "tvar" then
					g = BK.box(model, base, namn .. " glas",
						o.x + bit.a0, bh, o.y + v.y - 0.02, bit.a1 - bit.a0, h - bh, 0.04,
						Color3.fromRGB(191, 211, 220), Enum.Material.Glass)
				else
					g = BK.box(model, base, namn .. " glas",
						o.x + v.x - 0.02, bh, o.y + bit.a0, 0.04, h - bh, bit.a1 - bit.a0,
						Color3.fromRGB(191, 211, 220), Enum.Material.Glass)
				end
				g.Transparency = 0.55
				-- glaset tonas som en väggbit när det står mellan kamera och karaktär
				g:SetAttribute("Genomsiktlig", true)
				kanonAttribut(g, v)
				--[[ Avställningshyllan ovanpå disken mot gången och vita
					karmposter som delar glaset i rutor (ridhus-klubb-02). ]]
				if v.hylla then
					local V = Color3.fromRGB(238, 238, 232)
					local function gs(q) q.CanCollide = false; q:SetAttribute("Genomsiktlig", true); return q end
					local L2 = bit.a1 - bit.a0
					local n = math.max(1, math.floor(L2 / 0.85 + 0.5))
					if v.typ == "tvar" then
						gs(BK.box(model, base, "Glasdisk " .. v.id .. " hylla", o.x + bit.a0, bh, o.y + v.y - t / 2, L2, 0.05, v.hylla + t,
							Color3.fromRGB(242, 240, 234), Enum.Material.SmoothPlastic))
						for i = 0, n do
							local a = math.clamp(bit.a0 + L2 * i / n, bit.a0 + 0.04, bit.a1 - 0.04)
							gs(BK.box(model, base, "Glasdisk " .. v.id .. " karmpost", o.x + a - 0.04, bh, o.y + v.y - t / 2 - 0.01, 0.08, h - bh, t + 0.02, V, Enum.Material.SmoothPlastic))
						end
						gs(BK.box(model, base, "Glasdisk " .. v.id .. " karmöverstycke", o.x + bit.a0, h - 0.08, o.y + v.y - t / 2 - 0.01, L2, 0.08, t + 0.02, V, Enum.Material.SmoothPlastic))
					else
						gs(BK.box(model, base, "Glasdisk " .. v.id .. " hylla", o.x + v.x - t / 2, bh, o.y + bit.a0, v.hylla + t, 0.05, L2,
							Color3.fromRGB(242, 240, 234), Enum.Material.SmoothPlastic))
						for i = 0, n do
							local a = math.clamp(bit.a0 + L2 * i / n, bit.a0 + 0.04, bit.a1 - 0.04)
							gs(BK.box(model, base, "Glasdisk " .. v.id .. " karmpost", o.x + v.x - t / 2 - 0.01, bh, o.y + a - 0.04, t + 0.02, h - bh, 0.08, V, Enum.Material.SmoothPlastic))
						end
						gs(BK.box(model, base, "Glasdisk " .. v.id .. " karmöverstycke", o.x + v.x - t / 2 - 0.01, h - 0.08, o.y + bit.a0, t + 0.02, 0.08, L2, V, Enum.Material.SmoothPlastic))
					end
				end
			end
		end
		--[[ DÖRRARNA (PO 2026-09-04 07:54, blocker 4): varje öppning får ett
			ÖVERSTYCKE (vägg ovanför dörrhöjden) och en vit KARM med mörk smyg
			och tröskel — ridhus-klubb-03/-19, stall-inne-03. Dörrhöjd 2,1 m om
			öppningen inte anger `h`. Samma regel som webbens v3dVaggarOchRum. ]]
		for _, op in ipairs(v.oppningar or {}) do
			local q0 = if v.typ == "tvar" then op.x0 else op.y0
			local q1 = if v.typ == "tvar" then op.x1 else op.y1
			local dh = op.h or 2.1
			if q1 - q0 >= 0.3 and dh < h - 0.05 then
				local Lo, mo = q1 - q0, (q0 + q1) / 2
				local K1, K2 = Color3.fromRGB(238, 238, 232), Color3.fromRGB(140, 135, 123)
				local tj, dj = 0.10, t + 0.06
				local namnO = "Dörrkarm " .. v.id .. " " .. (op.id or "")
				local function del(suffix, x, y, z, w, hh, d, farg, kollid)
					local q = BK.box(model, base, namnO .. suffix, x, y, z, w, hh, d, farg, Enum.Material.SmoothPlastic)
					q.CanCollide = kollid == true
					q:SetAttribute("Genomsiktlig", true)
					kanonAttribut(q, v)
					return q
				end
				if v.typ == "tvar" then
					local ov = BK.box(model, base, "Överstycke " .. v.id .. " " .. (op.id or ""), o.x + q0, dh, o.y + v.y - t / 2, Lo, h - dh, t, farg, mat)
					ov:SetAttribute("Genomsiktlig", true); kanonAttribut(ov, v)
					del(" foder V", o.x + q0 - tj, 0, o.y + v.y - dj / 2, tj, dh + tj, dj, K1)
					del(" foder H", o.x + q1, 0, o.y + v.y - dj / 2, tj, dh + tj, dj, K1)
					del(" foder topp", o.x + q0 - tj, dh, o.y + v.y - dj / 2, Lo + 2 * tj, tj, dj, K1)
					del(" smyg V", o.x + q0, 0, o.y + v.y - (t - 0.01) / 2, 0.03, dh, t - 0.01, K2)
					del(" smyg H", o.x + q1 - 0.03, 0, o.y + v.y - (t - 0.01) / 2, 0.03, dh, t - 0.01, K2)
					del(" smyg topp", o.x + q0, dh - 0.03, o.y + v.y - (t - 0.01) / 2, Lo, 0.03, t - 0.01, K2)
					del(" tröskel", o.x + q0, 0, o.y + v.y - dj / 2, Lo, 0.02, dj, Color3.fromRGB(90, 86, 80))
				else
					local ov = BK.box(model, base, "Överstycke " .. v.id .. " " .. (op.id or ""), o.x + v.x - t / 2, dh, o.y + q0, t, h - dh, Lo, farg, mat)
					ov:SetAttribute("Genomsiktlig", true); kanonAttribut(ov, v)
					del(" foder V", o.x + v.x - dj / 2, 0, o.y + q0 - tj, dj, dh + tj, tj, K1)
					del(" foder H", o.x + v.x - dj / 2, 0, o.y + q1, dj, dh + tj, tj, K1)
					del(" foder topp", o.x + v.x - dj / 2, dh, o.y + q0 - tj, dj, tj, Lo + 2 * tj, K1)
					del(" smyg V", o.x + v.x - (t - 0.01) / 2, 0, o.y + q0, t - 0.01, dh, 0.03, K2)
					del(" smyg H", o.x + v.x - (t - 0.01) / 2, 0, o.y + q1 - 0.03, t - 0.01, dh, 0.03, K2)
					del(" smyg topp", o.x + v.x - (t - 0.01) / 2, dh - 0.03, o.y + q0, t - 0.01, 0.03, Lo, K2)
					del(" tröskel", o.x + v.x - dj / 2, 0, o.y + q0, dj, 0.02, Lo, Color3.fromRGB(90, 86, 80))
				end
			end
		end
	end
	for _, r in ipairs(K.rum or {}) do
		local q = r.rekt
		if r.stangt then
			local p = BK.box(model, base, "Slutet rum " .. r.id,
				o.x + q.x, 0, o.y + q.y, q.w, h * 0.9, q.h, INRE.rum, Enum.Material.Plaster)
			p.Transparency = 0.45
			p:SetAttribute("Rum", r.id)
			p:SetAttribute("Genomsiktlig", true)
			kanonAttribut(p, r)
		elseif r.label ~= nil and r.label ~= "" then
			local p = BK.box(model, base, "Rumsetikett " .. r.label,
				o.x + q.x, 0.03, o.y + q.y, q.w, 0.02, q.h, INRE.rum, Enum.Material.SmoothPlastic)
			p.CanCollide = false
			p.Transparency = 0.6
			p:SetAttribute("Rum", r.id)
			p:SetAttribute("Text", r.label)
		end
	end
end

--[[ INREDNINGEN (F02-B) ur G.inredning — samma lista som webben ritar och
	kolliderar mot (src/inredning.js). Varje post bär källa och klass, och
	de följer med som attribut så att Studio kan visa varifrån en soffa
	kommer. Byggt som lådor i objektets färg plus det som gör typen
	igenkännbar; renderingen får vara enklare än webbens, men VAR något
	står och hur stort det är är samma tal. Allt i listan är axelparallellt
	(rikt i kvartsvarv), så BK.box räcker. ]]
local function byggInredning(model: Model, base: CFrame, o, lista, prefix: string)
	for _, ob in ipairs(lista or {}) do
		local q = GEO.inredningRekt(ob)
		local z0 = ob.z0 or 0
		local namn = prefix .. " " .. ob.id
		-- Hög, opak inredning skymmer figuren som en vägg: Genomsiktlig (tonas
		-- av Genomsikt på klienten) — samma regel som webbens inredningHog.
		local hog = not (ob.typ == "lysror" or ob.typ == "exitskylt" or ob.typ == "ventkanal" or ob.typ == "spegel")
			and (z0 + ob.matt.h) >= 1.4 and ob.matt.d >= 0.3
		local function del(suffix: string, x, y, z, w, h, d, farg, mat, kollid: boolean?)
			local p = BK.box(model, base, namn .. suffix, x, y, z, w, h, d, farg, mat)
			p.CanCollide = if kollid == nil then (ob.kolliderar == true) else kollid
			if hog then p:SetAttribute("Genomsiktlig", true) end
			p:SetAttribute("Inredning", ob.id)
			p:SetAttribute("Rum", ob.rum)
			p:SetAttribute("Klass", ob.klass)
			p:SetAttribute("Kalla", ob.kalla)
            if ob.ytmaterial then p:SetAttribute("Ytmaterial", ob.ytmaterial) end
            return p
		end
		local f, f2 = ob.farg, ob.farg2 or Color3.fromRGB(107, 107, 107)
        local ytmaterial = if ob.ytmaterial == "Leather" then Enum.Material.SmoothPlastic else Enum.Material.Fabric
		local X, Y, W, H = o.x + q.x, o.y + q.y, q.w, q.h
		local typ = ob.typ
		if typ == "soffa" or typ == "fatolj" then
			del("", X, z0, Y, W, 0.42, H, f, ytmaterial)
			-- ryggen ligger på baksidan: motsatt `rikt`
			local dx = -math.cos(ob.rikt) * (q.w / 2 - 0.11) * (if math.abs(math.cos(ob.rikt)) > 0.5 then 1 else 0)
			local dy = -math.sin(ob.rikt) * (q.h / 2 - 0.11) * (if math.abs(math.sin(ob.rikt)) > 0.5 then 1 else 0)
			local rw = if math.abs(math.cos(ob.rikt)) > 0.5 then 0.22 else W
			local rh = if math.abs(math.cos(ob.rikt)) > 0.5 then H else 0.22
			del(" rygg", X + W / 2 + dx - rw / 2, z0 + 0.42, Y + H / 2 + dy - rh / 2, rw, ob.matt.h - 0.42, rh, f, ytmaterial)
		elseif typ == "bord" then
			local tj = if ob.detaljer then ob.detaljer.skivaTjocklek or 0.05 else 0.05
			del(" skiva", X, z0 + ob.matt.h - tj, Y, W, tj, H, f, Enum.Material.Wood)
			for _, bx in ipairs({ X + 0.045, X + W - 0.09 }) do
				for _, by in ipairs({ Y + 0.045, Y + H - 0.09 }) do
					del(" ben", bx, z0, by, 0.045, ob.matt.h - tj, 0.045, f2, Enum.Material.Wood, false)
				end
			end
		elseif typ == "stol" then
			del(" sits", X, z0 + 0.45, Y, W, 0.05, H, f, Enum.Material.SmoothPlastic)
			for _, bx in ipairs({ X + 0.02, X + W - 0.055 }) do
				for _, by in ipairs({ Y + 0.02, Y + H - 0.055 }) do
					del(" ben", bx, z0, by, 0.035, 0.45, 0.035, f2, Enum.Material.Wood, false)
				end
			end
			del(" rygg ram vänster", X + 0.02, z0 + 0.45, Y + 0.015, 0.045, ob.matt.h - 0.45, 0.045, f2, Enum.Material.Wood, false)
			del(" rygg ram höger", X + W - 0.065, z0 + 0.45, Y + 0.015, 0.045, ob.matt.h - 0.45, 0.045, f2, Enum.Material.Wood, false)
			for i = 1, ((ob.detaljer and ob.detaljer.ryggSpjalor) or 2) do
				del(" rygg spjäla " .. i, X + W * 0.14, z0 + 0.49 + (ob.matt.h - 0.54) * i / 3, Y + 0.015,
					W * 0.72, 0.035, 0.04, f, Enum.Material.SmoothPlastic, false)
			end
		elseif typ == "ponny" then
			del(" kropp", X + W / 2 - 0.21, z0 + 0.8, Y + H / 2 - 0.5, 0.42, 0.45, 1.0, f, Enum.Material.SmoothPlastic)
			del(" hals", X + W / 2 - 0.10, z0 + 1.0, Y + H / 2 + 0.35, 0.20, 0.55, 0.32, f, Enum.Material.SmoothPlastic)
			del(" sadel", X + W / 2 - 0.20, z0 + 1.25, Y + H / 2 - 0.25, 0.40, 0.12, 0.42, f2, Enum.Material.Fabric, false)
			del(" ben", X + W / 2 - 0.04, z0, Y + H / 2 - 0.04, 0.08, 0.8, 0.08, f, Enum.Material.SmoothPlastic, false)
		elseif typ == "klocka" then
			del("", X, z0, Y, W, ob.matt.h, H, f, Enum.Material.SmoothPlastic, false)
		elseif typ == "vaxt" then
			del(" kruka", X + W / 2 - 0.2, z0, Y + H / 2 - 0.2, 0.4, 0.35, 0.4, f2, Enum.Material.SmoothPlastic)
			del(" krona", X, z0 + ob.matt.h * 0.45, Y, W, ob.matt.h * 0.55, H, f, Enum.Material.Grass, false)
		elseif typ == "tavlor" then
			del("", X, z0, Y, W, ob.matt.h, H, f,
				Enum.Material.SmoothPlastic, false)
			local D = ob.detaljer or {}
			local langsX = math.abs(math.sin(ob.rikt)) > 0.5
			local front = if langsX
				then Y + (if math.sin(ob.rikt) > 0 then H else -0.015)
				else X + (if math.cos(ob.rikt) > 0 then W else -0.015)
			local function mark(suffix, u, low, ww, hh, color)
				if langsX then
					del(suffix, X + u, z0 + low, front, ww, hh, 0.015, color, Enum.Material.SmoothPlastic, false)
				else
					del(suffix, front, z0 + low, Y + u, 0.015, hh, ww, color, Enum.Material.SmoothPlastic, false)
				end
			end
			local langd = if langsX then W else H
			mark(" bildyta", langd * 0.08, ob.matt.h * 0.08, langd * 0.84, ob.matt.h * 0.84, f2)
			if D.motiv == "hastanatomi" then
				-- Grafiska anatomilager utan ord eller uppfunna etiketter.
				local a = if D.variant == 2 then Color3.fromRGB(140, 110, 90) else Color3.fromRGB(168, 111, 104)
				mark(" anatomi kropp", langd * 0.31, ob.matt.h * 0.48, langd * 0.34, ob.matt.h * 0.16, a)
				mark(" anatomi hals", langd * 0.62, ob.matt.h * 0.55, langd * 0.12, ob.matt.h * 0.13, a)
				mark(" anatomi huvud", langd * 0.76, ob.matt.h * 0.57, langd * 0.10, ob.matt.h * 0.07, a)
				mark(" anatomi svans", langd * 0.19, ob.matt.h * 0.50, langd * 0.13, ob.matt.h * 0.035, a)
				mark(" anatomi ben 1", langd * 0.38, ob.matt.h * 0.24, langd * 0.035, ob.matt.h * 0.25, a)
				mark(" anatomi ben 2", langd * 0.60, ob.matt.h * 0.24, langd * 0.035, ob.matt.h * 0.25, a)
				for i = 0, 3 do
					mark(" anatomi lager " .. i, langd * (0.28 + i * 0.15), ob.matt.h * 0.485,
						langd * 0.018, ob.matt.h * 0.13, Color3.fromRGB(210, 184, 168))
				end
			end
		elseif typ == "whiteboard" then
			del("", X, z0, Y, W, ob.matt.h, H, Color3.fromRGB(185, 189, 192), Enum.Material.Metal, false)
			local langsX = math.abs(math.sin(ob.rikt)) > 0.5
			local front = if langsX
				then Y + (if math.sin(ob.rikt) > 0 then H else -0.015)
				else X + (if math.cos(ob.rikt) > 0 then W else -0.015)
			if langsX then
				del(" skrivyta", X + 0.03, z0 + 0.03, front, W - 0.06, ob.matt.h - 0.06, 0.015, f, Enum.Material.SmoothPlastic, false)
				if ob.detaljer and ob.detaljer.hylla then
					del(" pennhylla", X + W * 0.04, z0 - 0.04, front, W * 0.92, 0.035, 0.08, Color3.fromRGB(174, 179, 181), Enum.Material.Metal, false)
				end
			else
				del(" skrivyta", front, z0 + 0.03, Y + 0.03, 0.015, ob.matt.h - 0.06, H - 0.06, f, Enum.Material.SmoothPlastic, false)
				if ob.detaljer and ob.detaljer.hylla then
					del(" pennhylla", front, z0 - 0.04, Y + H * 0.04, 0.08, 0.035, H * 0.92, Color3.fromRGB(174, 179, 181), Enum.Material.Metal, false)
				end
			end
			if ob.detaljer and ob.detaljer.arbetsmarken then
				local ink = if ob.detaljer.variant == 2 then Color3.fromRGB(101, 112, 90) else Color3.fromRGB(80, 106, 112)
				local langd = if langsX then W else H
				for i = 0, 5 do
					local ww = langd * (0.13 + ((i * 3 + (ob.detaljer.variant or 1)) % 5) * 0.055)
					local u = langd * 0.16 + (i % 2) * langd * 0.22
					if langsX then
						del(" arbetsmarkering " .. i, X + u, z0 + ob.matt.h * (0.18 + i * 0.105), front,
							ww, 0.018, 0.008, ink, Enum.Material.SmoothPlastic, false)
					else
						del(" arbetsmarkering " .. i, front, z0 + ob.matt.h * (0.18 + i * 0.105), Y + u,
							0.008, 0.018, ww, ink, Enum.Material.SmoothPlastic, false)
					end
				end
			end
		elseif typ == "exitskylt" then
			del("", X, z0, Y, W, ob.matt.h, H, f, Enum.Material.Neon, false)
		elseif typ == "lysror" then
			local D = ob.detaljer or {}
			if D.holje then del(" hölje", X, z0 + ob.matt.h * 0.3, Y, W, ob.matt.h * 0.7, H, Color3.fromRGB(216, 216, 211), Enum.Material.Metal, false) end
			del(" ljusyta", X + W * 0.06, z0, Y + H * 0.19, W * 0.88, ob.matt.h * 0.45, H * 0.62, f, Enum.Material.Neon, false)
			if D.upphangd then
				for _, u in ipairs({ 0.16, 0.82 }) do
					del(" vajer", X + W * u, z0 - 0.16, Y + H / 2 - 0.009, 0.018, 0.22, 0.018, Color3.fromRGB(119, 122, 123), Enum.Material.Metal, false)
				end
			end
		elseif typ == "dorr" then
			-- stängt dörrblad med karm, fönster och handtag PÅ en vägg (ingen passage)
			del(" karm", X - 0.10, 0, Y - 0.01, W + 0.20, ob.matt.h + 0.10, H + 0.02, Color3.fromRGB(238, 238, 232), Enum.Material.SmoothPlastic, false)
			del(" blad", X, 0, Y, W, ob.matt.h, H, f, Enum.Material.Metal, false)
			local g = del(" fönster", X + W * 0.29, ob.matt.h * 0.58, Y - 0.01, W * 0.42, ob.matt.h * 0.24, H + 0.02, f2, Enum.Material.Glass, false)
			g.Transparency = 0.4
		elseif typ == "spegel" then
			del(" ram", X, z0 - 0.06, Y, W, ob.matt.h + 0.12, H, f, Enum.Material.Wood, false)
			local gp = del(" glas", X, z0, Y, W, ob.matt.h, H, Color3.fromRGB(159, 179, 196), Enum.Material.Glass, false)
			gp.Reflectance = 0.6
		elseif typ == "ventkanal" then
			del("", X, z0, Y, W, ob.matt.h, H, f, Enum.Material.Metal, false)
			local D = ob.detaljer or {}
			if D.perforerad then
				local langsX = math.abs(math.sin(ob.rikt)) > 0.5
				local front = if langsX
					then Y + (if math.sin(ob.rikt) > 0 then H else -0.01)
					else X + (if math.cos(ob.rikt) > 0 then W else -0.01)
				local langd = if langsX then W else H
				for rad = 0, (D.halrader or 1) - 1 do
					for i = 0, 13 do
						local u = langd * (i + 0.5 + (rad % 2) * 0.25) / 14
						if langsX then
							del(" perforering", X + u, z0 + 0.055 + rad * 0.075, front, 0.045, 0.045, 0.01, Color3.fromRGB(95, 98, 100), Enum.Material.Metal, false)
						else
							del(" perforering", front, z0 + 0.055 + rad * 0.075, Y + u, 0.01, 0.045, 0.045, Color3.fromRGB(95, 98, 100), Enum.Material.Metal, false)
						end
					end
				end
			end
		elseif typ == "krokrad" then
			del(" skena", X, z0 + ob.matt.h - 0.05, Y, W, 0.05, H, f, Enum.Material.Metal, false)
			del(" vastar", X, z0, Y, W, ob.matt.h - 0.15, H, f2, Enum.Material.Fabric, false)
		elseif typ == "skapbank" then
			-- `vaningar` = luckor i två våningar (ridhus-klubb-16/-20), `ben` = kroppen på svarta ben (-20/-21).
			-- Ventilation byggs bara som familjens separata över-/sockelband, aldrig som ett gemensamt hålmönster.
			local ben = ob.ben or 0
			local kh = ob.matt.h - ben
			local v = ob.vaningar or 1
			del("", X, z0 + ben, Y, W, kh, H, f, Enum.Material.Metal)
			if ben > 0 then
				for _, bx in ipairs({ X + 0.03, X + W - 0.08 }) do
					for _, by in ipairs({ Y + 0.03, Y + H - 0.08 }) do
						del(" ben", bx, z0, by, 0.05, ben, 0.05, Color3.fromRGB(30, 30, 30), Enum.Material.Metal, false)
					end
				end
			end
			local D = ob.detaljer or {}
			local fargor = ob.fargor or { f }
			local n = D.kolumner or math.max(1, math.round(ob.matt.b / 0.4))
			local dh = (kh - 0.16) / v
			local langsX = math.abs(math.sin(ob.rikt)) > 0.5
			local fx = if math.cos(ob.rikt) > 0 then X + W else X - 0.01
			local fy = if math.sin(ob.rikt) > 0 then Y + H else Y - 0.01
			local langd = if langsX then W else H
			local w = langd / n
			-- u = längs fronten, inte världens X. Därmed fungerar samma
			-- beskrivning på båda sidor av gången och för alla fyra riktningar.
			local function front(suffix, u, low, ww, hh, dj, c, material)
				if langsX then
					return del(suffix, X + u, low, fy, ww, hh, dj, c, material, false)
				else
					return del(suffix, fx, low, Y + u, dj, hh, ww, c, material, false)
				end
			end
			for i = 0, n - 1 do
				local c = fargor[(i % #fargor) + 1]
				for j = 0, v - 1 do
					local zy = z0 + ben + 0.1 + j * dh
					local namn = " dorr " .. (i + 1) .. (if v > 1 then "-" .. (j + 1) else "")
					local u = i * w + 0.01
					front(namn, u, zy, w - 0.02, dh - 0.02, 0.01, c, Enum.Material.Metal)
					if D.ram then
						local rc = D.ramfarg or f
						for _, side in ipairs({ 0.002, w - 0.020 }) do
							front(namn .. " ram sida", u + side, zy, 0.018, dh, 0.018, rc, Enum.Material.Metal)
						end
						for _, low in ipairs({ zy, zy + dh - 0.018 }) do
							front(namn .. " ram tvär", u, low, w, 0.018, 0.018, rc, Enum.Material.Metal)
						end
					end
					if D.profil then
						local line = Color3.fromRGB(68, 73, 74)
						front(namn .. " profil neder", u + 0.015, zy + 0.04, w - 0.05, 0.008, 0.015, line, Enum.Material.Metal)
						for _, side in ipairs({ 0.016, w - 0.044 }) do
							front(namn .. " profil sida", u + side, zy + 0.045, 0.008, dh - 0.09, 0.015, line, Enum.Material.Metal)
						end
					end
					if D.beslag then
						front(namn .. " las", u + w * 0.75, zy + dh * 0.55, 0.055, 0.09, 0.025, Color3.fromRGB(142, 147, 149), Enum.Material.Metal)
						front(namn .. " nyckelhal", u + w * 0.765, zy + dh * 0.58, 0.018, 0.025, 0.03, Color3.fromRGB(52, 56, 59), Enum.Material.Metal)
						front(namn .. " nummerskylt", u + w * 0.13, zy + dh * 0.88, 0.035, 0.012, 0.02, Color3.fromRGB(217, 216, 209), Enum.Material.SmoothPlastic)
					end
					if D.ventilation then
						for k = 0, 2 do
							front(namn .. " ventilation " .. k, u + w * 0.285, zy + 0.035 + k * 0.025,
								w * 0.43, 0.008, 0.02, Color3.fromRGB(77, 81, 82), Enum.Material.Metal)
						end
					end
				end
			end
			if D.overkantVent then
				local hal = math.max(8, n * 4)
				for k = 0, hal - 1 do
					front(" overkantvent " .. k, langd * (0.04 + 0.92 * k / (hal - 1)),
						z0 + kh - 0.035, 0.018, 0.012, 0.022, Color3.fromRGB(77, 81, 82), Enum.Material.Metal)
				end
			end
			if D.sockelVent then
				local hal = math.max(8, n * 4)
				for k = 0, hal - 1 do
					front(" sockelvent " .. k, langd * (0.04 + 0.92 * k / (hal - 1)),
						z0 + ben + 0.025, 0.018, 0.012, 0.022, Color3.fromRGB(77, 81, 82), Enum.Material.Metal)
				end
			end
		elseif typ == "bommar" then
			local fargor = ob.fargor or { f }
			local n = ob.antal or 5
			for i = 0, n - 1 do
				local c = fargor[(i % #fargor) + 1]
				if math.abs(math.cos(ob.rikt)) > 0.5 then
					del(" bom " .. (i + 1), X + W / 2 - 0.04, z0, Y + (H / n) * (i + 0.5) - 0.04, 0.08, 1.9, 0.08, c, Enum.Material.SmoothPlastic, false)
				else
					del(" bom " .. (i + 1), X + (W / n) * (i + 0.5) - 0.04, z0, Y + H / 2 - 0.04, 0.08, 1.9, 0.08, c, Enum.Material.SmoothPlastic, false)
				end
			end
		elseif typ == "hinderstod" then
			local n = ob.antal or 3
			for i = 0, n - 1 do
				del(" stod " .. (i + 1), X + (W / n) * (i + 0.5) - 0.05, z0, Y + H / 2 - 0.05, 0.10, ob.matt.h, 0.10, f, Enum.Material.SmoothPlastic, false)
			end
		elseif typ == "bokstavsstall" then
			del(" hylla", X, z0 + 0.6, Y, W, 0.04, H, Color3.fromRGB(169, 143, 104), Enum.Material.Wood, false)
			del(" bokstaver", X, z0 + 0.64, Y, W, 0.28, H, f, Enum.Material.SmoothPlastic, false)
		elseif typ == "tunna" then
			del("", X, z0, Y, W, ob.matt.h, H, f, Enum.Material.Metal)
			del(" band", X - 0.005, z0 + ob.matt.h * 0.55, Y - 0.005, W + 0.01, 0.12, H + 0.01, f2, Enum.Material.SmoothPlastic, false)
		-- Zonen efter pausrummet (PO-referens stall-efter-pausrum-po-v1): samma tecknare som webben.
		elseif typ == "ror" then
			del("", X, z0, Y, W, ob.matt.h, H, f, Enum.Material.Metal, false)
		elseif typ == "brandslackare" then
			del("", X, z0, Y, W, ob.matt.h * 0.78, H, f, Enum.Material.Metal, false)
			del(" topp", X + W * 0.28, z0 + ob.matt.h * 0.78, Y + H * 0.28, W * 0.44, ob.matt.h * 0.22, H * 0.44, Color3.fromRGB(30, 30, 30), Enum.Material.Metal, false)
		elseif typ == "vask" then
			del("", X, z0, Y, W, ob.matt.h * 0.85, H, f, Enum.Material.Metal)
			del(" bänk", X, z0 + ob.matt.h * 0.85, Y, W, 0.05, H, f2, Enum.Material.Metal, false)
			del(" ho", X + W * 0.2, z0 + ob.matt.h * 0.85 + 0.05, Y + H * 0.2, W * 0.6, 0.02, H * 0.55, Color3.fromRGB(110, 114, 117), Enum.Material.Metal, false)
			if math.abs(math.cos(ob.rikt)) > 0.5 then
				del(" kran", X + (if math.cos(ob.rikt) > 0 then 0.06 else W - 0.10), z0 + ob.matt.h * 0.9, Y + H / 2 - 0.02, 0.04, 0.26, 0.04, f2, Enum.Material.Metal, false)
			else
				del(" kran", X + W / 2 - 0.02, z0 + ob.matt.h * 0.9, Y + (if math.sin(ob.rikt) > 0 then 0.06 else H - 0.10), 0.04, 0.26, 0.04, f2, Enum.Material.Metal, false)
			end
		elseif typ == "krokar" then
			del(" skena", X, z0 + ob.matt.h - 0.04, Y, W, 0.04, H, f, Enum.Material.Metal, false)
			del(" handduk", X + W * 0.6, z0, Y, 0.22, ob.matt.h - 0.12, H, f2, Enum.Material.Fabric, false)
		elseif typ == "racke" then
			local n = math.max(2, math.round(ob.matt.b / 1.3) + 1)
			local langs = math.abs(math.cos(ob.rikt)) > 0.5
			for i = 0, n - 1 do
				if langs then
					del(" stolpe " .. (i + 1), X + (W - 0.06) * i / (n - 1), z0, Y + H / 2 - 0.03, 0.06, ob.matt.h, 0.06, f, Enum.Material.Metal)
				else
					del(" stolpe " .. (i + 1), X + W / 2 - 0.03, z0, Y + (H - 0.06) * i / (n - 1), 0.06, ob.matt.h, 0.06, f, Enum.Material.Metal)
				end
			end
			for _, hz in ipairs({ ob.matt.h * 0.55, ob.matt.h * 0.96 }) do
				if langs then
					del(" regel", X, z0 + hz - 0.02, Y + H / 2 - 0.02, W, 0.04, 0.04, f2, Enum.Material.Metal, false)
				else
					del(" regel", X + W / 2 - 0.02, z0 + hz - 0.02, Y, 0.04, 0.04, H, f2, Enum.Material.Metal, false)
				end
			end
		else
			-- skap, kartong, bank, stovelhylla och allt annat: en låda i färgen
			del("", X, z0, Y, W, ob.matt.h, H, f,
				if typ == "stovelhylla" or typ == "skap" or typ == "bank" then Enum.Material.Wood else Enum.Material.SmoothPlastic)
		end
	end
end

--[[ Stallet: fyra boxrader, två gångar, tvärkorridor, namngivna rum.

	Raderna och gångarna kommer ur planens mätta andelar (G.stall.band), inte ur
	någon delning gjord här. Ändras STALLINNE.bredd i src/site.js flyttar sig
	allt med, på båda plattformarna samtidigt. ]]
local function byggStallInre(model: Model, base: CFrame)
	local S = G.stall
	local o = S.origo
	local h = S.tak

	-- F02-C: endast den befintliga klubbdelens golv. Samma källa och
	-- material som webben; inga nya rumsgränser eller kollisionsytor.
	do
		local Y = YTOR.stallKlubb
		local k = S.klubb
		local gp = BK.box(model, base, "Stallklubb matt golv", o.x, 0.02, o.y + k.y0,
			S.bredd, 0.004, S.langd - k.y0, Y.farg, Enum.Material.Concrete)
		gp.CanCollide = false
		gp:SetAttribute("Ytfinish", Y.typ)
		gp:SetAttribute("Kalla", Y.kalla)
		gp:SetAttribute("FargKlass", Y.fargKlass)
	end

	-- Gångytorna, inklusive tvärkorridoren. De ligger som eget golv så att man
	-- ser var man kan gå — det är cirkulationen gaten frågar efter.
	for i, g in ipairs(S.gangytor) do
		if g.tvar then
			-- Tvärkorridoren: ljus betong (bottenplattan) med gångarnas mörka stråk
			-- fortsatta fram till serviceväggen (PO-referens stall-efter-pausrum-po-v1).
			for id, gg in pairs(S.gangar) do
				local p = BK.box(model, base, "Stallgång " .. i .. " stråk " .. id,
					o.x + gg.x0, 0.02, o.y + S.klubbY, gg.x1 - gg.x0, 0.04, S.klubb.y0 - S.klubbY, S.gangSten,
					Enum.Material.Pavement)
				p.CanCollide = false
			end
		else
			local p = BK.box(model, base, "Stallgång " .. i,
				o.x + g.x, 0.02, o.y + g.y, g.w, 0.04, g.h, S.gangSten,
				Enum.Material.Pavement)
			p.CanCollide = false
		end
	end

	-- Ljus spånkant längs boxraderna (stall-inne-05). Samma färg
	-- och bredd som webben. Endast dekor över gånggolvet [ASSUMPTION].
	for i, g in ipairs(S.remsor) do
		for sida, x in ipairs({g.x, g.x+g.b-g.rb}) do
			local p = BK.box(model, base, "Spånkant " .. i .. ":" .. sida,
				o.x+x, 0.045, o.y+S.boxStartY, g.rb, 0.02, S.klubbY-S.boxStartY,
				S.gangSpan, Enum.Material.Ground)
			p.CanCollide, p.CanTouch, p.CanQuery, p.CastShadow = false, false, false, false
		end
	end

	--[[ Boxraderna.

		SENIOR INTERIOR FIDELITY, rättad KNOWN MISMATCH: fronterna och
		mellanväggarna byggdes här i BRUNT TRÄ (rgb 126,96,66, WoodPlanks)
		medan fotona visar mörk antracitpanel i galvad stålram — och medan
		webben redan ritade dem grå. Det var två sanningar om samma yta, och
		den bruna fanns bara i den här filen. Färgerna är nu MÄTTA ur
		stall-inne-05 och stall-inne-06 och står i det delade
		G.identitet.stall.boxfront, som båda ytorna läser.

		Andra rättade felläsningen: gallret var en TÄT skiva i DiamondPlate.
		Fotona visar VÅGRÄTA runda reglar mellan lodräta ändstolpar, med
		luft emellan — man ser in i boxen. Höjderna (panel 1,35, kappregel
		1,38, stolpe 2,15, överliggare 2,20) kommer ur samma delade data och
		räknas inte om här.

		Facken kommer ur Geometri, som specen mäter. Räknar man ut dem här
		mäter specen inte längre det som byggs. ]]
	local BF = G.identitet.stall.boxfront
	for _, rad in ipairs(S.rader) do
		local x0 = o.x + rad.x0
		for i, f in ipairs(GEO.boxfack(S, rad)) do
			local namn = rad.id .. " " .. i
			-- Skiljeväggar i fackets båda ändar, i panelens ton och höjd.
			for _, par in ipairs({ { "", f.y0 }, { "b", f.y1 } }) do
				BK.box(model, base, "Boxvägg " .. namn .. par[1],
					x0, 0, o.y + par[2], rad.djup, BF.heldelH, 0.08,
					BF.heldel, Enum.Material.Metal)
			end
			--[[ Den täta panelen mot gången, kappregeln ovanpå den — och
				BOXDÖRREN.

				Panelen byggdes förut i ETT stycke över hela fackets bredd.
				Det gjorde varje box förseglad: hästen kunde fysiskt inte gå
				ut. Mätt i Studio på 9b5a570 och rojo-live.

				Dörren är en SKJUTDÖRR (`BF.dorr.typ`), rättad 2026-11-28
				efter Tobias besked och stall-inne-06: öppningen sitter till
				VÄNSTER sett från gången och dörren skjuts åt HÖGER, framför
				frontens fasta del. Förut byggdes en gångjärnsdörr i fackets
				ände mot hög y i alla rader — fel ände för W och MB, och för
				MA och E svängde den in i boxen.

				Sidan räknas ur raden, som på webben: den som står i gången
				tittar in åt −vetter i x, vänster om det är −vetter i plan-y.
				Öppningen ligger alltså mot låg y när vetter > 0 och mot hög
				y när vetter < 0, och dörren öppnas åt +vetter i plan-y.
				Stängd står bladet i frontens plan, som förut; öppen har det
				gått `BF.dorr.ut` ut mot gången och skjutits framför den fasta
				delen (`DorrService`). Finns ingen `dorr` i datan byggs
				fronten hel som förut. ]]
			local fx = if rad.vetter > 0 then x0 + rad.djup - 0.06 else x0
			local frontY0 = o.y + f.y0 + 0.08
			local frontL = S.boxB - 0.16
			local dorrB = if BF.dorr then math.min(BF.dorr.bredd, frontL - 0.30) else 0
			local fastL = frontL - dorrB
			-- Öppningen mot låg y (vetter > 0) eller hög y (vetter < 0).
			local dorrY0 = if rad.vetter > 0 then frontY0 else frontY0 + fastL
			local fastY0 = if rad.vetter > 0 then frontY0 + dorrB else frontY0

			BK.box(model, base, "Boxfront " .. namn,
				fx, 0, fastY0, 0.06, BF.heldelH, fastL,
				BF.heldel, Enum.Material.Metal)
			BK.box(model, base, "Kappregel " .. namn,
				fx - 0.02, BF.ramZ, fastY0, 0.10, 0.10, fastL,
				BF.ram, Enum.Material.Metal)

			if dorrB > 0 then
				--[[ Bladet är lika högt som barriären bredvid — panel plus
					kappregel — så en stängd box är lika tät som förut.
					Överdelen (ram, plattstänger, handtag) är dekor utan
					kollision som följer med bladet (`UBRFDorrDekor`).

					`Skjut` är riktningen i VÄRLDENS Z som dörren öppnas åt.
					Den öppnas åt +vetter i plan-y, och plan-y blir −Z när
					modellen vänds till världen (`BK.speglaModell`, norr =
					−Z), så `Skjut = −vetter`. `UtX` är hur långt (m) bladet
					går ut mot gången när det öppnas, i världens X: plan-x är
					världens X (öster = +X) och gången ligger åt +vetter.
					`boxdorr.spec` mäter båda i plan-koordinater, inte i den
					här uträkningen. ]]
				local ut = (BF.dorr.ut or 0.08)
				local dx = fx
				local hojd = BF.ramZ + 0.10
				local blad = BK.box(model, base, "Boxdörr " .. namn,
					dx, 0, dorrY0, 0.06, hojd, dorrB,
					BF.heldel, Enum.Material.Metal)
				blad:SetAttribute("UBRFBoxdorr", true)
				blad:SetAttribute("Box", namn)
				blad:SetAttribute("Rad", rad.id)
				blad:SetAttribute("Langs", "Z")
				blad:SetAttribute("Bredd", dorrB)
				blad:SetAttribute("Hojd", hojd)
				blad:SetAttribute("Utat", rad.vetter)
				blad:SetAttribute("Typ", BF.dorr.typ or "skjut")
				blad:SetAttribute("Skjut", -rad.vetter)
				blad:SetAttribute("UtX", rad.vetter * ut)
				--[[ Överdelen, som på webben (v3dBoxfrontMedDorr) och i
					IMG_0152: en galvad ram upp mot överliggaren med två
					tätt sittande lodräta plattstänger, och ett vågrätt
					handtag på panelen. Plattstängerna mäts från dörrens
					VÄNSTRA kant, som är fackets ände mot −vetter i y. ]]
				local topp = BF.toppregelZ - 0.10
				local oH = topp - hojd
				local vY = if rad.vetter > 0 then dorrY0 else dorrY0 + dorrB
				local mot = if rad.vetter > 0 then 1 else -1   -- inåt från vänster kant
				local function dekor(namnet, x, y, z, w, h, d)
					local del = BK.box(model, base, namnet .. " " .. namn,
						x, y, z, w, h, d, BF.ram, Enum.Material.Metal)
					del.CanCollide = false
					del:SetAttribute("UBRFDorrDekor", true)
					del.Parent = blad
				end
				for _, kant in ipairs({ dorrY0, dorrY0 + dorrB - 0.06 }) do
					dekor("Dörrram", dx, hojd, kant, 0.05, oH, 0.06)
				end
				dekor("Dörrram", dx, topp, dorrY0, 0.05, 0.06, dorrB)
				for _, t in ipairs({ 0.29, 0.45 }) do
					dekor("Dörrram", dx, hojd, vY + mot * t * dorrB - 0.02, 0.03, oH, 0.04)
				end
				local hx = if rad.vetter > 0 then dx + 0.06 else dx - 0.03
				dekor("Dörrhandtag", hx, BF.heldelH - 0.18, dorrY0 + 0.075 * dorrB,
					0.03, 0.03, 0.85 * dorrB)
			end
			-- Ändstolparna, upp till överliggaren.
			for _, zy in ipairs({ f.y0 + 0.08, f.y1 - 0.08 }) do
				local st = BK.box(model, base, "Frontstolpe " .. namn,
					fx - 0.04, 0, o.y + zy - 0.07, 0.14, BF.stolpH, 0.14,
					BF.ram, Enum.Material.Metal)
				st.CanCollide = false
			end
			-- De vågräta reglarna, jämnt fördelade mellan kappregel och
			-- överliggare, över den FASTA delen — över öppningen sitter
			-- dörrens egen ram, som i fotot och på webben.
			for g = 1, BF.reglar do
				local z = BF.ramZ + (BF.toppregelZ - BF.ramZ) * g / (BF.reglar + 1)
				local r = BK.box(model, base, "Frontregel " .. namn .. ":" .. g,
					fx - 0.01, z, fastY0, BF.regelD, BF.regelD,
					fastL, BF.ram, Enum.Material.Metal)
				r.CanCollide = false
			end
			--[[ ÖVERLIGGAREN KOLLIDERAR INTE, och det är en rättelse.

				Mätt i Studio: den är 14 x 10 cm och sitter på 2,20 m — en
				dekorativ topplist över boxfronten som ingenting i spelet kan
				röra. Spelaren hoppar 2,40 m, och listen var den enda stege som
				ledde upp på stallets innerväggar: stolpe 2,30 m -> `Tvärvägg`
				3,40 m, mätt med riktig karaktär (landade på 3,55 m).

				Frontens reglar bär redan `CanCollide = false` av samma skäl.
				Barriären är `Boxfront` och `Frontstolpe`; listen bar aldrig
				någon spärr. ]]
			local ol = BK.box(model, base, "Överliggare " .. namn,
				fx - 0.04, BF.toppregelZ, o.y + f.y0 + 0.08, 0.14, 0.10,
				S.boxB - 0.16, BF.ram, Enum.Material.Metal)
			ol.CanCollide = false
		end
	end

	--[[ RYGGEN MELLAN MITTRADERNA (Tobias, SUP-0061).

		Facket får skiljeväggar i båda ändar och en front mot gången, men
		ingen rygg. W och E stängs av husets yttervägg; MA och MB möts rygg
		mot rygg på x 10,731 och hade ingenting mellan sig — två hästar i
		samma volym. `yttervagg` fanns redan i datan och lästes av ingen;
		den får sin mening här.

		EN vägg, inte två: byggd per rad hade gränsen fått två
		sammanfallande paneler. Måtten är fackets egna (`BF.heldelH`, 0,08). ]]
	do
		local ryggByggd: { [string]: boolean } = {}
		for _, rad in ipairs(S.rader) do
			if not rad.yttervagg then
				-- Fronten sitter i `vetter`s riktning; ryggen är motsatt ände.
				local ryggX = rad.x0 + (if rad.vetter > 0 then 0 else rad.djup)
				local nyckel = string.format("%.3f", ryggX)
				if not ryggByggd[nyckel] then
					ryggByggd[nyckel] = true
					local fack = GEO.boxfack(S, rad)
					if #fack > 0 then
						local y0 = fack[1].y0
						local y1 = fack[#fack].y1
						BK.box(model, base, "Boxrygg " .. rad.id,
							o.x + ryggX - 0.04, 0, o.y + y0,
							0.08, BF.heldelH, y1 - y0,
							BF.heldel, Enum.Material.Metal)
					end
				end
			end
		end
	end

	-- Tvärväggarna ur planen, i bitar med dörrgap där gångarna passerar. Den
	-- mot klubbdelen är en branddörrsvägg. En obruten vägg här stänger av
	-- stallgången — byggbänken fällde precis det.
	for i, v in ipairs(S.tvarvaggar) do
		for j, bit in ipairs(GEO.tvarvaggBitar(S, v)) do
			BK.box(model, base, "Tvärvägg " .. i .. ":" .. j,
				o.x + bit.x0, 0, o.y + v.y, bit.x1 - bit.x0, h, 0.2, INRE.vagg,
				if v.brand then Enum.Material.Concrete else Enum.Material.Plaster)
		end
	end

	--[[ KLUBBDELEN ur utrymningsplanen, rättad av Product Owner 2026-09-03.

		Förut tre svävande lådor med rumsnamn i en öppen hall. Nu planens
		väggar, segment för segment med dörrarna som luckor, ur samma lista
		som webben kolliderar mot. Rummen är golv man går på; bara de som är
		`stangt` (den namnlösa volymen, Ö-toaletten, det lilla rummet utan
		läsbar dörr) byggs som hela volymer. Rumsnamnen står som attribut på
		en tunn golvplatta så att Studio kan visa vad som är vad utan att
		något solitt tillkommer. ]]
	byggVaggarOchRum(model, base, o, h, S.klubb, "Klubbvägg", INRE.vagg)
	--[[ KLUBBDELENS INNERTAK (PO/ChatGPT 2026-09-04 08:50, blocker A):
		stall-inne-01/-02/-03/-04 visar ett platt vitt innertak — plattan på
		klubbväggarnas höjd över hela klubbdelen norr om den genomgående
		väggen. Genomsiktlig så att den tonas om kameran hamnar över den. ]]
	do
		local gy = nil
		for _, v in ipairs(S.klubb.vaggar) do if v.id == "genomgaende" then gy = v.y end end
		gy = gy or S.klubbY
		local tak = BK.box(model, base, "Klubbdelens innertak", o.x, 2.8, o.y + gy, S.bredd, 0.10, S.langd - gy,
			Color3.fromRGB(244, 242, 236), Enum.Material.SmoothPlastic)
		--[[ KLUBBDELENS INNERTAK SPÄRRAR INTE, och det är ett eget beslut.

			Det är ett UNDERTAK på 2,80 m — under klubbväggarnas krön på
			3,40 m — och det bidrar därför ingenting till takrymningen: det
			som tar headroomet ovanför innerväggarna är `Stalltak plåt` på
			3,73–4,93 m. Mätt: med undertaket solitt föll
			END_TO_END-spelbarheten på att gångytan innanför entrén inte
			längre var nåbar. Ytan ligger i bandet där mätningen väljer golv
			(under `MAXGOLV` 3,0 m), och ett undertak som kan bli golv är
			inte en förbättring.

			Delen bär dessutom `Genomsiktlig`, alltså tonas den bort för
			kameran. Ett tak som försvinner för ögat men står emot kroppen
			är två sanningar om samma yta. ]]
		tak.CanCollide = false
		tak:SetAttribute("Genomsiktlig", true)
	end

	--[[ Taket över boxhallen: limträstomme och galvad plåt.

		Det som avgör om någon känner igen stallgången inifrån är inte
		golvet utan TAKET — de varma limträbalkarna mot den grå korrugerade
		plåten, i varje bildruta av gången. Roblox byggde ingenting av det:
		gableRoof lägger ett yttertak i fasadkortets kulör, och undersidan
		blev den kulören. Det var inte en utsmyckning som saknades, det var
		husets tydligaste inre drag.

		Färgerna är MÄTTA ur stall-inne-05 och stall-inne-06 och står i det
		delade G.identitet.stall.stallgang. Resningen står i
		G.stall.takresning — den låg som ett lokalt tal i webbens renderare
		och fanns därför inte här alls. ]]
	local SG = G.identitet.stall.stallgang
	local resn = S.takresning
	local halvB, langd = S.bredd / 2, S.langd
	local takL = math.sqrt(halvB * halvB + resn * resn)
	local takV = math.atan2(resn, halvB)
	local mx = o.x + halvB
	for _, sida in ipairs({ -1, 1 }) do
		local p = Instance.new("Part")
		--[[ Innertaket spärrar — se noten vid klubbdelens innertak. ]]
		p.Name = "Stalltak plåt"; p.Anchored = true; p.CanCollide = true
		p.Color = SG.takplat; p.Material = Enum.Material.Metal
		p.Size = Vector3.new(BK.M * takL, BK.M * 0.12, BK.M * langd)
		p.CFrame = base
			* CFrame.new(BK.M * (mx + sida * halvB / 2), BK.M * (h + resn / 2),
				BK.M * (o.y + langd / 2))
			* CFrame.Angles(0, 0, -sida * takV)
		p.Parent = model
	end
	-- Tvärbalkar var fjärde meter, plus nockbalken. Samma delning som webben.
	for z = 2, langd - 1, 4 do
		BK.box(model, base, "Limträbalk", o.x, h - 0.13, o.y + z - 0.11,
			S.bredd, 0.26, 0.22, SG.limtra, Enum.Material.Wood).CanCollide = false
		for _, sida in ipairs({ -1, 1 }) do
			local p = Instance.new("Part")
			p.Name = "Limträstag"; p.Anchored = true; p.CanCollide = false
			p.Color = SG.limtra; p.Material = Enum.Material.Wood
			p.Size = Vector3.new(BK.M * takL * 0.9, BK.M * 0.16, BK.M * 0.14)
			p.CFrame = base
				* CFrame.new(BK.M * (mx + sida * halvB * 0.45),
					BK.M * (h + resn * 0.45), BK.M * (o.y + z))
				* CFrame.Angles(0, 0, -sida * takV)
			p.Parent = model
		end
	end
	BK.box(model, base, "Nockbalk", mx - 0.10, h + resn - 0.20, o.y,
		0.20, 0.24, langd, SG.limtra, Enum.Material.Wood).CanCollide = false

	--[[ Pendelarmaturerna över de två gångarna.

		`KNOWN MISMATCH` som rättas här: webben har haft dem sedan Review 05,
		Roblox inte alls — och det är armaturerna som gör att undertaket läses
		som ljus galvplåt hela vägen upp i nocken i i05. Samma delning (4,5 m)
		och samma lägen som webben, ur S.gangar. Antal och typ är
		`[REFERENCE GAP]`; att de hänger i rad över gångarna är `VERIFIED`. ]]
	for z = 3, langd - 1, 4.5 do
		for _, g in ipairs({ S.gangar.A, S.gangar.B }) do
			local ax = o.x + (g.x0 + g.x1) / 2
			local upp = BK.box(model, base, "Armaturpendel",
				ax - 0.012, h - 0.16, o.y + z - 0.012, 0.024, 0.16, 0.024,
				Color3.fromRGB(142, 147, 155), Enum.Material.Metal)
			upp.CanCollide = false
			local lampa = BK.box(model, base, "Stallarmatur",
				ax - 0.20, h - 0.23, o.y + z - 0.20, 0.40, 0.09, 0.40,
				Color3.fromRGB(251, 246, 228), Enum.Material.Neon)
			lampa.CanCollide = false
		end
	end

	-- Klockan i gångens bortre ände. `VERIFIED` i två oberoende bildrutor
	-- (IMG_0160 och stall-inne-05) och byggd i webben sedan Review 05 —
	-- men inte här. Läget står i G.stall.klocka.
	if S.klocka then
		local K = S.klocka
		local ur = BK.box(model, base, "Stallklocka",
			o.x + K.x, K.z - K.r, o.y + K.y - K.r, 0.09, K.r * 2, K.r * 2,
			Color3.fromRGB(238, 236, 228), Enum.Material.SmoothPlastic)
		ur.CanCollide = false
	end

	-- Namngivna rum och servicedelar. Låga volymer med sitt namn som attribut —
	-- namnen är fidelity-fakta ur utrymningsplanen, inredningen är det inte.
	for _, lista in ipairs({ S.rum, S.service }) do
		for _, r in ipairs(lista) do
			if r.oppen then continue end
			local p = BK.box(model, base, r.label,
				o.x + r.rekt.x, 0, o.y + r.rekt.y, r.rekt.w, h * 0.9, r.rekt.h,
				INRE.rum, Enum.Material.Plaster)
			p.Transparency = 0.45
			p:SetAttribute("Rum", r.id)
			p:SetAttribute("Genomsiktlig", true)
		end
	end

	--[[ SERVICEBUKTARNA — samma rättelse som webben fick.

		`KNOWN MISMATCH`, underkänd i webbens spelarvy och lika fel här:
		spolspiltan och spånförrådet byggdes som slutna volymer. stall-inne-07
		och -09 visar öppna bukter — fristående galvade spolbommar, spånsäckar
		på pall, mörk antracitpanel mot ytterväggen och rörstråk längs den
		vita väggen. `oppen` i den delade datan avgör vilket som byggs, så
		ytorna inte kan glida isär igen.

		Panelen läser boxfronternas MÄTTA färg: i09 ger #4A4B44 mot
		fronternas #454A4F — samma produkt, olika ljus. ]]
	local mitt = S.bredd / 2
	for _, r in ipairs(S.service) do
		if not r.oppen then continue end
		local k = r.rekt
		local innerX = if k.x < mitt then k.x + 0.10 else k.x + k.w - 0.20
		local ut = if k.x < mitt then 1 else -1
		BK.box(model, base, "Buktpanel " .. r.id,
			o.x + innerX, 0, o.y + k.y + 0.15, 0.10, r.panelH, k.h - 0.3,
			BF.heldel, Enum.Material.Metal).CanCollide = false
		if r.bommar then
			for i = 1, r.bommar do
				local bz = k.y + k.h * (i - 0.2) / (r.bommar + 0.6)
				BK.box(model, base, "Spolbom " .. r.id .. " " .. i,
					o.x + innerX + ut * (k.w * 0.55), 0, o.y + bz,
					0.13, 2.0, 0.13, BF.ram, Enum.Material.Metal)
			end
			BK.box(model, base, "Bomrail " .. r.id,
				o.x + innerX + ut * 0.30, r.railZ, o.y + k.y + 0.3,
				0.10, 0.10, k.h - 0.6, BF.ram,
				Enum.Material.Metal).CanCollide = false
		end
		if r.sackar then
			local sa = r.sackar
			for rad = 0, sa.rader - 1 do
				for i = 0, 2 do
					local sp = BK.box(model, base, "Spånsäckar " .. r.id,
						o.x + innerX + ut * (0.15 + rad * (sa.djup + 0.15)), 0,
						o.y + k.y + 0.3 + ((k.h - 0.6) / 3) * i,
						sa.djup, sa.hojd, (k.h - 0.6) / 3 - 0.12,
						Color3.fromRGB(220, 214, 200), Enum.Material.Fabric)
					sp.CanCollide = false
				end
			end
		end
		-- Rörstråket längs ytterväggen, i07 och i09.
		for _, z in ipairs({ 2.15, 2.55 }) do
			BK.box(model, base, "Servicerör " .. r.id,
				o.x + innerX + ut * 0.18, z, o.y + k.y + 0.2,
				0.09, 0.09, k.h - 0.4, BF.ram,
				Enum.Material.Metal).CanCollide = false
		end
	end

	--[[ Gaveldörren i söder: ljust parti med grön utrymningsskylt över.
		`VERIFIED` i i07 och i09 — i båda ser man gräset utanför. ]]
	if S.gaveloppning then
		--[[ PO-referens stall-efter-pausrum-po-v1 § Bortre ände: grå dubbeldörr
			med grön nödutgångsskylt. i07/i09 visade dörren ÖPPEN med dagsljus
			(ett tillstånd); bladen byggs stängda, grå, med ljus ruta var. ]]
		local G2 = S.gaveloppning
		local bb = G2.bredd / 2 - 0.02
		for i, sd in ipairs({ -1, 1 }) do
			local cx = o.x + G2.x + G2.bredd / 2 + sd * (bb / 2 + 0.01)
			BK.box(model, base, "Gaveldörr blad " .. i, cx - bb / 2, 0, o.y + 0.04, bb, G2.hojd, 0.08,
				Color3.fromRGB(140, 143, 146), Enum.Material.Metal).CanCollide = false
			BK.box(model, base, "Gaveldagsljus", cx - bb * 0.25, G2.hojd * 0.50, o.y + 0.12, bb * 0.5, G2.hojd * 0.24, 0.02,
				Color3.fromRGB(234, 242, 246), Enum.Material.SmoothPlastic).CanCollide = false
		end
		BK.box(model, base, "Exitskylt syd",
			o.x + G2.x + G2.bredd / 2 - G2.exitB / 2, G2.hojd + G2.exitOver,
			o.y + 0.06, G2.exitB, G2.exitH, 0.06,
			Color3.fromRGB(30, 122, 60), Enum.Material.Neon).CanCollide = false
		-- Valvfönstren i södra gaveln inifrån, med metallgaller (samma referens). u från västra hörnet.
		local hus
		for _, b in ipairs(G.byggnader) do if b.id == "stall" then hus = b end end
		for _, op in ipairs((hus and hus.oppningar) or {}) do
			if op.sida == "S" and op.typ == "valv" and op.z0 < 3 then
				local x0 = o.x + op.u
				BK.box(model, base, "Gavelfönster inifrån, karm", x0 - 0.10, op.z0 - 0.10, o.y + 0.03,
					op.b + 0.20, op.h + 0.20, 0.06, Color3.fromRGB(238, 236, 228), Enum.Material.SmoothPlastic).CanCollide = false
				local g = BK.box(model, base, "Gavelfönster inifrån, glas", x0, op.z0, o.y + 0.10,
					op.b, op.h, 0.03, Color3.fromRGB(200, 214, 222), Enum.Material.Glass)
				g.CanCollide = false
				g.Transparency = 0.3
				for i = 0, 4 do
					BK.box(model, base, "Gavelfönster inifrån, galler", x0 + op.b * (i + 0.5) / 5 - 0.01, op.z0 + op.h * 0.02, o.y + 0.19,
						0.02, op.h * 0.92, 0.02, Color3.fromRGB(110, 114, 117), Enum.Material.Metal).CanCollide = false
				end
			end
		end
	end

	-- Inredningen ur G.inredning.stall (F02-B): uppehållsrummet, teorisalen,
	-- sadelkammaren och exitskylten vid gång A:s norra ände.
	byggInredning(model, base, o, G.inredning and G.inredning.stall, "Inredning")
	--[[ Norra gaveln inifrån (klubbgaveln): samma öppningar som den låsta
		fasaden — entrédörren mitt på gaveln med ett runt fönster på var sida
		(stall-entre-15). Dörrbladet som en del i väggen (färgen inifrån är
		[antagande], samma som utsidan), vit karm, solfjäderfönstret som ljus
		ruta; de runda fönstren som karm + glas (fyrkantig stilisering, samma
		som fasadens `rund` i BK.window). u räknas från östra hörnet. Planens
		vindfång och `ut_n` rörs inte — dokumenterad motsägelse
		(STALLINNE.klubb-noten). Samma tecknare som webben (v3dStall). ]]
	do
		local hus
		for _, b in ipairs(G.byggnader) do if b.id == "stall" then hus = b end end
		local V = Color3.fromRGB(238, 236, 228)
		for _, op in ipairs((hus and hus.oppningar) or {}) do
			if op.sida == "N" and op.z0 < 3 and (op.typ == "dorrgul" or op.typ == "rund") then
				local x0 = o.x + S.bredd - op.u - op.b
				local zIn = o.y + S.langd
				if op.typ == "dorrgul" then
					assert(stallEntreBlad, "Stallets nordentre saknar rorligt blad")
					-- Insidan och glaset foljer bladet; karmen stannar i vaggen.
					local insida = BK.box(model, base, "Klubbentrén inifrån", x0, 0, zIn - 0.09, op.b, op.h, 0.06,
						Color3.fromRGB(168, 118, 80), Enum.Material.Wood)
					insida.CanCollide = false
					insida:SetAttribute("UBRFDorrDekor", true)
					insida.Parent = stallEntreBlad
					BK.box(model, base, "Klubbentréns karm", x0 - 0.12, op.h, zIn - 0.10,
						op.b + 0.24, 0.12, 0.07, V, Enum.Material.SmoothPlastic).CanCollide = false
					for _, sx in ipairs({ x0 - 0.12, x0 + op.b }) do
						BK.box(model, base, "Klubbentréns karm", sx, 0, zIn - 0.10,
							0.12, op.h + 0.12, 0.07, V, Enum.Material.SmoothPlastic).CanCollide = false
					end
					local glas = BK.box(model, base, "Klubbentréns solfjäderfönster", x0 + op.b * 0.13, op.h * 0.64, zIn - 0.13,
						op.b * 0.74, op.h * 0.30, 0.03, Color3.fromRGB(200, 214, 222), Enum.Material.Glass)
					glas.CanCollide = false
					glas:SetAttribute("UBRFDorrDekor", true)
					glas.Parent = stallEntreBlad
				else
					BK.box(model, base, "Runt fönster inifrån, karm", x0 - 0.08, op.z0 - 0.08, zIn - 0.10,
						op.b + 0.16, op.h + 0.16, 0.06, V, Enum.Material.SmoothPlastic).CanCollide = false
					local g = BK.box(model, base, "Runt fönster inifrån, glas", x0, op.z0, zIn - 0.13,
						op.b, op.h, 0.03, Color3.fromRGB(184, 204, 216), Enum.Material.Glass)
					g.CanCollide = false
					g.Transparency = 0.3
				end
			end
		end
		--[[ Västväggens valvfönster inifrån (review 2026-09-04 08:50, blocker A):
			stall-inne-01 läser soffa–fönster–fotovägg–växt–ponny; fönstret är
			västväggens rundbågiga valv. Fasadens två W-valv (u från norra
			gaveln) ligger båda i uppehållsrummet. Fasadens valv står z 1,55–3,10
			men innertaket på 2,8 (fotot: bågen slutar under taklisten) — rutan
			klipps under taket; höjden inifrån är [antagande], exteriören låst.
			Samma tecknare som webben (v3dStall). ]]
		local gy0 = S.klubbY
		for _, v in ipairs(S.klubb.vaggar) do if v.id == "genomgaende" then gy0 = v.y end end
		for _, op in ipairs((hus and hus.oppningar) or {}) do
			if op.sida == "W" and op.typ == "valv" and op.z0 < 3 then
				local cy = S.langd - op.u - op.b / 2
				if cy >= gy0 then
					local h = math.min(op.h, 2.80 - 0.15 - op.z0)
					local z0 = o.y + cy - op.b / 2
					BK.box(model, base, "Valvfönster inifrån, karm", o.x + 0.03, op.z0 - 0.10, z0 - 0.10,
						0.06, h + 0.20, op.b + 0.20, V, Enum.Material.SmoothPlastic).CanCollide = false
					local g = BK.box(model, base, "Valvfönster inifrån, glas", o.x + 0.10, op.z0, z0,
						0.03, h, op.b, Color3.fromRGB(200, 214, 222), Enum.Material.Glass)
					g.CanCollide = false
					g.Transparency = 0.3
					BK.box(model, base, "Valvfönster inifrån, fönsterbräda", o.x + 0.03, op.z0 - 0.04, z0 - 0.15,
						0.22, 0.04, op.b + 0.30, V, Enum.Material.SmoothPlastic).CanCollide = false
				end
			end
		end
	end
end

--[[ Ridhuset: banan, sargen med porten, läktaren, glasrummen, domarbåset.

	20 × 60 kommer ur G.ridhus.bana och är bekräftad av Tobias. Läktaren,
	glasrummen och båset är Gate F01:s rättade interiörfakta — de är byggda
	därför att de avgör igenkänningen, inte för att de är utsmyckning. ]]
local function byggRidhusInre(model: Model, base: CFrame)
	local R = G.ridhus
	local o = R.origo
	local b = R.bana

	--[[ Ridbanan — den FYSISKA ridytan sarg till sarg (södra sargen mot
		A-gaveln, ridhus-inne-23; norra vid entrédelens gräns), inte
		dressyrens 20 × 60. Layouten ligger i R.dressyr och skrivs som
		attribut så att Studio kan visa båda. Sanden läser den delade, MÄTTA
		`R.sandFarg` (#6F5D4D ur -03), inte INRE.sand. ]]
	local sand = BK.box(model, base, "Ridbanan",
		o.x + b.x, 0, o.y + b.y, b.w, 0.06, b.h,
		R.sandFarg or INRE.sand, Enum.Material.Sand)
	sand.CanCollide = false
	sand:SetAttribute("Matt", string.format("%.0fx%.1f", b.w, b.h))
	--[[ #264 INFRA-PLATS1: bara METADATA — den stabila identitet som
		`Ridhusplats` löser upp platsen ur. Läge, mått och material orörda. ]]
	sand:SetAttribute("PlatsId", "ridhus_bana")
	if R.dressyr then
		local dr = R.dressyr
		sand:SetAttribute("Dressyr", string.format("%.0fx%.0f", dr.w, dr.h))
		local layout = BK.box(model, base, "Dressyrlayout 20x60",
			o.x + dr.x, 0.03, o.y + dr.y, dr.w, 0.02, dr.h,
			R.sandFarg or INRE.sand, Enum.Material.Sand)
		layout.CanCollide = false
		layout.Transparency = 1
		layout:SetAttribute("Forankring", dr.forankring or "A")
		layout:SetAttribute("PlatsId", "ridhus_dressyr")
	end

	-- Sargen runt banan, med porten som en lucka i norra kortsidan.
	local sh = R.sargH
	-- Vit liggande panel på mörk sockel (ridhus-inne-14, -31, -43).
	-- Dela exakt den tidigare volymen. Portarnas utskärning nedan
	-- träffar båda delarna även längs den södra gaveln.
	local function sargbit(namn, x, z, w, d)
		local yta = R.sargYta
		local h = yta.sockelH
		BK.box(model, base, "Sargfot " .. namn:sub(6), x, 0, z, w, h, d, yta.sockel, Enum.Material.Wood)
		BK.box(model, base, namn, x, h, z, w, sh-h, d, yta.panel, Enum.Material.WoodPlanks)
	end
	sargbit("Sarg väst", o.x + b.x - 0.1, o.y + b.y, 0.1, b.h)
	-- Östra långsidan i två stycken: grinden mot hästgången är gapet. Utan den
	-- går det inte att leda hästen mellan banan och gången, och gången blir
	-- dekoration. Webbens vägsökning fällde precis det.
	local gr = R.sargGrind
	if gr then
		sargbit("Sarg öst syd", o.x + b.x + b.w, o.y + b.y, 0.1, gr.y0 - b.y)
		sargbit("Sarg öst norr", o.x + b.x + b.w, o.y + gr.y1, 0.1, b.y + b.h - gr.y1)
	else
		sargbit("Sarg öst", o.x + b.x + b.w, o.y + b.y, 0.1, b.h)
	end
	sargbit("Sarg syd", o.x + b.x, o.y + b.y - 0.1, b.w, 0.1)
	--[[ Norra kortsidan i två stycken. Gapet mellan dem är SPELABSTRAKTIONEN
		sargport (G.spelabstraktioner, src/site.js): ingen bild visar en
		grind i sargen och bredden är vald, så den är inte fidelity-geometri
		utan spelets väg från entrédelen ut på banan. Den byggs som ett gap
		plus en genomskinlig, okolliderande markör med klass som attribut,
		så att Studio visar VAD den är. (Senior Re-review 2026-09-03.) ]]
	local sp = G.spelabstraktioner.ridhus.sargport
	sargbit("Sarg norr väst", o.x + b.x, o.y + b.y + b.h, sp.x0 - b.x, 0.1)
	sargbit("Sarg norr öst", o.x + sp.x1, o.y + b.y + b.h, b.x + b.w - sp.x1, 0.1)
	--[[ MARKÖREN ÄR QA-GEOMETRI (#176). Gapet ovan ÄR sargporten; den här
		gula genomskinliga plattan är bara etiketten som säger vad gapet är.

		Den byggdes villkorslöst och syntes därför i spelet. Tobias har
		rapporterat fyra gånger att "grinden" står kvar i ridhuset — och en
		2,2 × 1,4 m gul neonplatta mitt i sargens öppning läser som just en
		grind. Läktarlärdom 2 i `docs/ACTIVE-GATE.md` är bindande sedan
		PR #114 (2026-09-07) och nyare än markörbeslutet (2026-09-03):
		review-/debuggeometri ska vara dev/debug-only och ALDRIG synlig i
		produktvyn.

		Samma flagga som dörrmarkörerna. Gapet, sargen och vägen ut på banan
		är oförändrade — det är etiketten som försvinner, inte passagen. ]]
	if QA_MARKORER then
		local markor = BK.box(model, base, "Spelabstraktion sargport", o.x + sp.x0, 0, o.y + b.y + b.h - 0.05,
			sp.x1 - sp.x0, sh, 0.2, Color3.fromRGB(214, 174, 60), Enum.Material.Neon)
		markor.CanCollide = false
		markor.Transparency = 0.7
		markor:SetAttribute("Klass", sp.klass)
		markor:SetAttribute("Fidelity", sp.fidelity)
		markor:SetAttribute("Motiv", sp.motiv)
	end

	--[[ Läktaren längs östra långsidan.

		`KNOWN MISMATCH A`, rättad på båda ytorna: den byggdes som fyra
		TRAPPSTEG i ljust trä. `ridhus-inne-01` och `-02` är båda tagna FRÅN
		läktaren och visar ett PLANT plankdäck med en solid mörkbetsad
		brädfront och en ljus kappregel — inga steg. Trappstegen finns vid
		KORTÄNDAN, under glasrummen, och byggs där nedan. De två
		strukturerna hade blandats ihop.

		Höjderna kommer ur den delade datan och är härledda ur `-03`; se
		noten i src/site.js. ]]
	--[[ F02-B: kommentaren ovan är ÖVERSPELAD. Matrisen (references/
		buildings/ridhus/INTERIOR-MATRIS.md § 2) återkallar den solida
		mörka fronten och kappregeln — de var lästa ur en beskuren
		förgrund — och slår fast att läktaren är sarg + plan GÅNGBRÄDA i
		mörkt trä + STEGADE BÄNKRADER i ljus furu längs hela långsidan
		(ridhus-inne-04, -07, -14, -43). Raderna kommer ur
		Geometri.laktarRader, samma regel som webbens laktarRader. ]]
	local L = R.laktare
	local lE = R.sidor and R.sidor.laktare == "E"
	local bankant = if lE then L.x0 else L.x0 + L.dackDjup   -- däckets kant mot banan
	local inat = if lE then 1 else -1                          -- riktning in från banan
	local g, rr = L.gangbrada, L.rader
	local bankFarg = if rr then rr.farg else INRE.laktare
	local kantFarg = if rr then rr.kantFarg else INRE.laktare
	-- Läktarens NORRA 4 m (LAKTARE_TONAD_ANDE, delad med webben) byggs som
	-- egna delar med Genomsiktlig: står figuren i entréhallen bakom dem
	-- döljer raderna henne annars (siktgrinden #78). Resten tonas aldrig,
	-- så däcket man går på förblir synligt.
	local LAKTARE_TONAD_ANDE = 4.0
	for s, sek in ipairs(GEO.laktarSektioner(L)) do
	  local bitar = if math.abs(sek.y1 - L.y1) < 0.01 and (sek.y1 - sek.y0) > 6
	    then { { y0 = sek.y0, y1 = sek.y1 - LAKTARE_TONAD_ANDE, gs = false }, { y0 = sek.y1 - LAKTARE_TONAD_ANDE, y1 = sek.y1, gs = true } }
	    else { { y0 = sek.y0, y1 = sek.y1, gs = false } }
	  for _, bit in ipairs(bitar) do
		local dj = bit.y1 - bit.y0
		local function gs(p) if bit.gs then p:SetAttribute("Genomsiktlig", true) end return p end
		local gX = if inat > 0 then bankant else bankant - g.djup
		gs(BK.box(model, base, "Läktargångbräda " .. s,
			o.x + gX, L.dackZ - 0.10, o.y + bit.y0, g.djup, 0.10, dj,
			g.farg, Enum.Material.WoodPlanks))
		for i, rad in ipairs(GEO.laktarRader(L)) do
			local x0 = if inat > 0 then bankant + rad.in0 else bankant - rad.in1
			local dju = rad.in1 - rad.in0
			gs(BK.box(model, base, "Läktarrad " .. s .. ":" .. i,
				o.x + x0, rad.z - rr.sittTjock, o.y + bit.y0, dju, rr.sittTjock, dj,
				bankFarg, Enum.Material.WoodPlanks))
			-- sättsteget ner mot banan och den röda kantlisten (-04)
			local sX = if inat > 0 then bankant + rad.in0 else bankant - rad.in0 - 0.04
			gs(BK.box(model, base, "Läktarsättsteg " .. s .. ":" .. i,
				o.x + sX, L.dackZ, o.y + bit.y0, 0.04, rad.z - L.dackZ - rr.sittTjock, dj,
				bankFarg, Enum.Material.WoodPlanks))
			gs(BK.box(model, base, "Läktarkantlist " .. s .. ":" .. i,
				o.x + sX, rad.z, o.y + bit.y0, 0.06, 0.04, dj,
				kantFarg, Enum.Material.SmoothPlastic)).CanCollide = false
		end
		-- Stomme under däcket, så att det inte svävar.
		local stX = if inat > 0 then bankant + L.dackDjup - 0.3 else bankant - L.dackDjup + 0.18
		gs(BK.box(model, base, "Läktarstomme " .. s,
			o.x + stX, 0, o.y + bit.y0, 0.12, L.dackZ, dj,
			INRE.laktare, Enum.Material.Wood)).CanCollide = false
	  end
	  do
		local dj = sek.y1 - sek.y0
		-- Elon-dynorna på översta raden (-07); förut bara i webben.
		local rader = GEO.laktarRader(L)
		local topp = rader[#rader]
		if topp and R.dynor then
			for i = 0, R.dynor - 1 do
				local z = sek.y0 + 2.0 + i * ((dj - 4) / math.max(1, R.dynor - 1))
				local dX = if inat > 0 then bankant + (topp.in0 + topp.in1) / 2 else bankant - (topp.in0 + topp.in1) / 2
				BK.box(model, base, "Läktardyna " .. (i + 1),
					o.x + dX - 0.17, topp.z, o.y + z - 0.22, 0.34, 0.06, 0.44,
					Color3.fromRGB(38, 40, 44), Enum.Material.Fabric).CanCollide = false
			end
		end
	  end
	end

	--[[ TRAPPORNA (R.trappor, Product Owner 2026-09-03): läktargångens
		trappa upp till övre gången och stegen från entréhallen upp på
		däcket. Stegen ur den delade regeln Geometri.trappsteg — samma
		steg som webbens nivåregel läser — som klossar karaktären kliver
		upp för (steghöjd < 0,19 m = 0,57 studs). Sträng och räcke på den
		fria sidan, utan kollision. Provenance som väggarna. ]]
	for _, t in ipairs(R.trappor or {}) do
		local T = GEO.trappsteg(t)
		local langsX = T.axel == "x"
		local b = if langsX then t.y1 - t.y0 else t.x1 - t.x0
		for i, st in ipairs(T.steg) do
			local tj = math.max(0.06, math.abs(T.stig))
			local p
			if langsX then
				p = BK.box(model, base, "Trappa " .. t.id .. " steg " .. i,
					o.x + st.a0, st.z - tj, o.y + t.y0, st.a1 - st.a0, tj, b,
					Color3.fromRGB(90, 66, 50), Enum.Material.WoodPlanks)
			else
				p = BK.box(model, base, "Trappa " .. t.id .. " steg " .. i,
					o.x + t.x0, st.z - tj, o.y + st.a0, b, tj, st.a1 - st.a0,
					Color3.fromRGB(90, 66, 50), Enum.Material.WoodPlanks)
			end
			p:SetAttribute("Genomsiktlig", true)
			kanonAttribut(p, t)
		end
		local a0 = if langsX then t.x0 else t.y0
		local a1 = if langsX then t.x1 else t.y1
		local lang = a1 - a0
		local bakat = (t.stiger == "S" or t.stiger == "W")
		local lut = math.atan2(t.z1 - t.z0, lang) * (if bakat then -1 else 1)
		local L = math.sqrt(lang * lang + (t.z1 - t.z0) * (t.z1 - t.z0))
		-- handledare (och för gavelloppen det vita snedställda sidostycket) på bansidan
		local sidor = if langsX then { t.y0 + 0.05 } elseif t.x0 < 1.0 then { t.x1 - 0.05 } else { t.x0 + 0.05, t.x1 - 0.05 }
		for _, sx in ipairs(sidor) do
			for i = 1, T.n, 3 do
				local st = T.steg[i]
				local c = (st.a0 + st.a1) / 2
				local px = if langsX then c else sx
				local pz = if langsX then sx else c
				local stolpe = BK.box(model, base, "Trappa " .. t.id .. " räckesstolpe " .. i,
					o.x + px - 0.03, st.z, o.y + pz - 0.03, 0.06, 0.95, 0.06,
					Color3.fromRGB(138, 106, 68), Enum.Material.Wood)
				stolpe.CanCollide = false
				stolpe:SetAttribute("Genomsiktlig", true)   -- tonas när de skymmer (som webben)
			end
			local am, zm = (a0 + a1) / 2, (t.z0 + t.z1) / 2
			local function sned(namn, h, dz, farg, mat, ds)
				local d = BK.box(model, base, namn, 0, 0, 0, 0.06, h, 0.06, farg, mat)
				d.CanCollide = false
				d:SetAttribute("Genomsiktlig", true)   -- sidostycke/handledare tonas när de skymmer
				if langsX then
					d.Size = Vector3.new(BK.M * L, BK.M * h, BK.M * 0.05)
					d.CFrame = base * CFrame.new(BK.M * (o.x + am), BK.M * (zm + dz), BK.M * (o.y + sx + (ds or 0))) * CFrame.Angles(0, 0, lut)
				else
					d.Size = Vector3.new(BK.M * 0.05, BK.M * h, BK.M * L)
					d.CFrame = base * CFrame.new(BK.M * (o.x + sx + (ds or 0)), BK.M * (zm + dz), BK.M * (o.y + am)) * CFrame.Angles(-lut, 0, 0)
				end
			end
			if langsX then
				-- Från banan är det vita sidostycket det man ser av loppet (ridhus-inne-01):
				-- ett trapets med vågrät underkant i blockets krön och överkanten längs
				-- räcket 0,9 m över stegen. Byggt som en lutande skiva över stegen plus
				-- en vit fyllnad per steg ner till blockets krön; räcket ovanpå kanten.
				local V = Color3.fromRGB(233, 229, 220)
				sned("Trappa " .. t.id .. " sidostycke", 0.90, 0.45, V, Enum.Material.Plaster, -0.10)
				local bas = math.min(t.z0, t.z1)
				for i, st in ipairs(T.steg) do
					if st.z - bas > 0.02 then
						local f = BK.box(model, base, "Trappa " .. t.id .. " sidostycke fyllnad " .. i,
							o.x + st.a0, bas, o.y + sx - 0.125, st.a1 - st.a0, st.z - bas, 0.05, V, Enum.Material.Plaster)
						f.CanCollide = false
						f:SetAttribute("Genomsiktlig", true)
					end
				end
				sned("Trappa " .. t.id .. " handledare", 0.06, 0.93, Color3.fromRGB(138, 106, 68), Enum.Material.Wood, -0.10)
			else
				-- Loppet längs y (läktartrappan vid H): den vita snedställda sidan mot
				-- raderna/banan (ridhus-inne-15/-14/-20) som för C-trapporna, vänd åt +x.
				local V = Color3.fromRGB(233, 229, 220)
				sned("Trappa " .. t.id .. " sidostycke", 0.90, 0.45, V, Enum.Material.Plaster, 0.10)
				local bas = math.min(t.z0, t.z1)
				for i, st in ipairs(T.steg) do
					if st.z - bas > 0.02 then
						local f = BK.box(model, base, "Trappa " .. t.id .. " sidostycke fyllnad " .. i,
							o.x + sx + 0.075, bas, o.y + st.a0, 0.05, st.z - bas, st.a1 - st.a0, V, Enum.Material.Plaster)
						f.CanCollide = false
						f:SetAttribute("Genomsiktlig", true)
					end
				end
				sned("Trappa " .. t.id .. " handledare", 0.06, 0.93, Color3.fromRGB(138, 106, 68), Enum.Material.Wood, 0.10)
			end
		end
	end
	--[[ SPELETS LÄKTARSTEG (G.spelabstraktioner.ridhus.laktarSteg): hallgolvet →
		läktardäcket vid däckets norra ände (PO 2026-09-04 07:54, blocker 3).
		ridhus-inne-39 visar nivåskillnaden men inte stegen — därför
		spelabstraktion, märkt som bänkradsstegen. ]]
	do
		local ls = G.spelabstraktioner and G.spelabstraktioner.ridhus and G.spelabstraktioner.ridhus.laktarSteg
		if ls and ls.x1 > ls.x0 and ls.y1 > ls.y0 then
			local T = GEO.trappsteg(ls)
			local b = ls.x1 - ls.x0
			for i, st in ipairs(T.steg) do
				local tj = math.max(0.06, math.abs(T.stig))
				local p = BK.box(model, base, "Spelabstraktion laktarsteg steg " .. i,
					o.x + ls.x0, st.z - tj, o.y + st.a0, b, tj, st.a1 - st.a0,
					Color3.fromRGB(185, 168, 134), Enum.Material.WoodPlanks)
				p:SetAttribute("Klass", ls.klass)
				p:SetAttribute("Fidelity", ls.fidelity)
				p:SetAttribute("Motiv", ls.motiv)
			end
			--[[ ETIKETTEN, inte trappan (#176). Stegen ovan är solida
				träplankor och byggs alltid — läktaren är PRODUCT_ACCEPTED
				och måste gå att kliva. Den här gula neonplattan svävar
				ovanför dem och är QA-geometri; se noten vid sargporten. ]]
			if QA_MARKORER then
			local markor = BK.box(model, base, "Spelabstraktion laktarsteg", o.x + ls.x0, ls.z1 + 0.3, o.y + ls.y0,
				b, 0.12, ls.y1 - ls.y0, Color3.fromRGB(214, 174, 60), Enum.Material.Neon)
			markor.CanCollide = false
			markor.Transparency = 0.7
			markor:SetAttribute("Klass", ls.klass)
			markor:SetAttribute("Fidelity", ls.fidelity)
			markor:SetAttribute("Motiv", ls.motiv)
			end
		end
	end
	--[[ SPELETS BÄNKRADSSTEG (G.spelabstraktioner.ridhus.bankradSteg): inte
		fidelity — inget foto visar hur publiken kommer upp på raderna. Byggs
		som kliv-bara klossar MÄRKTA med Klass/Fidelity/Motiv som attribut
		(ingen CanonId/SourceId/Confidence), i neutral färg, med en gul
		genomskinlig markör som sargporten. Räknas inte in i något F02-PASS. ]]
	do
		local bs = G.spelabstraktioner and G.spelabstraktioner.ridhus and G.spelabstraktioner.ridhus.bankradSteg
		if bs and bs.x1 > bs.x0 then
			local T = GEO.trappsteg(bs)
			local b = bs.y1 - bs.y0
			for i, st in ipairs(T.steg) do
				local tj = math.max(0.06, math.abs(T.stig))
				local p = BK.box(model, base, "Spelabstraktion bankradsteg steg " .. i,
					o.x + st.a0, st.z - tj, o.y + bs.y0, st.a1 - st.a0, tj, b,
					Color3.fromRGB(185, 168, 134), Enum.Material.WoodPlanks)
				p:SetAttribute("Klass", bs.klass)
				p:SetAttribute("Fidelity", bs.fidelity)
				p:SetAttribute("Motiv", bs.motiv)
			end
			--[[ Etiketten, inte stegen (#176). Samma skäl som ovan. ]]
			if QA_MARKORER then
			local markor = BK.box(model, base, "Spelabstraktion bankradsteg", o.x + bs.x0, bs.z1 + 0.3, o.y + bs.y0,
				bs.x1 - bs.x0, 0.12, b, Color3.fromRGB(214, 174, 60), Enum.Material.Neon)
			markor.CanCollide = false
			markor.Transparency = 0.7
			markor:SetAttribute("Klass", bs.klass)
			markor:SetAttribute("Fidelity", bs.fidelity)
			markor:SetAttribute("Motiv", bs.motiv)
			end
		end
	end
	--[[ ÖVRE GÅNGEN (R.ovreGang): golvet på caféplanet längs banans kant som
		läktargångens trappa landar i (`ridhus-klubb-10`), och ett räcke mot
		banan där C-blockets glasband inte står — utom i trappans mynning.
		Caféets rum innanför är REFERENCE GAP och byggs inte. ]]
	if R.ovreGang then
		local G2 = R.ovreGang
		local golv = BK.box(model, base, "Övre gångens golv",
			o.x + G2.x0, G2.z - 0.26, o.y + G2.y0, G2.x1 - G2.x0, 0.26, G2.y1 - G2.y0,
			Color3.fromRGB(207, 200, 188), Enum.Material.WoodPlanks)
		golv:SetAttribute("Genomsiktlig", true)
		local trappa = nil
		for _, t in ipairs(R.trappor or {}) do if t.id == "laktargang_upp" then trappa = t end end
		local K2 = R.kortanda
		local fri = { { G2.x0, K2 and K2.x0 or G2.x1 }, { K2 and K2.x1 or G2.x1, G2.x1 } }
		for _, seg in ipairs(fri) do
			local a, b2 = seg[1], seg[2]
			local bitar = { { a, b2 } }
			if trappa and trappa.x0 < b2 and trappa.x1 > a then
				bitar = { { a, trappa.x0 }, { trappa.x1, b2 } }
			end
			for j, bit in ipairs(bitar) do
				if bit[2] - bit[1] > 0.05 then
					BK.box(model, base, "Övre gångens räcke " .. j,
						o.x + bit[1], G2.z, o.y + G2.y0 - 0.06, bit[2] - bit[1], 1.0, 0.06,
						Color3.fromRGB(233, 229, 220), Enum.Material.Plaster)
				end
			end
		end
	end

	--[[ LANDGÅNGEN PÅ ÖVRE PLAN (R.ovreGangV): från läktartrappans topp vid
		läktarens norra ände norrut till övre gången (ridhus-klubb-10,
		ridhus-inne-39). Golv på caféplanet i läktarens västra meter, räcke
		mot hallen på östra sidan. ]]
	if R.ovreGangV then
		local V2 = R.ovreGangV
		local golv = BK.box(model, base, "Övre gångens västarm golv",
			o.x + V2.x0, V2.z - 0.26, o.y + V2.y0, V2.x1 - V2.x0, 0.26, V2.y1 - V2.y0,
			Color3.fromRGB(207, 200, 188), Enum.Material.WoodPlanks)
		golv:SetAttribute("Genomsiktlig", true)
		local racke = BK.box(model, base, "Övre gångens västarm räcke",
			o.x + V2.x1 - 0.06, V2.z, o.y + V2.y0, 0.06, 1.0, V2.y1 - V2.y0,
			Color3.fromRGB(233, 229, 220), Enum.Material.Plaster)
		racke:SetAttribute("Genomsiktlig", true)
	end

	-- Kortändans läktare: trappstegsblock, två trappor och glasbandet ovanför.
	-- De glasade rummen låg förut längs LÅNGSIDAN, i läktarens liv. Fotot
	-- ridhus-inne-01 visar dem över ett trappstegsblock vid kortändan, och
	-- bokstaven C framför blocket avgör saken: C ligger mitt på en kortsida.
	local K = R.kortanda
	if K then
		local br = K.x1 - K.x0
		--[[ Blocket står på en SOCKEL. Utan den steg raderna bort från banan
			och bara den översta kom över sargen — 0,25 m på fjorton meters
			håll. `-01` visar flera rader över sargkrönet. ]]
		local SO = K.sockelH or 0
		local SARGT = 0.1
		local sockelY0 = K.y0 + SARGT
		if SO > 0 then
			--[[ Sockeln börjar bakom sargen. Annars delar de arena-facing
				plan och flimrar i hoppkameran. ]]
			BK.box(model, base, "Kortändans sockel", o.x + K.x0, 0, o.y + sockelY0,
				br, SO, K.y1 - sockelY0, INRE.laktare, Enum.Material.WoodPlanks)
		end
		--[[ Bänkarna läser den MÄTTA `K.bank` (#86715B ur -01), inte
			INRE.laktare. Webben hade #D8C7A4, ljus furu, vilket fotot
			motsäger — och Roblox hade sin egen ton. Två sanningar om samma
			bänk; nu delar de en. ]]
		--[[ `vand` säger var BANAN ligger. "S": blocket står i norra änden,
			stegen stiger norrut från bankanten y0 mot gavelväggen y1, där
			den vita väggen, klockan och glasbandet står. `ut` pekar från
			banan mot väggen; `bank`/`vagg` är de två kanterna. Förut var
			talen skrivna för ett block i söder med väggen vid y0. ]]
		local mS = K.vand == "S"
		local bank = if mS then K.y0 else K.y1
		local vagg = if mS then K.y1 else K.y0
		local ut = if mS then 1 else -1
		for i = 1, K.steg do
			--[[ steg i täcker stegD från bankanten inåt; klossen står på
				sockeln och når radens sitthöjd SO + i × stegH (+ plankan).
				Förut stod basen på SO + (i−1) × stegH med samma höjd, så
				raderna steg 0,64 m i stället för 0,32 — det syntes först
				när kedjan upp till C-trapporna provades (2026-09-03). ]]
			local z0 = if mS then bank + (i - 1) * K.stegD else bank - i * K.stegD
			local djup = K.stegD
			if i == 1 then
				z0 += ut * SARGT
				djup -= SARGT
			end
			BK.box(model, base, "Kortändans steg " .. i,
				o.x + K.x0, SO,
				o.y + z0, br, K.stegH * i + 0.1, djup,
				K.bank or INRE.laktare, Enum.Material.WoodPlanks)
		end
		-- De två trapporna byggs som gångbara STAIR-primitiver ur R.trappor ovan.
		--[[ Glasbandet är INTE en obruten remsa. `ridhus-inne-01` visar att
			de två trapporna bryter det: deras vita snedställda barriärer
			skjuter upp genom bandet, och mellan dem står den vita väggen
			med klockan. Segmenten räknas ur samma `trappor`-tal som
			trapporna byggs av, så de inte kan glida isär. ]]
		local H = (K.sockelH or 0) + K.steg * K.stegH
		local gz = H + K.glasOver
		--[[ DEN VITA VÄGGEN mellan bänkarna och glasbandet, vid väggsidan.
			Roblox byggde bara steg, trappor och glas; gapet däremellan
			visade skalets material, inte den vita väggen ridhus-inne-01
			visar. Att flytta glaset uppåt räcker inte om gapet exponerar
			fel yta. ]]
		BK.box(model, base, "Kortändans vita vägg", o.x + K.x0, H,
			o.y + vagg - (if mS then 0.14 else 0.16), br, K.glasOver, 0.14,
			R.hallvagg or INRE.vagg,
			Enum.Material.Plaster).CanCollide = false

		-- Klockan MELLAN trapporna, och kompassrosen till vänster om dem,
		-- på den vita väggens bansida.
		local framfor = vagg - ut * 0.22
		if K.klocka then
			local KL = K.klocka
			BK.box(model, base, "Kortändans klocka",
				o.x + KL.x - KL.r, H + KL.overBlock - KL.r, o.y + framfor - 0.04,
				KL.r * 2, KL.r * 2, 0.08,
				Color3.fromRGB(244, 241, 232),
				Enum.Material.SmoothPlastic).CanCollide = false
		end
		if K.stjarna then
			local ST = K.stjarna
			for i = 0, 3 do
				local lang = if i % 2 == 0 then ST.r * 2 else ST.r * 1.45
				local stav = Instance.new("Part")
				stav.Name = "Kompassros"; stav.Anchored = true
				stav.CanCollide = false
				stav.Color = ST.farg
				stav.Material = Enum.Material.SmoothPlastic
				stav.Size = Vector3.new(BK.M * lang, BK.M * ST.tjocklek, BK.M * 0.05)
				stav.CFrame = base
					* CFrame.new(BK.M * (o.x + ST.x),
						BK.M * (H + ST.overBlock), BK.M * (o.y + framfor - 0.02))
					* CFrame.Angles(0, 0, i * math.pi / 4)
				stav.Parent = model
			end
		end
		local brytn = {}
		for _, t in ipairs(K.trappor or {}) do table.insert(brytn, t) end
		table.sort(brytn, function(a, b2) return a.x0 < b2.x0 end)
		local seg, sx = {}, K.x0
		for _, t in ipairs(brytn) do
			if t.x0 - sx > 0.3 then table.insert(seg, { sx, t.x0 }) end
			if t.x1 > sx then sx = t.x1 end
		end
		if K.x1 - sx > 0.3 then table.insert(seg, { sx, K.x1 }) end
		for i, sg in ipairs(seg) do
			local w = sg[2] - sg[1]
			local glas = BK.box(model, base, "Kortändans glasband " .. i,
				o.x + sg[1], gz, o.y + vagg - (if mS then 0.0 else 0.12), w, K.glasH, 0.12,
				INRE.glas, Enum.Material.Glass)
			glas.Transparency = 0.55
			glas.CanCollide = false
			local n = math.max(1, math.round(w / (K.glasPost or 1.9)))
			for j = 0, n do
				BK.box(model, base, "Glaspost",
					o.x + sg[1] + w * j / n - 0.055, gz, o.y + vagg - (if mS then 0.02 else 0.14),
					0.11, K.glasH, 0.14,
					K.glasKarm or INRE.laktare,
					Enum.Material.Wood).CanCollide = false
			end
		end
	end

	--[[ Fönstren ovanför panelen — OMGRANSKADE 2026-09-03: SEPARATA
		öppningar, en per väggfält mellan pilastrarna (ridhus-inne-31, -17,
		-24), inte ett löpande band. Fälten kommer ur Geometri.ridhusFalt,
		samma regel som webben. ]]
	local FB = G.identitet.ridhus.fonsterband
	local OV = G.identitet.ridhus.ovreVagg
	if FB and OV then
		local fx = if OV.sida == "W" then 0.16 else R.bredd - 0.16
		local fy = R.tak - FB.underTak - FB.h
		for i, falt in ipairs(GEO.ridhusFalt(R)) do
			local b = math.min(FB.faltBredd or 3.0, (falt[2] - falt[1]) - 1.0)
			if b >= 0.8 then
				local zm = (falt[1] + falt[2]) / 2
				local glas = BK.box(model, base, "Ridhus fönster " .. i,
					o.x + fx, fy, o.y + zm - b / 2, FB.tjocklek, FB.h, b,
					FB.glas, Enum.Material.Glass)
				glas.Transparency = 0.35
				glas.CanCollide = false
				for _, z in ipairs({ zm - b / 2, zm + b / 2 - 0.09 }) do
					BK.box(model, base, "Fönsterpost", o.x + fx - 0.02, fy,
						o.y + z, FB.tjocklek + 0.03, FB.h, 0.09,
						FB.karm, Enum.Material.Wood).CanCollide = false
				end
			end
		end
	end

	--[[ PELARNA på båda långsidorna där takstolarna landar: pilastrarna som
		delar panelen i fält (ridhus-inne-31) och läktarsidans mörka pelare i
		den ljusa skivpanelen (ridhus-inne-14, INTERIOR-MATRIS § 5). Utan dem
		är läktarväggen en slät yta i samma ton som alla andra väggar. ]]
	local LV = G.identitet.ridhus.laktarVagg
	if LV and OV then
		for _, falt in ipairs(GEO.ridhusFalt(R)) do
			local z = falt[2]
			if z < R.langd - R.entre - 0.01 then
				for _, sida in ipairs({ "W", "E" }) do
					local x = if sida == "W" then 0.16 else R.bredd - 0.16 - LV.pelareB
					local z0 = if sida == OV.sida then R.sargH + OV.overSarg else 0
					BK.box(model, base, "Väggpelare " .. sida, o.x + x, z0,
						o.y + z - LV.pelareB / 2, LV.pelareB, R.tak - z0, LV.pelareB,
						LV.pelareFarg, Enum.Material.Wood).CanCollide = false
				end
			end
		end
	end

	-- Domarbåset vid E, med exit-skylten över öppningen.
	--[[ Domarbåset vid E. Roblox byggde det som EN slät låda — ingen
		upphöjd nivå, ingen trappa, inga räcken, inget tak. Webben har haft
		allt det sedan Review 03, så det var en Roblox-only brist på just
		det som gör båset igenkännbart. `ridhus-inne-03`, beskuren: en liten
		mörk trästuga med SADELTAK och utskjutande takfot, på en upphöjd
		nivå, med en trappa som har räcke på BÅDA sidor. ]]
	local D = R.domarbas
	local golv = L.dackZ
	BK.box(model, base, "Domarbåsets nivå", o.x + D.x - (D.b + 1.6) / 2, 0,
		o.y + D.y - (D.b + 1.2) / 2, D.b + 1.6, golv, D.b + 1.2,
		INRE.laktare, Enum.Material.WoodPlanks)
	-- Tonas när det står mellan kameran och spelaren (webben: eget nät med
	-- toningsfotavtryck), som klubbdelens väggar.
	BK.box(model, base, "Domarbås", o.x + D.x - D.b / 2, golv,
		o.y + D.y - D.b / 2, D.b, D.h, D.b,
		Color3.fromRGB(74, 53, 36), Enum.Material.WoodPlanks):SetAttribute("Genomsiktlig", true)
	-- Öppningen mot banan, så att båset inte blir en sluten låda. Banan
	-- ligger på den sida läktaren inte står.
	local dIn = if lE then -1 else 1
	BK.box(model, base, "Domarbåsets öppning",
		o.x + D.x + (if lE then -D.b / 2 - 0.06 else D.b / 2),
		golv + D.h * 0.22, o.y + D.y - D.b * 0.31, 0.06, D.h * 0.62,
		D.b * 0.62, Color3.fromRGB(28, 26, 24),
		Enum.Material.SmoothPlastic).CanCollide = false
	-- Sadeltaket, silhuetten man känner igen båset på.
	local BT = R.basTak
	if BT then
		local bb = D.b + BT.utsprang * 2
		for _, sida in ipairs({ -1, 1 }) do
			local tak = Instance.new("Part")
			tak.Name = "Domarbåsets tak"; tak.Anchored = true
			tak.CanCollide = false
			tak.Color = Color3.fromRGB(58, 42, 28)
			tak.Material = Enum.Material.WoodPlanks
			local sl = math.sqrt((bb / 2) ^ 2 + BT.resning ^ 2)
			tak.Size = Vector3.new(BK.M * sl, BK.M * 0.09, BK.M * bb)
			tak.CFrame = base
				* CFrame.new(BK.M * (o.x + D.x + sida * bb / 4),
					BK.M * (golv + D.h + BT.resning / 2),
					BK.M * (o.y + D.y))
				* CFrame.Angles(0, 0, -sida * math.atan2(BT.resning, bb / 2))
			tak.Parent = model
		end
	end
	-- Trappan upp, med räcke på BÅDA sidor.
	if D.trappa then
		local st, sd = 5, 0.30
		local sh = golv / st
		local z0 = D.y + D.b / 2 + 0.35
		for i = 0, st - 1 do
			BK.box(model, base, "Domarbåsets trappsteg",
				o.x + D.x - 0.5, sh * i, o.y + z0 + sd * i, 1.0, sh + 0.02, sd,
				INRE.laktare, Enum.Material.WoodPlanks)
		end
		for _, sx in ipairs({ -0.52, 0.52 }) do
			for i = 0, st - 1, 2 do
				BK.box(model, base, "Domarbåsets räcke",
					o.x + D.x + sx - 0.035, sh * i, o.y + z0 + sd * i,
					0.07, golv * 0.55 + 0.32, 0.07,
					Color3.fromRGB(138, 106, 68),
					Enum.Material.Wood).CanCollide = false
			end
		end
	end
	if D.exit then
		local skylt = BK.box(model, base, "Exit-skylt",
			o.x + D.x + dIn * (D.b / 2 + 0.05) - 0.03,
			golv + D.h + 0.20, o.y + D.y - 0.25, 0.06, 0.22, 0.5,
			Color3.fromRGB(46, 160, 84), Enum.Material.Neon)
		skylt.CanCollide = false
	end

	--[[ Klockan vid "centrala trappan" är borta: den var en dubblett av
		C-blockets klocka, som sitter mellan de två trapporna. Granskningen
		2026-08-31 såg en enda klocka i alla bilder. ]]

	--[[ ENTRÉDELEN ur planen — samma schema och samma byggare som stallets
		klubbdel: väggar i bitar med planens luckor, slutna rum som volymer,
		namngivna gångbara rum som etikettplattor. ]]
	if R.entrehall then
		local Y = YTOR.ridhusEntre
		local E = R.entre or R.cafe.djup
		local gp = BK.box(model, base, "Ridhusentre matt golv", o.x + 0.2, 0.02, o.y + R.langd - E + 0.2,
			R.bredd - 0.4, 0.004, E - 0.4, Y.farg, Enum.Material.SmoothPlastic)
		gp.CanCollide = false
		gp:SetAttribute("Ytfinish", Y.typ)
		gp:SetAttribute("Kalla", Y.kalla)
		gp:SetAttribute("FargKlass", Y.fargKlass)
		byggVaggarOchRum(model, base, o, R.tak, R.entrehall, "Entrévägg", INRE.vagg)
		--[[ FASADENS DÖRRAR INIFRÅN (PO 2026-09-04 07:54, blocker 2): huvudentrén i
			västväggen (dorrvit u 9), gavlarnas dörrar — dörrblad, vitt foder,
			glasrutor i dubbeldörren och grön utrymningsskylt på insidan av
			väggen (IMG_0169-f05, ridhus-klubb-03/-19). Samma tecknare som
			webbens v3dDorrarInifran; u räknas moturs som i G.byggnader. ]]
		do
			local hus
			for _, b in ipairs(G.byggnader) do if b.id == "ridhus" then hus = b end end
			local FARG = { dorr = Color3.fromRGB(26, 26, 28), dorrgul = Color3.fromRGB(168, 118, 80), dorrvit = Color3.fromRGB(232, 226, 212),
				dorrgra = Color3.fromRGB(162, 164, 166), dorrmork = Color3.fromRGB(70, 63, 56) }
			local V = Color3.fromRGB(238, 236, 228)
			local ut = 0.14
			for _, op in ipairs((hus and hus.oppningar) or {}) do
				if FARG[op.typ] and (op.z0 or 0) <= 0.5 then
					-- lokal ram: (cx, cy) dörrens mitt på insidan, `langsX` = dörren ligger längs x
					local langsX = op.sida == "N" or op.sida == "S"
					local cx, cy, inn
					if op.sida == "W" then cx, cy, inn = ut, R.langd - op.u - op.b / 2, 1
					elseif op.sida == "N" then cx, cy, inn = R.bredd - op.u - op.b / 2, R.langd - ut, -1
					elseif op.sida == "S" then cx, cy, inn = op.u + op.b / 2, ut, 1
					else cx, cy, inn = R.bredd - ut, op.u + op.b / 2, -1 end
					local namn = "Fasaddörr inifrån " .. op.sida .. " u" .. tostring(op.u)
					local function del(suffix, du, z0, dz, w, hh, d, farg, mat)
						-- du längs dörren, dz inåt från väggens insida
						--[[ `cx`/`cy` räknas i BYGGNADSLOKALA meter, men `BK.box` tar
							tomtkoordinater relativt `base`. Utan husets origo landade
							hela gruppen vid tomtens nollpunkt: mätt i runtime låg de
							17 W-delarna på x 0,17–0,22 och de 17 N-delarna på
							x 15,7–21,9, medan ridhuset står på x 118–143. Trettiofyra
							synliga delar stod alltså ute på tomma fältet, 70–118 m fel.
							Syskonkoden i samma funktion adderar `o.x`/`o.y`; den här
							raden gjorde det inte. ]]
						local x = o.x + (if langsX then cx + du - w / 2 else cx + inn * dz - d / 2)
						local y = o.y + (if langsX then cy + inn * dz - d / 2 else cy + du - w / 2)
						local q = BK.box(model, base, namn .. suffix, x, z0, y, if langsX then w else d, hh, if langsX then d else w, farg, mat)
						q.CanCollide = false
						return q
					end
					del(" blad", 0, 0, 0.03, op.b, op.h, 0.06, FARG[op.typ], Enum.Material.SmoothPlastic)
					local tj = 0.12
					del(" foder topp", 0, op.h, 0.04, op.b + 2 * tj, tj, 0.07, V, Enum.Material.SmoothPlastic)
					del(" foder V", -(op.b + tj) / 2, 0, 0.04, tj, op.h + tj, 0.07, V, Enum.Material.SmoothPlastic)
					del(" foder H", (op.b + tj) / 2, 0, 0.04, tj, op.h + tj, 0.07, V, Enum.Material.SmoothPlastic)
					if op.typ == "dorrvit" then
						for _, sd in ipairs({ -1, 1 }) do
							local g = del(" glas", sd * op.b * 0.24, op.h * 0.61, 0.06, op.b * 0.30, op.h * 0.22, 0.02, Color3.fromRGB(58, 74, 92), Enum.Material.Glass)
							g.Transparency = 0.3
						end
						del(" mittpost", 0, op.h * 0.04, 0.06, 0.05, op.h * 0.92, 0.05, V, Enum.Material.SmoothPlastic)
						del(" handtag", op.b * 0.07, 0.9, 0.08, 0.05, 0.30, 0.04, Color3.fromRGB(196, 199, 201), Enum.Material.Metal)
					else
						del(" handtag", op.b * 0.34, 0.97, 0.08, 0.05, 0.16, 0.05, Color3.fromRGB(196, 199, 201), Enum.Material.Metal)
					end
					local sk = del(" utrymningsskylt", 0, op.h + tj + 0.14, 0.05, 0.32, 0.16, 0.03, Color3.fromRGB(30, 154, 74), Enum.Material.Neon)
					sk.Transparency = 0.1
					del(" utrymningsskylt piktogram", 0, op.h + tj + 0.17, 0.07, 0.20, 0.10, 0.01, Color3.fromRGB(232, 245, 236), Enum.Material.SmoothPlastic)
				end
			end
		end
	end

	--[[ F02-B: det som stod framme på banan fanns bara i webben — hindren,
		konerna och uppsittningspallen (RIDHUSINNE.hinder/koner/pall, ur
		interiörfotona; lägena är ASSUMPTION). Nu samma tal här. ]]
	for i, h in ipairs(R.hinder or {}) do
		local bx, bz = o.x + R.bana.x + h.x, o.y + R.bana.y + h.y
		local bomFarg = if h.farg == "bla" then Color3.fromRGB(58, 110, 165) else Color3.fromRGB(192, 57, 43)
		for _, s in ipairs({ -1, 1 }) do
			--[[ #278: stödet är som bommen och konerna ett visuellt hinder.
				Med kollision på stod hästen still på fart 0 i trav när hennes
				kollisionsbox träffade ett stöd mitt på banan. ]]
			BK.box(model, base, "Hinderstöd " .. i .. (if s < 0 then " V" else " H"),
				bx + s * h.b / 2 - 0.05, 0, bz - 0.05, 0.10, 1.5, 0.10,
				Color3.fromRGB(240, 237, 230), Enum.Material.SmoothPlastic).CanCollide = false
		end
		local bom = BK.box(model, base, "Hinderbom " .. i,
			bx - h.b / 2, math.max(0.02, h.h), bz - 0.045, h.b, 0.09, 0.09,
			bomFarg, Enum.Material.SmoothPlastic)
		bom.CanCollide = false
		--[[ #264 INFRA-2B2: bara METADATA. Hindrets stabila id ur källdatan,
			så att serverns hinderregister hittar bommen efter bygget och
			speglingen. Läge, mått, material och kollision är oförändrade. ]]
		if h.id then bom:SetAttribute("HinderId", h.id) end
	end
	for i, k in ipairs(R.koner or {}) do
		BK.box(model, base, "Kon " .. i,
			o.x + R.bana.x + k[1] - 0.15, 0, o.y + R.bana.y + k[2] - 0.15, 0.30, 0.45, 0.30,
			Color3.fromRGB(232, 228, 218), Enum.Material.SmoothPlastic).CanCollide = false
	end
	if R.pall then
		BK.box(model, base, "Uppsittningspall",
			o.x + R.bana.x + R.pall.x - 0.45, 0, o.y + R.bana.y + R.pall.y - 0.5, 0.9, 0.57, 1.0,
			Color3.fromRGB(196, 168, 126), Enum.Material.Wood)
	end
	--[[ Lysrörsraderna längs hallen (RIDHUSINNE.lysror): VERIFIED att de
		finns och löper längs; delningen är ASSUMPTION. Delat tal nu. ]]
	if R.lysror then
		local ly = R.lysror
		local n = 0
		for _, andel in ipairs(ly.andelar) do
			local x = R.bredd * andel
			local y = 4
			while y < R.langd - 2 do
				n += 1
				BK.box(model, base, "Lysrör " .. n,
					o.x + x - ly.bredd / 2, R.tak - ly.underTak, o.y + y - ly.langd / 2, ly.bredd, 0.08, ly.langd,
					ly.farg, Enum.Material.Neon).CanCollide = false
				y += ly.delning
			end
		end
	end

	-- Inredningen ur G.inredning.ridhus (F02-B): speglarna, hinderupplaget på
	-- läktardäcket, skåpkorridorens skåp och stolar, entréns bänk.
	byggInredning(model, base, o, G.inredning and G.inredning.ridhus, "Inredning")
end

local model, base = BK.newBuilding("UBRF", Vector3.new(0, 0, 0), 0, {
	Referens = "references/SITEPLAN.md",
	Geometri = "roblox/buildings/UBRFKomplex.luau (genererad ur src/site.js)",
})

byggMark(model, base)
for _, b in ipairs(G.byggnader) do byggHus(model, base, b) end
byggStallInre(model, base)
byggRidhusInre(model, base)
byggDressyrBokstaver(model, base)
byggStallIdentitet(model, base)
byggRidhusIdentitet(model, base)
byggStaket(model, base)
byggMaster(model, base)
byggSkyltar(model, base)
if QA_MARKORER then byggDorrmarkorer(model, base) end
byggSpawn(model, base)

print(("OK UBRF byggd: %d byggnader, %d dörrar, %d boxrader, %d gångytor, %d objekt")
	:format(#G.byggnader, #G.dorrar, #G.stall.rader, #G.stall.gangytor,
		#model:GetDescendants()))

-- Ankomstvyn: stå på grusplanen vid de norra gavlarna och titta söderut mot
-- hästgången, samma vy som webbversionen verifieras mot. Husen ska läsa som
-- ETT komplex härifrån, inte som två fristående lador.
-- BK.cameraLike(base, 148, 130, 148, 106)

--[[ ══ EN ÖPPNING SKA VARA ÖPPEN ══════════════════════════════════════

	P0-6 ur Tobias andra Studio-test: "Gate/Öppna visas men spelaren kommer
	inte ut."

	Fasaden fick sina luckor i en tidigare rättelse, och grannens vägg i
	den ovanför. Kvar stod det som byggs INNANFÖR väggen och råkar löpa
	förbi en port: ridhusets `Övre långvägg` (1,45–4,60 m) och `Väggläkt`
	längs östra långsidan, och sargen runt banan. En port på 2,6 m med en
	vägg som börjar på 1,45 m innanför är ingen port.

	Det här passet river det som står I öppningen och bygger tillbaka det
	som står utanför. Det är alltså ingen ny öppning — öppningens läge,
	bredd och höjd kommer ur samma `b.oppningar` som resten, och bara den
	volym en människa måste passera genom frigörs.

	TRE GRÄNSER, för att passet inte ska bli ett trubbigt vapen:

	  1. bara TUNNA delar (högst 0,6 m tvärs väggen) — en vägg, en läkt,
	     en sarg. En läktare eller en möbel är tjockare och lämnas kvar;
	     att såga hål i läktaren för att en bakdörr ska gå att använda vore
	     att hitta på geometri.
	  2. bara inom 1,0 m från väggplanet, alltså där väggen står.
	  3. bara upp till öppningens egen höjd. Det som ligger över blir kvar
	     som överstycke.

	Delar som INTE kan frigöras inom de gränserna rapporteras, och
	`varldskoherens.spec` kräver att varje sådan öppning står i den
	deklarerade listan över icke-spelbara öppningar med ett skäl. En port
	man inte kan gå igenom får inte bära en prompt. ]]
do
	local TUNN, KLYV = 0.6, 1.0

	local function lada(d)
		local c, sz = d.CFrame.Position, d.Size
		return {
			x0 = (c.X - sz.X / 2) / M3, x1 = (c.X + sz.X / 2) / M3,
			y0 = (c.Y - sz.Y / 2) / M3, y1 = (c.Y + sz.Y / 2) / M3,
			z0 = (c.Z - sz.Z / 2) / M3, z1 = (c.Z + sz.Z / 2) / M3,
		}
	end

	local frigjorda, rivna = 0, 0
	for _, b in ipairs(G.byggnader) do
		for _, o in ipairs(b.oppningar or {}) do
			if garIgenom(o) then
				local x, z, along = GEO.oppningsHorn(b.rekt, o.sida, o.u, o.b)
				local a0 = if along == "X" then x else z
				local a1 = a0 + o.b
				local plan = if along == "X" then z else x
				local hojd = o.h

				local attRiva = {}
				for _, d in ipairs(model:GetDescendants()) do
					--[[ `d:IsA("BasePart")` och inte `d.CFrame` — se noten i
						`BuildKit.speglaModell`. Att läsa en egenskap klassen
						inte har KASTAR i Luau, och den här loopen går över
						ALLA descendants: skyltarnas `SurfaceGui` fällde hela
						världsbygget härifrån. ]]
					if d:IsA("BasePart") and d.CanCollide ~= false
						and d:GetAttribute("UBRFMark") == nil
						--[[ Dörrbladen själva rörs inte — varken de som bär
							prompt eller de som deklarerats som icke-passage.
							Bladet ÄR öppningen; att dela det vore att riva
							dörren för att komma igenom den. ]]
						and d:GetAttribute("Oppningstyp") == nil
						--[[ INREDNING SÅGAS ALDRIG. Står en soffa eller en
							växt i en dörröppning är det datan som är fel,
							inte möbeln som ska delas — och att flytta möbler
							för att lösa ett spelproblem är uttryckligen
							förbjudet. `varldskoherens.spec` fäller i stället
							öppningen, och då syns det. ]]
						and d:GetAttribute("Inredning") == nil
						and not string.find(d.Name, " grund", 1, true) then
						local l = lada(d)
						local tvarl = if along == "X" then l.z0 else l.x0
						local tvarh = if along == "X" then l.z1 else l.x1
						local langsl = if along == "X" then l.x0 else l.z0
						local langsh = if along == "X" then l.x1 else l.z1
						if (tvarh - tvarl) <= TUNN
							and tvarh > plan - KLYV and tvarl < plan + KLYV
							and langsh > a0 + 0.01 and langsl < a1 - 0.01
							and l.y0 < hojd - 0.01 and l.y1 > 0.01 then
							table.insert(attRiva, { d = d, l = l,
								langsl = langsl, langsh = langsh,
								tvarl = tvarl, tvarh = tvarh })
						end
					end
				end

				for _, t in ipairs(attRiva) do
					local d, l = t.d, t.l
					local farg, mtrl = d.Color, d.Material
					local namn = d.Name
					local function bit(nm, al, ah, y0, y1)
						if ah - al <= 0.001 or y1 - y0 <= 0.001 then return end
						if along == "X" then
							BK.box(model, base, nm, al, y0, t.tvarl,
								ah - al, y1 - y0, t.tvarh - t.tvarl, farg, mtrl)
						else
							BK.box(model, base, nm, t.tvarl, y0, al,
								t.tvarh - t.tvarl, y1 - y0, ah - al, farg, mtrl)
						end
						frigjorda += 1
					end
					bit(namn, t.langsl, math.min(t.langsh, a0), l.y0, l.y1)
					bit(namn, math.max(t.langsl, a1), t.langsh, l.y0, l.y1)
					--[[ Överstycket: det som låg ovanför öppningen blir kvar,
						och heter som överstycken gör i `vaggMedLuckor`. Ett
						överstycke är inte en bit av väggen — den som räknar
						väggsegment ska inte råka räkna med det. ]]
					if l.y1 > hojd then
						bit(namn .. " överstycke",
							math.max(t.langsl, a0), math.min(t.langsh, a1), hojd, l.y1)
					end
					d:Destroy()
					rivna += 1
				end
			end
		end
	end
	-- Listen följer den färdigskurna panelen. Samma överkant som i
	-- v3dRidhus (ridhus-inne-14 och -43), aldrig en bro över porten.
	local list = G.ridhus.sargYta.list
	for _, d in ipairs(model:GetDescendants()) do
		if d:IsA("BasePart") and d.Name:match("^Sarg ") then
			local f = lada(d)
			local w, djup = f.x1-f.x0, f.z1-f.z0
			if w > djup then djup = list.djup else w = list.djup end
			local p = BK.box(model, base, "Sarglist " .. d.Name:sub(6),
				(f.x0+f.x1-w)/2, f.y1+list.mitt-list.h/2, (f.z0+f.z1-djup)/2,
				w, list.h, djup, list.farg, Enum.Material.Wood)
			p.CanCollide, p.CanTouch, p.CanQuery, p.CastShadow = false, false, false, false
		end
	end
	print(("OK  Öppningarna frigjorda: %d delar delade till %d bitar")
		:format(rivna, frigjorda))
end

--[[ ══ VÄNDNINGEN ═══════════════════════════════════════════════════════

	Världen byggs i KARTANS koordinater (+x öster, +y norr) och vänds sedan
	EN gång till en högerhänt Y-upp-värld där norr är −Z. Se `BuildKit.
	speglaCF` för varför det måste vara en reflektion och inte en rotation,
	och varför den görs som ett efterpass i stället för en rad per ställe.

	Raden är hela rättelsen av P0:t "interiörerna är spegelvända" ur Tobias
	fysiska Studio-test. `roblox/tests/handighet.spec.luau` mäter utfallet
	mot `references/SITEPLAN.md`s ankomstvy. ]]
do
	local n = BK.speglaModell(model, G.djup)
	print(("OK  Världen vänd till högerhänt (norr = −Z): %d delar speglade")
		:format(n))
end

--[[ ══ RETURVÄRDET ═══════════════════════════════════════════════════════

	Den här filen är ett SKRIPT som körs för sin verkan, men i en place
	requiras den som ModuleScript — och en ModuleScript måste returnera
	exakt ett värde. Utan den här raden dog serverstarten med

	    Module code did not return exactly one value  -  Server - Horse:80

	EFTER att världen byggts färdigt (3314 objekt), vilket är det värsta
	läget: bygget syntes lyckat i Output men resten av servern startade
	aldrig, ingen dörr fick interaktion, och `CharacterAutoLoads` stod kvar
	på false — så spelaren fick en frusen himmel utan avatar.

	Paketet (`tools/studio-paket.py`) lindar därför in filen i en funktion,
	så att raden är laglig även där. ]]
return true

