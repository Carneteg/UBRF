--!nostrict
--[[
	«SE RITTEN» PÅ SPELARENS SPRÅK (#467).

	ReplayController ritade svensk text för alla: rubriken, Spela/Pausa,
	Tillbaka och raden om förra försöket. En engelsk spelare fick alltså en
	svensk panel, medan webbens motsvarighet var översatt sedan P3. Raden om
	en äldre övningsversion visade dessutom utvecklartext
	(«övningsversion 1 mot 2»).

	Provet öppnar den riktiga panelen på båda språken, byter språk medan den
	står uppe och läser det spelaren läser.

	Kör: python3 roblox/tests/build.py tests/klient-replay-sprak.spec.luau
	     && luau roblox/tests/.build/klient-replay-sprak.spec.luau
]]

local UIS = game:GetService("UserInputService")
local RunService = game:GetService("RunService")
local gui = game:GetService("Players").LocalPlayer:FindFirstChildOfClass("PlayerGui")

local fails = 0
local function prova(namn, villkor, detalj)
	print(("  %s  %s — %s"):format(if villkor then "OK " else "FEL", namn, tostring(detalj)))
	if not villkor then fails += 1 end
end

local function ritt(sek)
	local r = Inspelning.ny("storvolt", "bamse")
	for i = 1, math.floor(sek / 0.05) do
		Inspelning.sampla(r, 0.05, { gangart = "trav" }, { x = i, z = i, yaw = 0 })
	end
	return Inspelning.avsluta(r)
end
--[[ Panelens texter, per objektnamn. ]]
local function texter()
	local ut, panel = {}, gui:FindFirstChild("UBRFReplay")
	assert(panel, "panelen byggdes inte")
	for _, d in panel:GetDescendants() do
		if d:IsA("TextLabel") or d:IsA("TextButton") then ut[d.Name] = d.Text end
	end
	return ut
end
local function rad(t)
	return table.concat({ t.Rubrik, t.Status, t.Tid, t.Spela, t.Fart, t.Stang }, " | ")
end

UIS.KeyboardEnabled = false
UIS.GamepadEnabled = false

local VANTAT = {
	sv = { rubrik = "Din ritt", spela = "Spela", pausa = "Pausa", tillbaka = "Tillbaka", fart = "0,5×",
		forsta = "Första försöket — inget tidigare att jämföra med.",
		gult = "Förra försöket ligger bakom i gult.", tid = "^%d+,%d / %d+,%d s$" },
	en = { rubrik = "Your ride", spela = "Play", pausa = "Pause", tillbaka = "Back", fart = "0.5×",
		forsta = "First attempt — nothing earlier to compare with.",
		gult = "The previous attempt is behind, in yellow.", tid = "^%d+%.%d / %d+%.%d s$" },
}

for _, sprak in { "sv", "en" } do
	print("\n── Panelen på " .. sprak .. " ──")
	Sprak.satVal(sprak)
	local v = VANTAT[sprak]
	prova("panelen öppnas", ReplayController.oppna(ritt(3), nil) == true, sprak)
	RunService.RenderStepped:Fire(0.5)
	local t = texter()
	prova("rubriken", t.Rubrik == v.rubrik, t.Rubrik)
	prova("raden för ett första försök", t.Status == v.forsta, t.Status)
	prova("Pausa medan den spelar", t.Spela == v.pausa, t.Spela)
	prova("Tillbaka", t.Stang == v.tillbaka, t.Stang)
	prova("halv fart med språkets decimaltecken", t.Fart == v.fart, t.Fart)
	prova("klockan med språkets decimaltecken", string.match(t.Tid, v.tid) ~= nil, t.Tid)
	ReplayController.spelaPausa()
	prova("Spela när den är pausad", texter().Spela == v.spela, texter().Spela)
	ReplayController.stang()

	ReplayController.oppna(ritt(3), ritt(2))
	prova("raden om förra försöket", texter().Status == v.gult, texter().Status)
	ReplayController.stang()

	local gammal = ritt(2)
	gammal.ovningVersion = 0
	ReplayController.oppna(ritt(3), gammal)
	local s = texter().Status
	prova("en äldre övningsversion sägs i klartext, utan versionsnummer",
		s == Sprak.iSprak(sprak, "replay.forra_i_gult_aldre") and not string.find(s, "%d"), s)
	ReplayController.stang()
end

print("\n── Språket byts medan panelen står uppe ──")
do
	Sprak.satVal("sv")
	ReplayController.oppna(ritt(3), ritt(2))
	local fore = rad(texter())
	Sprak.satVal("en")
	RunService.RenderStepped:Fire(0.1)
	local t = texter()
	prova("hela panelen byter språk", t.Rubrik == VANTAT.en.rubrik and t.Status == VANTAT.en.gult
		and t.Stang == VANTAT.en.tillbaka and t.Fart == VANTAT.en.fart, fore .. " → " .. rad(t))
	ReplayController.stang()
	Sprak.satVal(nil)
end

if fails > 0 then error(("%d mätning(ar) föll."):format(fails), 0) end
print("\nklient-replay-sprak.spec: alla gröna")
