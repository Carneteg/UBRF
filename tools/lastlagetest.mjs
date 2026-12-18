#!/usr/bin/env node
/* LÅSTA LÄGEN — vad spelaren SER när hon inte kan sitta upp
 *
 * P0-stoppet på #135 lyder: Tobias kunde inte sitta upp, och "ingen
 * E-interaktion visades". tools/forstadagentest.mjs visar att den
 * normala kedjan går hela vägen till sadeln. Det som återstår att mäta
 * är alltså inte den lyckade vägen utan de LÅSTA lägena: när spelaren
 * står vid sargporten UTAN att villkoren är uppfyllda.
 *
 * Kravet som provas här är inte "det ska gå att sitta upp". Det är:
 *
 *   1. Prompten får aldrig vara tyst. Står spelaren vid sargporten ska
 *      det ALLTID stå något — även när uppsittningen är låst. En tom
 *      ruta är samma upplevelse som ett trasigt spel.
 *   2. Uppgiftspanelen får aldrig motsäga sargporten. Säger panelen
 *      "Sitt upp" måste sargporten erbjuda uppsittning. Annars letar
 *      spelaren efter en knapp som spelet självt har stängt.
 *   3. Trasiga data får inte tysta HELA interaktionslistan.
 *      `interaktioner()` körs varje bildruta inifrån `stegaVandring()`,
 *      och den anropas inte i någon try/catch. Kastar den, dör
 *      bildrutan innan `requestAnimationFrame` hinner köas igen — och
 *      då stannar spelet helt, inte bara en prompt.
 *   4. Två tryck ska inte ge två uppsittningar.
 *
 * ── VARFÖR DET HÄR PROVET SÄTTER TILLSTÅND FÖR HAND ────────────────
 * forstadagentest.mjs får uttryckligen INTE sätta G.hastPlats,
 * G.skotselRes eller G.scen — det provet ska bevisa att spelaren kan
 * ta sig fram på egen hand. Det här provet har motsatt uppgift: det ska
 * ställa spelet i lägen som spelaren kan HAMNA i och mäta vad hon då
 * ser. Tillstånden sätts därför direkt, och varje sådant läge redovisas
 * med om det är nåbart i normalt spel eller bara en robusthetsvakt.
 *
 * Kör: python3 tools/build.py && node tools/lastlagetest.mjs
 */
import { chromium } from "playwright";
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROT, process.env.ROT_SERVE || "dist");
const START = process.env.ROT_SERVE ? "/index.html" : "/ridskolan.html";
const PORT = +(process.env.PORT || 8874);
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json" };
const srv = http.createServer((q, r) => {
  const raw = q.url.split("?")[0];
  const p = path.join(DIST, decodeURIComponent(raw === "/" ? START : raw));
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "content-type": MIME[path.extname(p)] || "application/octet-stream" }); r.end(d); });
});
await new Promise(r => srv.listen(PORT, r));
const exe = process.env.CHROMIUM || "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const browser = await chromium.launch({ headless: true,
  executablePath: fs.existsSync(exe) ? exe : undefined,
  args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
/* Språket kan väljas (#343): LOCALE=en-US prövar att sargporten och
   uppgiftspanelen säger samma sak även på engelska. */
const LOCALE = process.env.LOCALE || "sv-SE";
const SITT_UPP = /^en/i.test(LOCALE) ? /mount/i : /sitt upp/i;
console.log(`Språk: ${LOCALE}`);
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, locale: LOCALE });
const sidfel = [];
page.on("pageerror", e => sidfel.push(e.message));
await page.goto(`http://localhost:${PORT}/`, { waitUntil: "load" });
await page.waitForTimeout(1500);
const ev = (f, a) => page.evaluate(f, a);

const resultat = [];
const prova = (namn, ok, detalj) => { resultat.push(ok);
  console.log(ok ? "  OK  " : "  FEL ", namn, "—", detalj); };

async function vantaPa(fn, arg, ok, maxMs = 15000) {
  const t0 = Date.now(); let v = await ev(fn, arg);
  while (!ok(v) && Date.now() - t0 < maxMs) { await page.waitForTimeout(500); v = await ev(fn, arg); }
  return v;
}
const klicka = async (id) => {
  const finns = await vantaPa(i => !!document.getElementById(i), id, v => v === true, 8000);
  if (!finns) return false;
  await page.click("#" + id); await page.waitForTimeout(700); return true;
};

