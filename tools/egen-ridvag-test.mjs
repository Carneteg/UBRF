/* Isolerad lokalkopia. Starta vid Jacks uppsittning. Testlägen är
   observationer på valda punkter, inte en provritt på fysisk enhet.
   node tools/egen-ridvag-test.mjs dist/webb/index.html [--pek] */
import fs from "node:fs";
import assert from "node:assert/strict";
import {chromium} from "playwright";
const html=fs.readFileSync(process.argv[2]||"dist/ridskolan.html");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,
  args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
async function prova(pek){
  const p=await browser.newPage({viewport:pek?{width:1024,height:768}:{width:1280,height:800},
    hasTouch:pek,serviceWorkers:"block",locale:"sv-SE"});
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
  if(process.argv.includes("--hinder")){
    const klick=sel=>pek?p.tap(sel):p.click(sel);
    await klick(bygg);
    for(const [typ,x,y] of [["kon",45,105],["kryss",66,220],["rakt",100,125]]){
      await klick('[data-t="'+typ+'"]');
      const yta=p.locator("#bbYta"), position={x,y};
      if(pek)await yta.tap({position});else await yta.click({position});
    }
    await klick("#bbRid");
    const pil='[data-bb="pil"]',karta='[data-bb="karta"]';
    await p.waitForSelector("#ridpanel.rpKort");
    assert.equal(await p.innerText(pil),"Hinder 1/2");
    await klick(karta);
    await p.waitForSelector(karta+'[aria-pressed="true"]');
    await p.waitForFunction(()=>document.querySelector("#prot .kortResultat")?.innerText==="0 fel");
    await bild(pek?"pek-hinder":"hinder");
    assert.deepEqual(await p.evaluate(()=>{
      const b=G.egenBana,h=bbMal(b),old=[G.px,G.py,G.rikt,G.ride.tempo,G.sisteHopp];
      G.px=h.x;G.py=h.y-.2;G.rikt=h.rot;G.ride.tempo=0;G.sisteHopp=G.t-2;
      stegaBana(.05);
      const ut=[G.nastaHinder,G.handelser.length,bbSikte(b,GL.kamBas,GL.ogaPos).b];
      // Samma domare som under ridning. Lås bara slumpen i detta isolerade prov.
      const utfall=Approach.utfall;
      try{
        Approach.utfall=()=>({resultat:"felfritt",kommentar:""});
        G.ride.tempo=4;
        G.px=h.x+EGEN_TRANING.matt.halvHinder+.1;
        stegaBana(.05);
        ut.push(G.nastaHinder);
        G.px=h.x;
        G.rikt+=Math.PI;
        stegaBana(.05);
        ut.push(G.nastaHinder);
        G.rikt=h.rot;
        stegaBana(.05);
        ut.push(G.nastaHinder,bbMal(b).b);
      }finally{
        Approach.utfall=utfall;
        [G.px,G.py,G.rikt,G.ride.tempo,G.sisteHopp]=old;
      }
      return ut;
    }),[1,0,"1",1,1,2,"2"]);
    await p.waitForFunction(()=>document.querySelector('[data-bb="pil"]').innerText==="Hinder 2/2");
    await klick(pil);
    assert.equal(await p.evaluate(()=>bbSikte(G.egenBana,GL.kamBas,GL.ogaPos)),null);
    await klick('[data-bb="slut"]');
    await p.waitForFunction(()=>!G.egenBana);
    await p.waitForSelector(karta,{state:"detached"});
    assert.equal(await p.locator(karta).count(),0);
    assert.deepEqual(errors,[]);
    console.log("OK · Hinder utan bokstäver · halt · nytt mål · avslut",pek);
    return;
  }
  // Peklayouten lägger vyknapparna i samma hörn som kartan.
  // Kontrollera också med ett hoppresultat och efter rotation.
  if(pek){
    assert.ok(await p.evaluate(()=>document.body.classList.contains("pek")));
    await p.tap(bygg);
    for(const id of "AKMCA")await p.tap('[data-b="'+id+'"]');
    await p.tap('[data-t="kryss"]');
    await p.locator("#bbYta").tap({position:{x:66,y:220}});
    await p.tap("#bbRid");
    const knapp='[data-bb="karta"]';
    await p.tap(knapp);
    await p.waitForSelector(knapp+'[aria-pressed="true"]');
    for(const [width,height] of [[1024,768],[768,1024]]){
      await p.setViewportSize({width,height});
      await p.waitForFunction(w=>CW===w,width);
      const fri=await p.evaluate(()=>{
        const k=G.egenBana.traning.karta,zoom=Math.min(1,CH*.46/(k.h+2*k.kant));
        const x=CW-14-(k.w+2*k.kant)*zoom,y=16+(k.h+2*k.kant)*zoom;
        return ["#viewToggle","#protWrap","#pekRitt"].map(id=>{
          const r=document.querySelector(id).getBoundingClientRect();
          return [id,r.width>0 && (r.top>y || r.right<x)];
        });
      });
      await bild("pek-"+width);
      for(const [id,ok] of fri)assert.ok(ok,id+" skymmer kartan "+width);
      assert.ok((await p.locator(knapp).boundingBox()).height>=44);
    }
    await p.tap('[data-bb="slut"]');
    await p.waitForFunction(()=>!G.egenBana);
    assert.deepEqual(errors,[]);
    console.log("OK · Pekstyrning · karta · hinder · kamera · liggande och stående");
    return;
  }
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
  // Karta och pil ska fungera var för sig. Läs de ritade pixlarna.
  const karta='[data-bb="karta"]';
  assert.equal(await p.getAttribute(karta,"aria-pressed"),"false");
  await p.click(karta);
  await p.waitForSelector(karta+'[aria-pressed="true"]');
  const kartprov=()=>p.evaluate(()=>{
    const b=G.egenBana,k=b.traning.karta, m=b.mal[b.index];
    const zoom=Math.min(1,CH*.46/(k.h+2*k.kant));
    function farg(x,y){
      const vx=CW-14+(x-k.w-2*k.kant)*zoom,vy=16+y*zoom;
      return [...cx.getImageData(Math.floor(vx*DPR),Math.floor(vy*DPR),1,1).data].slice(0,3);
    }
    return [farg(k.kant+G.px*k.skala,k.kant+k.h-G.py*k.skala),farg(m.tx-8,m.ty)];
  });
  assert.deepEqual(await kartprov(),[[100,239,229],[255,218,134]]);
  const fritt=()=>p.evaluate(()=>{
    const r=document.getElementById("protWrap").getBoundingClientRect();
    const k=G.egenBana.traning.karta,zoom=Math.min(1,CH*.46/(k.h+2*k.kant));
    return r.width>0 && (r.top>16+(k.h+2*k.kant)*zoom || r.right<CW-14-(k.w+2*k.kant)*zoom);
  });
  assert.ok(await fritt(),"hoppresultatet täcker kartan");
  const hjalp="#ridpanel [data-hjalp]";
  await p.waitForSelector("#ridpanel.rpKort");
  assert.equal(await p.locator("#ridpanel .skU").count(),0);
  assert.equal(await p.locator("#ridpanel .rpRad").count(),0);
  assert.ok((await p.locator("#ridpanel").boundingBox()).height<180);
  assert.match(await p.innerText("#prot"),/Hinder 1\/1 · 0 fel/);
  assert.ok(!/Olydnader/.test(await p.innerText("#prot")));
  await bild("ridkarta");
  await p.click(hjalp);
  await p.waitForSelector("#ridpanel .skU");
  assert.ok((await p.locator("#ridpanel .rpRad").count())>=4);
  assert.ok(await p.isVisible("#ridpanel [data-sprak]"));
  assert.match(await p.innerText("#prot"),/Olydnader/);
  assert.ok((await p.innerText("#ridpanel")).includes("vita ringen"));
  await bild("hjalp");
  await p.click(hjalp);
  await p.waitForSelector("#ridpanel.rpKort");
  await p.evaluate(()=>{vaxlaVy();return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  assert.equal(await p.evaluate(()=>G.vy),"2d");
  assert.deepEqual(await kartprov(),[[100,239,229],[255,218,134]]);
  await p.evaluate(()=>vaxlaVy());
  await p.setViewportSize({width:1024,height:690});
  await p.waitForFunction(()=>CW===1024);
  assert.ok(await fritt(),"hoppresultatet täcker kartan på låg skärm");
  await bild("ridkarta-lag");
  await p.setViewportSize({width:1280,height:800});
  await p.waitForFunction(()=>CW===1280);
  await p.click(karta);
  await p.waitForSelector(karta+'[aria-pressed="false"]');
  assert.equal(await p.evaluate(()=>G.egenBana.utanPil),true);
  await p.click(karta);
  await p.click(pil);
  await p.waitForSelector(pil+'[aria-pressed="true"]');
  assert.ok(await p.evaluate(()=>bbSikte(G.egenBana,GL.kamBas,GL.ogaPos).y<=EGEN_TRANING.visare.hinder));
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
  assert.deepEqual(await p.evaluate(()=>{
    const r=banaTillRitt({delar:[],ordning:["A"]});
    bbSteg(r,10,1);
    bbOm(r,10,1);
    for(let i=0;i<30;i++)bbSteg(r,10,1);
    const ut=[r.index,bbTips(r)];
    bbSteg(r,10,4);
    ut.push(r.index);
    bbSteg(r,10,1);
    return [...ut,r.index];
  }),[0,"Rid bort från A och kom tillbaka för att börja om.",0,1]);
  await p.waitForSelector('[data-bb="om"]');
  assert.equal(await p.locator(karta).count(),0);
  await p.click('[data-bb="om"]');
  assert.equal(await p.evaluate(()=>G.egenBana.index),0);
  await p.waitForSelector(karta+'[aria-pressed="true"]');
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
  assert.equal(await p.innerText(karta),"Map");
  assert.equal(await p.getAttribute(karta,"aria-pressed"),"false");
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
  await p.click(karta);
  await p.waitForSelector(karta+'[aria-pressed="true"]');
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
  assert.deepEqual(await kartprov(),[[100,239,229],[255,218,134]]);
  assert.ok(!await p.evaluate(()=>bbTips(G.egenBana).includes("vita ringen")));
  assert.ok(await p.isVisible("#ridpanel.rpKort"));
  await bild("mot-K");
  console.log("Skritt A → K",skritt);
  assert.deepEqual(errors,[]);
  console.log("OK · Blackrock Jack · A K M C A · skylt-C · kon + kryss · omstart · avslut · SV/EN");
}
try{await prova(process.argv.includes("--pek"));}finally{await browser.close()}
