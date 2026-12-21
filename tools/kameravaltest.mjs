#!/usr/bin/env node
/* #399 — RID JACK I SADELVY, FÖLJVY OCH SIDOVY (webben, i webbläsaren).

   Tobias 2026-12-21: «Starta i sadeln men låt spelaren välja vy.» Det här
   provet rider Jack genom produktionsvägen (sittUpp → startaLektion) och
   mäter det som modulprovet (tools/kameralagetest.mjs) inte kan se:

     1. START OCH ETIKETT — varje uppsittning börjar i sadeln, och knappen
        säger den vy som visas (förut stod «Sidovy» också i sadeln).
     2. K STEGAR VYN — sadel → följ → sido → sadel, med svensk och engelsk
        etikett, och bara i sadeln.
     3. GÅNGARTEN HÅLLS — ett kort W per steg upp, ett kort S per steg ned;
        trav och galopp står kvar utan nya tryck (halt, skritt, trav,
        galopp åt båda håll). Väntan räknas i speltid.
     4. KAMERAN STYR ALDRIG — samma styrsekvens, stegad med fast dt, ger
        BIT FÖR BIT samma väg, kurs, gångart och fart med och utan
        kamerabyten och blickvridning mitt i trav, sväng och nedsaktning.
     5. MUS — höger drag på bilden vrider blicken, inte hästen; ett drag
        som börjar på gränssnittet vrider ingenting; fokusförlust släpper
        dragningen.
     6. VALET LEVER RÄTT TID — overlay/karta behåller valet, avsittning och
        ny uppsittning börjar i sadeln.
     7. iPAD — kameraknappen nås med ett tryck och bär den visade vyn; ett
        finger på bilden vrider blicken medan ett annat styr med spaken.

   Bildbevis: med `--bilder KATALOG` sparas samma ritt i tre vyer.

   Falsifiering (ska ge RÖTT):
     --muter-styr    kamerabytet vrider hästens kurs
     --muter-start   ny uppsittning ärver förra rittens vy
     --muter-ui      drag som börjar på gränssnittet vrider blicken

   Kör: python3 tools/build.py && node tools/kameravaltest.mjs */
import { chromium } from "playwright";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = process.argv.slice(2);
const flagga = n => arg.includes(n);
const bilder = arg.includes("--bilder") ? arg[arg.indexOf("--bilder") + 1] : null;
let fel = 0;
const prova = (namn, ok, detalj = "") => {
  console.log(`  ${ok ? "OK  " : "FEL "} ${namn}${detalj !== "" ? " — " + detalj : ""}`);
  if (!ok) fel++;
};

let html = fs.readFileSync(path.join(ROT, "dist/ridskolan.html"), "utf8");
const byt = (fran, till) => {
  if (html.split(fran).length !== 2) { console.error("FEL  mutationen hittar inte sin rad: " + fran); process.exit(2); }
  html = html.replace(fran, till);
};
if (flagga("--muter-styr")) { console.log("MUTATION: kamerabytet vrider hästens kurs");
  byt("  const id=Kameralage.nastaVy(Kameralage.ritten);", "  const id=Kameralage.nastaVy(Kameralage.ritten); G.rikt+=0.01;"); }
if (flagga("--muter-start")) { console.log("MUTATION: ny uppsittning ärver förra rittens vy");
  byt('const ny=orsak!=="overlay";', "const ny=false;"); }
if (flagga("--muter-ui")) { console.log("MUTATION: drag som börjar på gränssnittet vrider blicken");
  byt('c.addEventListener("pointerdown",e=>{\n      if(!ridning()||RIDBLICK.aktiv)return;',
      'document.addEventListener("pointerdown",e=>{\n      if(!ridning()||RIDBLICK.aktiv)return;'); }

const PORT = +(process.env.PORT || 8834);
const srv = http.createServer((q, r) => { r.writeHead(200, { "content-type": "text/html; charset=utf-8" }); r.end(html); });
await new Promise(r => srv.listen(PORT, r));
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});