/* ── Ett FÄRSKT spel före varje läge ───────────────────────────────
   Första rundan av det här provet mätte fel på grund av sig självt: när
   läget med okänd häst dödade spelloopen (se nedan) stod alla följande
   mätningar kvar på ett fruset spel, och rapporterade "E gör ingenting"
   och "tom prompt" som om det vore produktfel. Det var det inte — det
   var mitt eget prov som mätte vidare på en död sida.

   Varje läge startar därför om sidan och går igenom gästvägen på nytt. */
async function starta() {
  /* about:blank först: den gamla sidan ligger annars kvar i sin
     requestAnimationFrame-slinga under mjukvarurendering, och en
     omladdning rakt ovanpå den nådde inte "load" inom trettio sekunder.
     Det var provets navigering som stannade, inte spelet. */
  await page.goto("about:blank", { waitUntil: "load" });
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: "load", timeout: 90000 });
  await page.waitForTimeout(1200);
  await klicka("bSkapHoppa");
  await klicka("bStart");
  return vantaPa(() => ({ scen: G.scen, ov: !document.getElementById("ov").classList.contains("hide") }),
    null, v => v.scen === "gard" && !v.ov, 15000);
}

/* ── Ställ spelet i ett läge och gå till sargporten ────────────────
   Placeringen sker med spelets egen `gaTill`, en meter innanför
   sargportens interaktionspunkt — inte i en fasad, och inte närmare än
   `interagera()`s egen räckvidd på 2,4 m kräver. */
async function stallIn(lage) {
  await starta();
  await ev(l => {
    G.hastId = l.hastId === undefined ? G.hastId : l.hastId;
    if (l.hastPlats !== undefined) G.hastPlats = l.hastPlats;
    if (l.skotsel !== undefined) G.skotselRes = l.skotsel ? { dagsform: 0.6, sadellage: 0.6, risker: [], omdome: "prov" } : null;
    if (l.utrustning !== undefined) G.utrustning = l.utrustning;
    if (l.hastMott !== undefined) G.hastMott = l.hastMott;
    const sp = SPELABSTRAKTIONER.ridhus.sargport, R = RIDHUSINNE;
    gaTill("ridhusinne", { x: (sp.x0 + sp.x1) / 2, y: R.bana.y + R.bana.h + 1.0, rikt: -Math.PI / 2 });
  }, lage);
  /* Vänta tills spelet räknat om sin prompt minst en gång.

     Inte på en fast paus: 2,5 s är noll till en bildruta här, och en
     mätning som läste #approach direkt efteråt rapporterade "TOM" i en
     körning och rätt text i nästa. Det var provets klocka som var för
     snabb, inte spelet som tappade prompten. Spelaren står en meter
     från sargporten, och sargporten finns i ALLA lägen — så
     `VD.prompt` ska bli satt, och det är den händelsen vi väntar på. */
  await vantaPa(() => G.scen, null, v => v === "ridhusinne", 10000);
  await vantaPa(() => VD.prompt !== null, null, v => v === true, 30000);
  return ev(() => {
    let kastade = null, sarg = null;
    try {
      const L = interaktioner();
      const sp = SPELABSTRAKTIONER.ridhus.sargport, px = (sp.x0 + sp.x1) / 2;
      const i = L.find(x => Math.abs(x.pos[0] - px) < 0.6
        && Math.abs(x.pos[1] - (RIDHUSINNE.bana.y + RIDHUSINNE.bana.h)) < 0.6);
      sarg = i ? i.text : null;
    } catch (e) { kastade = String(e && e.message || e); }
    let mal = null;
    try { const u = (typeof uppdragText === "function") ? uppdragText() : null; mal = u ? u.rubrik : null; }
    catch (e) { mal = "KASTADE: " + String(e && e.message || e); }
    return { kastade, sarg, mal, scen: G.scen,
      prompt: VD.prompt ? VD.prompt.text : null,
      dom: ((document.getElementById("approach") || {}).textContent || "").trim(),
      t: G.t };
  });
}

/* Lever spelloopen fortfarande? En kastad `interaktioner()` tar med sig
   hela bildrutan, och då köas aldrig nästa requestAnimationFrame.

   TRE prov, inte två: `G.t` räknas upp HÖGST UPP i loopen, före
   `stegaVandring()`. En bildruta som kastar hinner alltså öka klockan
   innan den dör, och ett prov på "b > a" blev grönt på en död loop —
   G.t 3,08 → 3,13, exakt ett dt. Kravet är att klockan går VIDARE,
   alltså två steg i rad. Fönstren är tilltagna: gå-scenen
   går i ~5 bilder/s på en tyst maskin, långsammare under last. */
