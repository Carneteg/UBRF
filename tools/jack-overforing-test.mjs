/* Bygg klientprovet på nytt. Jämför de lokala ledtransformer Luau
   verkligen skrev med webbens hela världsmatriser, inklusive mellanlägen.
   Ingen Roblox-motor eller träff mot verklig hästfilm i det här provet. */
import fs from "node:fs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {pos,tillRoblox,m,V,trans,C,tygel,skala,stod,sulor,vektor} from "./jack-rorelse.mjs";
const cwd=new URL("../",import.meta.url);
const run=(cmd,...args)=>execFileSync(cmd,args,{cwd,encoding:"utf8",maxBuffer:5e6});
run("python3","roblox/tests/build.py","tests/klient-jack.spec.luau");
const ut=run("luau","roblox/tests/.build/klient-jack.spec.luau","-a","--spar");
const data=namn=>fs.readFileSync(new URL("roblox/src/client/Jack"+namn+".luau",cwd),"utf8");
const steg=data("Steg");
const bin=namn=>Buffer.from(data(namn).split('"')[1],"base64");
const horn=bin("Horn"),vikt=bin("Vikt"),tri=bin("Ytor");
const plus=(a,b)=>a.map((x,i)=>x+b[i]);
const minus=(a,b)=>a.map((x,i)=>x-b[i]);
const gang=(a,k)=>a.map(x=>x*k);
const dist=(a,b)=>Math.hypot(...minus(a,b));
const spegla=([x,y,z])=>[x,y,-z];
const kryss=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const rotera=(q,p)=>plus(p,gang(kryss(q,plus(kryss(q,p),gang(p,q[3]))),2));
const bind=[...steg.matchAll(/\{"(\w+)",(\d+),\{([^}]+)\}\}/g)]
  .map(([,namn,n,p],j)=>{
    assert.equal(namn,m.noder[m.leder[j]].namn);
    const v=p.split(",").map(Number);
    assert.ok(dist(v,gang(spegla(V[namn]),skala))<1e-6);
    assert.equal(+n-1,m.forald[m.leder[j]]);
    return v;
  });
assert.equal(bind.length,24);
const las=i=>[0,2,4].map(d=>horn.readInt16LE(9*i+d)/10000);
for(let i=0;i<m.antal;i++){
  assert.ok(dist(las(i),gang(spegla(m.pos.subarray(3*i,3*i+3)),skala))<.0001);
  for(let j=0;j<3;j++)assert.equal(vikt[i*11+j],Math.round(255*m.rgb[4*i+j]),"färg vid hörn "+i);
  for(let j=0;j<4;j++){
    assert.equal(vikt[i*11+3+j*2],m.led[4*i+j]+1);
    assert.equal(vikt[i*11+4+j*2],Math.round(m.vikt[4*i+j]*255));
  }
}
const poll=m.leder.indexOf(m.nod.Poll);
assert.equal(horn.length,9*(m.antal+trans.antal));
assert.equal(vikt.length,11*(m.antal+trans.antal));
assert.equal(tri.length,2*(m.idx.length+trans.i.length));
assert.ok(tri.length/6<20000);
for(let i=0;i<trans.antal;i++){
  const id=m.antal+i;
  assert.ok(dist(las(id),gang(spegla(trans.p.slice(3*i,3*i+3)),skala))<.0001);
  assert.equal(vikt[11*id+3],poll+1);
  assert.equal(vikt[11*id+4],255);
  for(let j=0;j<3;j++)assert.equal(vikt[11*id+j],Math.round(255*trans.c[3*i+j]));
}
for(const [i,id] of trans.i.entries())assert.equal(tri.readUInt16LE(2*(m.idx.length+i)),m.antal+id+1);
const bett=steg.match(/bett=\{([^}]+)\}/)[1].split(",").map(Number);
assert.ok(dist(plus(bett,bind[poll]),gang(spegla(C.trans.bett),skala))<1e-6);
const kontakt=steg.match(/tygel=\{sida=([^,]+),ned=([^}]+)\}/);
assert.ok(dist(kontakt.slice(1).map(Number),gang([tygel.sida,tygel.ned],skala))<1e-6);
// Geometrisk kontroll oberoende av exportens indexval. Sidornas
// orientering ska ge positiv volym och följa hörnnormalerna.
let volym=0,yta=0,riktad=0;
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
for(let i=0;i<tri.length/2;i+=3){
  const ids=[0,1,2].map(j=>tri.readUInt16LE(2*(i+j))-1);
  if(process.argv.includes("--vand"))ids.reverse();
  const [a,b,c]=ids.map(las);
  const n=kryss(minus(b,a),minus(c,a));
  assert.ok(Math.hypot(...n)>0);
  if(i>=m.idx.length){
    const medel=ids.reduce((sum,id)=>plus(sum,[0,1,2].map(j=>horn.readInt8(id*9+6+j))),[0,0,0]);
    assert.ok(dot(n,medel)>0,"inåtvänd yta i tränset "+(i-m.idx.length)/3);
    continue;
  }
  volym+=dot(n,a)/6;
  yta+=Math.hypot(...n);
  for(const id of ids)riktad+=dot(n,[0,1,2].map(j=>horn.readInt8(id*9+6+j)/127))/3;
}
assert.ok(volym>0 && riktad/yta>.8,"Ytorna måste vara vända utåt");
// En kontroll av ledpunkter ensamma missar vridningen i sista leden.
// Prova även synliga hörn i spetsen och där båda lederna bär taglet.
const tip=m.leder.indexOf(m.nod.Tip);
const tagel=Array.from({length:m.antal},(_,j)=>j)
  .filter(j=>vikt[j*11+5]===tip+1&&vikt[j*11+6]>0);
