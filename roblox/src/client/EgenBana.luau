--!nonstrict
-- Privat träningsbana. Inga RemoteEvents, registrerade hinder eller resultat.
-- Byggdelar i meter längs samma skyltaxlar som webbens banbyggare.
local RS = game:GetService("ReplicatedStorage")
local Plats = require(RS.HorseCore.Ridhusplats)
local Sprak = require(RS.HorseCore.Sprak)
local R = require(RS.UBRFKomplex).ridhus
local T = R.egenTraning
local A = T.matt
local B, L = R.dressyr.w, R.bana.h + R.bana.y - R.dressyr.y
local Egen = {}
local s
local guld = Color3.fromRGB(247,205,116)
local mork = Color3.fromRGB(26,34,38)
local ljus = Color3.fromRGB(249,244,228)
local function text()
	return T[Sprak.eget()] or T.sv
end
local function skylt(id)
	for _,p in ipairs(T.skyltar) do if p.b == id then return p end end
end
local function hinder(d)
	return d.typ ~= "kon" and d.typ ~= "bom"
end
local function antalHinder(delar)
	local antal = 0
	for _,d in ipairs(delar) do if hinder(d) then antal += 1 end end
	return antal
end
local function skapa(klass, parent, props)
	local obj = Instance.new(klass)
	for k, v in pairs(props) do obj[k] = v end
	obj.Parent = parent
	return obj
end
local function ruta(parent, klass, x,y,w,h, farg)
	local obj = skapa(klass,parent,{
		Position=UDim2.fromOffset(x,y), Size=UDim2.fromOffset(w,h),
		BackgroundColor3=farg, BorderSizePixel=0,
	})
	skapa("UICorner",obj,{CornerRadius=UDim.new(0,7)})
	return obj
end
local function etikett(parent, x,y,w,h, str)
	local obj = ruta(parent,"TextLabel",x,y,w,h,mork)
	obj.BackgroundTransparency = 1
	obj.Font = Enum.Font.GothamMedium
	obj.TextSize, obj.TextColor3, obj.TextWrapped = 15, ljus, true
	obj.Text = str
	return obj
end
local function knapp(parent, x,y,w,h, str, vald, fn)
	local obj = ruta(parent,"TextButton",x,y,w,h,if vald then guld else Color3.fromRGB(54,67,70))
	obj.TextColor3 = if vald then mork else ljus
	obj.Font = Enum.Font.GothamMedium
	obj.TextSize, obj.Text, obj.TextWrapped = 14, str, true
	local agare = s
	obj.Activated:Connect(function()
		if s == agare and obj.Parent and s.inne then fn() end
	end)
	return obj
end
local function rensaVarld()
	if s.grupp then s.grupp:Destroy(); s.grupp=nil end
	for part,v in pairs(s.dolda) do
		if part.Parent then part.LocalTransparencyModifier=v end
	end
	table.clear(s.dolda)
end
function Egen.slut()
	if not s then return end
	rensaVarld()
	s.gui:Destroy()
	s=nil
end

-- Kalibrera tecknet mot byggda skyltar. Spegling i BuildKit får inte byta
-- långsida. Ingen gissad koordinat om scenen ännu inte strömmat in.
local function lokalisera(hus)
	if not hus then return end
	local ram = Plats.los(hus)
	if not ram then return end
	for _,part in ipairs(hus:GetChildren()) do
		local id = part:GetAttribute("BokstavId")
		local p = id and skylt(id)
		if p and part:IsA("BasePart") and (p.x==0 or p.x==B) then
			local u = Plats.tillLokal(ram,part.Position).X
			if math.abs(u)>B/4 then return ram, math.sign(u*(p.x-B/2)) end
		end
	end
end
local function punkt(x,h,y)
	return Plats.tillVarld(s.ram,Vector3.new((x-B/2)*s.tecken,h,y))
