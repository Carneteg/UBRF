--!nostrict
--[[
	Mätningar på rörelsen. Varje rad är ett påstående om känsla som går att
	falsifiera med en siffra — inte ett omdöme.

	Kör: python3 roblox/tests/build.py && luau roblox/tests/.build/movement.luau
]]


local STATS = {
	Speed = 0.5, Acceleration = 0.5, Agility = 0.5, Stamina = 0.5,
	MaxStamina = 100, Temperament = "Calm",
}

local function intent(o)
	o = o or {}
	return { forward = o.forward or 0, steer = o.steer or 0,
		gaitUp = o.gaitUp or false, gaitDown = o.gaitDown or false,
		jump = o.jump or false,
		--[[ G02-B: tygeln och paraden. Utelämnas de blir de 0, alltså
		     lös tygel och ingen halvhalt — samma utgångsläge som före
		     G02-B, vilket är varför de äldre proven i den här filen inte
		     behövde skrivas om. ]]
		rein = o.rein or 0, parad = o.parad or 0, seat = o.seat or 0 }
end

--[[ Kör n sekunder med fast dt och samma avsikt. Returnerar controllern. ]]
local function run(mc, seconds, o, dt)
	dt = dt or 1 / 60
	local steps = math.floor(seconds / dt + 0.5)
	for _ = 1, steps do mc:step(intent(o), dt) end
	return mc
end

local function newMC()
	return MovementController.new(__makeRig(), STATS)
end

--[[ ══ EN DRIV-IMPULS SÄTTER IGÅNG HENNE ═════════════════════════════

     Arkitekturbeslutet 2026-09-17 tog bort regeln "framåtutslag ur halt
     startar skritt". `forward` skjuter tempot INOM gångartens band och
     väljer ingen gångart; trappan stegas av DRIV och BROMS.

     Proven nedan skrev `{ forward = 1 }` och menade "hon går". De menar
     det fortfarande, men vägen dit är en hjälp och inte en gaspedal, och
     hjälparen säger det i klartext på varje ställe.

     `driv()` är EN bildruta med impulsen, precis som en knapptryckning. ]]
local function driv(mc, dt)
	mc:step(intent({ gaitUp = true }), dt or 1 / 60)
	return mc
end

--[[ ── En rigg som faktiskt förflyttar sig ────────────────────────────
     `run` ovan låter roten stå still: Humanoid finns inte här, så ingen
     flyttar den. Det räcker för att mäta styrning och gångarter, men inte
     för att mäta något som beror på verklig förflyttning — och fasen gör
     numera just det.

     `runMoving` gör det Roblox Humanoid gör: den tar riktningen och
     farten koden själv skrev, och integrerar positionen med samma dt.
     Ingen fysik, ingen friktion — bara den förflyttning koden begärt.
     Blockeras hästen (`block = true`) skrivs ingen position alls, vilket
     är precis vad en vägg gör. ]]
