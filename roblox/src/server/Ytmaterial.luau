--!strict
--[[
	STALLGÅNGENS YTOR — ART_STYLE «Material», steg 2.

	Samma fem ritade rutor som webben (tools/gor-egna-material.py,
	assets/textures/stall-*.jpg) läggs på de delar Anlaggningen redan byggt.
	Modulen ändrar ingen geometri, som Belysning.luau.

	En ruta blir ett `MaterialVariant` i MaterialService. Dess `ColorMap` får
	bara sättas av Studio eller projektfilen, aldrig av ett spelskript
	(PluginSecurity i Roblox API-referens). Därför SKAPAR modulen inga
	varianter: den använder dem som finns i platsen. Saknas en variant står
	delens inbyggda material och kortfärg kvar, precis som före steg 2.

	Rutan bär redan kortets färg, och en variant tonas av delens färg. Delen
	görs därför vit när varianten används — annars räknas färgen två gånger
	(samma regel som på webben).
]]

local MaterialService = game:GetService("MaterialService")

local Ytmaterial = {}

--[[ `meter` är rutans storlek och ska vara samma tal som i V3D_FOTO
	(src/varld3d.js). `bas` är delens inbyggda material: motorn använder
	varianten bara om basmaterialet stämmer. `namn` är början på delarnas
	namn i Anlaggningen.luau. ]]
Ytmaterial.YTOR = {
	{ variant = "UBRFMarksten", fil = "stall-marksten.jpg", meter = 1.0, bas = Enum.Material.Pavement,
		namn = { "Stallgång " } },
	{ variant = "UBRFBoxpanel", fil = "stall-boxpanel.jpg", meter = 0.72, bas = Enum.Material.Metal,
		namn = { "Boxvägg ", "Boxfront ", "Boxdörr " } },
	{ variant = "UBRFGalv", fil = "stall-galv.jpg", meter = 0.48, bas = Enum.Material.Metal,
		namn = { "Kappregel ", "Dörrram ", "Dörrhandtag ", "Frontstolpe ", "Frontregel " } },
	{ variant = "UBRFTakplat", fil = "stall-takplat.jpg", meter = 3.0, bas = Enum.Material.Metal,
		namn = { "Stalltak plåt" } },
	{ variant = "UBRFLimtra", fil = "stall-limtra.jpg", meter = 1.6, bas = Enum.Material.Wood,
		namn = { "Limträbalk", "Limträstag", "Nockbalk" } },
}

local STUDS_PER_METER = 3
local VIT = Color3.new(1, 1, 1)

local function ytaFor(namn: string): any
	for _, yta in ipairs(Ytmaterial.YTOR) do
		for _, borjan in ipairs(yta.namn) do
			if namn:sub(1, #borjan) == borjan then return yta end
		end
	end
	return nil
end
Ytmaterial.ytaFor = ytaFor

function Ytmaterial.start(): string
	local modell = workspace:FindFirstChild("Anläggning")
	local ubrf = modell and modell:FindFirstChild("UBRF")
	if not ubrf then
		warn("[Ytor] Anläggningen är inte byggd — inga ytor lagda.")
		return "ingen anläggning"
	end

	local finns: { [string]: boolean } = {}
	local saknas: { string } = {}
	for _, yta in ipairs(Ytmaterial.YTOR) do
		local v = MaterialService:FindFirstChild(yta.variant) :: any
		if v and v:IsA("MaterialVariant") and v.BaseMaterial == yta.bas then
			v.StudsPerTile = yta.meter * STUDS_PER_METER
			finns[yta.variant] = true
		else
			table.insert(saknas, yta.variant)
		end
	end

	local antal = 0
	for _, d in ipairs(ubrf:GetDescendants()) do
		if d:IsA("BasePart") then
			local yta = ytaFor(d.Name)
			if yta and finns[yta.variant] and d.Material == yta.bas then
				d.MaterialVariant = yta.variant
				d.Color = VIT
				antal += 1
			end
		end
	end

	local rad = ("%d delar fick egna ytor"):format(antal)
	if #saknas > 0 then
		rad ..= " · saknas i MaterialService: " .. table.concat(saknas, ", ")
	end
	print("[Ytor] " .. rad)
	return rad
end

return Ytmaterial