end
local function bom(a,b,tjock,farg)
	local mitt = (a+b)/2
	local d = tjock*s.ram.studsPerMeter
	return skapa("Part",s.grupp,{
		Anchored=true, CanCollide=false, CanTouch=false, CanQuery=false,
		Color=farg, Material=Enum.Material.SmoothPlastic, Size=Vector3.new(d,d,(a-b).Magnitude),
		CFrame=CFrame.lookAt(mitt,b, if math.abs((b-a).Unit.Y)>0.99 then Vector3.xAxis else Vector3.yAxis),
	})
end
-- Privat ordningshjälp. Ingen poäng, dom eller kommunikation med servern.
local function nastaHinder(loco)
	local h=s.hinder[s.nr]
	if not h then return nil end
	local x,y=s.x-h.x,s.y-h.y
	local c,sn=math.cos(h.rot), math.sin(h.rot)
	local fram,sida=x*c+y*sn,y*c-x*sn
	local fore=s.fore
	if fore and fore.fram<0 and fram>=0 and fore.luft and loco.airborne and not loco.ryggar then
		local andel=-fore.fram/(fram-fore.fram)
		local passage=fore.sida+(sida-fore.sida)*andel
		if math.abs(passage)<A.halvHinder then
			s.nr=s.nr%#s.hinder+1
			s.fore=nil
			return s.hinder[s.nr]
		end
	end
	s.fore={fram=fram,sida=sida,luft=loco.airborne==true}
	return h
end
local function stallFram()
	rensaVarld()
	s.grupp=skapa("Folder",workspace,{Name="Min träningsbana"})
	for _,p in ipairs(s.hus:GetChildren()) do
		if p:IsA("BasePart") and not p.CanCollide and
			(p.Name:match("^Hinderstöd %d+ [VH]$") or p.Name:match("^Hinderbom %d+$") or p.Name:match("^Kon %d+$")) then
			s.dolda[p]=p.LocalTransparencyModifier
			p.LocalTransparencyModifier=1
		end
	end
	s.nr,s.hinder,s.fore=1,{},nil
	local nr=0
	for _,d in ipairs(s.delar) do
		local c,sn=math.cos(d.rot),math.sin(d.rot)
		local function p(t,h,f)
			return punkt(d.x-sn*t+c*(f or 0),h,d.y+c*t+sn*(f or 0))
		end
		if d.typ=="kon" then
			for i=0,3 do
				bom(p(0,i*A.konHojd/4),p(0,(i+1)*A.konHojd/4),0.31-i*0.07,if i==2 then ljus else Color3.fromRGB(235,111,42))
			end
		elseif d.typ=="bom" then
			bom(p(-A.halvBom,A.mark),p(A.halvBom,A.mark),A.bomDiameter,Color3.fromRGB(131,194,225))
		else
			nr+=1
			local k=T.karta
			s.hinder[nr]={x=d.x,y=d.y,b=tostring(nr),rot=d.rot,
				kx=k.kant+d.x*k.skala,ky=k.kant+k.h-d.y*k.skala}
			local stolpe
			local bredd=A.halvHinder
			local stod=d.hojd+A.stodTillagg
			local topp=2*d.hojd-A.kryssFot
			if d.typ=="kryss" then stod=math.max(stod,topp+0.08) end
			for _,f in ipairs(if d.typ=="oxer" then {0,A.oxerDjup} else {0}) do
				for _,k in ipairs({-bredd,bredd}) do
					stolpe=bom(p(k,0,f),p(k,stod,f),0.12,ljus)
				end
				if d.typ=="kryss" then
					for _,k in ipairs({-bredd,bredd}) do bom(p(k,A.kryssFot),p(-k,topp),A.bomDiameter,guld) end
				else
					local h=if f==0 then d.hojd else d.hojd*A.bakre
					if f==0 then bom(p(-bredd,h*A.undre),p(bredd,h*A.undre),A.bomDiameter,ljus) end
					for i=0,4 do
						local sektion=bredd*2/5
						bom(p(-bredd+i*sektion,h,f),p(-bredd+(i+1)*sektion,h,f),A.bomDiameter,
							if i%2==0 then ljus else Color3.fromRGB(55,114,142))
					end
				end
			end
			local flagga=skapa("BillboardGui",stolpe,{Size=UDim2.fromOffset(28,24),StudsOffset=Vector3.new(0,3,0)})
			etikett(flagga,0,0,28,24,tostring(nr)).BackgroundTransparency=0.1
		end
	end
