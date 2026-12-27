/* Fristående spelsida, lokala provpunkter utan fjärranrop eller riktiga sparningar. */
import fs from "node:fs";
import assert from "node:assert/strict";
import {chromium} from "playwright";
const html=fs.readFileSync(process.argv[2]||"dist/webb/index.html");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,
  args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const p=await browser.newPage({viewport:{width:1280,height:800},serviceWorkers:"block",locale:"sv-SE"});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.route("**/*",r=>r.request().url()==="http://localhost/"&&r.request().method()==="GET"?
    r.fulfill({contentType:"text/html",body:html}):r.abort());
  await p.goto("http://localhost/");
  const ytor=await p.evaluate(async()=>{
    /* Stallgångens fem har egna ritade filer; resten ritas i sidan. Inget av
       det kommer ur ett foto. */
    const egna=["marksten","boxpanel","galv","takplat","limtra"];
    const resultat={};
    for(const [id,f] of Object.entries(V3D_FOTO)){
      const inbakad=TEXTUR_DATA[f.fil];
      if(!!inbakad!==egna.includes(id))throw Error(f.fil);
      let c;
      if(inbakad){
        const img=new Image();img.src=inbakad.uri;await img.decode();
        c=document.createElement("canvas");c.width=img.width;c.height=img.height;
        c.getContext("2d").drawImage(img,0,0);
      }else c=egenYta(f.fil);
      const data=c.getContext("2d").getImageData(0,0,c.width,c.height).data;
      const n=data.length/4;
      const sum=[0,0,0];
      let kvadrat=0;
      for(let i=0;i<data.length;i+=4){
        for(let j=0;j<3;j++)sum[j]+=data[i+j];
        kvadrat+=data[i]*data[i];
      }
      const avvikelse=sum.map((s,j)=>Math.abs(s/n-parseInt(f.kort.substr(1+j*2,2),16)));
      resultat[id]=[Math.max(...avvikelse),Math.sqrt(kvadrat/n-(sum[0]/n)**2)];
    }
    return resultat;
  });
  assert.equal(Object.keys(ytor).length,14);
  for(const [id,[fel,spridning]] of Object.entries(ytor)){
    assert.ok(fel<7&&spridning>1,id+" "+fel+" "+spridning);
  }
  await p.evaluate(()=>{
    overlay(false); window.SPRAKET="sv"; SPAR_BETRODD=true;
    const id="blackrock_jack";
    let i=1;
    while(Forb.fyndFor(id,i+1))i++;
    SPAR.pass=i;startaVandring();sattAktivHast(id);
    const b=hittaBox(id);
    const mitt=g=>(g.x0+g.x1)/2;
    const avstand=g=>Math.abs(mitt(g)-b.dorr[0]);
    const gang=Object.values(STALLINNE.gangar).sort((a,b)=>avstand(a)-avstand(b))[0];
    gaTill("stallinne",{x:mitt(gang),y:b.y,rikt:b.y<STALLINNE.langd/2?Math.PI/2:-Math.PI/2});
  });
  await p.waitForFunction(()=>G.scen==="stallinne"&&GL._bild["stall-marksten.jpg"]?.lage==="klar");
  for(const fil of ["stall-boxpanel.jpg","stall-galv.jpg","stall-limtra.jpg","stall-takplat.jpg"])
    await p.waitForFunction(f=>GL._bild[f]?.lage==="klar",fil);
  // Teorisalens egna illustrationer ska sitta på rätt tavlor i webbpaketet.
  const planscher=["plansch-1.jpg","plansch-2.jpg"];
  assert.deepEqual(await p.evaluate(()=>V3D.inredModeller
    .filter(o=>/^teori_plansch_[12]$/.test(o.id))
    .sort((a,b)=>a.id.localeCompare(b.id)).map(o=>o.fil)),planscher);
  await p.waitForFunction(filer=>filer.every(f=>GL._bild[f]?.lage==="klar"),planscher);
  if(process.env.BILDER)await p.screenshot({path:process.env.BILDER+"/stall.png"});
  assert.deepEqual(errors,[]);
  console.log("OK · 14 egna ytor (fem ur fil), färger, struktur och stallgång");
}finally{await browser.close()}
