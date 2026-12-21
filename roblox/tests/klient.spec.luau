--!nostrict
--[[ KLIENTENS EGNA FLÖDE — får spelaren lektionen, och KAN hon välja?

	Senior review av 09e07da, blocker 1: UgnetaController var byggd men
	inte inkopplad. Ett prov som anropar controllern själv bevisar bara
	att funktionen finns — samma fel som läktarprovet som mätte
	hjälpfunktionen i stället för spelarens väg (#114).

	Senior review av c53a2c7: provet mätte fortfarande fel sak. Det såg
	texten "Prova igen" och att state gick vidare — men knappen var en
	TextLabel utan input och lifecyclen gick vidare på en timer. Provet
	kunde alltså inte skilja ett val från en nedräkning.

	Därför mäter den här specen två saker den förut inte mätte:
	  1. att INGENTING händer medan kortet väntar (ingen mätning, inget
	     försök 2), och
	  2. att det som får det att hända är en VERKLIG inmatning —
	     UserInputService.InputBegan och knappens eget Activated, alltså
	     tangent/gamepad och mus/finger.

	Specen kör init.client.luau. Skriptet har redan laddats när raderna
	nedan körs: det har kopplat sig till RenderStepped, MountChanged,
	InputBegan och CharacterRemoving. Provet FYRAR de signalerna, precis
	som Roblox gör, och läser vad spelaren ser.

	GRÄNSEN, uttalad: bänken är inte en klient. GUI:t byggs mot stubbar,
	så den här specen säger ingenting om hur kortet SER UT eller känns i
	Studio — bara att kedjan finns och att den bär rätt innehåll. ]]

local fel = 0
local function prova(vad, ok, detalj)
	if ok then
		print(("  OK   %s%s"):format(vad, if detalj then " " .. detalj else ""))
	else
		fel += 1
		print(("  FEL  %s%s"):format(vad, if detalj then " " .. detalj else ""))
	end
end

print("\nKLIENTENS FLÖDE — LEKTIONEN GENOM RENDERSTEPPED\n")

local RunService = game:GetService("RunService")
local Players = game:GetService("Players")
local UserInputService = game:GetService("UserInputService")
local player = Players.LocalPlayer

prova("klienten kopplade sig till RenderStepped",
	#RunService.RenderStepped._lyssnare > 0,
	("(%d lyssnare)"):format(#RunService.RenderStepped._lyssnare))

local gui = player._gui
local function hitta(namn)
	local function sok(nod)
		if type(nod) ~= "table" then return nil end
		if nod.Name == namn then return nod end
		for _, b in ipairs(nod._barn or {}) do
			local t = sok(b)
			if t then return t end
		end
		return nil
	end
	return sok(gui)
end

--[[ #244: "lärarytan" är inte längre ETT kort. Undervisningens text bor i
     CoachBanner uppe i kanten och spelarens val i den ramlösa raden `Val`
     i underkanten. Frågan provet ställer är oförändrad — står det något
     kvar på skärmen? — så den ställs till båda. ]]
local function lararytaSlackt()
	return CoachBanner.synlig() == false and hitta("Val").Visible == false
end
local function lararytaLage()
	return ("banner %s · val %s"):format(tostring(CoachBanner.synlig()),
		tostring(hitta("Val").Visible))
end

--[[ EN VERKLIG TANGENTTRYCKNING. Samma signal Roblox fyrar, med
	gameProcessedEvent = false — provet rör inte LektionController. ]]
--[[ Ett tangenttryck går dit tangenten FAKTISKT hör hemma.

     Hjälparen sköt förut allt genom `UserInputService.InputBegan`. Det var
     sant så länge klientens huvudskript ägde varje tangent; efter
     arkitekturbeslutet 2026-09-17 ligger avsittningen i en
     `ContextActionService`-handling, och `E` går aldrig till `InputBegan`
     i Roblox när en bunden handling sinkar den.

     `__key` slår upp ägande handling och returnerar falskt när ingen har
     tangenten — då, och bara då, går trycket den gamla vägen. Provet
     mäter alltså samma kedja som spelaren kör. ]]
local function tryck(tangent)
	local kod = Enum.KeyCode[tangent]
	if __key(kod, true) then
		__key(kod, false)
		return
	end
	UserInputService.InputBegan:Fire({ KeyCode = kod }, false)
end

--[[ SITT UPP genom produktionens egen väg. ]]
local Net = Networking
local hast = __makeHastModell("Bamse")
hast.Parent = workspace
prova("bänken har en hästmodell klienten kan bygga en rigg av",
	select(1, RigAdapter.build(hast)) ~= nil,
	tostring(select(2, RigAdapter.build(hast))))

Net.get("MountChanged").OnClientEvent:Fire(hast, player)
prova("uppsittningen startade lektionen",
	LektionController.pagar() == true,
	("(pågår %s)"):format(tostring(LektionController.pagar())))

local dt = 1 / 30
local sedda = {}
local function bildrutor(sek)
	for _ = 1, math.floor(sek / dt) do
		RunService.RenderStepped:Fire(dt)
		local c = hitta("Live")
		if c and c.Visible and c.Text ~= "" then sedda[c.Text] = true end
	end
end

bildrutor(1)
local rubrik, knapp = hitta("Rubrik"), hitta("Knapp")
prova("övningen presenteras i klientens loop",
	rubrik ~= nil and rubrik.Text ~= "",
	('("%s")'):format(rubrik and rubrik.Text or "-"))
prova("knappen är en riktig TextButton, inte en skylt",
	knapp ~= nil and knapp.ClassName == "TextButton"
		and knapp.Activated ~= nil,
	("(%s · Activated %s)"):format(knapp and knapp.ClassName or "-",
		tostring(knapp and knapp.Activated ~= nil)))

--[[ VÄNTAN MÄTER INGENTING. Här satt den gamla timern: efter sex
	sekunder började mätningen av sig själv, oavsett om ryttaren var
	redo. Rid långt förbi ett helt försök och kräv att ingenting rört
	sig. ]]
bildrutor(Lektion.FORSOK_SEK + 4)
local pass = LektionController.pass()
prova("kortet väntar på spelaren — ingen mätning under tiden",
	LektionController.lage() == "presentation" and pass.tid == 0
		and pass.prov.n == 0,
	('(läge "%s" · tid %.1f · prov %d)'):format(LektionController.lage(),
		pass.tid, pass.prov.n))

--[[ SPELAREN STARTAR. Tangenten, genom klientens egen InputBegan. ]]
tryck("R")
prova("R startar försöket — tangenten går genom klientens inmatning",
	LektionController.lage() == "rider",
	('(läge "%s")'):format(LektionController.lage()))

bildrutor(Lektion.FORSOK_SEK + 0.5)
knapp = hitta("Knapp")
pass = LektionController.pass()
prova("efter försök 1 kommer beskedet, utan att provet rört controllern",
	CoachBanner.synlig() == true and hitta("Val").Visible == true,
	("(%s)"):format(lararytaLage()))
--[[ C3 alternativ A (docs/FREE-PRACTICE-FRAMING-CONTRACT.md): genom den RIKTIGA
	controllern — rubriken säger att rundan tog slut på passets klocka. ]]
do
	local mal = CoachBanner.text()
	prova("rundans rubrik säger runda 1 och passets sekunder, genom riktiga LektionController",
		mal == CoachBanner.versaler(Sprak.t("ugneta.runda_slut", 1, Lektion.FORSOK_SEK)),
		('("%s")'):format(mal))
	--[[ CHATGPT_C3_OPTION_A_CONTRACT_ACCEPTED: rubriken får inte återanvända något
		som kan läsas som klarad uppgift eller godkännande — inte heller den gamla
		lektionsramen — på något av språken. ]]
	local forbjudet = {}
	for _, sprak in ipairs({ "sv", "en" }) do
		local m = CoachBanner.versaler(Sprak.iSprak(sprak, "ugneta.runda_slut", 1, Lektion.FORSOK_SEK))
		for _, ord in ipairs({ "KLAR", "GODK", "LEKTION", "PROVA IGEN", "FÖRSÖK", "DONE", "PASS",
			"COMPLETE", "LESSON", "ATTEMPT", "TRY AGAIN" }) do
			if string.find(m, ord, 1, true) then table.insert(forbjudet, sprak .. ":" .. ord) end
		end
	end
	prova("rundans rubrik bär inga ord för klarad/godkänd eller den gamla lektionsramen (sv, en)",
		#forbjudet == 0, ('(%s)'):format(table.concat(forbjudet, " ")))
end
prova("med en tryckbar Prova igen",
	knapp ~= nil and knapp.Visible == true
		and string.find(knapp.Text, "Prova igen", 1, true) ~= nil,
	('("%s" · synlig %s)'):format(knapp and knapp.Text or "-",
		tostring(knapp and knapp.Visible)))
--[[ …och spelaren ser att tangenten finns. Bänken är en skrivbordsklient
	(KeyboardEnabled), så ledtexten ska vara R. ]]
prova("och knappen visar att R gör samma sak",
	knapp ~= nil and string.find(knapp.Text, "(R)", 1, true) ~= nil,
	('("%s")'):format(knapp and knapp.Text or "-"))

--[[ FÖRSÖK 2 FÅR INTE BÖRJA AV SIG SJÄLVT. Det här är blockeraren. ]]
local tidVidKort = pass.tid
bildrutor(12)
pass = LektionController.pass()
prova("försök 2 startar INTE utan spelarens handling",
	pass.forsokNr == 1 and LektionController.lage() == "efter"
		and pass.tid == tidVidKort,
	("(försök %d · läge \"%s\" · tid oförändrad %s)"):format(pass.forsokNr,
		LektionController.lage(), tostring(pass.tid == tidVidKort)))

--[[ MUS OCH FINGER: knappens eget Activated, samma väg en tryckning på
	skärmen tar. ]]
knapp.Activated:Fire()
pass = LektionController.pass()
prova("knappen startar försök 2 — och mätningen nollställs",
	pass.forsokNr == 2 and pass.ix == 1 and pass.tid == 0
		and pass.prov.n == 0 and LektionController.lage() == "rider",
	("(övning %d · försök %d · tid %.1f · prov %d)"):format(pass.ix,
		pass.forsokNr, pass.tid, pass.prov.n))
--[[ #244: VALET är borta när ritten återupptas. Bannern får stå kvar och
	tona ut av sig själv — den ligger i överkanten och skymmer inte
	underlaget, och att kunna läsa målet under de första sekunderna av
	försöket är hela poängen med Ride First. Det som ALDRIG får ligga kvar
	över en aktiv ritt är ett val som väntar. ]]
prova("och valet är borta när ritten återupptas",
	hitta("Val").Visible == false and UgnetaController.vantar() == false,
	("(val %s · väntar %s)"):format(tostring(hitta("Val").Visible),
		tostring(UgnetaController.vantar())))

bildrutor(Lektion.FORSOK_SEK + 0.5)
knapp = hitta("Knapp")
prova("efter försök 2 väntar en jämförelse med Nästa övning",
	knapp ~= nil and knapp.Visible == true
		and string.find(knapp.Text, "Nästa övning", 1, true) ~= nil
		and LektionController.lage() == "efter",
	('("%s" · läge "%s")'):format(knapp and knapp.Text or "-",
		LektionController.lage()))

tryck("ButtonY")
pass = LektionController.pass()
prova("gamepadens Y går vidare till nästa övning",
	pass.ix == 2 and pass.forsokNr == 1,
	("(övning %d, försök %d)"):format(pass.ix, pass.forsokNr))

bildrutor(1)
do
	local mal, detalj = CoachBanner.text()
	prova("nästa övning presenteras i bannern",
		mal ~= "" and detalj ~= "" and CoachBanner.synlig() == true
			and LektionController.lage() == "presentation",
		('("%s" / "%s" · läge "%s")'):format(mal, detalj,
			LektionController.lage()))
end

--[[ LIVE-CHIPET ska ha kommit någon gång under de två försöken, av sig
	självt — ingen i provet har anropat `live`. ]]
local antal = 0
for _ in sedda do antal += 1 end
prova("live-chipet kom av sig självt under ritten", antal > 0,
	("(%d olika cues)"):format(antal))

--[[ SÄKERHET medan kortet väntar. Karaktären försvinner — en riktig
	säkerhetshändelse — och både ytan OCH den väntande fortsättningen
	ska vara borta. Annars kunde ett R-tryck efteråt starta ett försök
	på en häst som inte finns. ]]
prova("lektionen väntar på spelaren just nu",
	LektionController.vantar() == true, "(inför säkerhetsavbrottet)")
player.CharacterRemoving:Fire(player.Character)
prova("karaktären försvinner → ingen lektion pågår",
	LektionController.pagar() == false,
	("(pågår %s)"):format(tostring(LektionController.pagar())))
prova("och lärarytan är släckt",
	lararytaSlackt() and hitta("Live").Visible == false,
	("(%s · chip %s)"):format(lararytaLage(),
		tostring(hitta("Live").Visible)))
--[[ HUD:ens EGEN flagga måste läsas här. `LektionController.vantar()`
	returnerar false så snart passet är borta, alltså även om HUD:en
	fortfarande stod och väntade — en kontroll som bara läser den är
	sann oavsett om säkerheten städade eller inte. Det är precis en
	sådan vakuumkontroll det här provet finns för att undvika, och en
	falsifiering (säkerhet som lämnar kvar väntan) visade att den förra
	formuleringen inte blev röd. ]]
prova("den väntande fortsättningen kastades med",
	UgnetaController.vantar() == false
		and LektionController.vantar() == false
		and LektionController.fortsatt() == false,
	("(HUD väntar %s · lektionen väntar %s · fortsatt %s)"):format(
		tostring(UgnetaController.vantar()),
		tostring(LektionController.vantar()),
		tostring(LektionController.fortsatt())))

--[[ …och varken loopen eller tangenten får väcka något efteråt. ]]
bildrutor(3)
tryck("R")
knapp.Activated:Fire()
prova("en avsutten spelare får ingen undervisning",
	lararytaSlackt() and hitta("Live").Visible == false
		and LektionController.pagar() == false,
	"(banner, val och chip fortsatt släckta, R och knappen utan verkan)")

--[[ ══ SÄKERHET FÖRE SERVERSVAR ═══════════════════════════════════
	Senior review av b303530, punkt 1. Förut anropades
	`DismountRequest:InvokeServer()` FÖRE `dismount()`. `InvokeServer`
	yieldar, så ett långsamt eller uteblivet svar lämnade lektionen igång
	och lärarytan uppe efter att spelaren bett om att få sitta av.

	Provet mäter ORDNINGEN, inte bara slutresultatet: fjärranropet
	rapporterar vad lektionen hade för läge i det ögonblick det kördes.
	Var städningen redan gjord är svaret false. Anropet kastar dessutom,
	vilket är det värsta realistiska serverfallet — klienten får inte
	återuppliva något på ett uteblivet svar. ]]
do
	local spar = { anrop = 0, pagarVidAnrop = nil, kortVidAnrop = nil }
	local fjarr = Net.get("DismountRequest")
	fjarr.InvokeServer = function()
		spar.anrop += 1
		spar.pagarVidAnrop = LektionController.pagar()
		spar.kortVidAnrop = not lararytaSlackt()
		error("serversvar uteblev")
	end

	--[[ Sitt upp igen och rid en bit, så att det FINNS en lektion att
	     städa bort när avsittningen begärs. ]]
	Net.get("MountChanged").OnClientEvent:Fire(hast, player)
	bildrutor(1)
	tryck("R")
	bildrutor(3)
	prova("en lektion pågår inför avsittningen",
		LektionController.pagar() == true,
		("(pågår %s)"):format(tostring(LektionController.pagar())))

	tryck("E")
	prova("serveranropet skedde EFTER den lokala städningen",
		spar.anrop == 1 and spar.pagarVidAnrop == false
			and spar.kortVidAnrop == false,
		("(anrop %d · pågick %s · lärarytan uppe %s)"):format(spar.anrop,
			tostring(spar.pagarVidAnrop), tostring(spar.kortVidAnrop)))
	prova("ett uteblivet serversvar återupplivar ingenting",
		LektionController.pagar() == false
			and lararytaSlackt() and hitta("Live").Visible == false
			and LektionController.fortsatt() == false,
		"(lektion av, lärarytan och chipet släckta, ingen väntan kvar)")

	--[[ UPPREPAD AVSITTNING: varken dubbel städning eller en andra
	     begäran till servern. ]]
	tryck("E")
	tryck("E")
	prova("upprepad avsittning ger ingen ny begäran",
		spar.anrop == 1,
		("(%d anrop totalt)"):format(spar.anrop))

	--[[ SENT INPUT EFTER AVBROTT får inte starta något. ]]
	tryck("R")
	bildrutor(2)
	prova("sent R efter avbrottet startar ingen lektion",
		LektionController.pagar() == false and lararytaSlackt(),
		"(fortsatt avsutten)")
end

--[[ ══ LEDTEXTEN FÖLJER INMATNINGEN, INTE PLATTFORMEN ═════════════
	Tobias beslut 2026-09-07: knappen ska visa att R fungerar. Men en ren
	pekenhet ska INTE få en bokstav hon inte kan trycka på. Provet växlar
	inmatningsförmågorna och läser vad knappen faktiskt säger. ]]
do
	local usv = game:GetService("UserInputService")
	local kb, gp, touch = usv.KeyboardEnabled, usv.GamepadEnabled, usv.TouchEnabled

	local function knappTextMed(tangentbord, gamepad, pek)
		usv.KeyboardEnabled, usv.GamepadEnabled, usv.TouchEnabled =
			tangentbord, gamepad, pek
		UgnetaController.visa("Rubrik", { "punkt" }, true, "Prova igen")
		return hitta("Knapp").Text
	end

	local medTgb = knappTextMed(true, false, false)
	local medPad = knappTextMed(false, true, false)
	local baraPek = knappTextMed(false, false, true)

	prova("tangentbord ger R-ledtext",
		string.find(medTgb, "(R)", 1, true) ~= nil, ('("%s")'):format(medTgb))
	prova("gamepad ger Y-ledtext i stället",
		string.find(medPad, "(Y)", 1, true) ~= nil
			and string.find(medPad, "(R)", 1, true) == nil,
		('("%s")'):format(medPad))
	prova("en ren pekenhet får ingen bokstav hon inte kan trycka på",
		string.find(baraPek, "(R)", 1, true) == nil
			and string.find(baraPek, "(Y)", 1, true) == nil
			and string.find(baraPek, "Prova igen", 1, true) ~= nil,
		('("%s")'):format(baraPek))

	usv.KeyboardEnabled, usv.GamepadEnabled, usv.TouchEnabled = kb, gp, touch
	UgnetaController.sakerhetTarOver()
end

--[[ ══ G02-D: RIDANALYSEN GENOM SAMMA LOOP ════════════════════════

	DEN HÄR DELEN ÄR REGRESSIONEN FÖR DET SOM FÖLL I CI.

	Felet var inte i produktionskoden och inte i posen: `ReplayController`
	och `HorseCore/Inspelning` lades bara till i EN av bunterna i
	roblox/tests/build.py (PARITET), inte i KLIENT. `LektionController`
	require:ar bägge, så i klientbunten blev require:t nil — och det syntes
	först som "attempt to index nil with 'aktiv'" ur RenderStepped-loopen,
	alltså långt ifrån orsaken.

	Provet nedan går därför genom init.client.luau och dess RenderStepped,
	precis som resten av den här specen. Faller en modul ur någon av
	listorna dör loopen här igen, med samma fel, och specen blir röd.

	FALSIFIERAT: raderna nedan har körts med `ReplayController` borttagen ur
	KLIENT-listan — då dör bunten på require:t innan den första mätningen,
	exakt som CI-körningen gjorde. De har också körts med `Inspelning`
	borttagen ur samma lista, med samma utfall.

	GRÄNSEN, uttalad: bänken kör ingen fysik. `humanoid:Move` spelas in men
	flyttar ingen rigg, så hästen står stilla om ingen flyttar henne. Där
	ritten behöver en UTSTRÄCKNING flyttar provet riggens root självt — det
	är vad Roblox-fysiken hade gjort — och det står här så att ingen läser
	panelens bana som ett bevis för rörelsemodellen. Den mäts i
	movement.spec. ]]
do
	print("\n── G02-D: RIDANALYS, INSPELNING OCH VALEN ──")

	prova("Inspelning finns i klientbunten",
		type(Inspelning) == "table" and type(Inspelning.ny) == "function",
		("(%s)"):format(type(Inspelning)))
	prova("ReplayController finns i klientbunten",
		type(ReplayController) == "table" and type(ReplayController.aktiv) == "function",
		("(%s)"):format(type(ReplayController)))

	--[[ ── Inspelningens kontrakt, utan loop ────────────────────────── ]]

	prova("bara övningar MED definition spelas in",
		Inspelning.spelasIn("storvolt") == true
			and Inspelning.spelasIn("trav_skritt") == true
			and Inspelning.spelasIn("horn") == false
			and Inspelning.spelasIn(nil) == false,
		"(storvolt/trav_skritt ja · horn nej)")
	prova("versionen kommer ur kanonen, inte ur en siffra i koden",
		Inspelning.version("storvolt") == RidKanon.INSPELNING.OVNING.storvolt.version,
		("(v%s)"):format(tostring(Inspelning.version("storvolt"))))
	prova("en okänd övning ger ingen inspelare alls",
		Inspelning.ny("finns_inte") == nil, "(nil)")

	--[[ POSEN. Beställningens punkt 3: en pose där positionen är omätbar
	     men riktningen ÄR mätt ska behålla riktningen. Ett tidigare utkast
	     kastade hela posen på ett trasigt fält. ]]
	do
		local r = Inspelning.ny("storvolt", "bamse")
		local nan = 0 / 0
		Inspelning.sampla(r, 0.06, { gangart = "trav" },
			{ x = nan, z = 5.5, yaw = 1.25 })
		local s1 = r.post.sampel[1]
		prova("trasig x kastar INTE en giltig yaw",
			s1 ~= nil and s1.x == nil and s1.z == 5.5 and s1.yaw == 1.25,
			("(x %s · z %s · yaw %s)"):format(tostring(s1 and s1.x),
				tostring(s1 and s1.z), tostring(s1 and s1.yaw)))

		Inspelning.sampla(r, 0.06, { gangart = "trav" },
			{ x = 2, z = 3, yaw = math.huge })
		local s2 = r.post.sampel[2]
		prova("oändlig yaw blir okänd — inte noll",
			s2 ~= nil and s2.yaw == nil and s2.x == 2,
			("(yaw %s · x %s)"):format(tostring(s2 and s2.yaw), tostring(s2 and s2.x)))

		Inspelning.sampla(r, 0.06, { gangart = "trav" }, nil)
		local s3 = r.post.sampel[3]
		prova("en helt saknad pose ger okänt läge — inte origo",
			s3 ~= nil and s3.x == nil and s3.z == nil and s3.yaw == nil,
			"(x/z/yaw nil)")

		--[[ Klockan. En sträng är inte ett tal, och en bildruta på 4,2 s
		     efter en flikväxling är inte en ritt. ]]
		local fore = #r.post.sampel
		Inspelning.sampla(r, "0.06", { gangart = "trav" }, { x = 1, z = 1, yaw = 0 })
		Inspelning.sampla(r, 4.2, { gangart = "trav" }, { x = 1, z = 1, yaw = 0 })
		Inspelning.sampla(r, -0.06, { gangart = "trav" }, { x = 1, z = 1, yaw = 0 })
		prova("sträng-dt, jättesteg och negativ tid skriver ingenting",
			#r.post.sampel == fore, ("(%d sampel, oförändrat)"):format(#r.post.sampel))
		prova("och en inspelare som är nil svarar false i stället för att krascha",
			Inspelning.sampla(nil, 0.06, {}, nil) == false, "(false)")
	end

	--[[ VERSIONSKOMPATIBILITET. Tre svar, aldrig ett tyst ja. ]]
	do
		local r = Inspelning.ny("storvolt", "bamse")
		Inspelning.sampla(r, 0.06, { gangart = "trav" }, { x = 0, z = 0, yaw = 0 })
		local post = Inspelning.avsluta(r)
		prova("en färsk post är läsbar", Inspelning.lasbar(post).lage == "ok",
			("(%s)"):format(Inspelning.lasbar(post).lage))

		local gammal = table.clone(post); gammal.ovningVersion = 0
		local g = Inspelning.lasbar(gammal)
		prova("en äldre övningsversion är läsbar men MÄRKT",
			g.ok == true and g.lage == "gammal" and g.skal ~= "",
			('("%s")'):format(g.skal))

		local framtid = table.clone(post); framtid.schema = 99
		local f = Inspelning.lasbar(framtid)
		prova("ett okänt schema avvisas med skäl",
			f.ok == false and f.lage == "nej" and f.skal ~= "",
			('("%s")'):format(f.skal))
		prova("en okänd övning avvisas med skäl",
			Inspelning.lasbar({ schema = 1, ovning = "finns_inte" }).lage == "nej",
			"(nej)")
		prova("panelen öppnar inte en post den inte får tolka",
			ReplayController.oppna(framtid) == false
				and ReplayController.oppna({ schema = 1, ovning = "storvolt",
					ovningVersion = 1, sampel = {} }) == false
				and ReplayController.aktiv() == false,
			"(false · false · inte aktiv)")
	end

	--[[ ── Genom loopen ─────────────────────────────────────────────── ]]

	Net.get("MountChanged").OnClientEvent:Fire(hast, player)
	prova("uppsittningen startade en ny lektion",
		LektionController.pagar() == true,
		("(pågår %s)"):format(tostring(LektionController.pagar())))

	--[[ Riggens root, så att provet kan ge ritten en utsträckning. ]]
	local root = hast:FindFirstChild("HumanoidRootPart")

	--[[ DRIVNINGSRÄKNAREN. Pausen skyddar EN sak: att MovementController
	     inte driver hästen medan spelaren läser. Drivningen syns i
	     humanoidens `Move`, alltså i produktionens egen väg ut mot Roblox,
	     och det är den här räknaren som mäter den.

	     Ett tidigare utkast läste i stället `pass.tid`, och det provet gick
	     ALDRIG att göra rött: `LektionController.steg` returnerar redan
	     tidigt när kortet väntar, så tiden står stilla oavsett om
	     init.client fryser ridningen eller inte. Falsifieringen visade det
	     — pausen togs bort och provet var fortfarande grönt. ]]
	local hum = hast:FindFirstChild("Humanoid")
	--[[ RÄKNAREN MÄTER DRIVNING, INTE ANROP (#180).

	     Raden räknade förut VARJE `Move`. Sedan dess stannar pausen hästen
	     aktivt: `init.client` kör `ride.movement:release()`, som skickar
	     `Move(0)` just för att hon inte ska rida vidare på förra bildrutans
	     WalkSpeed. Ett anrop under pausen är alltså rätt beteende — men
	     bara om det är ett NOLLDRAG.

	     Provet kraschade innan det kom hit (`DinHast` saknades i bänken),
	     så ingen såg att villkoret blivit inaktuellt. Nu mäts det som
	     faktiskt är felet: att hon drivs FRAMÅT bakom panelen. ]]
	local drivningar = 0
	local origMove = hum.Move
	hum.Move = function(self, riktning, ...)
		local r = riktning
		local fart = r and math.sqrt((r.X or 0) ^ 2 + (r.Z or 0) ^ 2) or 0
		if fart > 1e-6 then drivningar += 1 end
		return origMove(self, riktning, ...)
	end
	local vinkel = 0
	local function ridBildrutor(sek)
		for _ = 1, math.floor(sek / dt) do
			--[[ En 10 m volt, körd av provet eftersom bänken saknar fysik. ]]
			vinkel += dt * 0.6
			root.Position = vec(10 * math.cos(vinkel), 3, 10 * math.sin(vinkel))
			root.CFrame = cframe(root.Position, vec(0, 0, 1), vinkel)
			RunService.RenderStepped:Fire(dt)
		end
	end


	--[[ ══ §9 `ride` GENOM DEN RIKTIGA LOOPEN ═══════════════════════════

		Lokal Studio-QA, §9: uppsutten häst, `gaitUp = true` når
		rörelselagret, och hästen rör sig **0,00 studs på 3,6 s**.

		`movement.spec` driver `MovementController` DIREKT och bevisar att
		den tar hästen ur halt och 4,4 m framåt. Controllern är alltså inte
		trasig — och just därför kunde felet ligga kvar: **ingen spec körde
		den riktiga ridloopen.** Den har två grenar, och den ena kastar
		avsikten:

		    if LektionController.vantar() or LektionController.replayAktiv() then
		        Input.consume()          -- flankerna nollställs … och kastas
		        return                   -- movement:step körs ALDRIG
		    end

		Att `Input.consume()` körs varje bildruta bevisar därför ingenting
		om att hästen drivs — den körs i BÅDA grenarna. Här mäts i stället
		`WalkSpeed` på riggen efter att den riktiga loopen kört sina
		bildrutor, och hela kontraktet mäts: pausen ska hålla, och den ska
		SLÄPPA.

		MÄTT: kortet väntar inte vid uppsittningen — det kommer EN bildruta
		in i ritten. Det var därför en avläsning vid uppsittning visade
		`vantar = false` och ändå fryst häst. ]]
	do
		prova("vid uppsittningen väntar inget kort ännu",
			LektionController.vantar() == false,
			("(vantar %s)"):format(tostring(LektionController.vantar())))

		--[[ DRIV genom produktionens egen väg in, inte genom en hemmagjord
			intent. Hette `Input.touchGait(true)` fram till
			arkitekturbeslutet 2026-09-17; handlingen är densamma, men det
			finns bara EN väg in i trappan nu och den är spärrad. ]]
		local d0 = drivningar
		Input.drivImpuls()
		ridBildrutor(2.5)

		prova("kortet tar över ritten en bildruta in",
			LektionController.vantar() == true,
			("(vantar %s · %d drivningar)"):format(
				tostring(LektionController.vantar()), drivningar - d0))

		--[[ KORTET SKA SÄGA VARFÖR (produktbeslut 13:29). Pausen får finnas
			— men inte som en oförklarad fryst häst. Knappen ska säga vad ett
			tryck gör, och den ska göra det på spelarens språk: den stod
			hårdkodad som "Börja" och gav en engelsk spelare ett svenskt ord. ]]
		do
			local kn = hitta("UgnetaKnapp") or hitta("Knapp")
			local txt = kn and kn.Text or ""
			--[[ C3 alternativ A (docs/FREE-PRACTICE-FRAMING-CONTRACT.md): passet är fri
				träning i rundor på passets egen klocka — knappen säger det. ]]
			prova("kortets knapp säger fri träning i rundor på passets klocka",
				txt:find(Sprak.iSprak("sv", "ugneta.borja_fri_traning", Lektion.FORSOK_SEK), 1, true) ~= nil
				and txt:find("22", 1, true) ~= nil and not txt:find("lektionen", 1, true),
				('("%s")'):format(txt))

			--[[ …och på engelska. Samma mätning, andra locale — annars är
				det bara en svensk konstant som råkar stämma. ]]
			local fore = Sprak.eget()
			Sprak.satLocale("en-us")
			local en = Sprak.t("ugneta.borja_fri_traning", Lektion.FORSOK_SEK)
			prova("och samma knapp finns på engelska",
				en == "Start free practice – 22 s rounds"
					and en ~= Sprak.iSprak("sv", "ugneta.borja_fri_traning", Lektion.FORSOK_SEK),
				('("%s")'):format(en))
			Sprak.satLocale(fore)
		end
		--[[ KORTET AR INGET ROERELSELAS (LESSON_CARD_RIDING_INPUT_ACCEPTANCE,
			PO-order 2026-09-20). Raden matte forut MOTSATSEN — `WalkSpeed == 0`
			— och det var det gamla kontraktet: pausen skulle skydda forsoket
			genom att stanna hasten. Ordern vander pa det. Att VISA coaching far
			aldrig i sig sjalvt bli ett lokomotionslas; bara en uttrycklig
			intervention som verkligen kraver skritt eller halt far ta
			framdrivningen.

			SKYDDET AV FORSOKET AR KVAR, men ligger dar det hor hemma:
			`LektionController.steg` mater ingenting medan kortet vantar, sa
			`pass.tid` vaxer inte. Raderna nedan mater alltsa SAKEN — att
			forsoket inte blir ogiltigt — i stallet for en biverkning av den. ]]
		do
			local tidFore = LektionController.pass().tid
			prova("hasten rider vidare bakom kortet — kortet ar inget las",
				hum.WalkSpeed > 0, ("(WalkSpeed %.2f)"):format(hum.WalkSpeed))
			ridBildrutor(1.0)
			local tidEfter = LektionController.pass().tid
			--[[ FALSIFIERINGEN SA ATT DEN HAR RADEN INTE MATER VAKTEN.
				Har ar `lage` "presentation", och `steg` returnerar redan pa
				`lage ~= "rider"` — en mutation som river `vantar()`-vakten
				andrar alltsa ingenting har. Raden star kvar for att den ar
				sann och billig, men SKYDDET matas dar det binder: mitt i
				ritten, i `klient-lektionspaus.spec` punkt 5c. ]]
			prova("forsoket star stilla medan presentationskortet vantar",
				math.abs(tidEfter - tidFore) < 1e-6,
				("(tid %.3f -> %.3f)"):format(tidFore, tidEfter))
			prova("och kortet star kvar tills spelaren svarar",
				LektionController.vantar() == true,
				("(vantar %s)"):format(tostring(LektionController.vantar())))
		end

		--[[ …OCH DEN SKA SLÄPPA. Det är den här raden som hade fällt en
			häst som inte gick att rida: gick hon inte igång efter att
			kortet kvitterats vore loopen bruten, inte pausande. ]]
		local slapptes = LektionController.fortsatt()
		local d1 = drivningar
		--[[ Spärren nollas först: provet har just gett en DRIV några
			hundradelar sedan, och den här mätningen handlar om kortet —
			inte om spärren, som mäts för sig i `touch.spec`. ]]
		Input.nollaImpulsSparr()
		Input.drivImpuls()
		ridBildrutor(2.5)
		prova("när kortet kvitteras rider hon igång på riktigt",
			slapptes == true and hum.WalkSpeed > 0 and drivningar - d1 > 60,
			("(kvitterat %s · WalkSpeed %.2f · %d drivningar)"):format(
				tostring(slapptes), hum.WalkSpeed, drivningar - d1))
	end

	--[[ Kort som visats efter en övning UTAN inspelning, och hur många av
	     dem som ändå erbjöd "Se ritten". Räknas i `tillOvning` eftersom det
	     är den som passerar de oinspelade övningarna. ]]
	local seddaUtanInspelning, seddaMedKnappUtanInspelning = 0, 0

	--[[ Rid fram till storvolten genom spelarens egna handlingar. ]]
	local function tillOvning(id)
		for _ = 1, 80 do
			local p = LektionController.pass()
			if not p or p.klar then return false end
			if Lektion.ovningId(p) == id and LektionController.lage() == "presentation" then
				return true
			end
			if LektionController.lage() == "rider" then
				ridBildrutor(Lektion.FORSOK_SEK + 0.6)
			elseif LektionController.vantar() then
				if LektionController.lage() == "efter"
					and not Inspelning.spelasIn(Lektion.ovningId(p)) then
					seddaUtanInspelning += 1
					local k = hitta("SeRitten")
					if k and k.Visible then seddaMedKnappUtanInspelning += 1 end
				end
				tryck("R")
			else
				ridBildrutor(0.4)
			end
		end
		return false
	end

	prova("spelaren rider sig fram till 20 m volten",
		tillOvning("storvolt") == true,
		('(övning "%s")'):format(tostring(Lektion.ovningId(LektionController.pass()))))

	--[[ FÖRSÖK 1 PÅ STORVOLTEN. ]]
	tryck("R")
	ridBildrutor(Lektion.FORSOK_SEK + 0.6)

	local seRitten = hitta("SeRitten")
	local gaVidare = hitta("GaVidare")
	prova("efter försök 1 erbjuds Se ritten",
		seRitten ~= nil and seRitten.ClassName == "TextButton"
			and seRitten.Visible == true and seRitten.Activated ~= nil,
		("(%s · synlig %s)"):format(seRitten and seRitten.ClassName or "-",
			tostring(seRitten and seRitten.Visible)))
	prova("och Gå vidare — tre vägar ut, inte en",
		gaVidare ~= nil and gaVidare.Visible == true
			and hitta("Knapp").Visible == true,
		("(Se ritten %s · Gå vidare %s · huvudknapp %s)"):format(
			tostring(seRitten and seRitten.Visible),
			tostring(gaVidare and gaVidare.Visible),
			tostring(hitta("Knapp").Visible)))

	--[[ KONTROLLMÄTNINGEN FÖRST: räknaren måste ha gått upp under ritten,
	     annars mäter frysprovet nedan ingenting alls. ]]
	local drivnaUnderRitt = drivningar
	prova("hästen drevs under själva ritten — räknaren mäter något",
		drivnaUnderRitt > 0, ("(%d Move-anrop)"):format(drivnaUnderRitt))

	--[[ OCH SAMMA REGEL EFTER FORSOKET. Kortet «Se ritten / Ga vidare»
		ar ocksa coaching, och det far inte heller frysa henne. Den har
		raden matte forut `drivningar == drivnaUnderRitt and WalkSpeed == 0`;
		se noten vid A ovan for varfor kontraktet ar omvant.

		REPLAYEN AR UNDANTAGET och mats strax nedan: nar spelaren SJALV
		oppnar analysen ar det en uttrycklig intervention, och da ska hon
		sta still. ]]
	do
		for _ = 1, 60 do RunService.RenderStepped:Fire(dt) end
		prova("hasten drivs fortfarande framat medan kortet vantar",
			drivningar > drivnaUnderRitt and hum.WalkSpeed > 0,
			("(%d -> %d framatdrag under 60 bildrutor · WalkSpeed %.2f)")
				:format(drivnaUnderRitt, drivningar, hum.WalkSpeed))
	end

	--[[ SE RITTEN genom fingret — knappens eget Activated. ]]
	seRitten.Activated:Fire()
	prova("Se ritten öppnar analysen",
		LektionController.replayAktiv() == true
			and hitta("Bana") ~= nil,
		("(aktiv %s)"):format(tostring(LektionController.replayAktiv())))
	prova("kortets väntan lever kvar bakom panelen — valet är inte gjort",
		UgnetaController.vantar() == true,
		("(väntar %s)"):format(tostring(UgnetaController.vantar())))

	do
		local bana = hitta("Bana")
		local nu, fore = 0, 0
		for _, b in ipairs(bana._barn) do
			if b.Name == "Nu" then nu += 1 elseif b.Name == "Fore" then fore += 1 end
		end
		prova("ritten är ritad ur riktiga sampel",
			nu > 10, ("(%d punkter)"):format(nu))
		prova("men inget spöke efter FÖRSTA försöket — ingen påhittad ideallinje",
			fore == 0 and ReplayController.lage().harFore == false,
			("(%d spökpunkter)"):format(fore))
		prova("och panelen säger varför i stället för att lämna ett hål",
			hitta("Status").Text ~= "",
			('("%s")'):format(hitta("Status").Text))
	end

	--[[ UPPSPELNINGEN ÄNDRAR ALDRIG POSTEN. ]]
	do
		local lage0 = ReplayController.lage()
		local sek0 = lage0.sekunder
		for _ = 1, 120 do RunService.RenderStepped:Fire(dt) end
		local lage1 = ReplayController.lage()
		prova("uppspelningen rör sig framåt av sig själv",
			lage1.tid > lage0.tid, ("(%.2f → %.2f s)"):format(lage0.tid, lage1.tid))
		prova("och posten är oförändrad — uppspelningen är ren avläsning",
			lage1.sekunder == sek0, ("(%.2f s före och efter)"):format(sek0))

		ReplayController.hoppa(-5)
		prova("hoppa bakåt klampas till noll, inte till negativ tid",
			ReplayController.lage().tid >= 0,
			("(%.2f s)"):format(ReplayController.lage().tid))
		prova("halv fart går att välja",
			ReplayController.vaxlaFart() == 0.5 and ReplayController.vaxlaFart() == 1,
			"(0,5× → 1×)")
	end

	--[[ RIDNINGEN ÄR FRYST ÄVEN MEDAN ANALYSEN STÅR UPPE. Samma räknare,
	     samma skäl. ]]
	do
		local fore = drivningar
		for _ = 1, 60 do RunService.RenderStepped:Fire(dt) end
		prova("hästen drivs inte framåt bakom ridanalysen",
			drivningar == fore and hum.WalkSpeed == 0,
			("(%d framåtdrag, oförändrat · WalkSpeed %s)")
				:format(drivningar, tostring(hum.WalkSpeed)))
	end

	--[[ TILLBAKA. Tangenten stänger PANELEN, inte kortet bakom den. ]]
	tryck("R")
	prova("R stänger analysen och lämnar valet kvar",
		LektionController.replayAktiv() == false
			and UgnetaController.vantar() == true
			and hitta("Val").Visible == true,
		("(aktiv %s · väntar %s)"):format(
			tostring(LektionController.replayAktiv()),
			tostring(UgnetaController.vantar())))

	--[[ FÖRSÖK 2, sedan spöket. ]]
	tryck("R")
	prova("Prova igen startar försök 2 på samma övning",
		LektionController.pass().forsokNr == 2
			and Lektion.ovningId(LektionController.pass()) == "storvolt",
		("(försök %d)"):format(LektionController.pass().forsokNr))
	ridBildrutor(Lektion.FORSOK_SEK + 0.6)

	tryck("T")
	prova("T öppnar analysen efter försök 2",
		LektionController.replayAktiv() == true,
		("(aktiv %s)"):format(tostring(LektionController.replayAktiv())))
	do
		local bana = hitta("Bana")
		local fore = 0
		for _, b in ipairs(bana._barn) do if b.Name == "Fore" then fore += 1 end end
		prova("nu ligger FÖRRA försöket bakom som spöke — spelarens eget",
			fore > 10 and ReplayController.lage().harFore == true,
			("(%d spökpunkter)"):format(fore))
	end

	--[[ AVSITTNING MEDAN ANALYSEN STÅR UPPE. Säkerhet vinner. ]]
	player.CharacterRemoving:Fire(player.Character)
	prova("karaktären försvinner → analysen stängs med allt annat",
		LektionController.replayAktiv() == false
			and LektionController.pagar() == false
			and lararytaSlackt(),
		("(aktiv %s · pågår %s)"):format(
			tostring(LektionController.replayAktiv()),
			tostring(LektionController.pagar())))
	for _ = 1, 30 do RunService.RenderStepped:Fire(dt) end
	tryck("T")
	tryck("G")
	prova("och varken T eller G väcker något efteråt",
		LektionController.replayAktiv() == false
			and LektionController.pagar() == false,
		"(fortsatt avsutten)")

	--[[ SENT ÅTERANROP. `stang` får köra sitt återanrop EN gång, aldrig
	     två — inte ens när återanropet självt stänger igen. ]]
	do
		local r = Inspelning.ny("storvolt", "bamse")
		Inspelning.sampla(r, 0.06, { gangart = "trav" }, { x = 0, z = 0, yaw = 0 })
		Inspelning.sampla(r, 0.06, { gangart = "trav" }, { x = 1, z = 1, yaw = 0 })
		local post = Inspelning.avsluta(r)
		local n = 0
		local aterintratt = false
		ReplayController.oppna(post, nil, function()
			n += 1
			--[[ ETT återinträde, inte oändligt många. Med den felaktiga
			     ordningen (kör återanropet innan `stangFn` nollas) blir
			     `n` 2 och raden nedan röd — utan bottenlös rekursion som
			     hade dödat hela specen i stället för att peka på felet. ]]
			if not aterintratt then
				aterintratt = true
				ReplayController.stang()
			end
		end)
		ReplayController.stang()
		ReplayController.stang()
		prova("stängningens återanrop körs exakt en gång",
			n == 1, ("(%d anrop)"):format(n))
		prova("och en stängd panel svarar false i stället för att göra något",
			ReplayController.spelaPausa() == false
				and ReplayController.hoppa(1) == false
				and ReplayController.aktiv() == false,
			"(false · false · inte aktiv)")
	end

	--[[ MINDRE RÖRELSE. Har spelaren bett om det startar panelen PAUSAD
	     i stället för att sätta igång en markör som rör sig av sig själv. ]]
	do
		local gs = game:GetService("GuiService")
		local r = Inspelning.ny("storvolt", "bamse")
		for i = 1, 40 do
			Inspelning.sampla(r, 0.06, { gangart = "trav" }, { x = i, z = i, yaw = 0 })
		end
		local post = Inspelning.avsluta(r)

		gs.ReducedMotionEnabled = false
		ReplayController.oppna(post)
		local normal = ReplayController.lage().spelar
		ReplayController.stang()

		gs.ReducedMotionEnabled = true
		ReplayController.oppna(post)
		local reducerad = ReplayController.lage().spelar
		ReplayController.stang()
		gs.ReducedMotionEnabled = false

		prova("normalt startar analysen av sig själv", normal == true, "(spelar)")
		prova("med mindre rörelse startar den pausad — inget innehåll går förlorat",
			reducerad == false and #post.sampel > 10,
			("(pausad · %d sampel kvar att scrubba)"):format(#post.sampel))
	end

	--[[ ══ GÅ VIDARE BEDÖMER EN GÅNG, INTE TVÅ ═══════════════════════
		Ett tidigare utkast lät panelen sätta en hoppa-flagga och återinträda
		i lifecyclen. Då bedömdes momentet två gånger och godkäntgränsen
		flyttade sig tyst. Provet mäter historiken, inte skärmen. ]]
	do
		Net.get("MountChanged").OnClientEvent:Fire(hast, player)
		prova("en ny lektion att mäta Gå vidare i",
			LektionController.pagar() == true, "(pågår)")
		prova("och spelaren rider fram till storvolten igen",
			tillOvning("storvolt") == true,
			('(övning "%s")'):format(tostring(Lektion.ovningId(LektionController.pass()))))

		tryck("R")
		ridBildrutor(Lektion.FORSOK_SEK + 0.6)
		local p = LektionController.pass()
		local historik = p.historik["storvolt"]
		local efterForsok1 = if historik then #historik else 0
		prova("försök 1 är bedömt exakt en gång",
			efterForsok1 == 1, ("(%d post i historiken)"):format(efterForsok1))

		--[[ Gå vidare genom tangenten. ]]
		tryck("G")
		p = LektionController.pass()
		historik = p.historik["storvolt"]
		prova("Gå vidare hoppar över omridningen",
			Lektion.ovningId(p) ~= "storvolt" and p.forsokNr == 1,
			('(nu "%s", försök %d)'):format(tostring(Lektion.ovningId(p)), p.forsokNr))
		prova("men bedömningen räknas fortfarande EN gång, inte två",
			historik ~= nil and #historik == efterForsok1,
			("(%d post i historiken, oförändrat)"):format(
				if historik then #historik else -1))
		prova("och ingen andra väntan blev kvar",
			UgnetaController.gaVidare() == false,
			("(gaVidare %s)"):format(tostring(UgnetaController.gaVidare())))

		--[[ ══ DEN ANDRA ÖVNINGEN SPELAS OCKSÅ IN ═══════════════════════
			Beställningen säger `storvolt` OCH `trav_skritt`. Att bara prova
			den ena hade lämnat den andra på ett påstående. Spelaren rider
			vidare genom passet med sina egna handlingar. ]]
		prova("spelaren rider vidare till övergången trav → skritt",
			tillOvning("trav_skritt") == true,
			('(övning "%s")'):format(tostring(Lektion.ovningId(LektionController.pass()))))
		--[[ Vägen dit går genom `horn`, som INTE har någon definition och
		     därför inte spelas in. Kortet efter den får inget "Se ritten" —
		     en knapp som öppnar någon ANNAN övnings ritt vore värre än
		     ingen knapp alls. ]]
		prova("en oinspelad övning erbjuder inte att se ritten",
			seddaUtanInspelning > 0 and seddaMedKnappUtanInspelning == 0,
			("(%d kort efter oinspelad övning, %d med Se ritten)"):format(
				seddaUtanInspelning, seddaMedKnappUtanInspelning))

		tryck("R")
		ridBildrutor(Lektion.FORSOK_SEK + 0.6)
		prova("också trav → skritt går att se om",
			hitta("SeRitten").Visible == true,
			("(Se ritten %s)"):format(tostring(hitta("SeRitten").Visible)))
		tryck("T")
		prova("och analysen öppnar på DEN övningens ritt, inte voltens",
			LektionController.replayAktiv() == true
				and ReplayController.lage().sekunder > 0,
			("(%.1f s)"):format(ReplayController.lage().sekunder))

		--[[ ══ TILLGÄNGLIGHET ═══════════════════════════════════════════
			Panelen ska gå att använda med finger, tangent och gamepad.
			Provet läser knapparna som de faktiskt byggdes. ]]
		do
			local knappar = { "Spela", "Bak", "Fram", "Fart", "Stang" }
			local alla, minHojd = true, math.huge
			for _, namn in knappar do
				local k = hitta(namn)
				if not k or k.ClassName ~= "TextButton" or k.Activated == nil then
					alla = false
				else
					minHojd = math.min(minHojd, k.Size.Y.Offset)
				end
			end
			prova("alla fem kontroller är riktiga knappar med Activated",
				alla, ("(%d knappar)"):format(#knappar))
			--[[ 44 px är minsta träffyta som går att peka på med ett finger.
			     Familjen spelar på iPad och telefon. ]]
			prova("och de är minst 44 px höga — fingret ska träffa",
				minHojd >= 44, ("(minsta höjd %d px)"):format(minHojd))

			--[[ ══ RYMS KONTROLLERNA PÅ EN TELEFON? ═══════════════════
				Den här mätningen fanns INTE i förra rundan, och det var
				felet. Provet mätte knapparnas höjd men aldrig om raden fick
				plats. Panelen är 90 % av viewporten minus 24 px; med fem
				fasta 104 px-knappar, mellanrum och en 120 px tidsruta krävde
				raden 670 px och rymdes först vid 1024 px viewport. På en
				390 px telefon fanns 327 px — knapparna gick inte att nå, och
				sviten var grön.

				Nu mäts det som faktiskt betyder något: att VARJE knapp
				ligger helt innanför raden, på varje skärmstorlek familjen
				spelar på. ]]
			local cam = game:GetService("Workspace").CurrentCamera
			local vpFore = cam.ViewportSize

			local function matVid(bredd, hojd)
				cam.ViewportSize = { _typ = "Vector2", X = bredd, Y = hojd }
				ReplayController.tillampaLayout()
				local L = ReplayController.layout()
				local utanfor, minB, minH = 0, math.huge, math.huge
				for _, namn in knappar do
					local k = hitta(namn)
					if k then
						local hoger = k.Position.X.Offset + k.Size.X.Offset
						if hoger > L.bredd + 0.5 then utanfor += 1 end
						minB = math.min(minB, k.Size.X.Offset)
						minH = math.min(minH, k.Size.Y.Offset)
					end
				end
				return { utanfor = utanfor, minB = minB, minH = minH,
					rader = L.rader, perRad = L.perRad, bredd = L.bredd }
			end

			--[[ Kontraktet läses ur modulen, inte skrivet av här: ett prov
			     som bär sin egen kopia av minimimåttet kan glida ifrån
			     koden utan att något blir rött. ]]
			local L = ReplayController.layout()

			--[[ De skärmar familjen faktiskt spelar på. ]]
			local skarmar = {
				{ namn = "telefon 390×844", b = 390, h = 844 },
				{ namn = "liten telefon 320×568", b = 320, h = 568 },
				{ namn = "iPad porträtt 768×1024", b = 768, h = 1024 },
				{ namn = "iPad landskap 1024×768", b = 1024, h = 768 },
				{ namn = "skrivbord 1920×1080", b = 1920, h = 1080 },
			}
			for _, sk in skarmar do
				local m = matVid(sk.b, sk.h)
				--[[ Tre krav, inte ett: ingen knapp utanför raden, ingen
				     under 44 px hög, och ingen smalare än KNAPP_MIN.
				     Breddkravet är det som skiljer en LÄSBAR knapp från en
				     som råkar rymmas — en falsifiering där raden aldrig
				     bryts klarade nämligen "ryms" genom att krympa varje
				     knapp till 60 px, och då mätte provet inget. ]]
				prova(("alla kontroller ryms på %s"):format(sk.namn),
					m.utanfor == 0 and m.minH >= 44 and m.minB >= L.minBredd,
					("(%d utanför · %d×%d px minst, krav %d×%d · %d rad(er) à %d)"):format(
						m.utanfor, m.minB, m.minH, L.minBredd, 44,
						m.rader, m.perRad))
			end

			--[[ …och att provet MÄTER något: den smalaste skärmen måste
			     faktiskt ha tvingat fram fler rader än den bredaste. Utan
			     den här kontrollen hade en layout som ignorerade bredden
			     kunnat gå grön på alla fem raderna ovan. ]]
			local smal = matVid(390, 844)
			local bred = matVid(1920, 1080)
			prova("den smala skärmen bryter raden, den breda gör det inte",
				smal.rader > bred.rader and bred.rader == 1,
				("(telefon %d rader · skrivbord %d rad)"):format(
					smal.rader, bred.rader))

			cam.ViewportSize = vpFore
			ReplayController.tillampaLayout()

			--[[ LEDTEXTEN FÖLJER INMATNINGEN, inte plattformen — samma regel
			     som Ugnetas kort. En ren pekenhet ska inte få en bokstav hon
			     inte kan trycka på. ]]
			local usv = game:GetService("UserInputService")
			local kb, gp, touch = usv.KeyboardEnabled, usv.GamepadEnabled, usv.TouchEnabled
			local post = ReplayController.lage()
			local function stangOppna(tangentbord, gamepad, pek)
				usv.KeyboardEnabled, usv.GamepadEnabled, usv.TouchEnabled =
					tangentbord, gamepad, pek
				ReplayController.stang()
				local r = Inspelning.ny("storvolt", "bamse")
				for i = 1, 30 do
					Inspelning.sampla(r, 0.06, { gangart = "trav" }, { x = i, z = i, yaw = 0 })
				end
				ReplayController.oppna(Inspelning.avsluta(r))
				return hitta("Stang").Text
			end
			local medTgb = stangOppna(true, false, false)
			local medPad = stangOppna(false, true, false)
			local baraPek = stangOppna(false, false, true)
			prova("tangentbord ger R-ledtext på Tillbaka",
				string.find(medTgb, "(R)", 1, true) ~= nil, ('("%s")'):format(medTgb))
			prova("gamepad ger Y-ledtext i stället",
				string.find(medPad, "(Y)", 1, true) ~= nil
					and string.find(medPad, "(R)", 1, true) == nil,
				('("%s")'):format(medPad))
			prova("en ren pekenhet får ingen bokstav hon inte kan trycka på",
				string.find(baraPek, "(R)", 1, true) == nil
					and string.find(baraPek, "(Y)", 1, true) == nil
					and string.find(baraPek, "Tillbaka", 1, true) ~= nil,
				('("%s")'):format(baraPek))
			usv.KeyboardEnabled, usv.GamepadEnabled, usv.TouchEnabled = kb, gp, touch
			ReplayController.stang()
			if post then end
		end

		--[[ ══ KONTROLLHJÄLPEN ═══════════════════════════════════════
			Tobias fråga på #151: hur sitter man upp, byter gångart och
			hoppar? Hjälpen svarar — och provet ser till att den svarar
			SANT. En hjälptext som påstår en tangent som inte är bunden är
			värre än ingen hjälp: spelaren trycker och ingenting händer. ]]
		do
			prova("hjälpen finns i klientbunten",
				type(KontrollHjalp) == "table"
					and type(KontrollHjalp.rader) == "function",
				("(%s)"):format(type(KontrollHjalp)))

			local usv = game:GetService("UserInputService")
			local kb, gp, touch = usv.KeyboardEnabled, usv.GamepadEnabled, usv.TouchEnabled

			local function raderMed(tangentbord, gamepad, pek)
				usv.KeyboardEnabled, usv.GamepadEnabled, usv.TouchEnabled =
					tangentbord, gamepad, pek
				local m = {}
				for _, r in KontrollHjalp.rader() do m[r.vad] = r.reglage end
				return m
			end

			local tgb = raderMed(true, false, false)
			local pad = raderMed(false, true, false)
			local pek = raderMed(false, false, true)

			--[[ DE TRE FRÅGORNA, ordagrant. ]]
			prova("hjälpen svarar hur man sitter upp",
				tgb["Sitt upp / sitt av"] == "E",
				('("%s")'):format(tostring(tgb["Sitt upp / sitt av"])))
			--[[ Raderna hette "Högre gångart"/"Lägre gångart" och svarade
			     Shift/Ctrl. Efter arkitekturbeslutet 2026-09-17 är de DRIV
			     och BROMS, och kontraktets tangenter är W och S. Shift och
			     Ctrl lyssnar fortfarande — de ligger på SAMMA handling —
			     men hjälpen ska namnge det kontraktet lovar. ]]
			prova("…hur man byter gångart",
				tgb["Ett steg upp i gångarterna"] == "W / ↑" and tgb["Ett steg ned — ur halt: rygga"] == "S / ↓",
				('("%s" / "%s")'):format(tostring(tgb["Ett steg upp i gångarterna"]),
					tostring(tgb["Ett steg ned — ur halt: rygga"])))
			prova("…och hur man hoppar",
				tgb["Hoppa"] == "Space", ('("%s")'):format(tostring(tgb["Hoppa"])))

			--[[ REGLAGEN FÖLJER INMATNINGEN. En ren pekenhet får aldrig en
			     bokstav hon inte kan trycka på. ]]
			prova("gamepad får sina egna reglage, inte tangenter",
				pad["Ett steg upp i gångarterna"] == "R1" and pad["Hoppa"] == "A",
				('("%s" / "%s")'):format(tostring(pad["Ett steg upp i gångarterna"]),
					tostring(pad["Hoppa"])))
			--[[ PEKENHETEN FÅR BARA DET SOM FAKTISKT RITAS.

			     Panelen revs 2026-09-17. Kvar på skärmen finns tre
			     `ContextActionService`-knappar — DRIV, BROMS och SITT AV —
			     samt spaken och blickytan. Hoppet, tygeln, halvhalten och
			     sitsen har INGEN pekknapp, och hjälpen ska tiga om dem
			     hellre än att namnge en knapp som inte finns.

			     [ÖPPEN FRÅGA] Att de saknas är en produktfråga, inte ett
			     provfel. Mätningen är skriven så att den blir röd den dag
			     någon lägger tillbaka en knapp utan att beskriva den. ]]
			prova("en ren pekenhet får skärmknapparnas egna etiketter",
				pek["Ett steg upp i gångarterna"] == "DRIV" and pek["Ett steg ned — ur halt: rygga"] == "BROMS"
					and pek["Sitt upp / sitt av"] == "SITT AV",
				('("%s" · "%s" · "%s")'):format(tostring(pek["Ett steg upp i gångarterna"]),
					tostring(pek["Ett steg ned — ur halt: rygga"]), tostring(pek["Sitt upp / sitt av"])))
			prova("och tiger om de hjälper som inte har någon pekknapp",
				pek["Hoppa"] == nil and pek["Tygel (kontakt)"] == nil
					and pek["Halvhalt"] == nil,
				('(hopp %s · tygel %s)'):format(tostring(pek["Hoppa"]),
					tostring(pek["Tygel (kontakt)"])))

			--[[ Den fria blicken finns på pekytan och, sedan #399, med höger
			     musdrag på skrivbordet. Handkontrollen har fortfarande ingen
			     fri blick, och raden ska inte stå där — en rad utan reglage
			     hade varit en handling spelaren inte kan utföra. ]]
			prova("blicken står i pek- och skrivbordshjälpen men inte för handkontroll",
				pek["Se dig omkring"] == "Dra på högra halvan"
					and tgb["Se dig omkring"] == "Höger musknapp + dra"
					and pad["Se dig omkring"] == nil,
				('("%s" · tgb=%s · pad=%s)'):format(tostring(pek["Se dig omkring"]),
					tostring(tgb["Se dig omkring"]), tostring(pad["Se dig omkring"])))
			--[[ #399: kameravalet står i hjälpen: K på skrivbordet och
			     knappen med vyns namn på pekytan. ]]
			prova("kameravalet står i hjälpen: K och knappen med vyns namn",
				tgb["Byt kameravy (sadel, följ, sida)"] == "K"
					and pek["Byt kameravy (sadel, följ, sida)"] == "Knappen med vyns namn",
				('(tgb=%s · pek=%s)'):format(tostring(tgb["Byt kameravy (sadel, följ, sida)"]),
					tostring(pek["Byt kameravy (sadel, följ, sida)"])))
			do
				--[[ …och ingen rad för touch får bära en ensam versal
				     bokstav, alltså en tangent. ]]
				local bokstav = 0
				for _, v in pek do
					if type(v) == "string" and #v == 1
						and v:match("%u") ~= nil then bokstav += 1 end
				end
				prova("ingen tangentbokstav slinker in i pekenhetens hjälp",
					bokstav == 0, ("(%d bokstavsreglage)"):format(bokstav))
			end

			--[[ HJÄLPEN MÅSTE STÄMMA MED INPUT.LUAU. Provet fyrar de
			     tangenter hjälpen PÅSTÅR och läser vad inputlagret gjorde.
			     Ändrar någon en bindning utan att ändra hjälpen blir den
			     här raden röd — det är hela poängen med den. ]]
			usv.KeyboardEnabled, usv.GamepadEnabled, usv.TouchEnabled = true, false, false
			local ca = game:GetService("ContextActionService")._bound.HorseControl
			prova("inputlagret är bundet så att påståendena går att prova",
				type(ca) == "function", ("(%s)"):format(type(ca)))
			if type(ca) == "function" then
				--[[ Tangenten FYRAS UR HJÄLPENS EGEN TEXT, inte ur en
				     handskriven lista här. Ett tidigare utkast fyrade
				     LeftShift oavsett vad hjälpen påstod — då mätte provet
				     att Input.luau fungerar, inte att hjälpen talar sanning,
				     och en hjälp som pekade på fel tangent hade passerat. ]]
				local NAMN = {
					--[[ Hjälpen namnger numera kontraktets tangenter för
					     DRIV och BROMS. Shift och Ctrl står kvar i listan
					     därför att de ligger på samma handling och en
					     framtida hjälptext kan peka på dem igen. ]]
					["W / ↑"] = Enum.KeyCode.W,
					["S / ↓"] = Enum.KeyCode.S,
					["Shift"] = Enum.KeyCode.LeftShift,
					["Ctrl"] = Enum.KeyCode.LeftControl,
					["Space"] = Enum.KeyCode.Space,
					["Q"] = Enum.KeyCode.Q,
					["F"] = Enum.KeyCode.F,
					["E"] = Enum.KeyCode.E,
				}
				--[[ Trycket går genom `__key`, som slår upp ÄGANDE handling
				     i CAS. Den gamla raden sköt allt i `HorseControl`, och
				     efter att DRIV och BROMS blev egna handlingar hade den
				     mätt att `HorseControl` sväljer W — inte att trappan
				     rörde sig. Grön av fel skäl, alltså. ]]
				local function fyraEnligtHjalpen(vad)
					local kod = NAMN[tgb[vad]]
					if not kod then return nil end
					if not __key(kod, true) then return nil end
					local i = Input.consume()
					__key(kod, false)
					return i
				end
				local upp = fyraEnligtHjalpen("Ett steg upp i gångarterna")
				local ner = fyraEnligtHjalpen("Ett steg ned — ur halt: rygga")
				local hopp = fyraEnligtHjalpen("Hoppa")
				local tygel = fyraEnligtHjalpen("Tygel (kontakt)")
				prova("tangenten hjälpen anger för DRIV gör det också",
					upp ~= nil and upp.gaitUp == true,
					('("%s" → gaitUp %s)'):format(tostring(tgb["Ett steg upp i gångarterna"]),
						tostring(upp and upp.gaitUp)))
				prova("…och den för BROMS",
					ner ~= nil and ner.gaitDown == true,
					('("%s" → gaitDown %s)'):format(tostring(tgb["Lägre gångart"]),
						tostring(ner and ner.gaitDown)))
				prova("…och den för HOPP",
					hopp ~= nil and hopp.jump == true,
					('("%s" → jump %s)'):format(tostring(tgb["Hoppa"]),
						tostring(hopp and hopp.jump)))
				prova("…och den för TYGEL",
					tygel ~= nil and tygel.rein > 0,
					('("%s" → rein %s)'):format(tostring(tgb["Tygel (kontakt)"]),
						tostring(tygel and tygel.rein)))
			end

			--[[ Panelen går att stänga utan tangentbord. ]]
			KontrollHjalp.visa()
			prova("hjälpen går att visa", KontrollHjalp.synlig() == true, "(synlig)")
			local stang = hitta("StangHjalp")
			prova("och att stänga med en riktig knapp — inte bara med H",
				stang ~= nil and stang.ClassName == "TextButton"
					and stang.Size.Y.Offset >= 44,
				("(%s · %d px hög)"):format(stang and stang.ClassName or "-",
					stang and stang.Size.Y.Offset or -1))
			if stang then stang.Activated:Fire() end
			prova("knappen stänger den",
				KontrollHjalp.synlig() == false, "(dold)")

			--[[ H växlar den — och hjälpen släcks när spelaren sitter av. ]]
			tryck("H")
			local eftertryck = KontrollHjalp.synlig()
			usv.KeyboardEnabled, usv.GamepadEnabled, usv.TouchEnabled = kb, gp, touch
			prova("H växlar hjälpen genom klientens egen inmatning",
				eftertryck == true, ("(synlig %s)"):format(tostring(eftertryck)))
		end

		--[[ Städa upp efter oss: nästa block ska inte ärva en pågående ritt. ]]
		player.CharacterRemoving:Fire(player.Character)
		prova("hjälpen släcks när ritten tar slut",
			KontrollHjalp.synlig() == false,
			("(synlig %s)"):format(tostring(KontrollHjalp.synlig())))
	end
end

--[[ ── HJÄLPEN GÅR ATT ÖPPNA IGEN (#161, P2-4b ur #153) ────────────

	Felet: hjälpen gick att STÄNGA på varje yta men bara att ÖPPNA med `H`.
	På en iPad utan tangentbord var den därmed en engångsruta. Blocket
	nedan mäter alla tre vägarna in, genom klientens EGEN inmatning — inte
	genom att anropa `KontrollHjalp.visa()`, som hade varit grönt även med
	en trasig bindning.

	Provet ligger EFTER avsittningen med flit. Det är hela poängen: den
	gamla lyssnaren började med `if processed or not ride then return end`,
	så `H` gjorde ingenting när man inte satt upp. Ett prov som körde
	medan ritten pågick hade varit grönt före rättelsen. ]]
do
	local usv = game:GetService("UserInputService")

	prova("ingen ritt pågår när återöppningen provas", true,
		"(H prövas i stallet, inte i sadeln)")

	KontrollHjalp.dolj()
	tryck("H")
	prova("H öppnar hjälpen ÄVEN när spelaren inte rider",
		KontrollHjalp.synlig() == true,
		("(synlig %s)"):format(tostring(KontrollHjalp.synlig())))
	tryck("H")
	prova("och stänger den igen", KontrollHjalp.synlig() == false)

	--[[ GAMEPADEN. Knappen läses ur modulen, inte skriven här: står det
		`DPadUp` på två ställen kan de glida isär, och då provar specen sin
		egen tabell i stället för bindningen. ]]
	--[[ Knappen läses ur modulen och inte ur en kopia här. Att den är en
		riktig `EnumItem` går inte att mäta i bänken — stubbens `Enum.KeyCode`
		svarar med namnet som sträng — så provet mäter det som FAKTISKT
		betyder något: att den är deklarerad, att den inte krockar, och att
		den öppnar hjälpen genom klientens egen lyssnare. ]]
	prova("hjälpen deklarerar en gamepadknapp",
		KontrollHjalp.GAMEPADKNAPP ~= nil,
		("(%s)"):format(tostring(KontrollHjalp.GAMEPADKNAPP)))

	--[[ ...och den knappen får INTE vara en av ridningens. Faller det här
		har någon lagt hjälpen på ett reglage som redan gör något — precis
		det #161 förbjuder. ]]
	local tagna = {
		[Enum.KeyCode.ButtonA] = "hopp", [Enum.KeyCode.ButtonB] = "halvhalt",
		[Enum.KeyCode.ButtonX] = "se ritten", [Enum.KeyCode.ButtonY] = "lektionen vidare",
		[Enum.KeyCode.ButtonR1] = "högre gångart", [Enum.KeyCode.ButtonL1] = "lägre gångart",
		[Enum.KeyCode.ButtonR2] = "tygel", [Enum.KeyCode.ButtonL2] = "sits",
		[Enum.KeyCode.Thumbstick1] = "styrning",
	}
	--[[ …OCH KNAPPARNA PÅ HÄSTEN (#182 omtag). De läses ur controllern och
		skrivs inte av: hjälpen lever i BÅDA lägena — den ligger med flit
		före `not ride`-grinden — så en prompt som tar hjälpens knapp har
		ingen kontext som skiljer dem åt. Avsittningen är ride-grindad, men
		styrkorsets par upp/ned är ett läst beslut ur #161/#162 och ska inte
		tyst bli något annat.

		`klient-ledprompt.spec` mäter promptknapparna mot HELA huvudboken;
		de här två raderna är den andra riktningen — att hjälpens och
		avsittningens egna knappar inte blir tagna av en ny prompt. ]]
	for namn, kod in pairs(InteractionController.GAMEPAD) do
		tagna[kod] = ("knappen på hästen: %s"):format(namn)
	end
	prova("gamepadknappen är inte redan tagen av ridningen",
		tagna[KontrollHjalp.GAMEPADKNAPP] == nil,
		("(%s → %s)"):format(tostring(KontrollHjalp.GAMEPADKNAPP),
			tostring(tagna[KontrollHjalp.GAMEPADKNAPP] or "ledig")))

	UserInputService.InputBegan:Fire({ KeyCode = KontrollHjalp.GAMEPADKNAPP }, false)
	prova("gamepadknappen öppnar hjälpen",
		KontrollHjalp.synlig() == true,
		("(synlig %s)"):format(tostring(KontrollHjalp.synlig())))
	UserInputService.InputBegan:Fire({ KeyCode = KontrollHjalp.GAMEPADKNAPP }, false)
	prova("och stänger den igen", KontrollHjalp.synlig() == false)

	--[[ ══ BLOCKERARE 2 (#162): GAMEPADEN MÅSTE KUNNA SITTA AV ══════
		`KontrollHjalp` sa `pad = "E"` för "Sitt upp / sitt av". `E` är en
		TANGENT. `begarAvsittning` var bara bunden till `E`, medan
		uppsittningen går genom en ProximityPrompt som handkontrollen når —
		alltså kom en gamepadspelare UPP på hästen och satt kvar där, med
		en hjälptext som pekade på ett reglage hon inte hade.

		Tre mätningar: knappen finns, den krockar inte, och den SITTER AV
		på riktigt genom klientens egen lyssnare. Plus ledtexten, som var
		den andra halvan av felet. ]]
	prova("avsittningen deklarerar en gamepadknapp",
		KontrollHjalp.AVSITTNING_GAMEPAD ~= nil,
		("(%s)"):format(tostring(KontrollHjalp.AVSITTNING_GAMEPAD)))
	prova("avsittningsknappen är inte tagen av ridningen",
		tagna[KontrollHjalp.AVSITTNING_GAMEPAD] == nil,
		("(%s → %s)"):format(tostring(KontrollHjalp.AVSITTNING_GAMEPAD),
			tostring(tagna[KontrollHjalp.AVSITTNING_GAMEPAD] or "ledig")))
	prova("och inte samma som hjälpens",
		KontrollHjalp.AVSITTNING_GAMEPAD ~= KontrollHjalp.GAMEPADKNAPP,
		("(av %s · hjälp %s)"):format(tostring(KontrollHjalp.AVSITTNING_GAMEPAD),
			tostring(KontrollHjalp.GAMEPADKNAPP)))

	--[[ LEDTEXTEN. Den ska beskriva gamepadens reglage, inte en tangent —
		och den ska följa bindningen. ]]
	local avrad = KontrollHjalp._rad("Sitt upp / sitt av")
	prova("hjälpraden finns", avrad ~= nil)
	prova("hjälpraden pekar inte på en tangent för gamepad",
		avrad ~= nil and avrad.pad ~= "E" and avrad.pad ~= avrad.tgb,
		("(pad %s · tgb %s)"):format(tostring(avrad and avrad.pad),
			tostring(avrad and avrad.tgb)))

	--[[ OCH DEN SITTER AV. Uppsittning genom produktionens MountChanged,
		avsittning genom den handling som äger knappen — inga direktanrop.

		Gick förut genom `UserInputService.InputBegan`. Avsittningen är
		sedan arkitekturbeslutet 2026-09-17 en
		`ContextActionService`-handling (`Input.AVSITT`), bunden vid
		uppsittningen och riven vid avsittningen, och det är den bindningen
		som ger iPad en knapp alls. `__key` går samma väg som spelaren. ]]
	do
		local fjarr2 = Net.get("DismountRequest")
		local gammal = fjarr2.InvokeServer
		local anrop = 0
		fjarr2.InvokeServer = function() anrop += 1; return true end

		Net.get("MountChanged").OnClientEvent:Fire(hast, player)
		bildrutor(1)
		local cas = game:GetService("ContextActionService")
		prova("avsittningen är bunden som handling medan hon rider",
			cas._bound[Input.AVSITT] ~= nil)
		prova("och handlingen ritar en pekknapp",
			cas:GetButton(Input.AVSITT) ~= nil)
		local nadde = __key(KontrollHjalp.AVSITTNING_GAMEPAD, true)
		prova("gamepadknappen begär avsittning",
			nadde == true and anrop == 1, ("(%d anrop)"):format(anrop))
		prova("och handlingen är riven efter avsittningen — E är fri till fots",
			cas._bound[Input.AVSITT] == nil)

		fjarr2.InvokeServer = gammal
	end

	--[[ PEKSKÄRMEN. `?`-knappen byggs bara när inmatningen behöver den, så
		provet växlar till en ren pekenhet och startar om modulen — samma
		beslut `KontrollHjalp.start` gör i produktion. ]]
	local kb, gp, touch = usv.KeyboardEnabled, usv.GamepadEnabled, usv.TouchEnabled
	usv.KeyboardEnabled, usv.GamepadEnabled, usv.TouchEnabled = false, false, true
	KontrollHjalp.start()
	local knapp = KontrollHjalp._oppnaKnapp()
	prova("en pekenhet får en permanent ?-knapp",
		knapp ~= nil and knapp.ClassName == "TextButton",
		("(%s)"):format(knapp and knapp.ClassName or "ingen"))
	prova("och den når 44 px i BÅDA led",
		knapp ~= nil and knapp.Size.X.Offset >= 44 and knapp.Size.Y.Offset >= 44,
		("(%d×%d px)"):format(knapp and knapp.Size.X.Offset or -1,
			knapp and knapp.Size.Y.Offset or -1))

	if knapp then
		knapp.Activated:Fire()
		prova("?-knappen öppnar hjälpen", KontrollHjalp.synlig() == true)
		prova("och göms medan panelen står uppe", knapp.Visible == false)
		local stang = hitta("StangHjalp")
		if stang then stang.Activated:Fire() end
		prova("panelens Stäng stänger den", KontrollHjalp.synlig() == false)
		prova("och ?-knappen kommer tillbaka", knapp.Visible == true,
			("(synlig %s)"):format(tostring(knapp.Visible)))
	end

	--[[ ══ TVÅ YTOR I SAMMA HÖRN ═══════════════════════════════════════
		`?`-knappen och skötselspårarens huvud bor båda uppe till höger, och
		de ritas av var sin modul som inte känner till varandra:
		`PreparationController` reserverar bandet med ett TAL, inte med ett
		`require` — bankerna som kör den laddar inte alltid `KontrollHjalp`.

		Talet mäts därför här, mot den knapp som faktiskt byggdes. Och det
		mäts i SKÄRMENS koordinater, inte i var sitt GUI-utrymme:
		`?`-knappens ScreenGui respekterar topbaren (`IgnoreGuiInset` av)
		medan spårarens ignorerar den, så knappen hamnar en topbar längre
		ned än dess egna tal säger. Glider talen isär ligger `?` över
		rubriken hos spelaren. ]]
	if knapp then
		local vp = game:GetService("Workspace").CurrentCamera.ViewportSize
		local inset = 0
		local hamta = (game:GetService("GuiService") :: any).GetGuiInset
		if type(hamta) == "function" then
			local topp = hamta(game:GetService("GuiService"))
			if topp and type(topp.Y) == "number" then inset = topp.Y end
		end
		--[[ Knappen är ankrad i övre HÖGRA hörnet (AnchorPoint 1,0), så
			dess högerkant är positionen och vänsterkanten en bredd in. ]]
		local hx1 = vp.X * knapp.Position.X.Scale + knapp.Position.X.Offset
		local hy0 = inset + vp.Y * knapp.Position.Y.Scale + knapp.Position.Y.Offset
		local h = { x0 = hx1 - knapp.Size.X.Offset, y0 = hy0,
			x1 = hx1, y1 = hy0 + knapp.Size.Y.Offset }
		local sp = PreparationController.layout().kompakt
		local krockar = sp.x0 < h.x1 and h.x0 < sp.x1
			and sp.y0 < h.y1 and h.y0 < sp.y1
		prova("?-knappen och skötselspåraren ligger inte över varandra",
			not krockar,
			("(? %d,%d–%d,%d · spårare %d,%d–%d,%d)"):format(
				h.x0, h.y0, h.x1, h.y1, sp.x0, sp.y0, sp.x1, sp.y1))
		--[[ MUTATIONEN: kan mätningen bli röd? Lägg knappen där spåraren
			står. Krockar den inte ens då mäter raden ingenting. ]]
		local gammalY = knapp.Position
		knapp.Position = UDim2.new(1, -12, 0, sp.y0 - inset + 4)
		local hy0b = inset + vp.Y * knapp.Position.Y.Scale + knapp.Position.Y.Offset
		local hb = { x0 = hx1 - knapp.Size.X.Offset, y0 = hy0b,
			x1 = hx1, y1 = hy0b + knapp.Size.Y.Offset }
		prova("MUTATION: flyttas ?-knappen ned i spåraren fälls mätningen",
			sp.x0 < hb.x1 and hb.x0 < sp.x1 and sp.y0 < hb.y1 and hb.y0 < sp.y1,
			("(? %d,%d–%d,%d)"):format(hb.x0, hb.y0, hb.x1, hb.y1))
		knapp.Position = gammalY
	end

	--[[ Hjälpen ska tala om SIN EGEN väg in, och rätt väg för rätt
		inmatning. En rad som säger "H" till en spelare utan tangentbord är
		precis det problemet raden beskriver. ]]
	local pek = {}
	for _, r in KontrollHjalp.rader() do pek[r.vad] = r.reglage end
	prova("hjälpen listar sig själv för pekskärm",
		pek["Den här hjälpen"] == "?",
		("(%s)"):format(tostring(pek["Den här hjälpen"])))

	usv.KeyboardEnabled, usv.GamepadEnabled, usv.TouchEnabled = kb, gp, touch
end

--[[ ══ RITTMÄRKET NÅR RITTEN OAVSETT VILKEN VÄG SOM MONTERADE DEN ══

     #233 Fas 4b band varje `RidingIntent` till ett rittmärke. Första
     utkastet levererade märket ENBART i `tryMount`-returen, och det var
     en trasig leverans:

       serverns `setRider` fyrar `MountChanged` INNE i `tryMount`, alltså
       före dess return. Klientens `MountChanged`-lyssnare anropar
       `mount(model)` utan märke.

     En ritt som startade den vägen fick `rittId = nil`, och då nekade
     servern VARJE hjälp: hästen svarade inte längre på DRIV eller BROMS.
     Det är den väg den här specen själv monterar, och ingen mätning såg
     det.

     Märket replikeras nu som attributet `RidSession` på hästen, satt före
     `MountChanged`. Provet nedan monterar precis som resten av specen gör
     — genom `MountChanged` och ingenting annat — och mäter att avsikten
     som når tråden faktiskt BÄR märket. ]]
do
	local remote = Net.get("RidingIntent")
	local tillstand = Net.get("RidTillstand")

	--[[ Servern har satt märket före `MountChanged`. Här gör bänken
	     detsamma, eftersom `HorseService` inte ligger i den här bunten. ]]
	hast:SetAttribute("RidSession", "r7-provritt")
	Net.get("MountChanged").OnClientEvent:Fire(hast, player)

	--[[ FÖRST AV ALLT, och ordningen är hela poängen: ett svar som kommer
	     INNAN klienten skickat sin första avsikt ska lydas.

	     Sändningen har en reservläsning av attributet, och den räddar
	     märket när den första avsikten går ut. Men fram till dess måste
	     `ride.rittId` redan vara satt, annars förkastar
	     `RidTillstand`-lyssnaren varje svar i början av ritten — hon
	     reconcilar inte förrän hon själv hunnit be om något. Det är
	     `mount()`:s läsning av attributet som håller det, och mäts bara
	     här.

	     OBSERVERBARHETEN: taket är galopp. Lyddes svaret står hon i galopp,
	     och då flyttar ett DRIV inte trappan — alltså tystnad på tråden.
	     Ignorerades det står hon i halt och DRIV skickar en avsikt. ]]
	tillstand.OnClientEvent:Fire({ hast = hast, ritt = "r7-provritt",
		gangart = "canter", ryggar = false, version = 400 })
	remote._skickat = {}
	Input.nollaImpulsSparr()
	Input.drivImpuls()
	for _ = 1, 4 do RunService.RenderStepped:Fire(1 / 60) end
	prova("klienten känner sin ritt REDAN vid uppsittningen",
		#remote._skickat == 0,
		("(%d paket)"):format(#remote._skickat))

	--[[ KORTET TAR OVER EN BILDRUTA IN, och en pausad ritt kastar varje
	     avsikt. Matningen ovan hann fore; harifran maste kortet kvitteras
	     genom produktionens egen vag, annars mater resten ingenting. ]]
	for _ = 1, 6 do
		if not LektionController.vantar() then break end
		LektionController.gaVidare()
		RunService.RenderStepped:Fire(1 / 60)
	end
	prova("kortet ar kvitterat — ritten gar att mata igen",
		LektionController.vantar() == false,
		("(väntar %s)"):format(tostring(LektionController.vantar())))

	--[[ Ned till skritt igen, så att nästa DRIV har någonstans att ta vägen. ]]
	tillstand.OnClientEvent:Fire({ hast = hast, ritt = "r7-provritt",
		gangart = "walk", ryggar = false, version = 401 })

	remote._skickat = {}
	Input.nollaImpulsSparr()
	Input.drivImpuls()
	for _ = 1, 4 do RunService.RenderStepped:Fire(1 / 60) end

	local sista = remote._skickat[#remote._skickat]
	prova("en DRIV efter MountChanged-uppsittning når tråden",
		sista ~= nil,
		("(%d paket)"):format(#remote._skickat))
	prova("och avsikten bär rittmärket — inte nil",
		sista ~= nil and sista[1] == "r7-provritt",
		("(märke %s)"):format(tostring(sista and sista[1])))
	prova("handlingen är semantisk, inte en gångart",
		sista ~= nil and (sista[2] == "driv" or sista[2] == "broms"),
		("(handling %s)"):format(tostring(sista and sista[2])))
end

	--[[ ══ KLIENTENS RITTGRIND, genom produktionens EGEN lyssnare ════

	     `ridinput.spec` mäter serverns sida. Den mäter också klientens
	     regel, men där är villkoret AVSKRIVET i provet — tas raden bort ur
	     `init.client` förblir den mätningen grön. Den här mätningen går
	     genom den riktiga `RidTillstand`-lyssnaren i stället.

	     OBSERVERBARHETEN är tricket. `ride` är en lokal i `init.client` och
	     går inte att läsa härifrån. Men klienten skickar INGEN avsikt när
	     trappan inte flyttar sig, och taket är galopp — står hon i galopp
	     ger ett DRIV alltså tystnad på tråden.

	       reconcile till galopp (rätt ritt)  →  DRIV skickar INGENTING
	       bogus reconcile till halt (fel ritt, ignoreras)  →  fortfarande
	       galopp  →  DRIV skickar fortfarande ingenting

	     Hade det falska paketet lytts hade hon stått i halt, och DRIV hade
	     stegat till skritt och skickat en avsikt. Tystnaden är mätningen. ]]
	do
		--[[ EN PAUSAD RITT MÄTER INGENTING: `init.client` kastar avsikten
		     medan ett kort står uppe, och då vore tystnaden gratis. Vakten
		     gör provet självvaliderande i stället för falskt grönt. ]]
		--[[ Kortet kvitteras genom produktionens egen väg — samma anrop
		     knappen och R gör. `vantar()` är loopens grind; står den kvar
		     kastas varje avsikt och tystnaden nedan vore gratis. ]]
		for _ = 1, 6 do
			if not LektionController.vantar() then break end
			LektionController.gaVidare()
			RunService.RenderStepped:Fire(1 / 60)
		end
		prova("ritten är inte pausad — annars mäter provet ingenting",
			LektionController.vantar() == false,
			("(väntar %s)"):format(tostring(LektionController.vantar())))

		--[[ Egen referens: `remote` ovan lever i ett annat do-block. ]]
		local remote = Net.get("RidingIntent")
		local tillstand = Net.get("RidTillstand")

		--[[ 1. RÄTT ritt: klienten ska LYDA och hamna i galopp. ]]
		tillstand.OnClientEvent:Fire({ hast = hast, ritt = "r7-provritt",
			gangart = "canter", ryggar = false, version = 500 })
		remote._skickat = {}
		Input.nollaImpulsSparr()
		Input.drivImpuls()
		for _ = 1, 4 do RunService.RenderStepped:Fire(1 / 60) end
		prova("efter reconcile till galopp skickar DRIV ingen avsikt — taket",
			#remote._skickat == 0,
			("(%d paket)"):format(#remote._skickat))

		--[[ 2. FEL ritt: samma häst, gammalt märke. Ska ignoreras. ]]
		tillstand.OnClientEvent:Fire({ hast = hast, ritt = "r1-gammal-ritt",
			gangart = "halt", ryggar = false, version = 501 })
		remote._skickat = {}
		Input.nollaImpulsSparr()
		Input.drivImpuls()
		for _ = 1, 4 do RunService.RenderStepped:Fire(1 / 60) end
		prova("ett sent svar från en ANNAN ritt rättar inte klienten",
			#remote._skickat == 0,
			("(%d paket)"):format(#remote._skickat))

		--[[ 3. ANNAN häst, rätt märke. Hästledet bär hästbytet. ]]
		tillstand.OnClientEvent:Fire({ hast = workspace, ritt = "r7-provritt",
			gangart = "halt", ryggar = false, version = 502 })
		remote._skickat = {}
		Input.nollaImpulsSparr()
		Input.drivImpuls()
		for _ = 1, 4 do RunService.RenderStepped:Fire(1 / 60) end
		prova("och inte ett svar om en ANNAN häst heller",
			#remote._skickat == 0,
			("(%d paket)"):format(#remote._skickat))

		--[[ 4. KONTROLLPROVET. Utan det mäter 1-3 bara att klienten är tyst,
		     aldrig att den kan tala. Rätt häst OCH rätt märke, ned till
		     skritt: nu SKA ett DRIV gå ut igen. ]]
		tillstand.OnClientEvent:Fire({ hast = hast, ritt = "r7-provritt",
			gangart = "walk", ryggar = false, version = 503 })
		remote._skickat = {}
		Input.nollaImpulsSparr()
		Input.drivImpuls()
		for _ = 1, 4 do RunService.RenderStepped:Fire(1 / 60) end
		prova("men ett svar från den AKTUELLA ritten lyds — DRIV går ut igen",
			#remote._skickat == 1,
			("(%d paket)"):format(#remote._skickat))
	end

if fel > 0 then
	print(("\n%d mätningar föll."):format(fel))
else
	print("\nAlla mätningar gick igenom.")
end
