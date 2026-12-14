--!nonstrict
-- Jack under egen eller observerad ritt. En lokal vy ovanpå K3.
-- Kropp, säte och serverns utrustning lämnas kvar i båda fallen.
-- Inga tjänsteinställningar ändras om EditableMesh saknas eller nekas.
local RS = game:GetService("ReplicatedStorage")
local Config = require(RS.HorseCore.Config)
local Gangfas = require(RS.HorseCore.Gangfas)
local M = Config.STUDS_PER_METRE
local RigAdapter = require(RS.HorseCore.RigAdapter)
local JackVisuell = {}
local aktiv
local modellfil="jack.glb"

local function v(p)
	return Vector3.new(p[1],p[2],p[3])*M
end

local function las3(b,k)
	return Vector3.new(buffer.readi16(b,k),buffer.readi16(b,k+2),buffer.readi16(b,k+4))*(M/10000)
end

local function slapp(s)
	for d,tidigare in pairs(s.dold) do
		if d.Parent and d.LocalTransparencyModifier==1 then d.LocalTransparencyModifier=tidigare end
	end
	table.clear(s.dold)
	if s.grupp then s.grupp:Destroy(); s.grupp=nil end
	if s.mesh then s.mesh:Destroy(); s.mesh=nil end
	if s.sadelNat then s.sadelNat:Destroy(); s.sadelNat=nil end
end

function JackVisuell.slut()
	local s=aktiv
	aktiv=nil
	if s and not s.laddar then slapp(s) end
end

local function aktuell(s)
	return s==aktiv and s.rig.model.Parent~=nil and s.rig.root.Parent~=nil
		and (not s.ritt or (s.rig.model:GetAttribute("RidSession")==s.ritt
			and s.rig.model.PrimaryPart==s.rig.root and s.rig.humanoid.Parent==s.rig.model))
		and s.rig.model:GetAttribute("HorseId")==s.id and s.rig.model:GetAttribute("EgenModell")==modellfil
end

-- Bygget delas över bildrutor. Är ritten redan över stannar det här.
local function vila(s)
	task.wait()
	assert(aktuell(s),"ritten avslutad")
end

local function fyll(s,nat,data,mitt,stel)
	local kod=game:GetService("EncodingService")
	local function bin(str,n)
		local b=kod:Base64Decode(buffer.fromstring(str))
		assert(buffer.len(b)==n,"ofullständig modell")
		return b
	end
	local steg=if stel then 3 else 11
	local H=bin(data.H or require(script.Parent.JackHorn),data.horn*9)
	local V=bin(data.V or require(script.Parent.JackVikt),data.horn*steg)
	local F=bin(data.F or require(script.Parent.JackYtor),data.ytor*6)
	local ben={}
	if not stel then
		local antal=0
		for _,k in pairs(data.klipp) do antal+=k.antal end
		local storlek=antal*#data.leder*14
		local grans=data.klipp.fyrsprang_hoger.start*#data.leder*14
		s.poser=buffer.create(storlek)
		buffer.copy(s.poser,0,bin(data.poser,grans))
		buffer.copy(s.poser,grans,bin(require(script.Parent.JackFalt),storlek-grans))
		for i,l in ipairs(data.leder) do
			ben[i]=nat:AddBone({Name=l[1],ParentId=ben[l[2]],Virtual=false,CFrame=CFrame.new(v(l[3])-mitt)})
		end
	end
	local horn,norm,farg,palett={},{},{},{}
	for i=1,data.horn do
		if i%512==0 then vila(s) end
		local j,k=(i-1)*9,(i-1)*steg
		local id=nat:AddVertex(las3(H,j)-mitt)
		horn[i]=id
		local n=Vector3.new(buffer.readi8(H,j+6),buffer.readi8(H,j+7),buffer.readi8(H,j+8))
		norm[i]=nat:AddNormal(if n.Magnitude>0 then n.Unit else Vector3.yAxis)
		local r,g,b=buffer.readu8(V,k),buffer.readu8(V,k+1),buffer.readu8(V,k+2)
		local key=r*65536+g*256+b
		if not palett[key] then palett[key]=nat:AddColor(Color3.fromRGB(r,g,b),1) end
		farg[i]=palett[key]
		if stel then continue end
		local ids,vikt={},{}
		for h=k+3,k+9,2 do
			local w=buffer.readu8(V,h+1)
			if w>0 then
				table.insert(ids,ben[buffer.readu8(V,h)])
				table.insert(vikt,w/255)
			end
		end
		nat:SetVertexBones(id,ids)
		nat:SetVertexBoneWeights(id,vikt)
	end
	for i=1,data.ytor do
		if i%1024==0 then vila(s) end
		local k=(i-1)*6
		local a,b,c=buffer.readu16(F,k),buffer.readu16(F,k+2),buffer.readu16(F,k+4)
		local t=nat:AddTriangle(horn[a],horn[b],horn[c])
		nat:SetFaceNormals(t,{norm[a],norm[b],norm[c]})
		nat:SetFaceColors(t,{farg[a],farg[b],farg[c]})
	end
