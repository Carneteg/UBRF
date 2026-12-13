--!strict
--[[
	GÅNGFASEN — vilket ben som bär när, ur en tabell (#264
	GAIT_READABILITY_AND_UGNETA).

	Benen i `HastGang`, hovslagen i `SoundController` och lättridningen i
	`RiderController` läser ALLA härifrån, och alla med samma fas. Förut
	hade benen en fast fyrtakt oavsett gångart och en egen fasklocka, medan
	ljudet delade en annan fas jämnt i `steps` delar: en trav som såg ut som
	skritt och en galopp med tre lika långa slag.

	Tabellen är inte den här modulens. Den bor i `src/riding/gangfas.js` och
	exporteras till `RidKanon.GANGFAS`; här finns bara uppslaget och
	räkningen. Samma skäl som för resten av ridkanonen: två tabeller glider
	isär i tysthet.

	Fasen är 0..1 inom cykeln. En cykel går från en hovs isättning till
	samma hovs nästa, och `td` är isättningen. Den som behöver räkna slag
	över flera cykler bär ett LÖPANDE tal (cykler + fas) — se `passerade`.
]]

local RidKanon = require(script.Parent.RidKanon)

local Gangfas = {}

export type Ben = { td: number, stod: number }
export type Monster = { takt: number, ben: { [string]: Ben } }

--[[ Benens namn i rigg-ordning: fram vänster/höger, bak vänster/höger. ]]
Gangfas.BEN = { "LF", "RF", "LH", "RH" }

--[[ Vilken rad en rörelse läser. Halt och luft har ingen: då bär alla fyra
	och ingen benföljd ska ritas eller höras. Ryggning har en egen rad så
	att framåtgångens kontaktmodell aldrig används baklänges. Fyrsprång är en
	variant av galopp vid rak ridning på stora banans långsidor. ]]
function Gangfas.monsterNamn(gait: string?, lead: string?, ryggar: boolean?): string?
	if ryggar then return "rygga" end
	if gait == "walk" then return "skritt" end
	if gait == "trot" then return "trav" end
	if gait == "gallop" then
		return if lead == "left" then "fyrsprang_vanster" else "fyrsprang_hoger"
	end
	if gait == "canter" then
		return if lead == "left" then "galopp_vanster" else "galopp_hoger"
	end
	return nil
end

function Gangfas.monster(namn: string?): Monster?
	if namn == nil then return nil end
	return (RidKanon :: any).GANGFAS[namn]
end

--[[ Ett bens läge i cykeln: hur långt efter sin isättning det är (0..1),
	och hur stor del av cykeln det bär. `u < stod` betyder stöd. ]]
function Gangfas.ben(m: Monster, ben: string, fas: number): (number, number)
	local b = m.ben[ben]
	if not b then return 0, 1 end
	return (fas - b.td) % 1, b.stod
end

function Gangfas.iStod(m: Monster, ben: string, fas: number): boolean
	local u, stod = Gangfas.ben(m, ben, fas)
	return u < stod
end

--[[ Taktslagen: de SKILDA isättningsfaserna, sorterade. Ett diagonalpar
	är ETT slag, inte två — trav har två slag per cykel, galopp tre, skritt
	fyra. Benen som sätts i samtidigt följer med, så att ljudet kan veta
	vilka hovar som slog. ]]
function Gangfas.slag(m: Monster): { { fas: number, ben: { string } } }
	local per: { [number]: { string } } = {}
	local faser: { number } = {}
	for _, namn in ipairs(Gangfas.BEN) do
		local b = m.ben[namn]
		if b then
			if not per[b.td] then
				per[b.td] = {}
				table.insert(faser, b.td)
			end
			table.insert(per[b.td], namn)
		end
	end
	table.sort(faser)
	local ut = {}
	for _, f in ipairs(faser) do table.insert(ut, { fas = f, ben = per[f] }) end
	return ut
end

--[[ Slagen som PASSERATS mellan två löpande lägen (cykler + fas), i
	ordning. `fran` räknas inte med, `till` gör det — så att ett slag som
	ligger exakt på en bildrutegräns hörs en gång, inte noll eller två
	gånger. Taket skyddar mot en ljudsalva när lägena ligger långt isär;
	en teleport eller ett återinsteg ska seedas om av den som bär läget. ]]
