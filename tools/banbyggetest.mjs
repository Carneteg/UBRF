/* BANBYGGAREN (Tobias 2026-12-06: «gör så att spelaren kan bygga sina
   egna banor också» — hinder och koner, ridhuset och utebanan, bara
   webben, sparas lokalt).

   Provet mäter i det byggda spelet:
     · en sparad bana rensas: okända delar bort, allt inom banan, höjden
       inom 0,30–1,00 m;
     · en bana som sparas finns kvar efter omladdning (localStorage);
     · bara hindren numreras, i utläggningsordning; bommar och koner är bild;
     · rids banan står ridhusets fasta hinder inte kvar, protokollet räknar
       banans hinder, hindren måste tas i ordning, och efter sista hindret
       kommer resultatet och banan börjar om;
     · en vanlig ritt har ingen egen bana och de fasta hindren står kvar;
     · utebanans byggyta är utebanans mått.

   Falsifiering (ska ge RÖTT):
     --muter-spara   sparade banor rensas bort vid laddning
     --muter-fasta   de fasta hindren står kvar under den egna banan
     --muter-ordning hindren räknas oavsett ordning

   Kör: python3 tools/build.py && node tools/banbyggetest.mjs */
import { chromium } from "playwright";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = new Set(process.argv.slice(2));
const PORT = +(process.env.PORT || 8820);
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
if (arg.has("--muter-spara")) { console.log("MUTATION: sparade banor rensas bort");
  byt('banor:(typeof banorRensa==="function")?banorRensa(d.banor):{},', 'banor:{},'); }
if (arg.has("--muter-fasta")) { console.log("MUTATION: fasta hinder står kvar");
  byt('const egen=(typeof G!=="undefined")&&!!G.egenBana;', 'const egen=false;'); }
if (arg.has("--muter-ordning")) { console.log("MUTATION: ordningen gäller inte");
  byt('h=bana.hinder.find(x=>x.nr===G.nastaHinder)', 'h=bana.hinder.reduce((a,x)=>Math.hypot(x.x-G.px,x.y-G.py)<Math.hypot(a.x-G.px,a.y-G.py)?x:a)'); }

const srv = http.createServer((q, r) => { r.writeHead(200, { "content-type": "text/html" }); r.end(html); });
await new Promise(r => srv.listen(PORT, r));
const exe = process.env.CHROMIUM || "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const browser = await chromium.launch({ executablePath: fs.existsSync(exe) ? exe : undefined,
  args: ["--use-angle=swiftshader", "--no-sandbox", "--enable-unsafe-swiftshader"] });
