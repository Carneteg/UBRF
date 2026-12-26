/* KARAKTÄRSSKAPARENS TRÄFFYTOR (#153 fix 4 / QA-3).

   `src/mobil.js` sätter ett golv och motiverar det själv i klartext:
   "Touchmål: fingret behöver 44 px, inte 26." Regeln är
   `.pek .btn{min-height:44px; min-width:44px}`.

   Karaktärsskaparen använder `.skapChip` och `.skapFlik` — inte `.btn` —
   och gick därför fri. Det är den allra första skärmen en spelare rör
   vid på en iPad.

   Provet mäter de FAKTISKT renderade knapparna på pekvyer. Golvet läses
   ur mobil.js självt, inte ur ett tal skrivet här.
*/
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROT, "dist");
const PORT = 8899;

/* Golvet ur källan: `.pek .btn{min-height:44px…}` i src/mobil.js. Ändras
   det där ska det ändras här av sig självt — inte glömmas bort. */
const mobilKalla = fs.readFileSync(path.join(ROT, "src/mobil.js"), "utf8");
const golvM = mobilKalla.match(/\.pek\s+\.btn\{min-height:(\d+)px/);
const GOLV = golvM ? Number(golvM[1]) : null;

let fel = 0;
const prova = (namn, ok, detalj = "") => {
  console.log(`  ${ok ? "OK  " : "FEL "} ${namn}${detalj ? " — " + detalj : ""}`);
  if (!ok) fel++;
};

const srv = http.createServer((q, s) => {
  const f = q.url === "/" ? "ridskolan.html" : q.url.slice(1).split("?")[0];
  const abs = path.join(DIST, f);
  if (!abs.startsWith(DIST) || !fs.existsSync(abs)) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": "text/html" });
  s.end(fs.readFileSync(abs));
});
await new Promise(r => srv.listen(PORT, r));

const exe = process.env.CHROMIUM || "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const browser = await chromium.launch({
  headless: true,
  executablePath: fs.existsSync(exe) ? exe : undefined,
  args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

console.log(`\nGolvet läst ur src/mobil.js: ${GOLV} px`);
prova("golvet gick att läsa ur mobil.js", GOLV === 44, `${GOLV}`);

/* Telefoner stöds inte i webbspelet (Tobias 2026-12-06, src/enhet.js,
   tools/telefonsparrtest.mjs): telefonvyerna är borttagna. */
const vyer = [
  { namn: "iPad landscape 1024", width: 1024, height: 768 },
];

for (const vy of vyer) {
  console.log(`\n── ${vy.namn} (${vy.width}×${vy.height}) ──`);
  const page = await browser.newPage({
    viewport: { width: vy.width, height: vy.height }, hasTouch: true,
  });
  page.on("pageerror", e => { console.error("PAGEERROR", e.message); fel++; });
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: "load" });
  await page.waitForTimeout(800);

  const m = await page.evaluate(() => {
    const pek = document.body.classList.contains("pek");
    const las = sel => [...document.querySelectorAll(sel)]
      .filter(b => b.offsetParent !== null)
      .map(b => { const r = b.getBoundingClientRect();
        return { t: (b.textContent || "").trim().slice(0, 14),
          w: Math.round(r.width), h: Math.round(r.height) }; });
    return { pek, chips: las(".skapChip"), flikar: las(".skapFlik"),
      knappar: las("#sheet .btn") };
  });

  prova(`${vy.namn}: sidan är i pekläge`, m.pek === true, `body.pek ${m.pek}`);

  const forSma = k => k.filter(b => b.h < GOLV);
  const visa = k => k.slice(0, 5).map(b => `"${b.t}" ${b.w}×${b.h}`).join(" · ");

  prova(`${vy.namn}: skaparens chips når golvet`,
    m.chips.length > 0 && forSma(m.chips).length === 0,
    m.chips.length === 0 ? "inga chips synliga"
      : `${forSma(m.chips).length} av ${m.chips.length} under ${GOLV} px${
          forSma(m.chips).length ? " — " + visa(forSma(m.chips)) : ` (lägsta ${Math.min(...m.chips.map(b => b.h))} px)`}`);

  prova(`${vy.namn}: skaparens flikar når golvet`,
    m.flikar.length > 0 && forSma(m.flikar).length === 0,
    m.flikar.length === 0 ? "inga flikar synliga"
      : `${forSma(m.flikar).length} av ${m.flikar.length} under ${GOLV} px${
          forSma(m.flikar).length ? " — " + visa(forSma(m.flikar)) : ` (lägsta ${Math.min(...m.flikar.map(b => b.h))} px)`}`);

  /* Kontrollmätning: `.btn` i samma ark ska REDAN nå golvet. Faller den
     är det inte skaparen som är fel utan mobil.js — och då mäter provet
     något annat än det heter. */
  prova(`${vy.namn}: kontrollmätning — vanliga .btn når redan golvet`,
    m.knappar.length === 0 || forSma(m.knappar).length === 0,
    `${m.knappar.length} knappar${forSma(m.knappar).length ? ", " + visa(forSma(m.knappar)) : ""}`);

  /* Textfälten på första rutan, i menyn (kontot) och banbyggarens knappar
     och listor (#457). */
  const laga = sel => page.evaluate(([sel, g]) => {
    const e = [...document.querySelectorAll(sel)].filter(x => x.offsetParent !== null);
    return { n: e.length, sma: e.filter(x => { const r = x.getBoundingClientRect(); return r.height < g - .5 || r.width < g - .5; })
      .map(x => `${x.id || x.textContent} ${Math.round(x.getBoundingClientRect().height)}`) };
  }, [sel, GOLV]);
  const provaMatt = async (vad, sel) => { const r = await laga(sel);
    prova(`${vy.namn}: ${vad} når golvet`, r.n > 0 && r.sma.length === 0, `${r.n} st ${r.sma.join(" · ")}`); };
  await provaMatt("namnfältet", "#skapNamnFalt");
  await page.evaluate(() => document.getElementById("bSkapHoppa").click());
  await provaMatt("menyns kontofält", "#synkRuta input");
  await page.evaluate(() => banbyggeOppna("ridhus"));
  await provaMatt("banbyggarens knappar och listor", "#bbPlan .btn, #bbPlan select");

  await page.close();
}