Gangfas.MAX_SLAG = 6
--[[ Längsta framsteg som räknas som rörelse på EN bildruta (#264 R1).
     Galopp vid 5 bildrutor/s är ~0,3 cykel; två hela cykler är redan en
     återställning, inte en häst som galopperat. ]]
Gangfas.MAX_CYKLER = 2
function Gangfas.passerade(m: Monster, fran: number, till: number):
	{ { fas: number, ben: { string }, lage: number } }
	local ut: { { fas: number, ben: { string }, lage: number } } = {}
	if till <= fran then return ut end
	local slag = Gangfas.slag(m)
	local forsta = math.floor(fran)
	local sista = math.floor(till)
	for c = forsta, sista do
		for _, s in ipairs(slag) do
			local t = c + s.fas
			if t > fran and t <= till then
				table.insert(ut, { fas = s.fas, ben = s.ben, lage = t })
				if #ut >= Gangfas.MAX_SLAG then return ut end
			end
		end
	end
	return ut
end

--[[ LÄTTRIDNINGEN: hur högt ryttaren står, 0..1.

	EN uppresning per hel travcykel — det är hela skillnaden mot en ryttare
	som studsar. Hon reser sig medan det YTTRE frambenet förs fram (dess
	svängfas) och sitter ned när det sätts i. Bålens två vertikala impulser
	per cykel är hästens, inte ryttarens, och får inte bli två uppresningar. ]]
function Gangfas.lattridning(m: Monster, fas: number, yttreFram: string): number
	local b = m.ben[yttreFram]
	if not b then return 0 end
	local sving = 1 - b.stod
	if sving <= 0 then return 0 end
	local u = (fas - (b.td + b.stod)) % 1
	if u >= sving then return 0 end
	local s = math.sin(math.pi * u / sving)
	return s
end

--[[ VILKET VARV hon rider: ligger banans mitt till höger eller vänster om
	kursen? Räknat i banans och hästens koordinater, aldrig ur kamerans
	sida. Nära mittlinjen (rakt mot eller från mitten) finns inget svar,
	och då ska den som frågar behålla det senast giltiga. ]]
function Gangfas.varv(pos: Vector3, framat: Vector3, mitt: Vector3): string?
	local cx, cz = mitt.X - pos.X, mitt.Z - pos.Z
	--[[ Högervektorn till en horisontell framåtriktning (f × upp). ]]
	local hx, hz = -framat.Z, framat.X
	local langd = math.sqrt(cx * cx + cz * cz)
	if langd < 1e-3 then return nil end
	local d = (cx * hx + cz * hz) / langd
	if math.abs(d) < 0.25 then return nil end
	return if d > 0 then "right" else "left"
end

--[[ Det yttre frambenet på ett varv. På höger varv ligger mitten till
	höger, och då är VÄNSTER fram det yttre. Okänt varv: nil. ]]
function Gangfas.yttreFram(varv: string?): string?
	if varv == "right" then return "LF" end
	if varv == "left" then return "RF" end
	return nil
end

-- Samma speglade tomt och spelgränser för ryttare, server och åskådare.
-- I en värld utan geometri ska ingen få fyrsprång.
local karta: any = nil
function Gangfas.komplex(): any
	if not karta then
		local modul = game:GetService("ReplicatedStorage"):FindFirstChild("UBRFKomplex")
		if modul then karta = require(modul :: any) end
	end
	return karta
end

-- Från ridhuset till webbspelets uppsittningspunkt innanför grinden.
-- Båda ytorna ligger på samma markplan i spelet [ASSUMPTION].
function Gangfas.storStart(pos: Vector3, M: number): CFrame?
	local k = Gangfas.komplex()
	local r = k and k.ridhus
	local b = k and k.banor and k.banor.paddock
	local s = k and k.faltspar
	if not (r and r.origo and r.bana and b and s and s.grindX and s.innanfor) then return nil end
	local x = pos.X/M - r.origo.x - r.bana.x
	local y = k.djup - pos.Z/M - r.origo.y - r.bana.y
	if not (x >= 0 and x <= r.bana.w and y >= 0 and y <= r.bana.h
		and s.grindX > b.x and s.grindX < b.x+b.w and s.innanfor > 0 and s.innanfor < b.h) then return nil end
	local p = Vector3.new(s.grindX*M, pos.Y, (k.djup - b.y - s.innanfor)*M)
	return CFrame.lookAt(p, p + Vector3.new(0,0,-1))
end

-- 0 spärr, 1 bara pågående fyrsprång, 2 även ny begäran.
function Gangfas.faltLage(rot: BasePart, M: number): number
	local K = Gangfas.komplex()
	local stor = K and K.banor and K.banor.paddock
	local spar = K and K.faltspar
	if not stor or not spar then return 0 end
	local fram = -rot.CFrame.LookVector.Z
	local x, y = rot.Position.X/M - stor.x, K.djup - stor.y - rot.Position.Z/M
	local sid = math.min(x, stor.w - x)
	local kvar = if fram > 0 then stor.h - y else y
	if not (sid >= spar.kant and sid <= spar.bredd and math.abs(fram) >= spar.kurs
		and kvar > spar.broms and kvar <= stor.h - spar.start) then return 0 end
	return if kvar >= spar.kvar then 2 else 1
end

-- Ett enda attribut för bildvalet. Mellan två replikerade attributbyten
-- får ett gammalt bildval aldrig avläsas som den nya rittens.
function Gangfas.stilmarke(ritt: string, version: number, sida: string, fyr: boolean): string
	return ritt .. "/" .. tostring(version) .. "/" .. sida .. (if fyr then "4" else "3")
end

function Gangfas.lasStil(hast: Model): (string?, boolean)
	local stil = hast:GetAttribute("Ridstil")
	local ritt = hast:GetAttribute("RidSession")
	local version = hast:GetAttribute("RidVersion")
	if type(stil) == "string" and type(ritt) == "string" and type(version) == "number" then
		local sida = if string.sub(stil,-5,-2) == "left" then "left" else "right"
		local fyr = string.sub(stil,-1) == "4"
		if stil == Gangfas.stilmarke(ritt,version,sida,fyr) then return sida,fyr end
	end
	return nil,false
end

return Gangfas