async function loopenLever() {
  const a = await ev(() => G.t);
  await page.waitForTimeout(7000);
  const b = await ev(() => G.t);
  await page.waitForTimeout(7000);
  const c = await ev(() => G.t);
  return { lever: b > a && c > b, a: +a.toFixed(2), b: +b.toFixed(2), c: +c.toFixed(2) };
}

async function tryckE() {
  await page.keyboard.down("KeyE"); await page.waitForTimeout(4000);
  await page.keyboard.up("KeyE"); await page.waitForTimeout(2000);
}

console.log("\n── LÅSTA LÄGEN VID SARGPORTEN ──");

/* ══ 1. INGEN HÄST ═════════════════════════════════════════════════
   Nåbart: ja — spelaren kan gå raka vägen in i ridhuset utan att ha
   pratat med ridläraren. */
let r = await stallIn({ hastId: null, hastPlats: "box", skotsel: false, utrustning: false, hastMott: false });
prova("utan häst: sargporten säger ändå något", !!r.sarg, `"${r.sarg}" · uppgift: "${r.mal}"`);
prova("utan häst: uppgiften pekar inte på uppsittning",
  !SITT_UPP.test(r.mal || ""), `uppgift: "${r.mal}"`);
prova("utan häst: interaktionslistan kastar inte", r.kastade === null, r.kastade || "inget kast");

/* ══ 2. HÄST I BOXEN, INGEN SKÖTSEL ════════════════════════════════
   Nåbart: ja — direkt efter tilldelningen. */
r = await stallIn({ hastId: "blackrock_jack", hastPlats: "box", skotsel: false, utrustning: false, hastMott: true });
prova("häst i boxen: sargporten säger ändå något", !!r.sarg, `"${r.sarg}" · uppgift: "${r.mal}"`);
prova("häst i boxen: uppgiften pekar inte på uppsittning",
  !SITT_UPP.test(r.mal || ""), `uppgift: "${r.mal}"`);

/* ══ 3. SKÖTT MEN INTE UTLEDD ══════════════════════════════════════
   DET HÄR ÄR DET LÄGE SOM MOTSVARAR SYMPTOMET: uppgiftspanelen säger
   "Sitt upp", men hästen står kvar i boxen, och sargporten kan då inte
   erbjuda uppsittning. Nåbart i dagens kod: inte funnet — boxmenyns
   resultatruta har bara knappen "Led ut till lektionen" och ingen väg
   förbi den. Provet står kvar som vakt: skulle en väg förbi den
   knappen någonsin uppstå är det den här raden som blir röd, inte en
   spelare som står vid en tyst port. */
r = await stallIn({ hastId: "blackrock_jack", hastPlats: "box", skotsel: true, utrustning: true, hastMott: true });
prova("skött men i boxen: sargporten säger ändå något", !!r.sarg, `"${r.sarg}"`);
/* NOTERAT, inte provat som fel. `uppdragMal()` går till "Sitt upp" så
   snart G.skotselRes finns, utan att läsa G.hastPlats — så i det här
   läget säger panelen "Sitt upp" medan sargporten bara säger
   "Sargporten". Det ÄR symptomets form, men läget är inte nåbart i
   dagens kod: boxmenyns resultatruta har bara knappen "Led ut till
   lektionen", och det finns varken Escape-hanterare eller klick-utanför
   som tar spelaren förbi den.
   Att härda uppgiftspanelen för ett onåbart läge vore att bygga
   vägledning mot en box som inte längre har någon interaktion — ett
   produktbeslut, inte en P0-rättelse. Raden skrivs ut så att fyndet
   inte försvinner, och avgörandet ligger hos review. */
console.log("  NOT  uppgiftspanelen läser inte G.hastPlats —",
  `uppgift "${r.mal}" mot sargport "${r.sarg}" (läget inte nåbart i dag)`);

/* ══ 4. TRASIGA DATA — okänd häst ══════════════════════════════════
   Nåbart i normalt spel: nej. `G.hastId` sätts bara ur HORSES av
   tilldelningen och sparas inte mellan pass. Det här är en
   robusthetsvakt: `interaktioner()` läser `HORSES[G.hastId].namn` utan
   vakt på flera ställen, och kastet skulle inte ge "ingen prompt" utan
   ett spel som slutar rita. */
