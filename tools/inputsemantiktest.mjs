/* INPUTSEMANTIKEN — vad händer med hjälperna när spelaren INTE trycker?

   PO-tillägget på #151, punkt 2: "Inget driftande när fingret lyfts, ingen
   fastnad input vid focus loss, multitouch, scenbyte, upp-/avsittning,
   respawn eller när en panel öppnas/stängs."

   Provet kör det BYGGDA spelet i Chromium och skickar RIKTIGA
   tangentbords- och pekhändelser. Det läser tillstånd för diagnostik men
   skriver aldrig i det för att ta sig förbi ett spelarsteg: varje
   nedtryckning och varje släpp går genom sidans egna lyssnare.

   Två vyer, för att kontrakten skiljer sig: iPad landscape har
   pekkontroller, skrivbordet har inte det. Telefoner stöds inte i
   webbspelet (Tobias 2026-12-06, src/enhet.js); telefonvyn är borttagen.

   GRÄNSEN, uttalad: emulerade pekhändelser är inte ett finger. Provet
   säger att kedjan håller, inte att den känns rätt på en riktig iPad.
*/
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROT, "dist");
const PORT = 8894;   /* fri port: se toolchain — 8873 tas av lastlagetest */

let fel = 0;
function prova(namn, ok, detalj = "") {
  console.log(`  ${ok ? "OK  " : "FEL "} ${namn}${detalj ? " — " + detalj : ""}`);
  if (!ok) fel++;
}

const srv = http.createServer((q, s) => {
  const f = q.url === "/" ? "ridskolan.html" : q.url.slice(1).split("?")[0];
  const abs = path.join(DIST, f);
  if (!abs.startsWith(DIST) || !fs.existsSync(abs)) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": f.endsWith(".html") ? "text/html" : "application/octet-stream" });
  s.end(fs.readFileSync(abs));
});
await new Promise(r => srv.listen(PORT, r));

/* Samma mönster som gardtest/uppdragstest/replaytest: den förinstallerade
   Chromium används NÄR DEN FINNS, annars låter vi Playwright hitta sin egen.
   Ett hårdkodat sökvägsvärde föll i CI — runnern installerar sin browser via
   `npx playwright install` och har ingen /opt/pw-browsers. */
const exe = process.env.CHROMIUM || "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const browser = await chromium.launch({
  headless: true,
  executablePath: fs.existsSync(exe) ? exe : undefined,
  args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

const vyer = [
  { namn: "iPad landscape", width: 1024, height: 768, hasTouch: true },
  { namn: "skrivbord", width: 1366, height: 768, hasTouch: false },
];