end

local function linje(parent,a,b,farg,bredd)
	local mitt=(a+b)/2
	local obj=ruta(parent,"Frame",mitt.X,mitt.Y,(a-b).Magnitude,bredd,farg)
	obj.AnchorPoint=Vector2.new(0.5,0.5)
	obj.Rotation=math.deg(math.atan2(b.Y-a.Y,b.X-a.X))
	return obj
end
-- Skyltarnas kartläge räknas vid export, även för C på sargen.
-- Bygg de fasta delarna en gång per delsträcka. Bara riktning, linje
-- och ryttare flyttas för varje bildruta.
local function taBortKarta()
	if s.karta then s.karta.ram:Destroy(); s.karta=nil end
end
local function kartpunkt(x,y)
	local k=T.karta
	return Vector2.new(k.kant+x*k.skala,k.kant+k.h-y*k.skala)
end
local function kartlinje(obj,a,b)
	local mitt=(a+b)/2
	obj.Position=UDim2.fromOffset(mitt.X,mitt.Y)
	obj.Size=UDim2.fromOffset((a-b).Magnitude,2)
	obj.Rotation=math.deg(math.atan2(b.Y-a.Y,b.X-a.X))
end
local turkos=Color3.fromRGB(100,239,229)
local function byggKarta(mal)
	local k=T.karta
	local ram=ruta(s.gui,"Frame",0,0,k.w+k.kant*2,k.h+k.kant*2,mork)
	ram.Name="Ridkarta"
	ram.AnchorPoint=Vector2.new(1,0)
	ram.Position=UDim2.new(1,-12,0,66)
	ram.BackgroundTransparency=.07
	local skala=skapa("UIScale",ram,{})
	ruta(ram,"Frame",k.kant,k.kant,k.w,k.h,Color3.fromRGB(118,92,70))
	for _,d in ipairs(s.delar) do
		local q=kartpunkt(d.x,d.y)
		if d.typ=="kon" then
			ruta(ram,"Frame",q.X-3,q.Y-3,6,6,Color3.fromRGB(255,131,58))
		else
			local ax=Vector2.new(math.sin(d.rot),math.cos(d.rot))*7
			linje(ram,q-ax,q+ax,if hinder(d) then Color3.fromRGB(157,203,255) else ljus,3)
		end
	end
	local sedan=skylt(s.ordning[s.index+1])
	local dit=Vector2.new(mal.kx,mal.ky)
	if sedan then
		local nasta=linje(ram,dit,Vector2.new(sedan.kx,sedan.ky),ljus,2)
		nasta.BackgroundTransparency=.4
	end
	local vag
	if mal.rot then
		local a=T.anridning
		local u=Vector2.new(math.cos(mal.rot),-math.sin(mal.rot))
		local v=Vector2.new(-u.Y,u.X)
		linje(ram,dit-u*a.avstand,dit,guld,3).Name="Anridning"
		for _,i in ipairs({-1,1}) do linje(ram,dit,dit-u*a.spets+v*(i*a.vinge),guld,3) end
	else
		vag=linje(ram,dit,dit,guld,2)
		ruta(ram,"Frame",dit.X-4,dit.Y-4,8,8,guld)
	end
	for _,p in ipairs(T.skyltar) do
		if p==sedan then
			ruta(ram,"Frame",p.tx-10,p.ty-10,20,20,ljus)
			ruta(ram,"Frame",p.tx-9,p.ty-9,18,18,mork)
		end
		local bok=etikett(ram,p.tx-11,p.ty-11,22,22,p.b)
		bok.Name="Skylt"..p.b
		bok.Font=Enum.Font.GothamBold
		if p~=mal and p~=sedan then bok.TextColor3=Color3.fromRGB(171,189,182) end
		if p==mal then
			bok.BackgroundColor3=guld
			bok.BackgroundTransparency=0
			bok.TextColor3=mork
		end
	end
	local jag=ruta(ram,"Frame",0,0,12,12,mork)
	jag.Name="Ryttare"
	jag.AnchorPoint=Vector2.new(.5,.5)
	local rikt=ruta(jag,"Frame",6,4,11,4,turkos)
	ruta(jag,"Frame",2,2,8,8,turkos)
	s.karta={ram=ram,skala=skala,mal=mal,dit=dit,vag=vag,jag=jag,rikt=rikt}
