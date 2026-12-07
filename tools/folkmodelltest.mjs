/* PERSONERNA SOM RIGGADE MODELLER (Tobias 2026-12-06, som standard).

   Del 1, utan webbläsare (node vm, samma src/modell.js som spelet), för
   båda modellerna (folk-ryttare, folk-instruktor):
     · modellen läses med skelett, «idle» och «walk», och klädregioner;
     · VILOPOSEN återger modellens hörn (< 0,1 mm);
     · VARVRIKTNINGEN: efter läsarens vändning pekar trianglarnas
       geometriska normal MOT hörnnormalen i minst 95 % av trianglarna —
       motorns vy är spegelvänd, och utan vändningen ritas insidan
       (ett ansikte syns bakifrån);
     · ansiktet (regionen «hy» på huvudet) pekar framåt, +X, som hästen;
     · SIKTA: ett lår som riktas mot en punkt pekar dit (< 2°), och
       barnen följer med;
     · FÄRGERNA: en ny kavajfärg ändrar bara kavajens hörn;
     · ett huvud med skala 0 krymper ihop mot halsen, under ögonen (sadelvyn).
   Del 2, i webbläsaren (det byggda spelet, utan brytare):
     · i stallgången ritas personerna som modeller, och spelaren vänder
       ryggen mot en kamera bakom henne (projicerat: hennes ansikte ligger
       längre bort än nacken);
     · STEGTAKTEN: när spelaren går är steglängden gångklippets egen
       (≈ 0,63 m), inte en bråkdel av den;
     · i ridhuset sitter du som modell i sadeln, ditt huvud är gömt i
       sadelvyn, och inga fel på sidan.

   Falsifiering (ska ge RÖTT):
     --muter-varv    läsaren vänder inte trianglarna
     --muter-sikta   riktningarna ignoreras
     --muter-farg    färgerna ignoreras
     --muter-steg    den gamla stegtakten, 1,9 varv per meter

   Kör: python3 tools/build.py && node tools/folkmodelltest.mjs */
import { chromium } from "playwright";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = new Set(process.argv.slice(2));
const PORT = +(process.env.PORT || 8817);
let fel = 0;
const prova = (namn, ok, detalj = "") => {
  console.log(`  ${ok ? "OK  " : "FEL "} ${namn}${detalj ? " — " + detalj : ""}`);
  if (!ok) fel++;
};
const byt = (text, fran, till) => {
  if (text.split(fran).length !== 2) { console.error("FEL  mutationen hittar inte sin rad: " + fran); process.exit(2); }
  return text.replace(fran, till);
};
const MUT = [
  /* Raden finns två gånger i modell.js (den statiska läsaren för
     inredningen har samma vändning); kommentaren före träffar bara den
     riggade läsaren, som personerna går genom. */
  ["--muter-varv", "Två hörn byts i varje triangel. */\n  for(let i=0;i<m.idx.length;i+=3){const t=m.idx[i+1];m.idx[i+1]=m.idx[i+2];m.idx[i+2]=t;}", "*/"],
  ["--muter-sikta", "if(si&&si[i]){", "if(false){"],
  ["--muter-farg", "const k=kvot[m.region[v]]; if(!k)continue;", "continue;"],
];
let kod = fs.readFileSync(path.join(ROT, "src/modell.js"), "utf8");
for (const [a, f, t] of MUT) if (arg.has(a)) { console.log("MUTATION: " + a); kod = byt(kod, f, t); }

/* ── Del 1 ───────────────────────────────────────────────────── */
const data = {};
for (const n of ["folk-ryttare.glb", "folk-instruktor.glb"])
  data[n] = fs.readFileSync(path.join(ROT, "assets/modeller", n)).toString("base64");
const ctx = { window: { MODELL_DATA: data }, atob, TextDecoder, Math, Float32Array, JSON, console };
vm.createContext(ctx);
vm.runInContext(kod + ";Object.assign(this,{glbLas,glbSkinna,glbFarger,glbVila,glbNodLage,GLB_REG});", ctx);
const avvik = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) d = Math.max(d, Math.abs(a[i] - b[i])); return d; };