local function runMoving(mc, seconds, o, dt, block)
	dt = dt or 1 / 60
	local rig = mc.rig
	local steps = math.floor(seconds / dt + 0.5)
	local travelled = 0
	for _ = 1, steps do
		mc:step(intent(o), dt)
		local hum = rig.humanoid
		local dir = hum._moves[#hum._moves]
		if dir and not block then
			local steg = hum.WalkSpeed * dt
			local ny = rig.root.Position + dir * steg
			travelled += steg
			rig.root.Position = ny
			rig.root.CFrame = CFrame.new(ny) * CFrame.Angles(0, mc.loco.heading, 0)
		end
	end
	return travelled / Config.STUDS_PER_METRE
end

--[[ Kursen som faktiskt står skriven på riggen, inte den vi räknat fram. ]]
local function rigYaw(mc)
	return mc.rig.root.CFrame.Yaw % (2 * math.pi)
end

local function vinkelDiff(a, b)
	local d = (a - b) % (2 * math.pi)
	if d > math.pi then d -= 2 * math.pi end
	return d
end

local fails = 0
local function check(namn, villkor, detalj)
	if villkor then
		print(string.format("  OK   %s%s", namn, detalj and ("  " .. detalj) or ""))
	else
		fails += 1
		print(string.format("  FEL  %s%s", namn, detalj and ("  " .. detalj) or ""))
	end
end

print("\n── Insticksrespons (mindre binär A/D) ──")
do
	--[[ Hur mycket svänger hästen på ETT kort tryck? Ett binärt instick ger
	     samma utslag oavsett hur kort man rör tangenten — det är känslan
	     issue #12 kallar binär. Ett rampat instick ger mindre utslag på
	     kortare tryck, alltså går det att styra fint. ]]
	local function headingAfterTap(hold)
		local mc = newMC()
		run(mc, 2.0, { forward = 1 })              -- upp i skritt först
		local h0 = mc.loco.heading
		run(mc, hold, { forward = 1, steer = 1 })
		run(mc, 0.6, { forward = 1 })              -- låt svängen dö ut
		--[[ KORTASTE VINKELSKILLNADEN, inte differensen rakt av.

			`loco.heading` wrappas med `% 2pi`. En liten sväng ÅT DET
			NEGATIVA HÅLLET gav därför 6,20 rad i stället för 0,08 —
			mätfelet satt i provet och doldes bara av att svängen råkade
			gå åt det positiva hållet. Det syntes när svängens tecken
			rättades med hästens blickriktning. ]]
		local d = (mc.loco.heading - h0 + math.pi) % (2 * math.pi) - math.pi
		return math.abs(d)
	end
	local kort, lang = headingAfterTap(0.08), headingAfterTap(0.50)
	local kvot = lang / math.max(kort, 1e-6)
	print(string.format("  kort tryck 0,08 s → %.3f rad", kort))
	print(string.format("  långt tryck 0,50 s → %.3f rad", lang))
	print(string.format("  kvot lång/kort = %.1f", kvot))
	check("kort tryck ger märkbart mindre utslag än långt", kvot >= 4.0,
		string.format("(kvot %.1f, kräver ≥ 4)", kvot))
end

print("\n── Låg fart: creep och vändning på stället ──")
do
	local mc = newMC()
	run(mc, 1.0, {})                                -- står stilla i halt
	local mcSpeedBefore = mc.loco.speed
	local rig = mc.rig
	rig.humanoid._moves = {}
	run(mc, 1.0, { steer = 1 })                     -- vänd på stället
	local ws = rig.humanoid.WalkSpeed
	print(string.format("  fart i halt: %.3f m/s", mcSpeedBefore))
	print(string.format("  WalkSpeed vid vändning på stället: %.3f studs/s", ws))
	print(string.format("  heading vred sig: %.3f rad", math.abs(mc.loco.heading)))
	check("ingen synlig creep när hästen vänder på stället", ws < 0.05,
		string.format("(WalkSpeed %.3f, kräver < 0,05)", ws))
	check("hästen vänder sig ändå på stället", math.abs(mc.loco.heading) > 0.2,
		string.format("(%.3f rad)", math.abs(mc.loco.heading)))
end

print("\n── Bildfrekvensoberoende ──")
do
	local function after(dt)
		local mc = newMC()
		run(mc, 3.0, { forward = 1, steer = 1 }, dt)
		return mc.loco.speed, mc.loco.heading
	end
	local s30, h30 = after(1 / 30)
	local s60, h60 = after(1 / 60)
	local s144, h144 = after(1 / 144)
	local ds = math.max(math.abs(s30 - s144), math.abs(s60 - s144))
	local dh = math.max(math.abs(h30 - h144), math.abs(h60 - h144))
	print(string.format("  fart  30 Hz %.4f | 60 Hz %.4f | 144 Hz %.4f", s30, s60, s144))
	print(string.format("  kurs  30 Hz %.4f | 60 Hz %.4f | 144 Hz %.4f", h30, h60, h144))
	check("farten är oberoende av bildfrekvens", ds < 0.02,
		string.format("(spridning %.4f m/s)", ds))
	check("kursen är oberoende av bildfrekvens", dh < 0.05,
		string.format("(spridning %.4f rad)", dh))
end

print("\n── Acceleration och inbromsning ──")
do
	local mc = newMC()
	local t, dt, tider = 0, 1 / 60, {}
	local mal = { walk = false, trot = false }
	--[[ Första bildrutan är DRIV ur halt; bytet till trav är en andra
	     DRIV vid t = 3. Klockan startar med den första hjälpen, precis
	     som förut — det var `forward = 1` som var hjälpen då. ]]
	for _ = 1, 60 * 12 do
		mc:step(intent({ forward = 1,
			gaitUp = (t < dt) or (t > 3 and t < 3 + dt) }), dt)
		t += dt
		if not mal.walk and mc.loco.speed > 1.40 then mal.walk = t end
		if not mal.trot and mc.loco.speed > 3.10 then mal.trot = t end
	end
	print(string.format("  nådde skritt-tempo efter %.2f s", mal.walk or -1))
	print(string.format("  nådde trav-tempo efter %.2f s (bytte vid 3,00)", mal.trot or -1))
	check("skritt tar fäste inom en sekund", mal.walk and mal.walk < 1.0,
		string.format("(%.2f s)", mal.walk or -1))
	check("gångartsbytet syns inom en sekund", mal.trot and (mal.trot - 3.0) < 1.0,
		string.format("(%.2f s efter bytet)", (mal.trot or 0) - 3.0))
end

print("\n── Svarsprofil: tar snabbt, släpper mjukt ──")
do
	--[[ En bra styrning bygger upp svängen fort när man ber om den och
	     lämnar den mjukt när man släpper. Mäts som tid till halva
	     utslaget respektive tid tillbaka till nära noll.

	     Referensvärdet MÅSTE mätas i samma gångart som mätningen sker i:
	     med kurvaturmodellen skalar vridhastigheten med tempot, så ett
	     toppvärde från en högre gångart går aldrig att nå i en lägre.
	     Den första versionen av det här testet gjorde just det och
	     rapporterade ett fel som inte fanns. ]]
	local dt = 1 / 240
	local function varmUpp()
		local mc = newMC()
		driv(mc, dt)                        -- DRIV ur halt
		run(mc, 3.0, { forward = 1 }, dt)   -- och låt tempot sätta sig
		return mc
	end
	--[[ Steg 1: vad ÄR full sväng i den här gångarten? ]]
	local mc = varmUpp()
	local topp = 0
	for _ = 1, 240 * 2 do
		mc:step(intent({ forward = 1, steer = 1 }), dt)
		topp = math.max(topp, math.abs(mc.loco.turnRate))
	end
	--[[ Steg 2: hur fort når vi halva den? ]]
	mc = varmUpp()
	local t, tHalv = 0, nil
	for _ = 1, 240 * 2 do
		mc:step(intent({ forward = 1, steer = 1 }), dt); t += dt
		if not tHalv and math.abs(mc.loco.turnRate) >= topp * 0.5 then tHalv = t end
	end
	--[[ Steg 3: hur mjukt släpper den? ]]
	local tSlapp = 0
	for _ = 1, 240 * 3 do
		mc:step(intent({ forward = 1 }), dt); tSlapp += dt
		if math.abs(mc.loco.turnRate) <= topp * 0.1 then break end
	end
	print(string.format("  full sväng i skritt: %.3f rad/s", topp))
	print(string.format("  tid till halva svängen: %.3f s", tHalv or -1))
	print(string.format("  tid tillbaka till nära noll: %.3f s", tSlapp))
	check("svängen tar fäste snabbt", tHalv ~= nil and tHalv < 0.30,
		string.format("(%.3f s, kräver < 0,30)", tHalv or -1))
	check("svängen släpper utan att snäppa", tSlapp > 0.05,
		string.format("(%.3f s)", tSlapp))
end

--[[ HÄR STOD EN SAMMANFATTNING MITT I SPECEN, och den var ett hål.

     roblox/tests/kor.sh kräver tre saker för grönt: exitkod 0, inga
     FEL-rader, och att specen NÅDDE SIN SLUTRAD. Det tredje finns för att
     en krasch inte ska se ut som grönt. En "Alla mätningar gick igenom."
     halvvägs in gjorde det kravet uppfyllt oavsett vad som hände sedan —
     kraschade specen efter den här punkten var slutradskravet ändå
     uppfyllt, och bara exitkoden återstod som skydd.

     Borttagen i G02-A. Sammanfattningen skrivs en gång, sist. ]]

print("\n── Gångartsbyten: inget flimmer vid gränserna ──")
do
	--[[ Det som gör ett gångartsbyte orent är flimmer: hästen ligger på en
	     bandgräns och gångarten hoppar fram och tillbaka mellan bildrutor,
	     så animationen studsar. Mäts genom att sakta rulla farten genom
	     hela spannet och räkna hur många gånger gångarten byter. En ren
	     upprullning från halt till galopp ska ge TRE byten, inte fler.

	     Det stod fyra här, och gick ändå igenom, därför att fyrsprånget
	     var spelbart. Efter senior review 2026-09-05 slutar spelarens
	     stege vid galopp (Gaits.SPELBAR_TOPP), och då är tre rätt. ]]
	local mc = newMC()
	local dt = 1 / 60
	local byten, forra = 0, mc.loco.gait
	local sekvens = { mc.loco.gait }
	--[[ Stega upp en gångart var tredje sekund och låt farten hinna ifatt. ]]
	for steg = 1, 3 do
		for i = 1, 180 do
			mc:step(intent({ forward = 1, gaitUp = (i == 1) }), dt)
			if mc.loco.gait ~= forra then
				byten += 1; forra = mc.loco.gait
				table.insert(sekvens, mc.loco.gait)
			end
		end
	end
	print("  uppåt:  " .. table.concat(sekvens, " → "))
	check("tre byten upp, inget flimmer", byten == 3,
		string.format("(%d byten)", byten))

	--[[ Och samma väg ned. ]]
	local ned, forraNed = 0, mc.loco.gait
	local sekvensNed = { mc.loco.gait }
	for steg = 1, 3 do
		for i = 1, 180 do
			mc:step(intent({ forward = 0, gaitDown = (i == 1) }), dt)
			if mc.loco.gait ~= forraNed then
				ned += 1; forraNed = mc.loco.gait
				table.insert(sekvensNed, mc.loco.gait)
			end
		end
	end
	print("  nedåt:  " .. table.concat(sekvensNed, " → "))
	check("tre byten ned, inget flimmer", ned == 3,
		string.format("(%d byten)", ned))
end

print("\n── Låg fart: precision i skritt ──")
do
	--[[ Precision vid låg fart betyder att man kan lägga en liten
	     kursändring utan att hästen kastar sig runt. Mäts som kurs efter
	     ett halvsekunds utslag i skritt jämfört med i galopp — skritt
	     ska ge finare kontroll, alltså mindre utslag per tidsenhet.

	     Jämförelsen gick förut mot fyrsprång med fyra impulser. Den
	     gångarten är inte spelbar längre, och fyra impulser landar nu i
	     galopp — samma mätning med fel etikett. Tre impulser, och
	     etiketten säger galopp. ]]
	local function svangIGangart(gangart, steg)
		local mc = newMC()
		for _ = 1, steg do mc:step(intent({ forward = 1, gaitUp = true }), 1 / 60) end
		run(mc, 4.0, { forward = 1 })
		local h0 = mc.loco.heading
		run(mc, 0.5, { forward = 1, steer = 1 })
		local d = math.abs((mc.loco.heading - h0 + math.pi) % (2 * math.pi) - math.pi)
		return d, mc.loco.speed
	end
	local dSkritt, vSkritt = svangIGangart("walk", 1)
	local dGalopp, vGalopp = svangIGangart("canter", 3)
	print(string.format("  skritt (%.1f m/s): %.3f rad på 0,5 s", vSkritt, dSkritt))
	print(string.format("  galopp (%.1f m/s): %.3f rad på 0,5 s", vGalopp, dGalopp))
	check("skritt ger finare kontroll än galopp", dSkritt < dGalopp,
		string.format("(%.3f mot %.3f rad)", dSkritt, dGalopp))
end

print("\n── Svängradie per gångart och nivå (paritet mot webben) ──")
do
	--[[ Samma tabell som webbversionens mätning, så att paritetsraden i
	     auditen bygger på jämförbara siffror och inte på en beskrivning.
	     Tempot låses vid gångartens hemtempo och styrningen hålls tills
	     kurvaturen satt sig. ]]
	local dt = 1 / 120
	local rader = {}
	--[[ Stegen var förut 2/3/4 och etiketterna alltså förskjutna ETT
	     steg: raden märkt "walk" reds i trav, "trot" i galopp och
	     "canter" i fyrsprång. Provet passerade ändå — radien växte —
	     men paritetsraden byggde på fel gångarters svängfaktorer. Att
	     fyrsprånget stängdes gjorde felet synligt: två rader landade i
	     samma gångart och gav samma radie. En impuls per gångart. ]]
	for _, rad in { { "walk", 1.45, 1 }, { "trot", 3.20, 2 }, { "canter", 5.60, 3 } } do
		local namn, tempo, steg = rad[1], rad[2], rad[3]
		for _, s in { 0.25, 0.50, 1.00 } do
			local mc = newMC()
			--[[ Stega upp i rätt gångart, lås sedan tempot. ]]
			for _ = 1, steg do
				for i = 1, 120 * 3 do
					mc:step(intent({ forward = 1, gaitUp = (i == 1) }), dt)
				end
			end
			mc.loco.speed = tempo
			for _ = 1, 120 * 3 do
				mc.loco.speed = tempo
				mc:step(intent({ forward = 1, steer = s }), dt)
			end
			local k = math.abs(mc.curvature)
			local omega = math.abs(mc.loco.turnRate)
			rader[#rader + 1] = { namn = namn, tempo = tempo, styr = s,
				kappa = k, radie = if k > 1e-4 then 1 / k else 999,
				grader = omega * 180 / math.pi }
		end
	end
	print("  gångart  tempo  styr   kurvatur  radie(m)   °/s")
	for _, r in rader do
		print(string.format("  %-8s %5.2f  %.2f   %.4f   %7.2f   %5.1f",
			r.namn, r.tempo, r.styr, r.kappa, r.radie, r.grader))
	end
	--[[ Kravet: radien ska ÖKA med gångarten vid samma styrutslag. ]]
	local full = {}
	for _, r in rader do if r.styr == 1.00 then full[r.namn] = r.radie end end
	check("radien ökar med gångarten vid full styrning",
		full.walk < full.trot and full.trot < full.canter,
		string.format("(%.1f → %.1f → %.1f m)", full.walk, full.trot, full.canter))
	--[[ Och 25 < 50 < 100 i kurvatur, alltså tre användbara nivåer. ]]
	local w = {}
	for _, r in rader do if r.namn == "walk" then w[r.styr] = r.kappa end end
	check("25/50/100 % ger tre skilda kurvaturer",
		w[0.25] < w[0.50] and w[0.50] < w[1.00],
		string.format("(%.4f < %.4f < %.4f)", w[0.25], w[0.50], w[1.00]))
end

--[[ Stega upp till en gångart med samma gaitUp-pulser som spelaren ger. ]]
local function upToGait(mc, steg, dt)
	dt = dt or 1 / 60
	for _ = 1, steg do
		for i = 1, math.floor(2.5 / dt) do
			mc:step(intent({ forward = 1, gaitUp = (i == 1) }), dt)
			local hum = mc.rig.humanoid
			local dir = hum._moves[#hum._moves]
			if dir then
				local ny = mc.rig.root.Position + dir * (hum.WalkSpeed * dt)
				mc.rig.root.Position = ny
				mc.rig.root.CFrame = CFrame.new(ny) * CFrame.Angles(0, mc.loco.heading, 0)
			end
		end
	end
end

print("\n── Blocker A: riggens kurs följer den vi räknat fram ──")
do
	--[[ `HorseService` sätter AutoRotate = false. Då finns det ingen som
	     vrider riggen åt oss, och den enda kurs spelaren ser är den som
	     står skriven på roten. Mätningen jämför den mot `loco.heading`.
	     Innan rättningen skrevs kursen bara vid vändning på stället: under
	     ritt böjde rörelsevektorn av medan riggen stod kvar och pekade
	     rakt fram. ]]
	local rader = {}
	for _, fall in { { 1, "walk" }, { 2, "trot" }, { 3, "canter" } } do
		local mc = newMC()
		upToGait(mc, fall[1])
		runMoving(mc, 2.0, { forward = 1, steer = 1 })
		local avvik = math.abs(vinkelDiff(rigYaw(mc), mc.loco.heading))
		table.insert(rader, { gangart = mc.loco.gait, heading = mc.loco.heading,
			yaw = rigYaw(mc), avvik = avvik })
	end
	print("  gångart   loco.heading  riggens yaw   avvikelse")
	local varst = 0
	for _, r in rader do
		varst = math.max(varst, r.avvik)
		print(string.format("  %-8s  %8.4f      %8.4f     %.2e rad",
			r.gangart, r.heading, r.yaw, r.avvik))
	end
	check("riggen pekar dit hästen är på väg i alla gångarter", varst < 1e-6,
		string.format("(värsta avvikelsen %.2e rad)", varst))

	--[[ Rak linje: ingen drift. En kurs som kryper utan styrning är det
	     som får en häst att gå snett över ridhuset. ]]
	local mc = newMC()
	upToGait(mc, 2)
	local h0 = mc.loco.heading
	runMoving(mc, 5.0, { forward = 1 })
	local drift = math.abs(vinkelDiff(rigYaw(mc), h0))
	check("ingen kursdrift utan styrutslag", drift < 1e-9,
		string.format("(%.2e rad på 5 s i %s)", drift, mc.loco.gait))

	--[[ Vändning vänster → höger ska passera neutralläget utan snärt.
	     Måttet är största kurssteg per bildruta: ett snäpp syns som en
	     enda ruta som är mångdubbelt större än de omkring. ]]
	local mcv = newMC()
	upToGait(mcv, 2)
	runMoving(mcv, 1.5, { forward = 1, steer = -1 })
	local forra, storst, dt = rigYaw(mcv), 0, 1 / 60
	local start = mcv.curvature
	local minsta = math.abs(start)
	for _ = 1, math.floor(3.0 / dt) do
		runMoving(mcv, dt, { forward = 1, steer = 1 }, dt)
		minsta = math.min(minsta, math.abs(mcv.curvature))
		local nu = rigYaw(mcv)
		storst = math.max(storst, math.abs(vinkelDiff(nu, forra)))
		forra = nu
	end
	--[[ Provet letade förut efter ett TECKENBYTE mellan två bildrutor
	     (innan * nu < 0). Det missar det starkaste utfallet av alla: att
	     hästen råkar landa EXAKT på noll en bildruta, vilket kurvaturens
	     dödband gör att den kan. Då är produkten noll, inte negativ, och
	     ett perfekt genomgående såg ut som ett hopp. Kravet är i stället
	     att svängen bytte håll OCH att den var nära noll på vägen. ]]
	--[[ Mätt på KURVATUREN och inte på vridhastigheten. Vridhastigheten
	     är kurvatur × fart, så samma båge ger olika tal i olika gångart
	     — en gräns i rad/s hade mätt farten lika mycket som bågen. ]]
	local passerade = start * mcv.curvature < 0 and minsta < 0.02
	check("vänster → höger passerar faktiskt genom neutralt", passerade,
		string.format("(κ %.4f → %.4f, minst %.5f 1/m på vägen)",
			start, mcv.curvature, minsta))
	check("och gör det utan snäpp", storst < 0.03,
		string.format("(största kurssteg %.4f rad/bildruta i %s)", storst, mcv.loco.gait))

	--[[ Vändning på stället ska fortfarande fungera, och övergången till
	     framåtrörelse får inte ge ett hopp i kursen. ]]
	local mcs = newMC()
	local fore = rigYaw(mcs)
	runMoving(mcs, 1.5, { steer = 1 })
	local efterStilla = rigYaw(mcs)
	check("vändning på stället vrider riggen",
		math.abs(vinkelDiff(efterStilla, fore)) > 0.3,
		string.format("(%.3f rad)", math.abs(vinkelDiff(efterStilla, fore))))

	local forraS, storstS = efterStilla, 0
	for _ = 1, math.floor(2.5 / dt) do
		runMoving(mcs, dt, { forward = 1, steer = 1 }, dt)
		local nu = rigYaw(mcs)
		storstS = math.max(storstS, math.abs(vinkelDiff(nu, forraS)))
		forraS = nu
	end
	check("övergången från vändning på stället till ritt är kontinuerlig",
		storstS < 0.03, string.format("(största kurssteg %.4f rad/bildruta)", storstS))
end

print("\n── Blocker B: sträcka per fasvarv ──")
do
	--[[ CYKELLÄNGD = sträckan under ETT helt normaliserat fasvarv, fas
	     0 → 1. Den mäts här som den faktiskt blir, inte som tabellen
	     påstår. Fasen summeras kontinuerligt i stället för att räkna hela
	     varv: annars kastas den sista ofullständiga biten och siffran blir
	     några procent fel av ren avrundning. ]]
	local function matCykel(steg, sekunder)
		local mc = newMC()
		upToGait(mc, steg)
		local dt, forra, varv, stracka = 1 / 60, mc.loco.phase, 0, 0
		for _ = 1, math.floor(sekunder / dt) do
			stracka += runMoving(mc, dt, { forward = 1 }, dt)
			varv += (mc.loco.phase - forra) % 1
			forra = mc.loco.phase
		end
		return { gangart = mc.loco.gait, stracka = stracka, varv = varv,
			perVarv = stracka / varv, tabell = Gaits.cycleLength(mc.loco.gait) }
	end

	print("  gångart   sträcka   fasvarv   m/varv   tabell   avvikelse")
	local varst = 0
	for _, steg in { 1, 2, 3 } do
		local r = matCykel(steg, 20.0)
		local avvik = math.abs(r.perVarv - r.tabell) / r.tabell
		varst = math.max(varst, avvik)
		print(string.format("  %-8s  %6.1f m   %6.2f   %.3f    %.3f    %.2f %%",
			r.gangart, r.stracka, r.varv, r.perVarv, r.tabell, avvik * 100))
	end
	check("uppmätt sträcka per fasvarv följer cycleLength", varst < 0.005,
		string.format("(värsta avvikelsen %.3f %%)", varst * 100))

	--[[ 10 m och 20 m rak linje: antalet fasvarv ska fördubblas. ]]
	local varvVid = {}
	for _, mal in { 10, 20 } do
		local mc = newMC()
		upToGait(mc, 2)
		local dt, forra, varv, gatt = 1 / 60, mc.loco.phase, 0, 0
		while gatt < mal do
			gatt += runMoving(mc, dt, { forward = 1 }, dt)
			varv += (mc.loco.phase - forra) % 1
			forra = mc.loco.phase
		end
		varvVid[mal] = varv
		print(string.format("  %2d m i %-7s → %.2f fasvarv", mal, mc.loco.gait, varv))
	end
	check("dubbel sträcka ger dubbelt antal fasvarv",
		math.abs(varvVid[20] / varvVid[10] - 2) < 0.02,
		string.format("(kvot %.4f)", varvVid[20] / varvVid[10]))

	--[[ Ingen förflyttning ska inte flytta fasen — inte ens när koden
	     begär full fart. Det är krocken mot väggen. Den allra första
	     bildrutan efter blockeringen bär den sträcka hästen HANN gå innan
	     den tog i väggen, så kravet är att fasen stannar därefter. ]]
	local mcb = newMC()
	upToGait(mcb, 2)
	local dt = 1 / 60
	runMoving(mcb, dt, { forward = 1 }, dt, true)      -- bildrutan som bär resten
	local fasFore = mcb.loco.phase
	runMoving(mcb, 3.0, { forward = 1 }, dt, true)
	check("blockerad häst trampar inte i luften",
		math.abs(mcb.loco.phase - fasFore) < 1e-9,
		string.format("(fasen rörde sig %.2e på 3 s mot vägg)",
			math.abs(mcb.loco.phase - fasFore)))

	--[[ Och stillastående häst med noll begärd fart. ]]
	local mch = newMC()
	local fasH = mch.loco.phase
	runMoving(mch, 3.0, {})
	check("stillastående häst går inte på stället",
		math.abs(mch.loco.phase - fasH) < 1e-9)
end

print("\n── Animationen följer marken, inte klockan (#44) ──")
do
	--[[ Fasen räknades distanslåst redan, och hovljuden låg på den. Men
	     BENEN spelades av Roblox egen klocka via `AdjustSpeed`, alltså av en
	     annan tid än ljudet. Mätningarna nedan är skrivna för att falla på
	     den gamla koden och hålla på den nya.

	     `AnimationController` har aldrig förr nåtts av en spec — riggstubben
	     lämnade `animator = nil`, så modulen gick inte ens att konstruera.
	     Därför kunde felet ligga kvar. ]]
	local function anim(length)
		local rig = __makeAnimRig(length)
		return AnimationController.new(rig, STATS), rig
	end

	local function loco(o)
		return { state = o.state or "Trot", gait = o.gait or "trot",
			speed = o.speed or 4.0, phase = o.phase or 0,
			turnRate = 0, grounded = true, airborne = false, heading = 0 }
	end

	--[[ 1. Läget ska vara fasen gånger klipplängden. Längden är med flit inte
	     1 i stubben, så ett glömt multiplicerande syns. ]]
	local ac, rig = anim(0.86)
	ac:step(loco({ phase = 0.25 }), 1 / 60)
	local tr = rig._tracks.Trot
	check("läget i klippet är fasen gånger klipplängden",
		tr ~= nil and math.abs(tr.TimePosition - 0.25 * 0.86) < 1e-9,
		tr and string.format("(TimePosition %.4f, väntade %.4f)",
			tr.TimePosition, 0.25 * 0.86) or "(spåret Trot laddades inte)")

	--[[ 2. Roblox egen framdrivning måste vara avstängd. Lämnas den på lägger
	     den till en halv bildruta i taget ovanpå vår spolning — samma glid vi
	     just tog bort, men långsammare och svårare att se. ]]
	check("klippets egen klocka är avstängd i gångart",
		tr ~= nil and tr.Speed == 0,
		tr and string.format("(Speed %.3f)", tr.Speed) or "")

	--[[ 3. LÄGET I KLIPPET SKA FÖLJA UPPMÄTT STRÄCKA, inte förfluten tid.

	     Provet räknar förväntat läge ur den sträcka hästen FAKTISKT kom och
	     ur `Gaits.cycleLength` — två vägar som inte är samma kod som den
	     provade raden. Gångarten hålls konstant hela mätningen, annars
	     blandas två cykellängder i samma summa.

	     Det körs vid 60 och 20 bilder/s med samma krav på båda. Målgruppen
	     sitter på skolutrustning: en klockdriven animation glider ifrån
	     marken just när bildrutan svajar, och då landar hovljudet på ett
	     ställe medan hoven syns på ett annat. ]]
	local function lagePerStracka(dt)
		local a, r = anim(0.86)
		local mc = MovementController.new(r, STATS)
		local function flytta()
			local hum = r.humanoid
			local dir = hum._moves[#hum._moves]
			if dir then
				local ny = r.root.Position + dir * (hum.WalkSpeed * dt)
				r.root.Position = ny
				r.root.CFrame = CFrame.new(ny) * CFrame.Angles(0, mc.loco.heading, 0)
				return (dir * (hum.WalkSpeed * dt)).Magnitude
			end
			return 0
		end
		-- Upp i trav och låt farten sätta sig, utan att mäta sträckan än.
		for i = 1, math.floor(6.0 / dt + 0.5) do
			mc:step(intent({ forward = 1, gaitUp = (i == 1 or i == math.floor(1.5 / dt)) }), dt)
			flytta()
			a:step(mc.loco, dt)
		end
		if mc.loco.state ~= "Trot" then return nil, mc.loco.state end
		-- Nu mäts: fas och sträcka från samma nollpunkt, konstant gångart.
		local fas0 = mc.loco.phase
		local strackaStuds = 0
		for _ = 1, math.floor(4.0 / dt + 0.5) do
			mc:step(intent({ forward = 1 }), dt)
			strackaStuds += flytta()
			a:step(mc.loco, dt)
			if mc.loco.state ~= "Trot" then return nil, mc.loco.state end
		end
		local meter = strackaStuds / Config.STUDS_PER_METRE
		local varv = meter / Gaits.cycleLength("trot")
		local vantat = ((fas0 + varv) % 1) * 0.86
		local faktiskt = r._tracks.Trot.TimePosition
		-- En bildrutas förflyttning, uttryckt i klipptid.
		local marginal = ((mc.rig.humanoid.WalkSpeed * dt) / Config.STUDS_PER_METRE)
			/ Gaits.cycleLength("trot") * 0.86 + 1e-6
		return math.abs(faktiskt - vantat), marginal, meter, mc.loco.state
	end
	for _, dt in { 1 / 60, 1 / 20 } do
		local avvikelse, marginal, meter, tillstand = lagePerStracka(dt)
		check(string.format("läget följer uppmätt sträcka vid %d bilder/s",
			math.floor(1 / dt + 0.5)),
			avvikelse ~= nil and avvikelse <= marginal,
			avvikelse and string.format("(avvikelse %.5f s, marginal %.5f s, %.1f m i %s)",
				avvikelse, marginal, meter, tostring(tillstand))
				or string.format("(gångarten bytte till %s under mätningen)",
					tostring(marginal)))
	end

	--[[ 4. Krock mot vägg. Fasen står still, alltså ska benen också göra det.
	     Förut fortsatte klippet av sig självt och hästen trampade i luften
	     med tysta hovar, eftersom ljudet låg på fasen och benen inte. ]]
	local ab, rb = anim(0.86)
	local l = loco({ phase = 0.4 })
	ab:step(l, 1 / 60)
	local fore = rb._tracks.Trot.TimePosition
	for _ = 1, 180 do ab:step(l, 1 / 60) end   -- fasen rörs inte: väggen
	check("blockerad häst trampar inte i luften med benen heller",
		math.abs(rb._tracks.Trot.TimePosition - fore) < 1e-9,
		string.format("(läget rörde sig %.2e på 3 s mot vägg)",
			math.abs(rb._tracks.Trot.TimePosition - fore)))

	--[[ 5. HÄNDELSEKLIPPEN ska INTE spolas av fasen. Ett stopp ska ta lika
	     lång tid varje gång, och en fas som slutar ticka när hästen står
	     still skulle frysa klippet i sin första bildruta. ]]
	local ah, rh = anim(0.86)
	ah:step(loco({ state = "Stopping", gait = "halt", speed = 0.5 }), 1 / 60)
	local stopp = rh._tracks.Stop
	check("händelseklipp spelas av sin egen klocka",
		stopp ~= nil and stopp.Speed ~= 0,
		stopp and string.format("(Speed %.3f)", stopp.Speed) or "(Stop laddades inte)")

	--[[ 6. Reservfallet. `Length` är 0 innan klippet hämtats från servern.
	     Då ska klockan användas — hellre något fel de första bildrutorna än
	     en häst fastfrusen i ruta ett. ]]
	local a0, r0 = anim(0)
	a0:step(loco({ phase = 0.3 }), 1 / 60)
	local t0 = r0._tracks.Trot
	check("oläst klipplängd faller tillbaka på klockan i stället för att frysa",
		t0 ~= nil and t0.Speed ~= 0 and t0.TimePosition == 0,
		t0 and string.format("(Speed %.3f, läge %.3f)", t0.Speed, t0.TimePosition) or "")
end

--[[ ── G02-A: TELEMETRIN UR EN RIKTIG CONTROLLER-FRAME ──────────────
     Senior review av #86, blocker B: paritetsspecen provade Telemetri.las()
     mot en HANDSKRIVEN `loco`-tabell, alltså mot något jag själv hittat på.
     Det bevisar att funktionen läser en tabell, inte att den läser hästen.

     Här körs en verklig MovementController i verkliga bildrutor — samma
     `runMoving` som resten av specen använder, med riktig förflyttning —
     och telemetrin läses ur DESS loco och DESS kurvatur, precis som
     klientens ridloop gör.

     Kontrollen är också att lagret är RENT: samma frames körda med och utan
     telemetriavläsning ska ge exakt samma rörelse. Kan avläsningen ändra
     hästen är den inte read-only, och då hör den inte hemma i ridloopen. ]]
do
	print("")
	print("── G02-A: telemetri ur en riktig MovementController-frame ───")

	local ritt = Telemetri.sittUpp(Telemetri.nyRitt(), "bandit", "ridhus")

	local mc = newMC()
	driv(mc)                            -- DRIV ur halt, se noten vid `driv`
	runMoving(mc, 6, { forward = 1, steer = 0.6 })
	local loco = mc.loco
	Telemetri.foljGangart(ritt, loco.gait)
	local tm = Telemetri.las(ritt, loco, mc.curvature)

	check("controllern rörde sig på riktigt innan telemetrin lästes",
		loco.speed > 0.5 and math.abs(mc.curvature) > 1e-4,
		string.format("(fart %.2f m/s, gångart %s, κ %.4f 1/m)", loco.speed, loco.gait, mc.curvature))

	local kravda = { "uppsutten", "hast", "gangart", "gangartGlapp", "fart",
		"onskadFart", "kurvatur", "svangradie", "vridhastighet", "rytm", "steglangd" }
	local saknas = {}
	for _, k in kravda do if tm[k] == nil then table.insert(saknas, k) end end
	check("telemetrin fylls ur controllerns eget tillstånd",
		#saknas == 0 and tm.uppsutten == true and tm.hast == "bandit",
		if #saknas > 0 then "saknas: " .. table.concat(saknas, ", ")
		else string.format("gångart %s, fart %.2f, radie %.1f m, rytm %.2f",
			tm.gangart, tm.fart, tm.svangradie, tm.rytm))

	check("vridhastighet = kurvatur × tempo, mätt på controllern",
		math.abs(tm.vridhastighet - tm.kurvatur * tm.fart) < 1e-6,
		string.format("(%.4f rad/s = %.4f × %.2f)", tm.vridhastighet, tm.kurvatur, tm.fart))

	--[[ REN AVLÄSNING: två identiska körningar, en med telemetri varje
	     bildruta och en utan. Skiljer de sig har lagret rört rörelsen. ]]
	local a, b = newMC(), newMC()
	local r2 = Telemetri.sittUpp(Telemetri.nyRitt(), "bandit", "ridhus")
	local dt = 1 / 60
	for _ = 1, 360 do
		a:step(intent({ forward = 1, steer = 0.6 }), dt)
		b:step(intent({ forward = 1, steer = 0.6 }), dt)
		Telemetri.foljGangart(r2, b.loco.gait)
		Telemetri.las(r2, b.loco, b.curvature)
	end
	local dFart = math.abs(a.loco.speed - b.loco.speed)
	local dKurv = math.abs(a.curvature - b.curvature)
	local dKurs = math.abs(a.loco.heading - b.loco.heading)
	check("avläsningen ändrar inte rörelsen (fart, kurvatur, kurs identiska)",
		dFart < 1e-12 and dKurv < 1e-12 and dKurs < 1e-12,
		string.format("(Δfart %.2e, Δκ %.2e, Δkurs %.2e)", dFart, dKurv, dKurs))

	--[[ Uppsittningen är ett tillstånd även här: släpps ritten ska
	     telemetrin sluta påstå att någon sitter upp. ]]
	Telemetri.sittAv(ritt)
	local efter = Telemetri.las(ritt, loco, mc.curvature)
	check("avsittning syns i telemetrin ur samma controller",
		efter.uppsutten == false and efter.hast == nil,
		string.format("uppsutten %s", tostring(efter.uppsutten)))
end

--[[ PARADEN — G02-A.1 P5, paritet med webben.

     Webben mätte fram att hjälpens styrka inte påverkade halten alls:
     varje parad var en nödbromsning. Roblox hade redan skillnaden, men
     ingen mätte den. Mekanismen skiljer sig — Roblox lägger på
     M.BrakeExtra när S hålls, webben läser tygelns och sitsens styrka —
     men BETEENDET ska vara detsamma: ber du bestämdare stannar hon
     fortare. Det är den sortens paritet som gäller när ytorna har olika
     inputmodell. ]]
do
	print("\n── Paraden: ber man bestämdare stannar hon fortare ──")
	local dt = 1 / 240
	local function stoppa(bakat)
		local mc = newMC()
		upToGait(mc, 3)                       -- upp i galopp
		run(mc, 2.0, { forward = 1 }, 1 / 60) -- låt tempot sätta sig
		local fran = mc.loco.speed
		local t, ret, forra = 0, 0, mc.loco.speed
		for _ = 1, math.floor(12 / dt) do
			mc:step(intent({ forward = if bakat then -1 else 0, gaitDown = (t < dt) }), dt)
			ret = math.max(ret, (forra - mc.loco.speed) / dt)
			forra = mc.loco.speed
			t += dt
			if mc.loco.speed < 0.02 then break end
		end
		return fran, t, ret
	end
	--[[ Nedstegning utan S mot nedstegning MED S. Samma häst, samma
	     startläge, samma gångartsbegäran — bara bromshjälpen skiljer. ]]
	local f1, t1, r1 = stoppa(false)
	local f2, t2, r2 = stoppa(true)
	check("bestämd broms bromsar hårdare än enbart nedstegning", r2 > r1 * 1.10,
		string.format("topp %.2f mot %.2f m/s² (från %.2f respektive %.2f m/s)",
			r2, r1, f2, f1))
end

--[[ BÅGEN ÄNDRAS ALDRIG FORTARE VID ETT BYTE ÄN VID EN INSVÄNGNING.

     G02-A.1 P4, samma självrefererande krav som webbens ridtest.
     Kurvaturens ändringstakt vid ett riktningsbyte jämförs med samma
     takt vid den hårdaste insvängningen från rakt. Bytet får inte vara
     snabbare: det är fysiskt samma rörelse, att lägga en båge i
     kroppen, och ett byte som går fortare är ett ryck.

     Utan taket i MovementController mäter webben 1,43 gånger snabbare.
     Marginalen 1,15 är taket självt — CurvatureRateTime är satt med
     luft så att en vanlig insvängning aldrig bromsas. ]]
do
	print("\n── Bågen ändras aldrig fortare vid ett byte än vid en insvängning ──")
	local dt = 1 / 60
	local function takt(spar)
		local m = 0
		for i = 2, #spar do m = math.max(m, math.abs(spar[i] - spar[i - 1]) / dt) end
		return m
	end
	--[[ Insvängning från rakt. ]]
	local a = newMC(); upToGait(a, 2); run(a, 2.0, { forward = 1 }, dt)
	local sIn = {}
	for _ = 1, math.floor(3.0 / dt) do
		a:step(intent({ forward = 1, steer = 1 }), dt)
		table.insert(sIn, a.curvature)
	end
	--[[ Riktningsbyte från etablerad full vänster. ]]
	local b = newMC(); upToGait(b, 2); run(b, 3.0, { forward = 1, steer = -1 }, dt)
	local sByte = {}
	for _ = 1, math.floor(3.0 / dt) do
		b:step(intent({ forward = 1, steer = 1 }), dt)
		table.insert(sByte, b.curvature)
	end
	local tIn, tByte = takt(sIn), takt(sByte)
	check("bytets takt överstiger inte insvängningens", tByte <= tIn * 1.15,
		string.format("byte %.3f mot insvängning %.3f 1/(m·s) = %.2f×",
			tByte, tIn, tByte / tIn))
end

--[[ GÅNGARTENS TRÖGHET I SVÄNGEN — G02-A.1 P3, mätt.

     Talet svangTau kom in i Gaits.luau i P3, men BARA som data: det
     lästes inte av någon och Roblox svängde likadant i alla gångarter
     medan tabellen påstod motsatsen. Webben hade det inkopplat, Roblox
     inte, och paritetsspecen jämförde tabeller — inte beteende. Nu läser
     MovementController det, och det här provet mäter att den gör det.

     Mätt som tiden till 90 % av sin egen slutkurvatur vid fullt utslag.
     Taken skiljer sig mellan gångarterna (galoppen svänger vidare), så
     jämförelsen görs mot varje gångarts EGET slutvärde — annars mäter
     man turn och inte svangTau. ]]
do
	print("\n── Galoppen lägger sig i bågen trögare än skritten ──")
	local dt = 1 / 240                              -- fin upplösning: tiden mäts
	local function tid90(steg)
		local mc = newMC()
		upToGait(mc, steg, 1 / 60)
		--[[ Rakt fram tills kurvaturen dött ut, så mätningen börjar från noll. ]]
		run(mc, 2.0, { forward = 1 }, 1 / 60)
		local slut = 0
		local mc2 = newMC()
		upToGait(mc2, steg, 1 / 60); run(mc2, 2.0, { forward = 1 }, 1 / 60)
		for _ = 1, math.floor(4.0 / dt) do mc2:step(intent({ forward = 1, steer = 1 }), dt) end
		slut = math.abs(mc2.curvature)
		local t = 0
		for _ = 1, math.floor(4.0 / dt) do
			mc:step(intent({ forward = 1, steer = 1 }), dt)
			t += dt
			if math.abs(mc.curvature) >= 0.90 * slut then break end
		end
		return t, slut, mc.loco.gait
	end
	local tW, kW, gW = tid90(1)
	local tC, kC, gC = tid90(3)
	check("galopp tar längre tid till 90 % av sin båge än skritt",
		tC > tW * 1.15,
		string.format("%s %.3f s (κ %.3f) mot %s %.3f s (κ %.3f)", gC, tC, kC, gW, tW, kW))
end

--[[ HÅLLEN TANGENT GER ETT STEG — paritet med webbens G02-A.1 P4.

     Webben mätte fram att en HÅLLEN framåthjälp inte kunde ge något
     gångartsbyte alls, och rättade det genom att läsa hjälpens resa över
     ett fönster i stället för per bildruta. Roblox har inte det felet,
     men det är värt att visa VARFÖR: här är gaitUp redan en flank,
     satt i Input.luau när tangenten går ned och nollställd i consume().

     Regeln är alltså densamma på båda ytorna — ett tryck är en begäran,
     att fortsätta hålla är ingen ny begäran — men den bor på olika
     ställen. Roblox löser den i inputlagret därför att tangenten är
     diskret; webben måste lösa den i modellen därför att hjälpen är
     analog och utjämnad och först DÄR har en historia att jämföras med.

     Faller det här provet klättrar hästen en gångart per bildruta så
     länge Shift hålls nere, alltså från halt till fyrsprång på under en
     tiondels sekund. ]]
do
	print("\n── Hållen tangent är EN begäran, inte en per bildruta ──")
	Input.unbind(); __setStick(nil); Input.bind()
	local mc = newMC()
	local dt = 1 / 60
	--[[ Upp i skritt först, så att steget som mäts inte är W:s egen
	     "ur halt startar skritt". ]]
	for i = 1, 180 do mc:step(intent({ forward = 1 }), dt) end
	local fore = mc.loco.targetGait
	__key(Enum.KeyCode.LeftShift, true)             -- Shift NED och kvar där
	for i = 1, 300 do
		local avsikt = Input.consume()
		avsikt.forward = 1
		mc:step(avsikt, dt)
	end
	local efter = mc.loco.targetGait
	__key(Enum.KeyCode.LeftShift, false)
	local steg = Gaits.index(efter) - Gaits.index(fore)
	check("hållen Shift i fem sekunder ger ETT steg upp", steg == 1,
		string.format("%s → %s (%d steg)", fore, efter, steg))
	Input.unbind()
end

--[[ ÖVERGÅNGSTIDERNA, MÄTTA — senior review 2026-09-05.

     Tabellparitet räcker inte för kärnrörelse. Det här provet KLOCKAR
     förloppet på en neutral häst och jämför mot kanon. Toleransen är
     uttalad: ±0,08 s, vilket är fem bildrutor i 60 Hz och rymmer att
     mätningen bara kan se hela steg.

     Motsvarande siffror på webben, mätta av tools/ridkansla.mjs:
     halt→skritt 0,81 · skritt→trav 0,96 · trav→galopp 1,21 ·
     nedåt bestämt 0,78. Kanonvärdena är 0,80 / 0,95 / 1,20 / 0,78. ]]
do
	print("\n── Övergångstiderna, mätta mot kanon ──")
	local dt = 1 / 240
	local T = Config.MOVEMENT.Transition
	--[[ Neutral häst: Acceleration 0,5 och lugnt temperament ger skalan
	     1,0, precis som webbens normaltyngd 0,4. ]]
	--[[ steg = 0 betyder att förloppet som klockas är halt→skritt, och då
	     får ekipaget INTE värmas upp först — annars klockas nästa förlopp
	     i stället. Första versionen gjorde det och mätte 0,95 s, vilket är
	     skritt→trav.

	     Noten sa förut att W ur halt startar skritt "av sig själv". Det
	     gjorde den fram till arkitekturbeslutet 2026-09-17; nu är W en
	     DRIV-impuls som alla andra, och `forward` startar ingenting. Att
	     uppvärmningen ändå är fel för steg = 0 beror på uppstegningen,
	     inte längre på framåtaxeln. ]]
	local function klocka(steg, ned)
		local mc = newMC()
		if steg > 0 then
			upToGait(mc, steg, 1 / 60)
			run(mc, 2.0, { forward = 1 }, 1 / 60)
		end
		--[[ Klockan startar när FÖRLOPPET startar, inte när hjälpen ges.
		     G02-B punkt 2 la in hästens svarstid mellan de två, och den
		     hör inte till förloppets längd — den mäts för sig i
		     svarsprovet nedan. Webbens motsvarande prov klockar samma
		     sträcka. Blandades de ihop skulle det här provet mäta två
		     saker och kunna bli grönt av att den ena växer medan den
		     andra krymper. ]]
		local t, sett, tick = nil, nil, 0
		for _ = 1, math.floor(4.0 / dt) do
			local avsikt = if ned
				then intent({ gaitDown = (tick < dt) })
				else intent({ forward = 1, gaitUp = (tick < dt) })
			mc:step(avsikt, dt)
			tick += dt
			if mc._ov then
				if t == nil then t = 0 end
				sett = mc._ov.langd
				t += dt
			elseif t ~= nil then
				return t, sett
			end
		end
		return nil, sett
	end
	local rader = {
		{ "halt→skritt", 0, false, T.walk },
		{ "skritt→trav", 1, false, T.trot },
		{ "trav→galopp", 2, false, T.canter },
		{ "galopp→trav", 3, true, T.downSoft },
	}
	local varst, sam = 0, {}
	for _, rad in rader do
		local matt = klocka(rad[2], rad[3])
		local avvik = if matt then math.abs(matt - rad[4]) else 99
		varst = math.max(varst, avvik)
		table.insert(sam, string.format("%s %.2f/%.2f", rad[1], matt or -1, rad[4]))
		print(string.format("  %-12s mätt %.3f s mot kanon %.2f s", rad[1], matt or -1, rad[4]))
	end
	check("uppmätta övergångstider ligger inom ±0,08 s av kanon",
		varst <= 0.08, string.format("(största avvikelse %.3f s) %s", varst, table.concat(sam, " ")))
end

--[[ NÄR BYTER SJÄLVA GÅNGARTEN — senior re-review 2026-09-05.

     Föregående prov klockar när FÖRLOPPET slutar. Det säger ingenting om
     när loco.gait byter, och det är den siffran animation, telemetri och
     kamera följer. Webben byter etikett vid BYTPUNKT = 55 % av
     förloppet; Roblox ska göra detsamma, och det ska mätas och inte
     läsas ur en tabell.

     Väntade tider = switchAt × förloppets längd:
       halt→skritt 0,55 × 0,80 = 0,44 s
       skritt→trav 0,55 × 0,95 = 0,52 s
       trav→galopp 0,55 × 1,20 = 0,66 s
     Samma tal som webbens ridkansla mäter i kolumnen "etikett". ]]
do
	print("\n── När byter själva gångarten ──")
	local dt = 1 / 240
	local T = Config.MOVEMENT.Transition
	local function bytestid(steg, langd)
		local mc = newMC()
		if steg > 0 then
			upToGait(mc, steg, 1 / 60)
			run(mc, 2.0, { forward = 1 }, 1 / 60)
		end
		local fore = mc.loco.gait
		--[[ Samma sak här: `t` börjar räkna när förloppet startar. Det
		     provet mäter är VAR I FÖRLOPPET etiketten byter, och
		     svarstiden ligger före förloppet. ]]
		local t, tick = nil, 0
		for _ = 1, math.floor(4.0 / dt) do
			mc:step(intent({ forward = 1, gaitUp = (tick < dt) }), dt)
			tick += dt
			if mc._ov and t == nil then t = 0 end
			if t ~= nil then t += dt end
			if mc.loco.gait ~= fore then return t, mc.loco.gait end
		end
		return nil, mc.loco.gait
	end
	local rader = {
		{ "halt→skritt", 0, T.walk },
		{ "skritt→trav", 1, T.trot },
		{ "trav→galopp", 2, T.canter },
	}
	local varst, sam = 0, {}
	for _, rad in rader do
		local matt = bytestid(rad[2], rad[3])
		local vantad = T.switchAt * rad[3]
		local avvik = if matt then math.abs(matt - vantad) else 99
		varst = math.max(varst, avvik)
		table.insert(sam, string.format("%s %.2f/%.2f", rad[1], matt or -1, vantad))
		print(string.format("  %-12s bytte vid %.3f s, väntat %.2f s (%.0f %% av %.2f)",
			rad[1], matt or -1, vantad, T.switchAt * 100, rad[3]))
	end
	check("gångarten byter vid switchAt-punkten, inte när tempot passerar ett band",
		varst <= 0.06, string.format("(största avvikelse %.3f s) %s", varst, table.concat(sam, " ")))
end

--[[ MÄTVÄRDE, inget krav: hur länge hästen rör sig med stillastående
     klipp under halt→skritt. Etiketten är "halt" till 55 %, och halt har
     ingen steglängd — samma egenskap som webben, där Gait.steglangd
     returnerar 0 för halt. Talet redovisas för att det ska SYNAS, inte
     för att jag satt en gräns för det. ]]
do
	print("\n── Halt→skritt: fönstret med rörelse men stillastående klipp ──")
	local dt = 1 / 240
	local mc = newMC()
	local anim = AnimationController.new(mc.rig, STATS)
	local t, rorFran, klippVid = 0, nil, nil
	while t < 1.5 do
		mc:step(intent({ forward = 1 }), dt)
		anim:step(mc.loco, dt)
		t += dt
		if not rorFran and math.abs(mc.loco.speed) >= 0.25 then rorFran = t end
		if rorFran and not klippVid and anim.current ~= "Idle" then klippVid = t end
	end
	print(string.format("  rörelse från %.3f s, gångartsklipp från %.3f s → fönster %.3f s",
		rorFran or -1, klippVid or -1, (klippVid or 0) - (rorFran or 0)))
end

--[[ ANIMATIONEN BYTER OCKSÅ VID 55 % — senior re-review 2026-09-05.

     Etiketten loco.gait byter vid switchAt, men ANIMATIONEN väljs ur
     loco.state, och tillståndet kom ur maskinens egen fartbaserade
     gångart. Under skritt→trav kunde travklippet därför börja när tempot
     passerade bandet medan kamera, telemetri och sväng fortfarande sa
     skritt. En intern dubbel-sanning.

     Provet går genom den RIKTIGA kedjan: MovementController → loco.state
     → AnimationController → vilket spår som faktiskt spelas.

     BYTET KLOCKAS, det stickprovas inte. Första versionen läste klippet
     vid 35 % och 85 % av förloppet och var grön även med mutationen
     inlagd — bandets korsning ligger runt 41 %, alltså mellan
     mätpunkterna, så båda mekanismerna gav samma svar på båda ställena.
     Ett prov som inte kan skilja de två fallen åt bevisar ingenting. ]]
do
	print("\n── Animationen byter vid 55 %, inte på fartbandet ──")
	local dt = 1 / 240
	local T = Config.MOVEMENT.Transition
	local function bytestid(steg, langd)
		local mc = newMC()
		local anim = AnimationController.new(mc.rig, STATS)
		upToGait(mc, steg, 1 / 60)
		run(mc, 2.0, { forward = 1 }, 1 / 60)
		anim:step(mc.loco, 1 / 60)
		local fore = anim.current
		--[[ Klockan startar med förloppet, inte med hjälpen — svarstiden
		     (G02-B punkt 2) ligger före och mäts för sig. ]]
		local t, tick = nil, 0
		while tick < 2.0 * langd + 1.0 do
			mc:step(intent({ forward = 1, gaitUp = (tick < dt) }), dt)
			anim:step(mc.loco, dt)
			tick += dt
			if mc._ov and t == nil then t = 0 end
			if t ~= nil then t += dt end
			if anim.current ~= fore then return t, fore, anim.current end
		end
		return nil, fore, anim.current
	end
	local rader = {
		{ "skritt→trav", 1, T.trot },
		{ "trav→galopp", 2, T.canter },
	}
	local varst, sam = 0, {}
	for _, rad in rader do
		local matt, fran, till = bytestid(rad[2], rad[3])
		local vantad = T.switchAt * rad[3]
		local avvik = if matt then math.abs(matt - vantad) else 99
		varst = math.max(varst, avvik)
		table.insert(sam, string.format("%s %.2f/%.2f", rad[1], matt or -1, vantad))
		print(string.format("  %-12s %s → %s vid %.3f s, väntat %.2f s",
			rad[1], fran, till, matt or -1, vantad))
	end
	check("gångartsklippet byter vid switchAt, inte när tempot passerar bandet",
		varst <= 0.06, string.format("(största avvikelse %.3f s) %s", varst, table.concat(sam, " ")))
end

--[[ SVÄNGKÄNSLAN BYTER OCKSÅ VID 55 %, INTE VID CUE:N.

     Senior re-review 2026-09-05: Roblox tog turn/svangTau ur
     Gaits.get(loco.targetGait), alltså ur den gångart ryttaren just BAD
     om. Kurvaturtaket vidgades därmed i samma bildruta som cue:n föll,
     medan webben behåller den gamla gångartens sväng till 55 %-punkten.

     Mätt på KURVATUREN och inte på etiketten — etiketten provas redan
     ovan, och ett prov som läser loco.gait här hade bevisat fel sak.

     Två controllers, båda i skritt, båda med kurvaturen på noll. Den ena
     får ligga kvar i skritt, den andra får en cue mot trav. Sedan fullt
     styrutslag lika länge i båda, och mätningen sker FÖRE bytpunkten
     0,55. Räknas svängen ur skritt i båda ska kurvaturen bli densamma;
     räknas den ur travet i den andra blir den lägre — travets turn är
     0,82 mot skrittens 1,00, och dess svangTau trögare. ]]
do
	print("\n── Svängkänslan byter vid 55 %, inte vid cue:n ──")
	local dt = 1 / 240
	local T = Config.MOVEMENT.Transition
	local function kappaEfterStyrning(medCue)
		local mc = newMC()
		upToGait(mc, 1, 1 / 60)
		run(mc, 2.0, { forward = 1 }, 1 / 60)
		mc.curvature = 0
		local t, fonster = 0, 0.30 * T.trot   -- klart före bytpunkten 0,55
		while t < fonster do
			mc:step(intent({ forward = 1, steer = 1, gaitUp = (medCue and t < dt) }), dt)
			t += dt
		end
		return math.abs(mc.curvature), mc.loco.gait
	end
	local utan, gUtan = kappaEfterStyrning(false)
	local med, gMed = kappaEfterStyrning(true)
	local kvot = med / math.max(utan, 1e-6)
	print(string.format("  utan cue: κ %.4f (%s)   med cue: κ %.4f (%s)   kvot %.3f",
		utan, gUtan, med, gMed, kvot))
	check("kurvaturen räknas ur SKRITT även efter cue:n, fram till bytpunkten",
		math.abs(kvot - 1) < 0.02,
		string.format("(kvot %.3f — travets turn hade gett ~0,82)", kvot))
end

--[[ FYRSPRÅNGET ÄR INTE SPELBART — senior review 2026-09-05.

     Gångarten finns kvar som data, men en spelare ska inte kunna nå
     den, därför att webben inte har den. En femte spelbar gångart på
     bara den ena ytan är en plattformsspecifik kärnregel, och #82
     förbjuder sådana.

     Provet spammar gaitUp långt fler gånger än det finns gångarter, och
     försöker dessutom höja taket direkt via setCeiling — det är vägen
     servern använder, och den ska inte heller kunna öppna gångarten. ]]
do
	print("\n── Fyrsprånget går inte att nå ──")
	local dt = 1 / 60
	local mc = newMC()
	for _ = 1, 8 do
		for i = 1, math.floor(2.0 / dt) do
			mc:step(intent({ forward = 1, gaitUp = (i == 1) }), dt)
		end
	end
	local efterSpam = mc.loco.targetGait
	--[[ Och med taket uttryckligen uppskruvat till fyrsprång. ]]
	mc:setCeiling("gallop")
	for _ = 1, 4 do
		for i = 1, math.floor(2.0 / dt) do
			mc:step(intent({ forward = 1, gaitUp = (i == 1) }), dt)
		end
	end
	local efterTak = mc.loco.targetGait
	--[[ Mätt mot "canter" och INTE mot Gaits.SPELBAR_TOPP.

	     Första versionen jämförde med konstanten själv. Då blir provet
	     tautologiskt: skruvas taket upp till fyrsprång följer kravet med
	     och provet förblir grönt medan gångarten öppnas. Uppmätt när jag
	     falsifierade: movement OK, bara paritetsspecen föll.

	     "canter" är webbens sista gångart översatt hit. Att den
	     översättningen stämmer bevakas av paritetsspecen, som jämför
	     RidKanon.ORDNING mot Gaits.SPELBAR_TOPP. De två proven håller
	     alltså i var sin ände av samma påstående. ]]
	check("åtta gångartsimpulser tar inte spelaren förbi galopp",
		efterSpam == "canter",
		string.format("hamnade i %s (taket är %s)", efterSpam, Gaits.SPELBAR_TOPP))
	check("ett uppskruvat tak öppnar inte fyrsprånget heller",
		efterTak == "canter",
		string.format("setCeiling(\"gallop\") gav %s", efterTak))
end

--[[ DEN VERTIKALA SLICEN — G02-A.1 P7, Roblox logik-/speclager.

     Samma obrutna pass som webbens ridtest kör i sin runtime:

       sitt upp → halt → skritt → HÅLL skritt → trav → volt → galopp
       → sväng → trav → skritt → halt → sitt av

     Delarna provas var för sig ovanför. Det nya är att de körs efter
     varandra på SAMMA controller — tillstånd som bara stämmer när
     provet börjar om syns bara här.

     Arbetsordern räknar upp vad telemetrin ska visa: cue, begärd
     gångart, verklig gångart, tempo, kurvatur, övergångstillstånd och
     inga olagliga hopp. Allt läses ur samma controller, inte ur en
     konstruerad Locomotion. ]]
do
	print("\n── Den vertikala slicen ──")
	local dt = 1 / 60
	local mc = newMC()
	local ritt = Telemetri.sittUpp(Telemetri.nyRitt(), "bandit", "ridhus")
	local uppe = ritt.uppsutten

	local sedda = { mc.loco.gait }
	local moment = {}
	local function kor(o, sek)
		for i = 1, math.floor(sek / dt) do
			local avsikt = intent(o)
			--[[ gaitUp/gaitDown är flanker: bara första bildrutan. ]]
			if i > 1 then avsikt.gaitUp, avsikt.gaitDown = false, false end
			mc:step(avsikt, dt)
			local hum = mc.rig.humanoid
			local dir = hum._moves[#hum._moves]
			if dir then
				local ny = mc.rig.root.Position + dir * (hum.WalkSpeed * dt)
				mc.rig.root.Position = ny
				mc.rig.root.CFrame = CFrame.new(ny) * CFrame.Angles(0, mc.loco.heading, 0)
			end
			if sedda[#sedda] ~= mc.loco.gait then table.insert(sedda, mc.loco.gait) end
		end
	end
	local function notera(vad)
		local t = Telemetri.las(ritt, mc.loco, mc.curvature)
		table.insert(moment, { vad = vad, gangart = mc.loco.gait, bad = mc.loco.targetGait,
			cue = mc.loco.cue, fart = t.fart, kurvatur = t.kurvatur,
			overgang = mc.loco.etableringstid })
	end

	kor({}, 2.0)                                    notera("halt")
	--[[ DRIV ur halt. Stod `{ forward = 1 }` här fram till
	     arkitekturbeslutet 2026-09-17; framåtaxeln startar ingenting
	     längre, och hjälpen är en impuls. ]]
	kor({ forward = 1, gaitUp = true }, 3.0)        notera("skritt")
	--[[ HÅLLET är nu den starkaste mätningen i slicen: sex sekunder UTAN
	     någon som helst impuls, och hon ska fortfarande skritta. Det är
	     kontraktets punkt "ingen hålla-in-knapp krävs för fortsatt
	     rörelse", mätt på den riktiga controllern. ]]
	kor({}, 6.0)                                    notera("håll skritt")
	kor({ forward = 1, gaitUp = true }, 3.0)        notera("trav")
	kor({ forward = 1, steer = 1 }, 4.0)            notera("volt")
	kor({ forward = 1 }, 2.0)
	kor({ forward = 1, gaitUp = true }, 3.0)        notera("galopp")
	kor({ forward = 1, steer = 0.6 }, 3.0)          notera("sväng")
	kor({ forward = 1 }, 2.0)
	--[[ NED med gaitDown och forward 0. `forward = -1` betyder BACKA på
	     Roblox — den tar targetGait hela vägen till halt och rullar sedan
	     bakåt, vilket är en annan manöver än en parad. Första versionen
	     av slicen gjorde det och mätte en häst som gick baklänges i
	     1,10 m/s medan den påstod sig parera. ]]
	kor({ gaitDown = true }, 4.0)                   notera("trav igen")
	kor({ gaitDown = true }, 4.0)                   notera("skritt igen")
	kor({ gaitDown = true }, 6.0)                   notera("halt igen")
	Telemetri.sittAv(ritt)

	for _, m in moment do
		print(string.format("  %-12s %-7s bad %-7s cue %-7s %.2f m/s  κ %.4f  %.2f s",
			m.vad, m.gangart, tostring(m.bad), tostring(m.cue),
			m.fart or -1, m.kurvatur or 0, m.overgang or 0))
	end
	print("  sedda: " .. table.concat(sedda, " → "))

	--[[ Inga olagliga hopp: varje byte i sekvensen ska vara ETT steg. ]]
	local olagliga = 0
	for i = 2, #sedda do
		if math.abs(Gaits.index(sedda[i]) - Gaits.index(sedda[i - 1])) ~= 1 then
			olagliga += 1
		end
	end
	local g = {}
	for _, m in moment do table.insert(g, m.gangart) end
	local vantad = { "halt", "walk", "walk", "trot", "trot", "canter", "canter", "trot", "walk", "halt" }
	local rattKedja = #g == #vantad
	if rattKedja then
		for i, v in vantad do if g[i] ~= v then rattKedja = false end end
	end
	check("slicen: hela passet på samma controller, utan olagliga hopp",
		uppe == true and ritt.uppsutten == false and rattKedja and olagliga == 0,
		string.format("uppsutten %s → %s, moment %s, %d olagliga",
			tostring(uppe), tostring(ritt.uppsutten), table.concat(g, " → "), olagliga))
	--[[ HÅLLET UTAN HÅLLEN KNAPP. Sex sekunder med en TOM avsikt — ingen
	     impuls, inget framåtutslag — och hon ska både gå kvar i skritt och
	     ha tempo kvar. Farten mäts med, för utan den vore provet grönt
	     också om hon stod stilla med etiketten "walk". ]]
	check("slicen: hästen BÄR skritten genom hela hållet, utan hållen knapp",
		moment[2].gangart == "walk" and moment[3].gangart == "walk"
			and (moment[3].fart or 0) > 0.9,
		string.format("efter DRIV %s %.2f m/s, sex sekunder utan inmatning %s %.2f m/s",
			moment[2].gangart, moment[2].fart or -1, moment[3].gangart, moment[3].fart or -1))
	--[[ Telemetrin ska bära hela vägen. ]]
	local telOk = true
	for _, m in moment do if m.fart == nil or m.kurvatur == nil then telOk = false end end
	check("slicen: telemetrin följer med genom hela passet", telOk,
		string.format("(%d moment)", #moment))
end

print("")
--[[ ══ G02-B — HÄSTENS SVAR I EN RIKTIG BILDRUTA ═══════════════════

     Paritetsspecen provar att formlerna räknar lika. Det här provar att
     de faktiskt KÖRS av en riktig controller-frame — samma krav som
     senior review av #86 ställde på telemetrin: ett kontrakt som bara
     provas på en handbyggd tabell bevisar inte att produktionen fyller
     det.

     Tre påståenden, och det första är det viktigaste: fördröjningen ska
     skjuta svaret i tid, aldrig ta bort det. ]]
do
	print("\n── G02-B: hästens svar i en riktig bildruta ──")
	local dt = 1 / 240

	--[[ a) HJÄLPEN TAPPAS ALDRIG BORT. Sex hjälper upp och ned om
	     vartannat; varje begäran ska sluta med att hästen svarat. ]]
	do
		local mc = newMC()
		local bad, svarade, sagVantan = 0, 0, 0
		local minV, maxV = 9, 0
		local function enHjalp(o, sek)
			local foreBedd = mc.loco.beddGangart
			local hittad = false
			for i = 1, math.floor(sek / dt) do
				local a = intent(o)
				a.gaitUp = o.gaitUp and i == 1 or false
				a.gaitDown = o.gaitDown and i == 1 or false
				a.parad = if (o.parad and i == 1) then 1 else 0
				mc:step(a, dt)
				if not hittad and mc.loco.beddGangart ~= foreBedd then
					hittad = true
					bad += 1
					if mc._vantar and mc.loco.targetGait ~= mc.loco.beddGangart then
						sagVantan += 1
						minV = math.min(minV, mc.loco.svarstid)
						maxV = math.max(maxV, mc.loco.svarstid)
					end
				end
			end
			if hittad and mc.loco.targetGait == mc.loco.beddGangart then svarade += 1 end
		end
		for _ = 1, 3 do
			enHjalp({ forward = 1, gaitUp = true }, 2.0)
			enHjalp({ forward = 0, gaitDown = true }, 2.0)
		end
		local S = RidKanon.SVAR
		check("kontroll först: fördröjningen skjuter svaret i tid, den tappar aldrig bort det",
			bad >= 6 and svarade == bad and sagVantan == bad
				and minV >= S.SVAR_MIN and maxV <= S.SVAR_MAX,
			string.format("(%d hjälper, %d svar, %d väntefönster sedda, svarstid %.3f–%.3f s"
				.. " i bandet %.2f–%.2f)", bad, svarade, sagVantan, minV, maxV,
				S.SVAR_MIN, S.SVAR_MAX))
	end

	--[[ b) ENERGIN tär av arbete och kommer tillbaka i halt, och
	     `loco.stamina` speglar den. Fältet fanns sedan Gate 01 men drogs
	     aldrig — nu finns det bara en sanning om hur trött hon är. ]]
	--[[ TRE TIDER, TRE LÅSTA BETYDELSER (senior review #87, blocker 3).
	     Samma prov som webbens: klocka alla tre utifrån och kräv att
	     etableringen ligger MELLAN svaret och förloppets slut, vid
	     switchAt av förloppet. Ett fält som byter betydelse bryter
	     relationen och blir rött. ]]
	do
		local mc = newMC()
		local dt2 = 1 / 240
		local t0, tSvar, tGang, tOv = nil, nil, nil, nil
		for i = 1, math.floor(4.0 / dt2) do
			mc:step(intent({ forward = 1, gaitUp = (i == 1) }), dt2)
			local l = mc.loco
			if t0 == nil and l.beddGangart ~= "halt" then t0 = l.tid end
			if t0 ~= nil and tSvar == nil and l.targetGait ~= "halt" then tSvar = l.tid end
			if t0 ~= nil and tGang == nil and l.gait ~= "halt" then tGang = l.tid end
			if tSvar ~= nil and tOv == nil and mc._ov == nil then tOv = l.tid end
		end
		local l = mc.loco
		local eps = 0.02
		local function nara(a, b) return math.abs(a - b) <= eps end
		local ordning = l.svarstid < l.etableringstid
			and l.etableringstid < l.svarstid + l.overgangstid
		local andel = (l.etableringstid - l.svarstid) / l.overgangstid
		check("de tre tiderna mäter var sin sak, och var och en stämmer med klockan",
			t0 ~= nil and tSvar ~= nil and tGang ~= nil and tOv ~= nil
				and nara(tSvar - t0, l.svarstid) and nara(tOv - tSvar, l.overgangstid)
				and nara(tGang - t0, l.etableringstid) and ordning
				and nara(andel, Config.MOVEMENT.Transition.switchAt),
			string.format("svarstid %.3f · overgangstid %.3f · etableringstid %.3f —"
				.. " etableringen ligger %.2f in i förloppet, switchAt är %.2f",
				l.svarstid, l.overgangstid, l.etableringstid, andel,
				Config.MOVEMENT.Transition.switchAt))
	end

	do
		local mc = newMC()
		upToGait(mc, 2, 1 / 60)
		local fore, gangFore = mc.loco.energi, mc.loco.gait
		run(mc, 480, { forward = 1 }, 1 / 60)
		local efterArbete, gangEfter = mc.loco.energi, mc.loco.gait
		local staminaEfter = mc.loco.stamina
		--[[ NED TILL HALT, TVÅ BROMS — inte en hållen `gaitDown`.

		     Raden var `run(mc, 4, { forward = -1, gaitDown = true })`, och
		     den upprepade flanken 240 gånger. Det var ofarligt när trappan
		     slutade i halt; efter arkitekturbeslutet 2026-09-17 finns
		     RYGGA under halt, och 240 bromsimpulser tog henne dit och lät
		     henne backa i fem minuter. Vilan mättes då på en häst i
		     arbete, och provet blev rött av rätt skäl.

		     En impuls är en bildruta. Två steg från trav är halt. ]]
		mc:step(intent({ gaitDown = true }), 1 / 60)
		run(mc, 2, {}, 1 / 60)
		mc:step(intent({ gaitDown = true }), 1 / 60)
		run(mc, 300, {}, 1 / 60)
		check("hon vilar i halt, inte i rygga",
			mc.loco.gait == "halt" and mc.ryggar == false
				and math.abs(mc.loco.speed) < 0.05,
			string.format("(%s, ryggar %s, %.2f m/s)", mc.loco.gait,
				tostring(mc.ryggar), mc.loco.speed))
		check("energin tär av arbete och kommer tillbaka i halt",
			efterArbete < fore - 0.15 and gangEfter == gangFore
				and mc.loco.energi > efterArbete + 0.05
				and math.abs(staminaEfter - efterArbete * STATS.MaxStamina) < 1e-6,
			string.format("(%s i åtta minuter: %.3f → %.3f, sedan fem minuter halt → %.3f;"
				.. " stamina %.1f speglar energin)", gangFore, fore, efterArbete,
				mc.loco.energi, staminaEfter))
	end

	--[[ c) YTTERTYGELN OCH INFALLET. Samma volt, samma styrutslag — bara
	     kontakten skiljer. Den ostödda hästen ska tappa balansen och
	     falla in: bågen blir snävare än den ryttaren bad om. ]]
	do
		local function volt(rein)
			local mc = newMC()
			upToGait(mc, 1, 1 / 60)
			run(mc, 2.0, { forward = 0.5, rein = rein }, 1 / 60)
			run(mc, 25, { forward = 0.5, steer = 1, rein = rein }, 1 / 60)
			local radie = if math.abs(mc.curvature) > 0.002
				then 1 / math.abs(mc.curvature) else math.huge
			local balansISvang = mc.loco.balans
			--[[ Stödet läses I SVÄNGEN. Läste man det efter uppritningen
			     var styrutslaget noll och stödet därmed 1 för båda —
			     provet blev grönt av att mäta fel ögonblick. ]]
			local stodISvang = mc.hjalper.ytterstod
			run(mc, 12, { forward = 0.5, rein = rein }, 1 / 60)
			return balansISvang, radie, stodISvang, mc.loco.balans
		end
		--[[ #273 T4: I GRUNDRIDNINGEN ÄR YTTERTYGELN INTE ETT KRAV.
		     `RidKanon.SVAR.HJALP_KRAV` är 0, och då ska samma två volter
		     ge samma balans och samma båge — en spelare som bara styr får
		     ingen dold straffavgift. Mekaniken finns kvar och provas
		     direkt efter, med kravet påslaget. ]]
		local kravFore = RidKanon.SVAR.HJALP_KRAV
		do
			local gB, gR, gStod = volt(0)
			local hB, hR, hStod = volt(1)
			check("#273 T4: utan tygel ingen balansförlust och inget infall i grundridningen",
				kravFore == 0 and gStod < hStod and gB > 0.95 and math.abs(gB - hB) < 1e-6
					and math.abs(gR - hR) < 1e-6,
				string.format("(krav %s · lös tygel: stöd %.2f, balans %.3f, radie %.2f m ·"
					.. " kontakten kvar: stöd %.2f, balans %.3f, radie %.2f m)",
					tostring(kravFore), gStod, gB, gR, hStod, hB, hR))
		end
		RidKanon.SVAR.HJALP_KRAV = 1
		local losB, losR, losStod = volt(0)
		local burenB, burenR, burenStod, burenEfter = volt(1)
		RidKanon.SVAR.HJALP_KRAV = kravFore
		check("yttertygeln bär svängen: utan kontakt tappas balansen och hästen faller in",
			losB < burenB - 0.03 and losR < burenR and losStod < burenStod
				and burenEfter > burenB - 1e-9,
			string.format("lös tygel: stöd %.2f, balans %.3f, ridd radie %.2f m ·"
				.. " kontakten kvar: stöd %.2f, balans %.3f, radie %.2f m (%.1f %% snävare än bett)",
				losStod, losB, losR, burenStod, burenB, burenR,
				(1 - losR / burenR) * 100))
	end

	--[[ d2) SÄTET SOM BALANSMODIFIERARE (senior review #87, blocker 1).
	     Samma volt, samma tygel, samma styrutslag — bara sitsens djup
	     skiljer. Sitter ryttaren ned bär hon hästen; sitter hon lätt får
	     hästen bära bågen själv. ]]
	do
		local function voltMedSits(seat)
			local mc = newMC()
			upToGait(mc, 1, 1 / 60)
			run(mc, 2.0, { forward = 0.5, rein = 1, seat = seat }, 1 / 60)
			run(mc, 25, { forward = 0.5, steer = 1, rein = 1, seat = seat }, 1 / 60)
			return mc.loco.balans, mc.hjalper.sits, Svar.sitsStod(mc.hjalper.sits)
		end
		--[[ #273 T4: samma sak för sitsen — neutral i grundridningen,
		     verksam när kravet är påslaget. ]]
		local kravFore = RidKanon.SVAR.HJALP_KRAV
		do
			local gB = voltMedSits(-1)
			local hB = voltMedSits(1)
			check("#273 T4: lätt sits kostar ingen balans i grundridningen",
				kravFore == 0 and gB > 0.95 and math.abs(gB - hB) < 1e-6,
				string.format("(lätt sits → balans %.3f · djup sits → balans %.3f)", gB, hB))
		end
		RidKanon.SVAR.HJALP_KRAV = 1
		local lattB, lattS, lattStod = voltMedSits(-1)
		local djupB, djupS, djupStod = voltMedSits(1)
		RidKanon.SVAR.HJALP_KRAV = kravFore
		check("sätet är en balansmodifierare: djup sits bär bågen, lätt sits gör det inte",
			djupB > lattB + 0.03 and djupStod > lattStod,
			string.format("lätt sits %.2f (stöd %.2f) → balans %.3f · djup sits %.2f"
				.. " (stöd %.2f) → balans %.3f", lattS, lattStod, lattB,
				djupS, djupStod, djupB))
	end

	--[[ d3) SPÄNNING OCH FOKUS I EN RIKTIG BILDRUTA. En hård hand spänner
	     henne, och spänningen äter fokus — samma kedja som på webben. ]]
	do
		--[[ Det är HANDENS STADGA som spänner henne, inte hur hårt hon
		     hålls. En stadig hand ger mjukhet 1, och då tar lugnet ut
		     pressen även på full tygel — uppmätt spänning 0,000 i båda
		     fallen när provet först jämförde lös mot hård hand. Modellen
		     har rätt och provet hade fel fråga.

		     Här skakas tygeln i stället: mjukheten faller, spänningen
		     stiger, och fokus äts av spänningen. Det är kedjan, och den
		     är densamma på båda ytorna. ]]
		--[[ En KÄNSLIG häst, för att spänningen alls ska komma över noll.
		     Det är inte en tillrättalagd uppställning utan vad modellen
		     säger: lugnet (rang + förlåtande + mjukhet) tar ut pressen
		     hos en `Calm`-häst även med darrig hand — uppmätt spänning
		     0,000 för Calm vid mjukhet 0,52. Den känsliga hästen är den
		     som visar kedjan, och det är också hon som gör det i
		     verkligheten. ]]
		local KANSLIG = { Speed = 0.5, Acceleration = 0.5, Agility = 0.5,
			Stamina = 0.5, MaxStamina = 100, Temperament = "Sensitive",
			Forlatande = 0.35, Skygghet = 0.42 }
		local function ritt(skaka, sek)
			local mc = MovementController.new(__makeRig(), KANSLIG)
			upToGait(mc, 1, 1 / 60)
			local dt3 = 1 / 60
			for i = 1, math.floor(sek / dt3) do
				local r = if skaka then (if i % 6 < 3 then 0.05 else 0.95) else 0.5
				mc:step(intent({ forward = 0.5, rein = r }), dt3)
			end
			return mc.loco.spanning, mc.loco.fokus, mc.loco.mjukhet
		end
		local stadigSp, stadigFo, stadigMj = ritt(false, 20)
		local darrSp, darrFo, darrMj = ritt(true, 20)
		check("en darrig hand spänner hästen, och spänningen äter fokus",
			darrMj < stadigMj - 0.1 and darrSp > stadigSp + 0.05
				and darrFo < stadigFo - 0.05,
			string.format("stadig hand: mjukhet %.2f → spänning %.3f, fokus %.3f ·"
				.. " darrig hand: mjukhet %.2f → spänning %.3f, fokus %.3f",
				stadigMj, stadigSp, stadigFo, darrMj, darrSp, darrFo))
	end

	--[[ d4) FOKUS PÅVERKAR SVARSTIDEN. Utan den här raden gick det att
	     koppla ur fokustermen i MovementController utan att ett enda prov
	     blev rött — uppmätt under falsifieringen. Kedjan darrig hand →
	     mjukhet ned → fokus ned → segare svar är hela poängen med att
	     fokus finns, och den provas här genom den faktiska inputvägen. ]]
	do
		local KANSLIG = { Speed = 0.5, Acceleration = 0.5, Agility = 0.5,
			Stamina = 0.5, MaxStamina = 100, Temperament = "Sensitive",
			Forlatande = 0.35, Skygghet = 0.42 }
		local function svarEfter(skaka)
			local mc = MovementController.new(__makeRig(), KANSLIG)
			upToGait(mc, 1, 1 / 60)
			local dt4 = 1 / 60
			for i = 1, math.floor(18 / dt4) do
				local r = if skaka then (if i % 6 < 3 then 0.05 else 0.95) else 0.5
				mc:step(intent({ forward = 0.5, rein = r }), dt4)
			end
			--[[ Be om nästa gångart med SAMMA hjälp i båda fallen, så att
			     bara fokus skiljer. ]]
			local fokus = mc.loco.fokus
			for i = 1, 30 do
				mc:step(intent({ forward = 0.5, rein = 0.5, gaitUp = (i == 1) }), dt4)
			end
			return mc.loco.svarstid, fokus
		end
		local stadigT, stadigF = svarEfter(false)
		local darrT, darrF = svarEfter(true)
		check("fokus påverkar svarstiden: en ofokuserad häst svarar segare",
			darrF < stadigF - 0.05 and darrT > stadigT + 0.005,
			string.format("stadig hand: fokus %.3f → svar %.3f s ·"
				.. " darrig hand: fokus %.3f → svar %.3f s",
				stadigF, stadigT, darrF, darrT))
	end

	--[[ d) TELEMETRIN fylls av en RIKTIG bildruta, inte av en handbyggd
	     tabell — och de fält som saknas är exakt de deklarerade. ]]
	do
		local mc = newMC()
		upToGait(mc, 2, 1 / 60)
		run(mc, 1.0, { forward = 0.5, rein = 0.5 }, 1 / 60)
		--[[ En parad ges, annars är paradAlder med rätta nil — fältet är
		     tomt tills ryttaren gett en halvhalt, precis som på webben,
		     och då hade provet räknat den som en lucka. ]]
		mc:step(intent({ forward = 0.5, rein = 0.5, parad = 1 }), 1 / 60)
		run(mc, 1.0, { forward = 0.5, rein = 0.5, steer = 0.6 }, 1 / 60)
		local ritt = Telemetri.sittUpp(Telemetri.nyRitt(), "bandit", "ridhus")
		local tm = Telemetri.las(ritt, mc.loco, mc.curvature, mc.hjalper)
		local hal = {}
		for _, namn in Telemetri.FALT do
			if tm[namn] == nil then table.insert(hal, namn) end
		end
		table.sort(hal)
		check("en riktig bildruta fyller telemetrin, och bara de deklarerade fälten saknas",
			#hal == #Telemetri.SAKNAS and tm.balans ~= nil and tm.energi ~= nil
				and tm.hjalper ~= nil and tm.hjalper.ytterstod ~= nil
				and tm.mjukhet ~= nil and tm.spanning ~= nil and tm.fokus ~= nil
				and tm.hjalper.sits ~= nil and tm.hjalper.vikt ~= nil,
			string.format("(saknas: %s · balans %.3f, energi %.3f, yttertygelstöd %.2f)",
				table.concat(hal, ", "), tm.balans, tm.energi, tm.hjalper.ytterstod))
	end
end

--[[ ══ ROBUSTHET — Jules QA-fynd (#89) ════════════════════════════════
     Tre fynd ur ett oberoende QA-spår, provade här på #87:s egen bas.
     PR #96 cherry-plockas inte: den utgår från gammal bas och river
     governance från #88. Fynden är evidens, koden är vår. ]]
print("\n── Robusthet: tillstånd före första bildrutan, sits, nolldelta ──")

--[[ FYND 1: `self.hjalper` var nil fram till första `step()`.
     Allt som läste controllern dessförinnan — telemetrin i synnerhet —
     tappade hela hjälpblocket. Provet läser FÖRE första step(). ]]
do
	local mc = newMC()
	local hj = mc.hjalper
	check("hjälperna finns redan efter new(), före första step()",
		type(hj) == "table",
		if type(hj) == "table" then "(tabell)" else "(" .. tostring(hj) .. ")")

	if type(hj) == "table" then
		--[[ NIL-SÄKRA JÄMFÖRELSER, och det är inte pedanteri: första
		     versionen av det här provet skrev `math.abs(hj.skankel - …)`
		     rakt av. Mutationen "konstruktorn sätter en TOM tabell" fick
		     då specen att KRASCHA efter första raden i stället för att bli
		     röd — noll FEL-rader, och falsifieringen såg ut att passera.
		     Ett prov som kraschar mäter ingenting. ]]
		local function tal(v: any): number?
			return if type(v) == "number" then v else nil
		end
		local function lika(v: any, mot: number): boolean
			local n = tal(v)
			return n ~= nil and math.abs(n - mot) < 1e-9
		end
		local function visa(v: any): string
			local n = tal(v)
			return if n then string.format("%.2f", n) else tostring(v)
		end

		--[[ Och de är NEUTRALLÄGET, inte nollor: en häst rids aldrig med
		     släppt skänkel. Talen jämförs mot kanonen, inte mot avskrivna
		     literaler. ]]
		local KN = RidKanon.KONTAKT
		check("och de är kanonens neutralläge, inte nollor",
			lika(hj.skankel, KN.SKANKEL_NEUTRAL)
				and lika(hj.tygel, KN.TYGEL_NEUTRAL)
				and lika(hj.sits, KN.SITS_NEUTRAL)
				and lika(hj.styrning, 0) and lika(hj.parad, 0),
			string.format("skänkel %s · tygel %s · sits %s · styrning %s",
				visa(hj.skankel), visa(hj.tygel), visa(hj.sits), visa(hj.styrning)))

		--[[ HELA hjälpkontraktet ska vara ifyllt redan här — det är det
		     telemetrin publicerar, och ett halvfyllt utgångsläge hade
		     varit samma hål en bildruta senare. ]]
		local saknas = {}
		for _, namn in RidKanon.HJALP_FALT do
			if hj[namn] == nil then table.insert(saknas, namn) end
		end
		check("varje hjälpfält i kontraktet är ifyllt före första bildrutan",
			#saknas == 0, "(" .. table.concat(saknas, ", ") .. ")")

		--[[ Och telemetrin kan LÄSAS före första bildrutan utan att tappa
		     blocket. Det var den konkreta kostnaden för nil:et. ]]
		local tm = Telemetri.las(Telemetri.sittUpp(Telemetri.nyRitt(), "prov", "ridhus"),
			mc.loco, 0.1, mc.hjalper)
		check("telemetrin bär hjälperna redan före första bildrutan",
			tm.hjalper ~= nil and tal(tm.hjalper.ytterstod) ~= nil,
			string.format("(yttertygelstöd %s)",
				if tm.hjalper then visa(tm.hjalper.ytterstod) else "inget hjälpblock"))

		--[[ SAMMA funktion som runtime, inte en andra uppsättning tal:
		     en step() med tom avsikt ska ge exakt utgångsläget igen. ]]
		local mc2 = newMC()
		mc2:step(intent({}), 1 / 60)
		local h2 = mc2.hjalper
		local samma = true
		for _, namn in { "skankel", "tygel", "sits", "styrning", "ytterstod",
			"innerTygel", "ytterTygel", "vikt", "bojSida", "parad" } do
			local a, b = tal(h2[namn]), tal(hj[namn])
			if a == nil or b == nil or math.abs(a - b) > 1e-9 then samma = false end
		end
		check("konstruktorns hjälper är samma översättning som runtime gör",
			samma, string.format("(ytterstöd %s mot %s)",
				visa(h2.ytterstod), visa(hj.ytterstod)))
	end
end

--[[ FYND 2: Z och C skrev båda direkt i `state.seat`, och den som
     släpptes sist bestämde. Provet kör båda ordningarna genom den
     RIKTIGA bindningen (`__key` → ContextActionService → Input). ]]
do
	local function sits()
		return Input.consume().seat
	end
	local sekvenser = {
		{ namn = "Z ned → C ned → Z upp → C upp",
			steg = {
				{ Enum.KeyCode.Z, true,  -1, "Z ensam = lätt sits" },
				{ Enum.KeyCode.C, true,   1, "C vinner medan båda hålls" },
				{ Enum.KeyCode.Z, false,  1, "Z släpps, C håller kvar djup" },
				{ Enum.KeyCode.C, false,  0, "båda uppe = neutral" },
			} },
		{ namn = "C ned → Z ned → C upp → Z upp",
			steg = {
				{ Enum.KeyCode.C, true,   1, "C ensam = djup sits" },
				{ Enum.KeyCode.Z, true,   1, "C vinner fortfarande" },
				--[[ DEN HÄR RADEN ÄR FYNDET. Med det gamla mönstret gick
				     axeln till 0 här, fastän Z höll kvar. ]]
				{ Enum.KeyCode.C, false, -1, "C släpps, Z håller kvar lätt" },
				{ Enum.KeyCode.Z, false,  0, "båda uppe = neutral" },
			} },
	}
	for _, seq in sekvenser do
		Input.unbind()
		Input.bind()
		local fel, spar = nil, {}
		for _, steg in seq.steg do
			__key(steg[1], steg[2])
			local v = sits()
			table.insert(spar, string.format("%s→%.0f", steg[4], v))
			if fel == nil and math.abs(v - steg[3]) > 1e-9 then
				fel = string.format("%s gav %.0f, väntat %.0f", steg[4], v, steg[3])
			end
		end
		check("sitsen följer knappstatus: " .. seq.namn, fel == nil,
			fel or table.concat(spar, " · "))
	end

	--[[ Och unbind ska lämna axeln neutral — annars läcker en hållen
	     tangent in i nästa ritt. ]]
	Input.bind()
	__key(Enum.KeyCode.C, true)
	Input.unbind()
	Input.bind()
	check("en hållen sits läcker inte genom unbind", Input.consume().seat == 0,
		string.format("(%.0f)", Input.consume().seat))
	Input.unbind()
end

--[[ FYND 3: `step(intent, dt)` med icke-positiv dt.
     UPPMÄTT FÖRE FIXEN: `dt = 0` var redan säker — inget NaN, inget Inf,
     tillståndet orört. `dt < 0` var det INTE: `takSteg` blev negativt i
     kurvaturens takstegsberäkning och `math.clamp(steg, -takSteg,
     takSteg)` kastade "invalid argument #3 to 'clamp'" mitt i bildrutan,
     med halva tillståndet redan skrivet. Provet täcker båda. ]]
do
	local FALT = { "speed", "heading", "turnRate", "phase", "lean", "stamina",
		"mjukhet", "spanning", "fokus", "balans", "energi",
		"svarstid", "overgangstid", "etableringstid", "tid" }
	local function finit(loco)
		local trasiga = {}
		for _, k in FALT do
			local v = loco[k]
			if type(v) ~= "number" or v ~= v or v == math.huge or v == -math.huge then
				table.insert(trasiga, string.format("%s=%s", k, tostring(v)))
			end
		end
		return trasiga
	end

	--[[ dt = 0 som ALLRA FÖRSTA bildruta: inget tillstånd att luta sig mot. ]]
	local mc = newMC()
	local ok = pcall(function() mc:step(intent({ forward = 1, rein = 0.5, seat = 1 }), 0) end)
	local trasiga = if ok then finit(mc.loco) else { "(anropet kastade)" }
	check("step(dt=0) som första bildruta kastar inte och ger finita värden",
		ok and #trasiga == 0, table.concat(trasiga, ", "))

	--[[ dt = 0 MITT I en ritt, med fart, sväng och pågående förlopp. ]]
	local mc2 = newMC()
	runMoving(mc2, 1.0, { forward = 1 })
	mc2:step(intent({ forward = 1, gaitUp = true }), 1 / 60)
	local fore = { speed = mc2.loco.speed, tid = mc2.loco.tid,
		phase = mc2.loco.phase, kappa = mc2.curvature }
	local ok2 = pcall(function() mc2:step(intent({ forward = 1, steer = 1 }), 0) end)
	local tr2 = if ok2 then finit(mc2.loco) else { "(anropet kastade)" }
	check("step(dt=0) mitt i en ritt kastar inte och ger finita värden",
		ok2 and #tr2 == 0, table.concat(tr2, ", "))
	--[[ Noll tid = noll rörelse. Att den släpps igenom i stället för att
	     hoppas över är avsiktligt (bildrutans hjälper och en gångarts-
	     begäran som råkar falla där ska inte tappas), och då ska den heller
	     inte flytta något. ]]
	check("och noll tid flyttar ingenting",
		ok2 and math.abs(mc2.loco.speed - fore.speed) < 1e-9
			and math.abs(mc2.loco.tid - fore.tid) < 1e-9
			and math.abs(mc2.loco.phase - fore.phase) < 1e-9
			and math.abs(mc2.curvature - fore.kappa) < 1e-9,
		string.format("fart %.4f→%.4f · tid %.4f→%.4f · κ %.5f→%.5f",
			fore.speed, mc2.loco.speed, fore.tid, mc2.loco.tid,
			fore.kappa, mc2.curvature))

	--[[ NEGATIV dt — det som faktiskt sprack. ]]
	local mc3 = newMC()
	runMoving(mc3, 1.0, { forward = 1 })
	local f3 = { speed = mc3.loco.speed, tid = mc3.loco.tid, kappa = mc3.curvature }
	local ok3, err3 = pcall(function() mc3:step(intent({ forward = 1, steer = 1 }), -0.5) end)
	local tr3 = if ok3 then finit(mc3.loco) else { tostring(err3) }
	check("step(dt<0) kastar inte och lämnar tillståndet finit",
		ok3 and #tr3 == 0, table.concat(tr3, ", "))
	check("och en klocka som går baklänges rör inte tillståndet alls",
		ok3 and math.abs(mc3.loco.speed - f3.speed) < 1e-9
			and math.abs(mc3.loco.tid - f3.tid) < 1e-9
			and math.abs(mc3.curvature - f3.kappa) < 1e-9,
		string.format("fart %.4f→%.4f · tid %.4f→%.4f",
			f3.speed, mc3.loco.speed, f3.tid, mc3.loco.tid))

	--[[ NaN som dt: samma vakt, och `not (dt >= 0)` fångar den — ett
	     `dt < 0`-villkor hade släppt igenom den. ]]
	local mc4 = newMC()
	runMoving(mc4, 0.5, { forward = 1 })
	local f4 = mc4.loco.speed
	local ok4 = pcall(function() mc4:step(intent({ forward = 1 }), 0 / 0) end)
	local tr4 = if ok4 then finit(mc4.loco) else { "(anropet kastade)" }
	check("en icke-finit dt lämnar tillståndet orört och finit",
		ok4 and #tr4 == 0 and math.abs(mc4.loco.speed - f4) < 1e-9,
		table.concat(tr4, ", "))
end

--[[ ══ §9 `ride`: HALT → SKRITT → HALT, MED VERKLIG FÖRFLYTTNING ══════

	Lokal Studio-QA, §9: uppsutten häst, `gaitUp = true` når rörelselagret,
	och hästen rör sig **0,00 studs på 3,6 s**. `Gait` stannar på `halt`,
	`WalkSpeed = 0,00`, medan `Humanoid.MoveDirection` blir 1,00.

	Filens övriga gångartsprov mäter `loco.gait` och `loco.speed`. Inget av
	dem mäter det spelaren faktiskt upplever: **att hästen flyttar sig**.
	Den här kedjan gör det, hela vägen ut till riggens position, och den är
	skriven för att kunna bli röd av precis det Studio såg. ]]
print("\n§9 ride — hästen ska faktiskt lämna platsen")
do
	--[[ Två vägar ur halt, båda giltiga enligt kontraktet: gångartsknappen
		och W. Studio-felet gav noll på båda. ]]
	--[[ DE TVÅ VÄGARNA VAR "gångartsknappen" OCH "W". Efter
	     arkitekturbeslutet 2026-09-17 är de samma väg: W ÄR DRIV. Att låta
	     raden stå kvar hade varit ett prov som mäter en regel spelet inte
	     har — och den regeln var en gaspedal.

	     Fallen är därför DRIV och DRIV-UTAN-FRAMÅTUTSLAG. Det andra är
	     det som faktiskt bytt: hon ska lämna platsen med noll på
	     framåtaxeln, alltså utan att någon håller något inne. ]]
	local fall = {
		{ namn = "DRIV ur halt, med framåtutslag", o = { gaitUp = true, forward = 1 } },
		{ namn = "DRIV ur halt, utan att hålla något", o = { gaitUp = true } },
	}
	for _, f in ipairs(fall) do
		local mc = newMC()
		check(("start: %s börjar i halt"):format(f.namn),
			mc.loco.gait == "halt", mc.loco.gait)

		--[[ Flanken ges EN bildruta, precis som inputlagret levererar den,
			och sedan hålls avsikten. En impuls som måste hållas inne vore
			ett annat fel. ]]
		local forsta = { forward = f.o.forward or 0, gaitUp = f.o.gaitUp }
		mc:step(intent(forsta), 1 / 60)
		local strackaM = runMoving(mc, 3.6, { forward = f.o.forward or 0 }, 1 / 60)

		check(("%s: gångarten lämnar halt"):format(f.namn),
			mc.loco.gait ~= "halt",
			("gait = %s, targetGait = %s, beddGangart = %s")
				:format(tostring(mc.loco.gait), tostring(mc.loco.targetGait),
					tostring(mc.loco.beddGangart)))
		check(("%s: WalkSpeed är positiv"):format(f.namn),
			mc.rig.humanoid.WalkSpeed > 0,
			("WalkSpeed = %.2f"):format(mc.rig.humanoid.WalkSpeed))
		--[[ Skritt är ~1,6 m/s; på 3,6 s ska hon ha lämnat platsen med god
			marginal. Tröskeln är lågt satt med flit — provet ska fånga
			NOLL, inte gradera tempot. Det gör `gangart`-proven ovan. ]]
		check(("%s: hästen har FAKTISKT flyttat sig"):format(f.namn),
			strackaM > 1.0,
			("%.2f m på 3,6 s"):format(strackaM))
	end

	--[[ …och tillbaka ned. En häst som inte går att stanna är lika trasig
		som en som inte går att starta. ]]
	do
		local mc = newMC()
		mc:step(intent({ gaitUp = true }), 1 / 60)
		runMoving(mc, 3.0, {}, 1 / 60)
		local uppe = mc.loco.gait
		mc:step(intent({ gaitDown = true }), 1 / 60)
		runMoving(mc, 3.0, {}, 1 / 60)
		check("gångarten går ned igen, hela vägen till halt",
			uppe ~= "halt" and mc.loco.gait == "halt",
			("%s → %s"):format(tostring(uppe), tostring(mc.loco.gait)))
		check("och då står hon still",
			mc.rig.humanoid.WalkSpeed < 0.5,
			("WalkSpeed = %.2f"):format(mc.rig.humanoid.WalkSpeed))
	end
end

--[[ ══ SAMMA INMATNING GER SAMMA SVÄNG SOM PÅ WEBBEN (#479) ════════
     Tobias beslut A 2026-12-27. Facit är räknat av webbens egna funktioner
     (`RidKanon.STYRPROV`) och rids här genom hela `step()`: utslag, filter,
     hästens utbildning, gångartens tak, tröghet och takt. Hästen hålls i
     balans, så att det är styrningen som mäts och inte infallet. ]]
do
	print("\n── Samma inmatning ger samma sväng som på webben ──")
	local STEG = { skritt = 1, trav = 2, galopp = 3 }
	local storst, matta = 0, 0
	for _, p in RidKanon.STYRPROV do
		local stats = table.clone(STATS)
		stats.Agility = p.utbildning
		local mc = MovementController.new(__makeRig(), stats)
		upToGait(mc, STEG[p.gangart], 1 / 60)
		local avvikelse, nasta, gangart = 0, 1, mc.loco.gait
		mc.curvature, mc.steerInput = 0, 0
		for i = 0, 119 do
			local raw = 0
			for _, s in p.steg do if s[1] <= i then raw = s[2] end end
			mc.loco.balans = 1
			mc:step(intent({ steer = raw }), 1 / 60)
			local m = p.matt[nasta]
			if m and m[1] == i + 1 then
				avvikelse = math.max(avvikelse, math.abs(-mc.curvature - m[2]))
				nasta += 1
				matta += 1
			end
		end
		storst = math.max(storst, avvikelse)
		check(string.format("%s, %s (utbildning %.1f)", p.namn, p.gangart, p.utbildning),
			avvikelse < 1e-3 and mc.loco.gait == gangart,
			string.format("(största avvikelse %.5f 1/m, %s)", avvikelse, gangart))
	end
	check("facit är inte tomt", #RidKanon.STYRPROV == 15 and matta == 150,
		string.format("(%d ritter, %d mätpunkter, som mest %.5f 1/m isär)", #RidKanon.STYRPROV, matta, storst))
end

if fails > 0 then
	print(string.format("%d mätning(ar) föll.", fails))
else
	print("Alla mätningar gick igenom.")
end