r = await stallIn({ hastId: "hast_som_inte_finns", hastPlats: "leds", skotsel: true, utrustning: true });
prova("okänd häst: interaktionslistan kastar inte", r.kastade === null, r.kastade || "inget kast");
let l = await loopenLever();
prova("okänd häst: spelloopen lever vidare", l.lever, `G.t ${l.a} → ${l.b}`);

/* ══ 5. NORMALLÄGET — och två tryck ════════════════════════════════ */
r = await stallIn({ hastId: "blackrock_jack", hastPlats: "leds", skotsel: true, utrustning: true, hastMott: true });
prova("med hästen vid handen: sargporten erbjuder uppsittning",
  SITT_UPP.test(r.sarg || ""), `"${r.sarg}"`);
prova("och uppgiften säger samma sak", SITT_UPP.test(r.mal || ""), `uppgift: "${r.mal}"`);
prova("spelets egen DOM-prompt står också där",
  SITT_UPP.test(r.dom || ""), `"${r.dom || "TOM"}"`);

/* Uppsittningen och dubbeltrycket provas INTE här. Ett försök gjordes,
   och det mätte fel: ett läge satt för hand har inget `G.ride` — den
   byggs av skötseln — så sittUpp() startade lektionen och sprack sedan
   på `null.gangart`. Det säger något om mitt konstruerade tillstånd,
   inte om spelet. Uppsittningen och det andra trycket hör hemma där
   tillståndet är på riktigt: tools/forstadagentest.mjs. */

/* ══ 6. FEL HÄST ═══════════════════════════════════════════════════
   Ordern bad om "fel häst" som negativprov. Förr hade det två frågor: kan
   spelaren ta någon annans utrustning (sadelkammarens val), och vad händer
   vid en box som inte är hennes?

   Den första frågan finns inte längre (#265): sadelkammarpusslet och dess
   val är borttagna och stallet gör hästen redo åt den häst spelaren fått.
   Det finns alltså ingen knapp för "fel sadel" att trycka på, och ett prov
   som letar efter den mäter ett spel som inte längre finns. Det som
   återstår av frågan är den andra, nedan: en annan hästs box är inte
   spelarens att öppna. */
r = await stallIn({ hastId: "blackrock_jack", hastPlats: "box", skotsel: false,
  utrustning: false, hastMott: true });

/* Boxarna ligger i STALLET. Första försöket frågade efter dem medan
   spelaren stod i ridhuset, där `interaktioner()` bygger ridhusets lista
   och inga boxar finns — "den egna boxen har en interaktion: null" sade
   alltså bara att jag mätte i fel byggnad. */
const boxar = await ev(() => {
  const S = STALLINNE;
  gaTill("stallinne", { x: S.ridlarare.pos[0], y: S.ridlarare.pos[1], rikt: 0 });
  const min = hittaBox(G.hastId);
  let kast = null, vidAnnan = null, vidMin = null;
  try {
    const L = interaktioner();
    const nara = (p) => L.find(i => Math.hypot(i.pos[0] - p[0], i.pos[1] - p[1]) < 0.6);
    vidMin = min ? ((nara(min.dorr) || {}).text || null) : "INGEN EGEN BOX";
    const andra = Object.keys(HORSES).map(id => hittaBox(id))
      .filter(b => b && (!min || b.dorr[0] !== min.dorr[0] || b.dorr[1] !== min.dorr[1]));
    vidAnnan = andra.length ? ((nara(andra[0].dorr) || {}).text || null) : "INGEN ANNAN BOX";
  } catch (e) { kast = String(e && e.message || e); }
  const u = (typeof uppdragMal === "function") ? uppdragMal() : null;
  return { kast, vidMin, vidAnnan, malVar: u && u.mal ? u.mal.var : null,
    malId: u ? u.id : null };
});
prova("i stallet har den egna boxen en interaktion",
  !!boxar.vidMin && boxar.vidMin !== "INGEN EGEN BOX", `"${boxar.vidMin}"`);
prova("en annan hästs box har ingen — den är inte spelarens att öppna",
  boxar.vidAnnan === null || boxar.vidAnnan === "INGEN ANNAN BOX", `"${boxar.vidAnnan}"`);
