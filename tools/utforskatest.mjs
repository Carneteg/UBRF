/* GÅ RUNT PÅ UBRF (Tobias 2026-12-06: «man kan inte upptäcka ubrf som
   stall och ridhus»).

   Första gången tar «Rid nu» spelaren rakt upp i sadeln (First Ride).
   Menyn har därför en knapp till, «Gå runt på UBRF», som börjar till fots
   på gården i stället. Provet, i det byggda spelet:
     · en ny gäst ser knappen i menyn (bredvid «Rid nu»);
     · knappen släpper ut spelaren på gården — och hon sitter INTE upp av
       sig själv, inte ens efter flera sekunder;
     · dagens häst är ändå tilldelad, så ritten kan startas från stallet;
     · «Rid nu» gör fortfarande First Ride (samma gäst, ny sida).

   Dessutom: startskärmens förhandsbild är den riktiga 3D-ryttaren.

   Falsifiering (ska ge RÖTT):
     --muter-utforska   knappen startar First Ride ändå
     --muter-forhand    förhandsbilden ritas som klossfigur
     --muter-textur     förhandsbilden ritas inte om när texturen laddats (#402)

   Kör: python3 tools/build.py && node tools/utforskatest.mjs */
import { chromium } from "playwright";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = new Set(process.argv.slice(2));
const PORT = +(process.env.PORT || 8812);
let fel = 0;
const prova = (namn, ok, detalj = "") => {
  console.log(`  ${ok ? "OK  " : "FEL "} ${namn}${detalj ? " — " + detalj : ""}`);
  if (!ok) fel++;
};
let html = fs.readFileSync(path.join(ROT, "dist/ridskolan.html"), "utf8");
if (arg.has("--muter-utforska")) {
  console.log("MUTATION: knappen startar First Ride ändå");
  const fran = 'if(id&&!G.utforska&&typeof forstaRittenGaller==="function"&&forstaRittenGaller())forstaRitten();';
  if (html.split(fran).length !== 2) { console.error("FEL  mutationen hittar inte sin rad"); process.exit(2); }
  html = html.replace(fran, 'if(id&&typeof forstaRittenGaller==="function"&&forstaRittenGaller())forstaRitten();');
}
if (arg.has("--muter-textur")) {
  console.log("MUTATION: förhandsbilden ritas inte om när texturen laddats");
  const fran = "    skapDukVantaTextur(m);";
  if (html.split(fran).length !== 2) { console.error("FEL  mutationen hittar inte sin rad"); process.exit(2); }
  html = html.replace(fran, "");
}
if (arg.has("--muter-forhand")) {
  console.log("MUTATION: förhandsbilden ritas som klossfigur");
  const fran = "  if(ritaSkapDuk3D(duk,u,W,H)){";
  if (html.split(fran).length !== 2) { console.error("FEL  mutationen hittar inte sin rad"); process.exit(2); }
  html = html.replace(fran, "  if(false){");
}
const srv = http.createServer((q, r) => { r.writeHead(200, { "content-type": "text/html" }); r.end(html); });
await new Promise(r => srv.listen(PORT, r));
const exe = process.env.CHROMIUM || "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const browser = await chromium.launch({ executablePath: fs.existsSync(exe) ? exe : undefined,
  args: ["--use-angle=swiftshader", "--no-sandbox", "--enable-unsafe-swiftshader"] });
const forhand = [];
const texturLage = [];
const sida = async () => {
  /* Språket låses: provet läser menyns svenska knapptext, och utan locale
     följer webbläsaren maskinens språk (menyn går genom meny.*). */
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, locale: "sv-SE" });
  const sidfel = []; page.on("pageerror", e => sidfel.push(e.message));
  await page.goto(`http://localhost:${PORT}/ridskolan.html`, { waitUntil: "load" });
  await page.waitForFunction(() => !!document.getElementById("bSkapHoppa"), null, { timeout: 30000 });
  await page.waitForTimeout(500);
  forhand.push(await page.evaluate(() => { const d = document.getElementById("skapDuk"); return d ? d.dataset.stil : null; }));
  /* #402: bilden som syns ska vara ritad med klädernas riktiga textur,
     inte med den grå reservrutan som ligger där tills bilden laddats. */
  texturLage.push(await page.waitForFunction(() => { const d = document.getElementById("skapDuk");
    return d && d.dataset.textur === "klar" ? "klar" : false; }, null, { timeout: 8000 })
    .then(h => h.jsonValue()).catch(() => page.evaluate(() => { const d = document.getElementById("skapDuk");
      return d ? d.dataset.textur || "(inget)" : null; })));
  await page.click("#bSkapHoppa");
  await page.waitForFunction(() => !!document.getElementById("bStart"), null, { timeout: 30000 });
  return { page, sidfel };
};
try {
  console.log("1  GÅ RUNT PÅ UBRF");
  const { page, sidfel } = await sida();
  const finns = await page.evaluate(() => { const b = document.getElementById("bUtforska"); return b ? b.textContent.trim() : null; });
  /* STARTSKÄRMEN (Tobias 2026-12-10: «när man loggar in så är det
     fortfarande roblox design»): förhandsbilden är den riktiga 3D-ryttaren,
     inte klossfiguren. */
  prova("startskärmens förhandsbild är 3D-ryttaren", forhand[0] === "3d", String(forhand[0]));
  prova("förhandsbilden ritas om med klädernas textur när den laddats (#402)", texturLage[0] === "klar", String(texturLage[0]));
  prova("en ny gäst ser «Gå runt på UBRF» i menyn", finns === "Gå runt på UBRF", finns || "ingen knapp");
  await page.click("#bUtforska");
  await page.waitForTimeout(6000);
  const s = await page.evaluate(() => ({ scen: G.scen, hast: G.hastId, pass: SPAR.pass,
    ov: !document.getElementById("ov").classList.contains("hide") }));
  prova("spelaren är till fots på gården, inte uppsutten", s.scen === "gard" && !s.ov, `scen ${s.scen} · overlay ${s.ov}`);
  prova("dagens häst är tilldelad, så ritten kan börja från stallet", !!s.hast, String(s.hast));
  prova("inga fel på sidan", sidfel.length === 0, sidfel.join(" | ") || "inga");
  await page.close();

  console.log("2  RID NU (oförändrat)");
  const b = await sida();
  await b.page.click("#bStart");
  await b.page.waitForFunction(() => G.scen === "lektion", null, { timeout: 20000 }).catch(() => {});
  const r = await b.page.evaluate(() => ({ scen: G.scen, forsta: !!(G.skotselRes && G.skotselRes.forstaRitten) }));
  prova("«Rid nu» gör fortfarande First Ride", r.scen === "lektion" && r.forsta, `scen ${r.scen}`);
  await b.page.close();
} catch (e) {
  console.error(e); fel++;
} finally {
  await browser.close(); srv.close();
}
console.log(fel ? `\nRÖTT: ${fel} fel` : "\nGRÖNT");
process.exit(fel ? 1 : 0);
