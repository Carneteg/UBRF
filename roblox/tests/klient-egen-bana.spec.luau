--!nonstrict
-- KLIENT-bänken med riktiga moduler, isolerade delar och spelare.
local player = game:GetService("Players").LocalPlayer
local gui = player:FindFirstChildOfClass("PlayerGui")
local an = Instance.new("Folder")
an.Name="Anläggning"
an.Parent=workspace
local hus = Instance.new("Model")
hus.Name="UBRF"
hus.Parent=an
local R=UBRFKomplex.ridhus
local M=Ridhusplats.STUDS_PER_METER
local function part(namn,id,langd)
	local p=Instance.new("Part")
	p.Name=namn
	p.Size=Vector3.new(R.bana.w*M,0.2,langd*M)
	p.CFrame=CFrame.new(0,-0.1,langd*M/2)
	p:SetAttribute("PlatsId",id)
	p.Parent=hus
	return p
end
part("Ridbanan","ridhus_bana",R.bana.h)
part("Layout","ridhus_dressyr",R.dressyr.h):SetAttribute("Forankring","A")
local fast=part("Hinderbom 1","prov",1)
fast.CanCollide=false
fast.LocalTransparencyModifier=0
local skylt=part("Skylt","test",1)
skylt:SetAttribute("BokstavId","E")
skylt.Position=Vector3.new(-R.bana.w/2*M,1,30*M)
local function steg(x,y)
	EgenBana.steg(.1,Vector3.new((x-R.bana.w/2)*M,1,y*M),{gait="halt",speed=0},false)
end
local function hitta(text,knapp)
	local vy=gui:FindFirstChild("EgenBana")
	assert(vy,"saknar banbyggare")
	for _,obj in ipairs(vy:GetDescendants()) do
		if obj.Text==text and (not knapp or obj:IsA("TextButton")) then return obj end
	end
	error("saknar "..text)
end
local function tryck(namn)
	hitta(namn,true).Activated:Fire()
end
Sprak.satVal("sv")
EgenBana.start(hus,player)
steg(10,30)
tryck("Min bana")
for _,id in ipairs({"A","A","K","M","C","A"}) do tryck(id) end
hitta("A → K → M → C → A")
tryck("Sits · Auto")
tryck("Galopp · Auto")
tryck("Kryss")
local yta=hitta("",true)
yta.AbsolutePosition=Vector2.new(0,0)
yta.AbsoluteSize=Vector2.new(160,400)
yta.Activated:Fire({Position=Vector2.new(80,200)})
tryck("Rid banan")
assert(EgenBana.hoppRelevant())
local sits,galopp=EgenBana.val()
assert(sits=="seated" and galopp=="left")
steg(1,6)
hitta("Rid mot A  1/5")
assert(fast.LocalTransparencyModifier==1)
local grupp=workspace:FindFirstChild("Min träningsbana")
assert(grupp and #grupp:GetChildren()==4,"kryss saknas")
steg(10,1)
steg(19,54)
hitta("Rid mot K  2/5")
steg(1,6)
steg(19,54)
steg(10,60)
hitta("Rid mot C  4/5")
steg(10,64)
steg(10,1)
tryck("Färdigridet! ↻")
steg(9,12)
hitta("Rid mot A  1/5")
-- En lektion tar tillbaka ridhuset innan nästa träningsritt.
EgenBana.steg(.1,Vector3.new(0,1,30*M),{gait="halt",speed=0},true)
assert(not EgenBana.hoppRelevant())
assert(EgenBana.val()==nil and fast.LocalTransparencyModifier==0)
assert(not workspace:FindFirstChild("Min träningsbana"))
-- Speglad byggnad. E och K har här bytt sida i världskoordinater.
EgenBana.slut()
skylt.Position=Vector3.new(R.bana.w/2*M,1,30*M)
EgenBana.start(hus,player)
steg(10,30)
tryck("Min bana")
tryck("K")
tryck("Rid banan")
steg(1,6)
hitta("Rid mot K  1/1")
assert(not EgenBana.hoppRelevant())
steg(19,6)
hitta("Färdigridet! ↻",true)
EgenBana.slut()
assert(fast.LocalTransparencyModifier==0)
assert(not gui:FindFirstChild("EgenBana"))
assert(not workspace:FindFirstChild("Min träningsbana"))
print("OK · Egen bana · K/M · fysiska C · ny följd · rensning")