try {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 600 } });
  const page = await ctx.newPage();
  const sidfel = []; page.on("pageerror", e => sidfel.push(e.message));
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: "load" });
  await page.waitForTimeout(800);

  const r = await page.evaluate(() => {
    const ren = Banbygge.rensa({ namn: "x", delar: [{ typ: "rakt", x: -5, y: 999, rot: 0, hojd: 3 }, { typ: "trampolin", x: 5, y: 5 },
      { typ: "kon", x: 4, y: 4 }, { typ: "kryss", x: "a", y: 3 }] }, "ridhus");
    const M = Banbygge.matt("ridhus"), U = Banbygge.matt("utebana");
    overlay(false); SPAR.pass = 3; startaVandring();
    banbyggeOppna("ridhus");
    for (const [t, x, y] of [["rakt", 10, 12], ["bom", 10, 6], ["kryss", 10, 24], ["kon", 3, 30], ["oxer", 10, 36]]) Banbygge.lagg(t, x, y);
    Banbygge.spara();
    const ritt = Banbygge.tillRitt(Banbygge.BB.bana);
    overlay(false);
    return { ren, M, U, ritt, sparad: (SPAR.banor.ridhus || []).length };
  });
  prova("en sparad bana rensas (okänt bort, inom banan, höjden inom gränserna)",
    r.ren.delar.length === 2 && r.ren.delar[0].x === 0.5 && Math.abs(r.ren.delar[0].y - (r.M.L - 0.5)) < 1e-9 && r.ren.delar[0].hojd === 1 && r.ren.delar[1].typ === "kon",
    JSON.stringify(r.ren.delar));
  prova("byggytan är banans mått (ridhuset 20 × 65,53, utebanan 18 × 24)",
    r.M.B === 20 && Math.abs(r.M.L - 65.53) < 0.01 && r.U.B === 18 && r.U.L === 24, `${r.M.B}×${r.M.L.toFixed(2)} · ${r.U.B}×${r.U.L}`);
  prova("bara hindren numreras, i utläggningsordning; bom och kon är bild",
    r.ritt.hinder.map(h => h.nr + h.typ).join(",") === "1rattupp,2kryss,3oxer" && r.ritt.delar.length === 2,
    r.ritt.hinder.map(h => h.nr + ":" + h.typ).join(" ") + ` · ${r.ritt.delar.length} bilddelar`);

  await page.reload({ waitUntil: "load" }); await page.waitForTimeout(800);
  const kvar = await page.evaluate(() => ((SPAR.banor && SPAR.banor.ridhus) || []).map(b => b.delar.length));
  prova("banan finns kvar efter omladdning", kvar.length === 1 && kvar[0] === 5, JSON.stringify(kvar));

  const sitt = (egen) => page.evaluate(async (egen) => {
    overlay(false); SPAR.pass = 3; startaVandring();
    G.hastId = G.hastId || valbaraHastar()[0];
    if (typeof Forb !== "undefined") { let p = 1; while (Forb.fyndFor(G.hastId, p + 1)) p++; SPAR.pass = p; sattAktivHast(G.hastId); }
    if (typeof stegkortRidaNu === "function") stegkortRidaNu();
    G.hastPlats = "box"; G.ride = nyState(G.dagsform, 0.5, G.sadellage);
    if (egen) G.egenBanaPending = Banbygge.tillRitt(Banbygge.rensa(SPAR.banor.ridhus[0], "ridhus"));
    sittUpp("ridhus");
    await new Promise(r => setTimeout(r, 900));
    if (G.vy !== "3d") vaxlaVy();
    for (let i = 0; i < 3; i++) { rita3D(G); await new Promise(r => requestAnimationFrame(r)); }
    return { egen: !!G.egenBana, aktiva: G.hinderAktiva, fasta: V3D.fastaHinder, prot: document.getElementById("prot").textContent };
  }, egen);

  const vanlig = await sitt(false);
  prova("en vanlig ritt har ingen egen bana, och de fasta hindren står kvar", !vanlig.egen && vanlig.fasta > 0, `fasta ${vanlig.fasta}`);
  const egen = await sitt(true);
  prova("den egna banan rids: inga fasta hinder, protokollet räknar banans hinder",
    egen.egen && egen.aktiva && egen.fasta === 0 && /1\s*\/\s*3/.test(egen.prot), `fasta ${egen.fasta} · «${egen.prot.replace(/\s+/g, " ").trim()}»`);

  /* Hoppen: utfallet låses till felfritt (provet mäter ordning och slut,
     inte hästens förmåga). Ekipaget förs fram genom avsprångszonen. */
  const hopp = await page.evaluate(() => {
    Approach.utfall = () => ({ resultat: "felfritt", kommentar: "" });
    const B = aktivBana(), ut = [];
    const ta = (h) => { G.rikt = h.rot; G.ride.tempo = 4; G.ride.steglangd = 3;
      for (let s = 8; s > -0.5; s -= 0.25) { G.px = h.x - Math.cos(h.rot) * s; G.py = h.y - Math.sin(h.rot) * s; G.t += 0.05; stegaBana(0.05); } };
    ta(B.hinder[1]);                     // fel ordning först: hinder 2
    ut.push(G.nastaHinder);
    G.t += 2; ta(B.hinder[0]); ut.push(G.nastaHinder);
    G.t += 2; ta(B.hinder[1]); ut.push(G.nastaHinder);
    G.t += 2; ta(B.hinder[2]);
    return { steg: ut, efter: G.nastaHinder, res: G.egenResultat, aktiva: G.hinderAktiva };
  });
  prova("hindren måste tas i ordning", hopp.steg.join(",") === "1,2,3", `nästa efter varje: ${hopp.steg.join(", ")}`);
  prova("efter sista hindret kommer resultatet och banan börjar om",
    !!hopp.res && hopp.res.fel === 0 && hopp.efter === 1 && hopp.aktiva, JSON.stringify(hopp.res) + ` · nästa ${hopp.efter}`);
  prova("inga fel på sidan", sidfel.length === 0, sidfel.join(" | ") || "inga");
  await ctx.close();
} catch (e) {
  console.error(e); fel++;
} finally {
  await browser.close(); srv.close();
}
console.log(fel ? `\nRÖTT: ${fel} fel` : "\nGRÖNT");
process.exit(fel ? 1 : 0);
