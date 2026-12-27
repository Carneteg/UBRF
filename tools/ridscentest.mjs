/* RIDSCENEN ÄR DEN RIKTIGA PLATSEN (Tobias 2026-12-06).

   1. Ridhuset: man rider i samma ridhus som man går i (v3dRidhus), inte
      i en egen hall på 30 × 72 m. Ridramen (A i (10, 0)) ligger på
      dressyrlayoutens ankare, som i Roblox (Ridhusplats.luau). Läktaren
      ligger på K–H-sidan (ridramens x < 0), och man rider på HELA banan,
      fram till norra sargen (RIDHUSINNE.bana, 65,53 m) — som i Roblox.

   2. Utebanan: den lilla banan vid hagarna (UTEBANA = NO_LITEN). Ridscenen
      är gårdens värld förskjuten till banans hörn, väggarna är banans
      mått, man sitter upp vid grinden, och där rider man fritt — ingen
      lektionsmeny och ingen lektionsgrupp. Dressyrtävlingen rids i ridhuset.

   Falsifiering (ska ge RÖTT):
     --muter-hall    ridscenen bygger den gamla hallen
     --muter-langd   väggen står kvar vid dressyrlayoutens 60 m
     --muter-ute     utebanans väggar är ridkanonens 20 × 60

   Kör: python3 tools/build.py && node tools/ridscentest.mjs */
import { chromium } from "playwright";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = new Set(process.argv.slice(2));
const PORT = +(process.env.PORT || 8818);
let fel = 0;
const prova = (namn, ok, detalj = "") => {
  console.log(`  ${ok ? "OK  " : "FEL "} ${namn}${detalj ? " — " + detalj : ""}`);
  if (!ok) fel++;
};
let html = fs.readFileSync(path.join(ROT, arg.has("--webb") ? "dist/webb/index.html" : "dist/ridskolan.html"), "utf8");
const byt = (fran, till) => {
  if (html.split(fran).length !== 2) { console.error("FEL  mutationen hittar inte sin rad: " + fran); process.exit(2); }
  html = html.replace(fran, till);
};
if (arg.has("--muter-hall")) { console.log("MUTATION: den gamla hallen");
  byt('if(plats==="ridhus"&&typeof v3dRidhus==="function"&&typeof RIDHUSINNE!=="undefined"){', 'if(false){'); }
if (arg.has("--muter-langd")) { console.log("MUTATION: väggen vid 60 m");
  byt('if(G.plats==="ridhus"&&typeof RIDHUSINNE!=="undefined"&&RIDHUSINNE.bana){', 'if(false){'); }

if (arg.has("--muter-ute")) { console.log("MUTATION: utebanan 20 × 60");
  byt('if(G.plats==="utebana"&&typeof UTEBANA!=="undefined")return {B:UTEBANA.w, L:UTEBANA.h};', ''); }

