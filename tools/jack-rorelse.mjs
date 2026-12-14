/* Prova och exportera den faktiska webbmodellens poser utan WebGL.
   Inga egna stegkurvor. Världsaxlar i resultatet är Roblox (−Z fram). */
import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
const las = f => fs.readFileSync(new URL("../"+f,import.meta.url));
const ctx = vm.createContext({ TextDecoder, atob, console,
  clamp:(n,a,b)=>Math.max(a,Math.min(n,b)),
  window:{ MODELL_DATA:{"jack.glb":las("assets/modeller/jack.glb").toString("base64")} } });
const X=vm.runInContext(["src/riding/gangfas.js","src/gl.js","src/modell.js","src/scen3d.js"]
  .map(f=>las(f).toString()).join("\n")+"\n;({s3ViloPose,S3_VILA_PERIOD,S3_JACK_BYGEL,s3JackSadel,S3_TYGEL,s3JackTrans,glbLas,glbVila,glbPose,glbSkinna,s3HastStyr,s3HastBas,s3HastKropp,s3HmFor,S3_SADELLAGE,GANGFAS,GANGBEN,gangBen,M4})",ctx);
const hast=vm.runInContext(las("src/spel/hastar.js").toString()+"\nHORSES.blackrock_jack",ctx);
export const C=X.s3HmFor(hast), m=X.glbLas(C.fil), V=X.glbVila(m);
assert.equal(C.fil,"jack.glb");
export const trans=X.s3JackTrans(), tygel=X.S3_TYGEL;
export const falt=vm.runInNewContext(las("src/site.js").toString()+"\nFALTSPAR",{clamp:ctx.clamp});
export const monster=X.GANGFAS, ben=X.GANGBEN;
export const sadelNat=X.s3JackSadel(), bygel=X.S3_JACK_BYGEL;
export const sadel=X.S3_SADELLAGE;
export const skala=X.s3HastKropp({hast}).M;
export const vektor=(M,x,y,z)=>[0,1,2].map(i=>M[i]*x+M[4+i]*y+M[8+i]*z+M[12+i]);
// Webbens x är framåt, z är vänster enligt s3HmLokal. I Roblox är
// framåt −Z och vänster −X. Behåll vänster även för ben i spegelbild.
export const tillRoblox=([x,y,z])=>[-z,y,-x];
export const viloperiod=X.S3_VILA_PERIOD;
export function pos(rad,fas,cykel,banlut=0,hud=false){
  const fyrsprang=rad.startsWith("fyrsprang_");
  const galopp=fyrsprang||rad.startsWith("galopp_");
  if(fyrsprang)cykel??=falt.cykel;
  const o={hast,fyrsprang,gangart:galopp?"galopp":rad,fas,cykel,banlut,x:0,z:0,rikt:0,
    fattning:galopp?rad.split("_")[1]:null};
  if(rad==="vila")Object.assign(o,X.s3ViloPose(fas*viloperiod),{gangart:"halt",fas:0});
  if(rad==="sprang"){
    // Roblox-rotens fysik står för lyftet. Ta bara ledvinklarna från webben.
    o.luft=.55*Math.max(1e-6,1-fas);
    o.gangart="halt";
  }
  const K=X.s3HastKropp(o);
  if(rad==="sprang")K.bob=0;
  const bas=X.s3HastBas(o,K), S=X.s3HastStyr(m,V,o,K,bas,C);
  const horn=hud?X.glbSkinna(m,0,null,0,undefined,S.styr).p:null;
  if(!hud)X.glbPose(m,0,null,0,S.styr);
  const M=X.M4.mul(bas,C.A);
  return {horn,M,leder:m.leder.map(i=>X.M4.mul(M,m.varld[i]))};
}
export function stod(rad,fas,i){
  const {u,stod}=X.gangBen(monster[rad],ben[i],fas);
  return {bar:u>.04&&u<stod-.04, fri:u>stod+.35*(1-stod)&&u<stod+.65*(1-stod)};
}
export const sulor=Array.from({length:4},()=>[]);
for(let i=0;i<m.antal;i++){
  const [x,y,z]=m.pos.subarray(3*i,3*i+3);
  if(y<.001)sulor[(x>0?1:0)+(z<0?2:0)].push(i);
}
for (const hov of sulor) assert.ok(hov.length>=12);
