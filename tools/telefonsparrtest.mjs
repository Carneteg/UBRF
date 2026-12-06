/* TELEFONSPÄRREN (Tobias, 2026-12-06).

   «stöd bara dator och ipad och liknande enheter i den storleken» —
   helt spärrat på telefon, bara i webbspelet (src/enhet.js).

   Mäts i det byggda spelet, en enhet i taget:
     TELEFON (pek, kortaste sida < 600): meddelandet syns och täcker
       skärmen, inget annat i sidan syns, och spelets loop startar aldrig
       (G.t står kvar på 0 och inga 3D-bildrutor ritas);
     iPAD, iPAD MINI, DATOR och ett LITET DATORFÖNSTER utan pek: inget
       meddelande, och spelet går (G.t växer).

   Falsifiering (ska ge RÖTT): --muter-sparr (gränsen satt till 0, alltså
   ingen enhet räknas som telefon) och --muter-loop (loopen bryr sig inte
   om spärren).

   Kör: python3 tools/build.py && node tools/telefonsparrtest.mjs */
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
if (arg.has("--muter-sparr")) { console.log("MUTATION: ingen enhet räknas som telefon"); byt("const TELEFON_GRANS = 600;", "const TELEFON_GRANS = 0;"); }
if (arg.has("--muter-loop")) { console.log("MUTATION: loopen bryr sig inte om spärren"); byt('if(typeof UBRF_TELEFON!=="undefined"&&UBRF_TELEFON)return;', ""); }

const srv = http.createServer((q, r) => { r.writeHead(200, { "content-type": "text/html" }); r.end(html); });
await new Promise(r => srv.listen(PORT, r));
const exe = process.env.CHROMIUM || "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const browser = await chromium.launch({ executablePath: fs.existsSync(exe) ? exe : undefined,
  args: ["--use-angle=swiftshader", "--no-sandbox", "--enable-unsafe-swiftshader"] });

const IPHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
const ENHETER = [
  { namn: "telefon 390×844", sparr: true, ctx: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, userAgent: IPHONE_UA } },
  { namn: "telefon liggande 844×390", sparr: true, ctx: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, userAgent: IPHONE_UA } },
  { namn: "liten telefon 320×568", sparr: true, ctx: { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true, userAgent: IPHONE_UA } },
  { namn: "iPad liggande 1024×768", sparr: false, ctx: { viewport: { width: 1024, height: 768 }, hasTouch: true } },
  { namn: "iPad mini stående 744×1133", sparr: false, ctx: { viewport: { width: 744, height: 1133 }, hasTouch: true } },
  { namn: "dator 1366×768", sparr: false, ctx: { viewport: { width: 1366, height: 768 } } },
  { namn: "litet datorfönster 640×360 (utan pek)", sparr: false, ctx: { viewport: { width: 640, height: 360 } } },
];

try {
  for (const e of ENHETER) {
    const ctx = await browser.newContext({ ...e.ctx, locale: "sv-SE" });
    const page = await ctx.newPage();
    const sidfel = []; page.on("pageerror", x => sidfel.push(x.message));
    await page.goto(`http://localhost:${PORT}/ridskolan.html`, { waitUntil: "load" });
    await page.waitForTimeout(1500);
    const m = await page.evaluate(() => {
      const d = document.getElementById("telefonSparr");
      const r = d ? d.getBoundingClientRect() : null;
      const synligaAndra = [...document.body.children].filter(c => c.id !== "telefonSparr" && getComputedStyle(c).display !== "none"
        && c.getBoundingClientRect().width > 0).map(c => c.id || c.tagName);
      return { telefon: typeof UBRF_TELEFON !== "undefined" && UBRF_TELEFON, finns: !!d,
        tackter: !!r && r.width >= innerWidth - 1 && r.height >= innerHeight - 1, synligaAndra,
        text: d ? d.innerText.slice(0, 80) : "", t0: (typeof G !== "undefined" && G.t) || 0 };
    });
    await page.waitForTimeout(600);
    const t1 = await page.evaluate(() => (typeof G !== "undefined" && G.t) || 0);
    console.log(`${e.namn}`);
    if (e.sparr) {
      prova("räknas som telefon och meddelandet täcker skärmen", m.telefon && m.finns && m.tackter, `«${m.text.replace(/\n/g, " ")}»`);
      prova("inget annat i sidan syns", m.synligaAndra.length === 0, m.synligaAndra.join(", ") || "inget");
      prova("spelets loop startar aldrig", t1 === 0, `G.t ${t1.toFixed(2)}`);
    } else {
      prova("räknas inte som telefon, inget meddelande", !m.telefon && !m.finns, m.finns ? "meddelandet visas" : "inget meddelande");
      prova("spelet går", t1 > m.t0, `G.t ${m.t0.toFixed(2)} → ${t1.toFixed(2)}`);
    }
    prova("inga fel på sidan", sidfel.length === 0, sidfel.join(" | ") || "inga");
    await ctx.close();
  }
} catch (x) {
  prova("provet kördes till slut", false, String(x && x.message || x).slice(0, 300));
} finally {
  await browser.close(); srv.close();
}
if (fel) { console.log(`${fel} FEL`); process.exit(1); }
console.log("ALLA OK");
