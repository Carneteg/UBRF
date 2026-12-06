/* INREDNINGEN SOM TRIPO-MODELLER (Tobias 2026-12-06).

   Tripo gör formen; datan (src/inredning.js) bestämmer VAD som står VAR
   och hur stort. Provet mäter det löftet i det byggda spelet, utan
   brytare, i stallet och i ridhuset:

     · varje modell i V3D_INRED används av minst en post, och varje post
       den matchar ritas med modellen;
     · varje modells gränslåda i världen är postens egen låda: mitten
       inom 2 cm av postens golvmitt, underkanten på z0, höjden h, och
       bredd/djup b och d längs postens riktning (inom 2 cm);
     · texturerna blir «klara», och inga fel på sidan.

   Falsifiering (ska ge RÖTT):
     --muter-matt   modellen skalas inte in i måtten
     --muter-lage   modellen ställs i origo i stället för på sin plats
   (--muter-matt fångar också läktarbänkarna, som skalas med samma rad.)

   Kör: python3 tools/build.py && node tools/inredningsmodelltest.mjs */
import { chromium } from "playwright";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = new Set(process.argv.slice(2));
const PORT = +(process.env.PORT || 8816);
let fel = 0;
const prova = (namn, ok, detalj = "") => {
  console.log(`  ${ok ? "OK  " : "FEL "} ${namn}${detalj ? " — " + detalj : ""}`);
  if (!ok) fel++;
};
let html = fs.readFileSync(path.join(ROT, "dist/ridskolan.html"), "utf8");
const byt = (fran, till) => {
  if (html.split(fran).length !== 2) { console.error("FEL  mutationen hittar inte sin rad: " + fran); process.exit(2); }
  html = html.replace(fran, till);
};
if (arg.has("--muter-matt")) { console.log("MUTATION: modellen skalas inte in i måtten");
  byt("const sx=b/((hi[0]-lo[0])||1), sy=h/((hi[1]-lo[1])||1), sz=d/((hi[2]-lo[2])||1);", "const sx=1, sy=1, sz=1;"); }
if (arg.has("--muter-lage")) { console.log("MUTATION: modellen ställs i origo");
  byt("const B=v3dInredNat(o,km,mat), nat=GL.nat(B);", "const B=v3dInredNat(o,km,M4.rotY(Math.PI/2-o.rikt)), nat=GL.nat(B);"); }

