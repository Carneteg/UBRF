/* HÄSTMODELL UR GLB — läsare, skinning och Jack i sin box (2026-12-06).

   Del 1, utan webbläsare (node vm, samma src/modell.js som spelet):
     · modellen läses: hörn, leder och skrittanimationen finns;
     · VILOPOSEN återger modellens egna hörn (största avvikelse < 0,1 mm)
       — det visar att skelettets matriser och de inversa
       bindningsmatriserna räknas rätt;
     · blandningen w = 0 är exakt viloposen;
     · skritten rör benen (de nedre hörnen flyttar sig minst 5 cm mellan
       två lägen i cykeln) och cykeln sluter sig (t = 0 och t = längden
       ger samma pose, så att två cykler i rad inte hoppar);
     · ingen pose sjunker mer än 10 cm under golvet före lyftet.
   Del 2, i webbläsaren (det byggda spelet):
     · UTAN ?realism=1 läses ingen modell och Jack ritas som förut;
     · MED brytaren ritas Jack som modell i den box datan ger honom,
       texturen hast-jack.jpg blir «klar», och inga fel på sidan;
     · över en hel period (stå, gå, stå …) ligger hela kroppen —
       nosen, svansroten och båda sidorna — inne i boxen.

   Falsifiering (ska ge RÖTT):
     --muter-ibm     bindningsmatriserna ignoreras (viloposen spricker)
     --muter-lacka   modellen ritas utan brytare
     --muter-radie   Jack går i en cirkel som är större än boxen

   Kör: python3 tools/build.py && node tools/hastmodelltest.mjs */
import { chromium } from "playwright";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = new Set(process.argv.slice(2));
const PORT = +(process.env.PORT || 8814);
let fel = 0;
const prova = (namn, ok, detalj = "") => {
  console.log(`  ${ok ? "OK  " : "FEL "} ${namn}${detalj ? " — " + detalj : ""}`);
  if (!ok) fel++;
};
const byt = (text, fran, till) => {
  if (text.split(fran).length !== 2) { console.error("FEL  mutationen hittar inte sin rad: " + fran); process.exit(2); }
  return text.replace(fran, till);
};

/* ── Del 1: läsaren och skinningen ─────────────────────────────── */
let kod = fs.readFileSync(path.join(ROT, "src/modell.js"), "utf8");
if (arg.has("--muter-ibm")) {
  console.log("MUTATION: bindningsmatriserna ignoreras");
  kod = byt(kod, "glbMul(m.varld[m.leder[j]],m.ibm.subarray(j*16,j*16+16),m.ledM[j]);", "m.ledM[j].set(m.varld[m.leder[j]]);");
}
const glb = fs.readFileSync(path.join(ROT, "assets/modeller/hast-jack.glb")).toString("base64");
const ctx = { window: { MODELL_DATA: { "hast-jack.glb": glb } }, atob, TextDecoder, Math, Float32Array, console };
vm.createContext(ctx);
vm.runInContext(kod + ";this.glbLas=glbLas;this.glbSkinna=glbSkinna;", ctx);

console.log("1  LÄSAREN OCH SKINNINGEN (node)");
const m = ctx.glbLas("hast-jack.glb");
prova("modellen läses", !!m && m.antal > 1000 && m.leder.length > 10 && m.anim.length === 1 && m.langd > 0.5,
  m ? `${m.antal} hörn · ${m.leder.length} leder · ${m.anim.map(a => a.namn).join(", ")} ${m.langd.toFixed(2)} s` : "ingen modell");
