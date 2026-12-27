// Isolerad origin. Start och avsittning via spelets funktioner, inte en mänsklig ritt.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const html=fs.readFileSync(process.argv[2]||"dist/webb/index.html","utf8");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,
  args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try {
  for(const fel of [false,true]){
    const page=await browser.newPage({locale:fel?"en-US":"sv-SE",viewport:{width:1024,height:768}});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.route("**/*",route=>route.request().url()==="https://ubrf.invalid/"?
      route.fulfill({contentType:"text/html",body:html}):route.abort());
    await page.goto("https://ubrf.invalid/");
    assert.ok(await page.evaluate(block=>{
      overlay(false); SPAR.pass=0; SPAR_BETRODD=true; startaVandring();
      if(block) Storage.prototype.setItem=()=>{throw new Error("quota")};
      return ridAvsittningNu();
    },fel));
    if(fel){
      await page.locator("#bEfterSjalv").click();
      await page.locator("#bEfterHandling").click();
    }
    await page.locator("#bEfterStallet").click();
    assert.equal(await page.locator("#bSamma").innerText(),fel?"Ride the same horse again":"Samma häst igen");
    assert.equal(await page.locator("#bIgen").innerText(),fel?"Ride a different horse":"Rid igen — ny häst");
    if(fel)assert.match(await page.locator("#efterUtfall").innerText(),/You helped out/);
    for(const id of ["#bIgen","#bSamma"]){
      const box=await page.locator(id).boundingBox();
      assert.ok(box&&box.y>=0&&box.y+box.height<=768);
    }
    assert.equal(await page.locator("#efterPass").isVisible(),false);
    await page.locator("#passDetaljer summary").click({timeout:5000});
    assert.equal(await page.locator("#efterPass").isVisible(),true);
    /* Raden och innehållet står på spelarens språk (#473). */
    assert.equal(await page.locator("#passDetaljer summary").innerText(),fel?"Ride details":"Mer om passet");
    assert.equal(await page.locator("#passDetaljer>div").getAttribute("lang"),fel?"en":"sv");
    assert.match(await page.locator("#efterPass").innerText(),fel?/ today/i:/ idag/i);
    if(fel)assert.doesNotMatch(await page.locator("#efterPass").innerText(),/[åäö]/i);
    const gang=await page.evaluate(()=>[0,1,2].map(n=>{PASS.hamtningar=n;const d=document.createElement("div");
      d.innerHTML=efterPassHTML();return d.innerText||d.textContent;}));
    const ental=fel?/bring the horse back once/:/En gång fick du hämta hem hästen/;
    assert.deepEqual(gang.map(x=>ental.test(x)),[false,true,false]);
    assert.match(gang[2],fel?/2 times you had to/:/2 gånger fick du/);
    /* Inget växte: en lugn häst får inte skulden (#490). Första kvittot är ritten
       ovan, där hästen aldrig blev spänd; sedan prövas gränsen 0,70. */
    const spand=fel?/tension is above 0\.70/:/spänd över 0,70/, lugn=fel?/at a steady pace/:/i lagom tempo/;
    const orsak=[await page.locator("#efterPass").innerText(),...await page.evaluate(()=>[0.70,0.71].map(x=>{
      PASS.spanningTopp=x;PASS.fardEfter={...PASS.fardFore};const d=document.createElement("div");
      d.innerHTML=efterPassHTML();return d.textContent;}))];
    assert.deepEqual(orsak.map(x=>[spand.test(x),lugn.test(x)]),[[false,true],[false,true],[true,false]]);
    assert.match(await page.locator("#nastaPass").innerText(),fel?/Practice start and halt/:/Träna start och halt/);
    const kvitto=await page.evaluate(()=>({
      pass:SPAR.pass, sparat:G.passRes.sparat,
      text:document.body.innerText.toLowerCase().includes(tSpr("hud.passet_sparat").toLowerCase()),
      varning:document.body.innerText.toLowerCase().includes(tSpr("hud.passet_osparat").toLowerCase()),
      lagrat:JSON.parse(localStorage.getItem(SPAR_NYCKEL))?.pass||0
    }));
    assert.deepEqual(kvitto,{pass:1,sparat:!fel,text:!fel,varning:fel,lagrat:fel?0:1});
    await page.locator("#bSamma").click();
    assert.equal(await page.evaluate(()=>SPAR.pass),1);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log("OK",kvitto);
  }
} finally { await browser.close(); }
