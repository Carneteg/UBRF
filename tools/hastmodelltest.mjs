/* HÄSTARNA SOM RIGGAD MODELL (Tobias 2026-12-06: som standard).

   Alla hästar ritas ur EN modell (assets/modeller/hast-sport.glb, den atletiska
   hästen; ponnyerna har hast-ponny.glb), och
   benen, halsen och svansen styrs av spelets egen gångart (s3HastStyr i
   src/scen3d.js). Provet mäter att modellen går som den svepta hästen
   gjorde — inte att den ser ut som något.

   Del 1, utan webbläsare (node vm, samma källfiler som spelet):
     · modellen läses: hörn, leder, regioner och kedjorna i S3_HASTBEN;
     · VILOPOSEN återger modellens egna hörn (< 0,1 mm);
     · SIDAN: spelets ben 0 och 2 (LF, LH) styr modellens kedjor på
       hästens +Z-sida — samma sida som BEN_FASTE, alltså samma sida
       som gångposetestet mäter som hästens vänstra;
     · HOVARNA, i skritt, trav och galopp åt båda håll, 32 faser: varje
       ben som enligt GANGFAS bär står med sulan inom 3 cm från golvet,
       och varje ben mitt i svängen är lyft minst 2 cm. Hoven glider
       högst 6 cm under ett helt stöd när kroppen färdas fas × cykel;
     · HALSEN: en betande häst har mulen minst 40 cm lägre än en som
       står i halt;
     · FÄRGERNA: bläs och strumpor blir vita bara på de hästar som har
       dem, och strumpa N sitter på spelets ben N;
     · SVANSEN smalnar mot spetsen (med Tripos oformade svans som
       kontroll som ska misslyckas).
   Del 2, i det byggda spelet (utan brytare):
     · i stallgången står hela hästar i de sex närmaste boxarna;
     · din häst i ridhuset ritas som modell, texturen hast-sport.jpg
       blir «klar», och inga fel på sidan.

   Falsifiering (ska ge RÖTT):
     --muter-sida    vänster och höger byter kedja
     --muter-ik      benen löses inte (de står kvar i vilan)
     --muter-farg    bläsen får alltid pälsens färg
     --muter-box     de hela boxhästarna bara med brytaren (som förut)

   Kör: python3 tools/build.py && node tools/hastmodelltest.mjs */
import { chromium } from "playwright";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const las = f => fs.readFileSync(path.join(ROT, f), "utf8");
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

/* ── Del 1 ─────────────────────────────────────────────────────── */
let scen = las("src/scen3d.js");
if (arg.has("--muter-sida")) {
  console.log("MUTATION: vänster och höger byter kedja");
  scen = byt(scen, `{ked:["bone_9","bone_10","bone_11"], a:0,b:1,c:2, fram:true},
  {ked:["0_Left_Limb_0","0_Left_Limb_1","0_Left_Limb_2"], a:0,b:1,c:2, fram:true},`,
  `{ked:["0_Left_Limb_0","0_Left_Limb_1","0_Left_Limb_2"], a:0,b:1,c:2, fram:true},
  {ked:["bone_9","bone_10","bone_11"], a:0,b:1,c:2, fram:true},`);
}
if (arg.has("--muter-ik")) {
  console.log("MUTATION: benen löses inte");
  scen = byt(scen, "sikta[N[ked[B.a]]]=ik.Q; sikta[N[ked[B.b]]]=ik.R;", "");
}
if (arg.has("--muter-farg")) {
  console.log("MUTATION: bläsen får alltid pälsens färg");
  scen = byt(scen, "blas:tk.blas?vit:h.farg};", "blas:h.farg};");
}
const glb = f => fs.readFileSync(path.join(ROT, "assets/modeller/" + f)).toString("base64");
const ctx = { console, Math, JSON, Float32Array, Uint8Array, Uint16Array, Int8Array, Int16Array, Int32Array, Uint32Array,
  atob, TextDecoder, window: { MODELL_DATA: { "jack.glb":glb("jack.glb"), "hast-ponny.glb": glb("hast-ponny.glb"), "hast-sport.glb": glb("hast-sport.glb"), "kalla-sport.glb": glb("kalla/hast-sport-tripo.glb") } },
  clamp: (v, a, b) => (v < a ? a : v > b ? b : v) };