end
local function visaKarta(mal,fram)
	if not s.visaKarta or not mal then taBortKarta(); return end
	if not s.karta or s.karta.mal~=mal then taBortKarta(); byggKarta(mal) end
	local k=s.karta
	local vy=s.gui.AbsoluteSize
	k.skala.Scale=math.clamp(vy.Y*.46/(T.karta.h+2*T.karta.kant),.45,1)
	local p=kartpunkt(s.x,s.y)
	k.jag.Position=UDim2.fromOffset(p.X,p.Y)
	k.rikt.Visible=fram~=nil
	if fram then
		k.jag.Rotation=math.deg(math.atan2(-fram:Dot(s.ram.motC),fram:Dot(s.ram.tvars)*s.tecken))
	end
	if k.vag then kartlinje(k.vag,p,k.dit) end
end
local function vid(p)
	return Vector2.new(s.x-p.x,s.y-p.y).Magnitude<=T.radie
end

local rita
local function stang()
	if s.editor then s.editor:Destroy(); s.editor=nil end
	s.signatur=nil
end
local function oppna()
	if not s.halt or s.editor then return end
	s.fore=nil
	s.pil.Visible=false
	taBortKarta()
	s.utkast={}
	for i,d in ipairs(s.delar) do s.utkast[i]=table.clone(d) end
	s.vag=table.clone(s.ordning)
	s.val={sits=s.sits or "auto",fattning=s.fattning or "auto"}
	s.typ=T.typer[1]
	s.vald=nil
	s.editor=ruta(s.gui,"Frame",0,0,560,530,mork)
	s.editor.Active=true
	s.editor.AnchorPoint=Vector2.new(0.5,0.5)
	s.editor.Position=UDim2.fromScale(0.5,0.5)
	s.skala=skapa("UIScale",s.editor,{})
	rita()
