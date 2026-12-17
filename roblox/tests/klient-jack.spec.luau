--!nonstrict
-- Isolerad klient. Granskar det riktiga anropsflödet, inte Roblox-rendering.
-- Verktyget jack-overforing-test.mjs jämför ledvärdena mot webbens modell.
local function ny(klass,namn,parent)
	local d=Instance.new(klass)
	d.Name=namn
	d.Parent=parent
	return d
end
local hast=ny("Model","Provhäst",workspace)
hast:SetAttribute("VisuellProfil","k3")
local root=ny("Part","HumanoidRootPart",hast)
root.Size=Vector3.new(2,2,4)
root.CFrame=CFrame.new(0,3,0)
local nat=ny("Model","Nät",ny("Folder","Visual",hast))
local kropp=ny("Part","UpperBody",nat)
local tack=ny("Folder","Tack",hast)
local sadel=ny("Part","Sadel",tack)
local trans=ny("Part","Träns",tack)
kropp.LocalTransparencyModifier=.15
trans.LocalTransparencyModifier=.2
sadel.LocalTransparencyModifier=.3
local rig={model=hast,root=root,humanoid={HipHeight=2,JumpPower=40},
	attachments={Saddle={WorldPosition=Vector3.new(0,4,0)},
	LeftHandAttachment={WorldPosition=Vector3.new(-.5,5,-1)},
	RightHandAttachment={WorldPosition=Vector3.new(.5,5,-1)}}}
local vy="Blackrock Jack · lokal ritt"
local function aterstalld()
	assert(kropp.LocalTransparencyModifier==.15 and trans.LocalTransparencyModifier==.2)
	assert(sadel.LocalTransparencyModifier==.3 and not workspace:FindFirstChild(vy))
end