vm.createContext(ctx);
vm.runInContext(las("src/riding/gangfas.js") + "\n" + las("src/gl.js") + "\n" + las("src/modell.js") + "\n" + scen + `
  this.X = { glbLas, glbVila, glbPose, glbSkinna, glbFarger, s3HastKropp, s3HastBas, s3HastStyr, s3HmLokal, s3HmFor, s3Mankhojd,
    S3HM, S3HM_PONNY, S3HM_JACK, BEN_FASTE, GANGFAS, GANGBEN, gangBen, gangMonsterNamn, M4 };
`, ctx);
const X = ctx.X;
const rad = scen.match(/const farger=\{pals:h\.farg[^\n]*\n[^\n]*\n/);
prova("färgraderna finns i s3RitaHastModell", !!rad);
const PONNY = { typ: "ponny", kategori: "C", farg: "#7A5230", man: "#2B1E15" };
prova("en ponny ritas med ponnymodellen, en häst med hästmodellen",
  X.s3HmFor(PONNY) === X.S3HM_PONNY && X.s3HmFor({ typ: "hast" }) === X.S3HM);
prova("ponnyerna är mindre efter kategori: B < C < D < häst",
  X.s3Mankhojd({ typ: "ponny", kategori: "B" }) < X.s3Mankhojd({ typ: "ponny", kategori: "C" }) &&
  X.s3Mankhojd({ typ: "ponny", kategori: "C" }) < X.s3Mankhojd({ typ: "ponny", kategori: "D" }) &&
  X.s3Mankhojd({ typ: "ponny", kategori: "D" }) < X.s3Mankhojd({ typ: "hast" }),
  ["B", "C", "D"].map(k => `${k} ${X.s3Mankhojd({ typ: "ponny", kategori: k })} m`).join(" · ") + ` · häst ${X.s3Mankhojd({ typ: "hast" })} m`);

const JACK=vm.runInNewContext(las("src/spel/hastar.js")+"\nHORSES.blackrock_jack");
prova("id utan modell väljer vanlig ponny", X.s3HmFor({...JACK,egenModell:undefined})===X.S3HM_PONNY);
prova("Jack har egen modell", X.s3HmFor(JACK) === X.S3HM_JACK);
if (arg.has("--muter-jack")) {
  const b=X.S3HM_JACK.ben;
  [b[0],b[1]]=[b[1],b[0]];
}
for (const [rubrik0, C, HAST] of [["BLACKROCK JACK",X.S3HM_JACK,JACK],["HÄSTEN", X.S3HM, { typ: "hast", farg: "#7A5230", man: "#2B1E15" }], ["PONNYN (C)", X.S3HM_PONNY, PONNY]] ) {
if (arg.has("--jack") && HAST!==JACK) continue;
console.log(`1  ${rubrik0}, UTAN WEBBLÄSARE`);
const m = X.glbLas(C.fil);
prova("modellen läses med färger", !!m && (HAST===JACK ? !!m.rgb : !!m.region),
  m ? `${m.antal} hörn · ${m.idx.length / 3} trianglar · ${m.leder.length} leder` : "ingen modell");
if (!m) { fel++; continue; }
if (HAST===JACK && m.rgb) {
  // Tobias 2026-12-13. Mät modellens egna färger före belysning.
  // Provytorna ligger i den här riggens koordinater, inte i verkliga mått.
  for(const [namn,yta] of [
    ["päls",(y,z)=>y>1&&y<1.46&&Math.abs(z)<.35],
    ["man",(y,z)=>y>1.7&&z<.92],
    ["svans",(_,z)=>z< -1.11]
  ]){
    const summa=[0,0,0];
    let antal=0;
    for(let i=0;i<m.antal;i++)if(yta(m.pos[3*i+1],m.pos[3*i+2])){
      for(let j=0;j<3;j++)summa[j]+=255*m.rgb[4*i+j];
      antal++;
    }
    const medel=summa.map(x=>Math.round(x/antal));
    const max=Math.max(...medel), min=Math.min(...medel);
    prova("Jack är svart · "+namn,antal>0&&min>0&&max<=40&&max-min<=8,
      antal+" hörn · RGB "+medel.join("/"));
  }
}
const saknas = C.ben.flatMap(B => B.ked).concat(C.hals, C.huvud, C.svans).filter(n => m.nod[n] === undefined);
prova("varje led som styrs finns i skelettet", saknas.length === 0, saknas.join(", ") || "alla");
const vila = Float32Array.from(X.glbSkinna(m, 0, null).p);
let d0 = 0; for (let i = 0; i < vila.length; i++) d0 = Math.max(d0, Math.abs(vila[i] - m.pos[i]));
prova("viloposen återger modellens egna hörn (< 0,1 mm)", d0 < 1e-4, `${(d0 * 1000).toFixed(4)} mm`);
const V = X.glbVila(m);

/* SIDAN: kedjan för spelets ben i ligger på BEN_FASTE[i]:s sida, och
   frambenen framför bakbenen. */
{
  const sidor = C.ben.map((B, i) => [Math.sign(X.s3HmLokal(V[B.ked[B.c]], C)[2]), Math.sign(X.BEN_FASTE[i][2])]);
  const fram = X.s3HmLokal(V[C.ben[0].ked[C.ben[0].c]], C)[0] > X.s3HmLokal(V[C.ben[2].ked[C.ben[2].c]], C)[0];
  prova("ben 0 och 2 (LF, LH) på +Z-sidan, 1 och 3 på −Z, frambenen främst", sidor.every(([a, b]) => a === b) && fram,
    sidor.map(([a, b], i) => `${["LF", "RF", "LH", "RH"][i]}: ${a > 0 ? "+" : "−"}Z/${b > 0 ? "+" : "−"}Z`).join(" · ") + (fram ? "" : " · frambenen bakom"));
}

/* HOVARNA i världen: sulan är kotans viloläge på marken, förd genom
   kotans hudmatris, modellens rum och hästens grundmatris. */
function sulor(o) {
  const K = X.s3HastKropp(o), bas = X.s3HastBas(o, K), S = X.s3HastStyr(m, V, o, K, bas, C);
  X.glbPose(m, 0, null, 0, S.styr);
  const M = X.M4.mul(bas, C.A);
  return C.ben.map(B => {
    const kn = B.ked[B.c], L = m.ledM[m.leder.indexOf(m.nod[kn])], k = V[kn];
    const q = [L[0] * k[0] + L[8] * k[2] + L[12], L[1] * k[0] + L[9] * k[2] + L[13], L[2] * k[0] + L[10] * k[2] + L[14]];
    return [M[0] * q[0] + M[4] * q[1] + M[8] * q[2] + M[12], M[1] * q[0] + M[5] * q[1] + M[9] * q[2] + M[13], M[2] * q[0] + M[6] * q[1] + M[10] * q[2] + M[14]];
  });
}
const CYKEL = { skritt: 1.61, trav: 2.21, galopp: 3.50 };
for (const [g, fatt] of [["skritt", null], ["trav", null], ["galopp", "hoger"], ["galopp", "vanster"]]) {
  const namn = X.gangMonsterNamn(g, fatt), monster = X.GANGFAS[namn], L = CYKEL[g], N = HAST===JACK ? 128 : 32;
  let stodMax = 0, svangMin = Infinity, glid = 0;
  /* Två cykler i följd, med kroppen framflyttad fas × cykel, så att ett
     stöd som går över cykelns skarv mäts i ett stycke. */
  const seg = [null, null, null, null];
  for (let k = 0; k < 2 * N; k++) {
    const t = k / N, fas = t % 1, s = sulor({ hast: HAST, x: t * L, z: 0, rikt: 0, gangart: g, fattning: fatt, fas, cykel: L });
    for (let i = 0; i < 4; i++) {
      const { u, stod } = X.gangBen(monster, X.GANGBEN[i], fas);
      if (u < stod - 0.04 && u > 0.04) {
        stodMax = Math.max(stodMax, Math.abs(s[i][1]));
        seg[i] = seg[i] || [Infinity, -Infinity];
        seg[i][0] = Math.min(seg[i][0], s[i][0]); seg[i][1] = Math.max(seg[i][1], s[i][0]);
      } else if (seg[i]) { glid = Math.max(glid, seg[i][1] - seg[i][0]); seg[i] = null; }
      const q = (u - stod) / (1 - stod);
      if (u >= stod && q > 0.35 && q < 0.65) svangMin = Math.min(svangMin, s[i][1]);
    }
  }
  const rubrik = g + (fatt ? ` (${fatt})` : "");
  prova(`${rubrik}: bärande hovar står på golvet (inom 3 cm)`, stodMax < 0.03, `största avstånd ${(stodMax * 100).toFixed(1)} cm`);
  prova(`${rubrik}: hovar mitt i svängen är lyfta (minst 2 cm)`, svangMin > 0.02, `lägsta ${(svangMin * 100).toFixed(1)} cm`);
  prova(`${rubrik}: en bärande hov glider högst 6 cm under stödet`, glid < 0.06, `${(glid * 100).toFixed(1)} cm`);
}

/* HALSEN: betande mot stående (mulen = huvudbenets spets). */
{
  const mule = o => {
    const K = X.s3HastKropp(o), bas = X.s3HastBas(o, K), S = X.s3HastStyr(m, V, o, K, bas, C);
    X.glbPose(m, 0, null, 0, S.styr);
    const n = C.huvud[1], L = m.ledM[m.leder.indexOf(m.nod[n])], h = V[n];
    return (L[1] * h[0] + L[5] * h[1] + L[9] * h[2] + L[13]) * C.s * K.M;
  };
  const sta = mule({ hast: HAST, x: 0, z: 0, rikt: 0, gangart: "halt", fas: 0 });
  const bet = mule({ hast: HAST, x: 0, z: 0, rikt: 0, gangart: "halt", fas: 0, beta: true, samling: -0.3 });
  prova("en betande häst har mulen minst 40 cm lägre", sta - bet > 0.40, `stående ${sta.toFixed(2)} m · betande ${bet.toFixed(2)} m`);
}

if (HAST===JACK) continue; // Färger sitter i nätet, inga teckenregioner.
/* FÄRGERNA: ur samma rader i scen3d som spelet använder. */
{
  if (rad) {
    const farger = Function("h", "tk", "st", "vit", rad[0] + "return farger;");
    const vit = "#F4F1EA", hast = { farg: "#7A5230", man: "#2B1E15" };
    const med = farger(hast, { blas: true }, [1, 0, 0, 1], vit), utan = farger(hast, {}, [], vit);
    const c = X.glbFarger(m, med), c0 = X.glbFarger(m, utan), R = m.regNamn;
    const medel = (cc, namn) => { let s = 0, n = 0; for (let v = 0; v < m.antal; v++) if (R[m.region[v]] === namn) { s += cc[v * 3]; n++; } return n ? s / n : NaN; };
    prova("bläsen är vit på en häst med bläs, pälsfärgad utan", medel(c, "blas") > 1.0 && medel(c0, "blas") < 0.7,
      `${medel(c, "blas").toFixed(2)} mot ${medel(c0, "blas").toFixed(2)}`);
    prova("strumpa 0 och 3 vita, 1 och 2 pälsfärgade", medel(c, "strumpa0") > 1.0 && medel(c, "strumpa3") > 1.0 && medel(c, "strumpa1") < 0.7 && medel(c, "strumpa2") < 0.7,
      [0, 1, 2, 3].map(i => medel(c, "strumpa" + i).toFixed(2)).join(" "));
  }
  /* Strumpa N sitter på spelets ben N: på rätt sida och i rätt ände. */
  const R = m.regNamn, fel2 = [];
  for (let i = 0; i < 4; i++) {
    let sx = 0, sz = 0, n = 0;
    for (let v = 0; v < m.antal; v++) if (R[m.region[v]] === "strumpa" + i) {
      const l = X.s3HmLokal([m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2]], C); sx += l[0]; sz += l[2]; n++;
    }
    const f = X.BEN_FASTE[i];
    if (!n || Math.sign(sz) !== Math.sign(f[2]) || Math.sign(sx - 0.1) !== Math.sign(f[0])) fel2.push(`strumpa${i} (${n} hörn, x ${(sx / n).toFixed(2)}, z ${(sz / n).toFixed(2)})`);
  }
  prova("strumpa N sitter på spelets ben N", fel2.length === 0, fel2.join(" · ") || "alla fyra");
}
}

