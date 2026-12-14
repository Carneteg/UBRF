/* LIV I STILLHET OCH SVANSEN (Tobias 2026-12-06: «mer liv i stillhet»,
   «mjukare rörelser»). Mäter modellhästens pose direkt (s3HastStyr):

     · de första sekunderna efter halt är hon som förut (idle 0);
     · sedan vilar hon: ett bakben lyfts på tån, och vilket byts över tid;
     · hon sänker huvudet och nosar då och då;
     · svansen slår när hon vilar, och bärs högre i galopp än i trav.

   Falsifiering (ska ge RÖTT):
     --muter-vila   vilan startar aldrig

   Kör: python3 tools/build.py && node tools/hastvilatest.mjs */
import { chromium } from "playwright";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = new Set(process.argv.slice(2));
const PORT = +(process.env.PORT || 8821);
let fel = 0;
const prova = (namn, ok, detalj = "") => { console.log(`  ${ok ? "OK  " : "FEL "} ${namn}${detalj ? " — " + detalj : ""}`); if (!ok) fel++; };
let html = fs.readFileSync(path.join(ROT, "dist/ridskolan.html"), "utf8");
const byt = (fran, till) => { if (html.split(fran).length !== 2) { console.error("FEL  mutationen hittar inte sin rad: " + fran); process.exit(2); } html = html.replace(fran, till); };
if (arg.has("--muter-vila")) { console.log("MUTATION: vilan startar aldrig");
  byt("return s3ViloPose(t);", "return {idle:0, idleT:t};"); }
const srv = http.createServer((q, r) => { r.writeHead(200, { "content-type": "text/html" }); r.end(html); });
await new Promise(r => srv.listen(PORT, r));
const exe = process.env.CHROMIUM || "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const browser = await chromium.launch({ executablePath: fs.existsSync(exe) ? exe : undefined, args: ["--use-angle=swiftshader", "--no-sandbox", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
  const sidfel = []; page.on("pageerror", e => sidfel.push(e.message));
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: "load" });
  await page.waitForTimeout(800);
  const r = await page.evaluate(async () => {
    overlay(false); SPAR.pass = 3; startaVandring();
    G.hastId = Object.keys(HORSES).find(id => s3HmFor(HORSES[id]).fil === S3_HASTMODELL);
    G.ride = nyState(G.dagsform, 0.5, G.sadellage); G.ride.gangart = "halt"; G.ride.tempo = 0;
    const C = S3HM; let m = null;
    for (let i = 0; i < 100 && !(m = glbLas(C.fil)); i++) await new Promise(r => setTimeout(r, 100));
    const V = glbVila(m);
    const pose = (o) => { const K = s3HastKropp(o), bas = s3HastBas(o, K); return s3HastStyr(m, V, o, K, bas, C); };
    const N = m.nod, hu = N[C.huvud[0]], sv = N[C.svans[0]];
    const lage = (tid) => { G.t = tid; const o = s3MittEkipage(); const p = pose(o);
      return { idle: o.idle, mal: p.mal.map(q => q[1]), huvud: p.styr.sikta[hu], svans: p.styr.sikta[sv] }; };
    S3.stillSedan = null; G.t = 100;
    lage(100);                                  // stannar vid t = 100
    const tidig = lage(101), vila = lage(108), vila2 = lage(122);
    const svansar = []; for (let t = 104; t < 111; t += 0.1) svansar.push(lage(t).svans[0]);
    const huvuden = []; for (let t = 104; t < 116; t += 0.25) huvuden.push(lage(t).huvud[1]);
    const gang = (ga) => { const o = { ...s3MittEkipage(), gangart: ga, gangVikt: undefined, fas: 0.25, idle: 0 }; return pose(o).styr.sikta[sv][1]; };
    const byte=[113.98,114,114.02].map(t=>lage(t).mal.slice(2));
    return { byte, tidig, vila, vila2, svansSpann: Math.max(...svansar) - Math.min(...svansar),
      huvudSpann: Math.max(...huvuden) - Math.min(...huvuden), galopp: gang("galopp"), trav: gang("trav") };
  });
  const bak = (x) => [x.mal[2], x.mal[3]];
  const lyft = (x) => Math.abs(x.mal[2] - x.mal[3]);
  prova("de första sekunderna efter halt vilar hon inte", r.tidig.idle === 0 && lyft(r.tidig) < 0.005, `idle ${r.tidig.idle} · bakhovarna ${bak(r.tidig).map(v => v.toFixed(3))}`);
  prova("sedan vilar hon ett bakben på tån", r.vila.idle === 1 && lyft(r.vila) > 0.015, `skillnad ${lyft(r.vila).toFixed(3)}`);
  prova("vilande ben byts över tid", Math.sign(r.vila.mal[2] - r.vila.mal[3]) !== Math.sign(r.vila2.mal[2] - r.vila2.mal[3]), `t 108: ${bak(r.vila).map(v => v.toFixed(3))} · t 122: ${bak(r.vila2).map(v => v.toFixed(3))}`);
  prova("båda bakhovarna står nere vid benbytet utan hopp",
    r.byte.every(par=>par.every((y,i)=>Math.abs(y-bak(r.tidig)[i])<.001)));
  prova("hon sänker huvudet och nosar då och då", r.huvudSpann > 0.03, `huvudets höjd varierar ${r.huvudSpann.toFixed(3)}`);
  prova("svansen slår när hon vilar", r.svansSpann > 0.02, `spann ${r.svansSpann.toFixed(3)}`);
  prova("svansen bärs högre i galopp än i trav", r.galopp > r.trav + 0.01, `galopp ${r.galopp.toFixed(3)} · trav ${r.trav.toFixed(3)}`);
  prova("inga fel på sidan", sidfel.length === 0, sidfel.join(" | ") || "inga");
} catch (e) { console.error(e); fel++; }
finally { await browser.close(); srv.close(); }
console.log(fel ? `\nRÖTT: ${fel} fel` : "\nGRÖNT");
process.exit(fel ? 1 : 0);