const srv = http.createServer((q, r) => { r.writeHead(200, { "content-type": "text/html" }); r.end(html); });
await new Promise(r => srv.listen(PORT, r));
const exe = process.env.CHROMIUM || "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const browser = await chromium.launch({ executablePath: fs.existsSync(exe) ? exe : undefined,
  args: ["--use-angle=swiftshader", "--no-sandbox", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const sidfel = []; page.on("pageerror", e => sidfel.push(e.message));
  await page.goto(`http://localhost:${PORT}/ridskolan.html`, { waitUntil: "load" });
  await page.waitForTimeout(800);
  await page.evaluate(() => { overlay(false); SPAR.pass = 3; startaVandring(); });
  const anvanda = new Set();
  for (const scen of ["stallinne", "ridhusinne"]) {
    console.log(`·  ${scen}`);
    await page.evaluate(sc => { V3D.fast = null;
      const S = sc === "stallinne" ? STALLINNE : RIDHUSINNE;
      gaTill(sc, sc === "stallinne" ? { x: (S.gangar.A.x0 + S.gangar.A.x1) / 2, y: S.boxStartY + 6, rikt: Math.PI / 2 } : undefined); }, scen);
    await page.waitForFunction(sc => V3D.plats === sc && (V3D.bild || 0) > 3, scen, { timeout: 60000, polling: 50 });
    await page.waitForTimeout(400);
    const r = await page.evaluate(sc => {
      const poster = inredningFor(sc);
      const matchar = poster.filter(o => V3D_INRED.some(k => k.id.test(o.id))).map(o => o.id);
      return { modeller: V3D.inredModeller, matchar, poster: poster.map(o => ({ id: o.id, pos: o.pos, rikt: o.rikt, z0: o.z0 || 0, matt: o.matt })) };
    }, scen);
    const ritade = new Set(r.modeller.map(m => m.id));
    r.modeller.forEach(m => anvanda.add(m.fil));
    prova("varje post som har en modell ritas med den", r.matchar.length > 0 && r.matchar.every(id => ritade.has(id)),
      `${r.modeller.length} av ${r.matchar.length} · ${[...new Set(r.modeller.map(m => m.fil))].join(", ")}`);
    const avvik = [];
    for (const m of r.modeller) {
      const o = r.poster.find(p => p.id === m.id);
      const c = Math.cos(o.rikt), s = Math.sin(o.rikt);
      /* Postens låda i världen: bredd b längs fronten, djup d mot framsidan. */
      const bx = Math.abs(o.matt.b * s) + Math.abs(o.matt.d * c), bz = Math.abs(o.matt.b * c) + Math.abs(o.matt.d * s);
      const vant = { lo: [o.pos[0] - bx / 2, o.z0, o.pos[1] - bz / 2], hi: [o.pos[0] + bx / 2, o.z0 + o.matt.h, o.pos[1] + bz / 2] };
      const d = Math.max(...[0, 1, 2].flatMap(k => [Math.abs(m.lo[k] - vant.lo[k]), Math.abs(m.hi[k] - vant.hi[k])]));
      if (d > 0.02) avvik.push(`${m.id} ${(d * 100).toFixed(1)} cm`);
    }
    prova("varje modell fyller exakt postens låda (inom 2 cm)", avvik.length === 0, avvik.join(" · ") || `${r.modeller.length} modeller`);
    if (scen === "ridhusinne") {
      /* Läktarbänkarna ur Tripo: ett bänksteg per rad och längd, i radens
         låda ur laktarRader (bredd längs läktaren, djup in, höjd från däcket). */
      const lb = await page.evaluate(() => V3D.laktarBankar || []);
      const fel2 = lb.filter(q => { const v = q.vant;
        const ex = [v.x - v.d / 2, v.z0, v.y - v.b / 2], hx = [v.x + v.d / 2, v.z0 + v.h, v.y + v.b / 2];
        return [0, 1, 2].some(k => Math.abs(q.lo[k] - ex[k]) > 0.02 || Math.abs(q.hi[k] - hx[k]) > 0.02); });
      prova("läktarbänkarna ritas som modell och fyller radernas lådor (inom 2 cm)", lb.length > 0 && fel2.length === 0,
        `${lb.length} bänksteg${fel2.length ? " · " + fel2.length + " fel" : ""}`);
    }
  }
  const alla = await page.evaluate(() => V3D_INRED.map(k => k.fil));
  prova("varje modell i V3D_INRED används", alla.every(f => anvanda.has(f)), alla.filter(f => !anvanda.has(f)).join(", ") || "alla");
  await page.waitForFunction(f => f.every(n => (GL.texturLage()[n.replace(".glb", ".jpg")] || "") === "klar" || !GL.texturLage()[n.replace(".glb", ".jpg")]), alla, { timeout: 20000 }).catch(() => {});
  const lage = await page.evaluate(f => f.map(n => [n, GL.texturLage()[n.replace(".glb", ".jpg")]]), alla);
  const inte = lage.filter(([, l]) => l && l !== "klar");
  prova("texturerna blir «klara»", inte.length === 0, inte.map(([n, l]) => `${n}: ${l}`).join(", ") || "alla som begärts");
  prova("inga fel på sidan", sidfel.length === 0, sidfel.join(" | ") || "inga");
  await page.close();
} catch (e) {
  console.error(e); fel++;
} finally {
  await browser.close(); srv.close();
}
console.log(fel ? `\nRÖTT: ${fel} fel` : "\nGRÖNT");
process.exit(fel ? 1 : 0);
