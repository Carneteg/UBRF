--!strict
--[[ SPARSERVICE — Roblox varaktiga lager. Litet, versionsstämplat, serverägt.

	Före #161 fanns inget `DataStoreService` någonstans i `roblox/`. PR #154
	lämnade kroken — `StallService.hastminnen` returnerade nil med
	kommentaren *"den dagen ett DataStore läggs till är det HÄR det
	hämtas"* — och det här är den dagen.

	── ANSVARSGRÄNSEN ───────────────────────────────────────────────

	`Sparning.luau` äger SCHEMAT, migrationen och idempotensen. Den här
	filen äger NYCKELN, nätverket, retryn och felen — allt som kräver en
	riktig Roblox-server och därför inte går att fälla i bänken. Den
	uppdelningen är hela skälet till att sparlogiken går att prova alls:
	reglerna provas i `skotselpass.spec.luau`, det här lagret provas mot en
	stubbad `DataStoreService` som kan fås att fela på begäran.

	── SERVERN ÄGER VARJE SKRIVNING ─────────────────────────────────

	Det finns INGEN RemoteFunction som tar emot ett saveobjekt. Klienten
	kan inte skicka något som skrivs, varken helt eller delvis; den kan
	bara utföra spelhandlingar som servern själv värderar. Det är
	uttryckligen kravet i #161 och det är också det enda sättet att göra
	progressionen värd något.

	── FAIL-SAFE, ALDRIG FAIL-OPEN ──────────────────────────────────

	Tre fel kan hända, och de behandlas OLIKA:

	  1. Läsningen faller (nätet, throttling, utility ner).
	     → spelaren får en SESSIONSAVE som inte skrivs tillbaka.
	       Hon kan spela. Hon får inga pass räknade. Att i stället ge
	       henne en tom save och spara den hade RADERAT hennes framsteg
	       för att nätet hackade i tre sekunder.

	  2. Raden är skriven av en NYARE version (`framtida`).
	     → samma sak: spela ja, skriv nej. En gammal server ska inte
	       skriva över en nyare sparfil den inte förstår.

	  3. Skrivningen faller.
	     → retry med backoff. Håller den inte får passet stå kvar
	       oräknat i minnet; nästa avslut försöker igen. Ingen krasch,
	       och ingen gratis progression.

	`kanSpara` är den enda flaggan som styr, och den är fail-CLOSED: den
	sätts sant först när en läsning faktiskt lyckats.

	── UpdateAsync, INTE SetAsync ───────────────────────────────────

	Skrivningen går genom `UpdateAsync` och slår ihop med det som redan
	står. Två servrar (spelaren i två platser, eller en snabb rejoin under
	en shutdown) kan annars skriva över varandras pass. Sammanslagningen
	är `Sparning.migrera` på den lagrade raden följt av samma
	`registreraPass` — kvittona gör den operationen idempotent, så en
	sammanslagning aldrig kan dubbelräkna.
]]

local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Sparning = require(ReplicatedStorage.HorseCore.Sparning)

local SparService = {}

--[[ Namnet bär schemaversionen. En framtida `v2` som INTE är
	bakåtkompatibel byter butik i stället för att riskera att tolka gamla
	rader fel — `Sparning.migrera` klarar de kompatibla stegen, butiksbytet
	finns för de andra. ]]
local BUTIK = "UBRF_Spelare_v1"
local NYCKEL = "spelare_%d"

local FORSOK = 3
local BACKOFF = { 1, 2, 4 }

