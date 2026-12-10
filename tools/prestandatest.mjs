/* PRESTANDAN I STALLGÅNGEN, MED OCH UTAN ?realism=1.

   Mäter från kamera STALL-GANG-A, i en riktig webbläsare (SwiftShader i
   CI och i molnet — talen är RELATIVA, inte en telefon):
     · bildrutor per sekund under en fast mätperiod,
     · ritanrop och trianglar i en bildruta (GL.senast, räknas i GL.rita).

   Provet (det som kan bli rött) gäller de DETERMINISTISKA talen —
   ritanrop och trianglar — inte bildrutetakten, som varierar mellan
   körningar och maskiner:
     · räknaren fungerar (talen är större än noll i båda lägena),
     · med brytaren får stallgången högst BUDGET_ANROP fler ritanrop än
       utan, och högst BUDGET_TRI trianglar totalt.
   Bildrutetakten skrivs ut för rapporten.

   --ablation  mäter dessutom med en del i taget avstängd (boxhästarna,
               figurerna, provskuggaren), för att se vad varje del kostar.
               Bara rapport, inget prov.
   --muter-budget  (falsifiering) ritar boxhästarna del för del igen.

   Kör: python3 tools/build.py && node tools/prestandatest.mjs [--ablation] */
import { chromium } from "playwright";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { lasKameror, stallKamera } from "./qa-webb.mjs";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = new Set(process.argv.slice(2));
const PORT = +(process.env.PORT || 8811);
const MAT_MS = +(process.env.MAT_MS || 6000);
/* Budgeten för brytarläget. Satt efter mätningen 2026-12-06 och
   redovisad i docs/ACTIVE-GATE.md. */
/* Mätt 2026-12-06 efter bakningen: +62 ritanrop och 98k trianglar med
   brytaren (utan bakning: +207). Budgeten har marginal för brus i vad
   som syns, men inte för att boxhästarna ritas del för del igen. */
const BUDGET_ANROP = +(process.env.BUDGET_ANROP || 110);
/* Höjd 2026-12-06 när hästarna blev modeller som standard (Tobias):
   varje hel häst är 11 756 trianglar, och stallgången har sex boxhästar
   plus de andra. Uppmätt 144k med brytaren (101k före); bildrutorna
   14,6 → 12,6 b/s med brytaren och 21,1 → 20,1 utan (SwiftShader).
   Taket fångar fortfarande att en tung modell eller fler hela hästar
   smyger in.
   2026-12-06 (inredningen ur Tripo): 150 000 → 160 000. Stallets 18
   föremål med modeller (soffor, bord, träponny, teorisalens bord och tio
   stolar) lägger till ungefär 13 000 trianglar i båda lägena; stolen är
   redan omgjord med högst 400 ytor. Med brytaren 153 926, 13,5 b/s, och
   utan 20,9 b/s (SwiftShader). */
const BUDGET_TRI = +(process.env.BUDGET_TRI || 160000);
let fel = 0;
const prova = (namn, ok, detalj = "") => {
  console.log(`  ${ok ? "OK  " : "FEL "} ${namn}${detalj ? " — " + detalj : ""}`);
  if (!ok) fel++;
};

const bas = fs.readFileSync(path.join(ROT, "dist/ridskolan.html"), "utf8");
const byt = (html, fran, till) => {
  if (html.split(fran).length !== 2) { console.error("FEL  hittar inte raden: " + fran); process.exit(2); }
  return html.replace(fran, till);
};
/* Ablationerna: textersättningar i den serverade kopian. */
const VARIANTER = {
  hel: h => h,
  "utan boxhästar": h => byt(h, "if(bak)v3dRitaBakad(bak); else s3RitaHast(arg);", ""),
  "utan figurer": h => byt(h, "function v3dFigur(o){", "function v3dFigur(o){return;"),
  "utan provskuggare": h => byt(h, "const lin=ljus.linjar===true&&!!this._prov;", "const lin=false;"),
  "utan världsläge": h => byt(h, "if(uTexVarld.x > 0.0){", "if(false){"),
};
let html0 = bas;
if (arg.has("--muter-budget")) {
  console.log("MUTATION: boxhästarna ritas del för del igen (inte bakade)");
  html0 = byt(html0, "if(bak)v3dRitaBakad(bak); else s3RitaHast(arg);", "s3RitaHast(arg);");
}
let aktuell = html0;
const srv = http.createServer((q, r) => { r.writeHead(200, { "content-type": "text/html" }); r.end(aktuell); });
await new Promise(r => srv.listen(PORT, r));
const exe = process.env.CHROMIUM || "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const browser = await chromium.launch({ executablePath: fs.existsSync(exe) ? exe : undefined,
  args: ["--use-angle=swiftshader", "--no-sandbox", "--enable-unsafe-swiftshader"] });
const KAMERA = lasKameror().find(k => k.id === "STALL-GANG-A");

async function mat(html, fraga) {
  aktuell = html;
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const sidfel = []; page.on("pageerror", e => sidfel.push(e.message));
  await page.goto(`http://localhost:${PORT}/ridskolan.html?fps=1${fraga}`, { waitUntil: "load" });
  await page.waitForTimeout(1000);
  await page.evaluate(() => { overlay(false); SPAR.pass = 3; startaVandring(); });
  await stallKamera(page, KAMERA, 1500);
  await page.evaluate(() => { BILDMATARE.rutor.length = 0; });
  await page.waitForTimeout(MAT_MS);
  const v = await page.evaluate(() => bildmatareLas());
  await page.close();
  return { ...v, sidfel };
}
const fmt = v => `${v.fps.toFixed(1)} b/s · ${v.anrop} ritanrop · ${Math.round(v.tri / 1000)}k trianglar`;

try {
  console.log("1  stallgången, STALL-GANG-A");
  const av = await mat(html0, "&realism=0");
  const pa = await mat(html0, "&realism=1");
  console.log(`     utan brytare: ${fmt(av)}`);
  console.log(`     med brytare:  ${fmt(pa)}`);
  prova("räknaren fungerar i båda lägena", av.anrop > 0 && av.tri > 0 && pa.anrop > 0 && pa.tri > 0);
  prova(`med brytaren högst ${BUDGET_ANROP} ritanrop fler än utan`, pa.anrop - av.anrop <= BUDGET_ANROP,
    `${pa.anrop - av.anrop} fler (${av.anrop} → ${pa.anrop})`);
  prova(`med brytaren högst ${BUDGET_TRI} trianglar`, pa.tri <= BUDGET_TRI, `${Math.round(pa.tri)}`);
  prova("inga fel på sidan", av.sidfel.length + pa.sidfel.length === 0, [...av.sidfel, ...pa.sidfel].join(" | ") || "inga");

  if (arg.has("--ablation")) {
    console.log("2  ablation, med brytaren (bara rapport)");
    for (const [namn, f] of Object.entries(VARIANTER)) {
      if (namn === "hel") continue;
      const v = await mat(f(html0), "&realism=1");
      console.log(`     ${namn.padEnd(18)} ${fmt(v)}`);
    }
  }
} catch (e) {
  prova("provet kördes till slut", false, String(e && e.message || e).slice(0, 300));
} finally {
  await browser.close(); srv.close();
}
if (fel) { console.log(`${fel} FEL`); process.exit(1); }
console.log("ALLA OK");
