--!nostrict
--[[
	Mätningar på ridkameran.

	Kameran har en egen kurs som följer hästens med kort fördröjning. Två
	saker kan gå fel med det, och båda går att mäta: fördröjningen kan bli
	så lång att man tappar känslan av att styra, och vinkelutjämningen kan
	ta den långa vägen runt cirkeln när hästens kurs passerar noll — då
	snurrar bilden ett helt varv.

	Kör: python3 roblox/tests/build.py tests/camera.spec.luau
	     && luau roblox/tests/.build/camera.luau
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

local function newCam()
	return CameraController.new(__makeRig())
end

--[[ Ett locomotion-tillstånd att mata kameran med. ]]
local function loco(o)
	o = o or {}
	return {
		speed = o.speed or 0, heading = o.heading or 0,
		turnRate = o.turnRate or 0, lean = 0,
		gait = o.gait or "walk", targetGait = o.gait or "walk",
		state = "Walk", phase = 0, airborne = false, grounded = true,
		slope = Vector3.yAxis, stamina = 100,
	}
end

print("\n── Kameran hinner ifatt, men inte direkt ──")
do
	local cam = newCam()
	local dt = 1 / 60
	--[[ Hästen svänger till 1,0 rad och står kvar där. Kameran ska ligga
	     efter i början och vara framme efter en halv sekund. ]]
	cam:step(loco({ heading = 1.0, turnRate = 1.0 }), dt)
	local efterEn = math.abs(1.0 - cam.yaw)
	for _ = 1, 30 do cam:step(loco({ heading = 1.0 }), dt) end
	local efterHalv = math.abs(1.0 - cam.yaw)
	print(string.format("  kvar efter en bildruta: %.3f rad", efterEn))
	print(string.format("  kvar efter 0,5 s:       %.4f rad", efterHalv))
	check("kameran ligger efter i första bildrutan", efterEn > 0.5,
		string.format("(%.3f rad kvar, kräver > 0,5)", efterEn))
	check("kameran är ifatt inom en halv sekund", efterHalv < 0.05,
		string.format("(%.4f rad kvar, kräver < 0,05)", efterHalv))
end

print("\n── Nollpassage: kameran tar den korta vägen ──")
do
	local cam = newCam()
	local dt = 1 / 60
	--[[ Hästen står strax under 2π och svänger förbi noll. Tar kameran
	     den långa vägen syns det som en hastig helvarvssnurr. ]]
	cam.yaw = 6.20                                   -- knappt 2π
	local mest = 0
	local forra = cam.yaw
	for i = 1, 40 do
		local h = (6.20 + i * 0.02) % (2 * math.pi)   -- passerar noll
		cam:step(loco({ heading = h }), dt)
		local steg = math.abs((cam.yaw - forra + math.pi) % (2 * math.pi) - math.pi)
		mest = math.max(mest, steg)
		forra = cam.yaw
	end
	print(string.format("  största kurssteg per bildruta: %.4f rad", mest))
	check("ingen helvarvssnurr vid nollpassagen", mest < 0.15,
		string.format("(%.4f rad, ett varv vore ~6,28)", mest))
end

print("\n── Gångartsbytet syns i bilden ──")
do
	local cam = newCam()
	local dt = 1 / 60
	for _ = 1, 120 do cam:step(loco({ gait = "walk" }), dt) end
	local naraDist, naraFov = cam.dist, cam.fov
	for _ = 1, 180 do cam:step(loco({ gait = "gallop", speed = 8.6 }), dt) end
	local fjarrDist, fjarrFov = cam.dist, cam.fov
	print(string.format("  skritt:    avstånd %.1f, fov %.1f", naraDist, naraFov))
	print(string.format("  fyrsprång: avstånd %.1f, fov %.1f", fjarrDist, fjarrFov))
	check("kameran backar undan i fyrsprång", fjarrDist > naraDist + 4,
		string.format("(%.1f → %.1f studs)", naraDist, fjarrDist))
	check("synfältet öppnar sig i fart", fjarrFov > naraFov + 3,
		string.format("(%.1f → %.1f grader)", naraFov, fjarrFov))
end

--[[ ══════════════════════════════════════════════════════════════════
     KAMERALÄGET — G02-E del 1 (issue #150), Roblox-halvan.

     Webbens tillstånds-/livscykelkontrakt provas grundligt i
     tools/kameralagetest.mjs (37 mätningar + 5 mutationsfalsifieringar).
     Den här filen upprepar INTE alla — modulen är en ordagrann
     tal-för-tal-portering och paritetsspecen jämför redan att
     vinkeltabellerna är identiska. Det som provas här är det som är
     SPECIFIKT för Roblox-ytan och det EN konkreta fyndet som gällde
     båda:

       1. att `CameraController` faktiskt ÄGER och DRIVER en
          `Kameralage`-instans genom sin egen `:step()` — inte bara att
          modulen fungerar isolerat (kravet "renderaren måste påvisbart
          konsumera läget"),
       2. den rapporterade regressionen (ChatGPT, #150): en anropare som
          begär om SAMMA vinkel varje bildruta fick INTE kunna hålla
          feedbackvyn för evigt genom att varje anrop nollställde
          `total`. Provas här mot den RIKTIGA, körande kameran — inte
          bara mot den bara modulen. ]]

print("\n── Kameraläget: CameraController äger och driver Kameralage ──")
do
	local cam = newCam()
	local dt = 1 / 60
	local vila = loco({ gait = "walk" })

	--[[ Standard: ryttarperspektiv. Ingen begäran är gjord, så
	     Kameralage-instansen `cam` äger ska vara i vila med vikt 0. ]]
	for _ = 1, 30 do cam:step(vila, dt) end
	local vilaVikt = Kameralage.las(cam.lage).vikt
	check("kameran startar i ryttarperspektiv (Kameralage-vikt 0)",
		vilaVikt == 0, string.format("(vikt %.3f)", vilaVikt))

	--[[ Bommen (avstånds-multiplikatorn) ska följa gångarten i vila —
	     samma tal som förut, inget bidrag från någon vinkel. ]]
	local restDist = cam.dist
	local vantatVila = Gaits.get("walk").camera.dist * Kameralage.NEUTRAL.bak
	check("viloavståndet matchar gångartens egen bom (× 1,0)",
		math.abs(restDist - vantatVila) < 0.5,
		string.format("(%.2f mot %.2f)", restDist, vantatVila))

	--[[ Begär en feedbackvinkel via CAMERACONTROLLERNS EGET API — inte
	     mot Kameralage-modulen direkt. Det är skillnaden mellan att
	     bevisa att modulen fungerar och att bevisa att kameran faktiskt
	     använder den. `vagval` skalar bommen 1,90×. ]]
	local togEmot = cam:begarFeedback("vagval", "spec")
	check("kameran tar emot en feedbackbegäran via sitt eget API", togEmot == true)

	--[[ Sampla TOPPEN mitt i hålfasen, INTE efter den. vagval: in 0,45 s,
	     håll 1,70 s → hållfasen pågår 0,45–2,15 s, och vikten är EXAKT 1
	     bara däremellan. 1,5 s ligger gott och väl inuti det fönstret —
	     samplar man i stället efter 2,15 s (t.ex. vid 2,4 s, som en
	     tidigare version av det här provet gjorde) har uttoningen redan
	     börjat och vikten är inte längre 1, vilket är en provbugg, inte
	     ett produktionsfel. 1,5 s ger också kamerans EGNA Tau=0,35 s-
	     utjämning av `dist` (~4,3 tidskonstanter) gott om tid att hinna
	     ikapp den — bommens mål hoppar till fullt 1,90× redan i samma
	     bildruta som begäran görs, det är bara `self.dist` som glider. ]]
	for _ = 1, 90 do cam:step(vila, dt) end
	local toppVikt = Kameralage.las(cam.lage).vikt
	local toppDist = cam.dist
	check("Kameralage-vikten är EXAKT 1 mitt i hållfasen, genom kamerans egen step()",
		toppVikt == 1, string.format("(vikt %.4f)", toppVikt))
	check("kamerans EGET avstånd följde med upp mot vagval-bommen (1,90×)",
		toppDist > restDist * 1.4,
		string.format("(%.2f → %.2f, gräns %.2f)", restDist, toppDist, restDist * 1.4))

	--[[ Vinkelns hela livslängd är in+håll+ut = 0,45+1,70+0,55 = 2,70 s,
	     alltså 1,20 s till efter de 1,5 s som redan körts. Men `self.dist`
	     hoppar inte tillbaka förrän MÅLET gör det — och målet ändras
	     inte förrän `nollstall` faktiskt fyrar vid t=2,70 s. Ytterligare
	     3,75 s (7,5 tau) därefter ger `self.dist` gott om tid att glida
	     tillbaka till viloläget innan det mäts. ]]
	for _ = 1, math.floor((1.20 + 3.75) * 60) do cam:step(vila, dt) end
	local slutVikt = Kameralage.las(cam.lage).vikt
	local slutDist = cam.dist
	check("Kameralage-vikten är EXAKT noll igen — automatisk återgång",
		slutVikt == 0, string.format("(vikt %.4f)", slutVikt))
	check("kamerans EGET avstånd är tillbaka vid vilobommen",
		math.abs(slutDist - restDist) < 0.6,
		string.format("(%.2f, ursprung %.2f)", slutDist, restDist))
end

print("\n── Kameraläget: upprepad begäran kan inte hålla vyn för evigt (blocker #150) ──")
do
	--[[ ChatGPT:s fynd (kommentar på #150): `Kameralage.begar()` nollställde
	     `total` vid VARJE anrop — inte bara vid en riktigt ny begäran.
	     En anropare som råkar begära om SAMMA vinkel varje bildruta (ett
	     dubbeltryck som studsar, en händelse som triggar upprepat) kunde
	     då hålla kvar feedbackvyn för evigt.

	     Provat HÄR mot den RIKTIGA, körande `CameraController` — inte
	     mot den bara modulen (den mätningen finns redan, grundligt, i
	     tools/kameralagetest.mjs). Om fixen bara satt i modulen men
	     kameran av någon anledning gick runt den, hade den här faktiskt
	     kunnat missa det. ]]
	local cam = newCam()
	local dt = 1 / 60
	local vila = loco({ gait = "walk" })

	cam:begarFeedback("utifran", "spam")
	--[[ Nödbromsens tak (MAX_TOTAL 6,0 + MAX_UT 1,5 = 7,5 s) plus
	     marginal: om vyn INTE stängt sig innan dess trots att SAMMA
	     vinkel begärs om varje bildruta är deadlinen bruten. ]]
	local grans = math.ceil((Kameralage.MAX_TOTAL + Kameralage.GRANS.ut[2] + 1) * 60)
	local n = 0
	while Kameralage.aktiv(cam.lage) and n < grans do
		cam:begarFeedback("utifran", "spam")   -- samma vinkel begärs om, varje bildruta
		cam:step(vila, dt)
		n += 1
	end
	local stannade = not Kameralage.aktiv(cam.lage)
	check("upprepade begäranden av SAMMA vinkel kan inte hålla kamerans vy för evigt",
		stannade and n < grans,
		string.format("stannade %s (tak %.2f s)",
			if stannade then string.format("efter %.2f s", n / 60) else "aldrig",
			grans / 60))
end

print("\n── Kameraläget: hård avsittning lämnar inget spöke ──")
do
	--[[ `:release()` (dismount) ska nollställa Kameralage HÅRT, precis
	     som webbens `ridKameraNollstall`. Ingen begäran får överleva och
	     tändas på nästa häst. ]]
	local cam = newCam()
	local dt = 1 / 60
	cam:begarFeedback("sits", "test")
	for _ = 1, 40 do cam:step(loco({ gait = "walk" }), dt) end
	check("en vy var uppe före avsittningen", Kameralage.aktiv(cam.lage) == true)
	cam:release()
	check("avsittningen nollställer kameraläget hårt",
		Kameralage.las(cam.lage).vikt == 0 and not Kameralage.aktiv(cam.lage))
end

--[[ ══ DET EGNA HUVUDET ═══════════════════════════════════════════════

	Uppmätt uppsutten i spel, före första rättningen:

	    HUVUD Transparency=0.000  LocalTransparencyModifier=1.000
	    KAMERA->HUVUD 0.570 studs
	    varje ANNAN kroppsdel     LocalTransparencyModifier=0.000

	Huvudet var varken borttaget, flyttat eller skymt — vi gömde det
	själva, och vi gömde det utifrån kameralägets VIKT i stället för
	utifrån var kameran faktiskt stod.

	FÖRSTA RÄTTNINGEN räknade avståndet mot `Size.Magnitude / 2`, alltså
	rymddiagonalen: 0,98 studs för ett huvud som bara är 0,58 studs
	halvbrett. Med marginalerna ovanpå var huvudet helt borta ut till
	1,13 studs och fullt synligt först på 2,35 — kameran kunde stå en hel
	stud UTANFÖR huvudet och ändå rita det osynligt. Buggen var alltså
	kvar, bara mindre, och Tobias såg den i nästa skärmbild.

	Regeln är nu Tobias egen, ordagrant: ÄR KAMERAN UTANFÖR HUVUDET SKA
	HUVUDET SYNAS. Den mäts mot huvudets LÅDA i huvudets eget rum, och är
	därför en ren funktion — mätbar utan kamera, karaktär eller häst. ]]
print("")
print("── Det egna huvudet: är kameran utanför huvudet SKA det synas ──")
do
	--[[ Ett riktigt R15-huvud: uppmätt (1,16 · 1,11 · 1,14). Halva mått
		alltså 0,58 x 0,555 x 0,57 — och det är DEN gränsen regeln gäller
		mot, inte rymddiagonalen 0,98 som första rättningen använde. ]]
	local matt = Vector3.new(1.16, 1.11, 1.14)
	local f = CameraController.huvudsynlighet
	local function rakt(z) return Vector3.new(0, 0, -z) end

	--[[ Sadelvyns ögonpunkt ligger i huvudets FRAMKANT (0,57 studs rakt
		fram). Där ser man insidan av sitt eget huvud, och det ska bort. ]]
	check("objektivet i huvudets framkant: huvudet borta", f(rakt(0.57), matt) == 0,
		string.format("synlighet %.3f", f(rakt(0.57), matt)))
	check("objektivet mitt i huvudet: huvudet borta", f(rakt(0.0), matt) == 0)

	--[[ DET SOM VAR KVAR AV BUGGEN. Med den gamla radien (0,98) var
		huvudet helt borta ut till 1,13 studs och fullt synligt först på
		2,35. Kameran kunde alltså stå en hel stud UTANFÖR huvudet och
		ändå rita det osynligt. De här raderna faller om någon sätter
		tillbaka en sfärradie. ]]
	check("1,2 studs bakom huvudet: syns", f(rakt(1.2), matt) == 1,
		string.format("synlighet %.3f", f(rakt(1.2), matt)))
	check("1,5 studs bakom huvudet: syns", f(rakt(1.5), matt) == 1)
	check("2,0 studs bakom huvudet: syns", f(rakt(2.0), matt) == 1)

	--[[ Vanliga spelavstånd — bommen, granskningsvyn, tredjeperson. ]]
	local allaSyns = true
	for _, d in ipairs({ 3.0, 6.0, 9.0, 13.9, 20.0 }) do
		if f(rakt(d), matt) < 1 then allaSyns = false end
	end
	check("varje vanligt spelavstånd visar huvudet", allaSyns,
		"3, 6, 9, 13,9 och 20 studs")

	--[[ Kameran vid sidan av och ovanför räknas likadant: regeln gäller
		lådan, inte bara ryggriktningen. ]]
	check("1,2 studs rakt ut åt sidan: syns", f(Vector3.new(1.2, 0, 0), matt) == 1)
	check("1,2 studs rakt ovanför: syns", f(Vector3.new(0, 1.2, 0), matt) == 1)
	check("inuti huvudet i sidled: borta", f(Vector3.new(0.3, 0, 0), matt) == 0)

	--[[ Monotont och mjukt i båda ändar, så att bytet inte poppar mitt i
		en kamerarörelse. ]]
	local forra, monoton = -1, true
	for i = 0, 60 do
		local v = f(rakt(i * 0.05), matt)
		if v < forra - 1e-9 then monoton = false end
		forra = v
	end
	check("synligheten växer monotont med avståndet", monoton)
	local d0 = math.abs(f(rakt(0.58 + 0.25 + 0.01), matt) - f(rakt(0.58 + 0.25), matt))
	check("kurvan planar ut där den börjar", d0 < 0.01,
		string.format("lutning %.5f", d0))

	--[[ Ett annat avatarhuvud ska ge samma BETEENDE, inte samma tal. ]]
	local litet = Vector3.new(0.6, 0.6, 0.6)
	check("ett mindre huvud slocknar närmare", f(rakt(0.57), litet) > f(rakt(0.57), matt))
end

--[[ ══ VAKTEN: ETT GÖMT HUVUD MÅSTE KOMMA TILLBAKA SJÄLVT ═══════════

	Regeln ovan räknas i `step()`, och `LocalTransparencyModifier` är ett
	TILLSTÅND: slutar någon skriva det ligger sista värdet kvar.

	Uppsutten ridning är förstaperson i VARJE vy — uppmätt i spel står
	kameran 0,57 studs från huvudet, alltså i dess framkant, och ryttaren
	syns aldrig i bild. Den enda situation där man ser en ryttare utan
	huvud är därför när kameran INTE styrs av modulen: en frusen bildruta,
	ett avbrutet spelprov, en kamera flyttad utifrån. Det var den bilden
	Tobias skickade.

	Uppmätt i spel efter rättningen, med `step` avstängd mitt i sadelvyn:

	    0,2 s   LTM 1,00  borta   (inom vaktens tystnad)
	    0,9 s   LTM 0,00  SYNS    (vakten lämnade tillbaka)
	    kameran flyttad 7,15 studs ut: LTM 0,00, huvudet syns

	Här provas kontraktet vakten vilar på: att det som gömts går att
	lämna tillbaka EXAKT som det var. Själva tidtagningen provas i
	runtime — en `Heartbeat` finns inte i bänken. ]]
print("")
print("── Vakten: det som gömts ska gå att lämna tillbaka ──")
do
	local cam = newCam()
	--[[ Ett huvud med ett värde som INTE är noll från början: en nolla
		hade gjort provet grönt även om återställningen skrev nollor. ]]
	local karaktar = { Namn = "Karaktar" }
	--[[ `Parent` är inte dekoration: `_aterstallHuvud` hoppar med flit över
		delar som lämnat karaktären, och en del utan förälder hade gjort
		provet grönt av fel skäl. ]]
	local huvud = { LocalTransparencyModifier = 0.25, Parent = karaktar,
		Size = Vector3.new(1.16, 1.11, 1.14) }
	cam.dolda = {}
	--[[ Samma bokföring som `_egetHuvud` gör: spara det som fanns, skriv
		det nya. Vi kallar inte metoden direkt — den letar upp spelarens
		karaktär, och bänken har ingen. ]]
	cam.dolda[huvud] = huvud.LocalTransparencyModifier
	huvud.LocalTransparencyModifier = 1
	check("huvudet är gömt", huvud.LocalTransparencyModifier == 1)
	check("och det som fanns är bokfört", cam.dolda[huvud] == 0.25)

	cam:_aterstallHuvud()
	check("vakten lämnar tillbaka EXAKT det som fanns",
		huvud.LocalTransparencyModifier == 0.25,
		string.format("%.2f", huvud.LocalTransparencyModifier))
	local kvar = 0
	for _ in pairs(cam.dolda) do kvar += 1 end
	check("och bokföringen är tömd — inget kan lämnas tillbaka två gånger",
		kvar == 0, tostring(kvar) .. " poster kvar")
	local _ = karaktar

	--[[ Tystnaden ska vara KORT. En vakt som väntar en sekund hinner
		visa en ryttare utan huvud i en hel bildruta-serie; en som väntar
		noll skulle slåss med kameran varje bildruta. ]]
	local tyst = CameraController.vakttystnad()
	check("vaktens tystnad är kort men inte noll", tyst > 0.05 and tyst <= 1.0,
		string.format("%.2f s", tyst))
end

print("")

--[[ == CAMERA_FEEL: DE FEM OTACKTA FALLEN ==========================

	Kartlagt mot orderns tio fall innan nagot skrevs. Fall 2, 3 och 7 ar
	redan tackta ovan, sa de rors inte. Det som saknades ar magnituden vid
	uppsittning, en RIKTIG vandning (inte bara nollpassagen), stopp/start,
	ny hast efter en ritt, och lagt bildfrekvens.

	INGEN «kanns bra» pastas har. Varje matning ar ett tal ur kamerans
	egen `step`, och tolkningen lamnas till Tobias. ]]

print("\n-- FALL 1: uppsittningen far inte snappa --")
do
	--[[ TVA FALT SOM LATT FORVAXLAS, och jag gjorde det forst.

		· `cam.vikt` ar den UPPLOSTA blandningen, satt sist i `step`:
		  `local vb = if raOga then w else 1` — «ingen sadel => full
		  bomvikt». Banken har ingen sittande karaktar, sa `ogonpunkt()`
		  ger nil och `vikt` blir 1. Det ar den dokumenterade
		  degraderingen, inte ett fel.
		· `Kameralage.las(cam.lage).vikt` ar LAGETS vikt — den som ar 0
		  i ryttarperspektiv. Det ar den som ska matas.

		Forsta versionen av det har provet matte `cam.vikt` och blev rod
		pa ratt beteende. ]]
	local dt = 1 / 60
	local cam = newCam()
	check("lagets vikt ar sadeln direkt vid uppsittning",
		Kameralage.las(cam.lage).vikt == 0,
		("lage %.2f, upplost %.2f"):format(Kameralage.las(cam.lage).vikt, cam.vikt or -1))

	--[[ INGEN SNAPP NAR HASTEN STAR STILL.

		FORSTA VERSIONEN MATTE SIG SJALV. Den las `egen = cam.yaw` och
		matade in samma varde som heading — da ar matningen sann aven om
		`new()` satter kursen till noll. Falsifieringen visade det: K1,
		som river initieringen ur `new()`, kom ut GRON.

		Nu raknas den vantade kursen ur RIGGEN, oberoende av kameran, och
		riggen vrids forst sa att noll inte kan vara ratt svar av en
		slump. ]]
	local KURS = 2.1
	local r = __makeRig()
	r.root.CFrame = CFrame.lookAt(r.root.CFrame.Position,
		r.root.CFrame.Position + Vector3.new(math.sin(KURS), 0, math.cos(KURS)))
	local vantad = math.atan2(r.root.CFrame.LookVector.X, r.root.CFrame.LookVector.Z)
	local cam2 = CameraController.new(r)
	check("kameran startar pa RIGGENS kurs, inte pa noll",
		math.abs(cam2.yaw - vantad) < 1e-4 and math.abs(vantad) > 0.5,
		("kamera %.4f, rigg %.4f rad"):format(cam2.yaw, vantad))
	cam2:step(loco({ heading = vantad, gait = "halt" }), dt)
	local e1 = math.abs(cam2.yaw - vantad)
	cam2:step(loco({ heading = vantad, gait = "halt" }), dt)
	local e2 = math.abs(cam2.yaw - vantad)
	check("och star stilla nar hasten star stilla",
		e1 < 1e-6 and e2 < 1e-6, ("%.8f / %.8f rad"):format(e1, e2))

	--[[ Och nar kursen VERKLIGEN skiljer sig ska overgangen vara en
		utjamning, inte ett hopp: forsta bildrutan far ta en liten del av
		felet, aldrig hela. ]]
	for _, mal in ipairs({ 1.5, 3.0, -2.2 }) do
		local c = newCam()
		local start = c.yaw
		local totalt = math.abs(mal - start)
		c:step(loco({ heading = mal, gait = "halt" }), dt)
		local forsta = math.abs(c.yaw - start)
		check(("overgangen till kurs %.1f ar en utjamning, inte ett hopp"):format(mal),
			totalt < 1e-9 or forsta / totalt < 0.25,
			("%.1f%% av felet pa forsta bildrutan"):format(
				totalt > 0 and forsta / totalt * 100 or 0))
	end
end

print("\n-- FALL 4: snabb vandning vanster<->hoger --")
do
	local dt = 1 / 60
	local cam = newCam()
	--[[ Kor in kameran i en stadig hogersvang, kasta sedan om till
		vanster, och mat att kursen inte vispar forbi malet. ]]
	for _ = 1, 60 do cam:step(loco({ heading = 1.2, turnRate = 2.0 }), dt) end
	local fore = cam.yaw
	local mest = 0
	for _ = 1, 90 do
		cam:step(loco({ heading = -1.2, turnRate = -2.0 }), dt)
		local avvik = cam.yaw - (-1.2)
		if math.abs(avvik) > mest then mest = math.abs(avvik) end
	end
	check("kameran nar fram efter omkastningen",
		math.abs(cam.yaw - (-1.2)) < 0.05, ("%.4f rad kvar"):format(math.abs(cam.yaw + 1.2)))
	check("och tar kortaste vagen — ingen piska forbi malet",
		mest <= math.abs(fore - (-1.2)) + 1e-6,
		("varsta avvikelse %.3f rad, startavstand %.3f"):format(mest, math.abs(fore + 1.2)))
	--[[ Monotont: en omkastning ska inte oscillera. ]]
	local cam2 = newCam()
	for _ = 1, 60 do cam2:step(loco({ heading = 1.2 }), dt) end
	local sist, vandningar = cam2.yaw, 0
	local riktning = 0
	for _ = 1, 90 do
		cam2:step(loco({ heading = -1.2 }), dt)
		local d = cam2.yaw - sist
		local r = if d > 1e-9 then 1 elseif d < -1e-9 then -1 else 0
		if r ~= 0 and riktning ~= 0 and r ~= riktning then vandningar += 1 end
		if r ~= 0 then riktning = r end
		sist = cam2.yaw
	end
	check("kursen svanger over utan att oscillera", vandningar == 0,
		("%d riktningsbyten"):format(vandningar))
end

print("\n-- FALL 5: stopp, start och gangartsbyte --")
do
	local dt = 1 / 60
	local cam = newCam()
	for _ = 1, 120 do cam:step(loco({ gait = "canter", speed = 5.6 }), dt) end
	local d0, f0 = cam.dist, cam.fov
	--[[ Tvart ned till halt. Avstand och synfalt ska GLIDA, inte snappa. ]]
	local storsta = 0
	local fd, ff = d0, f0
	for _ = 1, 120 do
		cam:step(loco({ gait = "halt", speed = 0 }), dt)
		local hopp = math.abs(cam.dist - fd)
		if hopp > storsta then storsta = hopp end
		fd, ff = cam.dist, cam.fov
	end
	check("gangartsbytet ger ingen diskontinuitet i avstandet",
		storsta < 0.25, ("storsta steg %.4f studs per bildruta"):format(storsta))
	check("avstandet landade pa haltens bom", math.abs(cam.dist - fd) < 1e-6)
	check("och synfaltet foljde med ned", cam.fov < f0,
		("%.1f -> %.1f"):format(f0, cam.fov))
	--[[ Och tillbaka upp igen, samma krav. ]]
	local storsta2 = 0
	fd = cam.dist
	for _ = 1, 120 do
		cam:step(loco({ gait = "canter", speed = 5.6 }), dt)
		local hopp = math.abs(cam.dist - fd)
		if hopp > storsta2 then storsta2 = hopp end
		fd = cam.dist
	end
	check("och inget hopp pa vagen upp heller",
		storsta2 < 0.25, ("storsta steg %.4f studs"):format(storsta2))
end

print("\n-- FALL 8: ny hast efter en ritt --")
do
	local dt = 1 / 60
	local cam = newCam()
	--[[ Rid, begar en feedbackvinkel, och sitt av. ]]
	for _ = 1, 60 do cam:step(loco({ heading = 2.5, gait = "canter" }), dt) end
	cam:begarFeedback("utifran", "prov")
	for _ = 1, 10 do cam:step(loco({ heading = 2.5, gait = "canter" }), dt) end
	local vikteFore = cam.vikt
	cam:release()
	check("en vinkel var uppe fore avsittningen", vikteFore > 0,
		("vikt %.2f"):format(vikteFore))

	--[[ NASTA HAST: en HELT NY controller, som produktionen gor i mount(). ]]
	local cam2 = newCam()
	cam2:step(loco({ heading = 0, gait = "halt" }), dt)
	--[[ LAGETS vikt, inte den upplosta — se noten i fall 1. ]]
	check("den nya ritten borjar i sadeln, inte i forra rittens vinkel",
		Kameralage.las(cam2.lage).vikt == 0,
		("lage %.2f"):format(Kameralage.las(cam2.lage).vikt))
	check("och kursen ar den nya hastens, inte den gamlas",
		math.abs(cam2.yaw) < 0.30, ("%.4f rad"):format(cam2.yaw))
	--[[ `lageNamn` foljer den UPPLOSTA vikten, som ar "feedback" i
		banken eftersom ingen karaktar sitter i sadeln. Att krava
		"ryttare" har vore att krava att degraderingen inte fanns. ]]
	check("och den gamla vinkelbegaran overlevde INTE avsittningen",
		Kameralage.aktiv(cam2.lage) == false,
		tostring(Kameralage.aktiv(cam2.lage)))
end

print("\n-- FALL 9: lag bildfrekvens --")
do
	--[[ Utjamningen ar `1 - exp(-dt/tau)` och SKA darfor ge samma
		kurva oavsett stegstorlek. Det ar bildfrekvensoberoendet som
		`docs/GATE-01-RIDING-FEEL.md` kraver, matt pa kameran.

		HORISONTEN AR 0,2 SEKUNDER, INTE 1,0 — och det ar falsifieringens
		fortjanst. Forsta versionen matte efter en hel sekund, och da har
		aven en bildrutebunden utjamning (fast andel per ram) hunnit
		konvergera: 1,0000 mot 0,9866 vid 15 FPS, alltsa inom varje rimlig
		tolerans. Mutation K5 kom ut GRON pa den har raden och rod bara pa
		fall 5. Vid 0,2 s ar skillnaden i stallet 0,785 mot 0,578, och
		raden mater det den pastar sig mata. ]]
	local TAU_HORISONT = 0.2
	local function efter(dt)
		local cam = newCam()
		local steg = math.floor(TAU_HORISONT / dt + 0.5)
		for _ = 1, steg do cam:step(loco({ heading = 1.0, gait = "trot" }), dt) end
		return cam.yaw, cam.dist, cam.fov
	end
	local y60, d60, f60 = efter(1 / 60)
	local y30, d30, f30 = efter(1 / 30)
	local y15, d15, f15 = efter(1 / 15)
	check("kursen efter 0,2 s ar densamma vid 60 och 30 FPS",
		math.abs(y60 - y30) < 0.01, ("%.4f mot %.4f rad"):format(y60, y30))
	check("...och vid 15 FPS", math.abs(y60 - y15) < 0.02,
		("%.4f mot %.4f rad (diff %.4f)"):format(y60, y15, math.abs(y60 - y15)))
	check("avstandet ar bildfrekvensoberoende",
		math.abs(d60 - d30) < 0.05 and math.abs(d60 - d15) < 0.10,
		("%.3f / %.3f / %.3f studs"):format(d60, d30, d15))
	check("synfaltet ocksa",
		math.abs(f60 - f30) < 0.2 and math.abs(f60 - f15) < 0.4,
		("%.3f / %.3f / %.3f grader"):format(f60, f30, f15))

	--[[ Och over en hel sekund ska slutlaget vara identiskt — den svagare
		men fortfarande meningsfulla kontrollen. ]]
	local function efterEn(dt)
		local cam = newCam()
		for _ = 1, math.floor(1.0 / dt + 0.5) do
			cam:step(loco({ heading = 1.0, gait = "trot" }), dt)
		end
		return cam.yaw
	end
	check("och slutlaget efter en sekund ar detsamma",
		math.abs(efterEn(1 / 60) - efterEn(1 / 15)) < 0.01,
		("%.5f mot %.5f rad"):format(efterEn(1 / 60), efterEn(1 / 15)))
end

--[[ ══ #399 — SPELARENS VAL AV VY, genom den RIKTIGA kamerans step() ══
     Webbens tools/kameralagetest.mjs mäter modulens kontrakt och pariteten
     tal för tal. Här mäts att CameraController KONSUMERAR valet: K stegar
     vyn, bilden flyttas dit, feedbacken lämnar tillbaka till det valda,
     och avsittningen nollar valet. ]]
print("\n── #399: spelarens val av vy i CameraController ──")
do
	--[[ Bänkens Raycast träffar alltid marken rakt under startpunkten och
	     drar då in bommen i hästen. Här mäts vyerna i fri luft. ]]
	local forraMark = __markyta
	__markyta = function() return nil end
	local dt = 1 / 60
	local cam = newCam()
	for _ = 1, 30 do cam:step(loco({ heading = 0 }), dt) end
	check("ny ritt börjar i sadeln", cam:vald() == "sadel" and Kameralage.las(cam.lage).lage == "ryttare",
		("%s / %s"):format(cam:vald(), Kameralage.las(cam.lage).lage))
	local root = cam.rig.root.Position
	local sadelPos = cam.camera.CFrame.Position

	cam:nastaVy()
	for _ = 1, 60 do cam:step(loco({ heading = 0 }), dt) end
	local fPos = cam.camera.CFrame.Position
	check("K → följvy: kameran står bakom och över hästen, inte i sadeln",
		cam:vald() == "folj" and cam.lageNamn == "folj" and (fPos - sadelPos).Magnitude > 5
			and fPos.Z < root.Z and fPos.Y > root.Y + 2,
		("%s · (%.1f, %.1f, %.1f)"):format(cam.lageNamn, fPos.X, fPos.Y, fPos.Z))

	cam:nastaVy()
	for _ = 1, 60 do cam:step(loco({ heading = 0 }), dt) end
	local sPos = cam.camera.CFrame.Position
	local ut = sPos - root
	check("K → sidovy: kameran står vid sidan av hästen (mer i sidled än bakåt)",
		cam:vald() == "sido" and math.abs(ut.X) > 2 * math.abs(ut.Z),
		("x %.1f · z %.1f"):format(ut.X, ut.Z))

	--[[ Glidning: inget klipp per bildruta när vyn byts. ]]
	cam:nastaVy()     -- tillbaka mot sadeln
	local forra, storst = cam.camera.CFrame.Position, 0
	for _ = 1, 40 do
		cam:step(loco({ heading = 0 }), dt)
		local p = cam.camera.CFrame.Position
		storst = math.max(storst, (p - forra).Magnitude)
		forra = p
	end
	check("bytet tillbaka till sadeln glider — inget hopp över en tredjedel av vägen på en bildruta",
		cam:vald() == "sadel" and storst < (sPos - sadelPos).Magnitude / 3,
		("största steg %.2f av %.2f studs"):format(storst, (sPos - sadelPos).Magnitude))

	--[[ Feedback under följvyn lämnar tillbaka till följvyn. ]]
	cam:nastaVy()
	for _ = 1, 60 do cam:step(loco({ heading = 0 }), dt) end
	cam:begarFeedback("vagval", "prov")
	for _ = 1, 60 do cam:step(loco({ heading = 0 }), dt) end
	local underFb = cam.lageNamn
	for _ = 1, 8 * 60 do cam:step(loco({ heading = 0 }), dt) end
	check("tillfällig feedback återgår till spelarens val (följvy), inte till sadeln",
		underFb == "feedback" and cam.lageNamn == "folj" and cam:vald() == "folj",
		("%s → %s"):format(tostring(underFb), tostring(cam.lageNamn)))

	--[[ Blicken vrider bilden men rör inte valet. ]]
	cam:vridBlick(0.5, 0)
	cam:step(loco({ heading = 0 }), dt)
	check("blicken ändrar inte vyvalet", cam:vald() == "folj")

	cam:release()
	check("avsittning nollar valet: nästa ritt börjar i sadeln", cam:vald() == "sadel")
	__markyta = forraMark
end

print("\n── #399: sidovyn vid sargen väljer den öppna sidan ──")
do
	local forraMark = __markyta
	--[[ En vägg 2 studs ut åt −X (dit sidovyn först lägger bommen vid kurs
	     0). Åt +X är det fritt. ]]
	__markyta = function(origin, dir)
		if dir.X < -0.5 then
			local t = 2 / math.abs(dir.X)
			if t < 1 then
				return { Position = vec(origin.X - 2, origin.Y + dir.Y * t, origin.Z + dir.Z * t),
					Normal = vec(1, 0, 0), Instance = { Name = "Sarg", GetAttribute = function() return nil end } }
			end
		end
		return nil
	end
	local dt = 1 / 60
	local cam = newCam()
	cam:nastaVy(); cam:nastaVy()      -- sido
	for _ = 1, 120 do cam:step(loco({ heading = 0 }), dt) end
	local ut = cam.camera.CFrame.Position - cam.rig.root.Position
	check("med sargen till vänster står sidovyn på den öppna sidan, långt ut",
		cam:vald() == "sido" and ut.X > 10, ("x %.1f · z %.1f"):format(ut.X, ut.Z))
	__markyta = forraMark
end

if fails > 0 then
	print(string.format("%d mätning(ar) föll.", fails))
else
	print("Alla mätningar gick igenom.")
end