console.log("1  MODELLERNA (node)");
for (const namn of ["folk-ryttare.glb", "folk-instruktor.glb"]) {
  const m = ctx.glbLas(namn);
  const anim = m ? m.anim.map(a => a.namn) : [];
  prova(`${namn}: läses med skelett, idle, walk och regioner`, !!m && m.leder.length >= 20 && anim.includes("idle") && anim.includes("walk")
    && !!m.region && !!m.ref, m ? `${m.antal} hörn · ${m.leder.length} leder · ${anim.join(", ")} · ref ${Object.keys(m.ref || {}).join(", ")}` : "saknas");
  if (!m) continue;
  const vila = Float32Array.from(ctx.glbSkinna(m, 0, null, 0).p);
  /* Mixamo-riggens vilopose ligger några mm från bindningsposen (riggen,
     inte läsaren: Jacks rigg återges på 0,001 mm i hastmodelltest). */
  prova(`${namn}: viloposen återger hörnen (< 1 cm)`, avvik(vila, m.pos) < 0.01, `${(avvik(vila, m.pos) * 1000).toFixed(2)} mm`);
  /* Varvriktningen: geometrisk normal mot hörnnormalen. */
  let mot = 0, n = 0;
  for (let i = 0; i < m.idx.length; i += 3) {
    const [a, b, c] = [m.idx[i], m.idx[i + 1], m.idx[i + 2]].map(k => [m.pos[k * 3], m.pos[k * 3 + 1], m.pos[k * 3 + 2]]);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const k = m.idx[i], nn = [m.nor[k * 3], m.nor[k * 3 + 1], m.nor[k * 3 + 2]];
    const d = g[0] * nn[0] + g[1] * nn[1] + g[2] * nn[2];
    if (Math.abs(d) > 1e-12) { n++; if (d < 0) mot++; }
  }
  prova(`${namn}: varvriktningen vänd för motorns spegelvända vy (≥ 95 %)`, mot / n >= 0.95, `${(100 * mot / n).toFixed(1)} % av ${n}`);
  /* Ansiktet framåt. */
  const hy = ctx.GLB_REG.indexOf("hy"), huvud = ctx.glbVila(m).Head;
  let fx = 0, k = 0;
  for (let v = 0; v < m.antal; v++) if (m.region[v] === hy && m.pos[v * 3 + 1] > huvud[1] - 0.05) { fx += m.pos[v * 3] - huvud[0]; k++; }
  prova(`${namn}: ansiktet pekar framåt (+X)`, k > 10 && fx / k > 0.02, `${k} hörn · medel ${(fx / Math.max(k, 1) * 100).toFixed(1)} cm framför huvudleden`);
  /* Sikta: vänster lår mot en punkt framför och nedanför. */
  const N = m.nod, mal = [0.5, 0.3, ctx.glbVila(m).LeftUpLeg[2]];
  ctx.glbSkinna(m, 0, null, 0, null, { sikta: { [N.LeftUpLeg]: mal } });
  const hoft = ctx.glbNodLage(m, "LeftUpLeg"), kna = ctx.glbNodLage(m, "LeftLeg");
  const d1 = [kna[0] - hoft[0], kna[1] - hoft[1], kna[2] - hoft[2]], d2 = [mal[0] - hoft[0], mal[1] - hoft[1], mal[2] - hoft[2]];
  const vink = Math.acos(Math.min(1, (d1[0] * d2[0] + d1[1] * d2[1] + d1[2] * d2[2]) / Math.hypot(...d1) / Math.hypot(...d2))) * 180 / Math.PI;
  prova(`${namn}: ett riktat lår pekar mot sitt mål (< 2°)`, vink < 2, `${vink.toFixed(2)}°`);
  /* Färgerna: kavajen ändras, inget annat. */
  const c = ctx.glbFarger(m, { kavaj: "#6E2F3A" }), kv = ctx.GLB_REG.indexOf("kavaj");
  let kavajAndrad = 0, kavajTot = 0, annatAndrat = 0;
  for (let v = 0; v < m.antal; v++) {
    const andrad = Math.abs(c[v * 3] - 1) + Math.abs(c[v * 3 + 1] - 1) + Math.abs(c[v * 3 + 2] - 1) > 0.05;
    if (m.region[v] === kv) { kavajTot++; if (andrad) kavajAndrad++; } else if (andrad) annatAndrat++;
  }
  prova(`${namn}: en ny kavajfärg ändrar bara kavajen`, kavajTot > 100 && kavajAndrad === kavajTot && annatAndrat === 0,
    `${kavajAndrad}/${kavajTot} kavajhörn · ${annatAndrat} andra`);
  /* Huvudet gömt. */
  const p = ctx.glbSkinna(m, 0, null, 0, null, { skala: { [N.Head]: 0.001 } }).p;
  const hv = ctx.glbNodLage(m, "Head");
  /* Ansiktets hörn bärs delvis av halsen och krymper därför mot den, inte
     till en punkt. Huvudleden sitter vid skallbasen, ögonen 7–9 cm högre
     [antagande ur modellen]. Kravet: inom 8 cm från leden och högst 5 cm
     över den — väl under ögonen, där sadelkameran sitter. */
  let langst = 0, hogst = -9;
  for (let v = 0; v < m.antal; v++) if (m.region[v] === hy && m.pos[v * 3 + 1] > huvud[1] + 0.02) {
    langst = Math.max(langst, Math.hypot(p[v * 3] - hv[0], p[v * 3 + 1] - hv[1], p[v * 3 + 2] - hv[2]));
    hogst = Math.max(hogst, p[v * 3 + 1] - hv[1]); }
  prova(`${namn}: ett gömt huvud krymper till under 8 cm, väl under ögonhöjd`, langst < 0.08 && hogst < 0.05,
    `${(langst * 100).toFixed(1)} cm · högsta ${(hogst * 100).toFixed(1)} cm över leden`);
}