/* KONTROLLMÄTNING PÅ SKRIVBORD. Golvet ska gälla FINGRET, inte alla.
   Utan den här raden kunde rättelsen ha varit "gör chipsen 44 px överallt"
   — grönt ovan, men en tyst designändring av skrivbordsvyn som ingen
   bett om. Här ska de vara kvar kompakta. */
{
  console.log("\n── skrivbord 1366 (utan pekskärm) ──");
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, hasTouch: false });
  page.on("pageerror", e => { console.error("PAGEERROR", e.message); fel++; });
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: "load" });
  await page.waitForTimeout(800);
  const d = await page.evaluate(() => {
    const c = [...document.querySelectorAll(".skapChip")].filter(b => b.offsetParent !== null)
      .map(b => Math.round(b.getBoundingClientRect().height));
    return { pek: document.body.classList.contains("pek"), hojder: c };
  });
  prova("skrivbordet är INTE i pekläge", d.pek === false, `body.pek ${d.pek}`);
  prova("chipsen är kvar kompakta på skrivbord — golvet gäller fingret, inte alla",
    d.hojder.length > 0 && Math.max(...d.hojder) < GOLV,
    d.hojder.length ? `högsta ${Math.max(...d.hojder)} px, golv ${GOLV}` : "inga chips");
  const bb = await page.evaluate(() => { banbyggeOppna("ridhus");
    return [...document.querySelectorAll("#bbPlan .btn, #bbPlan select")].map(e => Math.round(e.getBoundingClientRect().height)); });
  prova("banbyggaren är oförändrad på skrivbord (38 och 40 px)",
    bb.length > 0 && Math.min(...bb) === 38 && Math.max(...bb) === 40, `${Math.min(...bb)}–${Math.max(...bb)}`);
  await page.close();
}

/* VÄGEN VIDARE SYNS (#455). På liggande iPad låg rutans knappar nedanför
   kanten, och iPad visar ingen rullningslist. 1133×670 är iPad mini i
   Safari. Provet rullar aldrig före mätningen: det som mäts är vad en ny
   spelare ser. Trycket mäts med elementFromPoint i fem punkter. */
