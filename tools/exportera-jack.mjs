/* En enda modell. De genererade modulerna innehåller bara data, aldrig
   kod att exekvera från en sträng. Inga asset-id:n eller nätanrop.
   Kör node tools/exportera-jack.mjs [--kontrollera]. */
import assert from "node:assert/strict";
import fs from "node:fs";
import {m,trans,tygel,C,V,skala,sadel,sadelNat,bygel,tillRoblox,pos,falt,viloperiod} from "./jack-rorelse.mjs";
const url=f=>new URL("../roblox/src/"+f,import.meta.url);
const las=f=>fs.readFileSync(url(f),"utf8");
const kontroll=process.argv.includes("--kontrollera");
function skriv(namn,s){
  const fil="client/"+namn+".luau";
  const text="-- GENERERAD ur assets/modeller/jack.glb och src/scen3d.js med tools/exportera-jack.mjs\nreturn "+s+"\n";
  assert.ok(text.length<180000,fil);
  if(kontroll)assert.equal(las(fil)===text,true,"Kör om exporten för "+fil);
  else fs.writeFileSync(url(fil),text);
  console.log(namn,text.length);
}
const b64=b=>'"'+b.toString("base64")+'"';
const vec=p=>Array.from(p,x=>Number(x.toFixed(7)));
const rad=p=>"{"+vec(p).join(",")+"}";
const spegla=([x,y,z])=>[x,y,-z];
const mul=(p,k)=>p.map(x=>x*k);
const diff=(a,b)=>a.map((x,i)=>x-b[i]);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const langd=p=>Math.sqrt(dot(p,p));
const las3=(data,i)=>[data[3*i],data[3*i+1],data[3*i+2]];
const meter=p=>mul(spegla(p),skala);
const fix=(buf,o,x,s)=>{assert(Number.isFinite(x));buf.writeInt16LE(Math.round(x*s),o);};
// Den lokala modellen visas bara under ritt. Lägg webbens träns i
// samma nät så att motorn flyttar lädret tillsammans med huvudleden.
const antal=m.antal+trans.antal, index=m.idx.length+trans.i.length;
const poll=m.leder.indexOf(m.nod.Poll);
assert.ok(poll>=0 && index/3<20000 && antal<65536);
const horn=Buffer.alloc(antal*9), vikt=Buffer.alloc(antal*11), tri=Buffer.alloc(index*2);
const min=[Infinity,Infinity,Infinity], max=min.map(x=>-x);
for(let i=0;i<antal;i++){
  const rem=i>=m.antal, k=rem?i-m.antal:i;
  const p=meter(las3(rem?trans.p:m.pos,k)), n=spegla(las3(rem?trans.n:m.nor,k));
  for(let j=0;j<3;j++){
    fix(horn,i*9+2*j,p[j],10000);
    min[j]=Math.min(min[j],horn.readInt16LE(i*9+2*j)/10000);
    max[j]=Math.max(max[j],horn.readInt16LE(i*9+2*j)/10000);
    horn.writeInt8(Math.round(n[j]*127),i*9+6+j);
    vikt[i*11+j]=Math.round(255*(rem?trans.c[3*k+j]:m.rgb[4*i+j]));
  }
  if(rem){
    vikt[i*11+3]=poll+1;
    vikt[i*11+4]=255;
    continue;
  }
  let sum=0;
  for(let j=0;j<4;j++){
    const w=Math.round(m.vikt[4*i+j]*255);
    assert.ok(m.led[4*i+j]<m.leder.length);
    vikt[i*11+3+2*j]=m.led[4*i+j]+1;
    vikt[i*11+4+2*j]=w;
    sum+=w;
  }
  assert.equal(sum,255);
}
// glbLas har redan vänt glTF:s trianglar för webbens speglade kamera.
// Vår Z-spegling behöver precis samma vändning. Vänd inte två gånger.
for(let i=0;i<m.idx.length;i++)tri.writeUInt16LE(m.idx[i]+1,2*i);
for(const [i,id] of trans.i.entries())tri.writeUInt16LE(m.antal+id+1,2*(m.idx.length+i));
const mitt=min.map((x,i)=>(x+max[i])/2);
const leder=m.leder.map((id,i)=>{
  const namn=m.noder[id].namn, parent=m.leder.indexOf(m.forald[id]);
  assert(parent<i && (parent>=0||i===0));
  return {namn,parent,bind:meter(V[namn])};
});
// Rotation som kolonner i Roblox-rummet. Lokala ledrotationer är
// förälderns invers gånger barnets rotation. Vilans axlar är identiska.
function rum(M){
  const axlar=[0,1,2].map(j=>mul(tillRoblox(M.slice(j*4,j*4+3)),(j===2?-1:1)/skala));
  return {p:tillRoblox(M.slice(12,15)),axlar};
}
function kvaternion([[a,d,g],[b,e,h],[c,f,i]]){
  // Välj den största komponenten för att även klara ett halvt varv.
  const tal=[1+a-e-i,1-a+e-i,1-a-e+i,1+a+e+i];
  const k=tal.indexOf(Math.max(...tal));
  const q=[[tal[0],b+d,c+g,h-f],[b+d,tal[1],f+h,c-g],
    [c+g,f+h,tal[2],d-b],[h-f,c-g,d-b,tal[3]]][k];
  return mul(q,1/langd(q));
}
function bild(rad,fas,cykel){
  const W=pos(rad,fas,cykel).leder.map(rum);
  const bytes=Buffer.alloc(14*W.length);
  for(const [i,{namn,parent,bind}] of leder.entries()){
    const P=W[parent], B=W[i];
    const lokal=v=>P?P.axlar.map(e=>dot(e,v)):v;
    const t=P?diff(lokal(diff(B.p,P.p)),diff(bind,leder[parent].bind)):diff(B.p,bind);
    const q=kvaternion(B.axlar.map(lokal));
    assert.ok(langd(t)<1,namn);
    [...t,...q].forEach((v,j)=>fix(bytes,i*14+2*j,v,j<3?10000:32767));
  }
  return bytes;
}
// Mät i den cykellängd rörelsemodulen använder, inte en separat klipptid.
const gang=las("shared/HorseCore/Gaits.luau");
function cykel(id){
  const match=gang.split('name = "'+id+'"')[1].split("}")[0].match(/norm = ([.0-9]+), cycles = ([.0-9]+)/);
  return Number(match[1])/Number(match[2]);
}
const bak=Number(las("shared/HorseCore/Config.luau").match(/RYGGNING = \{\s*CycleLength = ([.0-9]+)/)[1]);
const klipp={halt:[1,0],skritt:[72,cykel("walk")],trav:[72,cykel("trot")],
  galopp_hoger:[72,cykel("canter")],galopp_vanster:[72,cykel("canter")],rygga:[32,bak],sprang:[65,0],
  fyrsprang_hoger:[72,falt.cykel],fyrsprang_vanster:[72,falt.cykel],vila:[224,0]};
const faser=[], data=[];
for(const [namn,[antal,L]] of Object.entries(klipp)){
  faser.push("    "+namn+"={start="+data.length+",antal="+antal+",cykel="+L+"},");
  for(let j=0;j<antal;j++)data.push(bild(namn,j/(namn==="sprang"?antal-1:antal),L));
}
const saker=Object.entries(C.trans).map(([k,p])=>"    "+k+"="+rad(diff(meter(p),meter(V.Poll)))+",");
skriv("JackHorn",b64(horn));
skriv("JackVikt",b64(vikt));
skriv("JackYtor",b64(tri));
// Håll varje enskild modul under Roblox gräns.
const extra=klipp.vila[0]+klipp.fyrsprang_hoger[0]+klipp.fyrsprang_vanster[0];
skriv("JackFalt",b64(Buffer.concat(data.splice(-extra))));
skriv("JackSteg",[
  "{","  mitt="+rad(mitt)+", sadel="+rad(mul(tillRoblox(sadel),skala))+",",
  "  viloperiod="+viloperiod+",",
  "  horn="+antal+", ytor="+index/3+",",
  "  leder={",...leder.map(l=>'    {"'+l.namn+'",'+(l.parent+1)+','+rad(l.bind)+'},'),"  },",
  "  tygel={sida="+tygel.sida*skala+",ned="+tygel.ned*skala+"},",
  "  trans={",...saker,"  },","  klipp={",...faser,"  },",
  "  poser="+b64(Buffer.concat(data))+",","}"
].join("\n"));

// Sadel, gjord och schabrak rör sig som en enhet med bålen. Ett
// separat nät kan falla tillbaka utan att klienten tappar Jack.
function exporteraSadel(b){
  const H=Buffer.alloc(b.antal*9), V=Buffer.alloc(b.antal*3), F=Buffer.alloc(b.i.length*2);
  const min=[Infinity,Infinity,Infinity], max=min.map(x=>-x);
  assert.ok(b.antal<65536&&b.i.length/3<20000);
  for(let i=0;i<b.antal;i++){
    const p=mul(tillRoblox(las3(b.p,i)),skala), n=tillRoblox(las3(b.n,i));
    for(let j=0;j<3;j++){
      fix(H,i*9+2*j,p[j],10000);
      const q=H.readInt16LE(i*9+2*j)/10000;
      min[j]=Math.min(min[j],q);
      max[j]=Math.max(max[j],q);
      H.writeInt8(Math.round(n[j]*127),i*9+6+j);
      V[i*3+j]=Math.round(255*b.c[i*3+j]);
    }
  }
  for(const [i,id] of b.i.entries())F.writeUInt16LE(id+1,2*i);
  const mitt=min.map((x,i)=>(x+max[i])/2);
  skriv("JackSadel",[
    "{","  mitt="+rad(mitt)+", horn="+b.antal+", ytor="+b.i.length/3+",",
    "  faste="+rad(mul(tillRoblox(bygel.faste),skala))+",",
    "  H="+b64(H)+",","  V="+b64(V)+",","  F="+b64(F)+",","}"
  ].join("\n"));
}
exporteraSadel(sadelNat);
