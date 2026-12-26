/* Isolerad lokalkopia. Starta vid Jacks uppsittning. Testlägen är
   observationer på valda punkter, inte en provritt på fysisk enhet. */
import fs from "node:fs";
import assert from "node:assert/strict";
import {chromium} from "playwright";
const html=fs.readFileSync(process.argv[2]||"dist/webb/index.html");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,
  args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const p=await browser.newPage({viewport:{width:1280,height:800},serviceWorkers:"block",locale:"sv-SE"});
  const errors=[];
  p.setDefaultTimeout(60000);
  p.on("pageerror",e=>{errors.push(e.message);console.error(e.message);});
  await p.route("**/*",r=>r.request().url()==="http://localhost/"&&r.request().method()==="GET"?
    r.fulfill({contentType:"text/html",body:html}):r.abort());
  await p.goto("http://localhost/");
  await p.evaluate(()=>{overlay(false); window.SPRAKET="sv"; SPAR_BETRODD=true; SPAR.pass=0; G.utforska=true; startaVandring();
    stegkortRidaNu(); stegkortRita(true);});
  const bild=async namn=>{if(process.env.BILDER)await p.screenshot({path:process.env.BILDER+"/"+namn+".png"});};
  // Ett öppet kort ska inte kunna användas förbi ett nytillkommet stopp.
  const sparr=await p.evaluate(()=>{
    const val=stegkortKort().fler.find(v=>v.id==="sittupp:stor");
    const fore=G.forb.stoppad;
    G.forb.stoppad="prov";val.gor();G.forb.stoppad=fore;
    return G.scen;
  });
  assert.equal(sparr,"ridhusinne");
  await p.click("#stegkort [data-fler]");
  await p.click('[data-id="sittupp:stor"]');
  const start=await p.evaluate(()=>{
    return [G.plats,G.px,G.py,G.rikt,ridBanMatt(),G.hastId];
  });
  console.log("Uppsittning",start);
  assert.equal(start[0],"stor");
  await p.waitForFunction(()=>S3.plats==="stor");
  assert.equal(start[5],"blackrock_jack");
  assert.ok(await p.evaluate(()=>!FriPass.pagar()&&Lektionsmeny.panel()===null));
  await bild("stora-banan");
  await p.evaluate(()=>Kameralage.begar(Kameralage.ritten,"sits","prov"));
  await p.waitForFunction(()=>Kameralage.las(Kameralage.ritten).vikt>0.95);
  const prov=await p.evaluate(()=>{
    function steg(n){
      for(let j=0;j<n;j++){G.t+=.025;stegaRitt(.025);stegaP3(.025);}
    }
    const svar=()=>[G.py,G.ride.gangart,G.ride.tempo,G.ride.energi,G.ride.faltRedo,G.ride.fyrsprang,ridpanelRubrik()];
    const rad=[];
    for(let i=0;i<4;i++){
      window.dispatchEvent(new KeyboardEvent("keydown",{code:"KeyW",bubbles:true}));
      steg(8);
      window.dispatchEvent(new KeyboardEvent("keyup",{code:"KeyW",bubbles:true}));
      steg(i===3?24:42);
      if(i===2)for(let f=0;f<50&&!G.ride.faltRedo;f++)steg(1);
      rad.push(svar());
    }
    return rad;
  });
  console.log(prov);
  assert.equal(prov[3][5],true);
  assert.match(prov[3][6],/Fyrsprång/);
  await bild("fyrsprang");
  const slut=await p.evaluate(()=>{
    for(let i=0;i<200&&G.py<PADDOCK.h-6;i++){G.t+=.025;stegaRitt(.025);stegaP3(.025);}
    return [G.ride.fyrsprang,G.ride.tempo,G.py];
  });
  console.log("Före hörnet",slut);
  assert.ok(!slut[0]&&slut[1]<6.9&&slut[2]>=34);
  // Ritt mot motsatt kortsida, samma hjälper med DRIV och hållen W.
  const turer=await p.evaluate(()=>{
    const rader=[];
    for(const x of [3,PADDOCK.w-3])for(const rikt of [-1,1]){
      stegkortDagsform();
      G.fattning=null;G.kappa=0;G.varv=null;
      G.px=x; G.py=rikt>0?1.5:PADDOCK.h-1.5; G.rikt=rikt*Math.PI/2;
      const r=G.ride, kvar=()=>rikt>0?PADDOCK.h-G.py:G.py;
      function steg(n){
        for(let j=0;j<n;j++){G.t+=.025;stegaRitt(.025);stegaP3(.025);}
      }
      for(let j=0;j<3;j++){ridDriv();steg(50);}
      for(let j=0;j<50&&!r.faltRedo;j++)steg(1);
      const redo=r.faltRedo&&!r.fyrsprang&&ridpanelMeddelande(null)==="Driv för fyrsprång";
      window.SPRAKET="en";
      if(rikt>0)RIDIN.skankel=1;
      else ridDriv();
      steg(32);
      const fart=r.fyrsprang&&s3MittEkipage().aids.sits<0&&ridpanelRubrik().includes("Gallop")&&
        LJUD.hovMonster==="fyrsprang_"+G.fattning;
      window.SPRAKET="sv";
      for(let j=0;j<200&&kvar()>6;j++)steg(1);
      rader.push([x,rikt,G.fattning,redo,fart,kvar(),r.tempo,!r.fyrsprang&&!r.faltDrar]);
      RIDIN.skankel=0;
    }
    return rader;
  });
  for(const [x,rikt,lead,redo,fart,kvar,v,slut] of turer){
    console.log("Långsida",x,rikt,lead,redo,fart,kvar,v,slut);
    assert.equal(lead,(x<10)===(rikt>0)?"hoger":"vanster");
    assert.ok(redo&&fart&&kvar<=6&&v<6.9&&slut);
  }
  const test=await p.evaluate(()=>{
    const r=G.ride;
    G.px=3;G.py=8;G.rikt=Math.PI/2;
    const kontroll=()=>{
      RIDIN.skankel=0;ridFalt(r);
      RIDIN.skankel=1;ridFalt(r);
      return r.faltDrar;
    };
    const resultat=[kontroll()];
    G.px=12;ridFalt(r);G.px=3;ridFalt(r);
    resultat.push(r.faltDrar); // inga nya steg vid hållen hjälp
    for(const plats of ["ridhus","utebana","stig"]){
      G.plats=plats;resultat.push(kontroll());
    }
    G.plats="stor";
    G.py=PADDOCK.h-15;resultat.push(kontroll());
    G.py=10;G.rikt=0;resultat.push(kontroll());
    G.rikt=Math.PI/2;r.energi=.1;resultat.push(kontroll());
    r.energi=.8;G.paus=true;resultat.push(kontroll());G.paus=false;
    resultat.push(kontroll());
    ridBroms();stegaRitt(.025);resultat.push(r.faltDrar);
    const ordning=m=>gangSlag(m).map(s=>s.ben.join("+")).join(" ");
    const hoger=GANGFAS.fyrsprang_hoger;
    const fel=JSON.parse(JSON.stringify(hoger));
    fel.ben.LF.td=fel.ben.RH.td;
    return [resultat,ordning(hoger),ordning(GANGFAS.fyrsprang_vanster),ordning(fel)];
  });
  assert.deepEqual(test[0],[true,false,false,false,false,false,false,false,false,true,false]);
  assert.deepEqual(test.slice(1,3),["LH RH LF RF","RH LH RF LF"]);
  assert.notEqual(test[3],test[1]);
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