for (const [width, height] of [[1133, 670], [1180, 820], [744, 1133]]) {
  const namn = `${width}×${height}`;
  console.log(`\n── vägen vidare ${namn} ──`);
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: true });
  page.on("pageerror", e => { console.error("PAGEERROR", e.message); fel++; });
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: "load" });
  await page.waitForTimeout(800);
  const framme = ids => page.evaluate(ids => ids.filter(id => {
    const e = document.getElementById(id); if (!e) return true;
    const r = e.getBoundingClientRect();
    return ![[.5, .5], [.1, .5], [.9, .5], [.5, .1], [.5, .9]].every(([a, b]) => {
      const x = r.x + r.width * a, y = r.y + r.height * b;
      const q = document.elementFromPoint(x, y);
      return x >= 0 && y >= 0 && x < innerWidth && y < innerHeight && !!q && (q === e || e.contains(q));
    });
  }), ids);
  const topp = () => page.evaluate(() => document.getElementById("sheet").scrollTop);
  const botten = () => page.evaluate(() => { const s = document.getElementById("sheet"); s.scrollTop = 1e6; return s.scrollTop; });
  /* Sista raden innehåll före knapparna ska gå att rulla fram ovanför dem. */
  const sistaFri = sel => page.evaluate(sel => {
    const s = document.getElementById("sheet"); s.scrollTop = 1e6;
    const alla = document.querySelectorAll(sel), e = alla[alla.length - 1];
    const rad = [...s.children].filter(c => c.className === "btnrow").pop();
    return !!e && !!rad && e.getBoundingClientRect().bottom <= rad.getBoundingClientRect().top + 16;
  }, sel);

  let dolda = await framme(["bSkapKlar", "bSkapHoppa"]);
  prova(`${namn}: första rutans knappar syns och tar trycket`, dolda.length === 0, dolda.join(", "));
  prova(`${namn}: sista utseendevalet går att rulla fram`, await sistaFri("#skapKropp .skapChip"));

  /* Ett val ritar om samma ruta: rullningen ligger kvar, och namnfältet tar
     inte fokus (det fäller upp skärmtangentbordet på iPad). */
  const fore = await botten();
  await page.evaluate(() => { document.activeElement.blur(); document.querySelector('.skapChip[data-f="hjalm"][data-i="2"]').click(); });
  const efter = await topp();
  prova(`${namn}: ett färgval flyttar inte rullningen`, Math.abs(efter - fore) <= 1, `${fore} → ${efter}`);
  prova(`${namn}: ett färgval ger inte namnfältet fokus`,
    await page.evaluate(() => document.activeElement.id !== "skapNamnFalt"));

  await botten();
  await page.locator("#bSkapHoppa").tap();
  prova(`${namn}: menyn börjar överst`, await topp() === 0, `${await topp()}`);
  await botten();
  await page.locator("#bBok").tap();
  prova(`${namn}: träningsboken börjar överst`, await topp() === 0, `${await topp()}`);
  dolda = await framme(["tbTillbaka"]);
  prova(`${namn}: träningsbokens Tillbaka syns och tar trycket`, dolda.length === 0, dolda.join(", "));

  await page.evaluate(() => { document.getElementById("sheet").scrollTop = 0; banbyggeOppna("ridhus"); });
  prova(`${namn}: banbyggaren är öppen`, await page.evaluate(() => !!document.getElementById("bbRid")));
  dolda = await framme(["bbStang"]);
  prova(`${namn}: banbyggarens Stäng syns och tar trycket`, dolda.length === 0, dolda.join(", "));
  /* Utebanan: där är duken högst i rutan, och den får sin höjd efter resten. */
  const bana = await page.evaluate(() => { banbyggeOppna("utebana"); const s = document.getElementById("sheet");
    s.scrollTop = 1e6; const fore = s.scrollTop; document.getElementById("bbSpara").click(); return [fore, s.scrollTop]; });
  prova(`${namn}: att spara en bana flyttar inte rullningen`, Math.abs(bana[0] - bana[1]) <= 1, bana.join(" → "));
  const om = await page.evaluate(() => { const s = document.getElementById("sheet");
    const oppna = () => { visaSkaparen("spel"); return s.scrollTop; };
    overlay(false); oppna(); s.scrollTop = 1e6; overlay(false); return oppna(); });
  prova(`${namn}: en stängd ruta börjar överst när den öppnas igen`, om === 0, `${om}`);
  await page.close();
}