assert.ok(tagel.some(j=>vikt[j*11+6]===255)&&tagel.some(j=>vikt[j*11+6]<255));
const resultat={};
for(const line of ut.split("\n").filter(l=>l.startsWith("POSE "))){
  const [,rad,t,cykel,...ben]=line.split(" "), fas=+t;
  const r=resultat[rad]??={bilder:0,nyckel:0,mellan:0,sula:0};
  const nyckel=(r.bilder++%2===0);
  const {leder:W,horn:hud,M}=pos(rad,fas,+cykel,0,true);
  const leder=ben.map(b=>b.split(",").map(Number));
  assert.equal(leder.length,bind.length);
  if(process.argv.includes("--byt-ben"))[leder[6],leder[15]]=[leder[15],leder[6]];
  // Gå upp genom Roblox-hierarkin med en punkt i en leds eget rum.
  function punkt(i,p){
    while(i>=0){
      const rad=leder[i], parent=m.forald[i];
      p=plus(rotera(rad.slice(3),p),plus(rad.slice(0,3),minus(bind[i],bind[parent]||[0,0,0])));
      i=parent;
    }
    return p;
  }
  for(const [i,w] of W.entries()){
    const diff=dist(punkt(i,[0,0,0]),tillRoblox(w.slice(12,15)));
    if(nyckel)r.nyckel=Math.max(r.nyckel,diff);
    else r.mellan=Math.max(r.mellan,diff);
  }
  const q=leder[tip];
  if(process.argv.includes("--stel-svans"))q.splice(3,4,0,0,0,1);
  r.boj=Math.max(r.boj||0,Math.abs(q[5]));
  if(fas===0)r.start=q;
  if(fas===1&&rad!=="sprang")assert.ok(dist(q,r.start)<.0001,rad+" svans vid cykelskarv");
  for(const j of tagel){
    const bas=las(j);
    let p=[0,0,0];
    for(const k of [3,5]){
      const b=vikt[11*j+k]-1, w=vikt[11*j+k+1]/255;
      p=plus(p,gang(punkt(b,minus(bas,bind[b])),w));
    }
    const webb=tillRoblox(vektor(M,...hud.subarray(3*j,3*j+3)));
    r.tagel=Math.max(r.tagel||0,dist(webb,p));
    if(nyckel)assert.ok(dist(webb,p)<.001,rad+" svansspets");
  }
  if(rad==="sprang"||rad==="halt")continue;
  for(const [i,hov] of sulor.entries()){
    if(!stod(rad,fas,i).bar)continue;
    for(const j of hov){
      const l=vikt[11*j+3]-1;
      assert.equal(vikt[11*j+4],255);
      const p=punkt(l,minus(las(j),bind[l]));
      r.sula=Math.max(r.sula,Math.abs(p[1]));
    }
  }
}
assert.equal(Object.keys(resultat).length,9);
for(const [rad,r] of Object.entries(resultat)){
  console.log(rad,r.bilder,"bilder · största avvikelse i mm (led, mellanläge, stödsula, tagel)",
    ...[r.nyckel,r.mellan,r.sula,r.tagel].map(x=>(1000*x).toFixed(2)));
}
for(const [rad,r] of Object.entries(resultat)){
  if(rad==="halt")assert.equal(r.boj,0);
  else if(rad!=="sprang")assert.ok(r.boj>.01,rad+" stel svans");
  assert.ok(r.tagel<.02,rad+" tagel i mellanläge");
  assert.ok(r.nyckel<.001&&r.mellan<.02&&r.sula<.003,rad);
}
