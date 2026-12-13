-- Samma export och rörelse som klienten. Stubben flyttar roten på plan mark.
__ReplicatedStorage.UBRFKomplex={__modul=UBRFKomplex}
local b,k,M=UBRFKomplex.banor.paddock,UBRFKomplex.faltspar,Config.STUDS_PER_METRE
-- Faktisk spegling av anläggningen, oberoende av rörelsemodulen.
assert(M==BuildKit.M)
local function plats(x,y)
	return BuildKit.speglaCF(CFrame.new(x*M,3,y*M),UBRFKomplex.djup*M).Position
end
local stats={ Speed=.5, Acceleration=.5, Agility=.5, Endurance=.5, Temperament="Calm", MaxStamina=100 }
for _,rad in ipairs({{"left","RH LH RF LF"},{"right","LH RH LF RF"}}) do
	local m=Gangfas.monster(Gangfas.monsterNamn("gallop",rad[1]))
	local ordning={}
	for _,s in ipairs(Gangfas.slag(m)) do table.insert(ordning,table.concat(s.ben,"+")) end
	assert(table.concat(ordning," ")==rad[2],"fel fotföljd")
	local svav=false
	for i=0,199 do
		local nere=false
		for _,ben in ipairs(Gangfas.BEN) do nere=nere or Gangfas.iStod(m,ben,i/200) end
		svav=svav or not nere
	end
	assert(svav)
end
local function prov(x,rikt,fel)
	local rig=__makeRig()
	rig.model.FindFirstChild=function() return nil end
	local mc=MovementController.new(rig,stats)
	local rc=RiderController.new(rig)
	local sc=SoundController.new(rig,stats)
	local slag=0
	sc._hoof=function() slag+=1 end
	local l,d,dt=mc.loco,1.5,.025
	local function steg(hjalp)
		local y=b.y+(if rikt>0 then d else b.h-d)
		local pos=if fel=="ospeglad" then Vector3.new((b.x+x)*M,3,y*M) else plats(b.x+x,y)
		rig.root.Position=pos
		rig.root.CFrame=CFrame.lookAt(pos,pos+(if hjalp=="snett" then Vector3.new(1,0,0) else Vector3.new(0,0,-rikt)))
		mc:step({forward=0,steer=0,seat=0,rein=0,parad=0,gaitUp=hjalp=="driv",
			gaitDown=hjalp=="broms",jump=false},dt)
		rc:_gangartsSits(l,dt)
		sc:step(l,dt)
		d+=l.speed*dt
	end
	for _=1,3 do
		steg("driv")
		for _=1,59 do steg() end
	end
	assert(l.gait=="canter" and not l.fyrsprang,l.gait)
	if fel=="plats" or fel=="ospeglad" then
		steg("driv")
		assert(not l.faltRedo and not l.faltDrar)
		return
	end
	assert(l.faltRedo and l.lead,"inget erbjudande eller fattning "..tostring(d))
	assert(l.lead==(if (x<b.w/2)==(rikt>0) then "right" else "left"),"fel galoppsida")
	if fel=="trott" then mc:setEnergi(.1) end
	if fel=="tak" then mc:setCeiling("trot") end
	steg("driv")
	if fel=="trott" or fel=="tak" then assert(not l.faltDrar); return end
	for _=1,40 do steg() end
	assert(l.fyrsprang and rc.sits=="light" and l.speed<=k.tempo,tostring(l.speed))
	if fel then
		if fel=="av" then mc:release() else steg(fel) end
		assert(not l.faltDrar and not l.fyrsprang)
		steg()
		assert(not l.faltDrar)
		return
	end
	slag=0
	for _=1,20 do steg() end
	assert(slag==4,"antal slag "..slag)
	for _=1,200 do
		if d>=b.h-6 then break end
		steg()
	end
	assert(d>=b.h-6 and not l.fyrsprang and l.speed<k.byte and rc.sits~="light")
	print("Långsida",x,rikt,l.lead,"tempo före hörnet",l.speed)
end
for _,x in ipairs({3,b.w-3}) do
	for _,rikt in ipairs({-1,1}) do prov(x,rikt) end
end
for _,x in ipairs({0,b.w/2,b.w,UBRFKomplex.banor.uteridbanan.x-b.x}) do prov(x,1,"plats") end
for _,fel in ipairs({"trott","tak","broms","snett","av","ospeglad"}) do prov(3,1,fel) end
local R=UBRFKomplex.ridhus
local inne={gait="canter"}
MovementController._varvOchLedande(inne,plats(R.origo.x+R.bana.x+3,R.origo.y+R.bana.y+8),
	Vector3.new(0,0,-1),"trot")
assert(inne.lead=="right","sidan i det speglade ridhuset")
print("OK fyrsprång, fotföljd, sväv, sits, ljudanrop, avbrott och spärrar")