end
rita=function()
	local e,t=s.editor,text()
	if s.innevy then s.innevy:Destroy() end
	local v=skapa("Frame",e,{Size=UDim2.fromScale(1,1),BackgroundTransparency=1})
	s.innevy=v
	etikett(v,12,8,140,28,t.rubrik).TextColor3=guld
	local h=426
	local w=h*B/L
	local yta=ruta(v,"TextButton",18,38,w,h,Color3.fromRGB(118,91,66))
	yta.AutoButtonColor=false
	yta.Text=""
	local function xy(p)
		return Vector2.new(math.clamp(p.x/B*w,9,w-9), math.clamp((1-p.y/L)*h,9,h-9))
	end
	local fore
	for _,id in ipairs(s.vag) do
		local q=xy(skylt(id))
		if fore then linje(yta,fore,q,guld,2) end
		fore=q
	end
	for _,p in ipairs(T.skyltar) do
		local q=xy(p)
		local bok=etikett(yta,q.X-9,q.Y-9,18,18,p.b)
		bok.BackgroundTransparency=0.12
		bok.TextColor3=if table.find(s.vag,p.b) then guld else ljus
	end
	local nr=0
	for i,d in ipairs(s.utkast) do
		local q=xy(d)
		local ax=Vector2.new(-math.sin(d.rot),-math.cos(d.rot))*(if d.typ=="kon" then 3 else 11)
		linje(yta,q-ax,q+ax,if s.vald==i then guld elseif d.typ=="kon" then Color3.fromRGB(245,113,51) else ljus,5)
		if hinder(d) then
			nr+=1
			local u=Vector2.new(math.cos(d.rot),-math.sin(d.rot))
			local start=q-u*T.anridning.avstand
			linje(yta,start,q,guld,2)
			etikett(yta,start.X-9,start.Y-8,18,16,tostring(nr)).BackgroundTransparency=0.1
		end
	end
	yta.Activated:Connect(function(input)
		if not s or s.innevy~=v or not s.halt then return end
		local frac=(Vector2.new(input.Position.X,input.Position.Y)-yta.AbsolutePosition)/yta.AbsoluteSize
		local x,y=frac.X*B,(1-frac.Y)*L
		local ix, dist=nil,1.6
		for i,d in ipairs(s.utkast) do
			local a=Vector2.new(x-d.x,y-d.y).Magnitude
			if a<dist then ix,dist=i,a end
		end
		if ix then
			s.vald=if ix==s.vald then nil else ix
		else
			local d=s.vald and s.utkast[s.vald]
			if not d then
				d={typ=s.typ,rot=math.pi/2,hojd=A.startHojd}
				if #s.utkast>=T.maxDelar or (hinder(d) and antalHinder(s.utkast)>=T.maxHinder) then return end
				table.insert(s.utkast,d)
			end
			local kant=if d.typ=="kon" then A.konKant else A.kant
			d.x=math.clamp(x,kant,B-kant)
			d.y=math.clamp(y,kant,L-kant)
			s.vald=nil
		end
		rita()
	end)
	etikett(v,166,8,378,26,t.ordning.."  ·  "..#s.vag.."/"..T.maxMal).TextColor3=guld
	for i,p in ipairs(T.skyltar) do
		knapp(v,168+(i-1)%6*63,38+math.floor((i-1)/6)*42,57,38,p.b,s.vag[#s.vag]==p.b,function()
			if #s.vag<T.maxMal and s.vag[#s.vag]~=p.b then table.insert(s.vag,p.b); rita() end
		end)
	end
	etikett(v,168,122,372,56,if #s.vag==0 then t.valj else table.concat(s.vag," → "))
	knapp(v,168,182,183,36,t.angra,false,function() table.remove(s.vag); rita() end)
	knapp(v,357,182,183,36,t.rensa,false,function() table.clear(s.vag); rita() end)
	for i,typ in ipairs(T.typer) do
		knapp(v,168+(i-1)%3*126,232+math.floor((i-1)/3)*41,120,37,t[typ],not s.vald and s.typ==typ,function()
			s.typ=typ; s.vald=nil; rita()
		end)
	end
	knapp(v,420,273,120,37,t.rensa,false,function() s.utkast={}; s.vald=nil; rita() end)
	local d=s.vald and s.utkast[s.vald]
	local tips=if Sprak.eget()=="en" then "Tap to place. Select an item and tap a new spot to move it." else "Tryck på banan. Välj en del och tryck igen för att flytta den."
	etikett(v,168,315,372,50,if d then t[d.typ]..(if hinder(d) then string.format(" · %.2f m",d.hojd) else "") else tips)
	knapp(v,168,368,90,38,t.vrid,false,function() if d then d.rot+=math.pi/4; rita() end end)
	knapp(v,262,368,90,38,t.lagre,false,function() if d then d.hojd=math.max(T.minHojd,d.hojd-0.1); rita() end end)
	knapp(v,356,368,90,38,t.hogre,false,function() if d then d.hojd=math.min(T.maxHojd,d.hojd+0.1); rita() end end)
	knapp(v,450,368,90,38,t.bort,false,function() if d then table.remove(s.utkast,s.vald); s.vald=nil; rita() end end)
	for i,k in ipairs({"sits","fattning"}) do
		local rad=T[k.."Val"]
		knapp(v,168+(i-1)*189,414,183,38,t[k].." · "..t[s.val[k]],false,function()
			s.val[k]=rad[(table.find(rad,s.val[k]) or 0)%#rad+1]
			rita()
		end)
	end
	knapp(v,168,470,183,42,t.stang,false,stang)
	knapp(v,357,470,183,42,t.start,true,function()
		if not s.halt then return end
		s.delar,s.ordning,s.index=s.utkast,s.vag,1
		s.visaKarta,s.lamna=false,false
		s.sits,s.fattning=s.val.sits,s.val.fattning
		stang()
		stallFram()
	end)
end

local function avsluta()
	rensaVarld()
	s.delar,s.ordning,s.index={},{},1
	s.hinder,s.nr,s.fore={},1,nil
	taBortKarta()
	s.visaKarta,s.lamna=false,false
	s.pil.Visible=false
	s.utanPil=false
	s.sits,s.fattning=nil,nil
	s.signatur=nil
end

function Egen.start(hus,spelare)
	Egen.slut()
	local pg=spelare:FindFirstChildOfClass("PlayerGui")
	if not pg then return end
	s={hus=hus,dolda={},delar={},ordning={},index=1,tid=0,hinder={},nr=1}
	s.gui=skapa("ScreenGui",pg,{Name="EgenBana",ResetOnSpawn=false,DisplayOrder=12,ZIndexBehavior=Enum.ZIndexBehavior.Sibling})
	s.pil=etikett(s.gui,0,0,62,34,"")
	s.pil.AnchorPoint=Vector2.new(0.5,1)
	s.pil.BackgroundTransparency=0.05
	s.pil.TextColor3=guld
	s.pil.TextSize=19
	s.pil.Visible=false
	s.rad=ruta(s.gui,"Frame",0,10,326,46,mork)
	s.rad.AnchorPoint=Vector2.new(0.5,0)
	s.rad.Position=UDim2.new(0.5,0,0,10)
	s.rad.Visible=false
	s.radSkala=skapa("UIScale",s.rad,{})
end
-- Läs bara det bekräftade valet, aldrig ett öppet utkast.
function Egen.val()
	if s and s.inne and s.grupp then return s.sits,s.fattning end
	return nil,nil
end
function Egen.hoppRelevant()
	return s~=nil and s.inne==true and s.grupp~=nil and not s.editor and antalHinder(s.delar)>0
end
function Egen.aktiv()
	return s~=nil and s.inne==true and (s.grupp~=nil or s.editor~=nil)
end
function Egen.panel(extra)
	if not Egen.aktiv() or (extra and extra.ersatt) then return extra end
	local t=text()
	local tips=if s.lamna then string.gsub(t.tillbaka,"{b}",s.ordning[1])
		elseif #s.ordning==0 and #s.hinder>0 then t.hopptips
		elseif #s.ordning==0 then t.delTips
		elseif s.index>#s.ordning then t.klartTips
		elseif s.visaKarta then t.karttips..(if s.ordning[s.index+1] then " "..t.sedan else "")
		else t.tips
	return {ersatt=true, text=tips, ovning="", vantar=false, egenVag=(#s.ordning>0 or #s.hinder>0) and not s.lamna,
		knappar=if extra then extra.kompakt or extra.knappar or {} else {}}
end
-- Utgå från kameran så att även den som rider med sidovy kan hitta målet.
local function visaMal(mal)
	if not mal or s.utanPil then return end
	local cam,vy=workspace.CurrentCamera,s.gui.AbsoluteSize
	if not cam or not vy or vy.X<=0 or vy.Y<=0 then return end
	local v=T.visare
	local p=punkt(mal.x,v.hojd,mal.y)
	local pix=cam:WorldToScreenPoint(p)
	local x,y=pix.X/vy.X,math.clamp(pix.Y/vy.Y,v.tak,if antalHinder(s.delar)>0 then v.hinder else v.botten)
	local str=mal.b
	if pix.Z<=0 then
		x,y=0.5,v.tak
		str=if cam.CFrame:PointToObjectSpace(p).X<0 then "↶ "..str else str.." ↷"
	elseif x<v.kant then
		x,y,str=v.kant,v.tak,"← "..str
	elseif x>1-v.kant then
		x,y,str=1-v.kant,v.tak,str.." →"
	end
	if s.karta then
		local k=T.karta
		local zoom=s.karta.skala.Scale
		if vy.Y*y-34<66+(k.h+2*k.kant)*zoom then
			x=math.min(x,1-((k.w+2*k.kant)*zoom+48)/vy.X)
		end
	end
	s.pil.Position=UDim2.fromScale(x,y)
	s.pil.Size=UDim2.fromOffset(if str==mal.b then 36 else 62,34)
	s.pil.Text=str
	s.pil.Visible=true
end
function Egen.steg(dt,pos,loco,blockerad,fram)
	if not s then return end
	s.pil.Visible=false
	s.tid-=dt
	if s.tid<=0 then
		local stad=workspace:FindFirstChild("Anläggning")
		local hus=stad and stad:FindFirstChild("UBRF")
		local ram,tecken=lokalisera(hus)
		if s.grupp and (hus~=s.hus or tecken~=s.tecken or not ram
			or (ram.origo-s.ram.origo).Magnitude>0 or (ram.motC-s.ram.motC).Magnitude>0) then avsluta() end
		s.ram,s.tecken,s.hus=ram,tecken,hus
		s.tid=1
	end
	s.inne=not blockerad and s.ram and Plats.inom(s.ram,"bana",pos)
	if not s.inne then
		if s.editor then stang() end
		if s.grupp then avsluta() end
		s.rad.Visible=false
		return
	end
	s.halt=loco.gait=="halt" and not loco.ryggar and math.abs(loco.speed)<0.25
	if s.editor and not s.halt then stang() end
	if s.editor then
		local vy=s.gui.AbsoluteSize
		s.skala.Scale=math.clamp(math.min((vy.X-12)/560,(vy.Y-12)/530),0.25,1)
		s.rad.Visible=false
		return
	end
	local mal=skylt(s.ordning[s.index])
	if #s.ordning>0 or #s.hinder>0 then
		local p=Plats.tillLokal(s.ram,pos)
		s.x,s.y=p.X*s.tecken+B/2,p.Z
		if mal and not vid(mal) then s.lamna=false
		elseif mal and not s.lamna then s.index+=1 end
	end
	mal=if #s.ordning>0 then skylt(s.ordning[s.index]) else nastaHinder(loco)
	visaKarta(mal,fram)
	visaMal(mal)
	local bredd=if mal then 392 elseif s.grupp then 326 else 128
	local vy=s.gui.AbsoluteSize
	if vy and vy.X>0 then s.radSkala.Scale=math.clamp((vy.X-12)/bredd,.6,1) end
	s.rad.Visible=s.halt or s.grupp~=nil
	local sig=table.concat({Sprak.eget(), tostring(s.halt), tostring(s.index), tostring(s.nr), tostring(s.grupp~=nil)},":")
	if sig==s.signatur then return end
	s.signatur=sig
	for _,barn in ipairs(s.rad:GetChildren()) do if barn.ClassName~="UICorner" and barn~=s.radSkala then barn:Destroy() end end
	local t=text()
	if not s.grupp then
		s.rad.Size=UDim2.fromOffset(128,46)
		knapp(s.rad,4,4,120,38,t.rubrik,true,oppna)
		return
	end
	s.rad.Size=UDim2.fromOffset(bredd,46)
	if mal then
		local namn=if mal.rot then t.hinder.." "..s.nr.."/"..#s.hinder
			else t.nasta.." "..s.ordning[s.index].."  "..s.index.."/"..#s.ordning
		knapp(s.rad,3,3,122,40,namn,
			not s.utanPil,function() s.utanPil=not s.utanPil; s.signatur=nil end)
		local karta=knapp(s.rad,326,3,62,40,t.karta,false,function() s.visaKarta=not s.visaKarta; s.signatur=nil end)
		if s.visaKarta then karta.BackgroundColor3=Color3.fromRGB(40,84,75) end
	elseif #s.ordning>0 then
		knapp(s.rad,4,4,119,38,t.klart.." ↻",true,function()
			if s.index<=#s.ordning then return end
			s.lamna=vid(skylt(s.ordning[1]))
			s.index=1
		end)
	else
		etikett(s.rad,3,3,122,40,#s.delar.." "..t.del)
	end
	if s.halt then knapp(s.rad,128,4,88,38,t.rubrik,false,oppna)
	else etikett(s.rad,128,3,88,40,t.halt).TextSize=12 end
	knapp(s.rad,220,4,102,38,t.slut,false,avsluta)
end
return Egen
