// Kör efter python3 tools/bygg-webb.py. Läs bara spelstatus, spela genom gränssnittet.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";

const html=fs.readFileSync(process.argv[2]||"dist/webb/index.html","utf8");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,
  args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try {
  for(const styrning of ["KeyW","ArrowUp","hållen W","pek"]){
    const pek=styrning==="pek";
    const page=await browser.newPage({hasTouch:pek,locale:"sv-SE",viewport:{width:1024,height:768}});
    page.setDefaultTimeout(90000);
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.route("**/*",route=>route.request().url()==="https://ubrf.invalid/"?
      route.fulfill({contentType:"text/html",body:html}):route.abort());
    const val=id=>{console.log("Väljer",id);return pek?page.locator(id).tap():page.locator(id).click();};
    const rid=(id,key)=>{console.log("Ridhjälp",key);return pek?val(id):page.keyboard.press(key);};
    await page.goto("https://ubrf.invalid/");
    await val("#bSkapHoppa");
    await val("#bStart");
    await page.waitForFunction(()=>G.scen==="lektion"&&G.p3);
    assert.equal(await page.evaluate(()=>G.hastId),"blackrock_jack");
    const start=await page.evaluate(()=>[G.px,G.py]);
    if(pek)await val("#pekDriv");
    else if(styrning==="hållen W"){
      await page.keyboard.down("KeyW");
      await page.waitForFunction(()=>G.ride.tempo>0.1);
      await page.keyboard.up("KeyW");
    } else await page.keyboard.press(styrning);
    await page.waitForFunction(([x,y])=>G.ride.gangart==="skritt"&&Math.hypot(G.px-x,G.py-y)>1,start);
    await rid("#pekBroms","KeyS");
    await page.waitForFunction(()=>G.ride.gangart==="halt"&&G.ride.tempo<0.05);
    await rid("#pekSittAv","KeyE");
    if(pek){
      /* De utfällbara raderna når 44 px och tar trycket i underkanten (#457). */
      const rad=async()=>{
        const s=page.locator("#sheet details.note>summary").first(),r=await s.boundingBox();
        assert.ok(r.height>=43.5,`utfällbar rad ${r.height} px`);
        await page.touchscreen.tap(r.x+r.width-20,r.y+r.height-3);
        assert.equal(await page.evaluate(()=>document.querySelector("#sheet details.note").open),true);
      };
      await val("#bEfterSjalv");
      await rad();
      for(let i=0;i<3;i++)await val("#bEfterHandling");
      await page.locator("#nastaPass").waitFor();
      await rad();
    } else await val("#bEfterStallet");
    await page.locator("#nastaPass").waitFor();
    assert.match(await page.locator("#nastaPass").innerText(),/Träna start och halt/);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(SPAR_NYCKEL))?.pass),1);
    await val("#bSamma");
    await page.waitForFunction(()=>G.scen==="stallinne"&&G.hastId==="blackrock_jack");
    await page.reload();
    await page.locator("#bStart").waitFor();
    assert.equal(await page.evaluate(()=>SPAR.pass),1);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log("OK",styrning,pek?"pek och egen eftervård":"tangentbord och stallets hjälp");
  }
} finally { await browser.close(); }