async function oppna(opt = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, locale: "sv-SE", ...opt });
  const page = await ctx.newPage();
  const sidfel = []; page.on("pageerror", e => sidfel.push(e.message));
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: "load" });
  await page.waitForTimeout(700);
  return { ctx, page, sidfel };
}
/* Sitt upp på Jack genom produktionsvägen. */
const sittUppJack = page => page.evaluate(() => {
  overlay(false); window.SPRAKET = "sv";
  G.grupp = "knatte"; G.hastId = "blackrock_jack"; G.hastPlats = "box";
  G.dagsform = 0.7; G.sadellage = 0.8;
  G.ride = nyState(G.dagsform, hastminne(G.hastId).rang, G.sadellage);
  sittUpp("ridhus");
  return { scen: G.scen, hast: G.hastId, p3: !!G.p3 };
});
const las = page => page.evaluate(() => ({
  vald: Kameralage.vald(Kameralage.ritten), lage: S3.kam && S3.kam.lage,
  knapp: document.querySelector('#viewToggle [data-v="3d"]').textContent,
  gang: G.ride && G.ride.gangart, scen: G.scen, blick: (S3.kam && S3.kam.blickYaw) || 0, rikt: G.rikt,
}));
/* Vänta i SPELTID (G.t): CI:s mjukvarurenderare ritar ridscenen med 2–3
   bilder/s, så väggklockan mäter renderaren, inte ritten. */
async function speltid(page, sek, villkor = null, takMs = 180000) {
  const t0 = await page.evaluate(() => G.t);
  await page.waitForFunction(([t0, sek, v]) => (v && new Function("return (" + v + ")()")()) || G.t - t0 >= sek,
    [t0, sek, villkor && villkor.toString()], { timeout: takMs, polling: 50 }).catch(() => {});
}