const kopia = u => ({ p: Float32Array.from(u.p), n: Float32Array.from(u.n), minY: m.minY });
const avvik = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) d = Math.max(d, Math.abs(a[i] - b[i])); return d; };
const vila = kopia(ctx.glbSkinna(m, 0, null));
prova("viloposen återger modellens egna hörn (< 0,1 mm)", avvik(vila.p, m.pos) < 1e-4, `största avvikelse ${(avvik(vila.p, m.pos) * 1000).toFixed(4)} mm`);
const w0 = kopia(ctx.glbSkinna(m, 1.1, 0, 0));
prova("blandningen w = 0 är exakt viloposen", avvik(w0.p, vila.p) < 1e-6, `${avvik(w0.p, vila.p)}`);
const a0 = kopia(ctx.glbSkinna(m, 0, 0)), aH = kopia(ctx.glbSkinna(m, m.langd / 2, 0)), aL = kopia(ctx.glbSkinna(m, m.langd, 0));
let ben = 0;
for (let v = 0; v < m.antal; v++) if (m.pos[v * 3 + 1] < 0.4)
  ben = Math.max(ben, Math.hypot(a0.p[v * 3] - aH.p[v * 3], a0.p[v * 3 + 1] - aH.p[v * 3 + 1], a0.p[v * 3 + 2] - aH.p[v * 3 + 2]));
prova("skritten rör benen (minst 5 cm mellan två lägen i cykeln)", ben > 0.05, `${(ben * 100).toFixed(1)} cm`);
prova("cykeln sluter sig (t = 0 och t = längden, < 1 mm)", avvik(a0.p, aL.p) < 1e-3, `${(avvik(a0.p, aL.p) * 1000).toFixed(3)} mm`);
let djupast = 0;
for (let i = 0; i <= 26; i++) { ctx.glbSkinna(m, m.langd * i / 26, 0); djupast = Math.min(djupast, m.minY); }
prova("ingen pose sjunker mer än 10 cm under golvet före lyftet", djupast > -0.10, `${(djupast * 100).toFixed(1)} cm`);

/* ── Del 2: i spelet ─────────────────────────────────────────── */
let html = fs.readFileSync(path.join(ROT, "dist/ridskolan.html"), "utf8");
if (arg.has("--muter-lacka")) {
  console.log("MUTATION: modellen ritas utan brytare");
  html = byt(html, "if(V3DREAL&&rad[i]===V3D_JACK.id){", "if(rad[i]===V3D_JACK.id){");
}
if (arg.has("--muter-radie")) {
  console.log("MUTATION: Jack går i en cirkel som är större än boxen");
  html = byt(html, "cykler:2, radie:0.45,", "cykler:2, radie:1.6,");
}
const srv = http.createServer((q, r) => { r.writeHead(200, { "content-type": "text/html" }); r.end(html); });
await new Promise(r => srv.listen(PORT, r));
const exe = process.env.CHROMIUM || "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const browser = await chromium.launch({ executablePath: fs.existsSync(exe) ? exe : undefined,
  args: ["--use-angle=swiftshader", "--no-sandbox", "--enable-unsafe-swiftshader"] });

async function vidBoxen(fraga) {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const sidfel = []; page.on("pageerror", e => sidfel.push(e.message));
  await page.goto(`http://localhost:${PORT}/ridskolan.html${fraga}`, { waitUntil: "load" });
  await page.waitForTimeout(800);
  await page.evaluate(() => { overlay(false); SPAR.pass = 3; startaVandring(); });
  /* Ställ spelaren i gången framför Jacks box, ur samma data som ritar den. */
  const box = await page.evaluate(() => {
    const S = STALLINNE, rid = Object.keys(S.boxar).find(k => S.boxar[k].includes("blackrock_jack"));
    const rad = S.rader.find(r => r.id === rid), i = S.boxar[rid].indexOf("blackrock_jack");
    const fx = boxFrontX(rad), my = boxY(i, rid);
    V3D.fast = null;
    gaTill("stallinne", { x: fx + rad.vetter * 1.3, y: my, rikt: 0 });
    V3D.fast = { x: fx + rad.vetter * 0.9, y: 3.6, z: my + 1.6, tx: fx - rad.vetter * 1.7, ty: 0.5, tz: my };
    return { rid, i, x0: rad.x0, x1: rad.x0 + rad.djup, z0: my - S.boxB / 2, z1: my + S.boxB / 2 };
  });
  await page.waitForFunction(() => V3D.plats === "stallinne" && (V3D.bild || 0) > 3, null, { timeout: 60000, polling: 50 });
  await page.waitForTimeout(600);
  return { page, sidfel, box };
}

