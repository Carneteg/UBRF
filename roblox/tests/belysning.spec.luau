--!nostrict
--[[
	BELYSNINGEN — 3D-stilens ljus, steg 1 (ART_STYLE.md, Tobias 2026-12-26).

	Provet bygger världen på riktigt och kör den riktiga `Belysning.start`:

	  1. Alla stallarmaturer lyser, och varmt. Ridhusets lysrör är kvar svala.
	  2. Stilens effekter finns i `Lighting`, en av varje, med dokumentets tal.
	  3. En effekt som redan låg i placen ställs om i stället för att dubbleras.
	  4. En omkörning ger varken fler ljuskällor eller fler effekter.
	  5. `OutdoorAmbient` och solens `Brightness` rörs inte.

	Hur ljuset SER UT går inte att mäta här. Det kräver Studio.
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

local Lighting = game:GetService("Lighting")
Lighting.Brightness = "orord sol"
Lighting.OutdoorAmbient = "orord himmel"
local gammalBloom = Instance.new("BloomEffect")
gammalBloom.Name = "StudioBloom"
gammalBloom.Intensity = 9
gammalBloom.Parent = Lighting

local ubrf = workspace:FindFirstChild("Anläggning"):FindFirstChild("UBRF")
local function rakna()
	local stall, lysror, varma, svala, utan = 0, 0, 0, 0, 0
	local W, R = Color3.fromRGB(255, 219, 180), Color3.fromRGB(240, 246, 255)
	local function lika(a, b) return a.R == b.R and a.G == b.G and a.B == b.B end
	for _, d in ipairs(ubrf:GetDescendants()) do
		local arStall, arLysror = d.Name == "Stallarmatur", d.Name:sub(1, 7) == "Lysrör"
		if d:IsA("BasePart") and (arStall or arLysror) then
			local antal, ljus = 0, nil
			for _, b in ipairs(d:GetChildren()) do
				if b.Name == "UBRFLjus" then antal += 1; ljus = b end
			end
			if antal ~= 1 then utan += 1
			elseif arStall then stall += 1; if lika(ljus.Color, W) then varma += 1 end
			else lysror += 1; if lika(ljus.Color, R) then svala += 1 end end
		end
	end
	return stall, lysror, varma, svala, utan
end
local function antalEffekter()
	local n = {}
	for _, b in ipairs(Lighting:GetChildren()) do n[b.ClassName] = (n[b.ClassName] or 0) + 1 end
	return n
end

for varv = 1, 2 do
	print("Körning " .. varv)
	Belysning.start()
	local stall, lysror, varma, svala, utan = rakna()
	check("varje armatur har exakt en ljuskälla", utan == 0 and stall > 0 and lysror > 0,
		string.format("(%d i stallet, %d i ridhuset, %d fel)", stall, lysror, utan))
	check("stallets lampor är varma", stall > 0 and varma == stall)
	check("ridhusets lysrör är svala som förut", lysror > 0 and svala == lysror)

	local n = antalEffekter()
	for _, klass in ipairs({ "Atmosphere", "ColorCorrectionEffect", "BloomEffect", "SunRaysEffect" }) do
		check("exakt en " .. klass, n[klass] == 1, tostring(n[klass]))
	end
end

local A = Lighting:FindFirstChildOfClass("Atmosphere")
check("diset är dokumentets", A.Density == 0.30 and A.Haze == 1.0)
check("diset är svalt", A.Color.B > A.Color.R and A.Decay.B > A.Decay.R)
check("färgerna är något dämpade", Lighting:FindFirstChildOfClass("ColorCorrectionEffect").Saturation == -0.05)
local B = Lighting:FindFirstChildOfClass("BloomEffect")
check("en glöd som redan fanns ställs om i stället för att dubbleras",
	B == gammalBloom and B.Intensity == 0.4 and B.Threshold == 1.8)
check("ytorna tar ljus från himlen", Lighting.EnvironmentDiffuseScale == 1 and Lighting.EnvironmentSpecularScale == 1)
check("skuggkanten är dokumentets", Lighting.ShadowSoftness == 0.2)
check("solen och himlens bidrag ute är orörda",
	Lighting.Brightness == "orord sol" and Lighting.OutdoorAmbient == "orord himmel")

if fails > 0 then error(fails .. " mätningar föll") end
print("\nbelysning.spec: alla gröna")