const srv = http.createServer((q, r) => { r.writeHead(200, { "content-type": "text/html" }); r.end(html); });
await new Promise(r => srv.listen(PORT, r));
const exe = process.env.CHROMIUM || "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const browser = await chromium.launch({ executablePath: fs.existsSync(exe) ? exe : undefined,
  args: ["--use-angle=swiftshader", "--no-sandbox", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.route("**/*", route => new URL(route.request().url()).origin === `http://localhost:${PORT}` ?
    route.continue() : route.abort());
  const sidfel = []; page.on("pageerror", e => sidfel.push(e.message));
  await page.goto(`http://localhost:${PORT}/ridskolan.html`, { waitUntil: "load" });
  await page.waitForTimeout(800);
  const sitt = (plats) => page.evaluate(async (plats) => {
    overlay(false); SPAR.pass = 3; startaVandring();
    G.hastId = G.hastId || valbaraHastar()[0];
    if (typeof Forb !== "undefined") { let p = 1; while (Forb.fyndFor(G.hastId, p + 1)) p++; SPAR.pass = p; sattAktivHast(G.hastId); }
    if (typeof stegkortRidaNu === "function") stegkortRidaNu();
    G.hastPlats = "box"; G.ride = nyState(G.dagsform, 0.5, G.sadellage); sittUpp(plats);
    await new Promise(r => setTimeout(r, 900));
    if (G.vy !== "3d") vaxlaVy();
    for (let i = 0; i < 4; i++) { rita3D(G); await new Promise(r => requestAnimationFrame(r)); }
  }, plats);

  console.log("·  ridhuset");
  await sitt("ridhus");
  const r = await page.evaluate(() => {
    const R = RIDHUSINNE, D = R.dressyr || R.bana;
    return { plats: G.plats, origo: S3.ridOrigo, D: [D.x, D.y], bankar: (V3D.laktarBankar || []).length,
      inred: (V3D.inredModeller || []).map(m => m.id),
      laktarX: [R.laktare.x0 - D.x, R.laktare.x0 + R.laktare.dackDjup - D.x],
      langd: ridBanMatt(ridKanon()).L, bana: R.bana.y + R.bana.h - D.y, statiska: S3.statiskt.length };
  });
  prova("ridscenen är gångvärldens ridhus, förskjutet till dressyrankaret",
    r.plats === "ridhus" && !!r.origo && r.origo[0] === r.D[0] && r.origo[1] === r.D[1] && r.inred.includes("laktare_bommar"),
    `origo ${JSON.stringify(r.origo)} · ${r.statiska} nät · inredning ${r.inred.length}`);
  /* I sadeln byggs läktarens bänksteg som enkla lådor i stället för 81
     Tripo-steg (V3D.ridscen) — läktaren syns bara på avstånd, och de
     ~19 000 trianglarna gjorde att lektion-e2e-test inte hann fram på CI. */
  prova("i sadeln är bänkstegen enkla lådor, inte Tripo-steg", r.bankar === 0, `${r.bankar} Tripo-steg`);
  /* Siktgallringen (GL.isikte): en låda bakom kameran ritas inte, en
     framför den ritas, och en som kameran står i ritas alltid. */
  const sikt = await page.evaluate(() => {
    const o = GL.ogaPos, f = GL.kamBas.fwd, L = (c, r) => ({ min: c.map(v => v - r), max: c.map(v => v + r) });
    const vid = d => [o[0] + f[0] * d, o[1] + f[1] * d, o[2] + f[2] * d];
    return { fram: GL.isikte(L(vid(8), 0.5), 0, 0), bak: GL.isikte(L(vid(-8), 0.5), 0, 0), i: GL.isikte(L(o, 2), 0, 0),
      ritade: GL.senast.anrop, nat: S3.statiskt.filter(s => s.nat.box).length };
  });
  prova("siktgallringen: bakom kameran hoppas över, framför och runt ritas", sikt.fram && !sikt.bak && sikt.i,
    `fram ${sikt.fram} · bak ${sikt.bak} · runt ${sikt.i} · ${sikt.nat} nät med låda`);
  prova("läktaren ligger på K–H-sidan (ridramens x < 0)", r.laktarX[0] < 0 && r.laktarX[1] <= 0.01,
    `x ${r.laktarX.map(v => v.toFixed(2)).join("…")}`);
  prova("man rider på hela banan, fram till norra sargen", Math.abs(r.langd - r.bana) < 0.01 && r.langd > 65,
    `väggen vid ${r.langd.toFixed(2)} m (banan ${r.bana.toFixed(2)} m)`);

  console.log("·  utebanan");
  await sitt("utebana");
  const u = await page.evaluate(() => {
    const m = ridBanMatt(ridKanon());
    const panel = (typeof Lektionsmeny !== "undefined" && Lektionsmeny.panel) ? Lektionsmeny.panel() : null;
    return { plats: G.plats, origo: S3.ridOrigo, U: [UTEBANA.x, UTEBANA.y, UTEBANA.w, UTEBANA.h], m,
      start: [G.px, G.py], npc: G.npcs.length, panel: panel === null ? null : "visas",
      tav: (() => { const f = sittUppDirekt.toString(); return /const ratt="ridhus"/.test(f); })() };
  });
  prova("ridscenen ute är gården, förskjuten till den lilla banans hörn",
    u.plats === "utebana" && !!u.origo && u.origo[0] === u.U[0] && u.origo[1] === u.U[1], `origo ${JSON.stringify(u.origo)} · banan ${u.U.join(", ")}`);
  prova("väggarna ute är den lilla banans mått", u.m.B === u.U[2] && u.m.L === u.U[3], `${u.m.B} × ${u.m.L} m`);
  prova("man sitter upp innanför banan, vid grinden", u.start[0] > 0 && u.start[0] < u.U[2] && u.start[1] > 0 && u.start[1] < 3,
    `(${u.start.map(v => v.toFixed(1)).join(", ")})`);
  prova("fri ridning ute: ingen lektionsgrupp", u.npc === 0, `${u.npc} ekipage`);
  prova("fri ridning ute: ingen lektionsmeny", u.panel === null, u.panel || "ingen");
  prova("dressyrtävlingen rids i ridhuset", u.tav === true);
  // Läs sandens faktiska hörn och förflyttning i renderaren. En
  // jämförelse av två konfigurationsvärden fångar inte dold skugga.
  const mark = async (plats) => page.evaluate(plats => {
    const ute = plats === "stor" ? PADDOCK : UTEBANA;
    const nat = GL.nat, rita = GL.rita, ytor = new Map(), sand = [], skugga = [];
    GL.nat = function(b, ...args) {
      const n = nat.call(this, b, ...args);
      if (b?.p?.length === 12) {
        const {min, max} = v3dBox(b);
        if (Math.abs(min[0]-ute.x)<1e-4 && Math.abs(min[2]-ute.y)<1e-4 &&
            Math.abs(max[0]-ute.x-ute.w)<1e-4 && Math.abs(max[2]-ute.y-ute.h)<1e-4)
          ytor.set(n, min[1]);
      }
      return n;
    };
    GL.rita = function(n, m, ...args) {
      if (ytor.has(n)) sand.push(ytor.get(n)+m[13]);
      if (n === S3.del.skuggflack) skugga.push(m[13]);
      return rita.call(this,n,m,...args);
    };
    try {
      s3ByggPlats(plats);
      rita3D(G);
      return { plats: G.plats, sand, skugga: skugga[0] };
    } finally { GL.nat = nat; GL.rita = rita; }
  }, plats);
  for (const plats of ["utebana", "stor"]) {
    if (plats === "stor") await sitt(plats);
    const m = await mark(plats);
    prova(plats+" har sand på hovarnas nollplan och skuggan ovanför",
      m.plats === plats && m.sand.length === 1 && Math.abs(m.sand[0])<1e-5 && m.skugga > m.sand[0], JSON.stringify(m));
    /* #493: samma rutstorlek i sadeln som till fots. */
    const y = await page.evaluate(() => [...new Set(ANL.mark.map(q => q.typ))].filter(t =>
      !S3.statiskt.some(q => q.tex && q.tex === (S3.tex.markyta || {})[t] && q.varld && q.varld.join() === MARKYTOR[t].meter.join())));
    prova(plats+": marken har världens mått också i sadeln", y.length === 0, y.length ? "saknas: "+y.join(", ") : "alla marktyper");
  }
  await sitt("ridhus");
  prova("ingen utomhusförskjutning följer med till ridhuset",
    await page.evaluate(()=>G.plats==="ridhus" && !S3.ridMarkY));
  prova("inga fel på sidan", sidfel.length === 0, sidfel.join(" | ") || "inga");
  await page.close();
} catch (e) {
  console.error(e); fel++;
} finally {
  await browser.close(); srv.close();
}
console.log(fel ? `\nRÖTT: ${fel} fel` : "\nGRÖNT");
process.exit(fel ? 1 : 0);