local butik: any = nil
local sparade: { [Player]: Sparning.Save } = {}
local kanSpara: { [Player]: boolean } = {}
--[[ ANMÄRKNINGEN ÄR EN SPRÅKNYCKEL, inte ett svenskt ord (#162 punkt 2).
	Ingen yta visar den för spelaren ännu — den läses av servern själv för
	att avgöra om sessionen får spara. Men den dag den visas ska den vara
	lokaliserbar, och en svensk statuskod hade då blivit svensk text i en
	engelsk HUD. Nycklarna finns i språkkanonen (`spar.*`). ]]
local anmarkning: { [Player]: string? } = {}
--[[ Sant medan en skrivning pågår för spelaren. Två samtidiga
	`UpdateAsync` på samma nyckel throttlas av Roblox och kan dessutom
	komma i fel ordning; den här flaggan gör att avslut + utloggning inte
	blir två skrivningar i luften samtidigt. ]]
local skriver: { [Player]: boolean } = {}
--[[ Revisionen vi LÄSTE. Skrivningen jämför lagrets rad mot den här: är
	lagret nyare har någon annan hunnit skriva, och då avbryter vi i stället
	för att slå ihop. Se `rev` i Sparning. ]]
local laddadRev: { [Player]: number } = {}
-- Identiteten gör ett sent nätverkssvar ogiltigt när sessionen avslutas.
local laddningar: { [Player]: {} } = {}
--[[ Varför den senaste skrivningen nekades, eller nil. Läsbart så att en
	anropare kan skilja "fullt" från "nätet föll" (granskning R1, fynd 1). ]]
local senasteNej: { [Player]: string? } = {}
--[[ D4a (D4-RÄTT): prisen som de ligger I LAGRET — ur en lyckad läsning eller
	ur den rad en lyckad skrivning faktiskt committade. Aldrig ur det lokala
	svaret från `Sparning.registreraPris`, och aldrig efter en nekad,
	misslyckad eller tvetydig skrivning (den blir bekräftad först när en
	senare lyckad läsning eller skrivning ser priset i lagret). ]]
local bekraftade: { [Player]: { [string]: any } } = {}
local function kopiaPriser(priser: any): { [string]: any }
	local ut = {}
	if type(priser) == "table" then
		for id, p in pairs(priser) do
			if type(p) == "table" then
				local k = {}
				for a, b in pairs(p) do k[a] = b end
				ut[id] = k
			end
		end
	end
	return ut
end
--[[ C4 (docs/LESSON-MEMORY-CONTRACT.md): krokar som körs i BÖRJAN av varje
	körning av `UpdateAsync`-transformatorn, med spelaren och den minnestabell
	skrivningen utgår från. De får bara göra idempotenta, tak-respekterande
	tillägg (LektionsMinne lägger in väntande markörer). Varje krok i egen
	pcall; ett fel i en krok stoppar inte skrivningen. ]]
local foreSkrivningKrokar: { (Player, Sparning.Save) -> () } = {}

function SparService.foreSkrivning(fn: (Player, Sparning.Save) -> ())
	table.insert(foreSkrivningKrokar, fn)
end

--[[ C4 R1: AVFÄRDEN I TRE STEG, för ett begränsat åtagande (LektionsMinne).
	`foreAvfard(player)` körs FÖRST i avfärdshanteraren; sedan väntar
	`stangningFor` ut en pågående skrivning (begränsat) och gör EN sista;
	sist körs `efterAvfard(player, ok)` med den sista skrivningens svar, innan
	spelaren glöms. Varje krok i egen pcall. ]]
local foreAvfardKrokar: { (Player) -> () } = {}
local efterAvfardKrokar: { (Player, boolean) -> () } = {}

function SparService.foreAvfard(fn: (Player) -> ())
	table.insert(foreAvfardKrokar, fn)
end

function SparService.efterAvfard(fn: (Player, boolean) -> ())
	table.insert(efterAvfardKrokar, fn)
end

--[[ Studio utan API-åtkomst, och alla lokala prov, ska INTE krascha på
	rad ett. `GetDataStore` kastar då, och resultatet är nil — vilket
	`kanSpara` redan hanterar som "spela, men spara inte". ]]
-- UBRF CI delar universum och därmed DataStore med startplatsen.
-- Endast den ordinarie servern får nå beständiga rader (Actions 49129396336).
local function ordinarie(): boolean
	return game.GameId == 10766192504 and game.PlaceId == 106030782437053
		and not RunService:IsStudio()
end

local function hamtaButik(): any
	if not ordinarie() then return nil end
	if butik then return butik end
	local ok, b = pcall(function()
		return DataStoreService:GetDataStore(BUTIK)
	end)
	if ok and b then
		butik = b
	else
		warn("[Spar] Inget datalager tillgängligt — sessionen sparas inte. "
			.. tostring(b))
	end
	return butik
end

local function nyckelFor(player: Player): string
	return NYCKEL:format(player.UserId)
end

--[[ Retry med backoff runt ett anrop som får kasta. Returnerar
	(ok, resultat, sistaFelet). Väntar INTE efter sista försöket — det är
	bara en sekund innan spelaren får sitt svar, utan att någon vinner
	något på den. ]]
local function medRetry(vad: string, fn: () -> any): (boolean, any, string?)
	local sistaFel: string? = nil
	for i = 1, FORSOK do
		local ok, resultat = pcall(fn)
		if ok then
			return true, resultat, nil
		end
		sistaFel = tostring(resultat)
		warn(("[Spar] %s misslyckades (försök %d/%d)"):format(vad, i, FORSOK))
		if i < FORSOK then
			task.wait(BACKOFF[i] or 4)
		end
	end
	return false, nil, sistaFel
end

--[[ ── LÄSNINGEN ──────────────────────────────────────────────────── ]]

function SparService.ladda(player: Player, fortfarandeAktuell: (() -> boolean)?): Sparning.Save
	if not ordinarie() then
		-- En avsiktligt ny provsession. Ingen läsning kan ha misslyckats.
		sparade[player] = Sparning.tom()
		laddadRev[player] = 0
		kanSpara[player] = false
		anmarkning[player] = "tom"
		return sparade[player]
	end
	local b = hamtaButik()
	if not b then
		sparade[player] = Sparning.tom()
		laddadRev[player] = 0
		kanSpara[player] = false
		anmarkning[player] = "spar.inget_datalager"
		return sparade[player]
	end

	local ok, rad = medRetry("läsning", function()
		return b:GetAsync(nyckelFor(player))
	end)
	-- Läsningen kan ha yieldat förbi PlayerRemoving. Publicera då inget
	-- tillstånd, inte heller en sessionsave efter ett sent läsfel.
	if fortfarandeAktuell and not fortfarandeAktuell() then
		return Sparning.tom()
	end

	if not ok then
		--[[ FALL 1 i filhuvudet. Sessionssave, ingen skrivning. ]]
		sparade[player] = Sparning.tom()
		laddadRev[player] = 0
		kanSpara[player] = false
		anmarkning[player] = "spar.lasfel"
		warn("[Spar] Ryttaren spelar utan sparning — läsningen gick inte igenom.")
		return sparade[player]
	end

	local save, notering = Sparning.migrera(rad)
	sparade[player] = save
	laddadRev[player] = save.rev
	-- D4a: det som lästes ur lagret är bekräftat (en framtida sparfil ger en tom karta).
	bekraftade[player] = kopiaPriser(save.priser)
	anmarkning[player] = notering

	if notering == "spar.framtida_sparfil" then
		--[[ FALL 2. En nyare sparfil vi inte förstår skrivs inte över. ]]
		kanSpara[player] = false
		warn("[Spar] Ryttaren har en sparfil från en nyare version — sessionen sparas inte.")
	elseif notering == "trasig" then
		--[[ Raden fanns men gick inte att läsa. Vi startar från noll — men
			vi SKRIVER, för annars kan spelaren aldrig komma vidare. Noll
			pass är fail-safe: en trasig rad ger aldrig progression. ]]
		kanSpara[player] = true
		warn("[Spar] Ryttaren hade en oläsbar sparfil — startar om från noll pass.")
	else
		kanSpara[player] = true
	end
	return save
end

function SparService.save(player: Player): Sparning.Save?
	return sparade[player]
end

function SparService.kanSpara(player: Player): boolean
	return kanSpara[player] == true
end

function SparService.anmarkning(player: Player): string?
	return anmarkning[player]
end

--[[ Skälet till att den SENASTE `skriv` nekades avsiktligt: "fullt_resultat",
	"fullt_priser", "fullt_framsteg" eller "framtida sparfil i lagret". Nil
	efter en lyckad skrivning. Ett nätfel är inte ett avsiktligt nej och
	lämnar det tidigare värdet. ]]
function SparService.senasteNej(player: Player): string?
	return senasteNej[player]
end

--[[ ── ÄR LÄSNINGEN BETRODD? (#263 re-review, P1-1) ─────────────────

	`redo` betyder bara att laddningen nått ETT SLUTLÄGE. Den säger
	ingenting om att slutläget bar riktig data, och skillnaden är inte
	akademisk: vid saknat datalager, läsfel, framtida sparfil eller en
	oläsbar rad publicerar `ladda` en `Sparning.tom()` — alltså exakt
	samma nollpassbild som en verkligt ny spelare har.

	Den som frågar "har hon ridit förut?" får då svaret "nej" om en
	hämtning strulade, och en spelare med tio pass bakom sig behandlas
	som nybörjare. #263 kräver uttryckligen motsatsen: saknad, trasig
	eller oladdad save får aldrig tolkas som `pass == 0`.

	BETRODD ÄR ETT SMALT BEGREPP här, och med flit:

	  `nil`    en ren läsning av en befintlig rad
	  `"tom"`  ingen rad fanns — hon ÄR ny, och det är ett svar

	Allt annat är ett nej. `"trasig"` nekas trots att `kanSpara` är
	sant: raden fanns, den gick inte att läsa, och att då kalla henne
	ny är en gissning åt spelarens fördel om något vi inte vet.

	Funktionen svarar bara på om läsningen går att lita på. VAD som
	står i saven är frågarens sak. ]]
local BETRODDA: { [string]: boolean } = { tom = true }

function SparService.betroddLasning(player: Player): boolean
	if not SparService.redo(player) then return false end
	if sparade[player] == nil then return false end
	local a = anmarkning[player]
	if a == nil then return true end
	return BETRODDA[a] == true
end

--[[ ── SKRIVNINGEN ────────────────────────────────────────────────── ]]

--[[ Den längsta av två vilor, nil-säkert. Används BARA på konfliktvägen i
	`skriv`, där en annan server hunnit skriva efter vår läsning och ingen
	av de två vilorna kan visas vara färskast.

	`nil` är inte "noll pass kvar" utan "ingen skada", och den förlorar mot
	en riktig skada: att låta en okänd session läka en häst vore att gissa
	åt fel håll. ]]
local function langstaVila(a: Sparning.Skada?, b: Sparning.Skada?): Sparning.Skada?
	if not a then return b end
	if not b then return a end
	return if b.passKvar > a.passKvar then b else a
end

--[[ `andra` får ändra den save som ligger i datalagret. Den körs INUTI
	`UpdateAsync` och kan därför köras om av Roblox — den måste vara
	idempotent, och det är precis vad `Sparning.registreraPass` garanterar.

	Returnerar sant när skrivningen gick fram. ]]
function SparService.skriv(player: Player, andra: ((Sparning.Save) -> ())?): boolean
	local minnet = sparade[player]
	if not minnet then return false end
	if not kanSpara[player] then
		return false
	end
	local b = hamtaButik()
	if not b then return false end
	if skriver[player] then
		--[[ En skrivning är redan i luften. Att köa en till på samma nyckel
			ger throttling och kan dessutom landa i fel ordning. Ändringen
			ligger kvar i minnet och går med nästa skrivning. ]]
		return false
	end
	skriver[player] = true

	--[[ Sätts inne i callbacken när skrivningen måste avbrytas. Läses efter
		anropet: `UpdateAsync` kastar inte när transformatorn returnerar nil,
		så utan flaggan hade `skriv` svarat sant om en skrivning som aldrig
		blev av. ]]
	local konflikt: string? = nil
	--[[ D4a: raden den SENASTE transformatorkörningen returnerade. Roblox får
		köra om transformatorn; det är den sista körningens svar som committas. ]]
	local committad: Sparning.Save? = nil

	local ok = select(1, medRetry("skrivning", function()
		return b:UpdateAsync(nyckelFor(player), function(gammal)
			--[[ Slå ihop med det som faktiskt står i lagret, inte med det vi
				råkade läsa vid inloggningen. Mellan då och nu kan en annan
				server ha skrivit. ]]
			local bas, notering = Sparning.migrera(gammal)

			--[[ FYND 2 I OMREVIEWEN AV caac3f5: anteckningen kastades här.
				Läsningen behandlade `framtida` som icke-skrivbar, men den
				här callbacken konverterade en framtida rad till en TOM v1
				och slog in vår gamla session i den. Filhuvudets utfästelse
				gällde alltså bara inloggningen.

				Att returnera nil ur transformatorn AVBRYTER skrivningen och
				lämnar det lagrade värdet orört. Det är rätt utgång: en
				gammal server ska inte röra en sparfil den inte förstår. ]]
			if notering == "spar.framtida_sparfil" then
				konflikt = "framtida sparfil i lagret"
				return nil
			end

			--[[ C4: väntande tillägg in i minnet INNAN taket prövas och
				sammanslagningen görs, i VARJE körning (Roblox får köra om
				transformatorn). Idempotent. ]]
			for _, krok in ipairs(foreSkrivningKrokar) do
				local okK, felK = pcall(krok, player, minnet)
				if not okK then warn("[Spar] en foreSkrivning-krok föll: " .. tostring(felK)) end
			end

			--[[ REVISIONEN, OCH VAD DEN BETYDER FÖR VILAN.

				Står lagret på samma revision som vi läste har ingen annan
				skrivit sedan dess. Då ÄR minnet den senaste sanningen, och
				minnet äger vilan — inklusive att den räknats ner eller
				tagit slut. Det är fynd 1, och nedräkningen hänger på det.

				Står lagret HÖGRE har någon annan server skrivit efter vår
				läsning. Vi basar då om på den FÄRSKA raden (`bas` kommer
				ur `gammal`, alltså det som faktiskt ligger där nu) och slår
				bara ihop det som är monotont: kvitton, passtal, relation
				och första dagen. Ingen av dem kan sänka något.

				För vilan finns ingen monoton väg, och därför gissar vi inte
				åt spelarens håll: den LÄNGSTA vinner på konfliktvägen. Att
				korta en vila på en gissning vore att släppa ut en halt
				häst; att förlänga den kostar ett pass.

				RUNDA 4, P1: den här grenen AVBRÖT tidigare skrivningen. Det
				bevarade den färska skadan men lämnade `laddadRev` orörd och
				`kanSpara` sann, så nästa skrivning läste samma högre rev mot
				samma gamla `laddadRev` och avbröt igen — sessionen låg fast
				och trodde ändå att den sparade. Ombaseringen nedan är
				begränsad till ETT försök inne i samma `UpdateAsync`: läs
				färskt, slå ihop, skriv en gång. Ingen omkörningsslinga.

				Det som INTE basas om är den framtida raden ovan. Där
				förstår vi inte schemat, och då är avbrottet rätt utgång. ]]
			local last = laddadRev[player] or 0
			local nyare = bas.rev > last
			if nyare then
				warn(("[Spar] Sparfilen: lagret är revision %d, vi läste %d — basar om på den färska raden.")
					:format(bas.rev, last))
			end

			--[[ Progressionen tas ur den HÖGSTA av de två: en gammal server
				ska aldrig kunna sänka ett passtal. Kvittona slås ihop, och
				det är de som gör sammanslagningen idempotent. ]]
			for id, nar in pairs(minnet.passId) do
				if bas.passId[id] == nil then
					bas.passId[id] = nar
					bas.pass += 1
				end
			end
			if minnet.pass > bas.pass then bas.pass = minnet.pass end

			bas.forstaDagen.klar = bas.forstaDagen.klar or minnet.forstaDagen.klar
			bas.forstaDagen.hastId = bas.forstaDagen.hastId or minnet.forstaDagen.hastId

			for id, m in pairs(minnet.hastar) do
				local fanns = bas.hastar[id]
				if not fanns then
					bas.hastar[id] = { relation = m.relation, skada = m.skada }
				else
					fanns.relation = math.max(fanns.relation, m.relation)
					if nyare then
						--[[ KONFLIKTVÄGEN: någon annan skrev efter vår
							läsning, och vi vet inte vems vila som är
							färskast. Den LÄNGSTA vinner. Regeln är gjord åt
							hästens håll, inte åt spelarens: en vila som
							blir ett pass för lång kostar en dag, en vila
							som kortas på en gissning sätter en halt häst i
							arbete.

							Vår egen nedräkning kan alltså gå förlorad just
							den här gången. Det är avsiktligt och ofarligt —
							nästa pass räknar ner igen från den rad vi nu
							basat om på. ]]
						fanns.skada = langstaVila(fanns.skada, m.skada)
					else
						--[[ MINNET ÄGER VILAN, rakt av — inte "längsta
							vinner". Ingen annan har skrivit sedan vi läste;
							minnet ÄR den senaste sanningen, och det gäller
							lika mycket när skadan räknats ner till 1 som
							när den tagit slut helt.

							Den gamla regeln ("längsta vilan vinner", alltid)
							var välmenad — den skulle hindra en gammal server
							från att korta en färsk skada — men den gjorde
							nedräkningen omöjlig: lagrets 2 slog minnets 1,
							och `sparade[player] = bas` skrev tillbaka 2 i
							minnet också. Hästen vilade för evigt. Nu gäller
							den bara där osäkerheten finns. ]]
						fanns.skada = m.skada
					end
				end
			end

			--[[ v2-TAKET MOT DEN AUKTORITATIVA RADEN (granskning R1, fynd 1).
				Varje session prövar taket mot sitt eget minne; två sessioner
				kan då var för sig hålla sig under och tillsammans gå över.
				Här prövas det mot det som FAKTISKT ligger i lagret. Går
				sammanslagningen över nekas HELA skrivningen — ingen delcommit,
				inget gammalt kvitto kastas och ingen ny post tappas tyst — och
				det som väntar ligger kvar i minnet. `bas` är en färsk kopia ur
				lagret, så inget av det som gjorts med den ovan når någonstans. ]]
			local ryms, full = Sparning.ryms(bas, minnet)
			if not ryms then
				konflikt = full
				return nil
			end

			--[[ v2: framsteg, resultat och priser ur minnet. Union för
				resultat och priser (det som redan ligger i lagret vinner),
				högsta talet för framsteg. Samma på båda vägarna: ingen av
				dem kan sänka något eller spara samma priskvitto två gånger. ]]
			Sparning.slaIhopV2(bas, minnet)

			if andra then andra(bas) end

			--[[ Ny revision, räknad från den rad som FAKTISKT ligger i
				lagret — inte från den vi läste. Basar vi om måste vi hamna
				förbi den andra serverns revision, annars skulle nästa
				skrivning se en konflikt som inte finns.

				Nästa skrivning från den här sessionen jämför mot den, och en
				annan server som läste tidigare ser att lagret hunnit före. ]]
			bas.rev = math.max(bas.rev, last) + 1
			laddadRev[player] = bas.rev

			--[[ Minnet uppdateras till det sammanslagna, så att nästa
				skrivning utgår från samma sanning som lagret. ]]
			sparade[player] = bas
			committad = bas
			return Sparning.tillRad(bas)
		end)
	end))

	skriver[player] = false
	if ok and not konflikt then senasteNej[player] = nil end
	--[[ D4a: bara en lyckad skrivning utan konflikt bekräftar, och då med
		exakt den rad som committades. Ett tvetydigt kast (landade men
		svaret tappades) bekräftar ingenting här. ]]
	if ok and not konflikt and committad then
		bekraftade[player] = kopiaPriser((committad :: any).priser)
	end
	if konflikt then
		--[[ Ingenting skrevs, och det var avsiktligt. Framstegen ligger kvar
			i minnet. Den framtida sparfilen gör dessutom sessionen
			icke-skrivbar tills spelaren kommer in på en server som förstår
			schemat — samma beslut som läsningen redan tar. ]]
		if konflikt == "framtida sparfil i lagret" then
			kanSpara[player] = false
			anmarkning[player] = "spar.framtida_sparfil"
		end
		--[[ Ett fullt tak (`fullt_*`) lämnar `kanSpara` sann: lagret är
			läsbart och rätt version, det är bara de väntande posterna som
			inte ryms. Utfallet är läsbart för anroparen via `senasteNej`. ]]
		senasteNej[player] = konflikt
		warn(("[Spar] Sparfilen sparades INTE: %s. Inget skrevs över.")
			:format(konflikt))
		return false
	end
	if not ok then
		warn("[Spar] Sparfilen kunde inte sparas nu. Framstegen ligger kvar i minnet "
			.. "och försöks igen.")
	end
	return ok
end

--[[ ══ SISTA SKRIVNINGEN FÖR EN SPELARE VID NEDSTÄNGNING ═══════

	Robustness Slice D.

	`skriv` vägrar när en skrivning redan är i luften på samma nyckel —
	och det är rätt i drift: ändringen ligger kvar i minnet och följer med
	nästa skrivning. Men vid NEDSTÄNGNING finns ingen nästa. Ett naket
	`skriv` där hade tyst tappat allt spelaren gjort sedan den pågående
	skrivningen startade.

	Vi väntar därför ut den som är i luften och gör sedan vår egen. Det
	är också skälet att vi inte bara startar en andra `UpdateAsync` på
	samma nyckel: två samtidiga skrivningar ger throttling och kan landa i
	fel ordning, vilket är precis vad `skriver`-vakten finns för.

	VÄNTAN ÄR BEGRÄNSAD. Roblox ger nedstängningen en budget, och en
	skrivning som hänger får inte äta upp den för alla andra. Efter taket
	gör vi försöket ändå — `skriv` svarar då `false` på vakten, och det
	är ett ärligt nej i stället för en oändlig väntan. ]]
local STANGNING_VANTETAK = 200

function SparService.stangningFor(player: Player): boolean
	local varv = 0
	while skriver[player] and varv < STANGNING_VANTETAK do
		task.wait()
		varv += 1
	end
	return SparService.skriv(player)
end

--[[ ══ NEDSTÄNGNINGEN: ALLA STARTAS, SEDAN VÄNTAR VI IN DEM ═════

	Loopen här var serieell: `skriv` yieldar mot lagret och gör upp till
	tre försök med 1-2-4 sekunders backoff, så EN långsam spelare sköt
	alla bakom sig framåt i kön. Svansen av listan var risken — med några
	spelare och en trög nyckel räcker Roblox nedstängningsbudget inte till
	de sista.

	Varje spelare får därför sin egen tråd, och callbacken returnerar
	först när de är klara. Det är hela ändringen: samma `skriv`, samma
	vakt, samma retry — bara inte i kö.

	RÄKNAREN ÄR INTE EN MÄTPUNKT, den är hur vi vet när vi får returnera.
	`task.wait()` i väntan gör att de startade trådarna faktiskt får köra. ]]
function SparService.stangning()
	local kvar = 0
	for _, player in Players:GetPlayers() do
		kvar += 1
		task.spawn(function()
			--[[ `pcall`: en spelare som kastar får inte lämna räknaren
			     hängande och därmed hålla kvar hela nedstängningen. ]]
			pcall(SparService.stangningFor, player)
			kvar -= 1
		end)
	end
	while kvar > 0 do
		task.wait()
	end
end

--[[ ── BARRIÄREN: LADDNINGEN ÄR KLAR ─────────────────────────────
	#162 blockerare 1. `ladda()` yieldar i `GetAsync`. Roblox startar varje
	`PlayerAdded`-anslutning på EGEN TRÅD, så en tjänst som kopplar samma
	signal själv körs medan läsningen fortfarande är i luften — mot en save
	som är nil. Det gav tre konkreta fel: `StallService.hastminnen` svarade
	nil och en häst som vilade för en skada kunde tilldelas,
	`GameplayService.passnummer` föll till 1 och därmed "första dagen", och
	startordningen i `init.server.luau` såg ut att skydda mot det utan att
	göra det.

	Startordning är inte en barriär. Den bestämmer i vilken ordning
	anslutningarna GÖRS, inte att den första blir KLAR först.

	Lösningen är att ta bort de andra anslutningarna helt. Det finns nu EN
	`PlayerAdded`-lyssnare i hela servern, den här, och den kör sina
	registrerade hookar efter att läsningen returnerat. Hookarna körs i
	registreringsordning, alltså samma ordning som `init.server.luau`
	startar tjänsterna — StallService före GameplayService, vilket är det
	beroende som redan gällde.

	Fail-safe-vägen är oförändrad: `ladda()` returnerar ALLTID en save, även
	när läsningen faller (då en sessionsave med `kanSpara = false`). Hookarna
	körs alltså alltid, och en spelare vars datalager är nere får en häst och
	kan rida. En barriär som väntade på en save som aldrig kommer hade bytt
	ett race mot en låsning. ]]
local efterLaddning: { (Player, Sparning.Save) -> () } = {}

--[[ REDO = laddningen har nått ett SLUTLÄGE för den här spelaren.

	Slutläge betyder inte "lyckades". Både en lyckad läsning och varje
	fail-safe-utgång (inget datalager, läsfel, framtida version, trasig rad)
	är slutlägen: `ladda()` returnerar alltid en save, och efter den finns
	inget mer att vänta på. Att låta ett läsfel lämna spelaren "inte redo"
	hade bytt racet mot en låsning, och #162 är uttrycklig om att en
	misslyckad laddning ska bli spelbar med `kanSpara = false`.

	Flaggan är publik därför att den är en GRIND: varje väg som tilldelar
	eller binder ska fråga den först, inte gissa utifrån startordning. ]]
local redo: { [Player]: boolean } = {}

function SparService.redo(player: Player): boolean
	return redo[player] == true
end

--[[ Registrera en hook som körs när en spelares laddning nått slutläge.

	KÖR OCKSÅ FÖR DEM SOM REDAN ÄR REDO. Det är hela skillnaden mot
	re-reviewen av `2a8938e`: där hade StallService och GameplayService egna
	`GetPlayers()`-loopar i sina `start()` för att fånga spelare som redan
	var inne — och de looparna gick förbi barriären. En spelare kan ha
	anlänt medan SparService läste, och då är hennes laddning fortfarande i
	luften när nästa tjänst startar.

	Nu finns ingen sådan loop. Registreringen är själv återhämtningen: är
	spelaren redo körs hooken direkt, är hon inte redo körs den när
	laddningen landar. Ett ställe, ingen väg runt. ]]
function SparService.efterLaddning(fn: (Player, Sparning.Save) -> ())
	table.insert(efterLaddning, fn)
	for _, player in Players:GetPlayers() do
		if redo[player] and sparade[player] then
			local ok, fel = pcall(fn, player, sparade[player])
			if not ok then
				warn(("[Spar] en efterLaddning-hook föll: %s")
					:format(tostring(fel)))
			end
		end
	end
end

--[[ Läs först, kör hookarna sedan. Varje hook körs i sin egen `pcall`: en
	tjänst som faller ska inte hindra nästa från att komma igång, och den
	spelare vars tilldelning strular ska inte också bli utan bindning.

	`redo` sätts FÖRE hookarna. Ordningen spelar roll: en hook — eller ett
	`MinHast`-anrop som kommer in medan hookarna körs — ska se ett slutfört
	slutläge, inte halva sanningen. ]]
local function laddaOchStarta(player: Player)
	local laddning = {}
	laddningar[player] = laddning
	local function aktuell(): boolean
		return laddningar[player] == laddning
	end
	local save = SparService.ladda(player, aktuell)
	if not aktuell() then return end
	redo[player] = true
	for _, fn in ipairs(efterLaddning) do
		if not aktuell() then return end
		local ok, fel = pcall(fn, player, save)
		if not ok then
			warn(("[Spar] en efterLaddning-hook föll: %s")
				:format(tostring(fel)))
		end
	end
end

local function glom(player: Player)
	laddningar[player] = nil
	sparade[player] = nil
	kanSpara[player] = nil
	anmarkning[player] = nil
	skriver[player] = nil
	redo[player] = nil
	laddadRev[player] = nil
	senasteNej[player] = nil
	bekraftade[player] = nil -- D4a
end

--[[ D4a: PRISSKÅPET — bara BEKRÄFTADE priser (D4-RÄTT), i läsmodellens form
	(typ, källa och visning åtskilda). En framtida utdelningskonsument får
	bygga på det här, aldrig på `registreraPris` lokala svar. Inert: ingen
	anropare i spelet ännu. ]]
function SparService.bekraftadePriser(player: Player): { any }
	local minnet = sparade[player]
	return Sparning.prisskap(bekraftade[player] or {}, minnet and minnet.resultat or {})
end

--[[ ── LIVSCYKEL ──────────────────────────────────────────────────── ]]

function SparService.start()
	-- Registrera städningen innan även startens GetPlayers-läsningar kan yielda.
	Players.PlayerRemoving:Connect(function(player)
		laddningar[player] = nil
		redo[player] = nil
		for _, krok in ipairs(foreAvfardKrokar) do
			local okK, felK = pcall(krok, player)
			if not okK then warn("[Spar] en foreAvfard-krok föll: " .. tostring(felK)) end
		end
		--[[ C4 R1: en pågående skrivning vänta ut (begränsat) i stället för
			att få ett "upptaget"-nej och glömma cachen. Utan en pågående
			skrivning är detta exakt det `skriv` som stod här förut. ]]
		local ok = SparService.stangningFor(player)
		for _, krok in ipairs(efterAvfardKrokar) do
			local okK, felK = pcall(krok, player, ok)
			if not okK then warn("[Spar] en efterAvfard-krok föll: " .. tostring(felK)) end
		end
		glom(player)
	end)
	--[[ DEN ENDA `PlayerAdded`-lyssnaren i servern. Se barriären ovan. ]]
	Players.PlayerAdded:Connect(laddaOchStarta)
	for _, player in Players:GetPlayers() do
		laddaOchStarta(player)
	end

	if not RunService:IsStudio() then
		game:BindToClose(SparService.stangning)
	end

	print(if ordinarie() then "[Spar] Ordinarie spelplats" else "[Spar] Provsession utan datalager")
end

--[[ Provkrokar. `ladda` och `skriv` är publika och provas direkt; de här
	finns för att en spec ska kunna nollställa mellan fall utan att gå
	genom PlayerRemoving respektive utan att starta en ny server.

	`_glomButikForProv` glömmer den CACHADE butiken. Cachen är rätt i
	produktion — `GetDataStore` ska inte anropas per spelare — men den gör
	att fallet "Studio utan API-åtkomst" inte går att prova efter ett
	lyckat fall i samma process, och det fallet måste gå att prova. ]]
--[[ Retrytaket, utlamnat for proven. Ett prov som vill fella EN hel
     skrivning maste fella alla dess forsok, och att skriva siffran 3 i
     ett prov hade blivit en andra sanning som glider isar. ]]
SparService._FORSOK_FOR_PROV = FORSOK

function SparService._glomForProv(player: Player)
	glom(player)
end

function SparService._glomButikForProv()
	butik = nil
end

--[[ Glömmer de registrerade `efterLaddning`-hookarna. I produktion körs
	`start()` en gång per server och registret ska växa monotont; i bänken
	körs det en gång per provblock, och då lade block två på sig block
	ettas hookar. Det syntes som en dubblerad tilldelningsrad — alltså
	precis den sorts brus som gör att ett prov inte längre mäter det det
	påstår. ]]
function SparService._glomHookarForProv()
	efterLaddning = {}
	foreSkrivningKrokar = {}
	foreAvfardKrokar = {}
	efterAvfardKrokar = {}
end

return SparService