-- Läs exportens exakta byte med en fristående avkodare.
local alfabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
local varde={}
for i=1,64 do varde[alfabet:byte(i)]=i-1 end
__services.EncodingService={Base64Decode=function(_,buf)
	local s=buffer.tostring(buf):gsub("=+$","")
	local ut=buffer.create(math.floor(#s*6/8))
	local tal,n,i=0,0,0
	for k=1,#s do
		tal=tal*64+varde[s:byte(k)]
		n+=6
		if n>=8 then
			n-=8
			buffer.writeu8(ut,i,math.floor(tal/2^n))
			tal%=2^n
			i+=1
		end
	end
	return ut
end}
Content={fromObject=function(nat) return nat end}
local mode="ok"
local antal,natNu,del=0,nil,nil
local tillSadel=false
local sadelNu=nil
local function skapa()
	antal+=1
	local liten=tillSadel
	tillSadel=false
	if liten and mode=="sadelminne" then return nil end
	if mode=="minne" then return nil end
	if mode=="nekad" then error("saknar API") end
	local n={b=0,v=0,t=0,c=0,no=0,y=0,f=0}
	if liten then sadelNu=n else natNu=n end
	function n:AddBone(x)
		assert(x.Virtual==false and (self.b==0 or x.ParentId<=self.b))
		self.b+=1; return self.b
	end
	function n:AddVertex(p)
		assert(p.Magnitude<10)
		self.v+=1; return self.v
	end
	function n:AddColor(c,a) self.c+=1; assert(a==1); return self.c end
	function n:AddNormal(norm) self.no+=1; return self.no end
	function n:SetVertexBones(id,l)
		assert(#l>=1 and #l<=4 and id==self.v)
		for _,i in ipairs(l) do assert(i>=1 and i<=self.b) end
		self.len=#l
	end
	function n:SetVertexBoneWeights(id,w)
		local sum=0
		for _,v in ipairs(w) do sum+=v end
		assert(#w==self.len and math.abs(sum-1)<1e-6 and id==self.v)
	end
	function n:AddTriangle(a,b,c)
		assert(math.min(a,b,c)>0 and math.max(a,b,c)<=self.v and a~=b and a~=c and b~=c)
		self.t+=1; return self.t
	end
	function n:SetFaceColors(t,c) assert(t==self.t and #c==3); self.f+=1 end
	function n:SetFaceNormals(t,l) assert(t==self.t and #l==3); self.y+=1 end
	function n:Destroy() assert(not self.borta); self.borta=true end
	return n
end
__services.AssetService={CreateEditableMesh=skapa,CreateMeshPartAsync=function(_,n)
	if n==sadelNu then
		assert(n.b==0 and n.v==JackSadel.horn and n.t==JackSadel.ytor and n.no==n.v and n.f==n.t and n.y==n.t)
		if mode=="avbrytSadel" then JackVisuell.slut() end
		return Instance.new("MeshPart")
	end
	tillSadel=rig.attachments.LeftStirrupAttachment~=nil
	assert(n.b==24 and n.v==9771+485 and n.t==19262+688 and n.t<20000 and n.no==n.v and n.f==n.t and n.y==n.t)
	del=Instance.new("MeshPart")
	del.HasSkinnedMesh=mode~="stel"
	return del
end}

hast:SetAttribute("HorseId","annan")
JackVisuell.start(rig)
assert(antal==0)
hast:SetAttribute("HorseId","blackrock_jack")
JackVisuell.start(rig)
assert(antal==0)
hast:SetAttribute("EgenModell","okand.glb")
JackVisuell.start(rig)
assert(antal==0)
hast:SetAttribute("EgenModell","jack.glb")
for _,id in ipairs({"nekad","minne","stel"}) do
	mode=id
	JackVisuell.start(rig)
	aterstalld()
end
assert(antal==3 and natNu.borta)
mode="ok"
__schemaPa(true)
JackVisuell.start(rig)
__schemaSteg()
local avbruten=natNu
assert(not avbruten.borta and avbruten.v>0 and avbruten.t==0)
JackVisuell.slut()
JackVisuell.start(rig)
__schemaTomKo(100)
__schemaPa(false)
assert(avbruten.borta and not natNu.borta)
aterstalld()

-- Stubbens CFrame tappar kvaternioner. Bevara dem för jämförelsen och
-- interpolera kortaste bågen mellan närliggande nycklar i provet.
local cf=CFrame.new
local function utvidga(x,y,z,a,b,c,d)
	local f=cf(x,y,z)
	if not d then return f end
	f.q={a,b,c,d}
	function f:Lerp(g,t)
		local v=self.Position:Lerp(g.Position,t)
		local p,q=self.q,g.q
		local dot=0
		for i=1,4 do dot+=p[i]*q[i] end
		local vinkel=math.acos(math.min(1,math.abs(dot)))
		local l,r=1-t,t
		if vinkel>1e-6 then
			l=math.sin(vinkel*(1-t))/math.sin(vinkel)
			r=math.sin(vinkel*t)/math.sin(vinkel)
		end
		if dot<0 then r=-r end
		local s={}
		for i=1,4 do s[i]=l*p[i]+r*q[i] end
		return utvidga(v.X,v.Y,v.Z,table.unpack(s))
	end
	return f
end
CFrame.new=utvidga
local loco={gait="halt",phase=0,speed=0}
JackVisuell.steg(loco,1/60)
assert(workspace:FindFirstChild(vy) and del.Parent and not del.CanCollide and not del.CanQuery and not del.CanTouch)
assert(kropp.LocalTransparencyModifier==1 and trans.LocalTransparencyModifier==1 and sadel.LocalTransparencyModifier==.3)
-- Två sammanhängande tyglar. Mät delarnas faktiska ändar efter att
-- båda händerna flyttats och kontrollera att mitten lyfts vid tygeltag.
local function tyglar(drag)
	JackVisuell.steg(loco,1/60,drag)
	local delar={}
	for _,d in ipairs(del.Parent:GetChildren()) do
		assert(d.Name~="Träns","dubbelt träns")
		if d.Name=="Tygel" then
			local v=d.CFrame.LookVector*(d.Size.Z*.5)
			table.insert(delar,{d.CFrame.Position-v,d.CFrame.Position+v})
		end
	end
	assert(#delar==4)
	for _,sida in ipairs({-1,1}) do
		local hand=if sida<0 then rig.attachments.LeftHandAttachment else rig.attachments.RightHandAttachment
		local hittad=false
		for _,bak in ipairs(delar) do
			if (bak[2]-hand.WorldPosition).Magnitude>.0001 then continue end
			for _,fram in ipairs(delar) do
				if (fram[2]-bak[1]).Magnitude>.0001 then continue end
				local mitt=fram[2]
				local fall=((fram[1]+bak[2])*.5).Y-mitt.Y
				assert(fram[1].X*sida>0 and mitt.X*sida>math.abs(fram[1].X))
				assert(math.abs(fall-JackSteg.tygel.ned*Config.STUDS_PER_METRE*(1-drag))<.0001)
				hittad=true
			end
		end
		assert(hittad,"saknar sammanhängande tygel till rätt hand")
	end
end
tyglar(0)
rig.attachments.LeftHandAttachment.WorldPosition=Vector3.new(-.38,4.7,-1.2)
rig.attachments.RightHandAttachment.WorldPosition=Vector3.new(.45,4.9,-1.3)
tyglar(.8)
local ben={}
for i,l in ipairs(JackSteg.leder) do
	local b=assert(del:FindFirstChild(l[1],true))
	assert(b.Parent==(ben[l[2]] or del))
	ben[i]=b
end
-- Halsen rör sig i vila, men inte under en kort halt eller direkt
-- efter en skritt. Läs den faktiskt visade ledens rotation.
local function hals()
	return ben[2].Transform.q[1]
end
local grund=hals()
JackVisuell.steg(loco,2)
assert(math.abs(hals()-grund)<.001)
for i=1,10 do JackVisuell.steg(loco,1) end
assert(math.abs(hals()-grund)>.005,"fryst hals i lång halt")
JackVisuell.steg({gait="walk",phase=.25,speed=1},.6)
JackVisuell.steg(loco,.6)
assert(math.abs(hals()-grund)<.001,"vilotiden följde med nästa halt")
local topp={}
local skriv=...=="--spar"
for _,rad in ipairs({{"halt","halt"},{"skritt","walk"},{"trav","trot"},{"galopp_hoger","canter","right"},
	{"galopp_vanster","canter","left"},{"fyrsprang_hoger","canter","right"},
	{"fyrsprang_vanster","canter","left"},{"rygga","halt"},{"sprang","canter","left"}}) do
	local namn=rad[1]
	loco.fyrsprang=namn:match("^fyrsprang")~=nil
	loco.gait,loco.lead,loco.ryggar,loco.airborne=rad[2],rad[3],namn=="rygga",namn=="sprang"
	loco.speed=if namn=="halt" then 0 else 3
	local n=JackSteg.klipp[namn].antal
	local steg=if namn=="sprang" then 2*(n-1) else 2*n
	for j=0,steg do
		loco.phase=j/steg
		root.AssemblyLinearVelocity=Vector3.new(0,40*(1-2*loco.phase),0)
		JackVisuell.steg(loco,if j==0 then .5 else 1/60)
		local ut={"POSE",namn,tostring(loco.phase),tostring(JackSteg.klipp[namn].cykel)}
		for _,b in ipairs(ben) do
			local f=b.Transform
			assert(f and f.q and f.Position.Magnitude<3)
			if skriv then
				local p=f.Position/Config.STUDS_PER_METRE
				table.insert(ut,table.concat({p.X,p.Y,p.Z,table.unpack(f.q)},","))
			end
		end
		if namn=="sprang" and j==steg/2 then
			for i,b in ipairs(ben) do topp[i]=b.Transform end
		end
		if skriv then print(table.concat(ut," ")) end
	end
end
CFrame.new=cf
JackVisuell.slut()
aterstalld()
assert(natNu.borta)
JackVisuell.start(rig)
JackVisuell.steg(loco,.01)
assert(workspace:FindFirstChild(vy))
hast:SetAttribute("HorseId","annan")
JackVisuell.steg(loco,.01)
aterstalld()
assert(natNu.borta)
-- Den gamla sadeln ska vara kvar tills den nya finns i sin helhet.
hast:SetAttribute("HorseId","blackrock_jack")
local bygel=ny("Part","Stigbygel",tack)
local lader=ny("Part","Stigläder",tack)
local filt=ny("Part","Underläggets flik",tack)
bygel.LocalTransparencyModifier=.1
lader.LocalTransparencyModifier=.4
filt.LocalTransparencyModifier=.25
rig.attachments.LeftStirrupAttachment={WorldPosition=Vector3.new(-.95,3.5,0)}
rig.attachments.RightStirrupAttachment={WorldPosition=Vector3.new(.95,3.5,0)}
for _,prov in ipairs({"sadelminne","avbrytSadel","ok"}) do
	mode=prov
	JackVisuell.start(rig)
	JackVisuell.steg(loco,.02)
	local grupp=workspace:FindFirstChild(vy)
	if mode=="avbrytSadel" then
		assert(not grupp and sadelNu.borta and natNu.borta)
	elseif mode=="sadelminne" then
		assert(grupp and not grupp:FindFirstChild("Jacks sadel"))
		assert(kropp.LocalTransparencyModifier==1 and sadel.LocalTransparencyModifier==.3)
	else
		local nySadel=assert(grupp:FindFirstChild("Jacks sadel"))
		assert(nySadel.Anchored and not nySadel.CanCollide and not nySadel.CanQuery)
		assert(sadel.LocalTransparencyModifier==1 and filt.LocalTransparencyModifier==1)
		assert(lader.LocalTransparencyModifier==1 and bygel.LocalTransparencyModifier==.1)
		local fore=nySadel.CFrame.Position
		root.CFrame=CFrame.new(2,3,0)
		JackVisuell.steg(loco,0)
		assert(math.abs(nySadel.CFrame.Position.X-fore.X-2)<.0001)
	end
	JackVisuell.slut()
	aterstalld()
	assert(natNu.borta and (not sadelNu or sadelNu.borta))
	assert(lader.LocalTransparencyModifier==.4 and filt.LocalTransparencyModifier==.25)
end
print("OK · modell, utrustning, rörelse, minne, nekad åtkomst, avbrott, ny ritt och hästbyte")

-- Åskådaren kör HastGangs vanliga väg utan egen matning.
CFrame.new=utvidga
__ReplicatedStorage.UBRFKomplex={__modul=UBRFKomplex}
hast.PrimaryPart=root
local hum=ny("Humanoid","Humanoid",hast)
hum.JumpPower=40
hum.HipHeight=2
local tillstand=Enum.HumanoidStateType.Running
function hum:GetState() return tillstand end
for namn,f in pairs(rig.attachments) do
	local a=ny("Attachment",namn,root)
	a.Position=f.WorldPosition
end
local b=UBRFKomplex.banor.paddock
local function bild(y,vy,langt)
	local p=Vector3.new((b.x+3)*3,3,(UBRFKomplex.djup-b.y-y)*3)
	root.CFrame=CFrame.lookAt(p,p+Vector3.new(0,0,-1))
	root.AssemblyLinearVelocity=Vector3.new(0,vy or 0,-24)
	HastGang._steg(.025,p+Vector3.new(if langt then 300 else 5,0,0))
	return HastGang._tillstand(hast)
end
hast:SetAttribute("RidSession","A")
hast:SetAttribute("RidVersion",7)
hast:SetAttribute("Gait","canter")
hast:SetAttribute("Ridstil",Gangfas.stilmarke("A",7,"left",true))
HastGang._satHastar({hast})
local obs
for i=0,45 do obs=bild(4+i*.2) end
assert(obs and obs.monster=="fyrsprang_vanster",obs and obs.monster)
assert(workspace:FindFirstChild(vy) and kropp.LocalTransparencyModifier==1,"ingen åskådarvy")
assert(workspace:FindFirstChild(vy):FindFirstChild("Jacks sadel"))
assert(not hum:FindFirstChildOfClass("Animator"),"åskådaren får inte ändra ridriggen")
local kopia=natNu
assert(bild(28).monster=="galopp_vanster","sen replikering vid hörn")
hast:SetAttribute("RidVersion",8)
assert(bild(28.1).monster=="galopp_hoger","gammal fattning efter nytt gångartsbyte")
hast:SetAttribute("Ridstil",Gangfas.stilmarke("A",8,"left",false))
assert(bild(28.2).monster=="galopp_vanster")
tillstand=Enum.HumanoidStateType.Jumping
assert(bild(28.3,25).luft)
tillstand=Enum.HumanoidStateType.Freefall
for i=1,3 do assert(bild(28.3+i*.02,25-i*7).luft) end
assert(bild(28.38,0).luft)
-- På hoppets högsta punkt ska alla leder ha ryttarens språngpose.
for i,led in ipairs(JackSteg.leder) do
	local f=del:FindFirstChild(led[1],true).Transform
	assert((f.Position-topp[i].Position).Magnitude<.0001)
	for j=1,4 do assert(math.abs(f.q[j]-topp[i].q[j])<.0001,led[1]) end
end
assert(bild(28.4,-12).luft)
tillstand=Enum.HumanoidStateType.Running
assert(not bild(28.5).luft)
hast:SetAttribute("RidSession","B")
assert(bild(28.6).monster=="galopp_hoger")
assert(kopia.borta and natNu~=kopia and not natNu.borta,"gammal ritt kvar")
bild(28.7,0,true)
aterstalld()
mode="minne"
local n=antal
for _=1,10 do bild(28.8) end
assert(antal==n+1,"upprepade nätförsök")
aterstalld()
mode="ok"
hast:SetAttribute("RidSession","C")
bild(28.9)
assert(workspace:FindFirstChild(vy))
hast:SetAttribute("RidSession",nil)
bild(29)
aterstalld()
assert(natNu.borta)
-- Avsittning när nätet bara hunnit byggas delvis.
__schemaPa(true)
hast:SetAttribute("RidSession","D")
bild(29.1)
__schemaSteg()
local laddas=natNu
assert(not laddas.borta and laddas.t==0)
hast:SetAttribute("RidSession",nil)
bild(29.2)
__schemaTomKo(100)
__schemaPa(false)
assert(laddas.borta)
aterstalld()
CFrame.new=cf
print("OK · åskådarens nät, sadel, fattning, fyrsprång, hörn, hopp, byte, avstånd och minnesbrist")