try {
  console.log("2  UTAN BRYTARE");
  {
    const { page, sidfel } = await vidBoxen("");
    const m2 = await page.evaluate(() => ({ jack: V3D.jack, lasta: Object.keys(GLB_CACHE) }));
    /* Personerna (folk-*.glb) läses som standard sedan 2026-12-06; Jacks
       modell ska fortfarande bara läsas med brytaren. */
    prova("Jack ritas inte som modell, och hans modell läses inte", !m2.jack && !m2.lasta.includes("hast-jack.glb"),
      `jack: ${JSON.stringify(m2.jack)} · lästa: ${m2.lasta.join(", ") || "inga"}`);
    prova("inga fel på sidan", sidfel.length === 0, sidfel.join(" | ") || "inga");
    await page.close();
  }
  console.log("3  MED ?realism=1, vid Jacks box");
  {
    const { page, sidfel, box } = await vidBoxen("?realism=1");
    await page.waitForFunction(() => GL.texturLage()["hast-jack.jpg"] === "klar", null, { timeout: 30000 }).catch(() => {});
    const j = await page.evaluate(() => ({ jack: V3D.jack, tex: GL.texturLage()["hast-jack.jpg"] }));
    prova("Jack ritas som modell i boxen ur datan", !!j.jack && j.jack.box === `${box.rid}:${box.i}`,
      j.jack ? `${j.jack.box} (datan: ${box.rid}:${box.i}) · ${j.jack.tri} trianglar` : "ritades inte");
    prova("texturen hast-jack.jpg är «klar»", j.tex === "klar", j.tex || "aldrig begärd");
    /* Hela kroppen i boxen över en hel period: nos/svansrot (±halva
       längden längs riktningen) och båda sidorna (±halva bredden). */
    const svep = await page.evaluate(() => {
      const m = glbLas(V3D_JACK.modell), S = STALLINNE;
      const rid = Object.keys(S.boxar).find(k => S.boxar[k].includes("blackrock_jack"));
      const rad = S.rader.find(r => r.id === rid), i = S.boxar[rid].indexOf("blackrock_jack");
      let mx = [Infinity, -Infinity, Infinity, -Infinity], gick = 0;
      const per = V3D_JACK.sta + V3D_JACK.cykler * m.langd;
      for (let k = 0; k <= 400; k++) {
        const L = v3dJackLage(rad, i, per * 4 * k / 400, m.langd); if (L.gar) gick++;
        const c = Math.cos(L.rikt), s = Math.sin(L.rikt);
        for (const [f, sd] of [[1.0, 0.42], [1.0, -0.42], [-1.0, 0.42], [-1.0, -0.42]]) {
          const x = L.x + f * c - sd * s, z = L.z + f * s + sd * c;
          mx = [Math.min(mx[0], x), Math.max(mx[1], x), Math.min(mx[2], z), Math.max(mx[3], z)];
        }
      }
      return { mx, gick };
    });
    const [ax0, ax1, az0, az1] = svep.mx;
    const inne = ax0 >= box.x0 && ax1 <= box.x1 && az0 >= box.z0 && az1 <= box.z1;
    prova("hela kroppen ligger inne i boxen under fyra perioder", inne,
      `kropp x ${ax0.toFixed(2)}–${ax1.toFixed(2)} (box ${box.x0.toFixed(2)}–${box.x1.toFixed(2)}) · z ${az0.toFixed(2)}–${az1.toFixed(2)} (box ${box.z0.toFixed(2)}–${box.z1.toFixed(2)})`);
    prova("KONTROLL: han går en del av tiden och står en del", svep.gick > 20 && svep.gick < 380, `${svep.gick} av 401 lägen går`);
    prova("inga fel på sidan", sidfel.length === 0, sidfel.join(" | ") || "inga");
    await page.close();
  }
} catch (e) {
  prova("provet kördes till slut", false, String(e && e.message || e).slice(0, 300));
} finally {
  await browser.close(); srv.close();
}
if (fel) { console.log(`${fel} FEL`); process.exit(1); }
console.log("ALLA OK");
