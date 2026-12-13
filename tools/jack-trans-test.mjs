/* Prov i modellens vilorum. Mäts längs strålar från nosens inre mot
   utsidan. På denna del av Jack styrs både hud och träns av Poll. */
import assert from "node:assert/strict";
import {m,C,trans} from "./jack-rorelse.mjs";
const diff=(a,b)=>a.map((v,i)=>v-b[i]);
const kryss=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const origo=[0,1.614,1.323];
function trianglar(p,index){
  const lista=[];
  for(let i=0;i<index.length;i+=3){
    const j=index[i]*3;
    if(p[j+1]<1.4||p[j+1]>1.8||p[j+2]<1.1)continue;
    const punkt=k=>Array.from(p.slice(3*index[k],3*index[k]+3));
    const a=punkt(i);
    lista.push([diff(origo,a),diff(punkt(i+1),a),diff(punkt(i+2),a)]);
  }
  return lista;
}
// Möller–Trumbore, inklusive ytor vända mot och från strålen.
function langst(lista,d){
  let max=0;
  for(const [s,e,f] of lista){
    const h=kryss(d,f), det=dot(e,h);
    if(Math.abs(det)<1e-12)continue;
    const u=dot(s,h)/det;
    if(u<0||u>1)continue;
    const q=kryss(s,e), v=dot(d,q)/det;
    if(v<0||u+v>1)continue;
    max=Math.max(max,dot(f,q)/det);
  }
  return max;
}
const hud=trianglar(m.pos,m.idx);
const p=trans.p.slice();
if(process.argv.includes("--trang")){
  // Motprov enbart i en lokal kopia. Krymp lädret runt nosens mitt.
  for(let j=0;j<p.length;j++)p[j]=origo[j%3]+.8*(p[j]-origo[j%3]);
}
const lader=trianglar(p,trans.i);
let min=Infinity, max=0;
for(let i=0;i<64;i++){
  const a=(i+.5)*Math.PI/32, r=Math.cos(a);
  const d=[Math.sin(a),.57*r,.822*r];
  const yta=langst(hud,d), rem=langst(lader,d);
  assert.ok(yta>.08&&yta<.12,"strålen ska träffa Jacks nos");
  assert.ok(rem>yta&&rem-yta<.03,"nosgrimman försvinner eller glappar vid prov "+i);
  min=Math.min(min,rem-yta);
  max=Math.max(max,rem-yta);
}
for(const sida of [-1,1]){
  const [x,y,z]=C.trans.bett;
  const avstand=[];
  for(let j=0;j<p.length;j+=3)avstand.push(Math.hypot(...diff(p.slice(j,j+3),[sida*x,y,z])));
  assert.ok(Math.min(...avstand)<.012,"tygelfästet måste möta bettringen");
}
console.log("64 strålar runt nosen, lädrets utsida över huden i modellens rum",min.toFixed(4),max.toFixed(4));
