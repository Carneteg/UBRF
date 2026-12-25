#!/usr/bin/env node
/* G02-A — regressionstest för ridkärnan (issue #82).

   Kör den KANONISKA ridkärnan (Gait + stepRide ur src/model.js) i den
   byggda sidan och låser Gate 01:s uppmätta känsla, så att G02-A:s
   konsolidering inte råkar ändra ridningen. Testar dessutom det nya
   tillstånds-/telemetrikontraktet i src/riding/telemetri.js.

   Kör: python3 tools/build.py && node tools/ridtest.mjs */
import { chromium } from "playwright";
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
import { fileURLToPath } from "node:url";
const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROT, "dist"), PORT = 8820;
const srv = http.createServer((q, s) => {
  const p = path.join(DIST, decodeURIComponent(q.url.split("?")[0] === "/" ? "/ridskolan.html" : q.url.split("?")[0]));
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { "content-type": "text/html" }); s.end(d); });
});
await new Promise(r => srv.listen(PORT, r));
const exe = process.env.CHROMIUM || "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const browser = await chromium.launch({ executablePath: fs.existsSync(exe) ? exe : undefined,
  args: ["--use-angle=swiftshader", "--no-sandbox", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage();
page.on("pageerror", e => console.log("PAGEERROR", e.message));
/* Batch 1.2: UBRF_FRAGA lägger en frågesträng på adressen, t.ex.
   UBRF_FRAGA='?realism=1&fps=1', så att hela sviten kan köras med
   strömbrytaren PÅ. Utan variabeln är adressen exakt som förut. */
await page.goto(`http://localhost:${PORT}/${process.env.UBRF_FRAGA || ""}`, { waitUntil: "load" });
await page.waitForTimeout(1500);
const resultat = [];
const prova = (namn, ok, detalj) => { resultat.push({ namn, ok }); console.log(ok ? "  OK  " : "  FEL ", namn, "—", detalj); };
/* Formatterare som TÅL ett saknat fält.

   Ett prov ska bli RÖTT när ett kontraktsfält försvinner — inte krascha
   hela sviten på `undefined.toFixed()` innan de senare proven ens körts.
   Uppmätt under falsifieringen 2026-09-05: att ta bort `svarstid` ur
   telemetrin stoppade körningen vid prov 43 av 62, och de nitton därefter
   sa ingenting alls. Rött blev det, men av fel skäl och utan att peka på
   vad som saknades. */
const nf = (v, d = 3) => (typeof v === "number" && Number.isFinite(v)) ? v.toFixed(d) : "—";

/* Mätvärde utan krav. Används där talet ska SYNAS i en körning men var
   gränsen går är game feel och alltså Tobias sak, inte mitt. */
const mat = (namn, detalj) => console.log("  mät ", namn, "—", detalj);

/* 1. GATE 01-BASELINE: gångarternas normtempon och band får inte glida.
   Siffrorna står i audits/GATE-01-RIDING-FEEL-RESULT.md. */
const g = await page.evaluate(() => ({ G: Gait.G, hyst: Gait.HYST, sprang: Gait.SPRANG }));
prova("Gate 01: normtempon oförändrade (skritt 1,45 · trav 3,20 · galopp 5,60 m/s)",
  g.G.skritt.norm === 1.45 && g.G.trav.norm === 3.20 && g.G.galopp.norm === 5.60,
  `${g.G.skritt.norm} / ${g.G.trav.norm} / ${g.G.galopp.norm}`);
prova("Gate 01: gångartsbanden och hysteresen oförändrade",
  g.G.skritt.min === 0.90 && g.G.trav.max === 4.30 && g.hyst === 0.35,
  `skritt.min ${g.G.skritt.min}, trav.max ${g.G.trav.max}, hyst ${g.hyst}`);

/* 2. GÅNGARTSTRAPPAN ur tempo, med hysteres — kärnans egen state machine. */
const trappa = await page.evaluate(() => {
  const ut = []; let nuv = "halt";
  for (const t of [0, 1.4, 3.2, 5.6, 3.2, 1.4, 0]) { nuv = Gait.forTempo(t, nuv); ut.push(nuv); }
  return ut;
});
prova("halt → skritt → trav → galopp → trav → skritt → halt ur tempo",
  JSON.stringify(trappa) === JSON.stringify(["halt", "skritt", "trav", "galopp", "trav", "skritt", "halt"]),
  trappa.join(" → "));

/* 3. RIDKÄRNAN KÖRD, efter PO-beslutet 2026-09-05: grundhjälpen är en CUE,
   inte en gaspedal. Provet mätte förut att en HÅLLEN full skänkel klättrade
   hela vägen till galopp — och det var precis den gaspedalen beslutet tog
   bort. Kontraktet är nu ett annat, och strängare på den punkt som betyder
   något för känslan:

     · varje framåtdrivande IMPULS ber om nästa gångart, en i taget,
     · hästen BÄR gångarten vidare utan att hjälpen hålls på ett exakt
       värde, och klättrar inte vidare av sig själv,
     · nedåtgående hjälp tar henne ned igen,
     · ingen gångart hoppas över åt något håll.

   Den mittersta raden är den nya garantin, och den provas uttryckligen
   nedan: efter sista impulsen hålls hjälpen konstant i 20 s och gångarten
   ska ligga still. Kör stepRide med fast dt — samma modell som spelet. */
const loop = await page.evaluate(() => {
  const h = { kanslighet: 0.5, framatbjudning: 0.6, forlatande: 0.6, tyngd: 0.4, skygghet: 0.2, flaggor: {} };
  const s = nyState(0.7, 0.5, 0.8);
  const ctx = { svangradie: 1000, underlag: 0.92, stallro: 0.9, utomhus: false, fard: {}, avdrift: { glid: 0, ryck: 0, tröghet: 1 } };
  const sedda = []; ridSittUpp("test", "ridhus");
  const kor = (aids, sek) => { for (let i = 0; i < sek * 60; i++) {
    stepRide(s, aids, h, ctx, 1 / 60); ridFoljGangart(s.gangart);
    if (sedda[sedda.length - 1] !== s.gangart) sedda.push(s.gangart); } };
  /* Tre impulser upp — GIVNA, inte hållna. Skänkeln läggs på, tas av och
     läggs på igen, som en ryttare gör. Mellan impulserna ligger hjälpen
     på neutral, och det är där hästen ska bära gångarten själv.

     Stegen såg förut ut som en trappa av allt högre HÅLLNA nivåer
     (0,35 → 0,60 → 0,85), och den började dessutom UNDER neutralläget
     0,42 — första steget var alltså ingen framåtimpuls utan en lättnad.
     Det gick igenom så länge cue:n mättes per bildruta från en nolla.
     Med fönstermätningen i P4 mäts resan från det ryttaren faktiskt
     bär, och en trappa av nivåer är inte längre tre impulser. Att ge
     samma impuls tre gånger är både det som fungerar och det som en
     ryttare faktiskt gör.

     Hållet efter stegen är den viktiga delen: samma hjälp i tjugo
     sekunder ska inte ta ett enda steg till. */
  const impulser = [];
  kor({ skankel: 0.42, tygel: 0.20, sits: 0.2, styrning: 0 }, 1);   // neutral först
  for (let n = 0; n < 3; n++) {
    kor({ skankel: 0.66, tygel: 0.20, sits: 0.2, styrning: 0 }, 3);
    impulser.push({ bad: s.malGangart, gick: s.gangart, overgang: +s.overgangstid.toFixed(2) });
    if (n < 2) kor({ skankel: 0.42, tygel: 0.20, sits: 0.2, styrning: 0 }, 1);
  }
  const topp = s.gangart, toppFart = s.tempo;
  /* HÅLL. Samma hjälp, tjugo sekunder. Gångarten ska ligga still. */
  const foreHall = s.gangart;
  kor({ skankel: 0.66, tygel: 0.20, sits: 0.2, styrning: 0 }, 20);
  const efterHall = s.gangart, hallFart = s.tempo;
  kor({ skankel: 0.05, tygel: 0.80, sits: 0.85, styrning: 0 }, 25);  // parera ned
  return { sedda, topp, toppFart, impulser, foreHall, efterHall, hallFart,
    slut: s.gangart, glapp: RID_TILLSTAND.glapp };
});
prova("ridkärnan: tre framåtimpulser tar ekipaget upp till galopp",
  loop.topp === "galopp", `nådde ${loop.topp} vid ${loop.toppFart.toFixed(2)} m/s` +
  ` — impulserna bad om ${loop.impulser.map(i => i.bad).join(" → ")}`);
prova("ridkärnan: hästen BÄR gångarten — hållen hjälp klättrar inte vidare",
  loop.foreHall === loop.efterHall,
  `${loop.foreHall} före hållet, ${loop.efterHall} efter 20 s konstant hjälp (fart ${loop.hallFart.toFixed(2)} m/s)`);
prova("ridkärnan: parering tar ekipaget ned till halt igen",
  loop.slut === "halt", `slutgångart ${loop.slut}`);
prova("ridkärnan: inga överhoppade gångarter i någon riktning",
  loop.glapp === 0, `${loop.glapp} olagliga byten, sekvens ${loop.sedda.join(" → ")}`);

/* 3b. SAMMA STEGE, MEN GENOM SPELETS EGET INPUTLAGER.

   Det här provet finns därför att allt ovanför det kan vara grönt medan
   spelet är ospelbart, och var det.

   Proven i 3 anropar stepRide() direkt med hjälper som hoppar färdigt på
   en bildruta. Ingen spelare gör det. I spelet går tangenten eller
   spaken via RIDIN → ridAvsiktTillHjalp() → en ramp med STIG = 0,28 s,
   och först därefter in i modellen. Uppmätt på byggd sida före
   G02-A.1 P4:

     W i botten från stillastående, sex sekunder → hästen stannade i
     skritt. Rampens ändring per bildruta är 0,0595 och tröskeln för en
     framåtimpuls 0,16, så begäran om trav kunde aldrig uppstå.
     Gångartsstegen var onåbar för en spelare, på alla ytor, medan
     ridtest var grönt.

   Därför körs stegen här genom stegaRitt() och RIDIN — samma väg som
   ett tangenttryck. Blir det här provet rött är spelet trasigt även om
   modellproven är gröna. */
const via = await page.evaluate(() => {
  G.hastId = G.hastId || Object.keys(HORSES)[0];
  G.hastPlats = "box";
  G.npcs = [];
  const dt = 1 / 60;
  const nyRitt = () => { G.ride = nyState(G.dagsform, 0.5, G.sadellage);
    G.px = 10; G.py = 30; G.rikt = 0; G.kappa = 0; G._fastDt = 0;
    if (typeof ridNollstallHjalp === "function") ridNollstallHjalp(); };
  const sedda = [];
  const kor = (o, sek) => { for (let i = 0; i < sek * 60; i++) {
    RIDIN.skankel = o.skankel ?? 0; RIDIN.tygel = o.tygel ?? 0;
    RIDIN.sits = o.sits ?? 0; RIDIN.styr = o.styr ?? 0;
    stegaRitt(dt);
    if (sedda[sedda.length - 1] !== G.ride.gangart) sedda.push(G.ride.gangart); } };

  /* a) Sitt upp och gör INGENTING. Filtret bär först ett kraftigt
     BAKÅT-utslag från ett tidigare pass — det är det farliga fallet:
     när ritten börjar rampar hjälpen tillbaka UPP mot neutral av sig
     själv, och den resan läses som en framåtimpuls om ingen nollställer
     filtret först. */
  RIDIN.skankel = -1; for (let i = 0; i < 120; i++) { ridAvsiktTillHjalp(); stegaInput(1 / 60); }
  const kvarliggande = IN.kan.skankel.v;
  nyRitt(); kor({}, 5);
  const stilla = G.ride.gangart;

  /* b) W i botten, hållet. Ett steg upp — inte noll, inte tre. */
  nyRitt(); kor({ skankel: 1 }, 12);
  const hallenW = G.ride.gangart, hallenFart = G.ride.tempo;

  /* b2) Och samma hjälp i två minuter — G02-B:s första fråga. */
  nyRitt(); kor({ skankel: 1 }, 120);
  const langtHall = G.ride.gangart, langtFart = G.ride.tempo;

  /* c) Tre tryck med släpp emellan, sedan parad ned. */
  nyRitt(); sedda.length = 0; sedda.push(G.ride.gangart);
  for (let n = 0; n < 3; n++) { kor({ skankel: 1 }, 1.5); kor({}, 1.0); }
  const topp = G.ride.gangart, toppFart = G.ride.tempo;

  /* c2) Och FLER impulser än det finns gångarter. Webben har fyra och
     ska stanna på galopp; Roblox har en femte i tabellen som efter
     senior review 2026-09-05 inte är spelbar. Taket ska vara samma
     gångart på båda ytorna, och det här är webbens halva av beviset. */
  nyRitt();
  for (let n = 0; n < 8; n++) { kor({ skankel: 1 }, 1.5); kor({}, 1.0); }
  const spam = G.ride.gangart, spamFart = G.ride.tempo;
  kor({ skankel: -1, tygel: 1, sits: 1 }, 25);
  return { stilla, kvarliggande, hallenW, hallenFart, langtHall, langtFart, topp, toppFart, spam, spamFart,
    slut: G.ride.gangart, sedda, glapp: RID_TILLSTAND.glapp };
});
prova("genom inputlagret: uppsittning utan hjälp startar INTE hästen",
  via.stilla === "halt",
  `förra passet lämnade skänkeln på ${via.kvarliggande.toFixed(2)}; ` +
  `fem sekunder utan tangent → ${via.stilla}`);
prova("genom inputlagret: hållen W ger ETT steg upp, inte fler",
  via.hallenW === "skritt",
  `W i botten i 12 s → ${via.hallenW} (${via.hallenFart.toFixed(2)} m/s)`);
/* G02-B: FYNDET FRÅN ISSUE #83 ÄR STÄNGT — och det här provet är vad som
   håller det stängt.

   Mätningen 2026-09-05 08:36 svepte skänkeln i 40 steg och fann att INGEN
   konstant insats landade i skrittbandet: ekipaget hamnade i halt eller
   trav. Den mätningen gjordes före G02-A:s cue-modell. Samma svep mot
   main efter #86 ger 17 av 40 i skritt, och det rätta provet — en impuls
   och sedan hjälpen kvar — ger skritt på varje nivå från 0,60 till 1,00.

   Tolv sekunder räckte inte som bevis. Skritt är den gångart en elev
   tillbringar mest tid i, och frågan var uttryckligen om den går att
   HÅLLA. Två minuter, genom inputlagret, är det som svarar på det.

   Tempot får röra sig inom bandet — hästen andas, och hjälpens styrka
   nyanserar samlad mot utsträckt skritt. Vad som inte får hända är att
   gångarten byter. */
prova("genom inputlagret: skritten går att HÅLLA — två minuter med W nere",
  via.langtHall === "skritt" && via.langtFart >= 0.90 && via.langtFart <= 2.00,
  `W i botten i 120 s → ${via.langtHall} ${via.langtFart?.toFixed(2)} m/s ` +
  `(skrittbandet 0,90–2,00)`);
prova("genom inputlagret: tre tryck tar ekipaget till galopp",
  via.topp === "galopp", `nådde ${via.topp} vid ${via.toppFart.toFixed(2)} m/s`);
prova("genom inputlagret: fler impulser tar inte ekipaget förbi galopp",
  via.spam === "galopp",
  `åtta framåtimpulser gav ${via.spam} (${via.spamFart?.toFixed(2)} m/s)`);
prova("genom inputlagret: parad tar ned till halt utan överhoppade gångarter",
  via.slut === "halt" && via.glapp === 0,
  `${via.sedda.join(" → ")}, ${via.glapp} olagliga byten`);

/* ══════════════════════════════════════════════════════════════════
   G02-B PUNKT 1 — HJÄLPERNA SOM SEMANTIK (issue #83)

   Ordern är uttrycklig: "Acceptance ska bevisas med faktisk inputväg,
   inte bara direktanrop av modellen." Allt nedan går därför genom
   RIDIN → stegaInput → stegaRitt, samma väg som ett tangenttryck.

   Två påståenden provas, och båda är sådana som kan bli röda:

     PARADEN ÄR EN EGEN SIGNAL. Den ska nå modellen på egen kanal, den
     ska INTE knuffa skänkel, tygel och sits på vägen, och hästen ska
     läsa hur väl samordnad den var.

     YTTERTYGELN BÄR SVÄNGEN. Att svänga med släppt tygel ska ge mätbart
     sämre rakriktning än samma sväng med kontakten kvar.
   ══════════════════════════════════════════════════════════════════ */
const hj = await page.evaluate(() => {
  G.hastId = G.hastId || Object.keys(HORSES)[0]; G.hastPlats = "box"; G.npcs = [];
  const dt = 1 / 60;
  const nyRitt = () => { G.ride = nyState(G.dagsform, 0.5, G.sadellage);
    G.px = 10; G.py = 30; G.rikt = 0; G.kappa = 0; G._fastDt = 0; ridNollstallHjalp(); };
  const kor = (o, sek) => { for (let i = 0; i < sek * 60; i++) {
    RIDIN.skankel = o.skankel ?? 0; RIDIN.tygel = o.tygel ?? 0; RIDIN.sits = o.sits ?? 0;
    RIDIN.styr = o.styr ?? 0; RIDIN.parad = o.parad ?? 0; stegaRitt(dt); } };
  const ut = {};

  /* a) KANALEN. Paraden ges mitt i en lugn skritt. Efteråt ska `parad`
     ha gått upp OCH de tre axlarna stå exakt där de stod. Före G02-B
     knuffade envelopen dem 0,26–0,28 var. */
  nyRitt(); kor({ skankel: 1 }, 1.2); kor({ skankel: 0.55 }, 2.0);
  const fore = { ...G.aids };
  kor({ skankel: 0.55, parad: 1 }, 0.2);
  ut.kanal = { parad: G.aids.parad,
    dSk: G.aids.skankel - fore.skankel, dTy: G.aids.tygel - fore.tygel,
    dSi: G.aids.sits - fore.sits };

  /* b) VERKAN. En parad ur trav ska ta ned ett steg, läst som halvhalt. */
  nyRitt(); for (let n = 0; n < 2; n++) { kor({ skankel: 1 }, 1.5); kor({}, 1.0); }
  const foreG = G.ride.gangart;
  kor({ parad: 1 }, 0.3); kor({}, 3.0);
  ut.verkan = { fore: foreG, efter: G.ride.gangart, cue: G.ride.cue };

  /* c) KVALITETEN. Samma tangent, två ryttare: en med skänkeln på och
     handen i kontaktbandet, en utan skänkel och med handen utanför.
     Båda ska få sin övergång — en halvhalt är inte en knapp som nekas —
     men hästen ska läsa dem olika. */
  const enParad = (skankel, tygel) => { nyRitt();
    kor({ tygel }, 2.0);
    kor({ skankel: 1, tygel }, 1.5); kor({ skankel, tygel }, 1.0);
    kor({ skankel: 1, tygel }, 1.5); kor({ skankel, tygel }, 2.0);
    const f = G.ride.gangart, iF = ["halt","skritt","trav","galopp"].indexOf(f);
    kor({ skankel, tygel, parad: 1 }, 0.3); kor({ skankel, tygel }, 2.0);
    const iE = ["halt","skritt","trav","galopp"].indexOf(G.ride.gangart);
    return { fore: f, efter: G.ride.gangart, steg: iE - iF, cue: G.ride.cue,
      kval: G.ride.paradKval, aSk: G.aids.skankel, aTy: G.aids.tygel }; };
  ut.bra = enParad(0.7, 0.15);
  ut.slarv = enParad(-1, 0.35);

  /* d) YTTERTYGELN. Samma volt, samma skänkel, samma styrutslag — bara
     kontakten skiljer. Kontakten tas FÖRST och får lägga sig, annars är
     själva tygeltagningen en nedåtgående hjälp och de två ritterna
     hamnar i olika gångart, vilket vore ett annat prov än det här. */
  const volt = (tygel) => { nyRitt();
    kor({ tygel }, 2.0); kor({ skankel: 1, tygel }, 1.2); kor({ skankel: 0.55, tygel }, 1.5);
    kor({ skankel: 0.55, tygel, styr: 1 }, 40);
    return { rak: G.ride.skala.rakriktning, schvung: G.ride.skala.schvung,
      kontakt: G.ride.skala.kontakt, gangart: G.ride.gangart,
      stod: G.telemetri.hjalper.ytterstod,
      inner: G.telemetri.hjalper.innerTygel, ytter: G.telemetri.hjalper.ytterTygel }; };
  /* #273 T4 (granskning R1): yttertygeln i rakriktningen är en AVANCERAD
     hjälp. Mekaniken mäts med kravet påslaget; grundläget mäts för sig. */
  const kravFore = SVAR_KANON.HJALP_KRAV;
  ut.grundLos = volt(0); ut.grundBuren = volt(0.5);
  SVAR_KANON.HJALP_KRAV = 1;
  ut.los = volt(0);
  ut.buren = volt(0.5);
  SVAR_KANON.HJALP_KRAV = kravFore;
  ut.krav = kravFore;

  ut.dublett = { kanon: HJALP_KANON.TYGEL_NEUTRAL, modell: K.TYGEL_NEUTRAL,
    styr: HJALP_KANON.STYR_FULLT, styrMal: (() => { RIDIN.styr = 1; ridAvsiktTillHjalp();
      const v = IN.kan.styrning.mal; RIDIN.styr = 0; ridAvsiktTillHjalp(); return v; })() };
  return ut;
});
prova("paraden är en EGEN kanal — tangenten knuffar inte skänkel, tygel och sits",
  hj.kanal.parad > 0.9 && Math.abs(hj.kanal.dSk) < 1e-9 &&
  Math.abs(hj.kanal.dTy) < 1e-9 && Math.abs(hj.kanal.dSi) < 1e-9,
  `parad ${hj.kanal.parad.toFixed(2)}, axlarna rörde sig ` +
  `${hj.kanal.dSk.toFixed(3)} / ${hj.kanal.dTy.toFixed(3)} / ${hj.kanal.dSi.toFixed(3)}`);
prova("genom inputlagret: en parad tar ned ett steg och läses som halvhalt",
  hj.verkan.fore === "trav" && hj.verkan.efter === "skritt" && hj.verkan.cue === "halvhalt",
  `${hj.verkan.fore} → ${hj.verkan.efter}, cue ${hj.verkan.cue}`);
prova("genom inputlagret: hästen läser HUR paraden reds, inte bara ATT den gavs",
  hj.bra.kval >= 0.90 && hj.slarv.kval <= 0.55 &&
  hj.bra.steg === -1 && hj.slarv.steg === -1 &&
  hj.bra.cue === "halvhalt" && hj.slarv.cue === "halvhalt",
  `samordnad (skänkel ${hj.bra.aSk.toFixed(2)}, tygel ${hj.bra.aTy.toFixed(2)}) ` +
  `kvalitet ${hj.bra.kval.toFixed(2)} · slarvig (skänkel ${hj.slarv.aSk.toFixed(2)}, ` +
  `tygel ${hj.slarv.aTy.toFixed(2)}) kvalitet ${hj.slarv.kval.toFixed(2)} — båda tog ned ett steg`);
prova("telemetrin visar yttertygelstödet i den körande ritten",
  hj.los.stod <= 0.45 && hj.buren.stod >= 0.60 && hj.los.inner > hj.los.ytter,
  `volt på lös tygel: stöd ${hj.los.stod.toFixed(2)} (inner ${hj.los.inner.toFixed(2)} / ` +
  `ytter ${hj.los.ytter.toFixed(2)}) · med kontakten kvar: stöd ${hj.buren.stod.toFixed(2)}`);
/* Den här raden är den som säger att semantiken inte är dekoration.
   Den burna volten har LÄGRE schvung och LÄGRE kontakt än den lösa —
   tygeln kostar på båda de skalorna — och ändå högre rakriktning.
   Tas yttertygelstödet ur mal.rakriktning vänder ordningen. */
prova("yttertygeln bär svängen: buren volt ger bättre rakriktning än lös",
  hj.buren.rak > hj.los.rak && hj.buren.schvung < hj.los.schvung &&
  hj.buren.kontakt < hj.los.kontakt && hj.buren.gangart === hj.los.gangart,
  `rakriktning ${hj.los.rak.toFixed(3)} → ${hj.buren.rak.toFixed(3)} ` +
  `(+${((hj.buren.rak / hj.los.rak - 1) * 100).toFixed(1)} %) trots schvung ` +
  `${hj.los.schvung.toFixed(3)} → ${hj.buren.schvung.toFixed(3)} och kontakt ` +
  `${hj.los.kontakt.toFixed(3)} → ${hj.buren.kontakt.toFixed(3)}, båda i ${hj.buren.gangart}`);
/* Med kravet 0 är stödtermen neutral. Då vänder ordningen, precis som
   kommentaren ovan förutsäger: den lösa volten har högre schvung och
   kontakt, och inget dras längre av för den utelämnade yttertygeln. */
prova("#273 T4: i grundridningen sänks inte rakriktningen av utelämnad yttertygel",
  hj.krav === 0 && hj.grundLos.rak >= hj.grundBuren.rak && hj.grundLos.rak > hj.los.rak + 0.02
    && hj.grundLos.stod <= 0.45,
  `lös tygel: ${hj.grundLos.rak.toFixed(3)} i grundläget mot ${hj.los.rak.toFixed(3)} med kravet påslaget ` +
  `(stöd ${hj.grundLos.stod.toFixed(2)}) · kontakten kvar: ${hj.grundBuren.rak.toFixed(3)}`);
prova("hjälpkanonen och modellen delar tal i stället för att spegla dem",
  hj.dublett.kanon === hj.dublett.modell &&
  Math.abs(hj.dublett.styr - hj.dublett.styrMal) < 1e-9,
  `tygelns neutralläge ${hj.dublett.kanon} på båda ställena; fullt styrutslag ` +
  `${hj.dublett.styr} ur kanonen ger ${hj.dublett.styrMal} i inputlagret`);

/* ══════════════════════════════════════════════════════════════════
   G02-B PUNKT 2 — HÄSTENS SVAR (issue #83)

   Fördröjning, känslighet, balans, fokus, spänning och energi. Proven
   går genom inputlagret av samma skäl som punkt 1:s, och tre av dem är
   direkt riktade mot risken i den här punkten — att en häst som "svarar
   som en individ" i praktiken blir en häst som inte lyder.

   KONTROLL FÖRST är inte en formulering här utan ett prov: tolv hjälper
   i rad ska ge tolv svar. Fördröjningen skjuter svaret i tid; den får
   aldrig tappa bort det.
   ══════════════════════════════════════════════════════════════════ */
const { SVAR_KANON_MIN, SVAR_KANON_MAX } = await page.evaluate(
  () => ({ SVAR_KANON_MIN: SVAR_KANON.SVAR_MIN, SVAR_KANON_MAX: SVAR_KANON.SVAR_MAX }));
const svar = await page.evaluate(() => {
  G.hastId = G.hastId || Object.keys(HORSES)[0]; G.hastPlats = "box"; G.npcs = [];
  const dt = 1 / 60;
  const nyRitt = () => { G.ride = nyState(G.dagsform, 0.5, G.sadellage);
    G.px = 10; G.py = 30; G.rikt = 0; G.kappa = 0; G._fastDt = 0; ridNollstallHjalp(); };
  const kor = (o, sek) => { for (let i = 0; i < sek * 60; i++) {
    RIDIN.skankel = o.skankel ?? 0; RIDIN.tygel = o.tygel ?? 0; RIDIN.sits = o.sits ?? 0;
    RIDIN.styr = o.styr ?? 0; RIDIN.parad = o.parad ?? 0; stegaRitt(dt); } };
  const ut = {};

  /* a) HJÄLPEN TAPPAS ALDRIG BORT. Tolv hjälper upp och ned om vartannat.
     Varje gång ryttaren ber ska `beddGangart` byta, och varje sådan
     begäran ska sluta med att `malGangart` kommit ifatt. En hjälp som
     försvinner under fördröjningen är den värsta buggen den här punkten
     kan införa, och det här provet är vad som fångar den. */
  nyRitt();
  let bad = 0, svarade = 0, maxVantan = 0, minVantan = 9;
  /* Bildruta för bildruta, för väntan är kortare än ett vanligt
     testintervall. Kördes den i 0,35-sekundersklumpar var fönstret redan
     passerat när provet tittade, och band-kontrollen blev sann av att
     ingenting hade mätts — grön utan att ha sett efter. */
  let sågVantan = 0;
  const enHjalp = (o, sek) => {
    const foreBedd = G.ride.beddGangart;
    let hittad = false;
    for (let i = 0; i < sek * 60; i++) {
      RIDIN.skankel = o.skankel ?? 0; RIDIN.tygel = o.tygel ?? 0; RIDIN.sits = o.sits ?? 0;
      RIDIN.styr = o.styr ?? 0; RIDIN.parad = o.parad ?? 0;
      stegaRitt(dt);
      if (!hittad && G.ride.beddGangart !== foreBedd) {
        hittad = true; bad++;
        /* Samma bildruta som hon hörde: hon har ännu inte börjat. */
        if (G.ride._vantar && G.ride.malGangart !== G.ride.beddGangart) {
          sågVantan++;
          maxVantan = Math.max(maxVantan, G.ride.svarstid);
          minVantan = Math.min(minVantan, G.ride.svarstid);
        }
      }
    }
    if (hittad && G.ride.malGangart === G.ride.beddGangart) svarade++;
  };
  for (let n = 0; n < 3; n++) { enHjalp({ skankel: 1 }, 1.4); enHjalp({}, 1.2); }
  for (let n = 0; n < 3; n++) { enHjalp({ parad: 1 }, 1.6); enHjalp({}, 1.0); }
  ut.aldrigTappad = { bad, svarade, maxVantan, minVantan, sagVantan: sågVantan };

  /* b) SVARSTIDEN, klockad utifrån: från att `beddGangart` byter till att
     `malGangart` gör det. Ska stämma med det modellen själv redovisar. */
  nyRitt(); kor({}, 1.0);
  let t0 = null, klockad = null;
  for (let i = 0; i < 240; i++) {
    RIDIN.skankel = 1; stegaRitt(dt);
    if (t0 === null && G.ride.beddGangart !== "halt") t0 = G.ride._tid;
    if (t0 !== null && klockad === null && G.ride.malGangart !== "halt")
      klockad = G.ride._tid - t0;
  }
  ut.klocka = { redovisad: G.ride.svarstid, klockad,
    telemetri: G.telemetri ? G.telemetri.svarstid : null };

  /* c) SAMORDNINGEN GER SNABBARE SVAR. Två parader ur samma trav: en
     välriden och en slarvig. Båda ska tas emot; den välridna ska svaras
     på snabbare. */
  const paradSvar = (skankel, tygel) => { nyRitt();
    kor({ tygel }, 2.0);
    kor({ skankel: 1, tygel }, 1.5); kor({ skankel, tygel }, 1.0);
    kor({ skankel: 1, tygel }, 1.5); kor({ skankel, tygel }, 2.5);
    kor({ skankel, tygel, parad: 1 }, 0.3); kor({ skankel, tygel }, 2.0);
    return { svarstid: G.ride.svarstid, kval: G.ride.paradKval,
      gang: G.ride.gangart }; };
  ut.bra = paradSvar(0.7, 0.15);
  ut.slarv = paradSvar(-1, 0.35);

  /* d) ENERGIN. Tio minuter sammanhängande trav. Hjälpen ligger på
     NEUTRAL hela hållet — höjs den ens en gång är det en ny impuls och
     provet mäter något annat än det påstår (samma fällа som checkpoint
     0 gick i). */
  nyRitt(); for (let n = 0; n < 2; n++) { kor({ skankel: 1 }, 1.5); kor({}, 1.0); }
  const e0 = G.ride.energi, g0 = G.ride.gangart, f0 = G.ride.tempo;
  kor({}, 600);
  const h = HORSES[G.hastId];
  ut.energi = { fore: e0, efter: G.ride.energi, gangFore: g0, gangEfter: G.ride.gangart,
    fartFore: f0, fartEfter: G.ride.tempo,
    svarPigg: svarSvarstid(h, G.ride.fokus, e0, 0.6),
    svarTrott: svarSvarstid(h, G.ride.fokus, G.ride.energi, 0.6) };
  /* Och att halten ger tillbaka. */
  kor({ tygel: 1, sits: 1 }, 6); kor({}, 300);
  ut.energi.efterVila = G.ride.energi;
  ut.energi.gangVila = G.ride.gangart;

  /* e) FOKUS. En välriden halvhalt är en uppmärksamhetssignal. */
  nyRitt(); kor({ skankel: 1 }, 1.5); kor({}, 1.0); kor({}, 8.0);
  const fokFore = G.ride.fokus;
  kor({ skankel: 0.7, tygel: 0.15, parad: 1 }, 0.3);
  kor({ skankel: 0.7, tygel: 0.15 }, 0.5);
  ut.fokus = { fore: fokFore, efter: G.ride.fokus, kval: G.ride.paradKval };

  /* f) BALANSEN OCH INFALLET. Samma volt, samma skänkel, samma
     styrutslag — bara kontakten skiljer. Den ostödda hästen ska tappa
     balansen och FALLA IN: bågen blir snävare än den ryttaren bad om. */
  const volt = (tygel) => { nyRitt();
    kor({ tygel }, 2.0); kor({ skankel: 1, tygel }, 1.2); kor({ skankel: 0.55, tygel }, 1.5);
    kor({ skankel: 0.55, tygel, styr: 1 }, 40);
    const iSvang = { balans: G.ride.balans, kappa: Math.abs(G.kappa),
      radie: Math.abs(G.kappa) > 0.002 ? 1 / Math.abs(G.kappa) : null };
    /* Rakt spår igen — balansen ska hämta sig. */
    kor({ skankel: 0.55, tygel }, 12);
    iSvang.efterRakt = G.ride.balans;
    return iSvang; };
  /* #273 T4: I GRUNDRIDNINGEN är yttertygeln inte ett krav (HJALP_KRAV 0).
     Mekaniken finns kvar och mäts med kravet påslaget; grundläget mäts
     för sig, och ska ge samma balans och samma båge med och utan tygel. */
  ut.krav = SVAR_KANON.HJALP_KRAV;
  ut.grundLos = volt(0);
  ut.grundBuren = volt(0.5);
  SVAR_KANON.HJALP_KRAV = 1;
  ut.los = volt(0);
  ut.buren = volt(0.5);
  SVAR_KANON.HJALP_KRAV = ut.krav;
  return ut;
});
prova("#273 T4: utan tygel ingen balansförlust och inget infall i grundridningen",
  svar.krav === 0 && svar.grundLos.balans > 0.95 &&
  Math.abs(svar.grundLos.balans - svar.grundBuren.balans) < 1e-9 &&
  Math.abs(svar.grundLos.radie - svar.grundBuren.radie) < 1e-9,
  `krav ${svar.krav} · lös tygel: balans ${nf(svar.grundLos.balans)}, radie ${nf(svar.grundLos.radie, 2)} m · ` +
  `kontakten kvar: balans ${nf(svar.grundBuren.balans)}, radie ${nf(svar.grundBuren.radie, 2)} m`);
prova("kontroll först: fördröjningen skjuter svaret i tid, den tappar aldrig bort det",
  svar.aldrigTappad.bad >= 6 && svar.aldrigTappad.svarade === svar.aldrigTappad.bad &&
  svar.aldrigTappad.sagVantan === svar.aldrigTappad.bad &&
  svar.aldrigTappad.maxVantan <= SVAR_KANON_MAX && svar.aldrigTappad.minVantan >= SVAR_KANON_MIN,
  `${svar.aldrigTappad.bad} hjälper, ${svar.aldrigTappad.svarade} svar, ` +
  `${svar.aldrigTappad.sagVantan} väntefönster sedda, svarstid ` +
  `${svar.aldrigTappad.minVantan.toFixed(3)}–${svar.aldrigTappad.maxVantan.toFixed(3)} s ` +
  `(spelbart band ${SVAR_KANON_MIN}–${SVAR_KANON_MAX})`);
prova("fördröjningen är verklig och mäts utifrån: bedd gångart före buren",
  svar.klocka.klockad !== null && Math.abs(svar.klocka.klockad - svar.klocka.redovisad) < 0.02 &&
  svar.klocka.telemetri === svar.klocka.redovisad,
  `klockad ${nf(svar.klocka.klockad)} s mot redovisad ${nf(svar.klocka.redovisad)} s, ` +
  `telemetrin visar ${nf(svar.klocka.telemetri)} s`);
prova("en välriden parad får snabbare svar än en slarvig",
  svar.bra.svarstid < svar.slarv.svarstid - 0.02 &&
  svar.bra.kval > svar.slarv.kval,
  `välriden: kvalitet ${svar.bra.kval.toFixed(2)} → svar ${svar.bra.svarstid.toFixed(3)} s · ` +
  `slarvig: kvalitet ${svar.slarv.kval.toFixed(2)} → svar ${svar.slarv.svarstid.toFixed(3)} s`);
prova("energin tär av arbete och kommer tillbaka i halt — och trött häst svarar segare",
  svar.energi.efter < svar.energi.fore - 0.20 &&
  svar.energi.gangEfter === svar.energi.gangFore &&
  svar.energi.efterVila > svar.energi.efter + 0.05 &&
  svar.energi.svarTrott > svar.energi.svarPigg,
  `tio minuter ${svar.energi.gangFore}: energi ${svar.energi.fore.toFixed(3)} → ` +
  `${svar.energi.efter.toFixed(3)}, fem minuter halt → ${svar.energi.efterVila.toFixed(3)} · ` +
  `svarstid ${svar.energi.svarPigg.toFixed(3)} → ${svar.energi.svarTrott.toFixed(3)} s · ` +
  `gångarten stod still (${svar.energi.gangFore} → ${svar.energi.gangEfter})`);
prova("en välriden halvhalt lyfter fokus — den är en uppmärksamhetssignal",
  svar.fokus.efter > svar.fokus.fore + 0.03 && svar.fokus.kval > 0.8,
  `fokus ${svar.fokus.fore.toFixed(3)} → ${svar.fokus.efter.toFixed(3)} ` +
  `(+${((svar.fokus.efter / svar.fokus.fore - 1) * 100).toFixed(1)} %) på en parad med kvalitet ` +
  `${svar.fokus.kval.toFixed(2)}`);
prova("balansen tappas i en ostödd volt, hästen FALLER IN, och den hämtar sig på rakt spår",
  svar.los.balans < svar.buren.balans - 0.05 &&
  svar.los.radie < svar.buren.radie &&
  svar.los.efterRakt > svar.los.balans + 0.05,
  `lös tygel: balans ${svar.los.balans.toFixed(3)}, ridd radie ${svar.los.radie.toFixed(2)} m · ` +
  `kontakten kvar: balans ${svar.buren.balans.toFixed(3)}, radie ${svar.buren.radie.toFixed(2)} m ` +
  `(${((1 - svar.los.radie / svar.buren.radie) * 100).toFixed(1)} % snävare än bett) · ` +
  `tolv sekunder rakt efteråt: balans ${svar.los.efterRakt.toFixed(3)}`);

/* ══════════════════════════════════════════════════════════════════
   G02-B PUNKT 3 — SKOLHÄSTPROFILERNA (issue #83)

   "Minst tre datadrivna skolhästprofiler — mätbart olika utan separata
   controllers." Tre påståenden, tre prov:

     PROFILEN ÄR DATA. Samma häst, samma ritt, bara profilnamnet skiljer
     — och svaret blir mätbart annorlunda. Går det, är profilen data och
     inte en kodväg.
     HÄSTARNA ÄR OLIKA SOM HELHETER. Tre riktiga UBRF-hästar med var sin
     profil, ridna likadant, ska skilja sig.
     TILLDELNINGEN HAR KÄLLA. Varje häst med en annan profil än
     utgångsläget ska ha en mening ur ridskolans egen beskrivning bakom
     sig, och varje häst utan sådan evidens ska ligga kvar på
     utgångsläget. Annars är profilen påhittad, och det är precis vad
     CLAUDE.md förbjuder.
   ══════════════════════════════════════════════════════════════════ */
const prof = await page.evaluate(() => {
  const dt = 1 / 60;
  const nyRitt = () => { G.ride = nyState(0.7, 0.5, 0.8);
    G.px = 10; G.py = 30; G.rikt = 0; G.kappa = 0; G._fastDt = 0; ridNollstallHjalp(); };
  const kor = (o, sek) => { for (let i = 0; i < sek * 60; i++) {
    RIDIN.skankel = o.skankel ?? 0; RIDIN.tygel = o.tygel ?? 0; RIDIN.sits = o.sits ?? 0;
    RIDIN.styr = o.styr ?? 0; RIDIN.parad = o.parad ?? 0; stegaRitt(dt); } };
  G.hastPlats = "box"; G.npcs = [];

  /* Ett PASS som varje häst rids likadant: två impulser upp i trav, en
     ostödd volt, en parad, och sedan tio minuters arbete. */
  const pass = (id) => { G.hastId = id; nyRitt();
    kor({ skankel: 1 }, 1.5); kor({}, 1.0); kor({ skankel: 1 }, 1.5); kor({}, 2.0);
    const svarUpp = G.ride.svarstid;
    kor({ skankel: 0.55, styr: 1 }, 25);
    const balansIVolt = G.ride.balans, radie = Math.abs(G.kappa) > 0.002 ? 1 / Math.abs(G.kappa) : null;
    kor({ skankel: 0.55 }, 6);
    kor({ skankel: 0.7, tygel: 0.15, parad: 1 }, 0.3); kor({ skankel: 0.7, tygel: 0.15 }, 1.0);
    const svarParad = G.ride.svarstid, fokus = G.ride.fokus;
    const e0 = G.ride.energi;
    kor({}, 480);
    return { svarUpp, svarParad, balansIVolt, radie, fokus,
      energiFore: e0, energiEfter: G.ride.energi, gang: G.ride.gangart }; };

  /* a) SAMMA HÄST, olika profil. Kloner av en riktig häst där ENDA
     skillnaden är profilnamnet — då kan skillnaden i utfall inte komma
     från känslighet, tyngd eller utbildning. */
  const bas = HORSES.cosmo;
  const namn = Object.keys(SKOLHAST_PROFILER);
  const klon = {};
  for (const pnamn of namn) {
    HORSES["__prov_" + pnamn] = { ...bas, id: "__prov_" + pnamn, profil: pnamn };
    klon[pnamn] = pass("__prov_" + pnamn);
    delete HORSES["__prov_" + pnamn];
  }

  /* b) TRE RIKTIGA HÄSTAR, var sin profil, samma pass. */
  const riktiga = { crokino: pass("crokino"), curiretto: pass("curiretto"),
    hjartat: pass("hjartat"), cosmo: pass("cosmo") };

  /* c) STRUKTUR: alla profiler har SAMMA fält, utgångsläget är 1,00 rakt
     igenom, och inget fält är något annat än ett tal eller en text.
     En profil med ett eget fält vore början på en egen kodväg. */
  const talFalt = (o) => Object.keys(o).filter(k => typeof o[k] === "number").sort();
  const nyckelSet = namn.map(n => talFalt(SKOLHAST_PROFILER[n]).join(","));
  const skolhastEtt = talFalt(SKOLHAST_PROFILER.skolhast)
    .every(k => SKOLHAST_PROFILER.skolhast[k] === 1);
  const baraDataTyper = namn.every(n => Object.keys(SKOLHAST_PROFILER[n])
    .every(k => ["number", "string"].includes(typeof SKOLHAST_PROFILER[n][k])));

  /* d) KÄLLKEDJAN för tilldelningen. */
  let medKalla = 0, utanKalla = 0, fel = [];
  for (const [id, h] of Object.entries(HORSES)) {
    if (h.profilStatus === "KALLTEXT") { medKalla++;
      if (!h.besk || h.besk.length < 10) fel.push(id + ": profil utan beskrivning"); }
    else { utanKalla++;
      if (h.profil !== "skolhast") fel.push(id + ": profil utan källa"); }
  }
  return { klon, riktiga, namn, nyckelSet, skolhastEtt, baraDataTyper,
    medKalla, utanKalla, fel,
    anvanda: [...new Set(Object.values(HORSES).map(h => h.profil))].sort() };
});
{
  const k = prof.klon;
  const snabbast = k.kanslig.svarUpp, tregast = k.tung.svarUpp;
  prova("profilen är DATA: samma häst, bara profilnamnet bytt, ger mätbart olika svar",
    tregast > snabbast * 1.25 &&
    k.kanslig.balansIVolt < k.tung.balansIVolt - 0.03 &&
    k.arbetsvillig.energiEfter > k.tung.energiEfter + 0.05 &&
    k.skolhast.svarUpp > snabbast && k.skolhast.svarUpp < tregast,
    prof.namn.map(n => `${n}: svar ${k[n].svarUpp.toFixed(3)} s, balans ` +
      `${k[n].balansIVolt.toFixed(3)}, energi efter 8 min ${k[n].energiEfter.toFixed(3)}`).join(" · "));
  const r = prof.riktiga;
  prova("tre riktiga UBRF-hästar med var sin profil svarar olika på samma ritt",
    r.crokino.svarUpp < r.cosmo.svarUpp && r.cosmo.svarUpp < r.curiretto.svarUpp &&
    r.hjartat.energiEfter > r.curiretto.energiEfter,
    `Crokino (känslig) ${r.crokino.svarUpp.toFixed(3)} s · Cosmo (skolhäst) ` +
    `${r.cosmo.svarUpp.toFixed(3)} s · Curre (tyngre) ${r.curiretto.svarUpp.toFixed(3)} s · ` +
    `energi efter 8 min: Hjärtat ${r.hjartat.energiEfter.toFixed(3)} mot Curre ` +
    `${r.curiretto.energiEfter.toFixed(3)}`);
  prova("profilerna är en uppsättning tal, inte fyra kodvägar",
    prof.namn.length >= 3 && new Set(prof.nyckelSet).size === 1 &&
    prof.skolhastEtt && prof.baraDataTyper,
    `${prof.namn.length} profiler med identiska fält (${prof.nyckelSet[0]}), ` +
    `utgångsläget skolhast är 1,00 rakt igenom`);
  prova("varje tilldelad profil har en mening ur ridskolans egen beskrivning bakom sig",
    prof.fel.length === 0 && prof.medKalla >= 3 && prof.utanKalla >= 1 &&
    prof.anvanda.length >= 3,
    `${prof.medKalla} hästar med källtext, ${prof.utanKalla} utan (och de ligger kvar på ` +
    `utgångsläget), profiler i bruk: ${prof.anvanda.join(", ")}`);
}

/* ══════════════════════════════════════════════════════════════════
   G02-B PUNKT 5 — KONTRAKTET G02-C LÄSER (issue #83)

   "Telemetri som exponerar både hjälp och respons." Att fälten finns
   räcker inte: en läsare måste kunna se VILKA fält som är vad, annars
   får den gissa, och en gissning i ett kontrakt är en bugg som väntar.

   Provet läser den LEVANDE ritten — samma telemetri spelet självt
   skriver varje bildruta — och kräver att både hjälpen och svaret finns
   där med riktiga värden, inte bara som nycklar.
   ══════════════════════════════════════════════════════════════════ */
const kontraktG02C = await page.evaluate(() => {
  G.hastId = G.hastId || Object.keys(HORSES)[0]; G.hastPlats = "box"; G.npcs = [];
  const dt = 1 / 60;
  G.ride = nyState(G.dagsform, 0.5, G.sadellage);
  G.px = 10; G.py = 30; G.rikt = 0; G.kappa = 0; G._fastDt = 0; ridNollstallHjalp();
  const kor = (o, sek) => { for (let i = 0; i < sek * 60; i++) {
    RIDIN.skankel = o.skankel ?? 0; RIDIN.tygel = o.tygel ?? 0; RIDIN.sits = o.sits ?? 0;
    RIDIN.styr = o.styr ?? 0; RIDIN.parad = o.parad ?? 0; stegaRitt(dt); } };
  /* En riktig liten ritt: upp i trav, en parad, och en volt med kontakt —
     så att varje fält har hunnit få ett värde av något som hänt. */
  kor({ skankel: 1 }, 1.5); kor({}, 1.0); kor({ skankel: 1 }, 1.5); kor({}, 1.5);
  kor({ skankel: 0.7, tygel: 0.25, parad: 1 }, 0.3);
  kor({ skankel: 0.7, tygel: 0.25 }, 1.5);
  kor({ skankel: 0.6, tygel: 0.4, styr: 0.8 }, 6);
  const tm = G.telemetri;
  const hjalpFalt = tm._hjalpFalt, svarFalt = tm._svarFalt;
  /* Överlapp: ett fält som är både hjälp och svar betyder att någon av de
     två är felmärkt, och då kan G02-C inte läsa "vad bad ryttaren om" mot
     "vad gjorde hon av det". */
  const dubbla = hjalpFalt.filter(n => svarFalt.includes(n));
  const svarUtanVarde = svarFalt.filter(n => tm[n] === undefined);
  const hjalpUtanVarde = hjalpFalt.filter(n => !tm.hjalper || tm.hjalper[n] === undefined);
  return { hjalpFalt, svarFalt, dubbla, svarUtanVarde, hjalpUtanVarde,
    harledda: tm._harledda,
    prov: { bedd: tm.beddGangart, gangart: tm.gangart, cue: tm.cue,
      stod: tm.hjalper.ytterstod, balans: tm.balans, fokus: tm.fokus,
      energi: tm.energi, svarstid: tm.svarstid, paradKval: tm.paradKvalitet } };
});
prova("telemetrin skiljer på HJÄLPEN och SVARET, och båda har riktiga värden",
  kontraktG02C.dubbla.length === 0 &&
  kontraktG02C.svarUtanVarde.length === 0 &&
  kontraktG02C.hjalpUtanVarde.length === 0 &&
  kontraktG02C.hjalpFalt.length >= 8 && kontraktG02C.svarFalt.length >= 6,
  `${kontraktG02C.hjalpFalt.length} hjälpfält och ${kontraktG02C.svarFalt.length} ` +
  `svarsfält` +
  (kontraktG02C.dubbla.length ? `, ÖVERLAPP: ${kontraktG02C.dubbla.join(", ")}` : ", inget överlapp") +
  (kontraktG02C.svarUtanVarde.length ? `, SVAR UTAN VÄRDE: ${kontraktG02C.svarUtanVarde.join(", ")}` : "") +
  (kontraktG02C.hjalpUtanVarde.length ? `, HJÄLP UTAN VÄRDE: ${kontraktG02C.hjalpUtanVarde.join(", ")}` : "") +
  (kontraktG02C.dubbla.length + kontraktG02C.svarUtanVarde.length
    + kontraktG02C.hjalpUtanVarde.length === 0 ? ", alla ifyllda ur den levande ritten" : ""));
prova("och kontraktet räcker för att läsa en hjälp mot dess svar",
  kontraktG02C.prov.bedd !== undefined && kontraktG02C.prov.cue !== null &&
  kontraktG02C.prov.stod < 1 && kontraktG02C.prov.balans < 1 &&
  kontraktG02C.prov.svarstid > 0 && kontraktG02C.prov.paradKval > 0 &&
  kontraktG02C.prov.fokus !== undefined && kontraktG02C.prov.energi !== undefined &&
  kontraktG02C.harledda.length === 0,
  `bad ${kontraktG02C.prov.bedd} · går ${kontraktG02C.prov.gangart} · cue ` +
  `${kontraktG02C.prov.cue} · yttertygelstöd ${nf(kontraktG02C.prov.stod, 2)} → ` +
  `balans ${nf(kontraktG02C.prov.balans)} · svarstid ` +
  `${nf(kontraktG02C.prov.svarstid)} s · paradkvalitet ` +
  `${nf(kontraktG02C.prov.paradKval, 2)} · fokus ${nf(kontraktG02C.prov.fokus)} · ` +
  `energi ${nf(kontraktG02C.prov.energi)} · härledda ${JSON.stringify(kontraktG02C.harledda)}`);

/* ══════════════════════════════════════════════════════════════════
   TRE TIDER, TRE LÅSTA BETYDELSER (senior review #87, blocker 3)

   Fältet `overgangstid` beskrevs på ett ställe som "begäran → etablerad
   gångart" och på ett annat som "själva förloppet". Det var VARKEN:
   uppmätt på b01e90c rapporterade det avståndet från svaret till att
   etiketten byter — en tredje storhet som ingen kommentar nämnde.

   Nu finns tre fält med var sin låsta betydelse, alla MÄTTA:

     svarstid        begäran → hästen börjar svara
     overgangstid    förloppets faktiska längd
     etableringstid  begäran → `gangart` ÄR den beddna

   Provet låser ordningen och relationen mellan dem. Skulle någon
   framtida ändring låta ett fält byta betydelse bryts den relationen,
   och det är precis vad G02-C inte får råka ut för. ══════════════════ */
const tider = await page.evaluate(() => {
  G.hastId = G.hastId || Object.keys(HORSES)[0]; G.hastPlats = "box"; G.npcs = [];
  const dt = 1 / 240;
  G.ride = nyState(G.dagsform, 0.5, G.sadellage);
  G.px = 10; G.py = 30; G.rikt = 0; G.kappa = 0; G._fastDt = 0; ridNollstallHjalp();
  /* Klocka allt utifrån, oberoende av vad modellen påstår. */
  let t0 = null, tSvar = null, tGang = null, tOv = null;
  for (let i = 0; i < 240 * 4; i++) {
    RIDIN.skankel = 1; stegaRitt(dt);
    const r = G.ride;
    if (t0 === null && r.beddGangart !== "halt") t0 = r._tid;
    if (t0 !== null && tSvar === null && r.malGangart !== "halt") tSvar = r._tid;
    if (t0 !== null && tGang === null && r.gangart !== "halt") tGang = r._tid;
    if (tSvar !== null && tOv === null && !r._ov) tOv = r._tid;
  }
  const r = G.ride;
  return { klockadSvar: tSvar - t0, klockadEtablering: tGang - t0, klockadForlopp: tOv - tSvar,
    svarstid: r.svarstid, overgangstid: r.overgangstid, etableringstid: r.etableringstid,
    tmOvergang: G.telemetri.overgangstid, tmEtablering: G.telemetri.etableringstid,
    tmSvar: G.telemetri.svarstid, bytpunkt: K.OVERGANG.BYTPUNKT };
});
{
  const t = tider, e = 0.02;
  const nara = (a, b) => Math.abs(a - b) < e;
  /* Etableringen ska ligga MELLAN de två andra: hon är etablerad när
     etiketten byter, alltså en bit in i förloppet — aldrig före svaret
     och aldrig efter att rörelsen är klar. */
  const ordning = t.svarstid < t.etableringstid &&
    t.etableringstid < t.svarstid + t.overgangstid;
  /* Och etiketten ska byta vid BYTPUNKT av förloppet, inte var som helst. */
  const vidBytpunkt = nara(t.etableringstid - t.svarstid, t.bytpunkt * t.overgangstid);
  prova("de tre tiderna mäter var sin sak, och var och en stämmer med klockan",
    nara(t.klockadSvar, t.svarstid) && nara(t.klockadForlopp, t.overgangstid) &&
    nara(t.klockadEtablering, t.etableringstid) && ordning && vidBytpunkt,
    `svarstid ${nf(t.svarstid)} (klockad ${nf(t.klockadSvar)}) · ` +
    `overgangstid ${nf(t.overgangstid)} (klockad ${nf(t.klockadForlopp)}) · ` +
    `etableringstid ${nf(t.etableringstid)} (klockad ${nf(t.klockadEtablering)}) — ` +
    `etableringen ligger ${nf((t.etableringstid - t.svarstid) / t.overgangstid, 2)} in i ` +
    `förloppet, bytpunkten är ${t.bytpunkt}`);
  prova("telemetrin publicerar samma tre tal som modellen, inte en omräkning",
    t.tmSvar === t.svarstid && t.tmOvergang === t.overgangstid &&
    t.tmEtablering === t.etableringstid,
    `${nf(t.tmSvar)} / ${nf(t.tmOvergang)} / ${nf(t.tmEtablering)} s`);
}

/* ══════════════════════════════════════════════════════════════════
   20 M-VOLTEN (senior review #87, blocker 2)

   #83 kräver att en 20 m volt går att rida med bibehållen rytm och
   balans. Det provet fanns inte. I stället stod en rad i den här filen
   om att "en 20 m volt får inte plats i ett 20 × 60 m ridhus" — och det
   var en slutsats jag aldrig mätt, som dessutom följde av ett fel:
   väggmarginalen stod som 0,8 m, alltså nästan en hel hästbredd i
   stället för en halv. Den fria bredden blev 18,4 m och volten fick per
   definition inte plats.

   EN 20 M VOLT MÄTS TILL SARGEN, inte till hästens mittlinje. Hon rider
   på spåret med kroppen mot sargen, så figurens 20 m är hennes
   YTTERKANTER. Med halvbredden 0,35 m går mittlinjens cirkel på 19,3 m
   och kroppen spänner 20,0 m — vilket är volten.

   Provet rider den genom spelarens inputväg och kräver fyra saker:
   figuren är 20 m bred, banan är en verklig cirkel, gångarten står
   still, och rytm och balans hålls. ══════════════════════════════════ */
const volt20 = await page.evaluate(() => {
  G.hastId = G.hastId || Object.keys(HORSES)[0]; G.hastPlats = "box"; G.npcs = [];
  const dt = 1 / 60;
  const KN = ridKanon();
  const HB = KN.HAST_HALVBREDD, BB = KN.BANA_BREDD;
  const nyRitt = (x, y, r) => { G.ride = nyState(G.dagsform, 0.5, G.sadellage);
    G.px = x; G.py = y; G.rikt = r; G.kappa = 0; G._fastDt = 0; ridNollstallHjalp(); };
  const kor = (o, sek) => { for (let i = 0; i < sek * 60; i++) {
    RIDIN.skankel = o.skankel ?? 0; RIDIN.tygel = o.tygel ?? 0; RIDIN.sits = o.sits ?? 0;
    RIDIN.styr = o.styr ?? 0; RIDIN.parad = o.parad ?? 0; stegaRitt(dt); } };
  /* Mittlinjens radie för en 20 m volt: halva figuren minus halvbredden.
     Siktet ligger två procent innanför, av ett mätskäl: en cirkel med
     exakt maxradie tangerar clampen, och då flimrar den in och ut på
     avrundningen och deformerar banan. Två procent är 19 cm — figuren
     blir 19,6 m i stället för 20,0 och ligger väl inom provets tolerans,
     men hästen behöver aldrig sargen för att komma runt. Det är
     skillnaden mellan att RIDA volten och att bli styrd av väggen. */
  const malRadie = (BB / 2 - HB) * 0.99;

  /* Upp i trav på mitten av banan, och sök det styrutslag som ger
     målradien. Sökningen är en halvering och inte en tabell — då kan
     provet inte bli grönt av att någon skrivit in rätt siffra. */
  /* TRAV, som en lektionsvolt rids i.

     GRUNDHJÄLPEN LIGGER PÅ FRÅN BÖRJAN och impulserna ges ovanpå den.
     Första versionen gick från neutral till 0,45 EFTER impulserna — och
     den resan är i sig en framåtimpuls (0,42 → 0,58, alltså 0,162 mot
     tröskeln 0,16). Ekipaget hamnade i galopp och provet mätte en
     galoppvolt medan det påstod sig mäta en travvolt. Samma fälla som
     checkpoint 0 gick i: hjälpen måste ligga still, annars skapar provet
     det det mäter. */
  /* Grundhjälpens NIVÅER är valda så att själva pålägget inte är en cue.
     Skänkeln 0,40 lyfter hjälpen 0,42 → 0,564, alltså 0,144 mot tröskeln
     0,16; tygeln 0,25 lyfter 0,34 → 0,455, alltså 0,115 mot 0,13 och
     kvar innanför kontaktbandets tak. Med 0,45 respektive 0,30 var
     pålägget i sig en tredje impuls och ekipaget hamnade i galopp —
     uppmätt, inte antaget. */
  const BAS = { skankel: 0.40, tygel: 0.25 };
  const uppITrav = () => { nyRitt(10, 30, 0);
    kor(BAS, 1.0);
    kor({ ...BAS, skankel: 1 }, 1.5); kor(BAS, 1.2);
    kor({ ...BAS, skankel: 1 }, 1.5); kor(BAS, 2.5); };
  const kappaVid = (styr) => { uppITrav();
    kor({ ...BAS, styr }, 12);
    return { kappa: Math.abs(G.kappa), gang: G.ride.gangart }; };
  let lo = 0.05, hi = 1.0, styr = 0.3, sista = null;
  for (let i = 0; i < 12; i++) {
    styr = (lo + hi) / 2; sista = kappaVid(styr);
    const r = 1 / sista.kappa;
    if (r > malRadie) lo = styr; else hi = styr;
  }
  const gangIVolt = sista.gang, radie = 1 / sista.kappa;

  /* Rid volten. Placera hästen på cirkeln så att medelpunkten hamnar
     mitt i banans bredd — då ligger figuren symmetriskt mellan sargarna. */
  uppITrav();
  kor({ ...BAS, styr }, 8);
  const r = 1 / Math.abs(G.kappa);
  G.px = 10; G.py = 30 - r; G.rikt = 0;
  const pts = [], gangs = new Set(), balanser = [], takter = [];
  let minx = 99, maxx = -99, vaggTraff = 0;
  for (let i = 0; i < 60 * 45; i++) {
    RIDIN.skankel = BAS.skankel; RIDIN.tygel = BAS.tygel; RIDIN.styr = styr;
    RIDIN.sits = 0; RIDIN.parad = 0;
    stegaRitt(dt);
    /* Väggkorrigeringen klämmer mitten till exakt HB respektive BB−HB.
       Träffar banan den har hästen RIDIT IN I sargen, och då är det inte
       längre en volt utan en korrigerad bana. */
    if (G.px <= HB + 1e-9 || G.px >= BB - HB - 1e-9) vaggTraff++;
    if (i % 4) continue;
    pts.push([G.px, G.py]);
    minx = Math.min(minx, G.px); maxx = Math.max(maxx, G.px);
    gangs.add(G.ride.gangart); balanser.push(G.ride.balans);
    takter.push(G.ride.skala.takt);
  }
  return { styr, radie, malRadie, gangIVolt, pts, minx, maxx, vaggTraff,
    gangs: [...gangs], balansMin: Math.min(...balanser),
    taktMin: Math.min(...takter), taktSlut: takter[takter.length - 1],
    halvbredd: HB, banBredd: BB };
});
{
  const v = volt20, c = cirkel(v.pts);
  /* Figurens bredd = mittlinjens diameter + hästens bredd. Det är den
     20 m som en 20 m volt heter efter. */
  const figur = 2 * c.r + 2 * v.halvbredd;
  /* HALVBREDDEN MÅSTE VARA EN HÄSTS. Utan den här raden följer provet
     mutationen: figuren räknas som mittlinjens diameter plus 2 × HB, och
     mittlinjens sikte räknas som banbredden minus 2 × HB — så figuren
     blir ~20 m för VILKEN halvbredd som helst. Med HB = 0,8 påstår
     provet att hästen är 1,6 m bred, och det är inte en häst.

     Uppmätt under falsifieringen: att sätta tillbaka 0,8 gjorde INGET
     prov rött förrän den här raden fanns. En ridhäst är 0,60–0,80 m över
     bålen, alltså 0,30–0,40 m halvbredd. */
  const hastbredd = v.halvbredd >= 0.30 && v.halvbredd <= 0.40;
  prova("20 m-volten: figuren är 20 m bred, mätt med en hästs bredd, och banan är en verklig cirkel",
    Math.abs(figur - v.banBredd) < 0.6 && c.max < 0.15 && v.vaggTraff === 0 &&
    v.gangIVolt === "trav" && hastbredd,
    `mittlinjens diameter ${nf(2 * c.r, 2)} m + hästens bredd ${nf(2 * v.halvbredd, 2)} m = ` +
    `figur ${nf(figur, 2)} m (mål ${v.banBredd}) · största avvikelse från cirkeln ` +
    `${nf(c.max * 100, 1)} cm · ${v.vaggTraff} bildrutor mot sargen · i ${v.gangIVolt} ` +
    `vid styrutslag ${nf(v.styr, 3)}` +
    (hastbredd ? "" : ` · HALVBREDDEN ${nf(v.halvbredd, 2)} m ÄR INGEN HÄST (0,30–0,40)`));
  prova("20 m-volten: gångart, rytm och balans hålls hela varvet",
    v.gangs.length === 1 && v.gangs[0] === v.gangIVolt &&
    v.taktMin > 0.55 && v.balansMin > 0.70,
    `${v.gangs.join(", ")} hela varvet · takt lägst ${nf(v.taktMin)} (slut ${nf(v.taktSlut)}) · ` +
    `balans lägst ${nf(v.balansMin)}`);
}

/* ══════════════════════════════════════════════════════════════════
   D1 (ridmekanik-grind 0.2, motor-engineering): HÄSTEN FASTNAR ALDRIG
   PERMANENT I ETT HÖRN

   Uppmätt bugg: en nybörjare som bad om skritt och sedan släppte ALLA
   hjälper (ingen styrning alls) körde in i ett hörn och satt fast där
   permanent i 18 av 18 försök, mätt efter ~25 s. Orsaken låg i
   stegaRitt (src/game.js): de två en-väggs-grenarna kördes efter
   varandra, och vid ett riktigt hörn skrev den andra grenen över den
   första grenens riktning med ett tie-break som jämförde SAMMA
   bildrutas redan klippta position mot FÖREGÅENDE bildrutas — i ett
   hörn nästan identiska, så tie-breaket kunde peka rakt in i hörnet
   lika ofta som ut ur det.

   Provet startar hästen rakt i hörnet (låg x, låg y), riktad in i det,
   ber om skritt två gånger ("W, W") och släpper sedan all styrning i
   60 simulerade sekunder — exakt nybörjarfallet ur arbetsordern. Hon
   ska vända bort och fortsätta röra sig; hon får aldrig stå och nupa
   i hörnet resten av passet. ══════════════════════════════════════ */
const horn = await page.evaluate(() => {
  G.hastId = G.hastId || Object.keys(HORSES)[0]; G.hastPlats = "box"; G.npcs = [];
  const dt = 1 / 60;
  const KN = ridKanon();
  const HB = KN.HAST_HALVBREDD;
  G.ride = nyState(G.dagsform, 0.5, G.sadellage);
  G.px = HB + 0.05; G.py = HB + 0.05; G.rikt = -3 * Math.PI / 4; G.kappa = 0; G._fastDt = 0;
  ridNollstallHjalp();
  const satt = (o) => { RIDIN.skankel = o?.skankel ?? 0; RIDIN.tygel = o?.tygel ?? 0;
    RIDIN.sits = o?.sits ?? 0; RIDIN.styr = o?.styr ?? 0; RIDIN.parad = o?.parad ?? 0; };
  const stega = (sek) => { for (let i = 0; i < Math.round(sek * 60); i++) stegaRitt(dt); };
  /* "W, W": två framåtimpulser mot skritt. Därefter ingenting — aldrig
     mer styrning, exakt nybörjaren som släpper allt. */
  satt({ skankel: 1 }); stega(0.5);
  satt({});             stega(0.3);
  satt({ skankel: 1 }); stega(0.5);
  satt({});
  const spar = [];
  for (let i = 0; i < 60 * 60; i++) { stegaRitt(dt); spar.push([G.px, G.py]); }
  const sistaTio = spar.slice(-600);
  let strackaSista = 0;
  for (let i = 1; i < sistaTio.length; i++)
    strackaSista += Math.hypot(sistaTio[i][0] - sistaTio[i - 1][0], sistaTio[i][1] - sistaTio[i - 1][1]);
  const slut = spar[spar.length - 1];
  const avstFranHorn = Math.hypot(slut[0] - HB, slut[1] - HB);
  return { strackaSista, avstFranHorn, gangart: G.ride.gangart, slut };
});
prova("nybörjarritt mot ett hörn: fastnar aldrig permanent (W, W, sedan ingen styrning, 60 s)",
  horn.strackaSista > 1.0 && horn.avstFranHorn > 1.0,
  `sista 10 s: ${nf(horn.strackaSista, 2)} m rest · ${nf(horn.avstFranHorn, 2)} m från hörnet · ` +
  `${horn.gangart} vid (${nf(horn.slut[0], 2)}, ${nf(horn.slut[1], 2)})`);

/* ══════════════════════════════════════════════════════════════════
   D2 (ridmekanik-grind 0.2): "HALT" ÄR STILLASTÅENDE

   Uppmätt bugg: i halt gled hästen 6,8 cm/s — ett STABILT, inte
   avklingande, läckage. Orsaken låg i src/model.js: tempots mål
   (`mal`) klampades till lägst 0, men formeln adderade fortfarande
   spänning × framåtbjudning ovanpå ett redan nollat `eget`, så en
   stilla men lite spänd häst med god framåtbjudning jagade ett litet
   men stadigt positivt mål och stod aldrig riktigt still.

   Provet ber om skritt, släpper sedan allt och låter henne falla
   tillbaka till halt av sig själv (ingen hjälp alls, exakt
   nybörjarfallet igen), väntar tills gångarten verkligen räknas som
   halt, och mäter sedan hur långt hon rör sig på 30 sekunder. ═══════ */
const haltStilla = await page.evaluate(() => {
  G.hastId = G.hastId || Object.keys(HORSES)[0]; G.hastPlats = "box"; G.npcs = [];
  const dt = 1 / 60;
  G.ride = nyState(G.dagsform, 0.5, G.sadellage);
  G.px = 10; G.py = 30; G.rikt = 0; G.kappa = 0; G._fastDt = 0; ridNollstallHjalp();
  const satt = (o) => { RIDIN.skankel = o?.skankel ?? 0; RIDIN.tygel = o?.tygel ?? 0;
    RIDIN.sits = o?.sits ?? 0; RIDIN.styr = o?.styr ?? 0; RIDIN.parad = o?.parad ?? 0; };
  satt({ skankel: 1 }); for (let i = 0; i < 60; i++) stegaRitt(dt);
  /* Hon BÄR gångarten vidare tills en nedåtgående hjälp ber om annat
     (samma kontrakt som "slicen: hästen BÄR skritten" ovan) — att bara
     släppa allt håller henne alltså i skritt för evigt, det är inte
     buggen. Be om halt med samma nedåtcue som "halt igen" längre ned i
     filen (tygel+sits), håll den tills hon verkligen når halt (ett
     rejält tak så provet inte hänger om den av någon anledning inte
     gör det), och släpp DÄREFTER allt — det är när tyglarna släpps
     efter en lydd halt som läckaget mättes. */
  satt({ tygel: 1, sits: 1 });
  /* Vänta på att TEMPOT faktiskt nollställs (D2:s snäpp under 0,02 m/s),
     inte bara på att gångartsetiketten byter till "halt" — den etiketten
     (Gait.forTempo) slår om redan vid 0,25 m/s, ett bra tag innan hon
     verkligen stannat, och mätningen ska gälla STILLASTÅENDE, inte
     bromssträckans sista decimeter. */
  for (let i = 0; i < 10 * 60 && G.ride.tempo !== 0; i++) stegaRitt(dt);
  satt({});
  const naddeHalt = G.ride.gangart === "halt" && G.ride.tempo === 0;
  const x0 = G.px, y0 = G.py;
  let maxAvst = 0;
  for (let i = 0; i < 30 * 60; i++) {
    stegaRitt(dt);
    const d = Math.hypot(G.px - x0, G.py - y0);
    if (d > maxAvst) maxAvst = d;
  }
  return { naddeHalt, maxAvst, gangart: G.ride.gangart, tempo: G.ride.tempo };
});
prova("halt: hästen rör sig mindre än 1 cm på 30 sekunder utan hjälper",
  haltStilla.naddeHalt && haltStilla.gangart === "halt" && haltStilla.maxAvst < 0.01,
  `nådde halt: ${haltStilla.naddeHalt} · ${nf(haltStilla.maxAvst * 100, 2)} cm på 30 s · ` +
  `tempo ${nf(haltStilla.tempo, 4)} m/s`);

/* ══════════════════════════════════════════════════════════════════
   D3 (ridmekanik-grind 0.3): TANGENTBORDET KAN RIDA SKOLFIGURER

   Uppmätt bugg: InputFeel.RIDE.digitalGain (0,42) var ett PERMANENT tak
   på tangentbordsstyrningen i src/input-feel.js, oavsett hur länge A/D
   hölls. Räknat ur samma kedja provet mäter: full digital styrning gav
   RIDIN.styr högst 0,42, G.aids.styrning högst 0,42×0,72=0,3024 och
   därmed kappaBegard högst 0,3024×kappaTak — i skritt (kappaTak≈0,42
   vid medelsmidig häst) en minsta radie på ~7,9 m, alltså en volt på
   minst ~15,7 m i diameter. En 10 m volt (radie 5 m) gick aldrig att
   rida på tangentbord, hur länge man än höll.

   Fixen i src/input-feel.js låter ett HÅLLET tryck trappa upp mot full
   styrka (digitalGain → 1,0) efter 0,3 s. Med full styrning blir
   kappaBegard 0,72×kappaTak — i skritt ~0,30 (radie ~3,3 m) och i trav
   ~0,25 (radie ~4,0 m), båda klart innanför en 10 m volt.

   Provet rider DIGITALT — IN.styrDigital sätts direkt, som ett riktigt
   tangenttryck, i stället för att skriva RIDIN.styr rakt av (som
   volt20/ridVolt ovan gör) — så att HELA kedjan mäts (InputFeel.ride →
   RIDIN.styr → ridAvsiktTillHjalp → G.aids.styrning → kappaBegard),
   inte bara styrlagret isolerat (det gör redan
   tools/control-feel-test.mjs, som också vaktar att korta tryck
   fortfarande bara ger den lilla nyansen). ══════════════════════════ */
const digitalVolt = await page.evaluate(() => {
  G.hastId = G.hastId || Object.keys(HORSES)[0]; G.hastPlats = "box"; G.npcs = [];
  const dt = 1 / 60;
  const nyRitt = () => { G.ride = nyState(G.dagsform, 0.5, G.sadellage);
    G.px = 10; G.py = 30; G.rikt = 0; G.kappa = 0; G._fastDt = 0; ridNollstallHjalp(); };
  const impuls = () => { RIDIN.skankel = 1; for (let i = 0; i < 30; i++) stegaRitt(dt);
    RIDIN.skankel = 0; for (let i = 0; i < 18; i++) stegaRitt(dt); };
  /* Rider en figur med A/D HÅLLET (IN.styrDigital), inte en skriven
     RIDIN.styr — ett FULLT håll (≫ rampens tröskel 0,3 s), för de täta
     voltarna. */
  const figur = (gangarter, hallSek, varvSek) => {
    nyRitt();
    for (let k = 0; k < gangarter; k++) impuls();
    RIDIN.skankel = 0.35; RIDIN.tygel = 0.20;
    IN.styrDigital = 1;
    for (let i = 0; i < Math.round(hallSek * 60); i++) stegaRitt(dt);
    const pts = [];
    for (let i = 0; i < Math.round(varvSek * 60); i++) {
      stegaRitt(dt);
      if (i % 4 === 0) pts.push([G.px, G.py]);
    }
    IN.styrDigital = 0;
    return { pts, gangart: G.ride.gangart, kappa: G.kappa, styrning: G.aids.styrning };
  };
  /* Den lösa cirkeln rids med UPPREPADE KORTA tryck (på/av, aldrig över
     rampens 0,3 s-tröskel i ett svep) genom HELA varvet, i stället för
     ett enda långt håll avbrutet av en kort väntan — annars mäter
     "kort" bara en fördröjd start på samma långa håll, och provet mäter
     exakt samma sak som voltarna ovan (fånget en gång: 0,15 s "väntan"
     följt av 10 s FORTSATT hållet A/D gav samma diameter som ett fullt
     håll). Varje släpp nollställer IN.styrHallt (src/game.js), så
     styrkan stannar på digitalGain hela varvet — precis det oförändrade
     "korta tryck ger små korrigeringar"-kontraktet. */
  const figurPuls = (gangarter, paSek, avSek, varvSek) => {
    nyRitt();
    for (let k = 0; k < gangarter; k++) impuls();
    RIDIN.skankel = 0.35; RIDIN.tygel = 0.20;
    const pts = []; let maxStyrning = 0;
    const total = Math.round(varvSek * 60);
    for (let i = 0; i < total;) {
      IN.styrDigital = 1;
      for (let j = 0; j < Math.round(paSek * 60) && i < total; j++, i++) {
        stegaRitt(dt); maxStyrning = Math.max(maxStyrning, Math.abs(G.aids.styrning));
        if (i % 4 === 0) pts.push([G.px, G.py]);
      }
      IN.styrDigital = 0;
      for (let j = 0; j < Math.round(avSek * 60) && i < total; j++, i++) {
        stegaRitt(dt); maxStyrning = Math.max(maxStyrning, Math.abs(G.aids.styrning));
        if (i % 4 === 0) pts.push([G.px, G.py]);
      }
    }
    return { pts, gangart: G.ride.gangart, kappa: G.kappa, styrning: G.aids.styrning, maxStyrning };
  };
  const skritt = figur(1, 3, 20);                    // halt→skritt, hållet länge
  const trav = figur(2, 3, 15);                      // halt→skritt→trav, hållet länge
  const los = figurPuls(2, 0.2, 0.15, 14);            // trav, upprepade korta tryck
  const galopp = figur(3, 3, 8);                      // halt→skritt→trav→galopp, hållet länge
  return { skritt, trav, los, galopp };
});
{
  const d = digitalVolt;
  const skritt = cirkel(d.skritt.pts), trav = cirkel(d.trav.pts), los = cirkel(d.los.pts);
  prova("tangentbordet: 10 m volt går att rida i skritt (hållet A/D)",
    d.skritt.gangart === "skritt" && 2 * skritt.r < 10.5 && skritt.max < 0.3,
    `diameter ${nf(2 * skritt.r, 2)} m · avvikelse ${nf(skritt.max * 100, 1)} cm · ` +
    `styrning ${nf(d.skritt.styrning, 3)} · κ ${nf(Math.abs(d.skritt.kappa), 4)}`);
  prova("tangentbordet: 10 m volt går att rida i trav (hållet A/D)",
    d.trav.gangart === "trav" && 2 * trav.r < 10.5 && trav.max < 0.3,
    `diameter ${nf(2 * trav.r, 2)} m · avvikelse ${nf(trav.max * 100, 1)} cm · ` +
    `styrning ${nf(d.trav.styrning, 3)} · κ ${nf(Math.abs(d.trav.kappa), 4)}`);
  /* Den fitta cirkeln genom ett pulsat spår är i sig naturligt flikig
     (styrningen kopplas av och på var 0,2–0,35 s, inte ett jämnt
     svep), så los.max (avvikelsen mot en perfekt cirkel) mäter inte
     mjukhet här — det gör i stället TAKET på styrningen under hela
     passet: håller sig den vid digitalGain-nivån (inget tryck hinner
     över rampens 0,3 s-tröskel innan det släpps) är kontraktet "korta
     tryck förblir små korrigeringar" intakt. */
  const korttryckTak = 0.42 * 0.72;
  prova("tangentbordet: upprepade korta tryck förblir små korrigeringar (ingen smygramp)",
    d.los.gangart === "trav" && d.los.maxStyrning < korttryckTak + 0.05 && 2 * los.r > 10.5,
    `störst styrning under passet ${nf(d.los.maxStyrning, 3)} (taket för korta tryck är ` +
    `${nf(korttryckTak, 3)}) · diameter ${nf(2 * los.r, 2)} m, lösare än de hållna voltarna ovan`);
  prova("tangentbordet: ett galoppvarv hålls stabilt och i gångart",
    d.galopp.gangart === "galopp" && d.galopp.pts.length > 100,
    `${d.galopp.pts.length} punkter i galopp · styrning ${nf(d.galopp.styrning, 3)} · ` +
    `κ ${nf(Math.abs(d.galopp.kappa), 4)}`);
}

/* ══════════════════════════════════════════════════════════════════
   VARV, FATTNING OCH HALSENS STÄLLNING (rörelse-grind 0.4, C1/C2)

   tools/gangposetest.mjs mäter benföljden och halsen som rena
   funktioner. Här mäts det som bara den körande ridloopen kan visa:
   att den väljer RÄTT varv och fattning ur en riktig ritt, och att
   halsen ställs mot den volt hästen faktiskt rider.

   Voltens mitt MÄTS ur spåret (medelpunkten av ett varv) — den räknas
   inte ur krökningens tecken, för det tecknet är just det som provas.
   Galoppen fattas INNE i volten, så som man gör det på en lektion. ── */
const varvProv = await page.evaluate(() => {
  G.hastId = G.hastId || Object.keys(HORSES)[0]; G.hastPlats = "box"; G.npcs = [];
  const dt = 1 / 60;
  const impuls = () => { RIDIN.skankel = 1; for (let i = 0; i < 30; i++) stegaRitt(dt);
    RIDIN.skankel = 0; for (let i = 0; i < 18; i++) stegaRitt(dt); };
  const kor = (styr) => {
    G.ride = nyState(G.dagsform, 0.5, G.sadellage);
    G.px = 10; G.py = 30; G.rikt = 0; G.kappa = 0; G._fastDt = 0;
    G.varv = null; G.fattning = null; ridNollstallHjalp();
    impuls(); impuls();                                   // trav
    RIDIN.skankel = 0.35; RIDIN.tygel = 0.20; IN.styrDigital = styr;
    for (let i = 0; i < 240; i++) stegaRitt(dt);          // in i volten
    const fattningITrav = G.fattning;
    impuls();                                             // galoppfattning i bågen
    RIDIN.skankel = 0.35;
    const pts = []; const fattningar = new Set();
    /* Fattningen läses bara medan hon GALOPPERAR: impulsen ber om
       galopp, och övergången tar några bildrutor i trav först. */
    for (let i = 0; i < 600; i++) { stegaRitt(dt); pts.push([G.px, G.py]);
      if (G.ride.gangart === "galopp") fattningar.add(G.fattning); }
    const gangart = G.ride.gangart;
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    /* Kartans regel: högervektorn till kursen (fx, fy) är (fy, −fx). */
    const mx = cx - G.px, my = cy - G.py, ml = Math.hypot(mx, my) || 1;
    const mittTillHoger = (mx * Math.sin(G.rikt) - my * Math.cos(G.rikt)) / ml;
    const e = s3MittEkipage();
    const bojd = s3HuvudPunkt(e), rak = s3HuvudPunkt({ ...e, bojning: 0 });
    const inat = ((bojd.x - rak.x) * mx + (bojd.z - rak.z) * my) / ml;
    const varv = G.varv, kappa = G.kappa;
    /* Ner till trav: fattningen ska släppas. */
    IN.styrDigital = 0; RIDIN.skankel = 0; RIDIN.tygel = 1; RIDIN.sits = 1;
    let slappt = false;
    for (let i = 0; i < 600 && !slappt; i++) { stegaRitt(dt); if (G.ride.gangart !== "galopp") slappt = G.fattning === null; }
    RIDIN.tygel = 0; RIDIN.sits = 0; ridNollstallHjalp(); G.varv = null; G.fattning = null;
    return { gangart, varv, kappa, mittTillHoger, inat, fattningITrav, fattningar: [...fattningar], slappt };
  };
  return { a: kor(1), b: kor(-1) };
});
{
  const namn = (v) => (v.mittTillHoger > 0 ? "hoger" : "vanster");
  for (const v of [varvProv.a, varvProv.b]) {
    const sida = namn(v);
    prova(`varv och fattning: galopp fattad i en ${sida === "hoger" ? "höger" : "vänster"}volt får ${sida === "hoger" ? "höger" : "vänster"} fattning och håller den`,
      v.gangart === "galopp" && Math.abs(v.mittTillHoger) > 0.5 && v.varv === sida &&
      v.fattningar.length === 1 && v.fattningar[0] === sida && v.fattningITrav === null,
      `uppmätt mitt ${nf(v.mittTillHoger, 2)} (>0 = höger om kursen) · varv ${v.varv} · fattning ${v.fattningar.join("/")} · κ ${nf(v.kappa, 3)}`);
    prova(`halsen: ställd mot den ${sida === "hoger" ? "högra" : "vänstra"} voltens uppmätta mitt`,
      v.inat > 0.03 && v.inat < 0.25, `huvudet ${nf(v.inat * 100, 1)} cm inåt`);
    prova("fattningen släpps när galoppen lämnas", v.slappt === true);
  }
  prova("varv och fattning: de två voltarna gick åt var sitt håll (provet mäter båda)",
    namn(varvProv.a) !== namn(varvProv.b));
}

/* ══════════════════════════════════════════════════════════════════
   DEN VISUELLA GÅNGARTEN OCH ÖVERGÅNGARNA (rörelse-grind 0.4, C3)

   Tre fel i bilden, alla uppmätta före ändringen: gångartsbytet poppade
   på en bildruta, hon gled ur halt med stilla ben, och fastklämd mot
   sargen galopperade benen på stället.

   Först den rena regeln (ridVisGang) med syntetiska tal vid 30 och 120
   bilder per sekund, sedan en riktig ritt genom den körande loopen —
   med en KONTROLLMÄTNING: samma ritt ritad utan korsblandning. Är inte
   hoppet tydligt större där mäter provet ingenting. ── */
const visProv = await page.evaluate(() => {
  const CYK = { skritt: 1.61, trav: 2.21, galopp: 3.5 };
  const regel = (fps) => {
    const dt = 1 / fps, V = ridVisNy(), ut = [];
    /* etikett, markfart, tempo, sekunder */
    const led = [["halt", 0, 0, 1], ["skritt", 1.5, 1.5, 2], ["trav", 3.2, 3.2, 2], ["galopp", 5.6, 5.6, 2],
      ["galopp", 0, 5.6, 2], ["halt", 0.3, 0.2, 1.5], ["halt", 0, 0, 1.5]];
    for (const [et, mf, tempo, sek] of led) {
      let klar = null, summaFel = 0, storstSteg = 0, forr = ridVisVikter(V);
      const n = Math.round(sek * fps);
      for (let i = 0; i < n; i++) {
        ridVisGang(V, et, mf, tempo, CYK[et] || 0, dt);
        const w = ridVisVikter(V);
        summaFel = Math.max(summaFel, Math.abs(Object.values(w).reduce((a, b) => a + b, 0) - 1));
        for (const g in w) storstSteg = Math.max(storstSteg, Math.abs(w[g] - forr[g]) / dt);
        forr = w;
        if (klar === null && w[V.mal] > 0.999) klar = (i + 1) * dt;
      }
      ut.push({ et, mf, mal: V.mal, vikt: ridVisVikter(V)[V.mal], klar, summaFel, storstSteg });
    }
    return ut;
  };
  /* En riktig ritt: halt → skritt → trav → galopp → halt. Varje bildruta
     läses hovarnas läge i hästens EGET rum (kota minus fäste), dels som
     det ritas, dels som det hade ritats utan korsblandning. */
  G.hastId = G.hastId || Object.keys(HORSES)[0]; G.hastPlats = "box"; G.npcs = [];
  const dt = 1 / 60;
  G.ride = nyState(G.dagsform, 0.5, G.sadellage);
  G.px = 4; G.py = 30; G.rikt = 0; G.kappa = 0; G._fastDt = 0;
  G.varv = null; G.fattning = null; G.visGang = null; G.visCykel = 0; G.visFattning = null; G.gaitFas = 0;
  ridNollstallHjalp();
  const lokalt = (o) => { const K = s3HastKropp(o), b = s3BenPunkter(o, K, s3HastBas({ ...o, x: 0, z: 0, rikt: 0 }, K));
    return b.map((v) => [v.kota[0], v.kota[1]]); };
  /* Hoppet mäts för sig UNDER ett byte och i ren gångart: en galopperande
     hov flyttar sig redan ~15 cm per bildruta, så taket för ett byte är
     gångartens egen rörelse, inte ett tal ur luften. */
  let forrMed = null, forrUtan = null, hoppMed = 0, hoppUtan = 0, hoppStadig = 0;
  let glidUrHalt = 0, fasUrHalt = 0, haltMedFart = 0;
  const steg = () => {
    const fas0 = G.gaitFas; stegaRitt(dt);
    const e = s3MittEkipage();
    const med = lokalt(e), utan = lokalt({ ...e, gangVikt: undefined });
    const iByte = Math.max(...Object.values(e.gangVikt)) < 0.999;
    if (forrMed) for (let i = 0; i < 4; i++) {
      const dMed = Math.hypot(med[i][0] - forrMed[i][0], med[i][1] - forrMed[i][1]);
      if (iByte) hoppMed = Math.max(hoppMed, dMed); else hoppStadig = Math.max(hoppStadig, dMed);
      hoppUtan = Math.max(hoppUtan, Math.hypot(utan[i][0] - forrUtan[i][0], utan[i][1] - forrUtan[i][1]));
    }
    forrMed = med; forrUtan = utan;
    if (G.ride.gangart === "halt" && G.visGang.fart > 0.1) {
      haltMedFart++;
      if (G.visGang.mal === "skritt") glidUrHalt++;
      let d = G.gaitFas - fas0; if (d < 0) d += 1; fasUrHalt += d;
    }
  };
  const impuls = () => { RIDIN.skankel = 1; for (let i = 0; i < 30; i++) steg(); RIDIN.skankel = 0; for (let i = 0; i < 18; i++) steg(); };
  for (let i = 0; i < 30; i++) steg();
  const gangarter = [];
  for (let k = 0; k < 3; k++) { impuls(); RIDIN.skankel = 0.35; for (let i = 0; i < 90; i++) steg(); gangarter.push(G.ride.gangart); }
  RIDIN.skankel = 0; RIDIN.tygel = 1; RIDIN.sits = 1;
  for (let i = 0; i < 420; i++) steg();
  const slut = { gangart: G.ride.gangart, mal: G.visGang.mal, vikt: ridVisVikter(G.visGang).halt };
  RIDIN.tygel = 0; RIDIN.sits = 0; ridNollstallHjalp();
  G.varv = null; G.fattning = null; G.visGang = null; G.visCykel = 0; G.visFattning = null;
  return { a: regel(30), b: regel(120), hoppMed, hoppUtan, hoppStadig, gangarter, slut, glidUrHalt, fasUrHalt, haltMedFart };
});
{
  const [halt0, skritt, trav, galopp, kland, kryp, stilla] = visProv.a;
  prova("visuell gångart: följer etiketten när hon rör sig (skritt, trav, galopp)",
    skritt.mal === "skritt" && trav.mal === "trav" && galopp.mal === "galopp" && halt0.mal === "halt" &&
    [skritt, trav, galopp].every((v) => v.vikt > 0.999),
    `${[halt0, skritt, trav, galopp].map((v) => v.mal).join(" → ")}`);
  prova("visuell gångart: fastklämd (etikett galopp, markfart 0) ritas som HALT",
    kland.mal === "halt" && kland.vikt > 0.999, `mål ${kland.mal}, vikt ${nf(kland.vikt, 3)} efter ${nf(kland.klar, 2)} s`);
  prova("visuell gångart: rör hon sig med etiketten «halt» ritas SKRITT, och står hon still blir det halt igen",
    kryp.mal === "skritt" && kryp.vikt > 0.999 && stilla.mal === "halt" && stilla.vikt > 0.999,
    `0,3 m/s → ${kryp.mal} · 0 m/s → ${stilla.mal}`);
  const alla = [...visProv.a, ...visProv.b];
  prova("övergång: vikterna summerar till 1 och ändras aldrig fortare än ett helt byte på 0,15 s",
    alla.every((v) => v.summaFel < 1e-9 && v.storstSteg <= 1 / 0.15 + 1e-6),
    `största ändring ${nf(Math.max(...alla.map((v) => v.storstSteg)), 2)} per s (tak ${nf(1 / 0.15, 2)})`);
  prova("övergång: bytet tar ett halvt steg, 0,15–0,6 s med fartens utjämning",
    [skritt, trav, galopp].every((v) => v.klar >= 0.15 && v.klar <= 0.6),
    `skritt ${nf(skritt.klar, 2)} s · trav ${nf(trav.klar, 2)} s · galopp ${nf(galopp.klar, 2)} s`);
  let storstSkillnad = 0;
  for (let i = 0; i < visProv.a.length; i++)
    storstSkillnad = Math.max(storstSkillnad, Math.abs((visProv.a[i].klar || 0) - (visProv.b[i].klar || 0)));
  prova("övergång: samma förlopp vid 30 och 120 bilder per sekund",
    storstSkillnad < 0.05 && visProv.a.every((v, i) => v.mal === visProv.b[i].mal),
    `största skillnad i bytestid ${nf(storstSkillnad * 1000, 0)} ms`);
  prova("övergång i en riktig ritt: hon red skritt → trav → galopp → halt",
    visProv.gangarter.join(",") === "skritt,trav,galopp" && visProv.slut.gangart === "halt" &&
    visProv.slut.mal === "halt" && visProv.slut.vikt > 0.999,
    `${visProv.gangarter.join(" → ")} → ${visProv.slut.gangart} (ritad ${visProv.slut.mal})`);
  prova("övergång i en riktig ritt: ingen hov hoppar mellan två bildrutor, och kontrollmätningen utan blandning gör det",
    visProv.hoppMed > 0 && visProv.hoppMed <= visProv.hoppStadig * 1.25 && visProv.hoppUtan > visProv.hoppMed * 2,
    `största hovflytt per bildruta under ett byte ${nf(visProv.hoppMed * 100, 1)} cm (i ren gångart ` +
    `${nf(visProv.hoppStadig * 100, 1)} cm) — utan korsblandning ${nf(visProv.hoppUtan * 100, 1)} cm`);
  prova("ur halt: benen går så fort hon rör sig, och fasen stegas",
    visProv.haltMedFart > 0 && visProv.glidUrHalt === visProv.haltMedFart && visProv.fasUrHalt > 0.05,
    `${visProv.haltMedFart} bildrutor med etiketten «halt» över 0,1 m/s — ${visProv.glidUrHalt} ritade som skritt, ` +
    `fasen gick ${nf(visProv.fasUrHalt, 2)} varv`);
}

/* ══════════════════════════════════════════════════════════════════
   SPRÅNGET (hopp-grind 0.5, D4)

   Förut började språnget när hon korsade hindret: hon gick igenom bommen
   på marken och flög sedan över tom sand, och varje hinder fick samma
   1,15 m höga båge. Här rids ridhusets två stående hinder på riktigt —
   genom stegaRitt, hinderregeln och språngets steg, i samma ordning som
   spelets egen bildruta — och det som mäts är VAR hon är när hon lämnar
   marken, når toppen och landar.

   KONTROLLMÄTNING: samma ritt med den gamla regeln (hopp först när bommen
   korsas). Ligger inte toppen långt efter hindret där mäter provet
   ingenting. ── */
const sprang = await page.evaluate(() => {
  G.hastId = G.hastId || Object.keys(HORSES)[0]; G.hastPlats = "box"; G.npcs = [];
  const dt = 1 / 60;
  const hinder = RIDHUSINNE.hinder.filter((h) => h.h > 0.02);
  const rid = (hi, impulser, gammal) => {
    G.ride = nyState(G.dagsform, 0.5, G.sadellage);
    G.plats = "ridhus"; G.px = hi.x; G.py = hi.y - 14; G.rikt = Math.PI / 2; G.kappa = 0; G._fastDt = 0;
    G.varv = null; G.fattning = null; G.visGang = null; G.visCykel = 0; G.visFattning = null; G.gaitFas = 0;
    G.luft = 0; G.luftT = 0; G.hoppLyft = 0; G.hoppVantar = null; ridNollstallHjalp();
    let fore = null, avstamp = null, landning = null, topp = { y: null, bob: -1 }, bogForst = null;
    let tid = 0, farten = 0;
    const steg = () => {
      stegaRitt(dt);
      if (gammal) {                                    // gamla regeln: hopp när bommen korsas
        if (fore && G.luft <= 0 && fore.y < hi.y && G.py >= hi.y) { G.luft = G.luftT = 0.55; G.hoppLyft = 0; }
      } else ridHinderSprang(fore, dt);
      const iLuften = G.luft > 0;
      if (iLuften && avstamp === null) { avstamp = G.py; farten = G.ride.tempo; }
      if (iLuften) {
        tid += dt;
        const e = s3MittEkipage(), K = s3HastKropp(e);
        if (K.bob > topp.bob) topp = { y: G.py, bob: K.bob };
        if (bogForst === null && K.u > 0.05) bogForst = K.lut > 0;
      }
      fore = { x: G.px, y: G.py };
      ridHoppSteg(dt);
      if (!iLuften && avstamp !== null && landning === null) landning = G.py;
    };
    for (let k = 0; k < impulser; k++) { RIDIN.skankel = 1; for (let i = 0; i < 30; i++) steg(); RIDIN.skankel = 0; for (let i = 0; i < 18; i++) steg(); }
    RIDIN.skankel = 0.35;
    for (let i = 0; i < 900 && landning === null; i++) steg();
    const gangart = G.ride.gangart;
    RIDIN.skankel = 0; ridNollstallHjalp(); G.luft = 0; G.luftT = 0; G.hoppLyft = 0; G.hoppVantar = null;
    G.varv = null; G.fattning = null; G.visGang = null; G.visCykel = 0; G.visFattning = null;
    return { hinderY: hi.y, hojd: hi.h, gangart, avstamp, landning, toppY: topp.y, lyft: topp.bob, bogForst, tid, farten };
  };
  /* Banans språng: begärt i avsprångszonen, startar vid avstampet. */
  G.ride = nyState(G.dagsform, 0.5, G.sadellage);
  G.px = 5; G.py = 30; G.rikt = 0; G.ride.tempo = 5.6; G.ride.gangart = "galopp"; G.ride.steglangd = 3.5;
  G.luft = 0; G.hoppVantar = null;
  const m = ridHoppMatt(0.6, 5.6, 3.5);
  ridHoppBegar(5 + m.avstamp + 0.5, 30, 1, 0, 0.6);
  ridHoppSteg(dt); const vantar = G.luft === 0 && !!G.hoppVantar;
  G.px += 0.6; ridHoppSteg(dt); const startade = G.luft > 0 && !G.hoppVantar && Math.abs(G.luft - m.T) < 1e-9;
  G.luft = 0; G.luftT = 0; G.hoppLyft = 0; G.hoppVantar = null;
  return {
    trav: rid(hinder[0], 2, false), galopp: rid(hinder[0], 3, false), lagt: rid(hinder[1], 3, false),
    gammal: rid(hinder[0], 3, true), bana: { vantar, startade, matt: m },
  };
});
{
  for (const [namn, v] of [["trav", sprang.trav], ["galopp", sprang.galopp]]) {
    const fore = v.hinderY - v.avstamp, efter = v.landning - v.hinderY, topp = v.toppY - v.hinderY;
    prova(`språng i ${namn}: avstampet ligger FÖRE hindret och landningen efter`,
      v.gangart === namn && fore > 0.3 && efter > 0.3,
      `avstamp ${nf(fore, 2)} m före, landning ${nf(efter, 2)} m efter (${nf(v.farten, 1)} m/s, ${nf(v.tid, 2)} s i luften)`);
    prova(`språng i ${namn}: toppen ligger över bommen`, Math.abs(topp) < 0.35,
      `toppen ${nf(topp, 2)} m från hindret`);
    prova(`språng i ${namn}: bogen stiger först`, v.bogForst === true);
  }
  const langdT = sprang.trav.landning - sprang.trav.avstamp, langdG = sprang.galopp.landning - sprang.galopp.avstamp;
  prova("språng: bågen är längre i galopp än i trav (längden följer farten)", langdG > langdT * 1.2,
    `trav ${nf(langdT, 2)} m · galopp ${nf(langdG, 2)} m`);
  prova("språng: lyftet följer hinderhöjden — högre hinder, högre båge, och alltid över bommen",
    sprang.galopp.lyft > sprang.lagt.lyft + 0.05 && sprang.galopp.lyft > sprang.galopp.hojd &&
    sprang.lagt.lyft > sprang.lagt.hojd && sprang.galopp.lyft < sprang.galopp.hojd + 0.6,
    `${nf(sprang.galopp.hojd, 2)} m hinder → ${nf(sprang.galopp.lyft, 2)} m lyft · ` +
    `${nf(sprang.lagt.hojd, 2)} m hinder → ${nf(sprang.lagt.lyft, 2)} m lyft`);
  const gTopp = sprang.gammal.toppY - sprang.gammal.hinderY, gFore = sprang.gammal.hinderY - sprang.gammal.avstamp;
  prova("språng, kontrollmätning: med den gamla regeln börjar hoppet vid bommen och toppen hamnar långt efter",
    gFore < 0.15 && gTopp > 1.0, `avstamp ${nf(gFore, 2)} m före, toppen ${nf(gTopp, 2)} m efter hindret`);
  prova("banans språng: bilden väntar i avsprångszonen och startar vid avstampet",
    sprang.bana.vantar && sprang.bana.startade,
    `avstamp ${nf(sprang.bana.matt.avstamp, 2)} m före, ${nf(sprang.bana.matt.T, 2)} s, lyft ${nf(sprang.bana.matt.lyft, 2)} m`);
}

/* ══════════════════════════════════════════════════════════════════
   SÄTET SOM BALANSMODIFIERARE (senior review #87, blocker 1)

   #83 kräver vikt/säte som balansmodifierare. `vikt` fanns som ett
   härlett fält men gjorde ingenting — och ett fält som bara märks är
   dekoration. Nu väger sitsens djup in i balansen, på båda ytorna:
   sitter ryttaren ned i bågen bär hon hästen, sitter hon lätt får hästen
   bära den själv.

   Termen biter bara när det finns en båge att stödja — en rak ridning på
   lätt sits straffas inte, för där finns ingenting att falla in åt. ── */
const sate = await page.evaluate(() => {
  G.hastId = G.hastId || Object.keys(HORSES)[0]; G.hastPlats = "box"; G.npcs = [];
  const dt = 1 / 60;
  const nyRitt = () => { G.ride = nyState(G.dagsform, 0.5, G.sadellage);
    G.px = 10; G.py = 30; G.rikt = 0; G.kappa = 0; G._fastDt = 0; ridNollstallHjalp(); };
  const kor = (o, sek) => { for (let i = 0; i < sek * 60; i++) {
    RIDIN.skankel = o.skankel ?? 0; RIDIN.tygel = o.tygel ?? 0; RIDIN.sits = o.sits ?? 0;
    RIDIN.styr = o.styr ?? 0; RIDIN.parad = o.parad ?? 0; stegaRitt(dt); } };
  /* Samma volt, samma tygel, samma styrutslag — bara sitsen skiljer.

     NIVÅERNA ÄR VALDA SÅ ATT DE INTE ÄR HJÄLPER I SIG. En sits på fullt
     djup (a.sits 0,85) ligger över SITS_PARAD 0,78 och ÄR en parad —
     första versionen av provet parerade henne till halt och jämförde
     sedan två stillastående hästar. Sitsen går därför till 0,8 av
     spaken (a.sits 0,72), och tygeln till 0,25 (a.tygel 0,455), vilket
     håller sig under CUE_NER. Modellen har rätt: en djup sits med tagen
     tygel ÄR en halvhalt. Provet hade fel nivåer. */
  const volt = (sits) => { nyRitt();
    kor({ tygel: 0.25, sits }, 2.0); kor({ skankel: 1, tygel: 0.25, sits }, 1.2);
    kor({ skankel: 0.55, tygel: 0.25, sits }, 1.5);
    kor({ skankel: 0.55, tygel: 0.25, sits, styr: 1 }, 25);
    return { balans: G.ride.balans, sits: G.aids.sits,
      stod: svarSitsStod(G.aids.sits), vikt: G.telemetri.hjalper.vikt,
      gang: G.ride.gangart }; };
  /* Och på RAKT SPÅR ska sitsen inte straffas: där finns ingen båge. */
  const rakt = (sits) => { nyRitt();
    kor({ tygel: 0.25, sits }, 2.0); kor({ skankel: 1, tygel: 0.25, sits }, 1.2);
    kor({ skankel: 0.55, tygel: 0.25, sits }, 20);
    return { balans: G.ride.balans, gang: G.ride.gangart }; };
  /* #273 T4: mekaniken mäts med kravet påslaget, grundläget för sig. */
  const krav = SVAR_KANON.HJALP_KRAV;
  const grund = { latt: volt(-1), djup: volt(0.8) };
  SVAR_KANON.HJALP_KRAV = 1;
  const ut = { latt: volt(-1), djup: volt(0.8),
    raktLatt: rakt(-1), raktDjup: rakt(0.8), grund, krav };
  SVAR_KANON.HJALP_KRAV = krav;
  return ut;
});
prova("#273 T4: lätt sits kostar ingen balans i grundridningen",
  sate.krav === 0 && sate.grund.latt.balans > 0.95 &&
  Math.abs(sate.grund.latt.balans - sate.grund.djup.balans) < 1e-9 && sate.grund.latt.gang !== "halt",
  `lätt sits → balans ${nf(sate.grund.latt.balans)} · djup sits → balans ${nf(sate.grund.djup.balans)} (${sate.grund.latt.gang})`);
{
  const s2 = sate;
  prova("sätet är en balansmodifierare: djup sits bär bågen, lätt sits gör det inte",
    s2.djup.balans > s2.latt.balans + 0.03 && s2.djup.stod > s2.latt.stod &&
    s2.latt.gang === s2.djup.gang && s2.latt.gang !== "halt",
    `lätt sits ${nf(s2.latt.sits, 2)} (stöd ${nf(s2.latt.stod, 2)}, vikt ` +
    `${nf(s2.latt.vikt, 2)}) → balans ${nf(s2.latt.balans)} · djup sits ` +
    `${nf(s2.djup.sits, 2)} (stöd ${nf(s2.djup.stod, 2)}, vikt ${nf(s2.djup.vikt, 2)}) → ` +
    `balans ${nf(s2.djup.balans)}, båda i ${s2.djup.gang}`);
  prova("och på rakt spår kostar den lätta sitsen ingenting — där finns ingen båge",
    Math.abs(s2.raktLatt.balans - s2.raktDjup.balans) < 1e-6 &&
    s2.raktLatt.gang !== "halt",
    `lätt ${nf(s2.raktLatt.balans)} mot djup ${nf(s2.raktDjup.balans)} i ` +
    `${s2.raktLatt.gang} — samma balans, medan samma två sitsar i volten ovan ` +
    `skiljde ${nf(s2.djup.balans - s2.latt.balans)}`);
}

/* Och att nollställningen verkligen är inkopplad där ritten börjar.
   Provet ovan anropar ridNollstallHjalp() själv och kan därför inte se
   om produktionen glömmer den; det här läser funktionskroppen i den
   körande sidan i stället. Ett grovt prov, men det pinnar just den
   kopplingen — och kopplingen var precis vad som saknades. */
{
  const kopplad = await page.evaluate(() =>
    typeof avslutaSkotsel === "function"
    && /ridNollstallHjalp/.test(avslutaSkotsel.toString()));
  prova("nollställningen är inkopplad där ritten börjar (avslutaSkotsel)",
    kopplad, kopplad ? "avslutaSkotsel anropar ridNollstallHjalp()"
      : "avslutaSkotsel saknar anropet — filtret bär med sig förra passet");
}

/* 3c. NEUTRALLÄGET FINNS PÅ TVÅ STÄLLEN och måste vara samma tal.

   Modellen sår sitt cue-fönster med K.SKANKEL_NEUTRAL/TYGEL/SITS;
   spelet sätter hjälpen ur ridAvsiktTillHjalp(). Modellen kan inte läsa
   spelets inputlager, så kopplingen är ett antagande — och ett antagande
   som glider isär gör exakt det som 3b just beskrev: neutral hjälp läses
   som en impuls, eller en verklig impuls läses som neutral. */
const neutral = await page.evaluate(() => {
  RIDIN.skankel = 0; RIDIN.tygel = 0; RIDIN.sits = 0; RIDIN.styr = 0;
  ridAvsiktTillHjalp();
  const mitt = { skankel: IN.kan.skankel.mal, tygel: IN.kan.tygel.mal, sits: IN.kan.sits.mal };
  RIDIN.tygel = 1; RIDIN.sits = 1; ridAvsiktTillHjalp();
  const tak = { tygel: IN.kan.tygel.mal, sits: IN.kan.sits.mal };
  RIDIN.tygel = 0; RIDIN.sits = 0; ridAvsiktTillHjalp();
  return { spel: mitt, tak,
    modell: { skankel: K.SKANKEL_NEUTRAL, tygel: K.TYGEL_NEUTRAL, sits: K.SITS_NEUTRAL },
    modellTak: { tygel: K.TYGEL_MAX, sits: K.SITS_MAX } };
});
{
  const d = k => Math.abs(neutral.spel[k] - neutral.modell[k]);
  prova("neutralläget är samma tal i modellen och i spelets inputlager",
    d("skankel") < 1e-9 && d("tygel") < 1e-9 && d("sits") < 1e-9,
    `skänkel ${neutral.spel.skankel} = ${neutral.modell.skankel}, ` +
    `tygel ${neutral.spel.tygel} = ${neutral.modell.tygel}, ` +
    `sits ${neutral.spel.sits} = ${neutral.modell.sits}`);
  /* Och taket. Paradens bestämdhet mäts mot det ryttaren FAKTISKT kan
     lägga på; räknas den mot 1,0 går den aldrig att be om helt. */
  const t = k => Math.abs(neutral.tak[k] - neutral.modellTak[k]);
  prova("hjälpens tak är samma tal i modellen och i spelets inputlager",
    t("tygel") < 1e-9 && t("sits") < 1e-9,
    `tygel ${neutral.tak.tygel} = ${neutral.modellTak.tygel}, ` +
    `sits ${neutral.tak.sits} = ${neutral.modellTak.sits}`);
}

/* 4. ÖVERGÅNGSKONTRAKTET dömer rätt. */
const kontrakt = await page.evaluate(() => ({
  grann: ridLagligtByte("skritt", "trav"),
  stanna: ridLagligtByte("galopp", "halt"),
  hopp: ridLagligtByte("halt", "galopp"),
  upp2: ridLagligtByte("skritt", "galopp"),
}));
prova("övergångskontraktet: grannbyten och stopp lagliga, hopp uppåt inte",
  kontrakt.grann && kontrakt.stanna && !kontrakt.hopp && !kontrakt.upp2,
  JSON.stringify(kontrakt));

/* 5. TELEMETRIN har de fält G02-B/C ska bedöma på, och härledda fält är märkta. */
const tm = await page.evaluate(() => {
  const h = { kanslighet: 0.5, framatbjudning: 0.6, forlatande: 0.6, tyngd: 0.4, skygghet: 0.2, flaggor: {} };
  const s = nyState(0.7, 0.5, 0.8);
  const ctx = { svangradie: 1000, underlag: 0.92, stallro: 0.9, utomhus: false, fard: {}, avdrift: { glid: 0, ryck: 0, tröghet: 1 } };
  const aids = { skankel: 0.78, tygel: 0.34, sits: 0.2, styrning: 0.45 };
  for (let i = 0; i < 600; i++) stepRide(s, aids, h, ctx, 1 / 60);
  ridSittUpp("test", "ridhus"); ridFoljGangart(s.gangart);
  const t = ridTelemetri(s, aids, { kappa: 0.1, fas: 0.25, onskadFart: 3.2 });
  t._modell = { balans: s.balans, fokus: s.fokus, energi: s.energi };
  return t;
});
const tmRide = tm._modell;
const kravda = ["uppsutten", "gangart", "fart", "onskadFart", "kurvatur", "svangradie",
  "vridhastighet", "rytm", "spanning", "balans", "fokus", "hjalper"];
const saknas = kravda.filter(k => tm[k] === undefined);
prova("telemetrin exponerar gångart, fart/önskad fart, kurvatur, rytm, balans, fokus och hjälper",
  saknas.length === 0, saknas.length ? "saknas: " + saknas.join(", ") : `gångart ${tm.gangart}, fart ${tm.fart.toFixed(2)}, radie ${tm.svangradie.toFixed(1)} m`);
prova("telemetrin: vridhastighet = kurvatur × tempo (Gate 01:s formulering)",
  Math.abs(tm.vridhastighet - 0.1 * tm.fart) < 1e-9, `${tm.vridhastighet.toFixed(3)} rad/s`);
/* G02-B punkt 2 gav balans och fokus riktiga källor i modellen, och la
   till energi. Listan över härledda fält är därför TOM — och kravet är
   nu det omvända: den ska stämma med verkligheten åt båda hållen. Ett
   fält som räknas fram ur andra publicerade fält ska stå i listan, och
   ett som har egen källa ska inte stå där.

   Provet kontrollerar därför att de tre svarsfälten finns, att de INTE
   är märkta som härledda, och att de faktiskt kommer ur modellens
   tillstånd och inte ur telemetrins egen aritmetik: telemetrin läses två
   gånger med samma hjälper men olika modelltillstånd, och svaren ska
   följa tillståndet. */
prova("balans, fokus och energi är mätta ur modellen, inte härledda i telemetrin",
  Array.isArray(tm._harledda) && tm._harledda.length === 0 &&
  tm.balans !== undefined && tm.fokus !== undefined && tm.energi !== undefined &&
  tm.balans === tmRide.balans && tm.fokus === tmRide.fokus && tm.energi === tmRide.energi,
  `härledda ${JSON.stringify(tm._harledda)} · balans ${tm.balans.toFixed(3)}, ` +
  `fokus ${tm.fokus.toFixed(3)}, energi ${tm.energi.toFixed(3)} — samma tal som i modellen`);

/* 6. UPPSITTNING/AVSITTNING som riktigt tillstånd. */
const mount = await page.evaluate(() => { ridSittUpp("bandit", "ridhus");
  const a = { ...RID_TILLSTAND }; ridSittAv(); return { a, b: { ...RID_TILLSTAND } }; });
prova("uppsittning/avsittning är ett tillstånd, inte bara en scen",
  mount.a.uppsutten === true && mount.a.hast === "bandit" && mount.b.uppsutten === false,
  `upp: ${mount.a.uppsutten}/${mount.a.hast} → av: ${mount.b.uppsutten}`);

/* 7. LIVE I SPELET: kopplingen ska vara verklig, inte ett bibliotek ingen
   anropar. Startar en riktig ritt och läser tillstånd + telemetri ur den
   körande loopen. */
const live = await page.evaluate(async () => {
  /* Sätt uppsutten FÖRST, annars kan avsittningssteget aldrig bli rött:
     ett tillstånd som redan är false bevisar inget om startaVandring(). */
  ridSittUpp("bandit", "ridhus");
  const forevandring = RID_TILLSTAND.uppsutten;           // ska vara true
  SPAR.pass = 1;                     // återvändande: på pass 0 tar First Ride över (P1b)
  startaVandring();
  await new Promise(r => setTimeout(r, 400));
  const eftervandring = RID_TILLSTAND.uppsutten;          // ska vara false
  /* Förutsättningarna som skötselflödet normalt sätter innan man rider:
     vald häst och ett RideModel-tillstånd. Det som TESTAS är att den
     körande ridloopen följer gångarten och fyller G.telemetri. */
  G.hastId = G.hastId || Object.keys(HORSES)[0];
  /* Uppsittningen prövas mot förberedelsen (Roblox provaUppsittning,
     P1a). Hästen görs i ordning genom spelets riktiga väg — «Rida nu» —
     i stället för att grinden kringgås med handsatt tillstånd. */
  /* Ett pass där hästen inte har något fynd — annars stannar «Rida nu»
     helt riktigt vid välfärdsfrågan och ingen uppsittning ska ske. */
  if (typeof Forb !== "undefined") {
    let p = 1; while (Forb.fyndFor(G.hastId, p + 1)) p++;
    SPAR.pass = p; sattAktivHast(G.hastId);
  }
  if (typeof stegkortRidaNu === "function") stegkortRidaNu();
  G.hastPlats = "box";
  G.ride = nyState(G.dagsform, 0.5, G.sadellage);
  sittUpp("ridhus");
  await new Promise(r => setTimeout(r, 1200));
  return { forevandring, eftervandring, uppsutten: RID_TILLSTAND.uppsutten, hast: RID_TILLSTAND.hast,
    telemetri: G.telemetri ? { gangart: G.telemetri.gangart, fart: G.telemetri.fart,
      harledda: G.telemetri._harledda, harHjalper: !!G.telemetri.hjalper } : null };
});
prova("live i spelet: vandring ⇒ avsutten, uppsittning ⇒ uppsutten med häst",
  live.forevandring === true && live.eftervandring === false && live.uppsutten === true && !!live.hast,
  `före ${live.forevandring} → vandring ${live.eftervandring} → ritt ${live.uppsutten}/${live.hast}`);
prova("live i spelet: G.telemetri fylls av den körande ridloopen",
  !!live.telemetri && typeof live.telemetri.fart === "number" && live.telemetri.harHjalper,
  live.telemetri ? `gångart ${live.telemetri.gangart}, fart ${live.telemetri.fart.toFixed(2)}, härledda ${JSON.stringify(live.telemetri.harledda)}` : "G.telemetri saknas");

/* 7a. KANONEN ÄR EN, OCH DET GÅR INTE ATT BYTA FYSIK I EN BYGGD SIDA.
   PO-beslutet 2026-09-05 gjorde A till kanon och mergevillkoret i
   docs/G02-A-AB-BESLUTSUNDERLAG.md sa att review-lagret skulle bort.
   Fallet bevakar båda halvorna: värdena är Gate 01:s, OCH switchen är
   verkligen borta — annars kunde en dold alternativ fysik följa med. */
const kanon = await page.evaluate(() => ({
  namn: (typeof ridKanon === "function") ? ridKanon().namn : null,
  kappa: (typeof ridKanon === "function") ? ridKanon().KAPPA_MAX : null,
  galoppSvang: (typeof ridKanon === "function") ? ridKanon().GANGSVANG.galopp : null,
  galoppMax: Gait.G.galopp.max,
  cykelTrav: Gait.steglangd("hast", "trav", 0.5, 0.15),
  switchKvar: typeof ridSattAB !== "undefined" || typeof RID_AB !== "undefined"
    || typeof ridAB !== "undefined",
}));
prova("styrkanonen är Gate 01:s värden, som en enda uppsättning",
  kanon.kappa === 0.42 && kanon.galoppSvang === 0.52 && kanon.galoppMax === 8.00,
  `${kanon.namn}: κ-tak ${kanon.kappa}, galoppsväng ${kanon.galoppSvang}, galoppband ${kanon.galoppMax}, cykel trav ${kanon.cykelTrav.toFixed(2)} m`);
prova("A/B-switchen är borta ur den byggda sidan (mergevillkoret)",
  kanon.switchKvar === false,
  kanon.switchKvar ? "ridAB/ridSattAB/RID_AB finns kvar — dold alternativ fysik" : "varken ridAB, ridSattAB eller RID_AB finns");

/* 7b. ORDNINGEN: tillståndet ska stå INNAN lektionen startar.
   Senior review av #86, blocker C. Startar lektionen först finns ett
   första-bildrutefönster där den körande ridloopen kan läsa uppsutten=false
   och rapportera en avsutten ryttare mitt i en ritt. Testet spionerar på
   startaLektion och läser tillståndet i det ögonblick den anropas — inte
   efteråt, då hade båda ordningarna sett likadana ut. */
const ordning = await page.evaluate(() => {
  ridSittAv();
  G.hastId = G.hastId || Object.keys(HORSES)[0];
  G.hastPlats = "box";
  G.ride = nyState(G.dagsform, 0.5, G.sadellage);
  const original = window.startaLektion;
  let uppsuttenVidStart = null, hastVidStart = null;
  window.startaLektion = function (...a) {
    uppsuttenVidStart = RID_TILLSTAND.uppsutten;
    hastVidStart = RID_TILLSTAND.hast;
    return original.apply(this, a);
  };
  try { sittUpp("ridhus"); } finally { window.startaLektion = original; }
  return { uppsuttenVidStart, hastVidStart };
});
prova("uppsittningen är etablerad INNAN lektionen startar (inget första-bildrutefönster)",
  ordning.uppsuttenVidStart === true && !!ordning.hastVidStart,
  `vid startaLektion: uppsutten ${ordning.uppsuttenVidStart}, häst ${ordning.hastVidStart}`);

/* 8. VOLTEN — Gate 01:s styrutslag mätt som en RIKTIG BANA, inte som en
   formel. Testet håller ett fast styrutslag och samplar hästens verkliga
   läge (G.px/G.py) ur den körande ridloopen, precis som en ryttare rider
   en volt. Cirkeln anpassas sedan minsta-kvadrat till punkterna.

   Poängen är att stänga hålet #81 blottade: en formel som stämmer bevisar
   inte att banan blir den. Här mäts banan. */

/* Minsta-kvadrat-cirkel (Kåsa): linjär i (a, b, c) för x² + y² + ax + by + c = 0. */
function cirkel(p) {
  let Sx = 0, Sy = 0, Sxx = 0, Syy = 0, Sxy = 0, Sz = 0, Szx = 0, Szy = 0;
  for (const [x, y] of p) {
    const z = x * x + y * y;
    Sx += x; Sy += y; Sxx += x * x; Syy += y * y; Sxy += x * y; Sz += z; Szx += z * x; Szy += z * y;
  }
  const n = p.length;
  const M = [[Sxx, Sxy, Sx], [Sxy, Syy, Sy], [Sx, Sy, n]];
  const v = [-Szx, -Szy, -Sz];
  for (let i = 0; i < 3; i++) {                       // Gauss med pivotering
    let bast = i;
    for (let k = i + 1; k < 3; k++) if (Math.abs(M[k][i]) > Math.abs(M[bast][i])) bast = k;
    [M[i], M[bast]] = [M[bast], M[i]]; [v[i], v[bast]] = [v[bast], v[i]];
    for (let k = i + 1; k < 3; k++) {
      const f = M[k][i] / M[i][i];
      for (let j = i; j < 3; j++) M[k][j] -= f * M[i][j];
      v[k] -= f * v[i];
    }
  }
  const x3 = v[2] / M[2][2];
  const x2 = (v[1] - M[1][2] * x3) / M[1][1];
  const x1 = (v[0] - M[0][1] * x2 - M[0][2] * x3) / M[0][0];
  const cx = -x1 / 2, cy = -x2 / 2;
  const r = Math.sqrt(cx * cx + cy * cy - x3);
  let max = 0;
  for (const [x, y] of p) max = Math.max(max, Math.abs(Math.hypot(x - cx, y - cy) - r));
  return { cx, cy, r, max };
}

/* Rider en volt med givet styrutslag och skänkel. Lägger volten
   koncentriskt med ridhuset innan mätningen — under uppläggningen driver
   ekipaget iväg, och en volt som inte ligger mitt i banan tar i sargen.
   Sargen är kvar och gör fortfarande sitt; testet ser bara till att volten
   får plats. Punkter närmare sargen än `marginal` lämnas utanför
   anpassningen, så att det som mäts är styrningen och inte sargglidningen. */
async function ridVolt(styrutslag, skankel, marginal) {
  return await page.evaluate(async ([styrutslag, skankel, marginal]) => {
    G.hastId = G.hastId || Object.keys(HORSES)[0];
    G.hastPlats = "box";
    G.ride = nyState(G.dagsform, 0.5, G.sadellage);
    G.npcs = [];                                   // volten mäter styrning, inte trängsel
    G.px = 10; G.py = 30; G.rikt = 0; G.kappa = 0; G._fastDt = 0;
    /* ridVolt saknade den här, till skillnad från varenda annan
       ride-hjälpare i filen (nyRitt m.fl.): utan den ärver provet
       IN.kan-glidningens (skänkel/tygel/sits/styrning) kvardröjande
       värde från FÖREGÅENDE test i filen, och den resan — inte det
       konstanta utslaget provet själv sätter — kan läsas som en
       framåtimpuls. Uppmätt: samma ridVolt-anrop gav helt olika κ och
       en ridd bana som inte alls var en cirkel beroende på vilket test
       som råkade köras precis innan. */
    ridNollstallHjalp();
    const h = HORSES[G.hastId];
    const dt = 1 / 60;                             // fast dt: mätningen ska inte bero på SwiftShader
    const satt = () => { RIDIN.skankel = skankel; RIDIN.styr = styrutslag; RIDIN.tygel = 0; RIDIN.sits = 0.5; };
    /* En genuin impuls krävs för att be om nästa gångart (cue-systemet i
       stepRide, src/model.js) — ett konstant, hållet utslag registrerar
       ALDRIG som en ny begäran, hur högt det än ligger (se #273/G02-B:
       "varje framåtdrivande IMPULS ber om nästa gångart"). Provet bad
       därför aldrig uttryckligen om en gångart här, utan höll bara den
       nyanserande, delvisa skänkeln `skankel` hela tiden.
       Historiskt "fungerade" provet ändå, men bara av misstag: innan D2
       (ridmekanik-grind 0.2) glömde "halt" aldrig riktigt bort sig —
       spänning/framåtbjudning läckte in ett litet men stadigt mål även i
       halt, och den läckan var vad som höll ekipaget i rörelse. Nu när
       D2 är rättat (halt betyder verkligen noll, inget läckage) står hon
       stilla för evigt utan en riktig begäran, och provet mätte en
       cirkel genom en handfull identiska, stillastående punkter.
       Rättelsen är att be på riktigt, precis som en spelare trycker W
       två gånger (halt→skritt→trav), innan den hållna nyansen tar över
       för resten av uppläggningen. */
    const impuls = () => { RIDIN.skankel = 1; RIDIN.styr = styrutslag; RIDIN.tygel = 0; RIDIN.sits = 0.5; };
    for (let i = 0; i < 60 * 0.5; i++) { impuls(); stegaRitt(dt); }
    for (let i = 0; i < 60 * 0.3; i++) { satt(); stegaRitt(dt); }
    for (let i = 0; i < 60 * 0.5; i++) { impuls(); stegaRitt(dt); }

    /* Upp i gångart och låt kurvaturen lägga sig — den tar tag med
       tidskonstant 0,13 s, så en tidig sampling mäter uppläggningen. */
    for (let i = 0; i < 60 * 12; i++) { satt(); stegaRitt(dt); }
    const gangart = G.ride.gangart, tempo = G.ride.tempo, kappa = G.kappa;

    /* Medelpunkten ligger r åt sidan om kursen; G.rikt -= κ·v·dt vrider
       medurs i det här koordinatsystemet. Prova båda tecknen och behåll
       det som ger en medelpunkt mitt i banan. */
    const r = 1 / Math.abs(kappa);
    for (const sida of [1, -1]) {
      const px = 10 - sida * r * Math.sin(G.rikt), py = 30 + sida * r * Math.cos(G.rikt);
      const cx = px + r * Math.sin(G.rikt) * sida, cy = py - r * Math.cos(G.rikt) * sida;
      if (Math.abs(cx - 10) < 0.01 && Math.abs(cy - 30) < 0.01) { G.px = px; G.py = py; break; }
    }

    const alla = [], fria = [];
    for (let i = 0; i < 60 * 24; i++) {
      satt(); stegaRitt(dt);
      if (i % 6) continue;
      alla.push([G.px, G.py]);
      if (G.px > 0.8 + marginal && G.px < 19.2 - marginal
        && G.py > 0.8 + marginal && G.py < 59.2 - marginal) fria.push([G.px, G.py]);
    }
    return { gangart, tempo, kappa, alla, fria,
      kanslighet: h.kanslighet, styrning: G.aids.styrning };
  }, [styrutslag, skankel, marginal]);
}

/* 8a. CIRKELLAGEN, mätt där volten har gott om plats. Full styrning i trav
   ger en liten volt som ryms i ridhuset med marginal, så det som mäts är
   ren styrning. */
{
  const v = await ridVolt(1.0, 0.35, 0.3);
  const c = cirkel(v.fria);
  const vantad = 1 / Math.abs(v.kappa);
  prova("volten: full styrning ger en verklig cirkelbana, inte en ungefärlig båge",
    v.fria.length > 100 && c.max < 0.10,
    `diameter ${(2 * c.r).toFixed(2)} m, största avvikelse ${(c.max * 100).toFixed(1)} cm (${v.fria.length} punkter, ${v.gangart} ${v.tempo.toFixed(2)} m/s)`);
  prova("volten: den RIDNA radien är 1/kurvatur — Gate 01:s formulering, mätt på banan",
    Math.abs(c.r - vantad) / vantad < 0.03,
    `ridd ${c.r.toFixed(2)} m mot 1/κ = ${vantad.toFixed(2)} m (κ ${Math.abs(v.kappa).toFixed(4)} 1/m)`);
}

/* 8b. 0,45 STYRUTSLAG — det utslag Gate 01 mätte. Volten blir här nära
   banans bredd, så bara den del av bågen som går fri från sargen används
   till anpassningen.

   Kommentaren här sa förut att volten "inte ryms" i en 18,4 m bred hall.
   Den siffran var en följd av att väggmarginalen stod som 0,8 m i stället
   för hästens halvbredd, inte ett mått på banan — se RID_KANON.
   HAST_HALVBREDD och 20 m-voltprovet längre ned. */
{
  const v = await ridVolt(0.45, 0.35, 0.6);
  const c = cirkel(v.fria);
  const vantad = 1 / Math.abs(v.kappa);
  const gv = { halt: 1.00, skritt: 1.00, trav: 0.82, galopp: 0.52 }[v.gangart] || 1.00;
  const tak = 0.42 * gv * (0.78 + 0.44 * Math.min(Math.max(v.kanslighet, 0), 1));

  prova("volten vid 0,45 styrutslag: fri båge följer samma cirkellag",
    v.fria.length > 40 && Math.abs(c.r - vantad) / vantad < 0.05,
    `ridd ${c.r.toFixed(2)} m mot 1/κ = ${vantad.toFixed(2)} m — diameter ${(2 * vantad).toFixed(1)} m på en 20 m bred bana (${v.fria.length} fria av ${v.alla.length} punkter)`);

  /* Kurvaturtaket är samma siffror som Roblox turn-faktorer. Att räkna om
     det här är ingen dubblering utan en OBEROENDE kontroll: går taket isär
     från den ridna banan har styrningen slutat följa sin egen design. */
  prova("volten: kurvaturen är styrutslaget × gångartens tak, inte något annat",
    Math.abs(Math.abs(v.kappa) - v.styrning * tak) < 5e-3,
    `κ ${Math.abs(v.kappa).toFixed(4)} ≈ ${v.styrning.toFixed(3)} × ${tak.toFixed(4)} = ${(v.styrning * tak).toFixed(4)} 1/m (${v.gangart})`);
}

/* ── DEN VERTIKALA SLICEN (PO 2026-09-05) ──────────────────────────
   Hela kedjan i EN körning, som en lektion: sitt upp → halt → skritt →
   trav → galopp → övergångar → volt → bromsa → halt → sitt av.

   Poängen är inte att varje del fungerar var för sig — det provas ovan —
   utan att de fungerar EFTER VARANDRA, med samma häst och samma
   tillstånd. Det är där en modell brukar spricka: tillstånd som bara
   stämmer när provet börjar om.

   Övergångstiderna redovisas som mätvärden, inte som krav. Vad som är en
   MJUK övergång är game feel och avgörs av Tobias, inte av ett tal jag
   hittar på. Det som grindas är att kedjan går att rida igenom och att
   ingen gångart hoppas över. */
/* 8d. STYRNINGENS KARAKTÄR PER GÅNGART — G02-A.1 P4, genom inputlagret.

   Mätvärdena bor i tools/styrkansla.mjs; kraven bor här. Två egenskaper
   som är lätta att förlora och svåra att upptäcka:

   1. Galoppen ska lägga sig i bågen TRÖGARE än skritten. Det är
      SVANGTAU, och det är halva skillnaden mellan gångarterna i
      styrningen — den andra halvan, hur snävt de alls kan svänga, är
      GANGSVANG och provas i volten ovan. Roblox har samma prov i
      movement.spec; utan det här kan webbens sida kopplas ur medan
      paritetsspecen fortsätter jämföra två tabeller som stämmer.

   2. Kurvaturen ska SÄTTA SIG, inte skjuta över. En båge som svänger
      förbi sitt mål och tillbaka känns som en bil som fiskar.

   Mätt i den byggda sidan, genom RIDIN och stegaRitt — samma väg som
   ett tangenttryck. */
const styr = await page.evaluate(() => {
  G.hastId = G.hastId || Object.keys(HORSES)[0];
  G.hastPlats = "box"; G.npcs = [];
  const dt = 1 / 60;
  /* Upp i gångart med samma tryck som en spelare ger, sedan fullt
     styrutslag från rakt. Mäter tiden till 90 % av slutkurvaturen och
     hur mycket kurvaturen någonsin skjuter förbi den. */
  const bage = (tryck) => {
    G.ride = nyState(G.dagsform, 0.5, G.sadellage);
    G.px = 10; G.py = 30; G.rikt = 0; G.kappa = 0; G._fastDt = 0;
    if (typeof ridNollstallHjalp === "function") ridNollstallHjalp();
    const kor = (sk, st, sek) => { for (let i = 0; i < sek * 60; i++) {
      RIDIN.skankel = sk; RIDIN.styr = st; RIDIN.tygel = 0; RIDIN.sits = 0;
      stegaRitt(dt); } };
    for (let n = 0; n < tryck; n++) { kor(1, 0, 1.5); kor(0, 0, 1.0); }
    kor(0, 0, 2);                                  // rakt, låt kurvaturen dö
    const spar = [];
    for (let i = 0; i < 60 * 5; i++) {
      RIDIN.skankel = 0; RIDIN.styr = 1; RIDIN.tygel = 0; RIDIN.sits = 0;
      stegaRitt(dt); spar.push(Math.abs(G.kappa));
    }
    const slut = spar[spar.length - 1];
    let t90 = null;
    for (let i = 0; i < spar.length; i++) if (spar[i] >= 0.9 * slut) { t90 = i / 60; break; }
    const topp = Math.max(...spar);
    return { t90, slut, over: (topp - slut) / slut * 100, gangart: G.ride.gangart };
  };
  return { skritt: bage(1), galopp: bage(3) };
});
prova("styrningen: galoppen lägger sig i bågen trögare än skritten",
  styr.galopp.t90 > styr.skritt.t90 * 1.15
  && styr.skritt.gangart === "skritt" && styr.galopp.gangart === "galopp",
  `${styr.galopp.gangart} ${styr.galopp.t90.toFixed(3)} s (κ ${styr.galopp.slut.toFixed(3)}) ` +
  `mot ${styr.skritt.gangart} ${styr.skritt.t90.toFixed(3)} s (κ ${styr.skritt.slut.toFixed(3)})`);
prova("styrningen: kurvaturen sätter sig utan att skjuta över",
  styr.skritt.over < 1.0 && styr.galopp.over < 1.0,
  `överslag skritt ${styr.skritt.over.toFixed(2)} %, galopp ${styr.galopp.over.toFixed(2)} %`);

/* 8e. BÅGEN ÄNDRAS ALDRIG FORTARE ÄN HÄSTEN LÄGGER SIG I EN.

   Det här är G02-A.1 P4:s egentliga krav, och det är självrefererande —
   inget tal ur luften. Kurvaturens ändringstakt vid ett RIKTNINGSBYTE
   jämförs med samma takt vid den hårdaste INSVÄNGNINGEN från rakt.
   Bytet får inte vara snabbare, för det är fysiskt samma rörelse: att
   lägga en båge i kroppen.

   Uppmätt före taket infördes: 1,43 gånger snabbare (skritt 1,75 mot
   1,23 1/(m·s)). Det är rycket man känner som skating.

   Marginalen 1,15 är taket självt: KAPPA_RAT_TID är satt med 7–25 %
   luft åt båda håll så att en vanlig insvängning aldrig bromsas.

   Dessutom att bytet passerar RAKT — byter kurvaturen tecken utan att
   vara nära noll har hästen vikt sig i stället för att svänga. */
const byte = await page.evaluate(() => {
  const dt = 1 / 60;
  const nyRitt = () => { G.ride = nyState(G.dagsform, 0.5, G.sadellage);
    G.px = 10; G.py = 30; G.rikt = 0; G.kappa = 0; G._fastDt = 0;
    if (typeof ridNollstallHjalp === "function") ridNollstallHjalp(); };
  const kor = (sk, st, sek, ut) => { for (let i = 0; i < sek * 60; i++) {
    RIDIN.skankel = sk; RIDIN.styr = st; RIDIN.tygel = 0; RIDIN.sits = 0;
    stegaRitt(dt); if (ut) ut.push(G.kappa); } };
  const takt = spar => { let m = 0;
    for (let i = 1; i < spar.length; i++) m = Math.max(m, Math.abs(spar[i] - spar[i - 1]) / dt);
    return m; };

  /* Hårdaste insvängningen från rakt: fullt utslag, ingen tidigare båge. */
  nyRitt(); kor(1, 0, 1.5); kor(0, 0, 1.0); kor(0, 0, 2);
  const in_ = []; kor(0, 1, 4, in_);

  /* Riktningsbytet: etablerad full vänster, sedan fullt höger. */
  nyRitt(); kor(1, 0, 1.5); kor(0, 0, 1.0);
  kor(0, -1, 4);
  const fore = G.kappa, spar = [];
  kor(0, 1, 4, spar);
  return { fore, efter: G.kappa, taktIn: takt(in_), taktByte: takt(spar),
    nara: spar.filter(k => Math.abs(k) < 0.02).length };
});
prova("styrningen: bågen ändras aldrig fortare vid ett byte än vid en insvängning",
  byte.taktByte <= byte.taktIn * 1.15,
  `byte ${byte.taktByte.toFixed(3)} mot insvängning ${byte.taktIn.toFixed(3)} 1/(m·s) ` +
  `= ${(byte.taktByte / byte.taktIn).toFixed(2)}×`);
prova("styrningen: riktningsbytet passerar rakt i stället för att hoppa över",
  byte.fore * byte.efter < 0 && byte.nara >= 1,
  `κ ${byte.fore.toFixed(3)} → ${byte.efter.toFixed(3)}, ` +
  `${byte.nara} bildrutor inom ±0,02 av rakt`);

/* 8f. PARADEN — G02-A.1 P5, genom inputlagret.

   Uppmätt före: en normal parad (tygel 0,65) och en mycket stark
   (0,95 + full sits) stannade från galopp på 2,58 mot 2,57 s med samma
   toppinbromsning 5,1 m/s². Hjälpens styrka ändrade alltså ingenting,
   och varje halt var en nödbromsning. Arbetsordern säger raka motsatsen:
   halten får se ut som en nödbromsning bara när ryttaren ber bestämt.

   Provet rider upp i galopp och parerar ned på två sätt, med samma häst
   och samma startläge. Kravet är att den bestämda paraden bromsar
   HÅRDARE — inte hur mycket, för hur hårt som känns rätt är game feel
   och Tobias sak. Dessutom: ingen krypning efter halt, och ingen
   gångart som studsar tillbaka. */
const parad = await page.evaluate(() => {
  const dt = 1 / 60;
  const kor = (o, sek, ut) => { for (let i = 0; i < sek * 60; i++) {
    RIDIN.skankel = o.skankel ?? 0; RIDIN.tygel = o.tygel ?? 0;
    RIDIN.sits = o.sits ?? 0; RIDIN.styr = 0;
    stegaRitt(dt); if (ut) ut(); } };
  const stopp = (aid) => {
    G.ride = nyState(G.dagsform, 0.5, G.sadellage);
    G.px = 10; G.py = 30; G.rikt = 0; G.kappa = 0; G._fastDt = 0;
    if (typeof ridNollstallHjalp === "function") ridNollstallHjalp();
    for (let n = 0; n < 3; n++) { kor({ skankel: 1 }, 1.5); kor({}, 1.0); }
    const fran = G.ride.tempo;
    let t = 0, strack = 0, ret = 0, forra = G.ride.tempo, klar = null;
    kor(aid, 12, () => {
      strack += G.ride.tempo * dt; t += dt;
      ret = Math.max(ret, (forra - G.ride.tempo) / dt); forra = G.ride.tempo;
      if (klar === null && G.ride.tempo < 0.02 && G.ride.gangart === "halt") klar = t;
    });
    /* Och stå kvar: samma hjälp åtta sekunder till. */
    let kryp = 0, studs = false;
    kor(aid, 8, () => { kryp += Math.abs(G.ride.tempo) * dt;
      if (G.ride.gangart !== "halt") studs = true; });
    return { fran, tid: klar, strack, ret, kryp, studs, slut: G.ride.gangart };
  };
  /* Och längden på SJÄLVA förloppet, mätt tills modellen släpper det.
     Arbetsorderns kuvert för nedåtgående övergångar är 0,6–1,2 s, och
     P5 rör just den siffran — båda ändarna måste rymmas. */
  const forlopp = (aid) => {
    G.ride = nyState(G.dagsform, 0.5, G.sadellage);
    G.px = 10; G.py = 30; G.rikt = 0; G.kappa = 0; G._fastDt = 0;
    if (typeof ridNollstallHjalp === "function") ridNollstallHjalp();
    for (let n = 0; n < 3; n++) { kor({ skankel: 1 }, 1.5); kor({}, 1.0); }
    /* FÖRSTA förloppet, galopp→trav.

       "Mät tills _ov är tom" fungerar inte: paraden ger tre steg med
       0,9 s mellan sig och förloppen är nästan exakt så långa, så
       nästa börjar innan förra hunnit släppa och _ov är i praktiken
       aldrig tom under en parad. Uppmätt: fyra sekunder utan ett enda
       tomt mellanrum.

       Förloppets klocka (_ov.t) NOLLSTÄLLS däremot vid varje nytt
       steg. Toppvärdet strax före nollställningen ÄR längden.

       SISTA förloppet mäts, inte första. Hjälpen rampar in på 0,28 s
       och cue:n hinner falla innan tygeln är hemma, så paradens första
       steg är alltid mjukare än ryttaren bad om — även när hon drar
       fullt. Det är korrekt beteende, men det är inte den hjälp man
       ville mäta. */
    const toppar = [];
    let forra = -1;
    kor(aid, 5, () => {
      const nu = G.ride._ov ? G.ride._ov.t : -1;
      if (nu < forra && forra > 0) toppar.push(forra);
      forra = nu;
    });
    return toppar.length ? toppar[toppar.length - 1] : null;
  };
  /* Kuvertet måste hålla för HELA stallet, inte för en häst. Tyngden
     och trögheten skalar förloppets längd, så den lättaste och den
     tyngsta hästen ligger längst ut åt var sitt håll. */
  const ider = Object.keys(HORSES);
  const tung = ider.reduce((b, i) => HORSES[i].tyngd > HORSES[b].tyngd ? i : b, ider[0]);
  const latt = ider.reduce((b, i) => HORSES[i].tyngd < HORSES[b].tyngd ? i : b, ider[0]);
  const forHast = (id) => { G.hastId = id;
    return { mjuk: forlopp({ tygel: 0.60 }), bestamd: forlopp({ tygel: 1, sits: 1 }),
      tyngd: HORSES[id].tyngd, namn: HORSES[id].namn || id }; };
  const kuvert = { tung: forHast(tung), latt: forHast(latt) };
  G.hastId = ider[0];
  /* Lätt men hållande tygel mot full tygel och full sits. */
  return { mjuk: stopp({ tygel: 0.60 }), bestamd: stopp({ tygel: 1, sits: 1 }),
    kuvert, hast: G.hastId };
});
prova("paraden: en bestämd hjälp bromsar hårdare än en mjuk",
  parad.bestamd.ret > parad.mjuk.ret * 1.10
  && parad.mjuk.tid !== null && parad.bestamd.tid !== null,
  `topp ${parad.bestamd.ret.toFixed(2)} mot ${parad.mjuk.ret.toFixed(2)} m/s², ` +
  `halt på ${parad.bestamd.tid?.toFixed(2)} mot ${parad.mjuk.tid?.toFixed(2)} s, ` +
  `${parad.bestamd.strack.toFixed(2)} mot ${parad.mjuk.strack.toFixed(2)} m`);
{
  const rader = [parad.kuvert.tung, parad.kuvert.latt];
  const inne = v => v !== null && v >= 0.6 - 1e-9 && v <= 1.2 + 1e-9;
  prova("paraden: kuvertet 0,60–1,20 s håller för både tyngsta och lättaste hästen",
    rader.every(r => inne(r.mjuk) && inne(r.bestamd)),
    rader.map(r => `${r.namn} (tyngd ${r.tyngd.toFixed(2)}): ` +
      `mjuk ${r.mjuk?.toFixed(2)}, bestämd ${r.bestamd?.toFixed(2)} s`).join(" · "));
}
prova("paraden: ingen krypning och ingen gångart som studsar efter halt",
  parad.mjuk.kryp < 0.05 && parad.bestamd.kryp < 0.05
  && !parad.mjuk.studs && !parad.bestamd.studs
  && parad.mjuk.slut === "halt" && parad.bestamd.slut === "halt",
  `krypning ${parad.mjuk.kryp.toFixed(4)} / ${parad.bestamd.kryp.toFixed(4)} m på 8 s, ` +
  `studs ${parad.mjuk.studs || parad.bestamd.studs ? "JA" : "nej"}`);

/* 8g. KAMERA OCH KROPP — G02-A.1 P6.

   Arbetsordern är tydlig med ordningen: kameran tunas EFTER att
   rörelsen är rätt, och ingen visuell utjämning får dölja dålig fysik.
   Två saker provas därför, och de drar åt olika håll med flit.

   Att kameran ANDAS med gångarten: boomen längre, ögat högre och
   synfältet vidare ju snabbare hon går. Utan det ser galoppen ut precis
   som skritten, bara med marken rullande fortare förbi.

   Att den ändå inte SLÄPAR: kameran har en egen kurs som hinner ifatt
   hästens, och hinner den inte det går styrfelet inte att se — vilket
   är precis det arbetsordern förbjuder.

   Och att kroppens lutning kommer ur SIMULERINGEN och inte ur
   styrspaken: en häst som står still lutar inte hur mycket man än drar
   i tygeln. Lutningen är centripetalen κ·v², och v² är noll i halt. */
const kam = await page.evaluate(() => {
  const dt = 1 / 60;
  G.vy = "3d";
  const kor = (o, sek) => { for (let i = 0; i < sek * 60; i++) {
    RIDIN.skankel = o.skankel ?? 0; RIDIN.tygel = o.tygel ?? 0;
    RIDIN.sits = o.sits ?? 0; RIDIN.styr = o.styr ?? 0;
    stegaRitt(dt); s3Kamera(dt); } };
  const nyRitt = () => { G.ride = nyState(G.dagsform, 0.5, G.sadellage);
    G.px = 10; G.py = 30; G.rikt = 0; G.kappa = 0; G._fastDt = 0; G.npcs = [];
    S3.kam.satt = false; S3.kam.yaw = undefined;
    S3.kam.bak = undefined; S3.kam.fov = undefined;
    if (typeof ridNollstallHjalp === "function") ridNollstallHjalp(); };

  /* a) Läget per gångart, avläst när kameran hunnit sätta sig. */
  const lagen = {};
  for (const [namn, tryck] of [["halt", 0], ["skritt", 1], ["trav", 2], ["galopp", 3]]) {
    nyRitt();
    for (let n = 0; n < tryck; n++) { kor({ skankel: 1 }, 1.5); kor({}, 1.0); }
    kor({}, 3);
    lagen[namn] = { bak: S3.kam.bak, hojd: S3.kam.y, fov: S3.kam.fov,
      gangart: G.ride.gangart };
  }
  /* Kontraktet läses ur MODULEN, inte ur tal skrivna i provet. Sadelns
     synfält och ögats tillåtna glidning är kamerans egna konstanter; en
     ändring där ska synas som ett rött prov, inte tyst passera. */
  const kanon = { sadelFov: KAM_SADEL.FOV, takY: KAM_SADEL.TAK_Y,
    gangFov: { halt: KAM_GANG.halt.fov, galopp: KAM_GANG.galopp.fov } };

  /* b) Kamerans eftersläpning.

     Första versionen mätte "tid till 90 % av kursändringen". Det går
     inte: under en pågående sväng ÄNDRAS kursen hela tiden, så målet
     flyttar sig och kameran når det aldrig. Den mätningen sa 1,87 s och
     betydde ingenting.

     Det man känner är i stället det STÅENDE vinkelavståndet mitt i en
     sväng — hur långt bakom hästens kurs bilden ligger — och hur fort
     det stängs när man slutar svänga. Det förra är eftersläpningen,
     det senare att den inte fastnar. */
  const slap = {};
  for (const [namn, tryck] of [["skritt", 1], ["galopp", 3]]) {
    nyRitt();
    for (let n = 0; n < tryck; n++) { kor({ skankel: 1 }, 1.5); kor({}, 1.0); }
    kor({}, 2);
    kor({ styr: 1 }, 4);                     // etablerad sväng
    const diff = () => { let d = G.rikt - S3.kam.yaw;
      while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
    const staende = Math.abs(diff());
    /* Släpp styrningen. Två tider mäts, och skillnaden mellan dem är
       kamerans egen andel: när HÄSTEN är rak, och när KAMERAN har
       hunnit ifatt. Mäter man bara det senare mäter man mest hästens
       urläggning — galoppen tar 0,70 s på sig att räta ut sig, och det
       är inte kamerans fel. */
    let t = 0, rak = null, stangd = null;
    for (let i = 0; i < 60 * 3; i++) {
      RIDIN.skankel = 0; RIDIN.styr = 0; RIDIN.tygel = 0; RIDIN.sits = 0;
      stegaRitt(dt); s3Kamera(dt); t += dt;
      if (rak === null && Math.abs(G.kappa) < 0.02) rak = t;
      if (stangd === null && Math.abs(diff()) < 0.02) stangd = t;
    }
    slap[namn] = { staende, rak, stangd, egen: (stangd !== null && rak !== null) ? stangd - rak : null,
      gangart: G.ride.gangart };
  }

  /* c) Lutningen ur simuleringen: full styrning i HALT ska ge noll. */
  nyRitt(); kor({ styr: 1 }, 4);
  const lutHalt = G.banLut, gangHalt = G.ride.gangart;
  nyRitt();
  for (let n = 0; n < 3; n++) { kor({ skankel: 1 }, 1.5); kor({}, 1.0); }
  kor({ styr: 1 }, 4);
  const lutGalopp = G.banLut, gangGalopp = G.ride.gangart;

  return { lagen, kanon, slap, lutHalt, gangHalt, lutGalopp, gangGalopp };
});
{
  const L = kam.lagen;
  const K = kam.kanon;
  const stiger = (f) => L.halt[f] < L.skritt[f] && L.skritt[f] < L.trav[f] && L.trav[f] < L.galopp[f];
  const ratt = ["halt", "skritt", "trav", "galopp"].every(g => L[g].gangart === g);
  const gangar = ["halt", "skritt", "trav", "galopp"];
  const visa = gangar.map(g =>
    `${g} ${L[g].bak.toFixed(2)} m / ${L[g].hojd.toFixed(2)} m / ${L[g].fov.toFixed(3)} rad`).join(" · ");

  /* G02-E ändrade vad de här talen BETYDER. Före sadelkameran satt ögat
     på en bom bakom hästen, och då var det rätt att kräva att bom, höjd
     OCH synfält växte med gångarten — det var fartkänslan. Nu är ögat
     ryttarens, och en ryttare byter inte lins när hästen galopperar.
     Assertionen nedan är därför delad i tre, så att var och en säger vad
     den faktiskt mäter i stället för att ett enda krav bär tre kontrakt.

     Bomavståndet lever kvar och varierar fortfarande per gångart — det
     är den lånade feedbackvinkelns mått, inte sadelns. Det kravet står
     alltså orört. */
  prova("kameran: bomavståndet växer fortfarande med gångarten",
    ratt && stiger("bak"), visa);

  /* Sadelns synfält är ryttarens, alltså konstant. Talet läses ur
     KAM_SADEL.FOV och inte ur en siffra här — ändras kameran ska provet
     bli rött, inte tyst följa med. */
  prova("kameran: ryttarens synfält är konstant och lika med sadelkanonen",
    gangar.every(g => Math.abs(L[g].fov - K.sadelFov) < 1e-6),
    `sadelkanon ${K.sadelFov.toFixed(3)} rad · ${visa}`);

  /* Ögonhöjden är huvudets, inte en bom. Den får röra sig lite med
     takten men aldrig mer än modulens eget tak för hur långt ögat får
     glida från huvudet. */
  {
    const hojder = gangar.map(g => L[g].hojd);
    const spann = Math.max(...hojder) - Math.min(...hojder);
    prova("kameran: ryttarens ögonhöjd glider inte med gångarten",
      spann <= K.takY,
      `spann ${spann.toFixed(3)} m av tillåtna ${K.takY.toFixed(2)} m · ${visa}`);
  }

  /* KONTROLLMÄTNING. Utan den hade de tre kraven ovan kunnat bli gröna
     genom att gångartens fartkänsla försvunnit helt ur kameramodellen.
     Tabellen ska fortfarande DEKLARERA ett växande synfält — det är det
     bomvyn lånar ut när en feedbackvinkel begärs. Kravet skiljer alltså
     "sadeln använder det inte" från "det finns inte längre". */
  prova("kameran: gångartens synfältstillägg finns kvar i bomtabellen",
    K.gangFov.galopp > K.gangFov.halt,
    `halt +${K.gangFov.halt.toFixed(3)} → galopp +${K.gangFov.galopp.toFixed(3)} rad`);
}
{
  const g = ["skritt", "galopp"].map(n => kam.slap[n]);
  prova("kameran: hinner ifatt hästens kurs — utjämningen döljer inte styrningen",
    g.every(r => r.staende < 0.26 && r.egen !== null && r.egen < 0.30),
    ["skritt", "galopp"].map(n => { const r = kam.slap[n];
      return `${n}: ${(r.staende * 180 / Math.PI).toFixed(1)}° bakom mitt i svängen, ` +
        `hästen rak på ${r.rak?.toFixed(2)} s och kameran ifatt ${r.egen?.toFixed(2)} s senare`;
    }).join(" · "));
}
prova("kroppen: lutningen kommer ur farten, inte ur styrspaken",
  Math.abs(kam.lutHalt) < 1e-3 && Math.abs(kam.lutGalopp) > 0.02
  && kam.gangHalt === "halt" && kam.gangGalopp === "galopp",
  `full styrning i halt ger ${kam.lutHalt.toFixed(5)} rad, ` +
  `i galopp ${kam.lutGalopp.toFixed(4)} rad`);

/* 8h. ÖVERGÅNGSTIDERNA MOT KANON — senior review 2026-09-05.

   Roblox körde tidigare linjär approach() mot den nya gångartens norm
   medan webben körde en mjukstegskurva över en bestämd längd. Tabellerna
   hade paritet men känslan hade det inte: ett byte tog olika lång tid
   och hade olika form på de två ytorna.

   Nu kör båda samma kurva över samma längd, och BÅDA klockar den.
   Roblox har samma prov i movement.spec med samma tolerans, ±0,08 s,
   mätt på en neutral häst. Talen ska alltså stå bredvid varandra i
   reviewen utan omräkning.

   Mätt i modellen och inte genom inputlagret: rampen där lägger till sin
   egen fördröjning innan cue:n faller, och den fördröjningen hör inte
   till förloppets längd. Roblox-provet mäter på samma nivå. */
const overgang = await page.evaluate(() => {
  const h = { kanslighet: 0.5, framatbjudning: 0.6, forlatande: 0.6, tyngd: 0.40,
    skygghet: 0.2, flaggor: {} };
  const ctx = { svangradie: 1000, underlag: 0.92, stallro: 0.9, utomhus: false,
    fard: {}, avdrift: { glid: 0, ryck: 0, "tröghet": 1 } };
  const dt = 1 / 240;
  const A = o => ({ skankel: 0, tygel: 0, sits: 0, styrning: 0,
    spo: false, lattridning: false, diagonal: 0, ...o });
  const NEUTRAL = { skankel: 0.42, tygel: 0.34, sits: 0.20 };
  const klocka = (tryck, ned) => {
    const s = nyState(0.7, 0.5, 0.8);
    const kor = (aid, sek) => { for (let i = 0; i < sek / dt; i++) stepRide(s, A(aid), h, ctx, dt); };
    for (let n = 0; n < tryck; n++) {
      kor({ ...NEUTRAL, skankel: 0.66 }, 2.0);
      kor(NEUTRAL, 1.2);
    }
    /* Cue:n, och sedan klockan över FÖRLOPPET.
       Klockan startar när förloppet startar, inte när hjälpen ges.
       G02-B punkt 2 la in hästens svarstid mellan de två, och den hör
       inte till förloppets längd — den mäts för sig i svarsprovet
       nedan. Roblox-provet klockar samma sträcka: Roblox har ingen
       svarstid ännu, så där sammanfaller de två. Blandades de ihop
       skulle det här provet mäta två saker och kunna bli grönt av att
       den ena växer medan den andra krymper. */
    const aid = ned ? { skankel: 0.05, tygel: 0.80, sits: 0.85 } : { ...NEUTRAL, skankel: 0.66 };
    let t = null, sett = null, vantan = 0;
    for (let i = 0; i < 4.0 / dt; i++) {
      stepRide(s, A(aid), h, ctx, dt);
      if (s._ov) { if (t === null) t = 0; sett = s._ov.langd; t += dt; }
      else if (t === null) vantan += dt;
      else return { t, langd: sett, vantan };
    }
    return { t: null, langd: sett, vantan };
  };
  return { hs: klocka(0, false), st: klocka(1, false),
    tg: klocka(2, false), ned: klocka(3, true),
    kanon: { hs: K.OVERGANG.upp.skritt, st: K.OVERGANG.upp.trav,
      tg: K.OVERGANG.upp.galopp, ned: K.OVERGANG.nerHart } };
});
{
  const rader = [["halt→skritt", "hs"], ["skritt→trav", "st"],
    ["trav→galopp", "tg"], ["galopp→trav (bestämt)", "ned"]];
  let varst = 0;
  const text = rader.map(([namn, k]) => {
    const m = overgang[k].t, kanon = overgang.kanon[k];
    varst = Math.max(varst, m === null ? 99 : Math.abs(m - kanon));
    return `${namn} ${m === null ? "—" : m.toFixed(2)}/${kanon.toFixed(2)}`;
  }).join(" · ");
  prova("övergångarna: uppmätt längd ligger inom ±0,08 s av kanon",
    varst <= 0.08, `(största avvikelse ${varst.toFixed(3)} s) ${text}`);
}

/* 9. DEN VERTIKALA SLICEN/* 9. DEN VERTIKALA SLICEN — G02-A.1 P7.

   Ett obrutet pass, i SPELETS runtime och genom RIDIN:

     sitt upp → halt → skritt → HÅLL skritt → trav → volt → galopp
     → sväng → trav → skritt → halt → sitt av

   Delarna provas var för sig ovanför. Det nya är att de körs efter
   varandra med samma häst och samma tillstånd — det är där en modell
   brukar spricka, på tillstånd som bara stämmer när provet börjar om.

   Slicen låg förut på stepRide() direkt. Den flyttades hit efter P4:
   ett pass som inte går genom inputlagret kan vara grönt medan spelet
   är ospelbart, och det VAR det. Nu ger provet samma tangenttryck som
   en spelare.

   Telemetrin läses i varje moment: cue, begärd gångart, verklig
   gångart, tempo, kurvatur och övergångstid. Arbetsordern kräver att
   de syns, inte bara att de finns. */
const slice = await page.evaluate(() => {
  const dt = 1 / 60;
  G.hastId = G.hastId || Object.keys(HORSES)[0];
  G.hastPlats = "box"; G.npcs = []; G.vy = "3d";
  G.ride = nyState(G.dagsform, 0.5, G.sadellage);
  G.px = 10; G.py = 30; G.rikt = 0; G.kappa = 0; G._fastDt = 0;
  if (typeof ridNollstallHjalp === "function") ridNollstallHjalp();
  ridSittUpp("bandit", "ridhus");
  const uppe = RID_TILLSTAND.uppsutten;

  const sedda = [G.ride.gangart], steg = [];
  const kor = (o, sek) => { for (let i = 0; i < sek * 60; i++) {
    RIDIN.skankel = o.skankel ?? 0; RIDIN.tygel = o.tygel ?? 0;
    RIDIN.sits = o.sits ?? 0; RIDIN.styr = o.styr ?? 0;
    stegaRitt(dt); s3Kamera(dt);
    if (sedda[sedda.length - 1] !== G.ride.gangart) sedda.push(G.ride.gangart); } };
  /* En framåtimpuls: lägg på skänkeln, ta av den igen. */
  const impuls = () => { kor({ skankel: 1 }, 1.5); kor({}, 1.0); };
  const notera = (vad) => { const t = G.telemetri || {};
    steg.push({ vad, gangart: G.ride.gangart, bad: G.ride.malGangart,
      cue: G.ride.cue, tempo: +G.ride.tempo.toFixed(2),
      kappa: +G.kappa.toFixed(4), overgang: +(G.ride.etableringstid || 0).toFixed(2),
      iOvergang: !!t.iOvergang, telFart: t.fart === undefined ? null : +t.fart.toFixed(2) }); };

  kor({}, 2);                       notera("halt");
  impuls();                         notera("skritt");
  kor({}, 6);                       notera("håll skritt");   // hästen bär gångarten
  impuls();                         notera("trav");
  /* Volt i trav vid ett bestämt styrutslag. Den 20 m volt #83 kräver
     provas för sig längre ned; den här raden mäter bara vad utslaget ger
     i slicen, och jämför den ridna radien mot 1/κ.

     Kommentaren sa förut att en 20 m volt inte får plats. Det var fel —
     se 20 m-provet och RID_KANON.HAST_HALVBREDD för varför. */
  let bastSt = 0.85, bastDiam = 0;
  kor({ styr: 0.85 }, 4);
  const voltKappa = Math.abs(G.kappa), voltDiam = voltKappa > 1e-4 ? 2 / voltKappa : 0;
  bastDiam = voltDiam;
  notera("volt");
  kor({}, 2);
  impuls();                         notera("galopp");
  kor({ styr: 0.6 }, 3);            notera("sväng");
  kor({}, 2);
  /* Ned igen, ett steg i taget med en hållen parad. */
  kor({ tygel: 1, sits: 1 }, 20);   notera("halt igen");
  ridSittAv();
  return { uppe, av: RID_TILLSTAND.uppsutten, steg, sedda,
    glapp: RID_TILLSTAND.glapp, voltDiam: bastDiam, voltSt: bastSt };
});
{
  const g = slice.steg.map(r => r.gangart);
  const vantad = ["halt", "skritt", "skritt", "trav", "trav", "galopp", "galopp", "halt"];
  const rattKedja = g.length === vantad.length && g.every((v, i) => v === vantad[i]);
  prova("slicen: sitt upp → halt → skritt → håll → trav → volt → galopp → sväng → halt → sitt av",
    slice.uppe === true && slice.av === false && rattKedja && slice.glapp === 0,
    `uppsutten ${slice.uppe} → ${slice.av}, moment ${g.join(" → ")}, ` +
    `sedda gångarter ${slice.sedda.join(" → ")}, ${slice.glapp} olagliga byten`);
  /* Hållet mitt i slicen är det PO-beslutet handlade om: sex sekunder
     med hjälpen av ska inte flytta henne ur skritten. */
  const hall = slice.steg.find(r => r.vad === "håll skritt");
  const skritt = slice.steg.find(r => r.vad === "skritt");
  prova("slicen: hästen BÄR skritten genom hela hållet",
    hall && skritt && hall.gangart === "skritt" && skritt.gangart === "skritt",
    `efter impulsen ${skritt?.gangart} ${skritt?.tempo} m/s, ` +
    `sex sekunder senare ${hall?.gangart} ${hall?.tempo} m/s`);
  /* Telemetrin ska följa med hela vägen — arbetsordern räknar upp
     precis vilka fält som ska synas. */
  const telOk = slice.steg.every(r => r.telFart !== null);
  prova("slicen: telemetrin följer med genom hela passet",
    telOk, slice.steg.map(r => `${r.vad}: ${r.gangart}/${r.telFart}`).join(", "));
  mat("slicens moment — begärd gångart, cue, tempo, kurvatur, övergångstid",
    slice.steg.map(r => `${r.vad} [bad ${r.bad}, cue ${r.cue}, ${r.tempo} m/s, ` +
      `κ ${r.kappa}, ${r.overgang}s]`).join(" · "));
  mat("slicens volt i trav vid givet styrutslag",
    `styrutslag ${slice.voltSt} gav ${slice.voltDiam.toFixed(1)} m diameter`);
}

/* ══ #461: VARJE TRYCK PÅ BROMS ÄR ETT STEG NED, PÅ DRIV ETT STEG UPP ═
   Genom spelets egen väg: ridBroms → stegaInput → stepRide. Roblox halva
   mäts i roblox/tests/driv-broms.spec.luau (avsnitt 1c och 1d). */
const tryck = await page.evaluate(() => {
  const dt = 1 / 60, scenFore = G.scen;
  const ny = (id) => { G.hastId = id; G.scen = "lektion"; G.npcs = []; G.plats = "ridhus";
    G.ride = nyState(G.dagsform, 0.5, G.sadellage);
    G.px = 10; G.py = 30; G.rikt = 0; G.kappa = 0; G._fastDt = 0; ridNollstallHjalp(); };
  const kor = (sek, sedda) => { for (let i = 0; i < Math.round(sek * 60); i++) { stegaRitt(dt);
    if (sedda && sedda[sedda.length - 1] !== G.ride.gangart) sedda.push(G.ride.gangart); } };
  const upp = (n) => { for (let i = 0; i < n; i++) { RIDIN.skankel = 1; kor(1.5); RIDIN.skankel = 0; kor(1.5); } };
  const rad = {}, galna = [];
  for (const id of Object.keys(HORSES)) for (const mellan of [0.6, 0.65, 1.0, 1.3]) {
    ny(id); upp(3);
    const sedda = [G.ride.gangart];
    for (let i = 0; i < 3; i++) { ridBroms(); kor(mellan, sedda); }
    kor(6, sedda);
    const vag = sedda.join(" → ");
    rad[vag] = (rad[vag] || 0) + 1;
    if (vag !== "galopp → trav → skritt → halt" || G.ride.tempo > 0.05) galna.push(`${id} ${mellan}: ${vag}`);
  }
  const id = Object.keys(HORSES)[0];
  /* Hamrande: ett tryck var 0,1 s i 1,1 s ryms bara två hjälper i. */
  ny(id); upp(3);
  for (let i = 0; i < 12; i++) { ridBroms(); kor(0.1); }
  const hamrat = G.ride.beddGangart;
  /* F har kvar sin egen spärr: två F 0,7 s isär är ett steg. */
  ny(id); upp(3);
  for (let i = 0; i < 2; i++) { RIDIN.parad = 1; kor(0.2); RIDIN.parad = 0; kor(0.5); }
  const medF = G.ride.beddGangart;
  /* Stallets nedtagning sätter IN.broms själv och räknas inte som tryck. */
  ny(id); upp(3);
  for (let i = 0; i < 66; i++) { IN.broms = true; stegaRitt(dt); }
  const stallet = G.ride.beddGangart;
  /* Ångrar hon sig medan stegen väntar räknas DRIV från det hon bad om. */
  ny(id); upp(3);
  ridBroms(); kor(0.6); ridBroms(); kor(0.95); RIDIN.skankel = 1; kor(1.0); RIDIN.skankel = 0; kor(4);
  const angrat = G.ride.gangart;
  /* DRIV: samma regel uppåt. */
  const upp3 = {}, uppGalna = [];
  for (const id of Object.keys(HORSES)) for (const mellan of [0.6, 0.65, 1.0, 1.3]) {
    ny(id); kor(1);
    const sedda = [G.ride.gangart];
    for (let i = 0; i < 3; i++) { ridDriv(); kor(mellan, sedda); }
    kor(6, sedda);
    const vag = sedda.join(" → ");
    upp3[vag] = (upp3[vag] || 0) + 1;
    if (vag !== "halt → skritt → trav → galopp") uppGalna.push(`${id} ${mellan}: ${vag}`);
  }
  /* DRIV medan stegen ned väntar räknas från det hon bad om, inte från
     den gångart hästen hunnit till. */
  const vantat = [];
  for (const id of Object.keys(HORSES)) {
    ny(id); upp(3);
    for (let i = 0; i < 3; i++) { ridBroms(); kor(0.6); }
    const fore = G.ride.beddGangart; ridDriv(); kor(0.1);
    if (fore !== "halt" || G.ride.beddGangart !== "skritt") vantat.push(`${id}: ${fore} → ${G.ride.beddGangart}`);
  }
  ny(id); kor(1);
  for (let i = 0; i < 12; i++) { ridDriv(); kor(0.1); }
  const drivHamrat = G.ride.beddGangart;
  ny(id); kor(1); ridDriv(); kor(6);
  const drivEtt = G.ride.gangart;
  /* W hålls: ett steg. Ett tryck medan skänkeln redan ligger på: ett till. */
  ny(id); kor(1); RIDIN.skankel = 1; ridDriv(); kor(4);
  const drivHall = G.ride.beddGangart;
  ridDriv(); kor(1);
  const drivOvan = G.ride.beddGangart;
  /* Ångrar hon sig räknas BROMS från det hon bad om. */
  ny(id); kor(1); ridDriv(); kor(0.6); ridDriv(); kor(0.65); ridBroms(); kor(5);
  const drivAngrat = G.ride.gangart;
  /* Under stallets nedtagning tar ett tryck på DRIV inget steg upp. */
  ny(id); upp(2);
  const avFore = G.avsitt, p3Fore = G.p3; G.p3 = G.p3 || {}; G.avsitt = Avsittning.ny();
  Avsittning.begar(G.avsitt, G.ride.gangart, G.ride.tempo);
  let avUpp = 0, avTryck = 0, avForra = GANGORDNING.indexOf(G.ride.beddGangart);
  for (let i = 0; i < 90 && ridAvsittVantar(); i++) {
    if (i % 20 === 5) { ridDriv(); avTryck++; }
    ridAvsittSteg(dt); stegaRitt(dt);
    const nu = GANGORDNING.indexOf(G.ride.beddGangart);
    if (nu > avForra) avUpp++;
    avForra = nu; }
  const avBedd = G.ride.beddGangart;
  G.p3 = p3Fore;
  G.avsitt = avFore;
  G.scen = scenFore; ridNollstallHjalp();
  return { rad, galna, hamrat, medF, stallet, angrat, sparr: K.TRYCK_SPARR,
    upp3, uppGalna, vantat, drivHamrat, drivEtt, drivHall, drivOvan, drivAngrat, avUpp, avTryck, avBedd };
});
prova("BROMS: tre tryck från galopp slutar i halt, genom trav och skritt (alla hästar, 0,6–1,3 s isär)",
  tryck.galna.length === 0, tryck.galna.slice(0, 4).join(" | ") || JSON.stringify(tryck.rad));
prova("BROMS: tolv tryck på 1,1 s ger två steg, inte fler", tryck.hamrat === "skritt", tryck.hamrat);
prova("BROMS: F har kvar sin egen spärr — två F 0,7 s isär är ett steg", tryck.medF === "trav", tryck.medF);
prova("BROMS: stallets nedtagning tar inte det snabba steget", tryck.stallet === "trav", tryck.stallet);
prova("BROMS: DRIV efter två tryck räknas från skritt, inte från galopp", tryck.angrat === "trav", tryck.angrat);
prova("DRIV: tre tryck från halt slutar i galopp, genom skritt och trav (alla hästar, 0,6–1,3 s isär)",
  tryck.uppGalna.length === 0, tryck.uppGalna.slice(0, 4).join(" | ") || JSON.stringify(tryck.upp3));
prova("DRIV: direkt efter tre BROMS räknas från halt (alla hästar)",
  tryck.vantat.length === 0, tryck.vantat.slice(0, 4).join(" | ") || "alla hästar: halt → skritt");
prova("DRIV: tolv tryck på 1,1 s ger två steg, inte fler", tryck.drivHamrat === "trav", tryck.drivHamrat);
prova("DRIV: ett tryck är ett steg", tryck.drivEtt === "skritt", tryck.drivEtt);
prova("DRIV: hållen W är ett steg, inte en gaspedal", tryck.drivHall === "skritt", tryck.drivHall);
prova("DRIV: ett nytt tryck räknas även när skänkeln redan ligger på", tryck.drivOvan === "trav", tryck.drivOvan);
prova("DRIV: BROMS efter två tryck räknas från trav", tryck.drivAngrat === "skritt", tryck.drivAngrat);
prova("DRIV: tar inget steg upp medan stallet stannar henne för avsittning",
  tryck.avUpp === 0 && tryck.avTryck >= 3 && tryck.avBedd !== "trav",
  `${tryck.avTryck} tryck, ${tryck.avUpp} steg upp, bad om ${tryck.avBedd}`);
{
  const luau = fs.readFileSync(path.join(ROT, "roblox/src/shared/HorseCore/Config.luau"), "utf8");
  const rbx = Number((luau.match(/ImpulsSparr\s*=\s*([\d.]+)/) || [])[1]);
  prova("DRIV och BROMS: samma spärr på webben och i Roblox", rbx > 0 && rbx === tryck.sparr, `Roblox ${rbx} s, webben ${tryck.sparr} s`);
}

await browser.close(); srv.close();
const fel = resultat.filter(r => !r.ok).length;
console.log(fel ? `${fel} FEL` : "ALLA OK");
process.exit(fel ? 1 : 0);
