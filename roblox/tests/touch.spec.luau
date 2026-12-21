--!nostrict
--[[
	Mätningar på pekkontrakten.

	Gesterna går inte att köra utanför Studio, men allt under dem gör det:
	spakens kurva är en ren funktion, och `Input` är en ren tillståndsmaskin.
	Det som mäts här är alltså precis det review 02 kräver bevis för — att
	tre spaklägen ger tre skilda avsikter, att ett släpp nollar, och att
	tangent och gamepad inte regredierar.

	Kör: python3 roblox/tests/build.py tests/touch.spec.luau
	     && luau roblox/tests/.build/touch.spec.luau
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

local R = TouchControls.RADIE

--[[ Nollställ mellan mätningarna: Input är en modul med delat tillstånd. ]]
--[[ ══ EN STYRD KLOCKA ═══════════════════════════════════════════════

     DRIV och BROMS har en spärr på `Input.IMPULS_SPARR` sekunder, och den
     är hela poängen med impulsmodellen: ett tryck ska vara EN hjälp, inte
     tre steg i trappan för den som hamrar.

     En spärr som bara går att mäta med riktig tid går bara att mäta åt ett
     håll — att andra trycket stoppas. Att det SLÄPPS IGENOM när tiden gått
     hade krävt att sviten sover 0,6 s per mätning. Klockan är därför
     utbytbar i `Input`, och provet flyttar den själv. ]]
local klocka = 1000.0
Input._klocka = function() return klocka end
local function ticka(sekunder: number)
	klocka += sekunder
end
--[[ Ett steg längre fram än spärren, så nästa impuls garanterat går in. ]]
local function efterSparren()
	ticka(Input.IMPULS_SPARR + 0.01)
end

local function nollstall()
	Input.unbind()
	__setStick(nil)
	Input.bind()
	--[[ `bind` nollar spärren till `-math.huge`; klockan flyttas ändå
	     framåt så att inget prov ärver föregående provs tidslinje. ]]
	efterSparren()
end

print("\n── Spaken är analog, inte fyra knappar i en cirkel ──")
do
	--[[ Kravet ur reviewen: 25, 50 och 100 % vågrätt utslag ska ge tre
	     monotont skilda styrvärden. Samma tre nivåer webben mäter med
	     riktiga pekhändelser. ]]
	local rader = {}
	for _, andel in { 0.25, 0.50, 1.00 } do
		local _, steer = TouchControls.axis(R * andel, 0, R)
		table.insert(rader, { andel = andel, steer = steer })
	end
	print("  spakutslag   styravsikt")
	for _, r in rader do
		print(string.format("  %3d %%        %.4f", r.andel * 100, r.steer))
	end
	check("tre spaklägen ger tre monotont skilda avsikter",
		rader[1].steer < rader[2].steer and rader[2].steer < rader[3].steer,
		string.format("(%.4f < %.4f < %.4f)", rader[1].steer, rader[2].steer, rader[3].steer))
	check("fullt utslag ger full avsikt", math.abs(rader[3].steer - 1) < 1e-9,
		string.format("(%.6f)", rader[3].steer))
	--[[ Ett litet utslag ska vara litet. En kurva som ger 0,6 på 25 % är
	     en knapp med rundade hörn. ]]
	check("kvartsutslag är en linjekorrigering, inte en volt",
		rader[1].steer > 0.01 and rader[1].steer < 0.15,
		string.format("(%.4f)", rader[1].steer))
end

print("\n── Tecken, dödzon och diagonal ──")
do
	local _, hoger = TouchControls.axis(R, 0, R)
	local _, vanster = TouchControls.axis(-R, 0, R)
	check("höger är positivt, vänster negativt", hoger > 0 and vanster < 0,
		string.format("(%.3f / %.3f)", hoger, vanster))
	check("vänster speglar höger", math.abs(hoger + vanster) < 1e-9)

	local fram = select(1, TouchControls.axis(0, -R, R))
	local bak = select(1, TouchControls.axis(0, R, R))
	check("uppåt är framåt, nedåt är bakåt", fram > 0 and bak < 0,
		string.format("(%.3f / %.3f)", fram, bak))

	--[[ Dödzonen: tummen darrar, hästen ska inte svara. ]]
	local _, darr = TouchControls.axis(R * 0.05, 0, R)
	check("små darrningar inom dödzonen ger noll", darr == 0,
		string.format("(5 %% utslag → %.6f)", darr))

	--[[ Diagonalen får inte vara snabbare än rakt fram — samma fel som ett
	     oklampat WASD gör. ]]
	local dF, dS = TouchControls.axis(R, -R, R)
	local langd = math.sqrt(dF * dF + dS * dS)
	check("diagonalen är inte snabbare än rakt fram", langd <= 1 + 1e-9,
		string.format("(längd %.4f)", langd))

	check("spak utan radie ger noll i stället för att dela med noll",
		select(1, TouchControls.axis(10, 10, 0)) == 0)
end

print("\n── Släpp nollar båda axlarna på en gång ──")
do
	nollstall()
	Input.setTouch(TouchControls.axis(R * 0.8, -R * 0.8, R))
	local i1 = Input.consume()
	check("spaken når fram till avsikten", math.abs(i1.steer) > 0.1 and i1.forward > 0.1,
		string.format("(forward %.3f, steer %.3f)", i1.forward, i1.steer))
	Input.setTouch(0, 0)
	local i2 = Input.consume()
	check("släppet nollar båda axlarna direkt",
		i2.forward == 0 and i2.steer == 0,
		string.format("(forward %.6f, steer %.6f)", i2.forward, i2.steer))
end

print("\n── Gångart och hopp ──")
do
	nollstall()
	check("DRIV går in", Input.drivImpuls() == true)
	local a = Input.consume()
	local b = Input.consume()
	check("ett tryck uppåt ger exakt ett gångartsbyte",
		a.gaitUp and not b.gaitUp)
	--[[ BROMS direkt efter DRIV ska gå igenom. Spärren är PER HANDLING:
	     att ta tillbaka en hjälp man nyss gav är ridning, att hamra på
	     samma hjälp är det inte. ]]
	check("BROMS går in direkt efter DRIV — spärren är per handling",
		Input.bromsImpuls() == true)
	local c = Input.consume()
	local d = Input.consume()
	check("ett tryck nedåt ger exakt ett gångartsbyte",
		c.gaitDown and not d.gaitDown)
	--[[ Ett tryck ska bäras av exakt en bildruta och sedan vara borta. Utan
	     flanktriggningen skulle en hjälp rusa genom skritt–trav–galopp så
	     länge flaggan låg kvar. ]]
	efterSparren()
	Input.drivImpuls()
	local barande, efterat = 0, 0
	for i = 1, 31 do
		if Input.consume().gaitUp then
			if i == 1 then barande += 1 else efterat += 1 end
		end
	end
	check("ett tryck bärs av exakt en bildruta och sedan inga fler",
		barande == 1 and efterat == 0,
		string.format("(%d bärande, %d extra på 30 följande bildrutor)", barande, efterat))

	Input.touchJump()
	check("hoppknappen tänder hoppet", Input.consume().jump)
	if __senasteDelay then __senasteDelay() end
	check("och släpper det igen", not Input.consume().jump)

	--[[ G02-B: TYGELN OCH PARADEN på pekskärmen.

	     De två har olika natur med flit, och provet är vad som håller dem
	     isär: kontakten är ett TILLSTÅND som ligger kvar så länge fingret
	     ligger på, paraden är en IMPULS som bärs av exakt en bildruta.
	     Byter de plats får man en tygel man knäpper på och en halvhalt
	     man kan hålla inne, och ingetdera är ridning. ]]
	nollstall()
	Input.setTouchRein(1)
	local r1, r2 = Input.consume().rein, Input.consume().rein
	Input.setTouchRein(0)
	local r3 = Input.consume().rein
	check("tygeln HÅLLS: kontakten ligger kvar tills fingret lyfts",
		r1 == 1 and r2 == 1 and r3 == 0,
		string.format("(%.0f, %.0f, sedan %.0f)", r1, r2, r3))
	--[[ Och att den är ANALOG i kontraktet: halva utslaget ska nå fram
	     som halvt. Pekskärmens knapp ger 1, men gamepadens avtryckare är
	     en axel, och det är samma fält de skriver i. ]]
	Input.setTouchRein(0.45)
	check("tygeln är analog hela vägen genom kontraktet",
		math.abs(Input.consume().rein - 0.45) < 1e-6)
	Input.setTouchRein(0)

	Input.touchParad()
	local barandeP, efteratP = 0, 0
	for i = 1, 31 do
		if Input.consume().parad > 0 then
			if i == 1 then barandeP += 1 else efteratP += 1 end
		end
	end
	check("paraden är en IMPULS: ett tryck bärs av exakt en bildruta",
		barandeP == 1 and efteratP == 0,
		string.format("(%d bärande, %d extra på 30 följande bildrutor)", barandeP, efteratP))

	--[[ SITSEN (senior review #87). Hålls som tygeln — hur djupt man
	     sitter är ett tillstånd — och är analog i kontraktet, så att
	     vänster avtryckare kan dosera den. Utan knappen är sätet som
	     balansmodifierare stängt för hela pekskärmen. ]]
	nollstall()
	Input.setTouchSeat(1)
	local s1, s2 = Input.consume().seat, Input.consume().seat
	Input.setTouchSeat(0)
	local s3 = Input.consume().seat
	check("sitsen HÅLLS: djupet ligger kvar tills fingret lyfts",
		s1 == 1 and s2 == 1 and s3 == 0,
		string.format("(%.0f, %.0f, sedan %.0f)", s1, s2, s3))
	Input.setTouchSeat(0.6)
	check("sitsen är analog hela vägen genom kontraktet",
		math.abs(Input.consume().seat - 0.6) < 1e-6)
	Input.setTouchSeat(0)
end

print("\n── Ingen regression för tangent och gamepad ──")
do
	--[[ W SKRIVER INTE LÄNGRE I FRAMÅTAXELN (arkitekturbeslut 2026-09-17).
	     Den är DRIV, alltså ett steg i trappan. Provet mäter BÅDA halvorna
	     av bytet i samma andetag: att axeln står still och att trappan
	     rörde sig. Bara den första hade varit grön också om W helt enkelt
	     slutat göra något. ]]
	nollstall()
	__key(Enum.KeyCode.W, true)
	__key(Enum.KeyCode.D, true)
	local i = Input.consume()
	check("W rör inte framåtaxeln — den är DRIV numera",
		i.forward == 0, string.format("(forward %.1f)", i.forward))
	check("och W gav faktiskt en DRIV-impuls", i.gaitUp == true)
	check("D styr som förut", i.steer == 1,
		string.format("(steer %.1f)", i.steer))
	__key(Enum.KeyCode.W, false)
	__key(Enum.KeyCode.D, false)
	local sl = Input.consume()
	check("och släpper till noll", sl.forward == 0 and sl.steer == 0)

	--[[ S likadant, åt andra hållet. ]]
	nollstall()
	__key(Enum.KeyCode.S, true)
	local ned = Input.consume()
	check("S rör inte framåtaxeln heller", ned.forward == 0,
		string.format("(forward %.1f)", ned.forward))
	check("och S gav en BROMS-impuls", ned.gaitDown == true)

	--[[ PILTANGENTERNA är kontraktets andra par och måste vara bundna.
	     Utan mätningen hade en spelare som lärt sig ↑/↓ mött tystnad. ]]
	nollstall()
	check("↑ är bunden", __key(Enum.KeyCode.Up, true) == true)
	check("och ger DRIV", Input.consume().gaitUp == true)
	efterSparren()
	check("↓ är bunden", __key(Enum.KeyCode.Down, true) == true)
	check("och ger BROMS", Input.consume().gaitDown == true)

	nollstall()
	__setStick(0.5, 0.5)
	local p = Input.consume()
	check("gamepadens spak fungerar som förut",
		math.abs(p.steer - 0.5) < 1e-9 and math.abs(p.forward - 0.5) < 1e-9,
		string.format("(forward %.3f, steer %.3f)", p.forward, p.steer))

	--[[ Det gamla `setTouch` skrev i tangenternas egna fält. Höll man D och
	     drog spaken åt vänster slog de ut varandra beroende på ordning. Nu
	     summeras de som gamepaden gör. ]]
	nollstall()
	__key(Enum.KeyCode.D, true)
	Input.setTouch(0, -0.4)
	local blandat = Input.consume()
	check("tangent och pekskärm slår inte ut varandra",
		math.abs(blandat.steer - 0.6) < 1e-9,
		string.format("(D + spak −0,4 → %.3f)", blandat.steer))

	--[[ Summan får aldrig lämna −1..1: rörelsemodellen räknar med det. ]]
	nollstall()
	__key(Enum.KeyCode.D, true)
	__setStick(1, 0)
	Input.setTouch(0, 1)
	local mattad = Input.consume()
	check("summan klampas till kontraktets intervall",
		mattad.steer == 1, string.format("(%.3f)", mattad.steer))

	--[[ Och avsikter utanför intervallet klampas redan vid ingången. ]]
	nollstall()
	Input.setTouch(9, -9)
	local vild = Input.consume()
	check("orimliga pekvärden klampas vid ingången",
		vild.forward == 1 and vild.steer == -1,
		string.format("(%.1f / %.1f)", vild.forward, vild.steer))
end

print("\n── Avsittning lämnar ingenting kvar ──")
do
	nollstall()
	Input.setTouch(TouchControls.axis(R, -R, R))
	Input.drivImpuls()
	Input.unbind()
	local efter = Input.consume()
	check("unbind nollar pekaxlarna, inte bara tangenterna",
		efter.forward == 0 and efter.steer == 0,
		string.format("(forward %.3f, steer %.3f)", efter.forward, efter.steer))
	check("pekkontrollerna finns inte på en enhet utan pekskärm",
		not TouchControls.isActive())
	TouchControls.unmount()
	check("unmount är ofarlig även när inget är byggt", true)
end

--[[ ══ GÅNGARTSBEGÄRAN: ETT STEG PER BEGÄRAN ══════════════════════
	PO-tillägget på #151: "halt → skritt → trav → galopp och tillbaka ska
	kunna begäras avsiktligt, ETT STEG PER BEGÄRAN, utan att en hållen
	knapp eller ett hållet finger ger flera oavsiktliga byten."

	Begäran är en FLANK i Input: `_upEdge` sätts när tangenten går ned och
	nollas av `consume`. Provet håller tangenten nere över flera bildrutor
	och räknar hur många begäranden inputlagret lämnar ifrån sig. ]]
print("\n── Gångartsbegäran: en flank, inte en ström ──")
do
	--[[ Tangenterna gar genom __key, som slar upp AGANDE handling i CAS. ]]
	local function ned(kod)
		__key(kod, true)
	end
	local function upp(kod)
		__key(kod, false)
	end

	nollstall()
	ned(Enum.KeyCode.LeftShift)
	local begaranden = 0
	--[[ Tangenten HÅLLS: tio bildrutor utan att släppa. ]]
	for _ = 1, 10 do
		if Input.consume().gaitUp then begaranden += 1 end
	end
	check("en hållen Shift ger EN gångartsbegäran, inte tio",
		begaranden == 1, string.format("(%d begäranden på 10 bildrutor)", begaranden))
	upp(Enum.KeyCode.LeftShift)

	--[[ En NY begäran efter släpp ska gå igenom — annars vore hästen låst
	     i en gångart efter första bytet. NU KRÄVS ATT TIDEN GÅTT: spärren
	     är det som skiljer en andra hjälp från hamrande, och provet flyttar
	     därför klockan i stället för att bara släppa knappen. ]]
	nollstall()
	ned(Enum.KeyCode.LeftShift); local a = Input.consume().gaitUp
	upp(Enum.KeyCode.LeftShift); Input.consume()
	efterSparren()
	ned(Enum.KeyCode.LeftShift); local b = Input.consume().gaitUp
	upp(Enum.KeyCode.LeftShift)
	check("ett nytt tryck efter släpp och spärr ger en ny begäran",
		a == true and b == true, string.format("(%s, %s)", tostring(a), tostring(b)))

	--[[ Ner-vägen mäts likadant: tillbaka genom gångarterna. ]]
	nollstall()
	ned(Enum.KeyCode.LeftControl)
	local ner = 0
	for _ = 1, 10 do
		if Input.consume().gaitDown then ner += 1 end
	end
	check("en hållen Ctrl ger EN begäran neråt",
		ner == 1, string.format("(%d begäranden)", ner))
	upp(Enum.KeyCode.LeftControl)

	--[[ Pekytans knapp går genom SAMMA handling som tangenten. Det är hela
	     arkitekturbeslutet: en handling, tre inmatningsslag, en spärr. ]]
	nollstall()
	check("DRIV finns som handling i CAS", __handling(Input.DRIV) == true)
	local pek = 0
	for _ = 1, 10 do
		if Input.consume().gaitUp then pek += 1 end
	end
	check("ett fingertryck ger EN begäran",
		pek == 1, string.format("(%d begäranden)", pek))

	--[[ BILDRUTETAKTEN FÅR INTE ÄNDRA UPPLEVELSEN. Samma tryck, dubbelt
	     så många bildrutor: fortfarande en begäran. ]]
	nollstall()
	ned(Enum.KeyCode.LeftShift)
	local snabb = 0
	for _ = 1, 120 do
		if Input.consume().gaitUp then snabb += 1 end
	end
	upp(Enum.KeyCode.LeftShift)
	check("120 bildrutor ger inte fler begäranden än 10",
		snabb == 1, string.format("(%d begäranden på 120 bildrutor)", snabb))
end

--[[ ══ SPÄRREN: ETT TRYCK ÄR EN HJÄLP ══════════════════════════════════

     Kontraktets punkt 3: "Implementera en kort debounce (0.5–0.8 sekunder)
     per handling för att förhindra att spelaren hoppar över gångarter
     genom att spamma knappen."

     Tre saker måste stämma, och två av dem går bara att mäta med en styrd
     klocka. Ett prov som bara mäter att andra trycket stoppas är grönt
     också om spärren aldrig släpper — alltså om knappen är trasig. ]]
print("\n── Spärren mellan två hjälper ──")
do
	check("spärren ligger i kontraktets spann 0,5–0,8 s",
		Input.IMPULS_SPARR >= 0.5 and Input.IMPULS_SPARR <= 0.8,
		string.format("(%.2f s)", Input.IMPULS_SPARR))

	--[[ 1. HAMRANDE GER ETT STEG. Tio tryck på samma bildruta är precis
	     vad spelaren gör när hon vill komma iväg fort. ]]
	nollstall()
	local inne = 0
	for _ = 1, 10 do
		if Input.drivImpuls() then inne += 1 end
	end
	check("tio tryck på noll sekunder ger EN hjälp",
		inne == 1, string.format("(%d gick in)", inne))
	local rutor = 0
	for _ = 1, 10 do
		if Input.consume().gaitUp then rutor += 1 end
	end
	check("och trappan ser bara ett steg",
		rutor == 1, string.format("(%d flanker)", rutor))

	--[[ 2. STRAX FÖRE SPÄRRENS SLUT ÄR FORTFARANDE FÖR TIDIGT. ]]
	nollstall()
	check("första hjälpen går in", Input.drivImpuls() == true)
	ticka(Input.IMPULS_SPARR - 0.01)
	check("en hundradel före spärrens slut är det fortfarande hamrande",
		Input.drivImpuls() == false)

	--[[ 3. OCH STRAX EFTER SLÄPPS DEN IGENOM. Utan den här mätningen kan
	     provet inte skilja en spärr från en trasig knapp. ]]
	ticka(0.02)
	check("en hundradel efter spärrens slut är det en ny hjälp",
		Input.drivImpuls() == true)

	--[[ 4. SPÄRREN ÄR PER HANDLING, INTE GEMENSAM. Att ge för mycket och
	     genast ta tillbaka är ridning; det får inte kosta en halv sekund. ]]
	nollstall()
	check("DRIV går in", Input.drivImpuls() == true)
	check("BROMS samma bildruta går också in", Input.bromsImpuls() == true)
	check("men ett andra DRIV gör det inte", Input.drivImpuls() == false)

	--[[ 5. EN AVSITTNING NOLLAR SPÄRREN. Den som satt av mitt i en spärr
	     ska inte sitta upp och få sin första hjälp slukad. ]]
	Input.drivImpuls()
	Input.unbind()
	Input.bind()
	check("första hjälpen efter en ny uppsittning går in",
		Input.drivImpuls() == true)
end

--[[ ══ INGEN FASTNAD INPUT ÖVER EN AV- OCH UPPSITTNING ═════════════
	PO-tillägget: "ingen fastnad input vid focus loss, multitouch,
	scenbyte, upp-/avsittning, respawn eller när en panel öppnas/stängs."

	`Input.unbind()` körs vid avsittning. Den nollade tillstånden men INTE
	de två flankerna `_upEdge`/`_downEdge` — en begäran som gjordes strax
	före avsittningen låg alltså kvar och fyrade på FÖRSTA bildrutan efter
	nästa uppsittning. Hästen bytte gångart av sig själv innan ryttaren
	rört en tangent. Mätt här. ]]
do
	nollstall()
	local u = game:GetService("UserInputService")
	__key(Enum.KeyCode.A,true)
	__key(Enum.KeyCode.Q,true)
	__handling(Input.DRIV)
	Input.touchJump()
	Input.touchParad()
	Input.setTouchSeat(1)
	u.WindowFocusReleased:Fire()
	__setStick(1,1)
	__key(Enum.KeyCode.D,true)
	Input.setTouch(1,1)
	local i = Input.consume()
	check("fokusförlust släpper hjälper, spak, hopp och gångartsbegäran",
		i.steer==0 and i.forward==0 and i.rein==0 and i.seat==0 and i.parad==0
		and not i.jump and not i.gaitUp and not i.gaitDown)
	__setStick(nil)
	u.WindowFocused:Fire()
	check("ingen kvarhängande styrning vid återkomst",Input.consume().steer==0)
	__key(Enum.KeyCode.D,true)
	check("ny styrning fungerar",Input.consume().steer==1)
	Input.unbind()
	check("inga kvarvarande fokuslyssnare", #u.WindowFocusReleased._lyssnare==0 and #u.WindowFocused._lyssnare==0)
end

print("\n── Av- och uppsittning lämnar ingen begäran kvar ──")
do
	--[[ Tangenterna gar genom __key, som slar upp AGANDE handling i CAS. ]]
	local function ned(kod)
		__key(kod, true)
	end

	nollstall()
	ned(Enum.KeyCode.LeftShift)      -- begäran gjord …
	Input.unbind()                    -- … men avsittningen kom före bildrutan
	Input.bind()                      -- ny uppsittning
	local i = Input.consume()
	check("en obehandlad gångartsbegäran överlever inte avsittningen",
		i.gaitUp == false, string.format("(gaitUp %s)", tostring(i.gaitUp)))

	nollstall()
	ned(Enum.KeyCode.LeftControl)
	Input.unbind(); Input.bind()
	check("och inte heller neråt",
		Input.consume().gaitDown == false, "(gaitDown)")

	--[[ Samma sak från pekytans knapp, alltså genom CAS. ]]
	nollstall()
	__handling(Input.DRIV)
	Input.unbind(); Input.bind()
	check("ett fingertryck strax före avsittningen fyrar inte efteråt",
		Input.consume().gaitUp == false, "(gaitUp)")

	--[[ NEUTRAL UPPSITTNING STÅR STILLA: ingen avsikt alls i första
	     bildrutan efter en ren uppsittning. ]]
	nollstall()
	local n = Input.consume()
	check("en neutral uppsittning begär ingenting",
		n.forward == 0 and n.steer == 0 and n.rein == 0
			and n.gaitUp == false and n.gaitDown == false and n.jump == false
			and n.parad == 0,
		string.format("(fram %.2f · styr %.2f · tygel %.2f)",
			n.forward, n.steer, n.rein))

	--[[ …och ett släppt finger driver inte vidare. ]]
	nollstall()
	Input.setTouch(0.8, -0.6)
	check("spaken ger utslag medan fingret ligger kvar",
		math.abs(Input.consume().steer + 0.6) < 0.001, "(styr -0.60)")
	Input.setTouch(0, 0)
	local slappt = Input.consume()
	check("och noll så snart fingret lyfts — ingen drift",
		slappt.forward == 0 and slappt.steer == 0,
		string.format("(fram %.2f · styr %.2f)", slappt.forward, slappt.steer))
end

print("")

--[[ ══ REGLAGEN BYGGS OM NÄR SKÄRMHÖJDEN ÄNDRAS (#208) ═════════════════

	`skala` i `mount` finns för att en låg skärm inte ska skjuta
	gångartsraden ur bild. Räkningen gjordes vid uppsittningen och aldrig
	igen, så en vridning efteråt lämnade kvar den gamla skalan.

	Mätt i Studio på `754f2cc`, monterat på iPad Pro 13in och sedan vridet
	till iPhone 13 i landskap (749x367):

	    HALT   y -71..-19   helt utanför
	    SKRITT y -71..-19   helt utanför
	    TRAV   y -11..41    avklippt
	    GALOPP y -11..41    avklippt

	Exakt de tal noten i `mount` citerar som det gamla felet.

	Diagnosen före rättelsen, på `4d740b6`: lyssnaren FYRAR, två gånger per
	enhetsbyte (`1375x974 -> 1281x953 -> 749x309`), och `gui == g` är sant
	båda gångerna. Mekanismen var alltså aldrig problemet — det som saknades
	var att någon räknade om. ]]
print("\n── Reglagen byggs om när skärmhöjden ändras ──")
do
	local UIS = game:GetService("UserInputService")
	local spelare = game:GetService("Players").LocalPlayer
	local kam = workspace.CurrentCamera
	local foreTouch = UIS.TouchEnabled
	local foreVy = kam.ViewportSize
	UIS.TouchEnabled = true

	--[[ Bänkens PlayerGui skapas först när någon frågar efter den med
		`WaitForChild`, precis som `init.client` gör. ]]
	spelare:WaitForChild("PlayerGui")
	local function montera(hojd)
		kam.ViewportSize = { _typ = "Vector2", X = 1180, Y = hojd }
		TouchControls.mount(Input, { dismount = function() end })
	end

	--[[ Hög yta först: surfplattans skala, alltså taket 1. ]]
	montera(1000)
	local bredPlatta = TouchControls.reglageBredd()
	check("reglagen monterades på den höga ytan", bredPlatta > 0,
		("reglageBredd %d"):format(bredPlatta))

	local gui = spelare:FindFirstChildOfClass("PlayerGui")
	local ht
	for _, g in ipairs(gui._barn or {}) do
		if g.Name == "HorseTouch" then ht = g end
	end
	check("det finns EN uppsättning reglage", ht ~= nil)

	--[[ Och så krymper ytan, som vid en vridning. Bänkens `AbsoluteSize`
		är ett rått fält, så provet fyrar signalen självt — att det är RÄTT
		signal modulen lyssnar på pinnas av raden nedan. ]]
	check("modulen lyssnar på ytans storlek",
		ht ~= nil and ht._sig ~= nil and ht._sig.AbsoluteSize ~= nil,
		"GetPropertyChangedSignal(\"AbsoluteSize\")")

	--[[ 345 − 36 px inset = 309, samma hojd iPhone 13 i landskap gav i
		Studio. 390 ar namnaren i `mount`, sa skalan blir 0,79 mot
		surfplattans 1,0 — hade jag valt en hojd nara 390 hade provet varit
		gront utan att mata nagot. ]]
	--[[ #400 (Codex P2): spelaren har valt följvy före vridningen. Knappen
		ska säga Följvy också efter ombyggnaden, för kameran har kvar valet. ]]
	local CAS = game:GetService("ContextActionService")
	TouchControls.klaKamera("folj")
	local foljTitel = CAS._titel and CAS._titel[Input.KAMERA]
	TouchControls.klaKamera("sadel")
	local sadelTitel = CAS._titel and CAS._titel[Input.KAMERA]
	TouchControls.klaKamera("folj")
	kam.ViewportSize = { _typ = "Vector2", X = 749, Y = 345 }
	if ht then ht:GetPropertyChangedSignal("AbsoluteSize"):Fire() end
	--[[ Ombyggnaden ligger i en `task.defer`; bänken kör den direkt. ]]
	task.wait()
	local smalTelefon = TouchControls.reglageBredd()
	check("reglagen byggdes OM när höjden krympte — inte kvar i gammal skala",
		smalTelefon > 0 and smalTelefon < bredPlatta,
		("%d -> %d"):format(bredPlatta, smalTelefon))
	local efterTitel = CAS._titel and CAS._titel[Input.KAMERA]
	check("kameraknappen säger fortfarande Följvy efter vridningen (#400 P2)",
		foljTitel ~= nil and foljTitel ~= sadelTitel and efterTitel == foljTitel,
		("före %s · efter %s · sadel %s"):format(tostring(foljTitel), tostring(efterTitel), tostring(sadelTitel)))

	--[[ Och tillbaka upp igen: regeln är symmetrisk. ]]
	kam.ViewportSize = { _typ = "Vector2", X = 1180, Y = 1000 }
	local ht2 = nil
	for _, g in ipairs(gui._barn or {}) do
		if g.Name == "HorseTouch" then ht2 = g end
	end
	if ht2 then ht2:GetPropertyChangedSignal("AbsoluteSize"):Fire() end
	task.wait()
	check("och tillbaka när ytan växer igen",
		TouchControls.reglageBredd() == bredPlatta,
		("%d (var %d)"):format(TouchControls.reglageBredd(), bredPlatta))

	--[[ SAMMA HÖJD FÅR INTE GE EN OMBYGGNAD. Utan den vakten bygger den
		nya ytans egen storlekshändelse om igen, varje bildruta, för alltid. ]]
	local fore = TouchControls.reglageBredd()
	local ht3 = nil
	for _, g in ipairs(gui._barn or {}) do
		if g.Name == "HorseTouch" then ht3 = g end
	end
	local byggdeOm = false
	if ht3 then
		local gammal = ht3
		ht3:GetPropertyChangedSignal("AbsoluteSize"):Fire()
		task.wait()
		for _, g in ipairs(gui._barn or {}) do
			if g.Name == "HorseTouch" and g ~= gammal then byggdeOm = true end
		end
	end
	check("oförändrad höjd bygger INTE om — ingen loop",
		not byggdeOm and TouchControls.reglageBredd() == fore,
		("byggde om: %s · bredd %d"):format(tostring(byggdeOm), TouchControls.reglageBredd()))

	--[[ Och det ska fortfarande bara finnas EN uppsättning. ]]
	local antal = 0
	for _, g in ipairs(gui._barn or {}) do
		if g.Name == "HorseTouch" then antal += 1 end
	end
	check("efter alla ombyggnader finns exakt EN uppsättning reglage",
		antal == 1, ("%d st"):format(antal))

	TouchControls.unmount()
	UIS.TouchEnabled = foreTouch
	kam.ViewportSize = foreVy
end

--[[ ══ EN RITTS LYSSNARE DÖR MED RITTEN ═══════════════════════════

	Robustness Slice B.

	`mount` körs en gång per ritt och öppnade fyra
	`UserInputService`-kopplingar som `unmount` aldrig rörde. Fyra till
	för varje uppsittning, hela sessionen.

	De var inte inerta: handlarna stänger om MODULLOKALER, inte om
	per-mount-tillstånd, så en kvarlevande handlare från förra ritten
	passerar sin egen `obj == aktivFinger`-vakt och kör vidare mot en
	riven ram — och `flytta` slutar i `Input.setTouch(…)`, den LEVANDE
	styrningen.

	PROVET FÅR INTE VARA GRÖNT BARA FÖR ATT GUI:T REVS. Det mäter därför
	två oberoende saker: att antalet ägda kopplingar går tillbaka till
	utgångsläget, och att ett gammalt fingerobjekt inte längre KAN röra
	den nya rittens styrning eller kamera. ]]
do
	print("")
	print("-- En ritts lyssnare dör med ritten --")

	local UIS = game:GetService("UserInputService")
	local spelare = game:GetService("Players").LocalPlayer
	local kam = workspace.CurrentCamera
	local foreTouch2 = UIS.TouchEnabled
	local foreVy2 = kam.ViewportSize
	UIS.TouchEnabled = true
	kam.ViewportSize = { _typ = "Vector2", X = 1180, Y = 1000 }
	spelare:WaitForChild("PlayerGui")

	TouchControls.unmount()
	local baslinje = TouchControls._kopplingar()
	local uisBas = #UIS.InputChanged._lyssnare + #UIS.InputEnded._lyssnare
	check("ingen ritt äger några kopplingar innan provet",
		baslinje == 0, ("%d"):format(baslinje))

	--[[ Ett fingerobjekt som bänkens signaler kan bära. ]]
	local function finger(x, y)
		return { UserInputType = Enum.UserInputType.Touch,
			Position = { X = x, Y = y } }
	end

	--[[ Hitta ramarna i den MONTERADE ytan, så att provet trycker där
	     spelaren trycker i stället för att anropa handlarna direkt. ]]
	local function ramar()
		local pg = spelare:FindFirstChildOfClass("PlayerGui")
		local ht
		for _, g in ipairs(pg._barn or {}) do
			if g.Name == "HorseTouch" then ht = g end
		end
		if not ht then return nil, nil end
		local function sok(nod, namn)
			for _, b in ipairs(nod._barn or {}) do
				if b.Name == namn then return b end
				local t = sok(b, namn)
				if t then return t end
			end
			return nil
		end
		return sok(ht, "Spak"), sok(ht, "Blickyta")
	end

	--[[ ── RITT 1 ───────────────────────────────────────────────── ]]
	local blick1 = 0
	TouchControls.mount(Input, { dismount = function() end,
		blick = function() blick1 += 1 end })
	local ettAgda = TouchControls._kopplingar()
	check("ritt 1 äger sina kopplingar", ettAgda > 0, ("%d"):format(ettAgda))

	local spak1, blickyta1 = ramar()
	check("ramarna finns att trycka på", spak1 ~= nil and blickyta1 ~= nil)

	--[[ STYRNINGEN LÄSES GENOM `Input.consume()`, inte genom något fält
	     på `Input`. Första versionen läste `Input.touchX`, som inte finns
	     — `nil ~= 0` är sant, så raden var grön utan att mäta något, och
	     nollställningen nedan blev röd av samma skäl. ]]
	local function styrning()
		local i = Input.consume()
		return i.forward, i.steer
	end

	local f1 = finger(400, 500)
	if spak1 then spak1.InputBegan:Fire(f1) end
	UIS.InputChanged:Fire(f1)
	local f1Fram, f1Sid = styrning()
	check("ritt 1: styrningen svarar på fingret",
		math.abs(f1Fram) > 0.01 or math.abs(f1Sid) > 0.01,
		("forward %.3f · steer %.3f"):format(f1Fram, f1Sid))

	local b1 = finger(900, 500)
	if blickyta1 then blickyta1.InputBegan:Fire(b1) end
	UIS.InputChanged:Fire({ UserInputType = Enum.UserInputType.Touch,
		Position = { X = 940, Y = 500 } })
	--[[ Blickfingret jämförs på OBJEKT, så draget måste bära samma
	     tabell som det som började. ]]
	b1.Position = { X = 940, Y = 500 }
	UIS.InputChanged:Fire(b1)
	check("ritt 1: blicken når den aktuella kroken", blick1 > 0,
		("%d anrop"):format(blick1))

	--[[ ── UNMOUNT ──────────────────────────────────────────────── ]]
	TouchControls.unmount()
	check("UNMOUNT LÄMNAR INGA ÄGDA KOPPLINGAR",
		TouchControls._kopplingar() == 0,
		("%d"):format(TouchControls._kopplingar()))
	check("och UIS-lyssnarna är tillbaka på utgångsläget",
		#UIS.InputChanged._lyssnare + #UIS.InputEnded._lyssnare == uisBas,
		("%d -> %d"):format(uisBas,
			#UIS.InputChanged._lyssnare + #UIS.InputEnded._lyssnare))
	local avFram, avSid = styrning()
	check("och styrningen är nollad", avFram == 0 and avSid == 0,
		("forward %.3f · steer %.3f"):format(avFram, avSid))

	--[[ ── RITT 2 ───────────────────────────────────────────────── ]]
	local blick2 = 0
	TouchControls.mount(Input, { dismount = function() end,
		blick = function() blick2 += 1 end })
	check("ritt 2 äger lika många kopplingar som ritt 1 — ingen tillväxt",
		TouchControls._kopplingar() == ettAgda,
		("%d vs %d"):format(TouchControls._kopplingar(), ettAgda))

	--[[ DET AVGÖRANDE: förra rittens fingerobjekt, i den nya ritten. ]]
	local spak2, blickyta2 = ramar()
	local f2 = finger(300, 400)
	if spak2 then spak2.InputBegan:Fire(f2) end
	UIS.InputChanged:Fire(f2)
	local nyFram, nySid = styrning()
	check("ritt 2: den egna styrningen svarar",
		math.abs(nyFram) > 0.01 or math.abs(nySid) > 0.01,
		("forward %.3f · steer %.3f"):format(nyFram, nySid))

	--[[ Och så det GAMLA fingret, med ett läge långt från det nya. Rör
	     det styrningen har en kvarlevande handlare fortfarande handen på
	     ratten. ]]
	f1.Position = { X = 1100, Y = 900 }
	UIS.InputChanged:Fire(f1)
	local efterFram, efterSid = styrning()
	check("ETT GAMMALT FINGER KAN INTE RÖRA DEN NYA RITTENS STYRNING",
		efterFram == nyFram and efterSid == nySid,
		("%.3f/%.3f  ->  %.3f/%.3f"):format(nyFram, nySid, efterFram, efterSid))

	local blickFore = blick2
	b1.Position = { X = 1000, Y = 600 }
	UIS.InputChanged:Fire(b1)
	check("OCH INTE HELLER DEN NYA RITTENS KAMERA",
		blick2 == blickFore, ("%d -> %d"):format(blickFore, blick2))

	--[[ …och ritt 2 fungerar fortfarande som vanligt. Utan den här raden
	     vore allt ovan uppfyllt av en modul som slutat lyssna helt. ]]
	local b2 = finger(900, 500)
	if blickyta2 then blickyta2.InputBegan:Fire(b2) end
	b2.Position = { X = 960, Y = 520 }
	UIS.InputChanged:Fire(b2)
	check("RITT 2:s EGEN BLICK FUNGERAR SOM VANLIGT", blick2 > blickFore,
		("%d -> %d"):format(blickFore, blick2))

	UIS.WindowFocusReleased:Fire()
	UIS.WindowFocused:Fire()
	local foreFokus = blick2
	UIS.InputChanged:Fire(f2)
	UIS.InputChanged:Fire(b2)
	local fram, sid = styrning()
	check("gamla fingrar rör varken kamera eller spak efter fokusbyte",
		fram==0 and sid==0 and blick2==foreFokus)

	--[[ ── FLERA CYKLER ────────────────────────────────────────── ]]
	TouchControls.unmount()
	for _ = 1, 4 do
		TouchControls.mount(Input, { dismount = function() end })
		TouchControls.unmount()
	end
	check("EFTER FEM CYKLER ÄR ALLT TILLBAKA PÅ UTGÅNGSLÄGET",
		TouchControls._kopplingar() == 0
			and #UIS.InputChanged._lyssnare + #UIS.InputEnded._lyssnare == uisBas,
		("agda=%d  uis=%d (bas %d)"):format(TouchControls._kopplingar(),
			#UIS.InputChanged._lyssnare + #UIS.InputEnded._lyssnare, uisBas))

	UIS.TouchEnabled = foreTouch2
	kam.ViewportSize = foreVy2
end

--[[ ══ SPAKENS RITADE KANT ÄR FULLT UTSLAG (#265 P2) ═════════════════

	Ringen ritas med `px(RADIE)`, och `px` skalar med skärmhöjden (0,62–1).
	`kopplaSpak` klampade och normaliserade däremot mot den OSKALADE
	konstanten `RADIE` (66 px). På en låg yta gav alltså det fingret nådde
	den ritade kanten bara en bråkdel av full styrning — uppmätt på 78a74b2:
	0,55 / 0,57 (upp / höger) vid 749×345 och 0,32 / 0,34 vid skala 0,62 —
	och fullt utslag krävde att tummen drogs 14–25 px utanför ringen.

	Provet monterar de RIKTIGA reglagen och trycker där spelaren trycker:
	på spakens ram, med fingret på ringens ritade kant. Styrningen läses
	genom `Input.consume()`, som övriga touch-prov.

	Bänkens `AbsoluteSize`/`AbsolutePosition` är råa fält (motorn räknar ut
	dem ur `Size`/`Position`), så provet sätter dem som motorn skulle: ramens
	mått ur dess egen `Size`, mitten på en fast punkt. Det enda som mäts är
	AVSTÅNDET från mitten, och det är ritad radie som avgör vad som är "kanten".

	FALSIFIERING: sätt tillbaka `local r = TouchControls.RADIE` i `flytta`
	(och `kopplaSpak(bas, knop)` utan radie) — raderna för 749×345 och skala
	0,62 blir röda, raden för skala 1,0 förblir grön. ]]
do
	print("")
	print("-- Spakens ritade kant är fullt utslag --")
	local UIS = game:GetService("UserInputService")
	local spelare = game:GetService("Players").LocalPlayer
	local kam = workspace.CurrentCamera
	local foreTouch3 = UIS.TouchEnabled
	local foreVy3 = kam.ViewportSize
	UIS.TouchEnabled = true
	spelare:WaitForChild("PlayerGui")
	TouchControls.unmount()

	local function finger(x, y)
		return { UserInputType = Enum.UserInputType.Touch,
			Position = { X = x, Y = y } }
	end
	local function sok(nod, namn)
		for _, b in ipairs(nod._barn or {}) do
			if b.Name == namn then return b end
			local t = sok(b, namn)
			if t then return t end
		end
		return nil
	end
	local function styrning()
		local i = Input.consume()
		return i.forward, i.steer
	end

	--[[ Monterar på en viewport och drar fingret till ritade kanten åt
		fyra håll. Returnerar ritad radie, knoppens bredd och axelstorleken
		per riktning. `inset` är 36 px (samma som provet ovan). ]]
	local function mata(bredd, hojd)
		kam.ViewportSize = { _typ = "Vector2", X = bredd, Y = hojd }
		TouchControls.mount(Input, { dismount = function() end })
		local pg = spelare:FindFirstChildOfClass("PlayerGui")
		local ht
		for _, g in ipairs(pg._barn or {}) do
			if g.Name == "HorseTouch" then ht = g end
		end
		local spak = ht and sok(ht, "Spak")
		local knop = spak and sok(spak, "Knop")
		if not (spak and knop) then return nil end
		local ritad = spak.Size.X.Offset / 2
		local cx, cy = 200, 200
		spak.AbsoluteSize = Vector2.new(spak.Size.X.Offset, spak.Size.Y.Offset)
		spak.AbsolutePosition = Vector2.new(cx - ritad, cy - ritad)

		local function dra(dx, dy)
			local f = finger(cx + dx, cy + dy)
			spak.InputBegan:Fire(f)
			UIS.InputChanged:Fire(f)
			local fram, sid = styrning()
			UIS.InputEnded:Fire(f)
			local nollFram, nollSid = styrning()
			return fram, sid, nollFram, nollSid
		end
		local upp, _, uppNF, uppNS = dra(0, -ritad)
		local _, hoger, hogNF, hogNS = dra(ritad, 0)
		local _, vanster = dra(-ritad, 0)
		local ner = dra(0, ritad)
		local _, langtSid = dra(ritad * 3, 0)
		local halvFram = dra(0, -ritad * 0.5)
		return {
			ritad = ritad, knopBredd = knop.Size.X.Offset,
			upp = upp, hoger = hoger, vanster = vanster, ner = ner,
			uppNF = uppNF, uppNS = uppNS, hogNF = hogNF, hogNS = hogNS,
			langt = langtSid,
			halv = halvFram,
		}
	end
	local function nara(a, b) return math.abs(a - b) < 0.001 end

	-- Surfplatta: skala 1,0 ska vara EXAKT som förut (ritad radie = RADIE).
	local plat = mata(1180, 1000)
	check("skala 1,0: ritad radie = RADIE (66 px) och knoppen oskalad (56 px)",
		plat ~= nil and plat.ritad == TouchControls.RADIE and plat.knopBredd == TouchControls.KNAPP,
		plat and ("ritad %d, knopp %d"):format(plat.ritad, plat.knopBredd) or "ingen spak")
	check("skala 1,0: ritade kanten ger full axel åt alla fyra håll",
		plat ~= nil and nara(plat.upp, 1) and nara(plat.hoger, 1)
			and nara(plat.vanster, -1) and nara(plat.ner, -1),
		plat and ("upp %.3f · höger %.3f · vänster %.3f · ner %.3f"):format(
			plat.upp, plat.hoger, plat.vanster, plat.ner) or "-")
	check("skala 1,0: ett drag långt utanför ger exakt 1 (klampat)",
		plat ~= nil and nara(plat.langt, 1), plat and ("%.3f"):format(plat.langt) or "-")
	TouchControls.unmount()

	-- 749×345 → 309 px yta → skala ≈ 0,79 → ritad radie 52 px (mätt på 78a74b2: 0,55 / 0,57).
	local tel = mata(749, 345)
	check("749×345: spaken ritas mindre än RADIE (skalad)",
		tel ~= nil and tel.ritad < TouchControls.RADIE,
		tel and ("ritad %d px mot RADIE %d"):format(tel.ritad, TouchControls.RADIE) or "-")
	check("749×345: ritade kanten ger FULL axel åt alla fyra håll",
		tel ~= nil and nara(tel.upp, 1) and nara(tel.hoger, 1)
			and nara(tel.vanster, -1) and nara(tel.ner, -1),
		tel and ("upp %.3f · höger %.3f · vänster %.3f · ner %.3f  (före fixen: 0,550 / 0,569)"):format(
			tel.upp, tel.hoger, tel.vanster, tel.ner) or "-")
	check("749×345: ett drag långt utanför ger exakt 1 (klampat)",
		tel ~= nil and nara(tel.langt, 1), tel and ("%.3f"):format(tel.langt) or "-")
	check("749×345: halva vägen ger mindre än fullt (kurvan är kvar, spaken är analog)",
		tel ~= nil and tel.halv > 0.01 and tel.halv < 0.9,
		tel and ("%.3f"):format(tel.halv) or "-")
	check("749×345: knoppen skalas med ringen (mindre än 56 px, ryms i ringen)",
		tel ~= nil and tel.knopBredd < TouchControls.KNAPP and tel.knopBredd < tel.ritad * 2,
		tel and ("knopp %d px, ring %d px"):format(tel.knopBredd, tel.ritad * 2) or "-")
	check("749×345: att släppa nollar BÅDA axlarna",
		tel ~= nil and tel.uppNF == 0 and tel.uppNS == 0 and tel.hogNF == 0 and tel.hogNS == 0,
		tel and ("efter släpp: %.3f/%.3f och %.3f/%.3f"):format(
			tel.uppNF, tel.uppNS, tel.hogNF, tel.hogNS) or "-")
	TouchControls.unmount()

	-- Lägsta skala: 667×280 → 244 px yta → klampad nära 0,62 → ritad radie 41 px (mätt på 78a74b2: 0,32 / 0,34).
	local lag = mata(667, 280)
	check("667×280 (lägsta skala): ritade kanten ger FULL axel åt alla fyra håll",
		lag ~= nil and nara(lag.upp, 1) and nara(lag.hoger, 1)
			and nara(lag.vanster, -1) and nara(lag.ner, -1),
		lag and ("ritad %d px · upp %.3f · höger %.3f  (före fixen: 0,319 / 0,343)"):format(
			lag.ritad, lag.upp, lag.hoger) or "-")
	check("667×280: ritad radie är lägre än på 749×345 (skalan följer höjden)",
		lag ~= nil and tel ~= nil and lag.ritad < tel.ritad,
		lag and tel and ("%d < %d"):format(lag.ritad, tel.ritad) or "-")
	check("667×280: att släppa nollar BÅDA axlarna",
		lag ~= nil and lag.uppNF == 0 and lag.uppNS == 0 and lag.hogNF == 0 and lag.hogNS == 0)
	TouchControls.unmount()

	UIS.TouchEnabled = foreTouch3
	kam.ViewportSize = foreVy3
end

if fails > 0 then
	print(string.format("%d mätning(ar) föll.", fails))
else
	print("Alla mätningar gick igenom.")
end
