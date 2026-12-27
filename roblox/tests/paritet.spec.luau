--!nostrict
--[[
	PARITET WEBB ↔ ROBLOX för ridkärnan (G02-A, issue #82).

	Kärnloop, hästlogik och centrala gameplayregler ska motsvara varandra på
	de två ytorna (CLAUDE.md, Paritetsregeln). Fram till nu har det bara
	varit en text. Den här specen gör det MÄTBART: den jämför Roblox
	Gaits/Telemetri mot webbens exporterade ridkanon
	(roblox/src/shared/HorseCore/RidKanon.luau, genererad ur src/model.js och
	src/riding/telemetri.js av tools/exportera-ridkanon.mjs).

	Två sorters påståenden:

	  A. MÅSTE STÄMMA. Normtempon, undre bandgränser, hysteres, trösklarnas
	     gemensamma del, gångartsordningens gemensamma del, telemetrins
	     fältnamn, härlednings-märkningen och övergångskontraktet.

	  B. KÄNDA AVVIKELSER. De skillnader som faktiskt finns i dag står
	     uppräknade med sitt värde. Specen kräver att de ser ut EXAKT så.
	     Det gör två saker: en NY avvikelse blir röd, och en avvikelse som
	     rättas tvingar fram en ändring här i stället för att glida förbi.

	     Att jämna ut en avvikelse ändrar ridkänslan och är ett
	     produktbeslut — specen dokumenterar, den harmoniserar inte.

	Kör: python3 roblox/tests/build.py roblox/tests/paritet.spec.luau
	     && luau roblox/tests/.build/paritet.luau
]]

local fails = 0
local function check(namn, ok, detalj)
	if ok then
		print(string.format("  OK   %s %s", namn, detalj or ""))
	else
		fails += 1
		print(string.format("  FEL  %s %s", namn, detalj or ""))
	end
end

--[[ ÖPPET PRODUKTBESLUT — inte ett godkännande.

     Senior review av #86, blocker A: en plattformsskillnad i kärnrörelsen
     får inte redovisas som ett grönt "förväntat" utfall. Den är inte
     paritet; den är en fråga som väntar på Tobias.

     `beslut` skiljer sig från `check` på två sätt. Raden skrivs som `PO`,
     aldrig `OK`, så ingen kan läsa registret som ett parity-pass. Och
     värdet KONTROLLERAS ändå: stämmer det inte längre har någon ändrat en
     feel-siffra i tysthet, och då blir raden FEL. Registret dokumenterar
     alltså skillnaden utan att sanktionera den, och skyddar samtidigt mot
     att den ändras utan beslut. ]]
local oppna, oppnaBlockerande = 0, 0
local function beslut(klass, namn, oforandrat, detalj)
	if not oforandrat then
		fails += 1
		print(string.format("  FEL  %s — VÄRDET HAR ÄNDRATS UTAN BESLUT %s", namn, detalj or ""))
		return
	end
	oppna += 1
	if klass == "BLOCKERAR" then oppnaBlockerande += 1 end
	print(string.format("  PO   [%s] %s %s", klass, namn, detalj or ""))
end

local function nara(a, b, eps)
	return math.abs(a - b) <= (eps or 1e-6)
end

local function sorterad(t)
	local ut = table.clone(t)
	table.sort(ut)
	return ut
end

local function samma(a, b)
	if #a ~= #b then return false end
	for i, v in a do if b[i] ~= v then return false end end
	return true
end

print("── PARITY PASS — det som MÅSTE stämma, och gör det ──────────")

--[[ 1. Gångartsordningen. Roblox har fyrsprånget som webben saknar, men de
     fyra första stegen måste vara samma stege — annars betyder ett
     "grannbyte" olika saker på de två ytorna. ]]
do
	local ok = true
	for i, webbnamn in RidKanon.ORDNING do
		if Gaits.ORDER[i] ~= RidKanon.MOTSVARIGHET[webbnamn] then ok = false end
	end
	check("gångartsordningen: webbens stege är ett prefix av Roblox",
		ok, string.format("(%s | +%d till på Roblox)",
			table.concat(Gaits.ORDER, " → "), #Gaits.ORDER - #RidKanon.ORDNING))
end

--[[ 2. Normtempona. Gate 01:s intrimmade siffror — skritt 1,45, trav 3,20,
     galopp 5,60. Driver de isär rider samma häst i olika takt på de två
     ytorna, vilket är precis vad paritetsregeln finns för. ]]
for _, webbnamn in RidKanon.ORDNING do
	local band, g = RidKanon.BAND[webbnamn], Gaits.get(RidKanon.MOTSVARIGHET[webbnamn])
	check(string.format("normtempo %s/%s", webbnamn, g.name),
		nara(band.norm, g.norm), string.format("(%.2f = %.2f m/s)", band.norm, g.norm))
end

--[[ 3. Undre bandgränserna. Den övre för galopp skiljer sig — se B nedan. ]]
for _, webbnamn in RidKanon.ORDNING do
	local band, g = RidKanon.BAND[webbnamn], Gaits.get(RidKanon.MOTSVARIGHET[webbnamn])
	check(string.format("undre bandgräns %s/%s", webbnamn, g.name),
		nara(band.min, g.min), string.format("(%.2f = %.2f m/s)", band.min, g.min))
end

--[[ 4. Hysteresen. Utan samma värde flimrar gångarten vid olika tempon. ]]
check("hysteresen är samma på båda ytorna",
	nara(RidKanon.HYSTERES, Gaits.HYSTERESIS),
	string.format("(%.2f = %.2f m/s)", RidKanon.HYSTERES, Gaits.HYSTERESIS))

--[[ 5. Trösklarna, mätta på BÅDA ytorna på samma sätt: fråga efter
     gångarten utan tidigare gångart (då gäller inte hysteresen) och se var
     svaret byter. Ingen tabell läses av — beteendet jämförs. ]]
do
	local ok, forsta = true, nil
	for _, rad in RidKanon.TROSKLAR do
		local strax_under = Gaits.forSpeed(rad.under - 0.001, nil)
		local precis_pa = Gaits.forSpeed(rad.under, nil)
		local vantad_over = RidKanon.MOTSVARIGHET[rad.gangart]
		if precis_pa ~= vantad_over or strax_under == vantad_over then
			ok = false
			forsta = forsta or string.format("%.2f gav %s, väntade %s", rad.under, precis_pa, vantad_over)
		end
	end
	check("trösklarna ligger på samma tempon (uppmätta, inte avskrivna)",
		ok, forsta or string.format("(%d trösklar)", #RidKanon.TROSKLAR))
end

--[[ 6. Styrningens tidskonstanter. Att lägga sig i en båge ska gå fortare
     än att räta upp sig ur den, och med SAMMA siffror på båda ytorna —
     det är den halvan av svängkänslan som inte får skilja sig. ]]
check("kurvaturens tidskonstant, lägga sig i bågen",
	nara(RidKanon.KAPPA_TAU_LAGG, Config.MOVEMENT.CurvatureTauPress),
	string.format("(%.2f = %.2f s)", RidKanon.KAPPA_TAU_LAGG, Config.MOVEMENT.CurvatureTauPress))
check("kurvaturens tidskonstant, räta upp sig ur bågen",
	nara(RidKanon.KAPPA_TAU_RATA, Config.MOVEMENT.CurvatureTauRelease),
	string.format("(%.2f = %.2f s)", RidKanon.KAPPA_TAU_RATA, Config.MOVEMENT.CurvatureTauRelease))

check("styrfiltret in i svängen är detsamma (#479)",
	nara(RidKanon.STYR_TAU_PRESS, Config.MOVEMENT.SteerTauPress),
	string.format("(%.2f = %.2f s)", RidKanon.STYR_TAU_PRESS, Config.MOVEMENT.SteerTauPress))
check("styrfiltret ut ur svängen är detsamma (#479)",
	nara(RidKanon.STYR_TAU_SLAPP, Config.MOVEMENT.SteerTauRelease),
	string.format("(%.2f = %.2f s)", RidKanon.STYR_TAU_SLAPP, Config.MOVEMENT.SteerTauRelease))

--[[ 6b. Svängfaktorn per gångart. Skritt och trav är porterade rakt av och
     måste stämma; galoppens skiljer sig och står under B. ]]
for _, webbnamn in { "halt", "skritt", "trav" } do
	local g = Gaits.get(RidKanon.MOTSVARIGHET[webbnamn])
	check(string.format("svängfaktor %s/%s", webbnamn, g.name),
		nara(RidKanon.SVANGFAKTOR[webbnamn], g.turn),
		string.format("(%.2f = %.2f)", RidKanon.SVANGFAKTOR[webbnamn], g.turn))
end

--[[ 5b. SAMMA HÖGSTA SPELBARA GÅNGART.

     Roblox har en gångart till i tabellen. Efter senior review
     2026-09-05 ska den inte gå att NÅ: webbens sista gångart och
     Roblox spelbara tak måste vara samma gångart. Att fyrsprånget
     finns kvar som data är kvar under KNOWN DIVERGENCES nedan — men
     som en datalucka, inte som en spelbar skillnad. ]]
do
	local webbSist = RidKanon.ORDNING[#RidKanon.ORDNING]
	local vantad = RidKanon.MOTSVARIGHET[webbSist]
	check("webbens sista gångart är Roblox högsta SPELBARA",
		Gaits.SPELBAR_TOPP == vantad,
		string.format("webb %s ⇒ %s, Roblox spelbara tak %s",
			webbSist, vantad, Gaits.SPELBAR_TOPP))
end

--[[ 6b2. TAKET PÅ HUR FORT BÅGEN FÅR ÄNDRAS (G02-A.1 P4).

     Tiden från rakt till full båge. Kurvaturens ändringstakt får inte
     överstiga gångartens kurvaturtak delat med den här tiden. Talet är
     härlett ur webbens mätningar och gäller båda ytorna oförändrat —
     det är samma rörelse som begränsas. ]]
check("tiden från rakt till full båge är samma på båda ytorna",
	nara(RidKanon.KAPPA_RAT_TID, Config.MOVEMENT.CurvatureRateTime),
	string.format("(%.2f = %.2f s)", RidKanon.KAPPA_RAT_TID, Config.MOVEMENT.CurvatureRateTime))

--[[ 6b3. ÖVERGÅNGSFÖRLOPPET — senior review 2026-09-05.

     Roblox drev förut tempot mot den nya gångartens norm med linjär
     approach(). Tabellerna hade paritet men KÄNSLAN hade det inte: ett
     byte tog olika lång tid och hade olika form på de två ytorna. Nu
     kör båda samma mjukstegskurva över samma längd.

     Här jämförs TALEN. Att de faktiskt ger samma uppmätta tid mäts i
     movement.spec, som kör förloppet och klockar det. ]]
do
	local T = Config.MOVEMENT.Transition
	local O = RidKanon.OVERGANG
	local par = {
		{ "skritt", O.upp.skritt, T.walk },
		{ "trav", O.upp.trav, T.trot },
		{ "galopp", O.upp.galopp, T.canter },
		{ "nedåt mjukt", O.nerMjuk, T.downSoft },
		{ "nedåt bestämt", O.nerHart, T.downFirm },
		{ "bytpunkt", O.bytpunkt, T.switchAt },
	}
	local varst, sam = 0, {}
	for _, rad in par do
		varst = math.max(varst, math.abs(rad[2] - rad[3]))
		table.insert(sam, string.format("%s %.2f/%.2f", rad[1], rad[2], rad[3]))
	end
	check("övergångsförloppets längder är samma tal på båda ytorna",
		varst < 1e-6, string.format("(största avvikelse %.4f) %s", varst, table.concat(sam, " ")))
end

--[[ 6c. VIKTEN PER GÅNGART (G02-A.1 P3). Två saker prövas, och de är
     olika sorters påstående:

     Det första är paritet: hur snabbt hon tar respektive släpper fart
     INOM en gångart, och hur trögt bågen följer styrningen, ska vara
     samma tal på webben som i Gaits.luau. Talen är Roblox egna; webben
     hade ingen egen uppsättning innan P3, och ska inte få en nu.

     Det andra är att skillnaden FINNS. Hela poängen med P3 är att en
     galopp inte accelererar som en skritt och inte lägger sig i bågen
     lika kvickt. Kollapsar någon tillbaka till en gemensam siffra —
     på endera ytan — är paritetskontrollen ovan fortfarande grön, för
     två lika platta tabeller är fortfarande lika. Därför krävs här
     uttryckligen att raderna skiljer sig åt. Det är den kontroll som
     blir röd om förbättringen tas bort. ]]
for _, webbnamn in RidKanon.ORDNING do
	local band, g = RidKanon.BAND[webbnamn], Gaits.get(RidKanon.MOTSVARIGHET[webbnamn])
	check(string.format("acceleration inom gångarten %s/%s", webbnamn, g.name),
		nara(band.upp, g.accel) and nara(band.ner, g.retard),
		string.format("(upp %.2f = %.2f, ner %.2f = %.2f m/s²)", band.upp, g.accel, band.ner, g.retard))
	check(string.format("styrningens tröghet %s/%s", webbnamn, g.name),
		nara(RidKanon.SVANGTAU[webbnamn], g.svangTau),
		string.format("(%.2f = %.2f)", RidKanon.SVANGTAU[webbnamn], g.svangTau))
end

do
	--[[ Halt är undantagen ur jämförelsen: den har inget eget tempoband att
	     accelerera inom, och dess siffror är stoppets, inte en gångarts. ]]
	local rorliga = { "skritt", "trav", "galopp" }
	local skildaUpp, skildaTau = false, false
	local u0 = RidKanon.BAND[rorliga[1]].upp
	local t0 = RidKanon.SVANGTAU[rorliga[1]]
	for _, webbnamn in rorliga do
		if not nara(RidKanon.BAND[webbnamn].upp, u0) then skildaUpp = true end
		if not nara(RidKanon.SVANGTAU[webbnamn], t0) then skildaTau = true end
	end
	check("gångarterna har OLIKA acceleration — inte en gemensam siffra",
		skildaUpp, string.format("(skritt %.2f, trav %.2f, galopp %.2f m/s²)",
			RidKanon.BAND.skritt.upp, RidKanon.BAND.trav.upp, RidKanon.BAND.galopp.upp))
	check("gångarterna har OLIKA styrtröghet — inte en gemensam siffra",
		skildaTau, string.format("(skritt %.2f, trav %.2f, galopp %.2f)",
			RidKanon.SVANGTAU.skritt, RidKanon.SVANGTAU.trav, RidKanon.SVANGTAU.galopp))

	--[[ Och riktningen, inte bara spridningen: galoppen ska lägga sig i
	     bågen TRÖGARE än skritten. Två olika tal i fel ordning vore en
	     regression som spridningskontrollen ovan inte ser. ]]
	check("galoppen lägger sig i bågen trögare än skritten",
		RidKanon.SVANGTAU.galopp > RidKanon.SVANGTAU.skritt,
		string.format("(galopp %.2f > skritt %.2f)", RidKanon.SVANGTAU.galopp, RidKanon.SVANGTAU.skritt))
end

--[[ 6d. KAMERAN ANDAS MED GÅNGARTEN — G02-A.1 P6.

     Här jämförs KVOTER, inte tal. Webbens boom är 4,05 m i skritt och
     Roblox 15 studs; absoluta kameratal ska inte vara lika, för
     rendering får vara plattformsspecifik enligt CLAUDE.md. Det man
     KÄNNER är däremot förhållandet: hur mycket längre bak, hur mycket
     högre och hur mycket vidare galoppen ligger jämfört med skritten.
     Det ska vara samma på båda ytorna, och det är vad som prövas.

     Webben hade ingen skillnad alls före P6 — samma boom i alla
     gångarter — medan Roblox haft Gaits.camera hela tiden. ]]
do
	local bas = RidKanon.MOTSVARIGHET.skritt
	local rBas = Gaits.get(bas).camera
	local wBas = RidKanon.KAMERA.skritt
	local varst, sam = 0, {}
	for _, webbnamn in RidKanon.ORDNING do
		local w = RidKanon.KAMERA[webbnamn]
		local r = Gaits.get(RidKanon.MOTSVARIGHET[webbnamn]).camera
		local kvW, kvR = w.bak / wBas.bak, r.dist / rBas.dist
		local hvW, hvR = w.hojd / wBas.hojd, r.height / rBas.height
		varst = math.max(varst, math.abs(kvW - kvR), math.abs(hvW - hvR))
		table.insert(sam, string.format("%s %.3f/%.3f", webbnamn, kvW, kvR))
	end
	check("kamerans avstånds- och höjdkvoter mot skritt är samma på båda ytorna",
		varst < 0.02, string.format("(största avvikelse %.4f) %s", varst, table.concat(sam, " ")))

	--[[ Och att synfältet vidgas i samma ordning. Webbens fov-tillägg är
	     radianer, Roblox grader — jämförs som riktning, inte som tal. ]]
	local wG = RidKanon.KAMERA.galopp.fov - RidKanon.KAMERA.skritt.fov
	local rG = Gaits.get(RidKanon.MOTSVARIGHET.galopp).camera.fov
		- Gaits.get(bas).camera.fov
	check("synfältet vidgas i galopp på båda ytorna",
		wG > 0 and rG > 0,
		string.format("(webb +%.3f rad, Roblox +%.0f°)", wG, rG))
end

--[[ 7. Telemetrins fältnamn. G02-B ska kunna läsa samma namn oavsett yta. ]]
check("telemetrins fältnamn är identiska",
	samma(sorterad(Telemetri.FALT), sorterad(RidKanon.TELEMETRI_FALT)),
	string.format("(%d fält)", #Telemetri.FALT))

check("samma fält är märkta som HÄRLEDDA, inte mätta",
	samma(sorterad(Telemetri.HARLEDDA), sorterad(RidKanon.HARLEDDA)),
	"(" .. table.concat(sorterad(Telemetri.HARLEDDA), ", ") .. ")")

--[[ 7. Övergångskontraktet. Samma dom på samma byte. ]]
do
	local fall = {
		{ "halt", "skritt", true }, { "skritt", "trav", true }, { "trav", "galopp", true },
		{ "galopp", "trav", true }, { "galopp", "halt", true }, { "trav", "halt", true },
		{ "halt", "trav", false }, { "halt", "galopp", false }, { "skritt", "galopp", false },
	}
	local ok, forsta = true, nil
	for _, f in fall do
		local fran, till, vantat = RidKanon.MOTSVARIGHET[f[1]], RidKanon.MOTSVARIGHET[f[2]], f[3]
		if Telemetri.lagligtByte(fran, till) ~= vantat then
			ok = false
			forsta = forsta or string.format("%s → %s", fran, till)
		end
	end
	check("övergångskontraktet dömer likadant som webbens",
		ok, forsta or string.format("(%d fall)", #fall))
end

--[[ 8. vridhastighet = kurvatur × tempo. Webbens formulering, och exakt
     det MovementController redan skriver in i loco.turnRate. ]]
do
	local ritt = Telemetri.sittUpp(Telemetri.nyRitt(), "bandit", "ridhus")
	local kurvatur = 0.1
	--[[ Fixturen bär också cue-fälten, som MovementController skriver när
	     begäran ändras (se `loco.cue` där). Utan dem skulle raden nedan
	     rapportera dem som hål trots att källan finns — och lärdomen från
	     blocker B var just att en konstruerad loco kan ljuga om vad
	     runtimen kan. Värdena är en häst mitt i en övergång: hon travar,
	     ryttaren har bett om galopp. ]]
	--[[ G02-B: locon bär nu också hästens svar, precis som en riktig
	     controller-frame gör. Fälten fylls här för att KONTRAKTET ska gå
	     att prova utan en rig; att en RIKTIG bildruta producerar dem
	     provas i movement.spec, som senior review av #86 krävde. ]]
	local loco = { gait = "trot", targetGait = "trot", beddGangart = "trot", speed = 3.2,
		turnRate = kurvatur * 3.2, phase = 0.25,
		cue = "framåt", cueTid = 1.0, tid = 1.4, overgangstid = 0.4, etableringstid = 0.7,
		balans = 0.9, energi = 0.8, svarstid = 0.15, svarTid = 1.2,
		mjukhet = 0.85, spanning = 0.12, fokus = 0.78,
		paradKvalitet = 0.7, paradTid = 1.1 }
	local tm = Telemetri.las(ritt, loco, kurvatur,
		Hjalper.semantik({ skankel = 0.6, tygel = 0.4, styrning = 0.3 }))
	check("vridhastighet = kurvatur × tempo",
		nara(tm.vridhastighet, tm.kurvatur * tm.fart),
		string.format("(%.3f rad/s vid r = %.1f m)", tm.vridhastighet, tm.svangradie))

	--[[ 9. Luckorna ska vara EXAKT de deklarerade. Ett nytt hål blir rött. ]]
	local hal = {}
	for _, namn in Telemetri.FALT do
		if tm[namn] == nil then table.insert(hal, namn) end
	end
	check("bara de deklarerade fälten saknar källa på Roblox",
		samma(sorterad(hal), sorterad(Telemetri.SAKNAS)),
		"(" .. table.concat(sorterad(hal), ", ") .. ")")

	--[[ 10. Uppsutten/avsutten som tillstånd, inte som scen. ]]
	local upp = ritt.uppsutten and ritt.hast == "bandit"
	Telemetri.sittAv(ritt)
	check("uppsittning/avsittning är ett tillstånd på Roblox också",
		upp and ritt.uppsutten == false and ritt.hast == nil,
		string.format("upp: %s → av: %s", tostring(upp), tostring(ritt.uppsutten)))

	--[[ 11. Glappräknaren fångar ett olagligt hopp. ]]
	local r2 = Telemetri.sittUpp(Telemetri.nyRitt(), "bandit", "ridhus")
	Telemetri.foljGangart(r2, "walk")
	Telemetri.foljGangart(r2, "trot")
	local lagligt = r2.glapp
	Telemetri.foljGangart(r2, "halt")
	Telemetri.foljGangart(r2, "canter")           -- halt → galopp: glapp
	check("glappräknaren fångar ett olagligt gångartshopp",
		lagligt == 0 and r2.glapp == 1,
		string.format("(lagliga: %d glapp, halt → canter: %d glapp)", lagligt, r2.glapp))
end

print("")
print("── KÄRNRÖRELSEN: PARITY PASS, och de luckor som återstår ────")
print("   PO-beslutet 2026-09-05 gjorde webbens Gate 01-baseline till kanon")
print("   och Roblox är harmoniserad mot den. De fyra skillnader som förut")
print("   blockerade produktacceptans är därmed borta — raderna nedan mäter")
print("   nu att värdena är LIKA, inte att de skiljer sig.")
print("")
print("   KNOWN DIVERGENCES står kvar som PO-rader. De är inte godkännanden")
print("   och inte paritet; de är kända luckor med känt hem. Ändras ett värde")
print("   utan beslut blir raden FEL.")
print("")

--[[ Varje rad: vad som skiljer, webbens värde, Roblox värde. Ändras något
     av dem blir raden röd och avvikelsen måste beskrivas om — eller,
     om den rättas, tas bort här. ]]

check("galoppens övre bandgräns är densamma",
	nara(RidKanon.BAND.galopp.max, Gaits.get("canter").max),
	string.format("(webb galopp ≤ %.2f, Roblox canter ≤ %.2f m/s)",
		RidKanon.BAND.galopp.max, Gaits.get("canter").max))

--[[ Fyrsprånget är sedan senior review 2026-09-05 en DATALUCKA och inte
     en spelbar skillnad: gångarten finns kvar i tabellen men ligger över
     Gaits.SPELBAR_TOPP och går inte att nå. Raden står kvar därför att
     datan finns, och för att den ska bli röd om någon öppnar gångarten
     igen utan beslut — men den beskriver inte längre något en spelare
     kan uppleva. Att den inte går att nå provas i movement.spec och
     ovan i 5b. ]]
beslut("LUCKA", "fyrsprånget finns som data på Roblox, men går inte att rida",
	#Gaits.ORDER == #RidKanon.ORDNING + 1 and Gaits.ORDER[5] == "gallop"
		and Gaits.SPELBAR_TOPP ~= "gallop",
	string.format("(Roblox %s %.2f–%.2f m/s i tabellen, spelbart tak %s)",
		Gaits.get("gallop").label, Gaits.get("gallop").min, Gaits.get("gallop").max,
		Gaits.SPELBAR_TOPP))

--[[ Cykellängden. Webbens värde är SPRANG.hast × steg vid neutral häst.
     Raden hävdade förut att avvikelsen SKA finnas — den var ett register
     över en öppen produktfråga. Efter PO-beslutet 2026-09-05 är webben
     kanon och Roblox harmoniserad mot den, så raden mäter nu det den
     heter: att de är lika. ]]
do
	local ok, rader = true, {}
	for _, par in { { "skritt", 3.50 }, { "trav", 3.50 }, { "galopp", 3.50 } } do
		local webbnamn, sprang = par[1], par[2]
		local webb = sprang * RidKanon.BAND[webbnamn].steg
		local rob = Gaits.cycleLength(RidKanon.MOTSVARIGHET[webbnamn])
		table.insert(rader, string.format("%s %.2f/%.2f", webbnamn, webb, rob))
		if not nara(webb, rob, 0.02) then ok = false end
	end
	check("cykellängden är densamma (webb/Roblox, meter)",
		ok, "(" .. table.concat(rader, ", ") .. ")")
end

--[[ Kurvaturtaket. Webben ger en snävare volt vid full styrning än Roblox.
     Skillnaden är inte kosmetisk: 0,42 mot 0,30 är 2,4 m mot 3,3 m radie i
     skritt. Uppmätt på webben i tools/ridtest.mjs — full styrning i trav
     ger en RIDD volt på 8,25 m diameter mot 1/κ = 4,12 m radie. ]]
check("kurvaturtaket vid full styrning är detsamma",
	nara(RidKanon.KAPPA_MAX, Config.MOVEMENT.CurvatureMax),
	string.format("(webb %.2f 1/m ⇒ %.1f m radie, Roblox %.2f ⇒ %.1f m, i skritt)",
		RidKanon.KAPPA_MAX, 1 / RidKanon.KAPPA_MAX,
		Config.MOVEMENT.CurvatureMax, 1 / Config.MOVEMENT.CurvatureMax))

check("galoppens svängfaktor är densamma",
	nara(RidKanon.SVANGFAKTOR.galopp, Gaits.get("canter").turn),
	string.format("(webb galopp %.2f, Roblox canter %.2f)",
		RidKanon.SVANGFAKTOR.galopp, Gaits.get("canter").turn))

--[[ HJÄLPERNAS SEMANTIK (G02-B punkt 1). Webben har fått ridningens ord
     ovanpå de fyra axlarna — innertygel, yttertygel, yttertygelstöd,
     böjsida, vikt och paraden som egen signal. Roblox har ännu inget
     hjälplager alls, och det är därför en LUCKA och inte en paritetsbrist.

     Vad som ändå MÅSTE stämma redan nu är att talen finns här och att de
     kommer ur webbens modul och inte ur en handskriven kopia. När Roblox
     bygger sina hjälper ska den läsa RidKanon.HJALP — annars föds två
     uppsättningar av samma översättning, vilket är precis det
     paritetsregeln finns för. ]]
do
	local kravda = { "INNER_BER", "YTTER_SLAPP", "STYR_FULLT", "STOD_KRAV",
		"TYGEL_NEUTRAL", "BOJ_TROSKEL", "PARAD_GOLV", "PARAD_DRIV", "PARAD_BAND",
		"PARAD_TROSKEL" }
	local saknas = {}
	for _, namn in kravda do
		if type(RidKanon.HJALP[namn]) ~= "number" then table.insert(saknas, namn) end
	end
	check("hjälpkanonen är exporterad till Roblox, inte avskriven",
		#saknas == 0 and RidKanon.HJALP.STOD_KRAV > 0 and RidKanon.HJALP.STYR_FULLT > 0,
		string.format("(%d konstanter, fullt styrutslag %.2f, böjningens tygelkrav %.2f)",
			#kravda, RidKanon.HJALP.STYR_FULLT, RidKanon.HJALP.STOD_KRAV))

	--[[ Varje härlett hjälpfält ska finnas i kontraktet. Ett härlett namn
	     som inte publiceras är en märkning av ingenting. ]]
	local iFalt = {}
	for _, namn in RidKanon.HJALP_FALT do iFalt[namn] = true end
	local foraldralosa = {}
	for _, namn in RidKanon.HJALP_HARLEDDA do
		if not iFalt[namn] then table.insert(foraldralosa, namn) end
	end
	check("varje härlett hjälpfält finns i hjälpkontraktet",
		#foraldralosa == 0,
		string.format("(%d fält, varav %d härledda)",
			#RidKanon.HJALP_FALT, #RidKanon.HJALP_HARLEDDA))

	--[[ Och att paraden ÄR ett eget fält. Det är hela punkt 1 i #83: en
	     halvhalt som bara syns som tre hjälper i rörelse går inte att
	     mäta och inte att lära ut. Faller den här raden har paraden
	     slutat vara en egen signal. ]]
	check("paraden är en egen signal i hjälpkontraktet, inte tre hjälper",
		iFalt.parad == true and iFalt.innerTygel == true and iFalt.ytterTygel == true,
		"(parad, innerTygel, ytterTygel)")
end

--[[ ══ FORMLERNA, INTE BARA KONSTANTERNA (G02-B punkt 4) ═══════════

     Att de två ytorna har samma tal i kanonen bevisar ingenting om att de
     RÄKNAR lika. RidKanon.PROV innehåller webbens egna svar på bestämda
     indata, räknade av src/riding/hjalper.js och src/riding/svar.js när
     exporten kördes. Här körs Roblox implementation på samma indata.

     Driver de två isär blir det rött — även om varenda konstant
     fortfarande stämmer. Det är den enda paritetskontroll som faktiskt
     provar paritet i beteende och inte i bokföring. ]]
do
	local P = RidKanon.PROV
	local EPS = 1e-5

	local varst, antal = 0, 0
	for _, rad in P.hjalper do
		local r = Hjalper.semantik(rad.in_)
		for namn, vantat in rad.ut do
			varst = math.max(varst, math.abs((r[namn] or 0) - vantat))
			antal += 1
		end
	end
	check("hjälpsemantiken räknar samma tal som webben",
		varst <= EPS, string.format("(%d jämförelser, största avvikelse %.2e)", antal, varst))

	varst, antal = 0, 0
	for _, rad in P.paradKvalitet do
		varst = math.max(varst, math.abs(Hjalper.paradKvalitet(rad.in_) - rad.ut))
		antal += 1
	end
	check("paradens kvalitet räknas lika på båda ytorna",
		varst <= EPS, string.format("(%d jämförelser, största avvikelse %.2e)", antal, varst))

	varst, antal = 0, 0
	for _, rad in P.svarstid do
		local h = { profil = rad.in_.profil }
		local t = Svar.svarstid(h, rad.in_.kanslighet, rad.in_.fokus, rad.in_.energi, rad.in_.klarhet)
		varst = math.max(varst, math.abs(t - rad.ut))
		antal += 1
	end
	check("svarstiden räknas lika på båda ytorna, profil för profil",
		varst <= EPS, string.format("(%d jämförelser, största avvikelse %.2e)", antal, varst))

	varst, antal = 0, 0
	for _, rad in P.balans do
		local b = Svar.balansMal({ profil = rad.in_.profil }, rad.in_.utbildning,
			rad.in_.bojkrav, rad.in_.ytterstod, rad.in_.fartkrav, rad.in_.iOvergang,
			0, rad.in_.sits)
		varst = math.max(varst, math.abs(b - rad.ut))
		antal += 1
	end
	--[[ Raderna räknas med spänning 0 på båda ytorna, så att just
	     sits- och yttertygeltermerna kan jämföras rent. Spänningens egen
	     verkan provas i sin egen rad nedan. ]]
	check("balansen räknas lika på båda ytorna, sitsdjup för sitsdjup",
		varst <= EPS, string.format("(%d jämförelser, största avvikelse %.2e)", antal, varst))

	--[[ SPÄNNINGEN OCH FOKUS (senior review #87, blocker 1). De två fanns
	     inte på Roblox och stod som luckor med G02-C som hem; reviewen
	     underkände det. Nu räknar båda ytorna dem med samma formler och
	     samma tal, och de här raderna är beviset. ]]
	varst, antal = 0, 0
	for _, rad in P.spanning do
		local hast = { kanslighet = rad.in_.kanslighet, forlatande = rad.in_.forlatande,
			skygghet = rad.in_.skygghet }
		--[[ Neutrala ingångar där Roblox saknar källa — namngivna, inte
		     gissade. Se HorseCore.Svar för vilka och varför. ]]
		local sp = Svar.spanningMal(
			{ skankel = rad.in_.skankel, tygel = rad.in_.tygel, sits = rad.in_.sits },
			hast, rad.in_.mjukhet, rad.in_.rang, rad.in_.gangart,
			{ stallro = 1, sadellage = 1, underlag = 1, dagsform = 0,
				utomhus = rad.in_.utomhus })
		varst = math.max(varst, math.abs(sp - rad.ut))
		antal += 1
	end
	check("spänningen räknas lika på båda ytorna",
		varst <= EPS, string.format("(%d jämförelser, största avvikelse %.2e)", antal, varst))

	varst, antal = 0, 0
	for _, rad in P.fokus do
		local f = Svar.fokusMal(rad.in_.mjukhet, rad.in_.spanning, rad.in_.utomhus,
			rad.in_.parad, { profil = rad.in_.profil })
		varst = math.max(varst, math.abs(f - rad.ut))
		antal += 1
	end
	check("fokus räknas lika på båda ytorna, profil för profil",
		varst <= EPS, string.format("(%d jämförelser, största avvikelse %.2e)", antal, varst))

	varst, antal = 0, 0
	for _, rad in P.infall do
		varst = math.max(varst, math.abs(Svar.infall(rad.in_.balans, rad.in_.bojkrav) - rad.ut))
		antal += 1
	end
	check("infallet räknas lika på båda ytorna",
		varst <= EPS, string.format("(%d jämförelser, största avvikelse %.2e)", antal, varst))

	varst, antal = 0, 0
	for _, rad in P.energiTakt do
		local t = Svar.energiTakt(rad.in_.gangart, 0, { profil = rad.in_.profil })
		varst = math.max(varst, math.abs(t - rad.ut))
		antal += 1
	end
	check("energitakten räknas lika på båda ytorna, gångart för gångart",
		varst <= EPS, string.format("(%d jämförelser, största avvikelse %.2e)", antal, varst))

	--[[ Och att hjälpkontraktet faktiskt fylls: varje fält i HJALP_FALT
	     ska antingen produceras av semantiken eller stå i Hjalper.SAKNAS.
	     Ett fält som varken finns eller är deklarerat är ett tyst hål. ]]
	local r = Hjalper.semantik({ skankel = 0.5, tygel = 0.4, styrning = 0.3, parad = 0.5 })
	local deklarerat = {}
	for _, namn in Hjalper.SAKNAS do deklarerat[namn] = true end
	local tysta = {}
	for _, namn in RidKanon.HJALP_FALT do
		if r[namn] == nil and not deklarerat[namn] then table.insert(tysta, namn) end
	end
	check("varje hjälpfält produceras eller är deklarerat som saknat",
		#tysta == 0, table.concat(tysta, ", "))
end

--[[ ══ KONTRAKTET G02-C LÄSER (G02-B punkt 5) ══════════════════════

     Ordern: telemetrin ska exponera BÅDE hjälpen och responsen. Att
     fälten finns räcker inte — en läsare måste kunna se vilka som är
     vad, annars får den gissa, och en gissning i ett kontrakt är en bugg
     som väntar.

     Provet är därför strukturellt och inte en uppräkning: varje
     svarsfält ska finnas i telemetrikontraktet, ingen hjälp ska stå som
     svar eller tvärtom, och båda ytorna ska dela samma indelning. ]]
do
	local iKontrakt = {}
	for _, namn in RidKanon.TELEMETRI_FALT do iKontrakt[namn] = true end

	local utanfor = {}
	for _, namn in RidKanon.SVAR_FALT do
		if not iKontrakt[namn] then table.insert(utanfor, namn) end
	end
	check("varje svarsfält finns i telemetrikontraktet",
		#utanfor == 0 and #RidKanon.SVAR_FALT >= 6,
		string.format("(%d svarsfält: %s)", #RidKanon.SVAR_FALT,
			table.concat(RidKanon.SVAR_FALT, ", ")))

	--[[ Och att de två listorna inte överlappar. Ett fält som är både
	     hjälp och svar betyder att någon av de två är felmärkt, och då
	     kan G02-C inte läsa "vad bad ryttaren om" mot "vad gjorde hon av
	     det" — vilket är hela poängen med indelningen. ]]
	local iSvar = {}
	for _, namn in RidKanon.SVAR_FALT do iSvar[namn] = true end
	local dubbla = {}
	for _, namn in RidKanon.HJALP_FALT do
		if iSvar[namn] then table.insert(dubbla, namn) end
	end
	check("hjälp och svar är två skilda listor, inte en med överlapp",
		#dubbla == 0, table.concat(dubbla, ", "))

	check("Roblox läser samma indelning som webben, inte en egen",
		Telemetri.SVAR_FALT == RidKanon.SVAR_FALT
			and Telemetri.HJALP_FALT == RidKanon.HJALP_FALT,
		string.format("(%d hjälpfält, %d svarsfält)",
			#Telemetri.HJALP_FALT, #Telemetri.SVAR_FALT))

	--[[ Varje svarsfält ska ha en källa på Roblox ELLER stå i
	     Telemetri.SAKNAS. Ett svarsfält som varken fylls eller är
	     deklarerat är ett tyst hål i just det kontrakt G02-C ska bygga
	     på, och det är den värsta sorten. ]]
	local deklarerat = {}
	for _, namn in Telemetri.SAKNAS do deklarerat[namn] = true end
	local r2 = Telemetri.sittUpp(Telemetri.nyRitt(), "bandit", "ridhus")
	local prov = Telemetri.las(r2, { gait = "trot", targetGait = "trot",
		beddGangart = "trot", speed = 3.2, turnRate = 0.3, phase = 0.2, tid = 2,
		balans = 0.9, energi = 0.8, svarstid = 0.15, svarTid = 1.8,
		mjukhet = 0.85, spanning = 0.12, fokus = 0.78,
		paradKvalitet = 0.7, paradTid = 1.7 }, 0.1,
		Hjalper.semantik({ skankel = 0.6, tygel = 0.4, styrning = 0.3 }))
	local tysta = {}
	for _, namn in RidKanon.SVAR_FALT do
		if prov[namn] == nil and not deklarerat[namn] then table.insert(tysta, namn) end
	end
	check("varje svarsfält fylls på Roblox eller är deklarerat som saknat",
		#tysta == 0, table.concat(tysta, ", "))
end

check("telemetrin har källa för varje fält på Roblox",
	#Telemetri.SAKNAS == 0,
	"(" .. table.concat(sorterad(Telemetri.SAKNAS), ", ") .. ")")

--[[ HÄSTENS SVAR (G02-B punkt 2). Samma sak som hjälperna: talen ska
     ligga här före implementationen så att Roblox läser dem i stället för
     att skriva av dem. Kontrollen är att kanonen är hel och rimlig — ett
     svarsband som inte går att spela igenom, eller en energitabell där
     galoppen kostar mindre än skritten, är ett fel oavsett vilken yta som
     kör den. ]]
do
	local S = RidKanon.SVAR
	check("svarstidens band är spelbart och rätt vänt",
		S.SVAR_MIN > 0 and S.SVAR_MAX > S.SVAR_MIN and S.SVAR_MAX <= 0.60,
		string.format("(%.2f–%.2f s)", S.SVAR_MIN, S.SVAR_MAX))
	check("en tydligare hjälp kan bara göra svaret snabbare, aldrig segare",
		S.SVAR_KLAR > 0,
		string.format("(samordningen drar av upp till %.2f s)", S.SVAR_KLAR))
	check("arbetet kostar mer ju högre gångart, och halten ger tillbaka",
		S.ENERGI_TAPP.galopp > S.ENERGI_TAPP.trav
			and S.ENERGI_TAPP.trav > S.ENERGI_TAPP.skritt
			and S.ENERGI_TAPP.halt == 0 and S.ENERGI_ATER.halt > 0,
		string.format("(skritt %.5f < trav %.5f < galopp %.5f per s, halt +%.5f)",
			S.ENERGI_TAPP.skritt, S.ENERGI_TAPP.trav, S.ENERGI_TAPP.galopp,
			S.ENERGI_ATER.halt))
	check("balansen faller fortare än den byggs",
		S.BALANS_TAU_NER < S.BALANS_TAU_UPP,
		string.format("(ned %.1f s, upp %.1f s)", S.BALANS_TAU_NER, S.BALANS_TAU_UPP))
	--[[ INFALL_MAX är den enda storhet i G02-B som flyttar hästen från
	     det ryttaren bad om. Taket ska vara litet nog att styrningen
	     fortfarande är styrning — kontroll först, enligt scope
	     guardrailen — och den här raden är vad som håller det så. ]]
	check("infallet är begränsat: hästen faller in, hon tar inte över styrningen",
		S.INFALL_MAX > 0 and S.INFALL_MAX <= 0.35,
		string.format("(högst %.0f %% snävare båge än bett, och 0 i balans)",
			S.INFALL_MAX * 100))
end

--[[ BETEENDEluckorna från runda 1 är STÄNGDA efter senior review av #87.
     Sitsen har en egen axel (Z/C och vänster avtryckare), och mjukhet,
     spänning och fokus räknas här med webbens formler. Kontrollen är
     därför den omvända: listorna ska vara TOMMA, och blir de det inte
     har ett hål öppnats igen.

     RADERNA SÄGER "STORHET" OCH INTE "LUCKA" sedan senior re-review av
     #87. Formuleringen "inga svarsluckor kvar" var för bred: den lät en
     tom SAKNAS gälla som att ingenting fattades, medan modellen kördes
     med nio contextingångar på sina neutrala element. Contextluckorna
     har en egen kontroll nedan, och den kräver att de är DEKLARERADE —
     inte att de är noll. ]]
check("varje HJÄLPSTORHET webben har räknas också på Roblox",
	#Hjalper.SAKNAS == 0, "(" .. table.concat(sorterad(Hjalper.SAKNAS), ", ") .. ")")
check("varje SVARSSTORHET webben har räknas också på Roblox",
	#Svar.SAKNAS == 0, "(" .. table.concat(sorterad(Svar.SAKNAS), ", ") .. ")")

--[[ ══ CONTEXTKÄLLORNA (senior re-review av #87, blocker 2) ═══════════
     "Om vissa externa contextkällor medvetet saknas på Roblox ska de
     deklareras separat och får inte samtidigt passera som `inga
     svarsluckor`."

     RidKanon.KONTEXT_KALLOR är MÄTT ur webbens stepRide, inte skriven.
     Varje källa ska ha antingen ett hem (Svar.KONTEXT_HAR) eller en
     deklarerad lucka (Svar.KONTEXT_SAKNAS). Kontrollen går åt BÅDA
     hållen: en ny webbkälla utan hem fäller den, och en deklarerad lucka
     som inte finns i webbens modell fäller den också — annars hade
     listan kunnat fyllas med namn för att se noggrann ut. ]]
do
	local har, saknas = {}, {}
	for _, n in Svar.KONTEXT_HAR do har[n] = true end
	for _, n in Svar.KONTEXT_SAKNAS do saknas[n] = true end

	local hemlosa, dubbla = {}, {}
	for _, n in RidKanon.KONTEXT_KALLOR do
		if not har[n] and not saknas[n] then table.insert(hemlosa, n) end
		if har[n] and saknas[n] then table.insert(dubbla, n) end
	end
	check("varje contextkälla webben läser har ett hem eller en deklarerad lucka",
		#hemlosa == 0, "(" .. table.concat(sorterad(hemlosa), ", ") .. ")")
	check("ingen källa står som både funnen och saknad",
		#dubbla == 0, "(" .. table.concat(sorterad(dubbla), ", ") .. ")")

	local uppfunna = {}
	local kanon = {}
	for _, n in RidKanon.KONTEXT_KALLOR do kanon[n] = true end
	for _, n in Svar.KONTEXT_HAR do
		if not kanon[n] then table.insert(uppfunna, n) end
	end
	for _, n in Svar.KONTEXT_SAKNAS do
		if not kanon[n] then table.insert(uppfunna, n) end
	end
	check("och ingen källa är uppfunnen: listorna håller sig till webbens modell",
		#uppfunna == 0, "(" .. table.concat(sorterad(uppfunna), ", ") .. ")")

	--[[ Att luckorna FINNS är en sanning om produkten, inte ett fel som
	     ska tystas. Raden står här för att den ska SYNAS i varje körning:
	     Roblox rider utan spö, stallro, underlag, humör och ryttarens
	     färdighetsprofil, och vad det är värt mäts i forberedelse-specens
	     cross-platform-scenario. ]]
	check("contextluckorna är deklarerade — och de är inte noll",
		#Svar.KONTEXT_SAKNAS > 0,
		string.format("(%d källor utan hem på Roblox: %s)", #Svar.KONTEXT_SAKNAS,
			table.concat(sorterad(Svar.KONTEXT_SAKNAS), ", ")))
end

--[[ ══ UTGÅNGSLÄGET (samma blockerare) ════════════════════════════════
     Webben startade en ritt på spänning 0,15 / energi 0,835 / mjukhet
     0,5, Roblox på 0 / 1 / 1. Talen är kanon nu; det här är raden som
     håller dem det. ]]
do
	local S = RidKanon.START
	check("utgångsläget är komplett i kanonen",
		S.SPANNING ~= nil and S.MJUKHET ~= nil and S.FOKUS ~= nil
			and S.BALANS ~= nil and S.RANG ~= nil and S.DAGSFORM ~= nil
			and S.SADELLAGE ~= nil and S.ENERGI_BAS ~= nil and S.ENERGI_DAG ~= nil,
		string.format("(spänning %.2f, mjukhet %.2f, fokus %.2f, balans %.2f, rang %.2f)",
			S.SPANNING, S.MJUKHET, S.FOKUS, S.BALANS, S.RANG))
	check("och Roblox startenergi räknas ur dagsformen, inte satt till 1",
		math.abs(Svar.startEnergi() - (S.ENERGI_BAS + S.ENERGI_DAG * S.DAGSFORM)) < 1e-9
			and Svar.startEnergi() < 1,
		string.format("(%.4f vid dagsform %.2f)", Svar.startEnergi(), S.DAGSFORM))
	--[[ Rangen växer av handen och rivs av spänningen — den låg låst på
	     0,5 hela ritten på Roblox, och spänningen läser den. ]]
	local stadig = Svar.rangSteg(0.5, 1.0, 0, 1)
	local skakig = Svar.rangSteg(0.5, 0.2, 0.5, 1)
	check("rangen växer av en stadig hand och rivs av spänning",
		stadig > 0.5 and skakig < 0.5,
		string.format("(stadig hand +%.4f/s · ostadig och spänd %.4f/s)",
			stadig - 0.5, skakig - 0.5))
end

--[[ ── G02-C: UGNETAS BEDÖMNINGSKONTRAKT ──────────────────────────
     Webben och Roblox ska bedöma en övning på samma dimensioner. Det
     som gör raden meningsfull är att den läser Roblox-modulen
     (HorseCore/Ugneta) mot den GENERERADE kanonen: ändrar webben sitt
     kontrakt utan att exporten körs om blir den här röd.

     PO-direktiv 2026-09-06 på #119: 20 m volt bedöms på linje + rytm +
     balans, övergångar på timing + mjukhet + hästens respons, och
     Ugneta får ge högst två observationer efter ett försök. ]]
do
	local volt = Ugneta.dimensionerFor("storvolt")
	local harAlla = function(lista: { string }, kravs: { string }): boolean
		for _, k in kravs do
			local hittad = false
			for _, v in lista do if v == k then hittad = true end end
			if not hittad then return false end
		end
		return true
	end
	check("20 m volt bedöms på linje + rytm + balans",
		#volt == 3 and harAlla(volt, { "linje", "rytm", "balans" }),
		"(" .. table.concat(volt, ", ") .. ")")

	for _, id in { "halt_skritt", "skritt_trav", "trav_skritt" } do
		local d = Ugneta.dimensionerFor(id)
		check(id .. " bedöms på timing + mjukhet + hästens respons",
			#d == 3 and harAlla(d, { "timing", "mjukhet", "respons" }),
			"(" .. table.concat(d, ", ") .. ")")
	end

	check("taket är två observationer efter ett försök",
		Ugneta.MAX_OBSERVATIONER == 2,
		string.format("(%d)", Ugneta.MAX_OBSERVATIONER))

	--[[ Och kontraktet ska faktiskt STYRA utfallet, inte bara stå i en
	     tabell: två observationer ut, och förbättringen först. ]]
	local fore = { linje = 0.40, rytm = 0.50, balans = 0.60 }
	local nu = { linje = 0.62, rytm = 0.52, balans = 0.45 }
	local obs = Ugneta.observationer("storvolt", nu, fore)
	check("försök 2 ger högst två observationer, förbättringen först",
		#obs <= 2 and #obs == 2 and obs[1].dim == "linje" and obs[1].sort == "battre",
		string.format("(%d st, först %s/%s)", #obs, obs[1] and obs[1].dim or "-",
			obs[1] and obs[1].sort or "-"))

	local forsta = Ugneta.observationer("storvolt", nu, nil)
	check("försök 1 ger en bra och en att förbättra",
		#forsta == 2 and forsta[1].sort == "bra" and forsta[2].sort == "forbattra",
		string.format("(%s/%s, %s/%s)", forsta[1] and forsta[1].dim or "-",
			forsta[1] and forsta[1].sort or "-",
			forsta[2] and forsta[2].dim or "-", forsta[2] and forsta[2].sort or "-"))
end

print("")
if oppna > 0 then
	print(string.format("%d kända luckor, varav %d BLOCKERAR produktacceptans av G02-A.",
		oppna, oppnaBlockerande))
	if oppnaBlockerande == 0 then
		print("KÄRNRÖRELSEN HAR PARITET: kurvaturtak, galoppens band och svängfaktor")
		print("och cykellängderna är samma tal på båda ytorna efter PO-beslutet.")
		print("Luckorna ovan ligger utanför kärnrörelsen och har känt hem — se")
		print("docs/G02-A-RIDKARNAN.md. De ger inte i sig produktacceptans.")
	else
		print("Paritetsspecen kan inte ge PARITY PASS för kärnrörelsen medan de står öppna.")
		print("Att jämna ut dem ändrar ridkänslan och är Tobias beslut — se docs/G02-A-RIDKARNAN.md.")
	end
	print("")
end
if fails > 0 then
	print(string.format("%d mätning(ar) föll.", fails))
else
	print("Alla mätningar gick igenom.")
end