end

local function yta(s,d)
	d.Anchored=true
	d.CanCollide=false
	d.CanQuery=false
	d.CanTouch=false
	d.Material=Enum.Material.SmoothPlastic
	d.Parent=s.grupp
	return d
end

-- Sätet, fotmålen och serverns byglar sitter kvar. Byt bara den
-- synliga sadeln och lädren om hela den nya utrustningen går att visa.
local function sadelvy(s,service,f)
	if not f.LeftStirrupAttachment or not f.RightStirrupAttachment then return end
	local tack=s.rig.model:FindFirstChild("Tack")
	if not tack or not tack:FindFirstChild("Sadel") then return end
	local data=require(script.Parent.JackSadel)
	local mitt=v(data.mitt)
	s.sadelNat=assert(service:CreateEditableMesh(),"inget utrymme för sadel")
	fyll(s,s.sadelNat,data,mitt,true)
	local del=service:CreateMeshPartAsync(Content.fromObject(s.sadelNat))
	s.sadelDel=del
	assert(aktuell(s),"avbruten sadel")
	del.Name="Jacks sadel"
	del.Color=Color3.fromRGB(255,255,255)
	yta(s,del)
	s.sadelMitt=mitt-v(s.data.leder[1][3])
	local p=v(data.faste)
	s.lader={}
	for _,sida in ipairs({-1,1}) do
		local rem=yta(s,Instance.new("Part"))
		rem.Name="Stigläder"
		rem.Color=Color3.fromRGB(58,36,24)
		local punkt=if sida<0 then f.LeftStirrupAttachment else f.RightStirrupAttachment
		local fran=Vector3.new(sida*math.abs(p.X),p.Y,p.Z)-mitt
		table.insert(s.lader,{del=rem,fran=fran,till=punkt})
	end
end

local function bygg(s)
	local service=game:GetService("AssetService")
	s.mesh=assert(service:CreateEditableMesh(),"inget utrymme för nät")
	s.data=require(script.Parent.JackSteg)
	s.mitt=v(s.data.mitt)
	fyll(s,s.mesh,s.data,s.mitt,false)
	s.grupp=Instance.new("Model")
	s.grupp.Name="Blackrock Jack · lokal ritt"
	local d=service:CreateMeshPartAsync(Content.fromObject(s.mesh))
	s.del=yta(s,d)
	d.Name="Jack"
	d.Color=Color3.fromRGB(255,255,255)
	assert(aktuell(s),"avbruten montering")
	assert(d.HasSkinnedMesh,"nätet saknar rigg")
	s.ben={}
	for i,l in ipairs(s.data.leder) do
		local parent=s.ben[l[2]] or d
		local ben=d:FindFirstChild(l[1],true) or Instance.new("Bone")
		ben.Name=l[1]
		local p=if l[2]>0 then v(s.data.leder[l[2]][3]) else s.mitt
		ben.CFrame=CFrame.new(v(l[3])-p)
		ben.Parent=parent
		s.ben[i]=ben
		if l[1]=="Poll" then s.nacke=ben end
	end
	assert(s.nacke)
	local f=s.rig.attachments
	local sadel=f.SaddleAttachment or f.Saddle
	assert(sadel and f.LeftHandAttachment and f.RightHandAttachment,"saknar utrustningsfästen")
	-- Linjera sadeln längs hästen en gång. Läs marken från det orörda
	-- kollisionshöljet, inte från ett guppande sadelfäste.
	s.fram=s.rig.root.CFrame:PointToObjectSpace(sadel.WorldPosition).Z-v(s.data.sadel).Z
	-- Tränset ingår nu i nätet. Bara tyglarna går mellan två rörliga fästen.
	s.tyglar={}
	local q=v(s.data.trans.bett)
	local function tygel()
		local r=yta(s,Instance.new("Part"))
		r.Name="Tygel"
		r.Color=Color3.fromRGB(63,40,26)
		return r
	end
	for _,sida in ipairs({-1,1}) do
		local hand=if sida<0 then f.LeftHandAttachment else f.RightHandAttachment
		table.insert(s.tyglar,{fram=tygel(),bak=tygel(),sida=sida,bett=Vector3.new(sida*q.X,q.Y,q.Z),hand=hand})
	end
	local ok,fel=pcall(sadelvy,s,service,f)
	if not ok then
		if s.sadelDel then s.sadelDel:Destroy(); s.sadelDel=nil end
		if s.sadelNat then s.sadelNat:Destroy(); s.sadelNat=nil end
		for _,rem in ipairs(s.lader or {}) do rem.del:Destroy() end
		s.lader=nil
		if aktuell(s) then warn("[Jack] Behåller ordinarie sadel: "..tostring(fel)) end
	end