if (arg.has("--jack")) process.exit(fel ? 1 : 0);

/* SVANSEN (Tobias 2026-12-06: «fix the tail»): hårdelen smalnar mot
   spetsen. Bredden i sidled mäts i 2-cm-skivor på hörn vars dominanta
   ben är svansens och som ligger under svansroten; de nedersta 4 cm får
   vara högst 45 % av den bredaste skivan. Kontrollen: Tripos egen,
   oformade svans (källfilen) har en trubbig ände och ska INTE klara det
   — annars mäter provet ingenting. */
{
  const SVANS = ["bone_20", "Tail_0", "1_Right_Limb_0"], DOCK = 0.46;
  const matt = mm => {
    const sv = new Set(mm.leder.map((n, i) => SVANS.includes(mm.noder[n].namn) ? i : -1).filter(i => i >= 0));
    const sk = {}; let ymin = Infinity;
    for (let v = 0; v < mm.pos.length / 3; v++) {
      let b = 0; for (let k = 1; k < 4; k++) if (mm.vikt[v * 4 + k] > mm.vikt[v * 4 + b]) b = k;
      const y = mm.pos[v * 3 + 1];
      if (!sv.has(mm.led[v * 4 + b]) || y >= DOCK) continue;
      const k = Math.floor(y / 0.02), x = mm.pos[v * 3];
      sk[k] = sk[k] || [Infinity, -Infinity]; sk[k][0] = Math.min(sk[k][0], x); sk[k][1] = Math.max(sk[k][1], x); ymin = Math.min(ymin, y);
    }
    const b = Object.entries(sk).map(([k, [a, c]]) => [+k * 0.02, c - a]);
    const max = Math.max(...b.map(e => e[1])), spets = Math.max(...b.filter(e => e[0] < ymin + 0.04).map(e => e[1]));
    return { max, spets, kvot: spets / max };
  };
  const ny = matt(X.glbLas("hast-sport.glb")), gammal = matt(X.glbLas("kalla-sport.glb"));
  prova("svansen smalnar mot spetsen (nedersta 4 cm ≤ 45 % av bredaste)", ny.kvot <= 0.45,
    `${(ny.spets * 100).toFixed(1)} av ${(ny.max * 100).toFixed(1)} cm i modellen = ${(ny.kvot * 100).toFixed(0)} %`);
  prova("kontroll: Tripos oformade svans klarar det inte", gammal.kvot > 0.45,
    `${(gammal.kvot * 100).toFixed(0)} %`);
}