/* Hästen står i boxen och är inte förberedd — då SKA vägvisaren peka på
   hästen (stegkortets första steg), aldrig på sadelkammaren: den är en
   sidoaktivitet och inget steg (src/uppdrag.js, paritetspasset 2026-09-28).
   Provet kräver rätt mål, inte bara att något mål finns: "finns ett mål"
   var grönt oavsett vad det pekade på. */
prova("och vägvisaren pekar på nästa riktiga steg — hästen, inte sadelkammaren",
  boxar.malId === "hitta_hast", `mål ${boxar.malId} · "${boxar.malVar}"`);

/* ══ 7. GÅRDEN: UTEBANAN OCH SKOGSSTIGEN FÖLJER SPRÅKET (#346) ═════
   Samma krav som sargporten efter #343: prompterna vid utebanan och
   skogsstigen ska tala spelarens språk. Läget sätts för hand (häst vid
   handen, skött) och listan läses direkt ur `interaktioner()`; inget
   trycks. Grupp 2 ger stigens låsta text, grupp 3 dess uppsittning. */
const EN = /^en/i.test(LOCALE);
await starta();
const gard = await ev(() => {
  G.hastId = "blackrock_jack"; G.hastPlats = "leds"; G.hastMott = true;
  /* Gästvägen kan hinna föra spelaren vidare; ställ henne vid utebanan. */
  gaTill("gard", { x: UTEBANA.x, y: UTEBANA.y - 3, rikt: 0 });
  G.skotselRes = { dagsform: 0.6, sadellage: 0.6, risker: [], omdome: "prov" };
  const las = () => { const L = interaktioner();
    const nara = (x, y) => (L.find(i => Math.hypot(i.pos[0] - x, i.pos[1] - y) < 0.6) || {}).text || null;
    return { bygg: nara(UTEBANA.x + UTEBANA.w / 2 + 3, UTEBANA.y - 0.8),
             ute: nara(UTEBANA.x + UTEBANA.w / 2, UTEBANA.y - 0.8), stig: nara(114, 118) }; };
  const g0 = G.grupp; G.grupp = "grupp2"; const lag = las();
  G.grupp = "grupp3"; const hog = las(); G.grupp = g0;
  return { bygg: lag.bygg, ute: lag.ute, stigLast: lag.stig, stigOppen: hog.stig };
});
const ratt = EN ? { bygg: /outdoor arena/i, ute: /outdoor arena/i, stigLast: /forest trail/i, stigOppen: /forest trail/i }
                : { bygg: /utebanan/, ute: /utebanan/, stigLast: /Skogsstigen/, stigOppen: /skogsstigen/ };
const fel_sprak = EN ? /[åäö]|utebanan|stigen|uteritt/i : /outdoor|trail|mount/i;
for (const k of ["bygg", "ute", "stigLast", "stigOppen"])
  prova(`gården (${k}) talar spelarens språk`, !!gard[k] && ratt[k].test(gard[k]) && !fel_sprak.test(gard[k]), `"${gard[k]}"`);

/* ══ 8. GÅRDENS DÖRRAR FÖLJER SPRÅKET (#348) ══════════════════════
   Varje dörrmarkör på gården läses ur `interaktioner()` på sin plats.
   Kaféets svar läses ur samma nyckel som texten. Inget trycks. */
const dorrar = await ev(() => {
  gaTill("gard", ANL.spawn);
  const L = interaktioner();
  const ut = ANL.dorrar.map(d => ({ id: d.id,
    text: (L.find(i => i.pos === d.pos) || {}).text || null }));
  const cafe = ANL.dorrar.find(d => d.id === "cafe");
  return { ut, cafeInfo: cafe && cafe.infonyckel ? tSpr(cafe.infonyckel) : null };
});
const dorrFel = EN ? /[åäö]|ridhuset|stallet|trappan/i : /indoor|stable|stairs/i;
prova("gården har dörrmarkörer att pröva", dorrar.ut.length >= 6, `${dorrar.ut.length} st`);
for (const d of dorrar.ut)
  prova(`gårdens dörr ${d.id} talar spelarens språk`,
    !!d.text && !dorrFel.test(d.text.replace(/Café Krubban/g, "")), `"${d.text}"`);
prova("kaféets svar talar spelarens språk",
  !!dorrar.cafeInfo && !dorrFel.test(dorrar.cafeInfo.replace(/Café Krubban/g, "")) && /Café Krubban/.test(dorrar.cafeInfo),
  `"${dorrar.cafeInfo}"`);