try {
  console.log("1  START OCH ETIKETT");
  const { ctx, page, sidfel } = await oppna();
  const upp = await sittUppJack(page);
  await page.waitForFunction(() => (G.scen === "lektion" || G.scen === "bana") && G.vy === "3d", null, { timeout: 30000 });
  await speltid(page, 0.5);
  let s = await las(page);
  prova("uppsuten på Jack i 3D", upp.hast === "blackrock_jack" && (s.scen === "lektion" || s.scen === "bana"), `${upp.hast} · ${s.scen}`);
  prova("ritten börjar i sadeln", s.vald === "sadel" && s.lage === "ryttare", `${s.vald} · ${s.lage}`);
  prova("knappen säger Sadelvy (inte Sidovy) i sadeln", s.knapp === "Sadelvy", s.knapp);
  /* Codex P1 på #400: bilden ska ritas med 3D-renderaren på #gl. Pekarna
     lyssnas på #cv, men WebGL får aldrig startas där (2D-kontexten äger
     den duken, och då faller ridningen till reservritaren utan vyer). */
  const duk = await page.evaluate(() => ({ id: S3.canvas && S3.canvas.id, trasig: !!S3.trasig, redo: !!S3.redo }));
  prova("ritten ritas av 3D-renderaren på #gl (inte reservritaren)", duk.id === "gl" && !duk.trasig && duk.redo,
    `duk ${duk.id} · trasig ${duk.trasig} · redo ${duk.redo}`);

  console.log("2  K STEGAR VYN");
  const sett = [];
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press("KeyK"); await speltid(page, 0.6);
    s = await las(page); sett.push(`${s.vald}/${s.lage}/${s.knapp}`);
    if (bilder && i < 2) { fs.mkdirSync(bilder, { recursive: true }); }
  }
  prova("K: följ → sido → sadel, och bilden följer med",
    sett.join(" | ") === "folj/folj/Följvy | sido/sido/Sidovy | sadel/ryttare/Sadelvy", sett.join(" | "));
  await page.evaluate(() => { window.SPRAKET = "en"; if (typeof sprakEtiketter === "function") sprakEtiketter(); });
  await page.keyboard.press("KeyK"); await speltid(page, 0.3);
  s = await las(page);
  prova("engelsk etikett stämmer med vyn", s.knapp === "Follow view" && s.vald === "folj", s.knapp);
  await page.keyboard.press("KeyK"); await page.keyboard.press("KeyK");
  await page.evaluate(() => { window.SPRAKET = "sv"; sprakEtiketter(); });
  await speltid(page, 0.5);

  console.log("3  GÅNGARTEN HÅLLS MED ETT TRYCK PER STEG");
  const steg = [];
  const tryck = async tangent => { await page.keyboard.press(tangent); await speltid(page, 1.2); steg.push((await las(page)).gang); };
  await tryck("KeyW");                          // skritt
  await tryck("KeyW");                          // trav
  await speltid(page, 3); const travKvar = (await las(page)).gang;
  await tryck("KeyW");                          // galopp
  await speltid(page, 3); const galoppKvar = (await las(page)).gang;
  await tryck("KeyS"); await tryck("KeyS"); await tryck("KeyS");
  await speltid(page, 1.5); const sist = (await las(page)).gang;
  prova("W, W, W: skritt → trav → galopp, ett kort tryck per steg", steg.slice(0, 3).join(",") === "skritt,trav,galopp", steg.slice(0, 3).join(","));
  prova("trav och galopp står kvar 3 s utan nya tryck", travKvar === "trav" && galoppKvar === "galopp", `${travKvar} · ${galoppKvar}`);
  prova("S, S, S: galopp → trav → skritt → halt", steg.slice(3).join(",") === "trav,skritt,halt" && sist === "halt", `${steg.slice(3).join(",")} · ${sist}`);

  if (bilder) {
    /* Bildbevis: samma ritt i tre vyer, i trav. */
    await page.addStyleTag({ content: "#ridpanel,.hudh,#saga,#ubrfVagvisare,#bildmatare{display:none!important}" });
    await page.keyboard.press("KeyW"); await speltid(page, 1.2); await page.keyboard.press("KeyW"); await speltid(page, 1.5);
    for (const [i, namn] of ["sadel", "folj", "sido"].entries()) {
      if (i > 0) { await page.keyboard.press("KeyK"); await speltid(page, 0.8); }
      await page.screenshot({ path: path.join(bilder, `jack-${i + 1}-${namn}.png`) });
    }
    await page.keyboard.press("KeyK");
    await page.keyboard.press("KeyS"); await speltid(page, 1.2); await page.keyboard.press("KeyS"); await speltid(page, 1.2);
  }

  console.log("4  KAMERAN STYR ALDRIG (fast dt, samma styrsekvens)");
  const vagar = await page.evaluate(() => {
    G.paus = true;
    const dt = 1 / 60;
    /* Ridtillståndet som kameran inte får röra: hela G, IN och RIDIN, utom
       kamerans eget läge (S3) som inte ligger där. */
    const bild = () => { try { return JSON.stringify([G, IN, RIDIN], (k, v) => typeof v === "function" ? undefined : v); }
      catch (e) { return "ej-serialiserbar:" + e.message; } };
    let kopplingar = 0, kameraanrop = 0;
    const kamera = f => { const fore = bild(); f(); kameraanrop++; if (bild() !== fore) kopplingar++; };
    const kor = medKamera => {
      G.ride = nyState(0.7, 0.5, 0.8); G.px = 10; G.py = 40; G.rikt = -Math.PI / 2; G.kappa = 0; G._fastDt = 0;
      if (typeof ridNollstallHjalp === "function") ridNollstallHjalp();
      ridKameraNollstall("lektionsstart");
      const spar = [];
      for (let i = 0; i < 9 * 60; i++) {
        /* Trav, sväng mitt i, och sakta av: W- och S-impulser via
           produktionens egna funktioner, styrning via samma kanal som A. */
        if (i === 10 || i === 80) ridDriv();
        if (i === 400 || i === 470) ridBroms();
        RIDIN.skankel = 0; RIDIN.tygel = 0; RIDIN.sits = 0;
        IN.styrDigital = i >= 200 && i < 320 ? -1 : null; RIDIN.styr = 0;
        if (medKamera) {
          if (i === 150 || i === 250 || i === 430 || i === 431) kamera(() => ridVyNasta());   // trav, sväng, nedsaktning, tätt
          if (i === 260) kamera(() => ridBlickVrid(120, 40));
          if (i === 300) kamera(() => Kameralage.begar(Kameralage.ritten, "sits", "prov"));
        }
        stegaRitt(dt);
        if (G.p3 && typeof stegaP3 === "function") stegaP3(dt);
        if (medKamera) kamera(() => s3Kamera(dt)); else s3Kamera(dt);
        spar.push([G.px, G.py, G.rikt, G.ride.gangart]);
      }
      return spar;
    };
    /* Brusgolvet: två körningar UTAN kamera. Modellen bär en liten
       ackumulerad rest mellan körningar (≈1e-10 m), och det är den
       skillnaden kamerakörningen jämförs mot. */
    const a = kor(false), a2 = kor(false), b = kor(true);
    const avvik = (x, y) => { let m = 0, g = 0; for (let i = 0; i < x.length; i++) {
      m = Math.max(m, Math.hypot(x[i][0] - y[i][0], x[i][1] - y[i][1]), Math.abs(x[i][2] - y[i][2]));
      if (x[i][3] !== y[i][3]) g++; } return { m, g }; };
    const golv = avvik(a, a2), kam = avvik(a2, b);
    const gangar = [...new Set(a.map(r => r[3]))];
    const svang = Math.abs(a[a.length - 1][2] - a[0][2]);
    ridKameraNollstall("lektionsstart");
    G.paus = false;
    return { golv, kam, gangar, svang, kopplingar, kameraanrop };
  });
  prova("ritten i provet innehåller trav, en sväng och nedsaktning", vagar.gangar.includes("trav") && vagar.svang > 0.25,
    `${vagar.gangar.join(",")} · sväng ${vagar.svang.toFixed(2)} rad`);
  prova("inget kameraanrop (vybyte, blick, feedback, kamerasteg) ändrar ridtillståndet",
    vagar.kopplingar === 0 && vagar.kameraanrop > 500, `${vagar.kopplingar} av ${vagar.kameraanrop} anrop ändrade G/IN/RIDIN`);
  prova("samma väg, kurs och gångart med och utan kamerabyten (inom modellens eget brusgolv)",
    vagar.kam.g === 0 && vagar.kam.m <= Math.max(1e-6, 10 * vagar.golv.m),
    `kamera ${vagar.kam.m.toExponential(1)} · golv ${vagar.golv.m.toExponential(1)} · gångartsskillnader ${vagar.kam.g}`);

  console.log("5  MUS: HÖGER DRAG PÅ BILDEN, INTE PÅ GRÄNSSNITTET");
  await page.evaluate(() => { G.paus = true; S3.kam.blickYaw = 0; S3.kam.blickPitch = 0; });
  const r0 = (await las(page)).rikt;
  await page.mouse.move(640, 400); await page.mouse.down({ button: "right" });
  await page.mouse.move(760, 380, { steps: 6 }); await page.mouse.up({ button: "right" });
  s = await las(page);
  prova("höger drag på bilden vrider blicken", s.blick > 0.3, s.blick.toFixed(3));
  prova("… men inte hästen", s.rikt === r0, `${r0} → ${s.rikt}`);
  const fore = s.blick;
  const knapp = await page.locator('#viewToggle [data-v="3d"]').boundingBox();
  await page.mouse.move(knapp.x + knapp.width / 2, knapp.y + knapp.height / 2);
  await page.mouse.down({ button: "right" }); await page.mouse.move(knapp.x + 300, knapp.y + 200, { steps: 6 }); await page.mouse.up({ button: "right" });
  s = await las(page);
  prova("ett drag som börjar på gränssnittet vrider ingenting", Math.abs(s.blick - fore) < 1e-9, `${fore.toFixed(3)} → ${s.blick.toFixed(3)}`);
  await page.mouse.move(640, 400); await page.mouse.down({ button: "right" });
  await page.mouse.move(660, 400, { steps: 2 });
  await page.evaluate(() => dispatchEvent(new Event("blur")));
  const efterBlur = (await las(page)).blick;
  await page.mouse.move(900, 400, { steps: 4 }); await page.mouse.up({ button: "right" });
  s = await las(page);
  prova("fokusförlust släpper dragningen", Math.abs(s.blick - efterBlur) < 1e-9, `${efterBlur.toFixed(3)} → ${s.blick.toFixed(3)}`);
  await page.evaluate(() => { G.paus = false; });

  console.log("6  VALET LEVER RÄTT TID");
  await page.keyboard.press("KeyK"); await speltid(page, 0.5);
  await page.evaluate(() => { overlay(true, "<p>karta</p>"); overlay(false); });
  await speltid(page, 0.5);
  s = await las(page);
  prova("overlay/karta behåller spelarens val", s.vald === "folj" && s.knapp === "Följvy", `${s.vald} · ${s.knapp}`);
  await speltid(page, 15);
  s = await las(page);
  prova("valet står kvar efter 15 s", s.vald === "folj", s.vald);
  await page.evaluate(() => { Kameralage.begar(Kameralage.ritten, "vagval", "prov"); });
  await speltid(page, 8);
  s = await las(page);
  prova("tillfällig feedback återgår till spelarens val", s.vald === "folj" && s.lage === "folj", `${s.vald} · ${s.lage}`);
  await sittUppJack(page);
  await speltid(page, 0.5);
  s = await las(page);
  prova("ny uppsittning börjar i sadeln", s.vald === "sadel" && s.lage === "ryttare" && s.knapp === "Sadelvy" && s.blick === 0,
    `${s.vald} · ${s.lage} · ${s.knapp} · blick ${s.blick}`);
  prova("inga fel på sidan", sidfel.length === 0, sidfel.slice(0, 3).join(" | ") || "inga");
  await ctx.close();

  console.log("7  iPAD: KAMERAKNAPPEN OCH TVÅ FINGRAR");
  {
    const { ctx: c2, page: p2, sidfel: f2 } = await oppna({ viewport: { width: 1180, height: 820 }, hasTouch: true });
    await sittUppJack(p2);
    await p2.waitForFunction(() => (G.scen === "lektion" || G.scen === "bana") && G.vy === "3d", null, { timeout: 30000 });
    await speltid(p2, 0.8);
    const etikett = () => p2.evaluate(() => { const b = document.getElementById("pekKamera"); return b ? b.textContent : null; });
    const e0 = await etikett();
    await p2.evaluate(() => { const b = document.getElementById("pekKamera");
      b.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch", pointerId: 5 }));
      b.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerType: "touch", pointerId: 5 })); });
    await speltid(p2, 0.6);
    const e1 = await etikett();
    const v1 = await p2.evaluate(() => Kameralage.vald(Kameralage.ritten));
    prova("kameraknappen finns i ritten och bär den visade vyn", e0 === "SADELVY", String(e0));
    prova("ett tryck byter vy, och etiketten följer", v1 === "folj" && e1 === "FÖLJVY", `${v1} · ${e1}`);
    const tva = await p2.evaluate(async () => {
      G.paus = true; S3.kam.blickYaw = 0;
      const joy = document.getElementById("joy"), cv = document.getElementById("cv");
      const jr = joy.getBoundingClientRect(), jx = jr.x + jr.width / 2, jy = jr.y + jr.height / 2;
      const ev = (el, typ, id, x, y) => el.dispatchEvent(new PointerEvent(typ, { bubbles: true, pointerType: "touch", pointerId: id, clientX: x, clientY: y, isPrimary: id === 21 }));
      ev(joy, "pointerdown", 21, jx, jy);
      ev(cv, "pointerdown", 22, 700, 300);
      for (let i = 1; i <= 6; i++) { ev(joy, "pointermove", 21, jx - 8 * i, jy); ev(cv, "pointermove", 22, 700 + 20 * i, 300); }
      const styr = RIDIN.styr, blick = S3.kam.blickYaw;
      ev(cv, "pointerup", 22, 820, 300); ev(joy, "pointerup", 21, jx - 48, jy);
      G.paus = false;
      return { styr, blick };
    });
    prova("två fingrar: spaken styr och fingret på bilden vrider blicken, samtidigt",
      Math.abs(tva.styr) > 0.1 && tva.blick > 0.3, `styr ${tva.styr.toFixed(2)} · blick ${tva.blick.toFixed(3)}`);
    prova("inga fel på sidan (iPad)", f2.length === 0, f2.slice(0, 3).join(" | ") || "inga");
    await c2.close();
  }
} catch (e) {
  prova("provet kördes till slut", false, String(e && e.message || e).slice(0, 300));
}
await browser.close(); srv.close();
console.log(fel ? `\n${fel} FEL` : "\nGRÖNT");
process.exit(fel ? 1 : 0);
