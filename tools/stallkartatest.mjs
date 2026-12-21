#!/usr/bin/env node
/* #401 — STALLKARTANS HÄSTNAMN ÄR LÄSBARA OCH KROCKAR INTE.

   Tobias provspel 2026-12-21: «hästnamnen ligger ovanpå varandra i boxarna
   (Tobleroney/Tennessee, Dexter/Dexter …) och bokstäverna är små».

   Orsaken var att namnet skrevs i gången, åt boxdörrens håll, och att
   raderna på var sin sida av samma gång skrev in i samma smala remsa.
   Nu står namnet inne i hästens egen box (`ritaBoxNamn2D` i src/world.js),
   och ritaren lämnar varje namns ruta i `V2T.namnRutor`.

   Provet öppnar stallets 2D-karta i tre fönsterstorlekar (PC, stor PC och
   iPad liggande) och kräver:
     1. varje häst i en box har ett namn på kartan,
     2. namnet ligger helt inne i sin egen box,
     3. inga två namn överlappar,
     4. typsnittet är minst 7 px,
     5. raderna är namnets ord i ordning; ett kortat ord slutar med «…»
        och är början av det riktiga ordet.

   Falsifiering (ska ge RÖTT):
     --muter-gang   namnet skrivs ut i gången som förut

   Kör: python3 tools/build.py && node tools/stallkartatest.mjs */
import { chromium } from "playwright";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = new Set(process.argv.slice(2));
let fel = 0;
const prova = (namn, ok, detalj = "") => {
  console.log(`  ${ok ? "OK  " : "FEL "} ${namn}${detalj !== "" ? " — " + detalj : ""}`);
  if (!ok) fel++;
};

let html = fs.readFileSync(path.join(ROT, "dist/ridskolan.html"), "utf8");
if (arg.has("--muter-gang")) {
  console.log("MUTATION: namnet skrivs ut i gången som förut");
  const fran = "const px=a+bw/2-bred/2, py=b+bh-hoj-1;";
  if (html.split(fran).length !== 2) { console.error("FEL  mutationen hittar inte sin rad"); process.exit(2); }
  html = html.replace(fran, "const px=a+bw+6, py=b+bh/2-hoj/2;");
}

const PORT = +(process.env.PORT || 8842);
const srv = http.createServer((q, r) => { r.writeHead(200, { "content-type": "text/html; charset=utf-8" }); r.end(html); });
await new Promise(r => srv.listen(PORT, r));
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});

const skar = (p, q) => p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h;
const inne = (r, b) => r.x >= b.x - 0.5 && r.y >= b.y - 0.5 && r.x + r.w <= b.x + b.w + 0.5 && r.y + r.h <= b.y + b.h + 0.5;

try {
  for (const [vynamn, vp] of [["PC 1280×720", { width: 1280, height: 720 }],
    ["PC 1920×1080", { width: 1920, height: 1080 }], ["iPad 1180×820", { width: 1180, height: 820 }]]) {
    console.log(`── ${vynamn} ──`);
    const page = await browser.newPage({ viewport: vp });
    const sidfel = []; page.on("pageerror", e => sidfel.push(e.message));
    await page.goto(`http://localhost:${PORT}/`, { waitUntil: "load" });
    await page.waitForTimeout(700);
    await page.evaluate(() => { overlay(false); window.SPRAKET = "sv"; SPAR.pass = 3; startaVandring(); });
    await page.waitForTimeout(400);
    await page.evaluate(() => { gaTill("stallinne", { x: 7.5, y: 20, rikt: 0 }); });
    await page.waitForTimeout(600);
    await page.evaluate(() => { G.vy = "2d"; G.vyScen = G.scen; vyMarkera(); });
    await page.waitForFunction(() => V2T.scen === "stallinne" && Array.isArray(V2T.namnRutor) && V2T.namnRutor.length > 0,
      null, { timeout: 30000 }).catch(() => {});
    const m = await page.evaluate(() => {
      /* Hästarna i boxarna enligt samma data som ritaren läser. */
      const S = STALLINNE; let antal = 0;
      for (const rad of S.rader) { const lista = S.boxar[rad.id] || [];
        for (let i = 0; i < antalFack(rad.id); i++) {
          const y0 = boxY(i, rad.id) - S.boxB / 2; if (y0 + S.boxB > S.klubbY) break;
          if (boxHast(lista[i])) antal++; } }
      return { antal, rutor: V2T.namnRutor || [], s: V2T.s, scen: G.scen, vy: G.vy };
    });
    prova(`KONTROLL: stallets 2D-karta visas (skala ${m.s && m.s.toFixed(1)} px/m)`, m.scen === "stallinne" && m.vy === "2d", `${m.scen} · ${m.vy}`);
    prova("varje häst i en box har sitt namn på kartan", m.rutor.length === m.antal && m.antal > 10, `${m.rutor.length} namn · ${m.antal} hästar`);
    const utanfor = m.rutor.filter(r => !inne(r, r.box));
    prova("varje namn ligger helt inne i sin egen box", utanfor.length === 0,
      utanfor.slice(0, 3).map(r => r.namn).join(", ") || "alla");
    const krockar = [];
    for (let i = 0; i < m.rutor.length; i++) for (let j = i + 1; j < m.rutor.length; j++)
      if (skar(m.rutor[i], m.rutor[j])) krockar.push(`${m.rutor[i].namn}/${m.rutor[j].namn}`);
    prova("inga två namn överlappar", krockar.length === 0, krockar.slice(0, 4).join(", ") || "inga");
    const minF = Math.min(...m.rutor.map(r => r.f));
    prova("typsnittet är minst 7 px", minF >= 7, `minst ${minF} px`);
    /* Varje rad är nästa ord i namnet, i ordning; en rad som slutar med
       «…» är början av nästa ord (eller ordgrupp). «Blackr… / Jack» är
       alltså rätt, «Jack / Black…» eller «Bla…» för «Dexter» är fel. */
    const ratt = (namn, rader) => {
      const ord = String(namn).split(/\s+/).filter(Boolean); let i = 0;
      for (const L of rader) {
        const kort = L.endsWith("…"), stam = kort ? L.slice(0, -1).trimEnd() : L;
        let hittad = false;
        for (let k = 1; i + k <= ord.length; k++) {
          const j = ord.slice(i, i + k).join(" ");
          if (kort ? (stam.length > 0 && j.startsWith(stam)) : j === stam) { i += k; hittad = true; break; }
        }
        if (!hittad) return false;
      }
      return i === ord.length || rader[rader.length - 1].endsWith("…");
    };
    const fel5 = m.rutor.filter(r => !ratt(r.namn, r.rader));
    const hela = m.rutor.filter(r => !r.rader.join(" ").endsWith("…")).length;
    prova("varje namn är helt eller början av namnet med «…»", fel5.length === 0,
      `${hela} av ${m.rutor.length} hela${fel5.length ? " · fel: " + fel5.slice(0, 3).map(r => r.namn).join(", ") : ""}`);
    prova("inga fel på sidan", sidfel.length === 0, sidfel.slice(0, 2).join(" | ") || "inga");
    await page.close();
  }
} catch (e) {
  prova("provet kördes till slut", false, String(e && e.message || e).slice(0, 300));
}
await browser.close(); srv.close();
console.log(fel ? `\n${fel} FEL` : "\nGRÖNT");
process.exit(fel ? 1 : 0);