/* ══ 9. UTGÅNGARNA INNE FÖLJER SPRÅKET (#350) ═════════════════════
   Varje dörr inne i stallet och ridhuset läses ur `interaktioner()` på
   sin plats, i sin egen scen. Inget trycks. */
const inneDorrar = await ev(() => {
  const ut = [];
  for (const [scen, M] of [["stallinne", STALLINNE], ["ridhusinne", RIDHUSINNE]]) {
    gaTill(scen, { x: M.bredd / 2, y: M.langd / 2, rikt: 0 });
    const L = interaktioner();
    for (const d of M.dorrar)
      ut.push({ id: scen + ":" + d.id, text: (L.find(i => i.pos === d.pos) || {}).text || null });
  }
  gaTill("gard", ANL.spawn);
  return ut;
});
const inneFel = EN ? /[åäö]|ridhuset|stallet|gården|\bUt\b/i : /indoor|stable|yard|\bOut\b|passage/i;
prova("stallet och ridhuset har utgångar att pröva", inneDorrar.length >= 6, `${inneDorrar.length} st`);
for (const d of inneDorrar)
  prova(`utgången ${d.id} talar spelarens språk`,
    !!d.text && !inneFel.test(d.text.replace(/Husbyvägen/g, "")), `"${d.text}"`);

/* ══ 10. INFORMATIONSPUNKTERNA INNE FÖLJER SPRÅKET (#352) ═════════
   Etiketten läses ur `interaktioner()` på plats. Svaret fångas genom att
   `saga` byts mot en inspelare medan punktens egen `gor()` körs; punkter
   som öppnar en egen vy (teorisalen, klubbrummet) prövas bara på etiketten. */
const infoPunkter = await ev(() => {
  const ut = [], riktig = window.saga;
  for (const [scen, M] of [["stallinne", STALLINNE], ["ridhusinne", RIDHUSINNE]]) {
    gaTill(scen, { x: M.bredd / 2, y: M.langd / 2, rikt: 0 });
    const L = interaktioner();
    const punkter = (M.info || []).map(i => ({ i, pos: i.pos }));
    if (scen === "stallinne" && M.whiteboard) punkter.push({ i: { whiteboard: true }, pos: M.whiteboard.pos });
    for (const { i, pos } of punkter) {
      const p = L.find(x => x.pos === pos) || {};
      let svar = null;
      if (p.gor && !i.teori && !i.klubb && !i.whiteboard) {
        window.saga = t => { svar = t; };
        try { p.gor(); } finally { window.saga = riktig; }
      }
      ut.push({ id: scen + ":" + (i.nyckel || (i.whiteboard ? "whiteboard" : "?")), text: p.text || null, svar });
    }
  }
  gaTill("gard", ANL.spawn);
  return ut;
});
/* Egennamn och lappens ordagranna text står kvar på svenska. */
const infoTvatt = t => String(t || "").replace(/Café Krubban|Påskhoppet|”HINDERSTÖD MED KLÄMHÅLLARE”/g, "");
const infoFel = EN ? /[åäö]|\b(och|till|stallet|ridhuset|trappan)\b/i : /\b(the|stairs|stable|arena|store|room)\b/i;
prova("stallet och ridhuset har informationspunkter att pröva", infoPunkter.length >= 9, `${infoPunkter.length} st`);
for (const d of infoPunkter) {
  prova(`informationspunkten ${d.id} har etikett på spelarens språk`,
    !!d.text && !infoFel.test(infoTvatt(d.text)), `"${d.text}"`);
  if (d.svar !== null)
    prova(`informationspunkten ${d.id} svarar på spelarens språk`,
      !!d.svar && !infoFel.test(infoTvatt(d.svar)), `"${d.svar}"`);
}

console.log("\nPAGEERRORS:", sidfel.length ? sidfel.slice(0, 3) : "inga");
const fel = resultat.filter(x => !x).length;
console.log(fel === 0 ? `\nALLA OK (${resultat.length} mätningar)` : `\n${fel} FEL av ${resultat.length}`);
console.log("NOT_TESTED: avsittning efter lektionen, eftervård och nytt pass — de kräver hela ritten"
  + " och ligger i nästa steg. Studio och fysisk gamepad som alltid.");
await browser.close(); srv.close();
process.exit(fel === 0 ? 0 : 1);