end

-- Studioklienten läser samma lokala ledposer som webben räknade fram.
-- Endast de använda bildrutorna packas upp. Inga nya klockor för hovslag.
local function bild(s,n)
	if s.cache[n] then return s.cache[n] end
	local b=s.poser
	local ut={}
	for j=1,#s.ben do
		local k=(n*#s.ben+j-1)*14
		local p=las3(b,k)
		local x,y,z,w=buffer.readi16(b,k+6),buffer.readi16(b,k+8),buffer.readi16(b,k+10),buffer.readi16(b,k+12)
		local l=math.sqrt(x*x+y*y+z*z+w*w)
		assert(l>0)
		ut[j]=CFrame.new(p.X,p.Y,p.Z,x/l,y/l,z/l,w/l)
	end
	s.cache[n]=ut
	return ut
end

local function posera(s,loco,dt)
	local namn=Gangfas.monsterNamn(if loco.fyrsprang then "gallop" else loco.gait,loco.lead,loco.ryggar) or "halt"
	local fas=loco.phase%1
	if loco.airborne then
		-- Använd hastigheten i den faktiska språngbågen. Ingen extra
		-- förflyttning eller dubbelt lyft när fysiken redan lyfter roten.
		local upp=s.rig.humanoid.JumpPower
		local vy=s.rig.root.AssemblyLinearVelocity.Y
		if upp>0 and (vy>0 or s.namn=="sprang" or s.ritt) then
			namn="sprang"
			fas=math.clamp(.5*(1-vy/upp),0,1)
		end
	end
	-- Lokal för ekipaget. Gångfasen står still i halt och ska inte
	-- drivas av vilan. Samma klipp används för ryttare och åskådare.
	if namn=="halt" and math.abs(loco.speed)<.05 and not loco.airborne then
		s.vilotid=((s.vilotid or 0)+dt)%s.data.viloperiod
		namn="vila"
		fas=s.vilotid/s.data.viloperiod
	else
		s.vilotid=0
	end
	local klipp=s.data.klipp[namn]
	local hopp=namn=="sprang"
	local k=fas*(if hopp then klipp.antal-1 else klipp.antal)
	local i=math.floor(k)
	local a=bild(s,klipp.start+i)
	local b=bild(s,klipp.start+(if hopp then math.min(i+1,klipp.antal-1) else (i+1)%klipp.antal))
	if namn~=s.namn then
		-- [ASSUMPTION] Tona från den pose som faktiskt visades, också
		-- vid en avbruten övergång. Behåll klockan för det nya steget.
		s.fran=table.clone(s.nu)
		s.byte=if not s.namn then 1 else 0
		s.tid=if hopp or s.namn=="sprang" then .07
			else math.clamp(.5*klipp.cykel/math.max(math.abs(loco.speed),.3),.15,.45)
		s.namn=namn
	end
	s.byte=math.min(1,s.byte+dt/s.tid)
	local w=s.byte*s.byte*(3-2*s.byte)
	for j,ben in ipairs(s.ben) do
		local cf=a[j]:Lerp(b[j],k-i)
		if w<1 then cf=s.fran[j]:Lerp(cf,w) end
		ben.Transform=cf
		s.nu[j]=cf
	end
end

local function spann(del,a,b,bredd)
	del.Size=Vector3.new(bredd or .023,bredd or .023,(a-b).Magnitude)
	del.CFrame=CFrame.lookAt((a+b)*.5,b)
end

local function visa(s,loco,dt,tygel)
	local rig=s.rig
	local rot=rig.root
	local mark=-rot.Size.Y/2-rig.humanoid.HipHeight
	s.del.CFrame=rot.CFrame*CFrame.new(s.mitt+Vector3.new(0,mark,s.fram))
	posera(s,loco,dt)
	if s.sadelDel then
		local kropp=s.ben[1]
		s.sadelDel.CFrame=s.del.CFrame*kropp.CFrame*kropp.Transform*CFrame.new(s.sadelMitt)
		for _,rem in ipairs(s.lader) do
			spann(rem.del,s.sadelDel.CFrame:PointToWorldSpace(rem.fran),rem.till.WorldPosition,.056)
		end
	end
	-- Läs den NYA huvudposen direkt. Motorn kan uppdatera en bones
	-- TransformedWorldCFrame först efter att bildrutan har ritats.
	local huvud=s.nacke
	local cf=huvud.CFrame*huvud.Transform
	while huvud.Parent~=s.del do
		huvud=huvud.Parent
		cf=huvud.CFrame*huvud.Transform*cf
	end
	cf=s.del.CFrame*cf
	-- Samma väg utanför halsen som i s3RitaRyttareModell på webben.
	local fall=s.data.tygel.ned*M*(1-math.clamp(tygel or 0,0,1))
	for _,r in ipairs(s.tyglar) do
		local a=cf:PointToWorldSpace(r.bett)
		local b=r.hand.WorldPosition
		local p=rot.CFrame:PointToObjectSpace((a+b)*.5)
		local mitt=rot.CFrame:PointToWorldSpace(Vector3.new(r.sida*s.data.tygel.sida*M,p.Y-fall,p.Z))
		spann(r.fram,a,mitt)
		spann(r.bak,mitt,b)
	end
	if not s.visas then
		local visual=assert(rig.model:FindFirstChild("Visual"))
		local nat=assert(visual:FindFirstChild("Nät"))
		local tack=assert(rig.model:FindFirstChild("Tack"))
		local function dolj(d)
			s.dold[d]=d.LocalTransparencyModifier
			d.LocalTransparencyModifier=1
		end
		-- Allt är byggt och poserat innan den gamla formen göms.
		s.grupp.Parent=workspace
		for _,d in ipairs(nat:GetDescendants()) do
			if d:IsA("BasePart") then dolj(d) end
		end
		for _,d in ipairs(tack:GetChildren()) do
			if not d:IsA("BasePart") then continue end
			if d.Name=="Tygel" or d.Name:match("^Träns") or
				(s.sadelDel and (d.Name:match("^Sadel") or d.Name:match("^Underlägg") or d.Name=="Stigläder")) then
				dolj(d)
			end
		end
		s.visas=true
	end
end

local function start(rig,ritt)
	JackVisuell.slut()
	local id=rig.model:GetAttribute("HorseId")
	if not id or rig.model:GetAttribute("EgenModell")~=modellfil or not rig.humanoid
		or rig.model:GetAttribute("VisuellProfil")~="k3" then return end
	local s={rig=rig,ritt=ritt,id=id,laddar=true,dold={},cache={},nu={}}
	aktiv=s
	task.spawn(function()
		local ok,fel=pcall(bygg,s)
		s.laddar=false
		if not ok or not aktuell(s) then
			if aktiv==s then
				aktiv=nil
				warn("[Jack] Behåller ordinarie häst: "..tostring(fel))
			end
			slapp(s)
		end
	end)
end

local function rita(s,loco,dt,tygel)
	if not s or s.laddar then return end
	if not aktuell(s) then JackVisuell.slut(); return end
	local ok,fel=pcall(visa,s,loco,dt,tygel)
	if not ok then
		JackVisuell.slut()
		warn("[Jack] Återställde ordinarie häst: "..tostring(fel))
	end
end

-- Högst ett extra nät. Den egna ritten har alltid företräde. Ett nekat
-- nät provas inte på nytt varje bildruta.
local provad, provadRitt
function JackVisuell.start(rig)
	provad,provadRitt=nil,nil
	start(rig,nil)
end

function JackVisuell.steg(loco,dt,tygel)
	if aktiv and not aktiv.ritt then rita(aktiv,loco,dt,tygel) end
end

function JackVisuell.askadare(hast,loco,dt)
	if aktiv and not aktiv.ritt then return end
	local ritt=hast and hast:GetAttribute("RidSession")
	if aktiv and (aktiv.rig.model~=hast or aktiv.ritt~=ritt or not aktuell(aktiv)) then
		JackVisuell.slut()
		provad,provadRitt=nil,nil
	end
	if not ritt then provad,provadRitt=nil,nil; return end
	if not aktiv and (hast~=provad or ritt~=provadRitt) then
		local hum=hast:FindFirstChildOfClass("Humanoid")
		if not hum or not hast.PrimaryPart or not hast:FindFirstChild("Tack") then return end
		local f=RigAdapter.fasten(hast)
		if not (f.Saddle and f.LeftHandAttachment and f.RightHandAttachment) then return end
		provad,provadRitt=hast,ritt
		start({model=hast,root=hast.PrimaryPart,humanoid=hum,attachments=f},ritt)
	end
	-- Tygelns exakta spänning är lokal hos ryttaren.
	rita(aktiv,loco,dt,nil)
end
return JackVisuell