/* RESERVNAMNET I NAMNFÄLTEN (#475). Den som hoppat över skaparen heter
   «Ryttaren» i sparfilen. Fälten visar namnet på spelarens språk, men det
   som sparas och skickas till kontot är fortfarande reservnamnet. */
for (const [sprak, reserv] of [["en", "The rider"], ["sv", "Ryttaren"]]) {
  console.log(`\n── reservnamnet (${sprak}) ──`);
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, hasTouch: true });
  page.on("pageerror", e => { console.error("PAGEERROR", e.message); fel++; });
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: "load" });
  await page.waitForTimeout(800);
  const r = await page.evaluate(async sprak => {
    window.SPRAKET = sprak;
    const $ = id => document.getElementById(id), ut = {};
    const skriv = (id, t) => { $(id).value = t; $(id).dispatchEvent(new Event("input")); };
    SKAP.utkast = null; visaSkaparen("meny");
    ut.ny = $("skapNamnFalt").value;
    $("bSkapHoppa").click();
    ut.sparat = SPAR.jag.namn;
    ut.konto = $("synkNamn").value;
    /* Registreringen med en attrapp för servern: inget lämnar sidan. */
    const riktig = window.fetch, skickat = [];
    window.fetch = async (u, o) => { skickat.push([String(u), o && o.body]);
      return new Response(JSON.stringify(String(u).includes("signup")
        ? { access_token: "x", user: { id: "1", email: "a@b.se" } } : []), { status: 200 }); };
    $("synkEpost").value = "a@b.se"; $("synkLosen").value = "hemligt";
    await $("bSynkNy").onclick();
    window.fetch = riktig;
    const kropp = del => JSON.parse((skickat.find(x => x[0].includes(del)) || [0, "null"])[1]);
    ut.skickat = (kropp("signup") || { data: {} }).data.namn;
    ut.rad = ((kropp("/ryttare") || [])[0] || {}).namn;
    ut.besked = synkInfoText();
    window.SPRAKET = sprak === "en" ? "sv" : "en";
    ut.byte = synkInfoText();
    window.SPRAKET = sprak;
    synkSparaSession(null); SYNK.status = "ute";
    visaSkaparen("meny");
    ut.andra = $("skapNamnFalt").value;
    const text = []; ritaSkapNamn({ fillText: t => text.push(t) }, SKAP.utkast, 100, 100);
    ut.figur = text[0];
    skriv("skapNamnFalt", ut.andra + "x"); skriv("skapNamnFalt", ut.andra);
    $("bSkapKlar").click();
    ut.igen = SPAR.jag.namn;
    visaSkaparen("meny"); skriv("skapNamnFalt", "Vera"); $("bSkapKlar").click();
    ut.eget = [SPAR.jag.namn, $("synkNamn").value];
    return ut;
  }, sprak);
  prova(`${sprak}: en ny spelare ser ett tomt namnfält`, r.ny === "", r.ny);
  prova(`${sprak}: skaparens fält, figuren och kontot visar «${reserv}»`,
    r.andra === reserv && r.figur === reserv && r.konto === reserv, [r.andra, r.figur, r.konto].join(" · "));
  prova(`${sprak}: beskedet efter registreringen visar «${reserv}»`, r.besked.includes(reserv), r.besked);
  prova(`${sprak}: beskedet följer med ett språkbyte`,
    r.byte === (sprak === "en" ? "Inloggad som Ryttaren." : "Logged in as The rider."), r.byte);
  prova(`${sprak}: sparfilen och kontot bär «Ryttaren»`,
    [r.sparat, r.skickat, r.rad, r.igen].every(n => n === "Ryttaren"), [r.sparat, r.skickat, r.rad, r.igen].join(" · "));
  prova(`${sprak}: ett eget namn är oförändrat`, r.eget.every(n => n === "Vera"), r.eget.join(" · "));
  await page.close();
}

console.log(fel ? `\n${fel} FEL` : "\nALLA SKAPARKONTROLLER OK");
await browser.close(); srv.close();
process.exit(fel ? 1 : 0);
