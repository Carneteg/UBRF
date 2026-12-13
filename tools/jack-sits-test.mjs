// Samma ryttarmodell och styrning som under ritt. Ersätt bara GPU-anropen.
import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";
import {sadelNat,bygel,tillRoblox,skala} from "./jack-rorelse.mjs";
const las=f=>fs.readFileSync(new URL("../"+f,import.meta.url));
const ctx=vm.createContext({ TextDecoder, atob, console,clamp:(n,a,b)=>Math.max(a,Math.min(n,b)),
  window:{ MODELL_DATA:{"folk-ryttare.glb":las("assets/modeller/folk-ryttare.glb").toString("base64")} } });
const X=vm.runInContext(["src/riding/gangfas.js","src/gl.js","src/modell.js","src/scen3d.js"]
  .map(f=>las(f).toString()).join("\n")+`
  S3.tex={ryttare:1}; S3.del={bygel:{}}; const jarn=[];
  GL.rita=(nat,M)=>{if(nat===S3.del.bygel)jarn.push(M);};
  s3RyttarFarger=()=>({});
  glbRita=(m,t,ai,mat,opt,w,inst,styr)=>glbSkinna(m,t,ai,w,inst,styr);
  const m=glbLas(S3_RYTTARMODELL);
  ({m,glbNodLage,s3RitaRyttareModell,s3Sits,M4,S3,jarn})`,ctx);
const avstand=(a,b)=>Math.hypot(...a.map((v,j)=>v-b[j]));
let max=0, glipa=0, bilder=0;
for(const gangart of ["halt","skritt","trav","galopp","sprang"]){
  for(const sits of ["auto","other","seated","light"]){
    for(let i=0;i<48;i++){
      const fas=i/48, hopp=gangart==="sprang";
      const o={jackSadel:true,hast:{namn:"Jack"},gangart:hopp?"galopp":gangart,fas,
        luft:hopp?.55*(1-fas):0,bage:hopp?Math.sin(Math.PI*fas):0,
        aids:{sits:sits==="light"?-.6:sits==="seated"?.8:.2,tygel:.3,
          lattridning:sits!=="seated",diagonal:sits==="other"?0:1}};
      const S=X.s3Sits(o);
      if(process.argv.includes("--los-fot"))o.jackSadel=false;
      X.jarn.length=0;
      assert.ok(X.s3RitaRyttareModell(X.M4.ny(),o,S));
      const p=X.S3.ryttarInst.get("Jack").ut.p;
      for(const sida of ["Left","Right"]){
        const fot=X.glbNodLage(X.m,sida+"Foot"), s=Math.sign(fot[2]);
        const [x,y,z]=bygel.fot;
        max=Math.max(max,avstand(fot,[x,y,z*s]));
        const ta=X.glbNodLage(X.m,sida+"ToeBase");
        assert.ok(ta[1]>fot[1]&&ta[0]>fot[0],"hälen ska ligga lägre än tån");
        const steg=X.jarn.find(M=>Math.abs(M[6])>.13&&s*M[14]>0);
        assert.ok(steg,"saknar stigbygelns botten");
        let sula=Infinity;
        for(let j=0;j<p.length;j+=3){
          if(Math.abs(p[j]-steg[12])<.016&&Math.abs(p[j+2]-s*z)<.065)sula=Math.min(sula,p[j+1]);
        }
        glipa=Math.max(glipa,Math.abs(sula-(steg[13]+.009*1.15)));
      }
      bilder++;
    }
  }
}
assert.ok(max<.001&&glipa<.012,"rörlig fot eller glipa under stövel "+max+" "+glipa);
console.log(bilder,"poser, största avvikelse för fotled och sula i modellens rum",max,glipa);
// Kontrollera varje position, färg och triangel i den stela exporten.
const text=las("roblox/src/client/JackSadel.luau").toString();
const [H,V,F]=[...text.matchAll(/ [HVF]="([^"]+)"/g)].map(t=>Buffer.from(t[1],"base64"));
assert.equal(H.length,sadelNat.antal*9);
assert.equal(V.length,sadelNat.antal*3);
assert.equal(F.length,sadelNat.i.length*2);
for(let i=0;i<sadelNat.antal;i++){
  const p=tillRoblox(sadelNat.p.slice(i*3,i*3+3)).map(x=>x*skala);
  assert.ok(avstand(p,[0,2,4].map(d=>H.readInt16LE(9*i+d)/10000))<.0001);
  for(let j=0;j<3;j++)assert.equal(V[i*3+j],Math.round(255*sadelNat.c[i*3+j]));
}
for(const [i,id] of sadelNat.i.entries())assert.equal(F.readUInt16LE(i*2),id+1);
console.log("Sadeln överensstämmer vid",sadelNat.antal,"hörn och",sadelNat.i.length/3,"trianglar");
