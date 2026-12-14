#!/usr/bin/env node
/* Visuell grind — kontrakten runt reviewkamerorna (issue #78):

   1. qa/visual-gate/kameror.json är giltig: tolv kameror med unika ID,
      scen, läge och referenslista; granskningsstatus bara EJ_GRANSKAD,
      MISMATCH eller CHATGPT_VISUAL_PASS. VISUALLY_ACCEPTED finns inte —
      automation får aldrig sätta en visuell acceptans, och en människa
      sätter den i PR:n, inte i en JSON.
   2. Varje referens som pekas ut finns i repot (en referens som inte
      finns är ett hål i evidensen, inte ett stavfel).
   3. Roblox har samma vyer: varje kamera-ID finns som `id = "…"` i
      roblox/buildings/Vyer.luau (gruppen Visuell grind), så att Studio-QA
      och webbens screenshot-pack pratar om samma bild.

   Kör: node tools/kolla-visuell-grind.mjs   (exit 1 vid fel) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { referensfil } from "./referensrot.mjs";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const KRAVDA = ["STALL-ANKOMST", "STALL-ENTRE", "STALL-UPPEHALL", "STALL-UPPEHALL-SOFFA", "STALL-TEORISAL", "STALL-SADELKAMMARE", "STALL-GANG-A", "HASTPASSAGE",
  "RIDHUS-ENTRE", "RIDHUS-SKAPKORRIDOR", "ARENA-A", "ARENA-C", "LAKTARE", "C-BLOCK-OVRE",
  "RIDHUS-RECEPTION", "RIDHUS-ENTRE-INNE", "RIDHUS-LAKTARTRAPPA", "STALL-KLUBBDORRAR", "RIDHUS-SKAPRUM",
  "STALL-EFTER-PAUSRUM-V1", "STALL-EFTER-PAUSRUM-V2",
  /* RIDHUS-KLUBBGANG ur ridhus-klubb-15 (den enda vyn SÖDERUT: skåpraden
     vänster, receptionen höger). Tillagd 2026-09-10 efter ChatGPT:s visuella
     omreview; `RIDHUS-RECEPTIONSFRONT` fanns kort men togs bort samma dag
     eftersom arbetsordern punkt 3 vill se den läsbara glasfronten i
     RIDHUS-RECEPTION, som korrigerades i stället — två kameror mot samma vägg
     är utfyllnad. Entré-, skåpkorridor- och receptionskamerorna är
     KORRIGERADE, inte omdöpta: se `text`-fälten i kameror.json för de mätta
     vinklarna mot glasfrontens normal som motiverar varje läge. */
  "RIDHUS-KLUBBGANG"];
const TILLATNA = new Set(["EJ_GRANSKAD", "MISMATCH", "CHATGPT_VISUAL_PASS"]);
let fel = 0;
const saga = (ok, t) => { if (!ok) fel++; console.log(`  ${ok ? "OK  " : "FEL "} ${t}`); };

const k = JSON.parse(fs.readFileSync(path.join(ROT, "qa/visual-gate/kameror.json"), "utf8"));
const ids = k.kameror.map(c => c.id);
saga(KRAVDA.every(id => ids.includes(id)) && ids.length === KRAVDA.length, `de tolv kamerorna i #78 + STALL-ANKOMST + STALL-UPPEHALL-SOFFA + de fyra ur reviewn 07:54 + RIDHUS-SKAPRUM (PO 11:56) + STALL-EFTER-PAUSRUM-V1/V2 (PO 15:15) finns, inga fler (${ids.length})`);
saga(new Set(ids).size === ids.length, "kamera-ID är unika");
for (const c of k.kameror) {
  saga(["gard", "stallinne", "ridhusinne"].includes(c.scen) && c.lage && c.lage.x !== undefined && c.lage.y !== undefined && c.lage.rikt !== undefined,
    `${c.id}: scen och läge (x, y, rikt)`);
  saga(TILLATNA.has(c.granskning && c.granskning.status), `${c.id}: granskning.status ${c.granskning && c.granskning.status} är tillåten`);
  saga(c.granskning.status === "EJ_GRANSKAD" || (c.granskning.av && c.granskning.head),
    `${c.id}: en satt status bär vem och vilken head`);
  for (const r of c.referenser || []) saga(fs.existsSync(referensfil(r)), `${c.id}: referensen ${r} finns i repot`);
  saga(Array.isArray(c.gap), `${c.id}: gap är en lista (tom = inget känt REFERENCE GAP)`);
}
/* Product Owner 2026-09-04 (#78): de anonyma gårdsfigurerna är borttagna
   och får inte komma tillbaka som dekor. Lektionernas NPC-ryttare
   (NPC_ELEVER) är en roll, inte dekor, och lämnas i fred. */
{
  const src = fs.readdirSync(path.join(ROT, "src")).filter(f => f.endsWith(".js")).map(f => [f, fs.readFileSync(path.join(ROT, "src", f), "utf8")]);
  for (const [f, t] of src) {
    saga(!/gardsFolk/.test(t), `${f}: ingen gardsFolk()`);
    const kod = t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    saga(!/vid picknickborden|förälder vid lekhagen|på väg längs grusvägen/.test(kod), `${f}: ingen gårdsfigurlista i koden (kommentarer undantagna)`);
  }
  saga(src.some(([, t]) => /NPC_ELEVER/.test(t)), "lektionernas NPC-ryttare (NPC_ELEVER) finns kvar");
}
for (const c of k.kameror) saga(typeof c.ram === "string" && c.ram.length > 20, `${c.id}: ramkontrakt (vad som ska synas) finns`);
const vyer = fs.readFileSync(path.join(ROT, "roblox/buildings/Vyer.luau"), "utf8");
for (const id of ids) saga(vyer.includes(`"${id}"`), `Roblox Vyer.luau har vyn ${id}`);
saga(!k.kameror.some(c => JSON.stringify(c.granskning || {}).includes("VISUALLY_ACCEPTED")), "ingen kamera bär VISUALLY_ACCEPTED (statusen finns inte för automation)");
console.log(fel ? `\n${fel} fel.` : "\nVisuell grind: kameralistan och Roblox-vyerna stämmer.");
process.exit(fel ? 1 : 0);
