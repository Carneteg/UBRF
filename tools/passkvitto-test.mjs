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
    await page.locator("#bEfterStallet").click();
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
