/* Egna hovljud för Roblox ur webbens faktiska ljudmotor. Ingen mikrofon
   och ingen uppladdning. Kör från reporoten med en ny utdatakatalog.
   CHROMIUM=/usr/bin/chromium node tools/exportera-hovljud.mjs /tmp/ubrf-ljud */
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";
import { chromium } from "playwright";

const mal = process.argv[2];
assert(mal, "Ange en ny utdatakatalog utanför repot");
const stig = relative(process.cwd(), resolve(mal));
assert(stig.startsWith(".."+sep), "Håll ljudexporten utanför repot");
const hz = 44100;
const ytor = { Fiber:"fiber", Sand:"sand", Grass:"gras", Dirt:"grus", Stone:"gatsten",
  Concrete:"betong", Asphalt:"asfalt" };

function wav(data) {
  const b = Buffer.alloc(44 + data.length);
  b.write("RIFF"); b.writeUInt32LE(36 + data.length, 4);
  b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(hz, 24);
  b.writeUInt32LE(hz*2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write("data", 36); b.writeUInt32LE(data.length, 40);
  data.copy(b, 44);
  return b;
}

const browser = await chromium.launch({executablePath:process.env.CHROMIUM});
const ljud = new Map();
try {
  const page = await browser.newPage({serviceWorkers:"block"});
  await page.route("**/*", route => route.abort());
  await page.addScriptTag({path:"src/riding/gangfas.js"});
  await page.addScriptTag({path:"src/ljud.js"});
  for (const [namn, yta] of [...Object.entries(ytor), ["Gångarter", null]]) {
    const data = await page.evaluate(async ({yta,hz}) => {
      // Reproducerbar bruskälla under export. Spelaren behåller slumpen.
      let seed=20261213;
      Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      const c=new OfflineAudioContext(1, hz*(yta?1:16), hz);
      window.AudioContext=function(){return c;};
      LJUD.ctx=null;
      ljudInit();
      if(LJUD.ctx!==c || !LJUD.brus) throw new Error("Ljudmotorn startade inte");
      LJUD.rum=false;
      if(yta){
        if(!Object.hasOwn(LJUD_YTA,yta)) throw new Error("Okänt underlag");
        ljudHov(yta,false,0,false);
      }else{
        // Fyra sekunder per gångart. Perioderna är spelvärden för
        // lyssningsprovet [ASSUMPTION]. Slagen kommer ur benens tabell.
        const prov=[["skritt",1.14],["trav",.78],["galopp_hoger",.64],["fyrsprang_vanster",.5]];
        prov.forEach(([namn,period],i)=>{
          const m=GANGFAS[namn];
          const slag=gangSlag(m);
          if(slag.length!==m.takt) throw new Error("Fel takt för "+namn);
          for(let n=0;n*period<3.36;n++){
            for(const s of slag){
              const t=i*4+.08+(n+s.fas)*period;
              if(t<i*4+3.72) ljudHov(i===3?"sand":"fiber",m.takt===3&&s.fas===0,t,false);
            }
          }
        });
      }
      const signal=(await c.startRendering()).getChannelData(0);
      // Samma förstärkning för varje yta för att bevara styrkeskillnader.
      const bytes=new Uint8Array(signal.length*2), dv=new DataView(bytes.buffer);
      let raw="";
      for(let i=0;i<signal.length;i++){
        const v=signal[i]*4;
        if(!Number.isFinite(v)||Math.abs(v)>=1) throw new Error("För starkt ljud");
        dv.setInt16(i*2,Math.round(v*32767),true);
      }
      for(let i=0;i<bytes.length;i+=16384) raw+=String.fromCharCode(...bytes.subarray(i,i+16384));
      return btoa(raw);
    }, {yta,hz});
    const pcm=Buffer.from(data,"base64");
    assert.equal(pcm.length,hz*2*(yta?1:16));
    const topp=(a,b)=>{
      let max=0;
      for(let i=Math.round(a*hz);i<Math.round(b*hz);i++) max=Math.max(max,Math.abs(pcm.readInt16LE(2*i)));
      return max;
    };
    if(yta){
      assert(topp(0,.1)>2000 && topp(.25,1)===0,namn);
      for(const fil of ljud.values()) assert(!fil.subarray(44).equals(pcm),namn);
    }else{
      for(let i=0;i<16;i+=4) assert(topp(i,i+3.8)>2000 && topp(i+3.95,i+4)===0);
    }
    const fil=yta?"Hoof_"+namn+".wav":"Gångarter.wav";
    ljud.set(fil,wav(pcm));
    console.log(fil, "topp",topp(0,pcm.length/(2*hz)),"av 32767");
  }
} finally { await browser.close(); }
await mkdir(mal);
for(const [namn, fil] of ljud) await writeFile(join(mal,namn),fil,{flag:"wx"});
