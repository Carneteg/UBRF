/* Isolerad lokalkopia. Starta vid Jacks uppsittning. Testlägen är
   observationer på valda punkter, inte en provritt på fysisk enhet. */
import fs from "node:fs";
import assert from "node:assert/strict";
import {chromium} from "playwright";
const html=fs.readFileSync(process.argv[2]||"dist/ridskolan.html");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,
  args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const p=await browser.newPage({viewport:{width:1280,height:800},serviceWorkers:"block",locale:"sv-SE"});
  const errors=[];
  p.setDefaultTimeout(12000);
  p.on("pageerror",e=>{errors.push(e.message);console.error(e.message);});
  await p.route("**/*",r=>r.request().url()==="http://localhost/"&&r.request().method()==="GET"?
    r.fulfill({contentType:"text/html",body:html}):r.abort());
  await p.goto("http://localhost/");
  await p.evaluate(()=>{overlay(false); window.SPRAKET="sv"; SPAR_BETRODD=true; SPAR.pass=0; startaVandring();});
  const bild=async namn=>{if(process.env.BILDER)await p.screenshot({path:process.env.BILDER+"/"+namn+".png"});};
  const bygg='[data-bb="bygg"]';
  await p.waitForSelector(bygg);
  assert.equal(await p.evaluate(()=>G.hastId),"blackrock_jack");
  await p.click(bygg);
  for(const id of "AKMCA")await p.click('[data-b="'+id+'"]');
  assert.equal(await p.innerText("#bbVag"),"A → K → M → C → A");
  await p.click("#bbAngra");
  assert.equal(await p.isDisabled('[data-b="C"]'),true);
  await p.click('[data-b="A"]');
  await p.click('[data-t="kon"]');
  await p.locator("#bbYta").click({position:{x:50,y:105}});
  await p.click('[data-t="kryss"]');
  await p.locator("#bbYta").click({position:{x:66,y:220}});
  await p.selectOption("#bb-sits","seated");
  await p.selectOption("#bb-fattning","left");
  await bild("ordning");
  await p.click("#bbRid");
  await p.waitForSelector('[data-bb="slut"]');
  const insatt=await p.evaluate(()=>[G.egenBana.hinder.length,G.egenBana.delar.length,G.egenBana.index,
    G.egenBana.mal[3].y, SPAR.banor.ridhus[0].ordning.join(""),G.paus]);
  assert.deepEqual(insatt,[1,1,0,65.53,"AKMCA",false]);
  assert.equal(await p.evaluate(()=>V3D.fastaHinder),0);
  const pil='[data-bb="pil"]';
  assert.deepEqual(await p.evaluate(()=>{
    const b=G.egenBana;
    const bas={hj:[1,0,0],fwd:[0,0,-1],upp:[0,1,0],asp:1,tanF:1};
    return [bbSikte(b,GL.kamBas,GL.ogaPos).b,
      ...[[10,2,52],[0,2,1],[20,2,1],[11,2,-1],[9,2,-1]].map(o=>bbSikte(b,bas,o).pil)];
  }),["A","","→","←","↶","↷"]);
  await p.click(pil);
  assert.equal(await p.evaluate(()=>bbSikte(G.egenBana,GL.kamBas,GL.ogaPos)),null);
  await p.click(pil);
  await p.waitForSelector(pil+'[aria-pressed="true"]');
  await bild("ritt");
  const prov=await p.evaluate(()=>{
    const r=G.egenBana,out=[];
    for(const [x,y] of [[1,6],[10,1],[19,54],[1,6],[19,54],[10,60],[10,64],[10,2],[10,2]]){
      bbSteg(r,x,y);out.push(r.index);
    }
    return out;
  });
  assert.deepEqual(prov,[0,1,1,2,3,3,4,5,5]);
  assert.equal(await p.evaluate(()=>bbSikte(G.egenBana,GL.kamBas,GL.ogaPos)),null);
  await p.click('[data-bb="om"]');
  assert.equal(await p.evaluate(()=>G.egenBana.index),0);
  await p.click('[data-bb="slut"]');
  assert.deepEqual(await p.evaluate(()=>[G.egenBana,G.hinderAktiva]),[null,false]);
  assert.deepEqual(await p.evaluate(()=>[
    ...[undefined,["A","Z"],["A","A"],[1],"ABC",Array(26).fill("K")].map(ordning=>banaRensa({ordning},"ridhus").ordning),
    banaRensa({ordning:["A"]},"utebana").ordning]),Array(7).fill([]));
  await p.evaluate(()=>{window.SPRAKET="en";});
  await p.click(bygg);
  assert.equal(await p.innerText("#bbVag"),"A → K → M → C → A");
  assert.equal(await p.inputValue("#bb-sits"),"seated");
  assert.equal(await p.inputValue("#bb-fattning"),"left");
  await p.click("#bbTom");
  assert.ok((await p.innerText("#bbVag")).includes("Choose letters"));
  await p.keyboard.press("Escape");
  assert.equal(await p.evaluate(()=>G.paus),false);
  await p.click(bygg);
  await p.click("#bbRensa");
  await p.click("#bbRid");
  await p.waitForSelector('[data-bb="slut"]');
  assert.equal(await p.evaluate(()=>S3.hastModell?.fil),"jack.glb");
  await p.evaluate(()=>Kameralage.begar(Kameralage.ritten,"sits","prov"));
  await p.waitForFunction(()=>Kameralage.las(Kameralage.ritten).vikt>0.95);
  for(const g of ["halt","skritt","trav","galopp"]){
    if(g!=="halt"){
      await p.keyboard.down("KeyW");
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
      await p.keyboard.up("KeyW");
    }
    await p.waitForFunction(mal=>G.ride.gangart===mal,g);
    await p.evaluate(()=>new Promise(r=>{let i=10;function frame(){if(--i)requestAnimationFrame(frame);else r();}frame();}));
    assert.equal(await p.evaluate(()=>S3.hastModell.inst.ut.p.every(Number.isFinite)),true);
    await p.evaluate(()=>Kameralage.begar(Kameralage.ritten,"sits","prov"));
    await p.waitForFunction(()=>Kameralage.las(Kameralage.ritten).vikt>0.95);
    if(g==="trav"){
      assert.equal(await p.evaluate(()=>G.aids.lattridning),false);
      assert.match(await p.evaluate(()=>ridpanelRubrik()),/seated/);
    }
    if(g==="galopp")assert.equal(await p.evaluate(()=>G.fattning),"vanster");
    await bild("jack-"+g);
  }
  await p.evaluate(()=>Lektionsmeny.valj("volt"));
  await p.waitForFunction(()=>G.egenBana===null&&V3D.fastaHinder>0);
  assert.equal(await p.locator(bygg).count(),0);
  // Ny uppsittning. Skritta från start mot A utan att flytta hästen i testet.
  await p.reload();
  await p.evaluate(()=>{overlay(false); window.SPRAKET="sv"; SPAR_BETRODD=true; SPAR.pass=0; startaVandring();});
  await p.click(bygg);
  await p.click("#bbTom");
  await p.click("#bbRensa");
  for(const id of "AK")await p.click('[data-b="'+id+'"]');
  await p.click("#bbRid");
  await p.waitForSelector(pil);
  await p.keyboard.down("KeyW");
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await p.keyboard.up("KeyW");
  await p.waitForFunction(()=>G.ride.gangart==="skritt");
  const skritt=await p.evaluate(()=>{
    let n=0;
    while(n<1300&&G.egenBana.index===0){G.t+=.05;stegaRitt(.05);stegaP3(.05);n++;}
    return [n,G.egenBana.index,FriPass.lage(),bbSikte(G.egenBana,GL.kamBas,GL.ogaPos)?.b];
  });
  assert.ok(skritt[0]>440);
  assert.deepEqual(skritt.slice(1),[1,"presentation","K"]);
  await p.waitForFunction(()=>document.querySelector('[data-bb="pil"]')?.textContent.includes("K"));
  await bild("mot-K");
  console.log("Skritt A → K",skritt);
  assert.deepEqual(errors,[]);
  console.log("OK · Blackrock Jack · A K M C A · skylt-C · kon + kryss · omstart · avslut · SV/EN");
}finally{await browser.close()}