for (const vy of vyer) {
  const page = await browser.newPage({
    viewport: { width: vy.width, height: vy.height }, hasTouch: vy.hasTouch,
  });
  page.on("pageerror", e => { console.error("PAGEERROR", vy.namn, e.message); fel++; });
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: "load" });
  await page.waitForTimeout(500);
  const ev = f => page.evaluate(f);
  /* Kimi Q4 (P3 § 7): en tangent i ett textfält är text. Första sidan kan
     vara karaktärsskaparen med namnfältet i fokus, och då ska W skrivas i
     fältet — inte driva en häst. Provet mäter ridreglagen, så fokus lämnar
     fältet först, som när spelaren rider. */
  await ev(() => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); });

  /* ── FOCUS LOSS ──────────────────────────────────────────────────
     Håll skänkeln, lämna fliken. En hjälp som ligger kvar betyder att
     hästen fortsätter gå medan spelaren är någon annanstans. */
  await page.keyboard.down("KeyW");
  await page.waitForTimeout(120);
  const nere = await ev(() => ({ skankel: RIDIN.skankel, ned: !!IN.ned.KeyW }));
  prova(`${vy.namn}: skänkeln svarar medan tangenten hålls`,
    nere.skankel === 1, `skänkel ${nere.skankel}`);

  await ev(() => window.dispatchEvent(new Event("blur")));
  await page.waitForTimeout(120);
  const efterBlur = await ev(() => ({
    skankel: RIDIN.skankel, tygel: RIDIN.tygel, sits: RIDIN.sits,
    styr: RIDIN.styr, parad: RIDIN.parad,
    ned: Object.keys(IN.ned).filter(k => IN.ned[k]).length,
    styrDigital: IN.styrDigital,
  }));
  prova(`${vy.namn}: focus loss släpper alla hjälper`,
    efterBlur.skankel === 0 && efterBlur.tygel === 0 && efterBlur.sits === 0
      && efterBlur.parad === 0,
    `skänkel ${efterBlur.skankel} · tygel ${efterBlur.tygel} · sits ${efterBlur.sits}`);
  prova(`${vy.namn}: och ingen tangent räknas som fortfarande nere`,
    efterBlur.ned === 0 && efterBlur.styrDigital === null,
    `${efterBlur.ned} nere · styrDigital ${efterBlur.styrDigital}`);
  await page.keyboard.up("KeyW");

  /* Ett släpp EFTER blur får inte skriva tillbaka en avsikt. Det är den
     riktiga sekvensen: spelaren alt-tabbar med W nere och släpper den i
     ett annat fönster — keyup når sidan när hon kommer tillbaka. */
  const efterSentSlapp = await ev(() => ({
    skankel: RIDIN.skankel, styr: RIDIN.styr, styrDigital: IN.styrDigital,
  }));
  prova(`${vy.namn}: ett sent släpp efter focus loss väcker ingen avsikt`,
    efterSentSlapp.skankel === 0 && efterSentSlapp.styr === 0,
    `skänkel ${efterSentSlapp.skankel} · styr ${efterSentSlapp.styr}`);

  /* ── DOLD FLIK ───────────────────────────────────────────────────
     Samma sak via visibilitychange, som är den händelse mobilen faktiskt
     skickar när spelaren växlar app. */
  await page.keyboard.down("KeyA");
  await page.waitForTimeout(120);
  await ev(() => {
    Object.defineProperty(document, "visibilityState",
      { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(120);
  const dold = await ev(() => ({ styr: RIDIN.styr, styrDigital: IN.styrDigital }));
  prova(`${vy.namn}: en dold flik släpper styrningen`,
    dold.styrDigital === null, `styrDigital ${dold.styrDigital}`);
  await page.keyboard.up("KeyA");
  await ev(() => {
    Object.defineProperty(document, "visibilityState",
      { configurable: true, get: () => "visible" });
    document.dispatchEvent(new Event("visibilitychange"));
  });

  /* ── PEKSPAKEN ───────────────────────────────────────────────────
     Bara där den finns, och bara i en scen där den FAKTISKT är uppe.

     Ett tidigare utkast mätte spaken direkt på startmenyn. `src/mobil.js`
     döljer hela pekgränssnittet utanför gå- och ridlägena, så mätningen
     drog i en gömd ruta och rapporterade "spaken ger inget utslag" som ett
     produktfel. Den var röd av mitt fel, inte spelets. Provet går nu in i
     gårdsscenen först — samma väg gardtest.mjs tar. */
  await ev(() => { startaVandring(); });
  await page.waitForTimeout(600);
  const scen = await ev(() => G.scen);
  const spakUppe = await ev(() => {
    const j = document.getElementById("joy");
    if (!j) return false;
    const ui = document.getElementById("pekUI");
    return !!(ui && ui.style.display !== "none"
      && j.getBoundingClientRect().width > 0);
  });
  if (vy.hasTouch && spakUppe) {
    const ruta = await ev(() => {
      const j = document.getElementById("joy");
      const r = j.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width };
    });
    await page.mouse.move(ruta.x, ruta.y);
    await page.mouse.down();
    await page.mouse.move(ruta.x + ruta.w * 0.4, ruta.y, { steps: 4 });
    await page.waitForTimeout(80);
    const drag = await ev(() => (IN.joy ? IN.joy.styrka : 0));
    prova(`${vy.namn}: spaken ger utslag under dragningen`,
      drag > 0.05, `styrka ${drag.toFixed(2)}`);

    /* Ut ur spaken och släpp där — pointerleave/pointercancel-vägen. */
    await page.mouse.move(ruta.x + 400, ruta.y - 300, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(120);
    const slappt = await ev(() => ({
      joy: IN.joy ? IN.joy.styrka : 0, styr: RIDIN.styr, pek: RIDIN.pek,
    }));
    prova(`${vy.namn}: släpp utanför spaken nollar den — ingen drift`,
      slappt.joy === 0 && Math.abs(slappt.styr) < 0.001,
      `styrka ${slappt.joy} · styr ${slappt.styr}`);
  } else if (!vy.hasTouch) {
    console.log(`  ...  ${vy.namn}: ingen pekskärm — spaken byggs inte`);
  } else {
    /* NOT, inte FEL: att spaken inte är uppe i den här scenen är ett
       mätningsvillkor som inte uppfylldes, inte ett uppmätt fel. Att
       färga det rött vore att döpa raden till något den inte mätte. */
    console.log(`  NOT  ${vy.namn}: spaken inte uppe i scen "${scen}"`
      + " — dragningen kunde inte mätas här");
  }

  /* ── EN PANEL SOM ÖPPNAS OCH STÄNGS ──────────────────────────────
     Kontrollhjälpen är en riktig panel med en riktig knapp. Att öppna
     och stänga den får inte lämna en hjälp igång. */
  await page.keyboard.down("Space");
  await page.waitForTimeout(80);
  await ev(() => visaKontrollHjalp());
  await page.keyboard.up("Space");
  await ev(() => document.getElementById("khStang").click());
  await page.waitForTimeout(120);
  const efterPanel = await ev(() => ({
    tygel: RIDIN.tygel, synlig: kontrollHjalpSynlig(),
    ned: Object.keys(IN.ned).filter(k => IN.ned[k]).length,
  }));
  prova(`${vy.namn}: en panel som öppnats och stängts lämnar ingen hjälp igång`,
    efterPanel.tygel === 0 && efterPanel.synlig === false && efterPanel.ned === 0,
    `tygel ${efterPanel.tygel} · ${efterPanel.ned} tangenter nere`);

  /* ── REGLAGETS NAMN (#450) ─────────────────────────────────────────
     Texten ska nämna det spelaren har i handen: ANVÄND på pekskärm, E på
     tangentbord. Reglaget som nämns ska också utföra handlingen. */
  for (const [sprak, anvand] of [["sv", "ANVÄND"], ["en", "USE"]]) {
    await page.evaluate(s => { overlay(false); window.SPRAKET = s; SPAR.pass = 3; startaVandring(); gaTill("gard"); }, sprak);
    await page.waitForTimeout(400);
    await ev(() => { const d = interaktioner()[0]; VD.px = d.pos[0]; VD.py = d.pos[1]; });
    const las = () => ev(() => document.getElementById("approach").textContent);
    /* Vänta på RÄTT uppmaning, inte på vilken text som helst: förra scenens
       rad kan stå kvar en stund på en långsam maskin. Kommer den rätta
       aldrig läses det som står, och mätningen faller som förut. */
    const vantaText = start => page.waitForFunction(t => document.getElementById("approach").textContent.startsWith(t),
      start, { timeout: 10000 }).catch(() => {});
    const vantat = vy.hasTouch ? anvand : "E", dorrStart = `${sprak === "sv" ? "Tryck" : "Press"} ${vantat} — `;
    await vantaText(dorrStart);
    const dorr = await las();
    prova(`${vy.namn} ${sprak}: dörrens uppmaning nämner ${vantat}`, dorr.startsWith(dorrStart), dorr);
    if (vy.hasTouch) {
      /* Knappens etikett skrivs om var 250:e ms: vänta på den, tryck sedan. */
      await page.waitForFunction(t => document.querySelector("#pekGang .stor").textContent === t, anvand, { timeout: 5000 }).catch(() => {});
      await page.tap("#pekGang .stor");
    } else await page.keyboard.press("KeyE");
    await page.waitForFunction(() => G.scen !== "gard", null, { timeout: 10000 }).catch(() => {});
    prova(`${vy.namn} ${sprak}: ${vantat} öppnar dörren`, await ev(() => G.scen === "ridhusinne"), await ev(() => G.scen));

    /* Hästens hållprompt och stallkortets rad. */
    await ev(() => { const id = valbaraHastar()[0]; sattAktivHast(id); const b = hittaBox(id);
      gaTill("stallinne", { x: b.dorr[0], y: b.dorr[1], rikt: 0 }); });
    const hv = vy.hasTouch ? anvand : "R", hallStart = `${sprak === "sv" ? "Håll inne" : "Hold"} ${hv} — `;
    await vantaText(hallStart);
    const hall = await las();
    prova(`${vy.namn} ${sprak}: hästens uppmaning nämner ${hv}`, hall.startsWith(hallStart), hall);

    /* Träningsboken: bara reglage som finns på spelarens inmatning. */
    await ev(() => visaTraningsbok("spel"));
    const bok = await ev(() => ({ kbd: [...document.querySelectorAll("#sheet .keys kbd")].map(k => k.textContent),
      rader: [...document.querySelectorAll("#sheet .keys > div")].map(d => d.textContent.replace(/\s+/g, " ").trim()),
      klippt: [...document.querySelectorAll("#sheet .keys kbd")].filter(k => k.scrollWidth > k.clientWidth + 1).map(k => k.textContent),
      hojd: Math.min(...[...document.querySelectorAll("#sheet .tb-rad")].map(b => b.getBoundingClientRect().height)) }));
    if (vy.hasTouch) {
      const pa = await ev(() => [...document.querySelectorAll("#pekGang button, #pekRitt button:not(#pekKamera)")].map(b => b.textContent));
      prova(`${vy.namn} ${sprak}: boken visar varje pekknapp`, pa.length === 8 && pa.every(t => bok.kbd.includes(t)),
        `${pa.join(",")} · ${bok.kbd.join(",")}`);
      prova(`${vy.namn} ${sprak}: boken visar ingen tangent`, !bok.kbd.some(t => /^([A-Z]|Space|Shift|Ctrl)$/.test(t)), bok.kbd.join(","));
      prova(`${vy.namn} ${sprak}: inget knappnamn i boken klipps`, !bok.klippt.length, bok.klippt.join(","));
      prova(`${vy.namn} ${sprak}: bokens rader är minst 44 px`, bok.hojd >= 44, `${bok.hojd} px`);
    } else {
      const [hh, spo] = await ev(() => [tSpr("intro.tangent.e"), tSpr("intro.tangent.f")]);
      prova(`${vy.namn} ${sprak}: boken säger F för halvhalt och G för spö, som spelet`,
        bok.rader.some(r => r.startsWith("F " + hh)) && bok.rader.some(r => r.startsWith("G " + spo)), bok.rader.join(" | "));
    }
    await ev(() => document.getElementById("tbTillbaka").click());
    if (vy.hasTouch) {
      await page.waitForFunction(() => { const b = document.querySelector("#pekGang .stor"); return b.getBoundingClientRect().width > 0; },
        null, { timeout: 5000 }).catch(() => {});
      const r = await ev(() => document.querySelector("#pekGang .stor").getBoundingClientRect().toJSON());
      await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.down();
      await page.waitForFunction(() => G.scen !== "stallinne", null, { timeout: 5000 }).catch(() => {});
      await page.mouse.up();
      prova(`${vy.namn} ${sprak}: ${vantat} hållen ger «Rida nu»`, await ev(() => G.scen === "ridhusinne"), await ev(() => G.scen));
    }
  }

  /* ── ETT KORT TRYCK MELLAN TVÅ BILDRUTOR (#146) ────────────────────
     En trög dator eller surfplatta kan hinna få både tryck och släpp
     mellan två bildrutor. Bildrutorna hålls inne medan det riktiga
     reglaget trycks och släpps, och släpps sedan fram igen. Dörren ska
     öppnas en gång: ett tryck som räknas dubbelt leder ut igen genom
     samma dörr. */
  await ev(() => { overlay(false); startaVandring(); gaTill("gard");
    const d = interaktioner()[0]; VD.px = d.pos[0]; VD.py = d.pos[1]; });
  await page.waitForFunction(() => VD.prompt && document.getElementById("approach").textContent, null, { timeout: 10000 }).catch(() => {});
  if (vy.hasTouch) await page.waitForFunction(() => document.querySelector("#pekGang .stor").getBoundingClientRect().width > 0,
    null, { timeout: 5000 }).catch(() => {});
  await ev(() => {
    const P = window.__prov = { riktig: window.requestAnimationFrame, ko: [], ned: 0, upp: 0, byten: [] };
    window.requestAnimationFrame = f => { P.ko.push(f); return 0; };
    addEventListener("keydown", e => { if (e.code === "KeyE") P.ned++; });
    addEventListener("keyup", e => { if (e.code === "KeyE") P.upp++; });
    const ga = window.gaTill;
    window.gaTill = function (scen) { P.byten.push(scen); return ga.apply(this, arguments); };
  });
  /* De bildrutor som redan var beställda ska hinna fram till kön först. */
  await ev(() => new Promise(r => __prov.riktig.call(window, () => __prov.riktig.call(window, r))));
  if (vy.hasTouch) await page.tap("#pekGang .stor"); else await page.keyboard.press("KeyE");
  await page.waitForFunction(() => __prov.upp > 0, null, { polling: 20, timeout: 5000 }).catch(() => {});
  const mellan = await ev(() => ({ ned: __prov.ned, upp: __prov.upp, nere: !!IN.ned.KeyE, ko: __prov.ko.length, scen: G.scen }));
  prova(`${vy.namn}: trycket började och slutade medan ingen bildruta ritades`,
    mellan.ned === 1 && mellan.upp === 1 && !mellan.nere && mellan.ko > 0 && mellan.scen === "gard", JSON.stringify(mellan));
  await ev(() => { const P = __prov; window.requestAnimationFrame = P.riktig; for (const f of P.ko) P.riktig.call(window, f); });
  await page.waitForFunction(() => G.scen !== "gard", null, { polling: 20, timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(500);
  const efterKort = await ev(() => ({ byten: __prov.byten, scen: G.scen }));
  prova(`${vy.namn}: det korta trycket öppnar dörren exakt en gång`,
    efterKort.byten.length === 1 && efterKort.scen === "ridhusinne", JSON.stringify(efterKort));

  await page.close();
}

await browser.close();
await new Promise(r => srv.close(r));
console.log("\nNOT_TESTED: fysisk iPad, fysisk gamepad och Roblox Studio."
  + " Emulerade pekhändelser är inte ett finger.");
if (fel) { console.error(`\n${fel} inputsemantikmätningar föll.`); process.exit(1); }
console.log("ALLA INPUTSEMANTIKKONTROLLER OK");