/* ── Del 2: i spelet ─────────────────────────────────────────── */
let html = fs.readFileSync(path.join(ROT, "dist/ridskolan.html"), "utf8");
if (arg.has("--muter-box")) {
  console.log("MUTATION: hela boxhästar bara med brytaren");
  html = byt(html, "const hela=(V3DREAL||(typeof glbLas===\"function\"&&glbLas(S3_HASTMODELL)))?", "const hela=V3DREAL?");
}
const srv = http.createServer((q, r) => { r.writeHead(200, { "content-type": "text/html" }); r.end(html); });
await new Promise(r => srv.listen(PORT, r));
const exe = process.env.CHROMIUM || "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const browser = await chromium.launch({ executablePath: fs.existsSync(exe) ? exe : undefined,
  args: ["--use-angle=swiftshader", "--no-sandbox", "--enable-unsafe-swiftshader"] });
try {
  console.log("2  I SPELET, UTAN BRYTARE");
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const sidfel = []; page.on("pageerror", e => sidfel.push(e.message));
  await page.goto(`http://localhost:${PORT}/ridskolan.html`, { waitUntil: "load" });
  await page.waitForTimeout(800);
  await page.evaluate(() => { overlay(false); SPAR.pass = 3; startaVandring(); });
  await page.evaluate(() => { V3D.fast = null; gaTill("stallinne", { x: (STALLINNE.gangar.A.x0 + STALLINNE.gangar.A.x1) / 2, y: STALLINNE.boxStartY + 6, rikt: Math.PI / 2 }); });
  await page.waitForFunction(() => V3D.plats === "stallinne" && (V3D.bild || 0) > 3, null, { timeout: 60000, polling: 50 });
  await page.waitForTimeout(500);
  const box = await page.evaluate(() => (V3D.boxHastar || []).map(b => b.box));
  prova("hela hästar i de sex närmaste boxarna", box.length === 6, box.join(" ") || "inga");
  await page.evaluate(() => { G.hastId = G.hastId || valbaraHastar()[0]; if (!G.forb && typeof forbStart === "function") forbStart(); });
  await page.evaluate(() => { SPAR.pass = 0; if (typeof forstaRitten === "function") forstaRitten(); });
  await page.waitForFunction(() => G.scen === "lektion" && typeof S3 !== "undefined" && S3.plats === "ridhus", null, { timeout: 30000 });
  await page.waitForTimeout(800);
  await page.waitForFunction(() => GL.texturLage()["hast-sport.jpg"] === "klar", null, { timeout: 30000 }).catch(() => {});
  const r = await page.evaluate(() => ({ modell: !!(S3.hastModell && S3.hastModell.o && S3.hastModell.o.hast === HORSES[G.hastId]),
    tex: GL.texturLage()["hast-sport.jpg"] }));
  prova("din häst ritas som modell i ridhuset", r.modell);
  prova("texturen hast-sport.jpg är «klar»", r.tex === "klar", r.tex || "aldrig begärd");
  prova("inga fel på sidan", sidfel.length === 0, sidfel.join(" | ") || "inga");
  await page.close();
} catch (e) {
  console.error(e); fel++;
} finally {
  await browser.close(); srv.close();
}
console.log(fel ? `\nRÖTT: ${fel} fel` : "\nGRÖNT");
process.exit(fel ? 1 : 0);