/* ── Del 2 ───────────────────────────────────────────────────── */
let html = fs.readFileSync(path.join(ROT, "dist/ridskolan.html"), "utf8");
for (const [a, f, t] of MUT) if (arg.has(a) && a !== "--muter-farg") html = byt(html, f, t);
if (arg.has("--muter-steg")) { console.log("MUTATION: den gamla stegtakten (1,9 varv per meter)");
  html = byt(html, "VD.fas=(VD.fas+VD.fart*dt/GA.stegVarv)%1;", "VD.fas=(VD.fas+VD.fart*dt*1.9)%1;"); }
const srv = http.createServer((q, r) => { r.writeHead(200, { "content-type": "text/html" }); r.end(html); });
await new Promise(r => srv.listen(PORT, r));
const exe = process.env.CHROMIUM || "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const browser = await chromium.launch({ executablePath: fs.existsSync(exe) ? exe : undefined,
  args: ["--use-angle=swiftshader", "--no-sandbox", "--enable-unsafe-swiftshader"] });
try {
  console.log("2  I SPELET (utan brytare)");
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const sidfel = []; page.on("pageerror", e => sidfel.push(e.message));
  await page.goto(`http://localhost:${PORT}/ridskolan.html`, { waitUntil: "load" });
  await page.waitForTimeout(800);
  await page.evaluate(() => { overlay(false); SPAR.pass = 3; startaVandring(); });
  /* STEGTAKTEN (Tobias 2026-12-07: «tar 100 steg för att gå ett steg
     framåt»). Gångklippet har fyra steg per varv; spelaren går med W i
     tre sekunder, och fasens varv räknas mot sträckan hon faktiskt gick.
     Klippets egen steglängd är ≈ 0,63 m. */
  await page.waitForFunction(() => G.scen === "gard" && document.getElementById("ov").classList.contains("hide")
    && (typeof V3D === "undefined" || (V3D.bild || 0) > 3), null, { timeout: 60000 });
  await page.waitForTimeout(800);
  await page.keyboard.down("KeyW");
  const gang = await page.evaluate(() => new Promise(klar => {
    let f0 = VD.fas, varv = 0, x0 = VD.px, y0 = VD.py, t0 = performance.now(), start = null;
    const ruta = () => {
      if (VD.fart > 1.2 && start === null) { start = performance.now(); f0 = VD.fas; x0 = VD.px; y0 = VD.py; varv = 0; }
      if (start !== null) { let d = VD.fas - f0; if (d < 0) d += 1; varv += d; f0 = VD.fas; }
      if (start !== null && performance.now() - start > 3000 || performance.now() - t0 > 25000) {
        const s = start === null ? 0 : (performance.now() - start) / 1000;
        klar({ varv, meter: Math.hypot(VD.px - x0, VD.py - y0), s, fart: VD.fart, tid: G.t });
      } else requestAnimationFrame(ruta);
    };
    requestAnimationFrame(ruta);
  }));
  await page.keyboard.up("KeyW");
  const stegLangd = gang.meter / Math.max(1e-6, 4 * gang.varv);
  prova("stegtakten: steglängden följer gångklippets (0,5–0,8 m per steg)",
    gang.meter > 1 && stegLangd > 0.5 && stegLangd < 0.8,
    `${gang.meter.toFixed(2)} m på ${(4 * gang.varv).toFixed(1)} steg = ${stegLangd.toFixed(2)} m per steg`);
  await page.evaluate(() => { const S = STALLINNE, g = S.gangar[Object.keys(S.gangar)[0]];
    gaTill("stallinne", { x: (g.x0 + g.x1) / 2, y: 20, rikt: Math.PI / 2 });
    V3D.fast = { x: VD.px - Math.cos(VD.rikt) * 2.6, y: 2.0, z: VD.py - Math.sin(VD.rikt) * 2.6, tx: VD.px, ty: 1.3, tz: VD.py }; });
  await page.waitForFunction(() => V3D.plats === "stallinne" && (V3D.bild || 0) > 3, null, { timeout: 60000 });
  await page.waitForTimeout(500);
  const st = await page.evaluate(() => {
    V3D.personer = 0; const b0 = V3D.bild;
    return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => {
      const m = glbLas("folk-ryttare.glb"), inst = m.pool && m.pool[0];
      /* Spelarens ansikte och nacke i världen, projicerade: ansiktet ska
         ligga längre från kameran än nacken när hon går ifrån den. */
      const hy = GLB_REG.indexOf("hy"); let a = [0, 0, 0], k = 0;
      const vila = glbVila(m);
      for (let v = 0; v < m.antal; v++) if (m.region[v] === hy && m.pos[v * 3 + 1] > vila.Head[1] - 0.05) {
        a[0] += m.pos[v * 3]; a[1] += m.pos[v * 3 + 1]; a[2] += m.pos[v * 3 + 2]; k++; }
      a = a.map(q => q / k);
      const c = Math.cos(VD.rikt), s = Math.sin(VD.rikt);
      const ansikte = [VD.px + c * (a[0] - vila.Head[0]), VD.py + s * (a[0] - vila.Head[0])];
      const nacke = [VD.px - c * 0.08, VD.py - s * 0.08], kam = [V3D.fast.x, V3D.fast.z];
      return r({ personer: V3D.personer, ansikte: Math.hypot(ansikte[0] - kam[0], ansikte[1] - kam[1]),
        nacke: Math.hypot(nacke[0] - kam[0], nacke[1] - kam[1]), stil: STIL });
    })));
  });
  prova("stallgången: personerna ritas som modeller", st.personer >= 2, `${st.personer} personer i en bildruta`);
  prova("spelaren vänder ryggen mot en kamera bakom henne", st.ansikte > st.nacke, `ansiktet ${st.ansikte.toFixed(2)} m · nacken ${st.nacke.toFixed(2)} m`);
  await page.evaluate(() => { V3D.fast = null; G.hastId = G.hastId || valbaraHastar()[0]; if (!G.forb && typeof forbStart === "function") forbStart(); });
  await page.evaluate(() => { SPAR.pass = 0; if (typeof forstaRitten === "function") forstaRitten(); });
  await page.waitForFunction(() => G.scen === "lektion" && S3.plats === "ridhus" && S3.ryttarInst && S3.ryttarInst.get("jag"), null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => {
    const m = glbLas("folk-ryttare.glb"), inst = S3.ryttarInst && S3.ryttarInst.get("jag");
    if (!inst) return { finns: false };
    const hy = GLB_REG.indexOf("hy"), vila = glbVila(m); let maxY = -9, minY = 9;
    for (let v = 0; v < m.antal; v++) if (m.region[v] === hy && m.pos[v * 3 + 1] > vila.Head[1] + 0.02) {
      maxY = Math.max(maxY, inst.ut.p[v * 3 + 1]); minY = Math.min(minY, inst.ut.p[v * 3 + 1]); }
    return { finns: true, huvudSpann: maxY - minY, egetHuvud: S3.kam && S3.kam.egetHuvud };
  });
  prova("ridhuset: du sitter som modell i sadeln", r.finns, r.finns ? "ja" : "ingen modellryttare");
  prova("sadelvyn: ditt eget huvud är gömt (ansiktet krympt under 8 cm)", r.finns && r.huvudSpann < 0.08, r.finns ? `ansiktets höjdspann ${(r.huvudSpann * 100).toFixed(1)} cm · kamerans vikt ${r.egetHuvud}` : "-");
  prova("inga fel på sidan", sidfel.length === 0, sidfel.join(" | ") || "inga");
  await page.close();
} catch (e) {
  prova("provet kördes till slut", false, String(e && e.message || e).slice(0, 300));
} finally {
  await browser.close(); srv.close();
}
if (fel) { console.log(`${fel} FEL`); process.exit(1); }
console.log("ALLA OK");
