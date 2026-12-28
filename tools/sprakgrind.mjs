#!/usr/bin/env node
/* SPRÅKGRINDEN PÅ WEBBEN (#162).

   Roblox-sidan mäts i roblox/tests/sprak.spec.luau. Den här mäter att
   webben läser SAMMA katalog och samma regel — paritetsregeln gäller
   texten precis som den gäller hästlogiken: en spelare som byter yta ska
   läsa samma ord.

   Vad som mäts:
     1. katalogen finns i det byggda spelet (den är inte bara en fil i
        repot — den ska ha kommit MED i dist/ridskolan.html),
     2. `tSpr()` ger svenska respektive engelska enligt samma regel,
     3. samma nycklar och samma text som den GENERERADE Luau-tabellen,
        annars har de två ytorna glidit isär,
     4. `SPRAK_BACKLOG` finns med källa och skäl.

   Kör: python3 tools/build.py && node tools/sprakgrind.mjs */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let fel = 0;
const saga = (ok, t, d) => { if (!ok) fel++; console.log(`  ${ok ? "OK  " : "FEL "} ${t}${d ? "  " + d : ""}`); };

/* 1. Katalogen ska ha kommit med i det byggda spelet. */
const dist = fs.readFileSync(path.join(ROT, "dist/ridskolan.html"), "utf8");
saga(dist.includes("window.tSpr") && dist.includes("\"hud.du_rider\""),
  "språkkanonen följde med in i dist/ridskolan.html");

/* 2. Regeln och uppslaget, ur källan. */
const ctx = { window: {}, navigator: { language: "sv-SE" } };
const kod = fs.readFileSync(path.join(ROT, "src/spel/sprak.js"), "utf8");
new Function("window", "navigator", kod)(ctx.window, ctx.navigator);
const W = ctx.window;

/* Läser en kanonfil och lämnar tillbaka dess konstanter. Filerna är rena
   datadeklarationer utan export — samma sätt som exportera-spel.js läser
   dem, så grinden mäter exakt den källa Roblox genereras ur. */
function ctxLas(rel) {
  const kod = fs.readFileSync(path.join(ROT, rel), "utf8");
  const namn = [...kod.matchAll(/^const ([A-Z_0-9]+)\s*=/gm)].map(m => m[1]);
  return new Function("window", kod + `; return {${namn.join(",")}};`)({});
}

saga(W.sprakFor("sv-se") === "sv" && W.sprakFor("sv-FI") === "sv",
  "sv* ger svenska");
saga(W.sprakFor("en-us") === "en" && W.sprakFor("de-de") === "en" && W.sprakFor("") === "en",
  "allt annat ger engelska");
saga(W.sprakText("hud.du_rider", "sv") !== W.sprakText("hud.du_rider", "en"),
  "samma nyckel ger olika text i de två språken",
  `${W.sprakText("hud.du_rider", "sv")} / ${W.sprakText("hud.du_rider", "en")}`);
saga(W.sprakText("stall.star_har", "en", "Blackrock Jack").includes("Blackrock Jack"),
  "hästens egennamn står ordagrant i den engelska texten",
  W.sprakText("stall.star_har", "en", "Blackrock Jack"));
saga(W.sprakSaknade("sv").length === 0 && W.sprakSaknade("en").length === 0,
  "ingen nyckel saknar något av språken");

/* 3. SAMMA sanning som Roblox. Den genererade Luau-tabellen jämförs
      nyckel för nyckel — det är hela poängen med att generera den. */
const luau = fs.readFileSync(path.join(ROT, "roblox/game/UBRFSprak.luau"), "utf8");
const luauNycklar = new Set([...luau.matchAll(/\["([A-Za-z0-9_.]+)"\] = \{/g)].map(m => m[1]));
const jsNycklar = new Set(Object.keys(W.SPRAK));
const bara = (a, b) => [...a].filter(k => !b.has(k));
saga(bara(jsNycklar, luauNycklar).length === 0 && bara(luauNycklar, jsNycklar).length === 0,
  "webben och Roblox har exakt samma nycklar",
  `webb ${jsNycklar.size} · roblox ${luauNycklar.size}` +
  (bara(jsNycklar, luauNycklar).length ? ` · bara webb: ${bara(jsNycklar, luauNycklar).join(", ")}` : "") +
  (bara(luauNycklar, jsNycklar).length ? ` · bara roblox: ${bara(luauNycklar, jsNycklar).join(", ")}` : ""));

/* …och samma TEXT, inte bara samma nycklar. En generering som tappat ett
   ä eller en platshållare är precis den sorts glidning som gör att två
   ytor säger olika saker. */
const olika = [];
for (const nyckel of jsNycklar) {
  for (const sprak of ["sv", "en"]) {
    const vantad = W.SPRAK[nyckel][sprak];
    const block = luau.split(`["${nyckel}"] = {`)[1] || "";
    const rad = new RegExp(`${sprak} = "((?:[^"\\\\]|\\\\.)*)"`).exec(block.split("}")[0]);
    const funnen = rad ? rad[1].replace(/\\"/g, '"').replace(/\\n/g, "\n").replace(/\\\\/g, "\\") : null;
    if (funnen !== vantad) olika.push(`${nyckel}.${sprak}`);
  }
}
saga(olika.length === 0, "och exakt samma text i båda tabellerna",
  olika.length ? olika.slice(0, 6).join(", ") : `${jsNycklar.size} nycklar jämförda`);

/* 4. Översättningsskulden — och att den inte längre rör First Playable.

   Raden mätte förut bara att listan FANNS och var motiverad. Efter
   produktbeslutet i #162 (punkt 5) är kravet skarpare: ingen post får
   ligga i First Playable-vägen. En builder som lägger tillbaka
   skötselkanonen som "skuld" fälls här. */
const backlog = Array.isArray(W.SPRAK_BACKLOG) ? W.SPRAK_BACKLOG : null;
saga(backlog !== null
  && backlog.every(p => p.kalla && p.vad && p.skal && p.skal.length > 20
    && p.firstPlayable === false),
  "skulden är redovisad med källa, vad, skäl och firstPlayable: false",
  backlog ? `${backlog.length} poster` : "SPRAK_BACKLOG saknas");
const iVagen = (backlog || []).filter(p => p.firstPlayable !== false);
saga(iVagen.length === 0,
  "ingen kvarvarande skuld ligger i First Playable-vägen",
  iVagen.length ? iVagen.map(p => p.kalla).join(", ") : "noll poster i vägen");

/* 5. Kanonen HAR engelska poster. Skulle någon ta bort dem faller inte
   punkt 4 — listan kan vara tom och ändå korrekt — så kanonen mäts för
   sig, på den yta First Playable faktiskt läser. */
const K = ctxLas("src/spel/skotsel.js");
const utanEn = [];
for (const [namn, falt] of [["FASER", ["namn", "text"]], ["HALSNING", ["t", "svar"]],
    ["HOVAR", ["namn", "text"]], ["EFTERVARD", ["namn", "text"]],
    ["RYKTREDSKAP", ["namn", "kort", "text"]], ["SADELFAS", ["t"]],
    ["VISITPUNKT", ["namn", "ok"]], ["VISITSVAR", ["t"]]]) {
  for (const rad of K[namn] || []) {
    for (const f of falt) {
      const en = rad[f + "En"];
      if (!en || en === rad[f]) utanEn.push(`${namn}.${f}`);
    }
  }
}
for (const nyckel of Object.keys(K.VISITFYND || {})) {
  const en = (K.VISITFYND_EN || {})[nyckel];
  if (!en || en === K.VISITFYND[nyckel]) utanEn.push(`VISITFYND.${nyckel}`);
}
saga(utanEn.length === 0,
  "skötselkanonen har en engelsk syskontext för varje spelarvänd sträng",
  utanEn.length ? utanEn.slice(0, 8).join(", ") : "hela kanonen översatt");

/* 6. Hästarnas beskrivningar. Egennamnen översätts INTE och mäts inte. */
const H = ctxLas("src/spel/hastar.js");
const utanBesk = (H.HASTFAKTA || []).filter(h => !h.beskEn || h.beskEn === h.besk);
saga(utanBesk.length === 0,
  "varje häst har en engelsk beskrivning skild från den svenska",
  utanBesk.length ? utanBesk.map(h => h.id).join(", ") : `${(H.HASTFAKTA || []).length} hästar`);

/* 7. ORDVALEN (ordvals-grind 0.10, E1). Tre saker som stod fel och inte
      får smyga tillbaka:
        · «mittlinjen» — på en ridbana heter den medellinjen,
        · «ett halt» — det heter en halt,
        · «hon/henne» om en häst vars kön texten inte kan veta. Varje
          valack kallades «hon». Katalogens rader gäller VILKEN häst som
          helst och säger därför «hästen»; texter om en namngiven häst
          hämtar han/hon ur hästens egen beskrivning (harledPronomen).
      Regeln gäller katalogens STRÄNGAR på båda språken — samma tabell som
      Roblox läser. Ingen undantagslista behövs i dag: inte en enda rad
      använder ett könat pronomen.

      Falsifiering: `--muter-ordval` lägger in en rad med alla tre felen,
      och grinden ska då bli röd. */
if (process.argv.includes("--muter-ordval"))
  W.SPRAK["_prov.ordval"] = { sv: "Rid ett halt på mittlinjen så att hon stannar.", en: "Halt so that she stops." };
const ordfel = [];
for (const [nyckel, v] of Object.entries(W.SPRAK)) {
  if (!v || typeof v.sv !== "string") continue;
  if (/mittlinje/i.test(v.sv)) ordfel.push(`${nyckel}: «mittlinje»`);
  if (/(^|[^a-zåäö])ett halt([^a-zåäö]|$)/i.test(v.sv)) ordfel.push(`${nyckel}: «ett halt»`);
  if (/(^|[^a-zåäö])(hon|henne|hennes|han|honom|hans)([^a-zåäö]|$)/i.test(v.sv)) ordfel.push(`${nyckel}: könat pronomen (sv)`);
  if (/\b(she|her|hers|he|him|his)\b/i.test(v.en || "")) ordfel.push(`${nyckel}: könat pronomen (en)`);
}
saga(ordfel.length === 0,
  "ordvalen: medellinjen, en halt, och inget gissat han/hon om en häst",
  ordfel.length ? ordfel.slice(0, 8).join(" · ") : `${Object.keys(W.SPRAK).length} rader`);

/* 8. Rittens korta besked (#354). Webbens anrop ska gå genom nyckeln,
      inte en hårdkodad svensk rad, och hästens namn ska stå ordagrant. */
const gameKod = fs.readFileSync(path.join(ROT, "src/game.js"), "utf8");
const worldKod = fs.readFileSync(path.join(ROT, "src/world.js"), "utf8");
for (const n of ["ritt.for_nara", "ritt.rehab", "ritt.regn", "ritt.stig"])
  saga(gameKod.includes(`sprBesked("${n}"`) && W.SPRAK[n]
    && W.sprakText(n, "sv") !== W.sprakText(n, "en"),
    `${n} läses ur kanonen och skiljer sig mellan språken`);
saga(worldKod.includes('tSpr("ga.kommer_inte_fram")') && W.SPRAK["ga.kommer_inte_fram"],
  "ga.kommer_inte_fram läses ur kanonen");
saga(W.sprakText("ritt.rehab", "en", "Chaplin").startsWith("Chaplin ")
  && W.sprakText("ritt.rehab", "sv", "Chaplin").startsWith("Chaplin "),
  "rehabbeskedet bär hästens namn ordagrant på båda språken",
  W.sprakText("ritt.rehab", "en", "Chaplin"));

/* 9. Klubbrummets rosettvägg (#356). Anropen går genom nyckeln och
      placeringen formateras med samma tal på båda språken. */
const tavKod = fs.readFileSync(path.join(ROT, "src/tavling.js"), "utf8");
for (const n of ["klubb.tom", "klubb.rubrik", "klubb.titel", "klubb.pass", "klubb.plac",
                 "klubb.utesl", "klubb.fot", "klubb.tillbaka"])
  saga(tavKod.includes(`sprKlubb("${n}"`) && W.SPRAK[n]
    && W.sprakText(n, "sv") !== W.sprakText(n, "en"),
    `${n} läses ur kanonen och skiljer sig mellan språken`);
saga(W.sprakText("klubb.plac", "sv", 3) === "3:a" && W.sprakText("klubb.plac", "en", 3) === "Place 3",
  "placeringen: 3:a på svenska, Place 3 på engelska");

/* 10. Resultatskärmen efter tävlingen (#358). Alla anrop går genom
       nyckeln, och omdömet bär hästens namn på båda språken. */
const tavNycklar = ["tavres.lbl", "tavres.ute", "tavres.vann", "tavres.plac3", "tavres.plac5",
  "tavres.ingen", "tavres.lista", "tavres.du_namn", "tavres.du", "tavres.utesl", "tavres.fel",
  "tavres.rosett_hangs", "tavres.rosett_regel", "tavres.ute_ej", "tavres.din_plac",
  "tavres.prot_hopp", "tavres.felfri", "tavres.prot_dressyr", "tavres.totalt",
  "tavres.saga_rosett", "tavres.saga_ingen"];
for (const n of tavNycklar)
  saga(tavKod.includes(`S("${n}"`) && W.SPRAK[n] && W.sprakText(n, "sv") !== W.sprakText(n, "en"),
    `${n} läses ur kanonen och skiljer sig mellan språken`);
for (let i = 1; i <= 5; i++)
  saga(W.SPRAK["tavres.pris" + i] && W.sprakText("tavres.pris" + i, "sv") !== W.sprakText("tavres.pris" + i, "en"),
    `tavres.pris${i} finns och skiljer sig mellan språken`);
saga(tavKod.includes('S("tavres.pris"+plac'), "rosettens namn läses ur kanonen");
saga(W.sprakText("tavres.plac3", "sv", "Chaplin").includes("Chaplins boxdörr")
  && W.sprakText("tavres.plac3", "en", "Chaplin").includes("Chaplin's stall door"),
  "omdömet bär hästens namn med rätt genitiv på båda språken");
saga(W.sprakText("tavres.din_plac", "en", 4, 7) === "Your place: 4 of 7.",
  "placeringen räknas in i rätt ordning");

/* 11. Första passets genomgång och tangentremsan (#360). Varje post bär
       en nyckel, och nyckelns svenska är postens svenska ordagrant. */
const introKod = fs.readFileSync(path.join(ROT, "src/intro.js"), "utf8");
const introPoster = [...introKod.matchAll(/(?:txt|sag):"([^"]+)"[^\n]*?n:"([^"]+)"|n:"([^"]+)",\n\s*sag:"([^"]+)"/g)]
  .map(m => m[2] ? [m[2], m[1]] : [m[3], m[4]]);
saga(introPoster.length === 19, "19 poster i introt bär nyckel", introPoster.length);
for (const [n, sv] of introPoster)
  saga(W.SPRAK[n] && W.sprakText(n, "sv") === sv && W.sprakText(n, "en") !== sv,
    `${n}: svenskan ordagrann, engelskan egen`);
saga(introKod.includes('introText({n:"intro.resten"}') && W.SPRAK["intro.resten"],
  "avslutningsrepliken läses ur kanonen");
saga(/dataset\.n=nyckel/.test(introKod) && /SPRAKET/.test(introKod.slice(introKod.indexOf("function ritaIntroTangenter"))),
  "tangentremsan ritas om när spelaren byter språk");
saga(!/saga\([^)]*\.sag,/.test(introKod.replace(/introText\([^)]*\)/g, "")),
  "ingen replik i introt går förbi nyckeln");

/* 12. Träningsbokens ram (#362). Varje ramtext går genom nyckeln, och
       nyckelns svenska är den text som stod i boken före ändringen. */
const bokKod = fs.readFileSync(path.join(ROT, "src/ovningar.js"), "utf8");
const bokRam = bokKod.slice(bokKod.indexOf("function visaTraningsbok"), bokKod.indexOf("/* ── Lektionsbyggaren"));
const bokSv = {
  "bok.lbl": "Träningsboken · efter Markus Ridhandbok (markusholst.com)",
  "bok.titel": "Allt du behöver veta",
  "bok.kunskap": "Hästkunskap", "bok.tangenter": "Tangenter", "bok.knappar": "Knappar",
  "bok.ga": "gå — till fots", "bok.interagera": "interagera (dörrar, ridlärare, box)",
  "bok.jogga": "jogga — till fots", "bok.tillbaka": "Tillbaka",
  "bok.till": "Till träningsboken", "bok.utforande": "Utförande", "bok.vanliga_fel": "Vanliga fel",
};
for (const [n, sv] of Object.entries(bokSv))
  saga(bokRam.includes(`("${n}","${sv}"`) && W.sprakText(n, "sv") === sv && W.sprakText(n, "en") !== sv,
    `${n}: svenskan ordagrann, engelskan egen`);
for (const n of ["bok.inledning", "bok.ovningsbanken", "bok.fran", "bok.fot", "bok.lbl_kunskap", "bok.lbl_ovning", "bok.bedoms"])
  saga(bokRam.includes(`("${n}",`) && W.SPRAK[n] && W.sprakText(n, "sv") !== W.sprakText(n, "en"),
    `${n} läses ur kanonen och skiljer sig mellan språken`);
saga(W.sprakText("bok.ovningsbanken", "sv", 15) === "Övningsbanken · 15 övningar"
  && W.sprakText("bok.ovningsbanken", "en", 15) === "Exercise bank · 15 exercises",
  "antalet övningar räknas in på båda språken");
saga(W.sprakText("bok.lbl_ovning", "sv", "trav", "grupp2") === "Träningsboken · övning · trav · från grupp2",
  "övningssidans rubrik är oförändrad på svenska");
saga(!/>\s*(Tillbaka|Tangenter|Hästkunskap|Utförande|Vanliga fel|Till träningsboken)\s*</.test(bokRam),
  "ingen ramtext i träningsboken står kvar utanför nyckeln");

/* 13. Teorisalens ram (#364). Ramtexterna går genom nyckeln med svenskan
       ordagrann; frågorna och svarsalternativen står kvar på svenska. */
const teoriRam = bokKod.slice(bokKod.indexOf("function visaFraga"), bokKod.indexOf("function visaFraga") + 4000);
const teoriSv = {
  "teori.lbl_resultat": "Teorisalen · resultat",
  "teori.omdome_3": "Ridläraren nickar. Teorin sitter — nu ska den ner i sadeln.",
  "teori.omdome_2": "Nästan. Slå upp det sista i träningsboken.",
  "teori.omdome_1": "Sätt dig en stund med träningsboken — teorin gör ridningen billigare.",
  "teori.tillbaka": "Tillbaka till stallet", "teori.oppna_bok": "Öppna träningsboken",
  "teori.avbryt": "Avbryt", "teori.ratt": "Rätt.",
};
for (const [n, sv] of Object.entries(teoriSv))
  saga(teoriRam.includes(`("${n}","${sv}"`) && W.sprakText(n, "sv") === sv && W.sprakText(n, "en") !== sv,
    `${n}: svenskan ordagrann, engelskan egen`);
for (const n of ["teori.lbl_fraga", "teori.resultat", "teori.fel"])
  saga(teoriRam.includes(`("${n}",`) && W.SPRAK[n] && W.sprakText(n, "sv") !== W.sprakText(n, "en"),
    `${n} läses ur kanonen och skiljer sig mellan språken`);
saga(W.sprakText("teori.lbl_fraga", "sv", 2, 3) === "Teorisalen · fråga 2 av 3",
  "frågerubriken är oförändrad på svenska");
saga(W.sprakText("teori.resultat", "sv", 2, 3) === "2 rätt av 3"
  && W.sprakText("teori.resultat", "en", 2, 3) === "2 out of 3 correct",
  "resultatet räknas in på båda språken");
saga(W.sprakText("teori.fel", "sv", "skolorna") === "Inte riktigt — skolorna.",
  "beskedet vid fel svar är oförändrat på svenska");
saga(!/>\s*(Avbryt|Tillbaka till stallet|Öppna träningsboken|Teorisalen · resultat)\s*</.test(teoriRam)
  && !/saga\(ratt\?"/.test(teoriRam),
  "ingen ramtext i teorisalen står kvar utanför nyckeln");

/* 14. Domarprotokollets rader (#366). domaRitt bär nyckel och argument
       per rad, svenskan är protokollets text ordagrant, och
       resultatskärmen läser raderna genom nyckeln. */
const modellKod = fs.readFileSync(path.join(ROT, "src/model.js"), "utf8");
const domCtx = { Math, window: {} };
vm.createContext(domCtx);
vm.runInContext(modellKod.slice(modellKod.indexOf("function domaRitt"),
  modellKod.indexOf("\n}\n", modellKod.indexOf("function domaRitt")) + 3) + "\nwindow.domaRitt=domaRitt;", domCtx);
const domaRitt = domCtx.window.domaRitt;
const domFall = [
  domaRitt([{ typ: "nedslag", hinder: 3 }, { typ: "olydnad", hinder: 5 }, { typ: "olydnad", hinder: 6 }], 61.2, true),
  domaRitt([{ typ: "olydnad", hinder: 1 }, { typ: "olydnad", hinder: 2 }], 40, false),
  domaRitt([{ typ: "olydnad", hinder: 1 }, { typ: "olydnad", hinder: 2 }, { typ: "olydnad", hinder: 4 }], 40, true),
  domaRitt([{ typ: "avfallning", hinder: 2 }], 20, true),
  domaRitt([{ typ: "nedslag", hinder: 1 }, { typ: "nedslag", hinder: 2 }, { typ: "nedslag", hinder: 3 },
    { typ: "nedslag", hinder: 4 }, { typ: "nedslag", hinder: 5 }], 70, true),
  domaRitt([], 181, true),
  domaRitt([], 52.34, true),
];
/* Raden läses genom spelets egen domRad (#467), inte en kopia av den:
   det är där talets decimaltecken väljs. */
const domRadCtx = { window: {} };
vm.createContext(domRadCtx);
{ const tk = fs.readFileSync(path.join(ROT, "src/tavling.js"), "utf8"), a = tk.indexOf("function sprKlubb"),
    b = tk.indexOf("function domRad"), slut = tk.indexOf("\n}\n", b) + 3;
  domRadCtx.tSpr = (k, ...x) => W.sprakText(k, domRadCtx.window.SPRAKET, ...x);
  vm.runInContext(tk.slice(a, slut) + "\nwindow.domRad=domRad;", domRadCtx); }
const tillSprak = (rad, sp) => { domRadCtx.window.SPRAKET = sp; return domRadCtx.window.domRad(rad); };
let domRaderna = 0, domOk = true, domEngelska = true;
for (const d of domFall) {
  if (d.rader.length !== d.protokoll.length) domOk = false;
  d.rader.forEach((rad, i) => {
    domRaderna++;
    if (!W.SPRAK[rad.k] || tillSprak(rad, "sv") !== d.protokoll[i] || rad.sv !== d.protokoll[i]) domOk = false;
    if (tillSprak(rad, "en") === d.protokoll[i]) domEngelska = false;
  });
}
saga(domOk && domRaderna >= 10, "varje protokollrad bär en nyckel och svenskan är protokollets text ordagrant", `${domRaderna} rader`);
saga(domEngelska, "varje protokollrad får egen engelsk text");
saga(tillSprak(domFall[0].rader[1], "en") === "Fence 5: first disobedience, 4 faults"
  && tillSprak(domFall[1].rader[1], "en") === "ELIMINATED — second disobedience",
  "hindrets nummer och uteslutningens skäl räknas in på engelska");
{ const felfri = domFall[domFall.length - 1].rader[0];
  saga(tillSprak(felfri, "sv") === "Felfritt på 52,3 sekunder." && tillSprak(felfri, "en") === "Clear in 52.3 seconds.",
    "tiden skrivs med decimalkomma på svenska och punkt på engelska", `${tillSprak(felfri, "sv")} / ${tillSprak(felfri, "en")}`); }
for (const n of ["dom.ute_olydnad2", "dom.ute_olydnad3", "dom.ute_avfallning", "dom.ute_hinderfel", "dom.ute_tid"])
  saga(domFall.some(d => d.rader.some(r => r.a[0] && r.a[0].k === n)), `${n} prövas av ett fall`);
saga(tavKod.includes("map(r2=>`<li>${domRad(r2)}</li>`)") && !tavKod.includes("dom.protokoll.map(r2=>`<li>${r2}"),
  "resultatskärmen visar protokollet genom nyckeln");

/* 15. Resultatskärmen efter en vanlig lektion (#368). Varje ramtext och
       ridlärarens omdöme går genom nyckeln med svenskan ordagrann;
       protokollet läses genom domRad som på tävlingen. */
const scenKod = fs.readFileSync(path.join(ROT, "src/scenes.js"), "utf8");
const lekRes = scenKod.slice(scenKod.indexOf("function visaResultat"), scenKod.indexOf("function nollstall"));
const lekSv = {
  "lekres.lbl": "Efter lektionen", "lekres.bra": "Bra ridet. Ridningen håller för din grupp — fortsätt så.",
  "lekres.vidare": "Vi jobbar vidare. Snittet nådde inte gruppens förväntan idag — läs övningarna i träningsboken.",
  "lekres.felfri_upp": "Felfritt, och du red vägen — inte hindren. Jag flyttar upp dig en grupp efter jul.",
  "lekres.felfri_stokig": "Felfritt! Men ridningen mellan hindren var stökigare än resultatet. Vi jobbar vidare där.",
  "lekres.prot": "Protokoll — bedömning A, låg klass", "lekres.hinderfel": "Hinderfel", "lekres.tid": "Tid",
  "lekres.resultat": "Resultat", "lekres.utesluten": "UTESLUTEN", "lekres.plats_utebana": " · uteridbanan",
  "lekres.plats_stig": " · uteritt på skogsstigen",
  "lekres.hopp_forst": "Hoppning kommer först i hoppgruppen — vägen dit går genom utbildningsskalan.",
  "lekres.snitt": "Snitt", "lekres.uppflyttad_rub": "UPPFLYTTAD.", "lekres.hasten": "Hästen", "lekres.fore": "före",
};
for (const [n, sv] of Object.entries(lekSv))
  saga(lekRes.includes(`S("${n}","${sv}"`) && W.sprakText(n, "sv") === sv && W.sprakText(n, "en") !== sv,
    `${n}: svenskan ordagrann, engelskan egen`);
/* Nycklar med argument: svenskan med insatta argument är skärmens gamla text. */
const lekArg = [
  ["lekres.uppflyttad", ["Grupp 3"], "Det där satt. Från och med nästa vecka rider du i Grupp 3."],
  ["lekres.ute", ["Chaplin"], "Det blev inte er dag. Chaplin förtjänade en lugnare ritt — vi tar det igen nästa vecka."],
  ["lekres.fel_haller", [8], "8 fel, men ridningen håller. Felen försvinner när distanserna sätter sig."],
  ["lekres.fel", [4], "4 fel. Titta mindre på hindret och mer på vägen dit."],
  ["lekres.antal_fel", [4], "4 fel"],
  ["lekres.dagens", ["Grupp 2"], "Dagens lektion — Grupp 2"],
  ["lekres.inverkan", ["Grupp 2", "0,58"], "Inverkan per moment (förväntan Grupp 2: 0,58)"],
  ["lekres.uppflyttad_txt", ["<b>Grupp 3</b>"], "Du rider nu i <b>Grupp 3</b> — nya hästar väntar i rotationen."],
  ["lekres.godkant", ['<b class="gold">1/2</b>'], 'Godkänt pass — snittet höll gruppens förväntan. Uppflyttning: <b class="gold">1/2</b>.'],
  ["lekres.krav", ["0,58", "1/2"], "Uppflyttning kräver snitt över gruppens förväntan (0,58) utan uteslutning. Just nu: 1/2."],
  ["lekres.skada", ["Chaplin", "<b>hovböld</b>"], "Efter lektionen visar Chaplin <b>hovböld</b>."],
  ["lekres.vila", ["Chaplin", 2], "Chaplin sätts på vila i 2 pass — och första passet tillbaka blir bara skritt och trav."],
  ["lekres.visitera", ["<em>före</em>"], "Nästa gång: visitera och kratsa ordentligt <em>före</em> lektionen."],
];
for (const [n, a, sv] of lekArg)
  saga(lekRes.includes(`S("${n}",`) && W.sprakText(n, "sv", ...a) === sv && W.sprakText(n, "en", ...a) !== sv,
    `${n}: svenskan med argument är den gamla texten, engelskan egen`);
saga(W.sprakText("lekres.ute", "en", "Chaplin").includes("Chaplin")
  && W.sprakText("lekres.inverkan", "en", "Grupp 2", "0.58") === "Rider influence per movement (expected for Grupp 2: 0.58)",
  "hästens namn och förväntan räknas in på engelska");
saga(lekRes.includes("domRad(r)") && !lekRes.includes("dom.protokoll.map(r=>`<li>${r}"),
  "lektionens protokoll visas genom nyckeln");
saga(!/>\s*(Hinderfel|Tid|Resultat|Snitt|Efter lektionen|UPPFLYTTAD\.)\s*</.test(lekRes)
  && !/:`(Bra ridet|Vi jobbar vidare|Felfritt)/.test(lekRes) && !/toFixed\(\d\)\.replace/.test(lekRes),
  "ingen ramtext på lektionens resultatskärm står kvar utanför nyckeln");

/* 16. Skötselns resultatskärm (#370). Ramtexterna, ridlärarens omdöme
       och raderna i tabellen går genom nyckeln; svenskan är skärmens
       gamla text ordagrant. Två undantag: riskernas namn stavas nu rätt
       på svenska, och tre omdömen säger «hästen» i stället för ett gissat
       han/hon (ordvalsregeln ovan). */
const skRes = scenKod.slice(scenKod.indexOf("function avslutaSkotsel"), scenKod.indexOf('document.getElementById("bLek").onclick'));
const skSv = {
  "skotres.igar_forsta": "första passet på länge", "skotres.vila_utvilad": "utvilad",
  "skotres.ler_torr": "torr efter hagen", "skotres.utr_ratt": "rätt sadel och träns direkt",
  "skotres.gang_ok": "du gick fram där hästen kunde se dig", "skotres.gang_rakt": "du gick rakt på utan att hälsa",
  "skotres.vis_inget": "inget att anmärka", "skotres.vis_lat": "du såg det och lät det vara",
  "skotres.vis_hann": "du hann inte gå igenom allt", "skotres.dagsform": "Dagsform", "skotres.sadellage": "Sadelläge",
  "skotres.risker": "Risker under lektionen", "skotres.inga": "inga", "skotres.igar": "Gårdagens dagsform",
  "skotres.vila": "Vila", "skotres.benen": "Benen efter hagen", "skotres.utrustning": "Utrustningen",
  "skotres.framgang": "Framgången till hästen", "skotres.visitering": "Visiteringen", "skotres.mockad": "Boxen mockad",
  "skotres.fodrat": "Fodrat efter schema", "skotres.stallro": "Stallro", "skotres.tid": "Tid i stallet",
  "skotres.ej_mockat": "Boxen är inte färdigmockad. ", "skotres.ej_fodrat": "Fodringen stämmer inte med schemat. ",
  "skotres.oreda": "Det sänker stallron — hästen känner av oredan.",
  "skotres.varfor": "Dagsformen skalar hela avsprångskvaliteten i hoppningen, och sadelläget sätter tak på lösgjordheten. Det är därför de tjugo minuterna före lektionen finns.",
};
for (const [n, sv] of Object.entries(skSv))
  saga(skRes.includes(`S("${n}","${sv}"`) && W.sprakText(n, "sv") === sv && W.sprakText(n, "en") !== sv,
    `${n}: svenskan ordagrann, engelskan egen`);
const skArg = [
  ["skotres.lbl", ["Chaplin"], "Ridläraren tittar på Chaplin"],
  ["skotres.led_ut", ["Chaplin"], "Led Chaplin ut till lektionen"],
  ["skotres.igar_sitter", ["0,80"], "0,80 — det sitter i"],
  ["skotres.igar_slarv", ["0,40"], "0,40 — slarvet sitter i"],
  ["skotres.vila_trott", ["0,08"], "gick lektion nyss (−0,08)"],
  ["skotres.ler_spolad", ["0,03"], "avspolad i spiltan (+0,03)"],
  ["skotres.ler_kvar", ["0,09"], "lera kvar på benen (−0,09)"],
  ["skotres.utr_fel_en", [1, "0,03"], "fel utrustning 1 gång (−0,03) — hästen stod uppbunden och väntade"],
  ["skotres.utr_fel_flera", [2, "0,06"], "fel utrustning 2 gånger (−0,06) — hästen stod uppbunden och väntade"],
  ["skotres.gang_bakifran", ["0,07"], "du kom rakt bakifrån (−0,07) — hästen rycker till"],
  ["skotres.vis_hittade", ["0,05"], "du hittade det och sa till (+0,05)"],
];
for (const [n, a, sv] of skArg)
  saga(skRes.includes(`"${n}"`) && W.sprakText(n, "sv", ...a) === sv && W.sprakText(n, "en", ...a) !== sv,
    `${n}: svenskan med argument är den gamla texten, engelskan egen`);
/* Ridlärarens omdöme: varje omdomeId i modellen har en nyckel vars
   svenska är modellens text ordagrant. */
const modKod = fs.readFileSync(path.join(ROT, "src/model.js"), "utf8");
const omd = [...modKod.matchAll(/omdomeId="(\w+)";omdome="([^"]+)"/g)];
saga(omd.length === 8, "modellen har åtta omdömen med id", String(omd.length));
for (const [, id, sv] of omd)
  saga(W.sprakText("skotres.omd_" + id, "sv") === sv && W.sprakText("skotres.omd_" + id, "en") !== sv,
    `skotres.omd_${id}: svenskan är modellens text, engelskan egen`);
const leraSv = (skRes.match(/res\.omdome="([^"]+)"/) || [])[1];
saga(skRes.includes('res.omdomeId="lera"') && W.sprakText("skotres.omd_lera", "sv") === leraSv,
  "omdömet om leran går genom nyckeln med svenskan ordagrann");
/* Varje risk som kan uppstå har en egen nyckel på båda språken. */
const riskId = new Set([...(modKod + skRes).matchAll(/risker\.push\("(\w+)"\)/g)].map(m => m[1]));
for (const id of riskId)
  saga(W.sprakText("skotres.risk_" + id, "sv") !== "skotres.risk_" + id
    && W.sprakText("skotres.risk_" + id, "en") !== W.sprakText("skotres.risk_" + id, "sv"),
    `risken ${id} har text på båda språken`);
saga(!/>\s*(Dagsform|Sadelläge|Vila|Stallro|Tid i stallet|Visiteringen)\s*</.test(skRes)
  && !/Rad="[^"]+"/.test(skRes) && !/toFixed\(\d\)\.replace/.test(skRes)
  && !/>Led \$\{/.test(skRes),
  "ingen ramtext på skötselns resultatskärm står kvar utanför nyckeln");

/* 17. Hästens humörrad och beskedet efter skötseln (#372). Humörraden
       går genom nyckeln (humor.*) med hästens namn som argument; svenskan
       är radens gamla text, utom den första som sa «Hon» om vilken häst
       som helst. Eftervårdens sammanfattning är ännu svensk och ber om
       svenskan uttryckligen, så att skärmen inte blandar språk. */
const humKod = fs.readFileSync(path.join(ROT, "src/humor.js"), "utf8");
const humFn = humKod.slice(humKod.indexOf("function humorText"));
const humSv = {
  dorren: "Chaplin möter dig i dörren och är med dig idag.",
  lugn: "Chaplin är lugn och lyssnar.",
  trog: "Chaplin är lite trög idag — du får be om det två gånger.",
  spand: "Chaplin är spänd. Ta det lugnt i början och vinn hästens förtroende.",
  noterna: "Chaplin är inte med på noterna idag. Rid försiktigt.",
};
for (const [id, sv] of Object.entries(humSv)) {
  const n = "humor." + id;
  saga(W.sprakText(n, "sv", "Chaplin") === sv && W.sprakText(n, "en", "Chaplin") !== sv
    && W.sprakText(n, "en", "Chaplin").includes("Chaplin")
    && humFn.includes(`${id}:\`\${namn}${sv.slice("Chaplin".length)}\``),
    `${n}: svenskan är radens text (även reserven i humor.js), engelskan egen med namnet`);
}
saga(humFn.includes('tSpr("humor."+id,namn)')
  && !/return `\$\{namn\}/.test(humFn),
  "humorText läser raden ur nyckeln och har ingen egen hårdkodad retur");
const efterKod = fs.readFileSync(path.join(ROT, "src/efter.js"), "utf8");
const bLek = scenKod.slice(scenKod.indexOf('document.getElementById("bLek").onclick'));
const sagaSv = {
  "skotres.saga_ut": "Led hästen ut. I dag kan ni ta lektionen i ridhuset eller rida fritt på utebanan.",
  "skotres.saga_ut_skog": "Led hästen ut. I dag kan ni ta lektionen i ridhuset eller rida fritt på utebanan — eller sitta upp för uteritt på skogsstigen.",
};
for (const [n, sv] of Object.entries(sagaSv))
  saga(bLek.slice(0, 900).includes(`S("${n}","${sv}")`) && W.sprakText(n, "sv") === sv && W.sprakText(n, "en") !== sv,
    `${n}: beskedet efter skötseln går genom nyckeln, svenskan ordagrann`);

/* 18. Sammanfattningen efter passet (#374). Varje rad i src/efter.js och
       ridlärarens omdöme (lararOmdome) går genom nyckeln. Svenskan är
       skärmens gamla text, med två redovisade undantag: raderna som sa
       «Hon» om vilken häst som helst säger hästens namn, och riskernas
       namn stavas som på skötselskärmen. Humörraden följer spelarens
       språk (svensktvånget från #372 är borta). */
saga(efterKod.includes("humorText(PASS.hastId,PASS.humorFore)")
  && !efterKod.includes("humorText(PASS.hastId,PASS.humorFore,true)")
  && !humFn.includes("iSv"),
  "humörraden i sammanfattningen följer spelarens språk");
const efSv = {
  "efter.idag": [["Chaplin"], "Chaplin idag"],
  "efter.vaxte": [["Du"], "Du växte"],
  "efter.du": [[], "Du"],
  "efter.kom_ut": [["Chaplin"], "Chaplin kom ut i stallgången."],
  "efter.sp_sjonk": [["0,60", "0,40"], "Spänningen sjönk från 0,60 till 0,40 under passet. Det är du som fick ned den."],
  "efter.sp_steg": [["0,40", "0,60"], "Spänningen steg från 0,40 till 0,60. Nästa gång: sakta ned innan hästen hinner låsa sig."],
  "efter.sp_still": [["0,40"], "Spänningen låg still kring 0,40."],
  "efter.lg_upp": [["0,30", "0,50", "Chaplin"], "Lösgjordheten gick 0,30 → 0,50. Chaplin släppte ryggen."],
  "efter.lg_ned": [["0,50", "0,30", "Chaplin"], "Lösgjordheten föll 0,50 → 0,30. Chaplin höll emot mot slutet."],
  "efter.rang_upp": [["Chaplin", "0,50"], "Chaplin minns passet. Förtroendet er emellan steg till 0,50."],
  "efter.rang_ned": [["0,40"], "Förtroendet sjönk till 0,40. Det byggs långsamt och tappas fort — som hos människor."],
  "efter.lamnade": [["sten i hoven"], "Du lämnade sten i hoven i morse. Det följer med till imorgon."],
  "efter.och": [[], "och"],
  "efter.fard_sits": [[], "Sits"], "efter.fard_hand": [[], "Hand"],
  "efter.fard_kansla": [[], "Känsla"], "efter.fard_skotsel": [[], "Hästkunskap"],
  "efter.varfor_sits": [[], "Du satt still. Mjukheten låg över 0,62 stora delar av passet."],
  "efter.varfor_hand": [[], "Tygeln låg i det mjuka bandet — varken slak eller hård."],
  "efter.varfor_kansla": [[], "Du fick ned hästens spänning medan du red. Det är timing."],
  "efter.varfor_skotsel": [[], "Skötseln i morse höll måttet."],
  "efter.inget_vaxte": [[], "Ingenting växte den här gången. Färdigheter växer inte medan hästen är spänd över 0,70 — då lär man sig fel saker."],
  "efter.inget_vaxte_lugn": [[], "Ingenting växte den här gången. Färdigheterna växer när hästen går framåt i lagom tempo en stund."],
  "efter.hamtningar": [["<b>23</b>"], "<b>23</b> gånger fick du hämta hem hästen"],
  "efter.hamtning_en": [[], "En gång fick du hämta hem hästen"],
  "efter.utanfor": [[14], ", och 14 sekunder red du utanför tempobandet"],
  "efter.nyborjare": [["<b>31</b>"], "Samma häst, samma dag, utan din sits och känsla: ungefär <b>31</b>."],
  "efter.nasta": [["<b>18</b>"], "Nästa pass, med det du lärde dig idag: ungefär <b>18</b>."],
  "efter.amplitud": [["<b>12 %</b>"], "Handen får darra <b>12 %</b> mer innan mjukheten faller."],
  "efter.forberett": [["Chaplin"], "Idag hade ridläraren gjort i ordning Chaplin åt dig."],
  "efter.sjalv": [[], "Nästa gång gör du det själv"],
  "efter.sjalv_hur": [[], "— visitera, rykta, kratsa och sadla. Det du gör där avgör hur hästen går."],
};
for (const [n, [a, sv]] of Object.entries(efSv))
  saga(W.sprakText(n, "sv", ...a) === sv && W.sprakText(n, "en", ...a) !== sv
    && (efterKod.includes(`"${n}"`) || (/^efter\.(fard|varfor)_/.test(n)
      && efterKod.includes(`"${n.replace(/_\w+$/, "_")}"+k.id`))),
    `${n}: svenskan är skärmens text, engelskan egen, och efter.js läser nyckeln`);
/* Kvittots utfällbara rad (#473): innehållet är på spelarens språk, så
   raden får inte lova svenska, och ett (1) får egen mening. */
saga(!/swedish/i.test(W.sprakText("hud.ritt_detaljer", "en")), "«Mer om passet» säger inte att innehållet är på svenska");
saga(/L\.hamtningar===1\?eS\("efter\.hamtning_en"/.test(efterKod), "en enda hämtning skrivs i ental");
saga(W.sprakText("interaktion.anvand", "sv") === "Använd", "reservordet på knappar är rättstavat");
/* Korta besked mitt i spelet (#488): färdighetssteget, ljudknappen och «ridläraren
   visar». Spelets egna funktioner körs på båda språken och texten de skriver läses. */
{
  const las = f => fs.readFileSync(path.join(ROT, f), "utf8");
  const bit = (k, fran, till) => { const i = k.indexOf(fran), j = k.indexOf(till, i);
    if (i < 0 || j < 0) throw new Error("hittar inte " + fran); return k.slice(i, j + till.length); };
  const fram = las("src/framsteg.js"), ljud = las("src/ljud.js"), spel = las("src/game.js");
  const besked = sprak => {
    const t = (n, ...a) => W.sprakText(n, sprak, ...a);
    const el = { classList: { add() {} } }, sagt = [];
    const steg = new Function("tSpr", "sparaRyttare", "document", "fard", "performance", "id",
      `let _blixtT; ${bit(fram, "const FARDIGHETER=[", "];")} ${bit(fram, "function visaFardighetsSteg", "\n}")}
       if(id===null)return FARDIGHETER.map(f=>f.id); visaFardighetsSteg(id);`);
    const kor = id => steg(t, () => {}, { getElementById: () => el }, () => ({ [id]: 0.2 }), { now: () => 0 }, id);
    const rader = {};
    for (const id of kor(null)) { kor(id); rader[id] = el.textContent; }
    new Function("tSpr", "saga", "ljudAmbiens",
      `const LJUD={pa:true}; ${bit(ljud, "function ljudToggle", "\n}")} ljudToggle(); ljudToggle();`)(t, x => sagt.push(x), () => {});
    new Function("tSpr", "saga", `const G={auto:false}; ${bit(spel, "function sprBesked", "\n}")}
      const kor=c=>{switch(c){${bit(spel, 'case"KeyP":', "break;")}}}; kor("KeyP"); kor("KeyP");`)(t, x => sagt.push(x));
    return { rader, sagt };
  };
  const sv = besked("sv"), en = besked("en"), ider = Object.keys(sv.rader);
  saga(ider.length === 4 && sv.rader.hand === "Hand 20 — Mjuk tygelkontakt" && en.rader.hand === "Hands 20 — Soft rein contact",
    "färdighetssteget under ritten följer spelarens språk", en.rader.hand);
  for (const id of ider) saga(en.rader[id].startsWith(W.sprakText("efter.fard_" + id, "en") + " 20 — ")
    && en.rader[id].split("— ")[1] !== sv.rader[id].split("— ")[1] && !/[åäöÅÄÖ]|fard\./.test(en.rader[id]),
    `färdighetssteget ${id}: kvittots namn och egen engelska`, en.rader[id]);
  saga(sv.sagt.join("|") === "Ljudet är av.|Ljudet är på.|Jag visar. Titta på vägen jag väljer.|Din tur.",
    "ljudet och «ridläraren visar» på svenska, utan tangent", sv.sagt.join(" | "));
  saga(en.sagt.join("|") === "Sound is off.|Sound is on.|I'll show you. Watch the path I choose.|Your turn.",
    "ljudet och «ridläraren visar» på engelska, utan tangent", en.sagt.join(" | "));
}
/* Färdigheternas namn och skälen: svenskan är källornas text ordagrant. */
const framKod = fs.readFileSync(path.join(ROT, "src/framsteg.js"), "utf8");
for (const [, id, namn] of framKod.matchAll(/\{id:"(\w+)",\s*namn:"([^"]+)"/g))
  saga(W.sprakText("efter.fard_" + id, "sv") === namn,
    `efter.fard_${id}: svenskan är färdighetens namn i framsteg.js`);
for (const [, id, sv] of efterKod.matchAll(/^\s*(\w+):\s*"([^"]+)",$/gm))
  saga(W.sprakText("efter.varfor_" + id, "sv") === sv,
    `efter.varfor_${id}: svenskan är reserven i efter.js`);
/* De hårdkodade svenska raderna får inte stå kvar som enda väg. */
const efterRader = efterKod.slice(efterKod.indexOf("function efterHastRader"));
saga(!/(^|[^\p{L}])Hon (släppte|höll|minns)/u.test(efterRader)
  && !/rad\.push\(\{txt:`/.test(efterRader)
  && !/>\$\{h\.namn\} idag</.test(efterRader)
  && !/\} växte</.test(efterRader)
  && !/replace\("\.",","\); \}/.test(efterKod),
  "ingen rad i sammanfattningen står kvar utanför nyckeln, och inget «Hon» om hästen");
const larKod = fs.readFileSync(path.join(ROT, "src/larare.js"), "utf8");
const larOmd = larKod.slice(larKod.indexOf("function lararOmdome"), larKod.indexOf("installeraUgnetaSaga();"));
const larSv = {
  "larare.omd_battre": "<b>handen</b> blev tydligt bättre. Nästa pass går vi vidare.",
  "larare.omd_mesta": "<b>handen</b> fungerade större delen av passet. Bra grund.",
  "larare.omd_ibland": "<b>handen</b> fungerade ibland. Nästa gång tränar vi samma sak igen.",
  "larare.omd_tid": "<b>handen</b> behöver mer tid. Vi tar en sak i taget nästa pass.",
};
for (const [n, sv] of Object.entries(larSv))
  saga(W.sprakText(n, "sv", "<b>handen</b>") === sv && W.sprakText(n, "en", "<b>handen</b>") !== sv
    && larOmd.includes(`S("${n}"`),
    `${n}: ridlärarens omdöme går genom nyckeln, svenskan ordagrann`);
/* Varje tema i FOKUS har ett namn på båda språken; svenskan är temats
   namn gement, precis som omdömet visade det. */
const teman = [...larKod.matchAll(/\{id:"(\w+)",namn:"([^"]+)"/g)];
saga(teman.length === 6, "ridläraren har sex teman", String(teman.length));
for (const [, id, namn] of teman)
  saga(W.sprakText("larare.tema_" + id, "sv") === namn.toLowerCase()
    && W.sprakText("larare.tema_" + id, "en") !== namn.toLowerCase(),
    `larare.tema_${id}: svenskan är temats namn gement, engelskan egen`);
saga(larOmd.includes('S("larare.tema_"+LARARE.start.id') && !/return `<b>/.test(larOmd),
  "ridlärarens omdöme har ingen egen hårdkodad retur");

/* 19. Ridlärarens hästkort i hästvalet (#376). Varje text på kortet går
       genom nyckeln, svenskan är den gamla texten. Redovisat undantag: fyra
       motiveringar som sa «han» säger hästens namn (ordvalsregeln). */
const tilKod = scenKod.slice(scenKod.indexOf("function visaTilldelning"),
  scenKod.indexOf("/* ── Skötseln — fyra handgrepp"));
const tilSv = {
  "tilldel.lbl": [[], "Ridläraren fördelar hästarna"],
  "tilldel.lbl_tavling": [[], "Tävlingsdag · ridläraren fördelar hästarna"],
  "tilldel.du_far": [["Jack"], "Du får Jack"],
  "tilldel.kanslighet": [[], "Känslighet"], "tilldel.forlater": [[], "Förlåter"],
  "tilldel.framat": [[], "Framåt"], "tilldel.maxhojd": [[], "Maxhöjd"],
  "tilldel.motiv_forsta": [[], "Din första dag. Jack är känslig men ärlig — är du lugn, är Jack lugn."],
  "tilldel.motiv_std": [[], "Rid som du red senast — fast bättre."],
  "tilldel.tav_hopp": [["Klass 1 · 0,60 m", "Jack", "Jack"], "Tävlingsdag — Klass 1 · 0,60 m i Påskhoppet. Du rider Jack. Stallet gör Jack redo — du rider lugnt och rakt mot varje hinder."],
  "tilldel.tav_dressyr": [["Jack"], "Tävlingsdag — dressyr LC i ridhuset. Du rider Jack. Ren ridning slår djärv ridning i dag."],
  "tilldel.minne": [[3, "Jack", "0,40", " · dagsform senast 0,70"], "Ni har ridit 3 pass ihop — Jack minns dig (rang 0,40) · dagsform senast 0,70."],
  "tilldel.minne_form": [["0,70"], " · dagsform senast 0,70"],
  "tilldel.forsta_mote": [[], "Första gången ni möts."],
  "tilldel.rehab_rubrik": [[], "Vägen tillbaka:"],
  "tilldel.rehab": [["Jack"], "Jack är åter i tjänst efter sin skada. Första passet rids försiktigt — bara skritt och trav, säger ridläraren."],
  "tilldel.trott": [["Jack"], "Jack gick lektion alldeles nyss och är inte utvilad — det kommer märkas på dagsformen."],
  "tilldel.regel": [[], "Du väljer inte häst på en ridskola. Ridläraren tilldelar — att få rida en bättre häst är belöningen. Nästa gång du spelar får du en annan."],
  "tilldel.annan": [[], "Fråga om en annan häst"],
  "tilldel.nej": [[], "Nej. Du rider den du fått. Så fungerar det här."],
};
for (const [n, [a, sv]] of Object.entries(tilSv))
  saga(W.sprakText(n, "sv", ...a) === sv && W.sprakText(n, "en", ...a) !== sv
    && tilKod.includes(`S("${n}"`),
    `${n}: svenskan är kortets text, engelskan egen, och hästvalet läser nyckeln`);
/* Motiveringarna och egenheterna: svenskan är reserven i koden ordagrant,
   och varje häst i tabellen finns i hästlistan. */
const hastKod = fs.readFileSync(path.join(ROT, "src/spel/hastar.js"), "utf8");
const motivBlock = tilKod.slice(tilKod.indexOf("const MOTIV={"), tilKod.indexOf("};", tilKod.indexOf("const MOTIV={")));
const motivRader = [...motivBlock.matchAll(/(\w+):"([^"]+)"/g)];
saga(motivRader.length === 12, "tolv motiveringar, alla för hästar som finns", String(motivRader.length));
for (const [, id, sv] of motivRader)
  saga(W.sprakText("tilldel.motiv_" + id, "sv") === sv && W.sprakText("tilldel.motiv_" + id, "en") !== sv
    && hastKod.includes(`{id:"${id}"`),
    `tilldel.motiv_${id}: svenskan är reserven, engelskan egen, hästen finns`);
const egenBlock = tilKod.slice(tilKod.indexOf("const EGENHET={"), tilKod.indexOf("};", tilKod.indexOf("const EGENHET={")));
for (const [, id, sv] of egenBlock.matchAll(/(\w+):"([^"]+)"/g))
  saga(W.sprakText("tilldel.egen_" + id, "sv", "Jack") === `Jack ${sv}`
    && W.sprakText("tilldel.egen_" + id, "en", "Jack") !== `Jack ${sv}`,
    `tilldel.egen_${id}: svenskan är reserven, engelskan egen`);
saga(!/<span>(Känslighet|Förlåter|Framåt|Maxhöjd) </.test(tilKod)
  && !/replace\("\.",","\)/.test(tilKod.replace(/const dec=[^\n]+/, ""))
  && !/>Fråga om en annan häst</.test(tilKod),
  "ingen text på hästkortet står kvar utanför nyckeln");

/* 20. Vägen till hästen efter hästkortet (#378). hastAnvisning i game.js,
       beskedet efter knappen i hästvalet och beskedet vid hästbyte går
       genom nyckeln; svenskan är den gamla texten. */
const spelKod = fs.readFileSync(path.join(ROT, "src/game.js"), "utf8");
const anvKod = spelKod.slice(spelKod.indexOf("function hastAnvisning"),
  spelKod.indexOf("}", spelKod.indexOf('kort:S("anvisning.hage_kort"')) + 1);
const sysKod = fs.readFileSync(path.join(ROT, "src/sysslor.js"), "utf8");
const anvSv = {
  "anvisning.hasten": [[], "hästen", anvKod],
  "anvisning.box_vart": [["Jack"], "Gå till Jack i boxen", anvKod],
  "anvisning.box_hur": [[], "Följ namnskylten på boxdörren.", anvKod],
  "anvisning.box_kort": [["Jack"], "Gå till Jack i stallet", anvKod],
  "anvisning.leds_vart": [["Jack"], "Led Jack till boxen", anvKod],
  "anvisning.leds_hur": [[], "In genom stalldörren och fram till boxen.", anvKod],
  "anvisning.leds_kort": [["Jack"], "Led Jack", anvKod],
  "anvisning.hage_vart": [["Jack"], "Hämta Jack i hagen", anvKod],
  "anvisning.hage_hur": [[], "Grinden sitter på hagens västra sida, öster om stallet.", anvKod],
  "anvisning.hage_kort": [["Jack"], "Hämta Jack i hagen", anvKod],
  "anvisning.star_i_box": [["Jack", " — täcket hänger på boxdörren", "Följ namnskylten på boxdörren."],
    "Jack står i sin box inne i stallet — täcket hänger på boxdörren. Följ namnskylten på boxdörren.", tilKod],
  "anvisning.tacke_box": [[], " — täcket hänger på boxdörren", tilKod],
  "anvisning.gar_i_hagen": [["Jack", "", "Jack"], "Jack går i hagen öster om stallet. Ta grimman och hämta Jack.", tilKod],
  "anvisning.tacke_hage": [[], " — med täcke i det här vädret", tilKod],
  "anvisning.din_i_dag": [["Jack", "Följ namnskylten på boxdörren."], "Jack är din i dag. Följ namnskylten på boxdörren.", sysKod],
};
for (const [n, [a, sv, kodDel]] of Object.entries(anvSv))
  saga(W.sprakText(n, "sv", ...a) === sv && W.sprakText(n, "en", ...a) !== sv
    && kodDel.includes(`"${n}"`),
    `${n}: svenskan är den gamla texten, engelskan egen, och koden läser nyckeln`);
saga(!/(vart|hur|kort):`/.test(anvKod) && !/:"(Följ namnskylten|In genom stalldörren|Grinden sitter)/.test(anvKod),
  "ingen text i hastAnvisning står kvar utanför nyckeln");

/* 21. Spelarens reservnamn (#381). Sparfilen bär alltid «Ryttaren»;
       bara visningen går genom nyckeln, och synken läser det sparade. */
const jagKod = fs.readFileSync(path.join(ROT, "src/jag.js"), "utf8");
const synkKod = fs.readFileSync(path.join(ROT, "src/synk.js"), "utf8");
saga(W.sprakText("jag.reservnamn", "sv") === "Ryttaren"
  && W.sprakText("jag.reservnamn", "en") !== "Ryttaren",
  "jag.reservnamn: svenskan är det sparade reservnamnet, engelskan egen");
saga(jagKod.includes('function jagNamn(){ return jag().namn||"Ryttaren"; }')
  && /function jagVisaNamn\(\)\{[\s\S]*?tSpr\("jag\.reservnamn"\)/.test(jagKod)
  && jagKod.includes('${jagVisaNamn()}') && !jagKod.includes('<b class="gold">${jagNamn()}</b>')
  && efterKod.includes("jagVisaNamn()") && !efterKod.includes("jagNamn()")
  && /namn:\(typeof jagNamn==="function"\?jagNamn\(\)/.test(synkKod)
  && !synkKod.slice(synkKod.indexOf("function synkProfilRad"), synkKod.indexOf("function synkHastRader")).includes("jagVisaNamn"),
  "reservnamnet: det sparade namnet är oförändrat, visningen läser nyckeln och synken det sparade");
/* 22. Hästbytesmenyn hos ridläraren (#383). Svenskan är den gamla
       texten; menyn och promptraden läser nyckeln. */
const hbKod = sysKod.slice(sysKod.indexOf("function visaHastbyte"), sysKod.indexOf("function visaSchema"));
const varldKod = fs.readFileSync(path.join(ROT, "src/world.js"), "utf8");
const hbSv = {
  "hastbyte.lbl": [[], "Ridläraren · stallgången", hbKod],
  "hastbyte.titel": [[], "Byt häst", hbKod],
  "hastbyte.har": [["Jack"], "Du har Jack i dag. Byter du gör stallet den nya hästen redo i stället.", hbKod],
  "hastbyte.valj": [[], "Välj hästen du ska rida i dag.", hbKod],
  "hastbyte.ponny": [[], "ponny", hbKod],
  "hastbyte.hast": [[], "häst", hbKod],
  "hastbyte.din": [[], " · din i dag", hbKod],
  "hastbyte.behall": [["Jack"], "Behåll Jack", hbKod],
  "hastbyte.prompt": [["Jack"], "Byt häst hos ridläraren (du har Jack)", varldKod],
  "hastbyte.prata": [[], "Prata med ridläraren", varldKod],
};
for (const [n, [a, sv, kodDel]] of Object.entries(hbSv))
  saga(W.sprakText(n, "sv", ...a) === sv && W.sprakText(n, "en", ...a) !== sv
    && kodDel.includes(`"${n}"`),
    `${n}: svenskan är den gamla texten, engelskan egen, och koden läser nyckeln`);

/* 23. Whiteboarden: dagens schema (#385). Svenskan är den gamla texten;
       vyn läser nyckeln och ingen svensk rad står kvar utanför den. */
const schKod = sysKod.slice(sysKod.indexOf("function handelseText"));
const schSv = {
  "schema.lbl": [[], "Whiteboarden i servicedelen · dagens schema"],
  "schema.sol": [[], "Sol"], "schema.mulet": [[], "Mulet"], "schema.regn": [[], "Regn"],
  "schema.tacke": [[], " — hästarna går med täcke"],
  "schema.din_hast": [[], "Din häst i dag:"],
  "schema.galler": [[], "Schemat gäller tills lektionen börjar — ridläraren bockar av resten."],
  "schema.rad_hast": [[], "Din häst i dag — stallet gör hästen redo"],
  "schema.rad_rida": [[], "Rida nu — hästen står i ridhuset"],
  "schema.rad_lektion": [[], "Lektion — sitt upp vid sargporten i ridhuset"],
  "schema.gar_ej": [[], "Går ej i dag"],
  "schema.hovslagare": [[], "skos om — hovslagaren är här"],
  "schema.veterinar": [[], "veterinärbesök — vaccination och tandkoll"],
  "schema.skada": [["skav under sadelgjorden", 1], "vila — skav under sadelgjorden (1 pass kvar)"],
  "schema.tillbaka": [[], "Tillbaka till stallet"],
};
saga(W.sprakText("schema.skada", "en", "a girth gall", 1) === "resting — a girth gall (sessions left: 1)",
  `schema.skada: engelskan håller för ett pass (#477)`);
for (const [n, [a, sv]] of Object.entries(schSv))
  saga(W.sprakText(n, "sv", ...a) === sv && W.sprakText(n, "en", ...a) !== sv
    && schKod.includes(`"${n}"`),
    `${n}: svenskan är den gamla texten, engelskan egen, och whiteboarden läser nyckeln`);
const rytKod = fs.readFileSync(path.join(ROT, "src/ryttare.js"), "utf8");
saga(rytKod.includes('text:"skos om — hovslagaren är här"') && rytKod.includes('text:"veterinärbesök — vaccination och tandkoll"')
  && rytKod.includes("text:`vila — ${m.skada.namn} (${m.skada.passKvar} pass kvar)`"),
  "dagensHandelser: händelsernas svenska text är oförändrad (reserv och övriga läsare)");

/* 24. Profilraden i menyn (#387). Svenskan är den gamla texten; raden
       läser nyckeln. Gruppens och egenskapernas namn ingår inte. */
const jpKod = jagKod.slice(jagKod.indexOf("function jagPanelHTML"), jagKod.indexOf("function kopplaJagPanel"));
const jpSv = {
  "jagpanel.inga": [[], "inga egenskaper valda"],
  "jagpanel.kvar": [[2], " · 2 kvar att välja"],
  "jagpanel.andra": [[], "Ändra ryttare"],
};
for (const [n, [a, sv]] of Object.entries(jpSv))
  saga(W.sprakText(n, "sv", ...a) === sv && W.sprakText(n, "en", ...a) !== sv
    && jpKod.includes(`"${n}"`),
    `${n}: svenskan är den gamla texten, engelskan egen, och profilraden läser nyckeln`);
saga(!/>(inga egenskaper valda|Ändra ryttare)</.test(jpKod),
  "ingen text i profilraden står kvar utanför nyckeln");

/* 25. Gruppernas namn (#389). Svenskan är GRUPPNAMN ordagrant, engelskan
       egen, och ingen yta läser GRUPPNAMN direkt utom gruppNamn(). */
{
  const gn = {};
  const blk = rytKod.slice(rytKod.indexOf("const GRUPPNAMN={"), rytKod.indexOf("};", rytKod.indexOf("const GRUPPNAMN={")));
  for (const m of blk.matchAll(/(\w+):"([^"]+)"/g)) gn[m[1]] = m[2];
  saga(Object.keys(gn).length === 9, "GRUPPNAMN: nio grupper lästa ur ryttare.js");
  for (const [id, sv] of Object.entries(gn))
    saga(W.sprakText("grupp." + id, "sv") === sv && W.sprakText("grupp." + id, "en") !== sv,
      `grupp.${id}: svenskan är GRUPPNAMN ordagrant, engelskan egen`);
  const ytor = ["src/jag.js", "src/scenes.js", "src/game.js", "src/tavling.js", "src/ovningar.js"];
  for (const rel of ytor) {
    const k = fs.readFileSync(path.join(ROT, rel), "utf8");
    saga(!k.includes("GRUPPNAMN["), `${rel}: gruppens namn läses genom gruppNamn(), inte GRUPPNAMN direkt`);
  }
  const utanforHjalp = rytKod.replace(/function gruppNamn\(id\)\{[\s\S]*?\n\}/, "");
  saga(!utanforHjalp.includes("GRUPPNAMN["), "src/ryttare.js: bara gruppNamn() läser GRUPPNAMN");
}

/* 26. Lektionsraden under ridpasset (#391). Svenskan är den gamla texten,
       raden läser nycklarna och temats svenska namn är FOKUS-namnet gement. */
{
  const vmKod = gameKod.slice(gameKod.indexOf("function visaMoment"), gameKod.indexOf("\nfunction ", gameKod.indexOf("function visaMoment") + 10));
  const mrSv = {
    "momentrad.moment": [[2, 7, "Grupp 1"], "Moment 2 av 7 · Grupp 1"],
    "momentrad.stor": [[], " · stora banan"],
    "momentrad.utebana": [[], " · uteridbanan"],
    "momentrad.stig": [[], " · skogsstigen"],
    "momentrad.tema": [["handen"], " · tema: handen"],
  };
  for (const [n, [a, sv]] of Object.entries(mrSv))
    saga(W.sprakText(n, "sv", ...a) === sv && W.sprakText(n, "en", ...a) !== sv && vmKod.includes(`"${n}"`),
      `${n}: svenskan är den gamla texten, engelskan egen, och lektionsraden läser nyckeln`);
  saga(!/`Moment \$\{/.test(vmKod.replace(/T\("momentrad\.moment",`Moment/, "")),
    "ingen «Moment N av M» står kvar utanför nyckeln");
  for (const m of larKod.matchAll(/\{id:"(\w+)",namn:"([^"]+)"/g))
    saga(W.sprakText("larare.tema_" + m[1], "sv") === m[2].toLowerCase(),
      `larare.tema_${m[1]}: svenskan är FOKUS-namnet gement, som raden visade förut`);
}

/* 27. Skaparrutan (#393). Svenskan är den gamla texten (blanktecken i
       HTML räknas inte), rutan läser nycklarna, och valens namn är JAGVAL
       ordagrant per rad och plats. */
{
  const skKod = jagKod.slice(jagKod.indexOf("function visaSkaparen"), jagKod.indexOf("/* ── Förhandsbilden"));
  const namnKod = jagKod.slice(jagKod.indexOf("function ritaSkapNamn"), jagKod.indexOf("function jagBygg"));
  const norm = t => t.replace(/\s+/g, " ").trim();
  const skSv = {
    "skapare.valkommen": [[], "Välkommen till UBRF"],
    "skapare.din": [[], "Din ryttare"],
    "skapare.vem": [[], "Vem är du?"],
    "skapare.andra": [[], "Ändra din ryttare"],
    "skapare.intro": [[8], `Utseendet är ditt och ändrar ingenting i ridningen.
    Egenskaperna är <b>tre av 8</b>, och var och en lutar spelet en
    aning — ingen av dem gör något moment onödigt. Sju kommer ur artikeln
    <i>7 egenskaper hos en skicklig ryttare</i>, den åttonde ur Ridhandboken.`],
    "skapare.namn": [[], "Ditt namn"],
    "skapare.utseende": [[], "Utseende"],
    "skapare.egenskaper": [[], "Egenskaper"],
    "skapare.hy": [[], "Hy"], "skapare.har": [[], "Hårfärg"], "skapare.harstil": [[], "Frisyr"],
    "skapare.kavaj": [[], "Kavaj"], "skapare.byxa": [[], "Ridbyxor"], "skapare.hjalm": [[], "Hjälm"],
    "skapare.klubbband": [[], "Hjälmens gröna band är klubbens och går inte att byta."],
    "skapare.valj": [[3], `Välj <b>3</b>. Du kan ändra dem när du vill —
              de är en lutning, inte ett låst öde.`],
    "skapare.klar": [[], "Så här ser jag ut"],
    "skapare.spara": [[], "Spara"],
    "skapare.hoppa": [[], "Rid direkt — jag fixar det sen"],
    "skapare.avbryt": [[], "Avbryt"],
    "skapare.konto": [[], `Inget konto behövs för att spela — allt sparas i den här webbläsaren.
    Utseende och egenskaper går att ändra när som helst från menyn.`],
    "skapare.full": [[3], "Du bär redan 3. Ta bort en först."],
    "skapare.saknas": [[3], "Välj 3 egenskaper innan du börjar."],
  };
  for (const [n, [a, sv]] of Object.entries(skSv))
    saga(norm(W.sprakText(n, "sv", ...a)) === norm(sv) && W.sprakText(n, "en", ...a) !== W.sprakText(n, "sv", ...a)
      && skKod.includes(`"${n}"`),
      `${n}: svenskan är den gamla texten, engelskan egen, och skaparrutan läser nyckeln`);
  saga(W.sprakText("skapare.namnlos", "sv") === "Namnlös ryttare" && W.sprakText("skapare.namnlos", "en") !== "Namnlös ryttare"
    && namnKod.includes('"skapare.namnlos"'),
    "skapare.namnlos: svenskan är den gamla texten, och namnet under figuren läser nyckeln");
  saga(!/>(Utseende|Avbryt|Spara|Hjälm|Ridbyxor)</.test(skKod) && !skKod.includes('placeholder="Ditt namn"'),
    "ingen text i skaparrutan står kvar utanför nyckeln");
  const jc = { window: {} };
  vm.createContext(jc);
  vm.runInContext(jagKod.slice(jagKod.indexOf("const JAGVAL={"), jagKod.indexOf("/* Klubbens färg")) + "\nwindow.JAGVAL=JAGVAL;", jc);
  const JV = jc.window.JAGVAL;
  saga(JV && Object.keys(JV).length === 6, "JAGVAL: sex rader lästa ur jag.js");
  for (const [rad, lista] of Object.entries(JV || {}))
    lista.forEach(([sv], i) => saga(W.sprakText(`skapval.${rad}${i}`, "sv") === sv
      && W.SPRAK[`skapval.${rad}${i}`] && W.SPRAK[`skapval.${rad}${i}`].en,
      `skapval.${rad}${i}: svenskan är JAGVAL ordagrant («${sv}»), engelskan finns`));
  saga(/valNamn\(nyckel,i,v\[0\]\)/.test(skKod), "valen visas genom valNamn(), inte JAGVAL direkt");
}

/* 28. Ryttaregenskaperna (#395). Svenskan är EGENSKAP ordagrant, varje
       fält har egen engelska, och korten och brickorna läser egText(). */
{
  const blk = jagKod.slice(jagKod.indexOf("const EGENSKAP=["), jagKod.indexOf("const EGENSKAP_ANTAL"));
  const ec = { window: {} };
  vm.createContext(ec);
  vm.runInContext(blk + "\nwindow.EGENSKAP=EGENSKAP;", ec);
  const E = ec.window.EGENSKAP || [];
  saga(E.length === 8, "EGENSKAP: åtta egenskaper lästa ur jag.js");
  for (const e of E) for (const f of ["namn", "kort", "effekt", "varfor"]) {
    const n = `egenskap.${e.id}_${f}`;
    /* «Timing» heter samma sak på båda språken. */
    const sammaOrd = n === "egenskap.timing_namn";
    saga(W.sprakText(n, "sv") === e[f] && W.SPRAK[n] && W.SPRAK[n].en && (sammaOrd || W.SPRAK[n].en !== e[f]),
      `${n}: svenskan är EGENSKAP ordagrant, engelskan egen`);
  }
  const skKod = jagKod.slice(jagKod.indexOf("function visaSkaparen"), jagKod.indexOf("function kopplaSkaparen"));
  const jpKod2 = jagKod.slice(jagKod.indexOf("function jagPanelHTML"), jagKod.indexOf("function kopplaJagPanel"));
  saga(!/\$\{e\.(namn|kort|effekt|varfor)\}/.test(skKod + jpKod2),
    "skaparkorten och profilradens brickor läser egenskapernas text genom egText()");
}

/* 26. Huvudmenyn på webben. Svenskan är menyns gamla text ordagrant, engelskan
       egen, och menyn läser nycklarna. Spelets namn «Ridskolan» står kvar. */
{
  const scKod = fs.readFileSync(path.join(ROT, "src/scenes.js"), "utf8");
  const mKod = scKod.slice(scKod.indexOf("function visaMeny"), scKod.indexOf("function visaIngenHastIdag"));
  const mSv = {
    "meny.intro_forsta": [[], "Styr, driv på och bromsa — mer behöver du inte för att rida. Ridläraren visar dig resten."],
    "meny.intro": [[], "Styr, driv på och bromsa. Hästen svarar på dig."],
    "meny.rid_nu": [[], "Rid nu"],
    "meny.till_stallet": [[], "Till stallet"],
    "meny.utforska": [[], "Gå runt på UBRF"],
    "meny.tavling": [[], "Tävlingsdag"],
    "meny.bok": [[], "Träningsboken"],
    "meny.dagens": [["Grupp 2"], "Dagens lektion: Grupp 2"],
    "meny.sadlat": [[], " · ridläraren har sadlat åt dig idag"],
  };
  for (const [n, [a, sv]] of Object.entries(mSv))
    saga(W.sprakText(n, "sv", ...a) === sv && W.sprakText(n, "en", ...a) !== sv
      && mKod.includes(`"${n}"`),
      `${n}: svenskan är menyns gamla text, engelskan egen, och menyn läser nyckeln`);
  saga(!/>(Rid nu|Till stallet|Gå runt på UBRF|Tävlingsdag|Träningsboken)</.test(mKod),
    "ingen knapptext i menyn står kvar utanför nyckeln");
  saga(mKod.includes("<h1>Ridskolan</h1>"), "spelets namn «Ridskolan» står oöversatt i menyn");
}

/* 26b. «Ingen häst för dig i dag». Skärmen läser nycklarna, listan delar text
        med schemat, och ingen text ber om skötsel som togs bort 2026-10-04. */
{
  const scKod = fs.readFileSync(path.join(ROT, "src/scenes.js"), "utf8");
  const iKod = scKod.slice(scKod.indexOf("function visaIngenHastIdag"), scKod.indexOf("function visaTilldelning"));
  for (const n of ["tilldel.lbl", "tilldel.ingen_rubrik", "tilldel.ingen_text", "tilldel.ingen_fot", "schema.gar_ej", "schema.tillbaka"])
    saga(W.SPRAK[n] && W.sprakText(n, "en") !== W.sprakText(n, "sv") && iKod.includes(`"${n}"`),
      `${n}: finns på båda språken och läses av «Ingen häst för dig i dag»`);
  saga(iKod.includes("handelseText(e)") && !/\$\{e\.text\}/.test(iKod), "varför hästarna vilar står på spelarens språk");
  saga(/VISITFYND_EN\[/.test(sysKod.slice(sysKod.indexOf("function handelseText"), sysKod.indexOf("function visaSchema"))),
    "ett sparat fynd skrivs med katalogens engelska text för en engelsk spelare");
  saga(!/>\s*[^<$\s]*[åäöÅÄÖ][^<$]*</.test(iKod.replace(/\$\{S\([^\n]*?\)\}/g, "")), "ingen svensk text står kvar utanför nycklarna");
  saga(!/sköta/.test(W.sprakText("tilldel.ingen_fot", "sv")) && !/groom|care for/.test(W.sprakText("tilldel.ingen_fot", "en")),
    "beskedet ber inte om manuell skötsel");
}

/* 27. Tävlingsvalet från menyn. Svenskan är skärmens gamla text, engelskan
       egen, och skärmen läser nycklarna. */
{
  const tvKod = fs.readFileSync(path.join(ROT, "src/tavling.js"), "utf8");
  const vKod = tvKod.slice(tvKod.indexOf("function visaTavlingsval"), tvKod.indexOf("function sittUpp("));
  const tSv = {
    "tavval.lbl": [[], "Klubbtävling · anmälan i sekretariatet"],
    "tavval.rubrik": [[], "Tävlingsdag på UBRF"],
    "tavval.intro": [[], "Du rider den häst ridläraren ger dig. Stallet gör hästen redo åt dig, precis som en vanlig dag. Domarna bedömer ritten."],
    "tavval.hopp_rubrik": [[], "Påskhoppet — bedömning A, i ridhuset"],
    "tavval.hopp_last": [["Grupp 2"], "Rids av hoppgruppen. Du rider i Grupp 2 — vägen dit går genom lektionerna."],
    "tavval.dress_rubrik": [[], "Dressyr LC — i ridhuset"],
    "tavval.dress_start": [[], "Starta i Dressyr LC"],
    "tavval.dress_last": [[], "Öppen från grupp 3. Programmet kräver säkra fattningar."],
    "tavval.tillbaka": [[], "Tillbaka"],
  };
  for (const [n, [a, sv]] of Object.entries(tSv))
    saga(W.sprakText(n, "sv", ...a) === sv && W.sprakText(n, "en", ...a) !== sv
      && vKod.includes(`"${n}"`),
      `${n}: svenskan är tävlingsvalets gamla text, engelskan egen, och skärmen läser nyckeln`);
  saga(!/>\s*(Tillbaka|Starta i Dressyr LC|Tävlingsdag på UBRF)\s*</.test(vKod),
    "ingen text i tävlingsvalet står kvar utanför nyckeln");
}

/* 28. Kontopanelen i menyn (#410). Svenskan är panelens gamla text,
       engelskan egen, och synk.js läser nycklarna. */
{
  const kKod = fs.readFileSync(path.join(ROT, "src/synk.js"), "utf8");
  const kSv = {
    "konto.pa_rubrik": [[], "Molnet är på."],
    "konto.pa_text": [["a@b.se"], "Inloggad som a@b.se. Framstegen följer med mellan dator och surfplatta."],
    "konto.hamta": [[], "Hämta senaste"],
    "konto.logga_ut": [[], "Logga ut"],
    "konto.skapa_rubrik": [[], "Skapa ett konto"],
    "konto.logga_in": [[], "Logga in"],
    "konto.frivilligt": [[], "— frivilligt. Med konto följer framstegen med mellan dator och surfplatta. Utan konto sparas allt i den här webbläsaren, precis som förut."],
    "konto.ph_namn": [[], "Ditt namn"],
    "konto.ph_epost": [[], "E-post"],
    "konto.ph_losen_ny": [[], "Lösenord (minst 6)"],
    "konto.ph_losen": [[], "Lösenord"],
    "konto.skapa": [[], "Skapa konto"],
    "konto.har_konto": [[], "Jag har redan ett konto"],
    "konto.nytt_i_stallet": [[], "Skapa ett nytt konto i stället"],
    "konto.g_namn": [[], "Skriv ditt namn först."],
    "konto.g_epost": [[], "Skriv din e-postadress."],
    "konto.g_epost_form": [[], "Det där ser inte ut som en e-postadress."],
    "konto.g_losen": [[], "Skriv ett lösenord."],
    "konto.g_losen_kort": [[], "Lösenordet behöver vara minst sex tecken."],
    "konto.skapar": [[], "Skapar ryttaren…"],
    "konto.kunde_inte": [[], "Kunde inte skapa kontot."],
    "konto.bekrafta": [[], "Kontot är skapat. Bekräfta e-posten och logga sedan in."],
    "konto.inloggad_som": [["a@b.se"], "Inloggad som a@b.se."],
    "konto.loggar_in": [[], "Loggar in…"],
    "konto.fel_inlogg": [[], "Fel e-post eller lösenord."],
    "konto.ingen_kontakt": [[], "Ingen kontakt med servern."],
    "konto.utloggad": [[], "Utloggad. Framstegen ligger kvar i den här webbläsaren."],
    "konto.sparat": [[], "Sparat i molnet."],
    "konto.kunde_inte_spara": [[], "Kunde inte spara — framstegen ligger kvar lokalt."],
    "konto.enhet_nyast": [[], "Den här enheten var nyast — molnet uppdaterat."],
    "konto.hamtat": [[], "Hämtat från molnet."],
    "konto.ingen_kontakt_lokalt": [[], "Ingen kontakt — spelar vidare lokalt."],
  };
  for (const [n, [a, sv]] of Object.entries(kSv))
    saga(W.sprakText(n, "sv", ...a) === sv && W.sprakText(n, "en", ...a) !== sv
      && kKod.includes(`"${n}"`),
      `${n}: svenskan är kontopanelens gamla text, engelskan egen, och panelen läser nyckeln`);
  /* Webbspelet är spärrat på telefon (Tobias 2026-12-06, src/enhet.js), så
     rutan får inte locka till ett konto för att spela där. */
  const lovarTelefon = Object.keys(W.SPRAK).filter(k => k.startsWith("konto."))
    .filter(k => /mobil|telefon|phone/i.test(W.SPRAK[k].sv + " " + W.SPRAK[k].en));
  saga(lovarTelefon.length === 0 && !/mobilen|telefonen/i.test(kKod),
    "kontopanelen lovar inte spel på telefon", lovarTelefon.join(", "));
  const pKod = kKod.slice(kKod.indexOf("function synkPanelHTML"), kKod.indexOf("function kopplaSynkPanel"));
  saga(!/>\s*(Skapa konto|Logga in|Logga ut|Hämta senaste|Jag har redan ett konto)\s*</.test(pKod)
    && !/placeholder="[A-ZÅÄÖ]/.test(pKod),
    "ingen knapptext eller platshållare i kontopanelen står kvar utanför nyckeln");
  /* Statusraden följer språket den ritas på, inte det den skrevs på
     (Codex #411): utloggad på engelska, byt till svenska, rita om. */
  {
    let spr = "en";
    const ns = new Function("tSpr", "localStorage", "document",
      kKod + "; return {SYNK, synkLoggaUt, synkPanelHTML, synkGranska, synkInfoText};")(
      (n, ...a) => W.sprakText(n, spr, ...a),
      { getItem: () => null, setItem() {}, removeItem() {} }, {});
    ns.synkLoggaUt();
    const en = ns.synkInfoText();
    spr = "sv";
    const html = ns.synkPanelHTML();
    saga(en === W.sprakText("konto.utloggad", "en")
      && html.includes(W.sprakText("konto.utloggad", "sv")) && !html.includes(en),
      "statusraden översätts när panelen ritas, så ett språkbyte slår igenom",
      `${en} → ${ns.synkInfoText()}`);
    ns.SYNK.info = "Server says no";
    saga(ns.synkInfoText() === "Server says no", "fel från servern visas som de kom");
  }
  saga(!/SYNK\.info\s*=\s*"[^"]/.test(kKod),
    "ingen statusrad i kontopanelen skrivs direkt på svenska");
}

/* 29. Tävlingsklassernas namn (#412). Svenskan är TAVLINGSKLASSER ordagrant,
       engelskan egen; de översatta ytorna läser namnet via klassNamn, och
       det sparade resultatet behåller det svenska namnet. */
{
  const tvKod = fs.readFileSync(path.join(ROT, "src/tavling.js"), "utf8");
  const klasser = [...tvKod.matchAll(/\{id:(\d), namn:"([^"]+)"/g)].map(m => [m[1], m[2]]);
  saga(klasser.length === 3, "TAVLINGSKLASSER har tre klasser", String(klasser.length));
  for (const [id, sv] of klasser)
    saga(W.sprakText(`tavklass.${id}`, "sv") === sv && W.sprakText(`tavklass.${id}`, "en") !== sv,
      `tavklass.${id}: svenskan är klassens namn, engelskan egen`);
  const vKod = tvKod.slice(tvKod.indexOf("function visaTavlingsval"), tvKod.indexOf("function sittUpp("));
  saga(vKod.includes("${klassNamn(k2)}") && !vKod.includes("${k2.namn}"),
    "tävlingsvalets knappar läser klassnamnet via nyckeln");
  const sKod = fs.readFileSync(path.join(ROT, "src/scenes.js"), "utf8");
  const wKod = fs.readFileSync(path.join(ROT, "src/world.js"), "utf8");
  saga(sKod.includes("klassNamn(G.tavling.klass)") && wKod.includes("klassNamn(G.tavling.klass)"),
    "tilldelningen och sargporten läser klassnamnet via nyckeln");
  const rKod = tvKod.slice(tvKod.indexOf("function visaTavlingsResultat"), tvKod.indexOf("function rosettHTML"));
  saga(/tavNamn=t\.typ==="hoppning"\?`Påskhoppet · \$\{t\.klass\.namn\}`/.test(rKod)
    && rKod.includes("SPAR.rosetter.push({tavling:tavNamn")
    && rKod.includes("klassNamn(t.klass)"),
    "resultatet sparas med det svenska namnet och rubriken visas på spelarens språk");
}

/* 30. Sekretariatet (#414). Svenskan är skärmens gamla text, engelskan
       egen, och skärmen och fel-plats-raden läser nycklarna. */
{
  const tvKod = fs.readFileSync(path.join(ROT, "src/tavling.js"), "utf8");
  const sKod = tvKod.slice(tvKod.indexOf("function visaSekretariat"), tvKod.indexOf("function byggTavlingsprogram"));
  const pKod = tvKod.slice(tvKod.indexOf("function sittUppDirekt"), tvKod.indexOf("function visaSekretariat"));
  const sSv = {
    "tavsek.lbl": [["Dressyr LC · ridhuset"], "Sekretariatet · Dressyr LC · ridhuset"],
    "tavsek.dressyr": [[], "Dressyr LC · ridhuset"],
    "tavsek.rubrik": [[], "Startordning"],
    "tavsek.nr": [[], "Nr"],
    "tavsek.ryttare": [[], "Ryttare"],
    "tavsek.hast": [[], "Häst"],
    "tavsek.hopp_text": [[], "Publiken har satt sig på läktaren och sorlet lägger sig när klockan ringer. Banan får besiktigas till fots — sedan är framridningen din."],
    "tavsek.dressyr_text": [[], "Domaren sitter i kuren vid C. När klockan ringer har du en minut på dig att komma in på medellinjen."],
    "tavsek.till_start": [[], "Framridning — till start"],
  };
  for (const [n, [a, sv]] of Object.entries(sSv))
    saga(W.sprakText(n, "sv", ...a) === sv && W.sprakText(n, "en", ...a) !== sv
      && sKod.includes(`"${n}"`),
      `${n}: svenskan är sekretariatets gamla text, engelskan egen, och skärmen läser nyckeln`);
  for (const [n, sv] of [["tavsek.plats_hopp", "Tävlingsdag — Påskhoppet rids i ridhuset. Gå dit och sitt upp på Jack."],
                          ["tavsek.plats_dressyr", "Tävlingsdag — dressyren rids i ridhuset. Gå dit och sitt upp på Jack."]])
    saga(W.sprakText(n, "sv", "Jack") === sv && W.sprakText(n, "en", "Jack") !== sv
      && pKod.includes(`"${n}"`),
      `${n}: svenskan är fel-plats-radens gamla text, engelskan egen, och uppsittningen läser nyckeln`);
  saga(sKod.includes("klassNamn(t.klass)") && !sKod.includes("t.klass.namn"),
    "sekretariatets rubrik visar klassen via nyckeln");
  saga(!/>\s*(Startordning|Nr|Ryttare|Häst|Framridning — till start)\s*</.test(sKod)
    && !/\?"(Publiken|Domaren)/.test(sKod) && !/saga\(G\.tavling\.typ==="hoppning"\s*\?`/.test(pKod),
    "ingen text i sekretariatet eller fel-plats-raden står kvar utanför nyckeln");
}

/* 31. Tävlingsritten (#416). Svenskan är momentens och startbeskedets
       gamla text, engelskan egen, och programmet och beskedet läser
       nycklarna. Hoppbanans moment heter klassen via klassNamn. */
{
  const tvKod = fs.readFileSync(path.join(ROT, "src/tavling.js"), "utf8");
  const pKod = tvKod.slice(tvKod.indexOf("function byggTavlingsprogram"), tvKod.indexOf("/* ── Resultatet"));
  const slKod = gameKod.slice(gameKod.indexOf("function startaLektion"), gameKod.indexOf("\nfunction ", gameKod.indexOf("function startaLektion") + 10));
  const vmKod = gameKod.slice(gameKod.indexOf("function visaMoment"), gameKod.indexOf("\nfunction ", gameKod.indexOf("function visaMoment") + 10));
  const pSv = {
    "tavprog.skritt_namn": [[], "Framridning i skritt"],
    "tavprog.skritt_text": [[], "Skritta fram hästen på framridningen. Andas — det är samma ridning som hemma."],
    "tavprog.framridning_namn": [[], "Framridning i trav och galopp"],
    "tavprog.framridning_text": [[], "Trav och galopp på storvolt. Känn av dagsformen innan klockan ringer."],
    "tavprog.bana_text": [[75], "Din tur. Sex hinder på 75 cm — rid vägen, inte hindret. Publiken sköter sig själv."],
    "tavprog.halsning_namn": [[], "Halt och hälsning på medellinjen"],
    "tavprog.halsning_text": [[], "In vid A i skritt, halt vid X. Hälsa på domaren — ta god tid på dig."],
    "tavprog.storvolt_namn": [[], "Trav, stora volten"],
    "tavprog.storvolt_text": [[], "Arbetstrav på stora volten. Rund volt, jämn takt — det är det domaren tittar på."],
    "tavprog.serpentin_namn": [[], "Serpentin genom banan"],
    "tavprog.serpentin_text": [[], "Serpentin, tre bågar. Byt böjning över medellinjen och behåll takten."],
    "tavprog.friskritt_namn": [[], "Fri skritt på lång tygel"],
    "tavprog.friskritt_text": [[], "Fri skritt över diagonalen. Ge tygeln — sträcker hästen sig framåt-nedåt är poängen din."],
    "tavprog.galoppfattning_namn": [[], "Galoppfattning och storvolt"],
    "tavprog.galoppfattning_text": [[], "Fatta galopp i hörnet och rid storvolt. Ren fattning väger tyngst."],
    "tavprog.halsning2_namn": [[], "Avslutande halt och hälsning"],
    "tavprog.halsning2_text": [[], "Åter på medellinjen, halt och hälsning. Programmet är slut — klappa om hästen."],
  };
  for (const [n, [a, sv]] of Object.entries(pSv))
    saga(W.sprakText(n, "sv", ...a) === sv && W.sprakText(n, "en", ...a) !== sv && pKod.includes(`"${n}"`),
      `${n}: svenskan är momentets gamla text, engelskan egen, och programmet läser nyckeln`);
  /* Fri skritt sade «sträcker han sig» om vilken häst som helst; raden
     säger nu «hästen», enligt ordvalsregeln i kontroll 7. */
  saga(!pKod.includes("sträcker han sig"), "fri skritt gissar inte hästens kön");
  for (const [n, a, sv] of [["tavprog.start_hopp", ["Klass 2 · 0,75 m"], "Framridning. Sedan är det din tur i Klass 2 · 0,75 m — publiken sitter på läktaren."],
                            ["tavprog.start_dressyr", [], "Domaren sitter i kuren vid C. In på medellinjen när klockan ringer."]])
    saga(W.sprakText(n, "sv", ...a) === sv && W.sprakText(n, "en", ...a) !== sv && slKod.includes(`"${n}"`),
      `${n}: svenskan är startbeskedets gamla text, engelskan egen, och lektionsstarten läser nyckeln`);
  saga(W.sprakText("momentrad.traningsbok", "sv") === " · T öppnar övningen i träningsboken."
    && W.sprakText("momentrad.traningsbok", "en") !== W.sprakText("momentrad.traningsbok", "sv")
    && vmKod.includes(`"momentrad.traningsbok"`) && !/\?" · T öppnar/.test(vmKod),
    "momentrad.traningsbok: svenskan är den gamla hänvisningen och momentraden läser nyckeln");
  saga(pKod.includes("namn:klassNamn(t.klass)") && !pKod.includes("t.klass.namn")
    && slKod.includes("klassNamn(G.tavling.klass)") && !slKod.includes("G.tavling.klass.namn"),
    "tävlingsritten visar klassen via klassNamn");
  saga(!/(namn|text):"/.test(pKod) && !/(namn|text):`/.test(pKod)
    && !/\?`Framridning\. Sedan/.test(slKod) && !/:"Domaren sitter/.test(slKod),
    "ingen moment- eller beskedstext i tävlingsritten står kvar utanför nyckeln");
}

/* 32. Målraden under momentet (#418). Svenskan är radens gamla text
       ordagrant, engelskan egen med decimalpunkt, och funktionen läser
       nycklarna. Funktionen körs här med stubbar för mätningen, så att
       både orden och decimaltecknet prövas på riktigt. */
{
  const fsKod = fs.readFileSync(path.join(ROT, "src/framsteg.js"), "utf8");
  const start = fsKod.indexOf("function momentMalText");
  const mKod = fsKod.slice(start, fsKod.indexOf("\n}\n", start) + 2);
  const kor = (sprak, band) => {
    const win = { SPRAKET: sprak };
    const f = new Function("window", "tSpr", "momentMal", "tempoBand", "G",
      mKod + "; return momentMalText;")(
      win, (n, ...a) => W.sprakText(n, sprak, ...a),
      () => ({ krav: 0.22, hall: 6.4 }), () => band, { ride: { gangart: "skritt" } });
    return f({}, "g");
  };
  const band = { min: 1.2, max: 1.8 };
  saga(kor("sv", band) === "Håll inverkan över 0,22 och tempot mellan 1,2 och 1,8 m/s i 6 s",
    "momentmal: svenskan med tempodel är radens gamla text", kor("sv", band));
  saga(kor("sv", null) === "Håll inverkan över 0,22 i 6 s",
    "momentmal: svenskan utan tempodel är radens gamla text", kor("sv", null));
  saga(kor("en", band) === "Keep your influence above 0.22 and the tempo between 1.2 and 1.8 m/s for 6 s"
    && kor("en", null) === "Keep your influence above 0.22 for 6 s",
    "momentmal: engelskan är egen och har decimalpunkt", kor("en", band));
  saga(mKod.includes(`"momentmal.rad"`) && mKod.includes(`"momentmal.tempo"`),
    "momentMalText läser nycklarna momentmal.rad och momentmal.tempo");
  saga(!W.SPRAK_BACKLOG.some(p => p.kalla.includes("momentMalText")),
    "målraden står inte längre i SPRAK_BACKLOG");
}

/* 33. Valet efter ett försök (#424). Panelen körs med stubbar för
       overlay och återkopplingen, på båda språken och i alla lägen, så
       att både orden och nycklarna prövas på riktigt. */
{
  const rvKod = fs.readFileSync(path.join(ROT, "src/replayvy.js"), "utf8");
  const start = rvKod.indexOf("function ritaForsokVal");
  const fKod = rvKod.slice(start, rvKod.indexOf("\n}\n", start) + 2);
  const kor = (sprak, { slut = false, finns = true, nr = 1, namn = "Uppvärmning" } = {}) => {
    let html = "";
    const doc = { getElementById: () => ({ focus() {} }) };
    new Function("VAL", "LARARE", "replayFinns", "overlay", "tSpr", "document",
      "momentProvaIgen", "momentGaVidare", "momentNasta", "visaReplay", "valStang",
      fKod + "; return ritaForsokVal();")(
      { moment: { namn }, forsokNr: nr, ovningId: "x", slut }, { sistaFeedback: null },
      () => finns, (_, h) => { html = h; }, (n, ...a) => W.sprakText(n, sprak, ...a), doc,
      () => {}, () => {}, () => {}, () => {}, () => {});
    return html.replace(/<[^>]+>/g, "|").split("|").map(x => x.trim()).filter(Boolean);
  };
  const sv1 = kor("sv"), sv2 = kor("sv", { slut: true, nr: 2, finns: false });
  saga(JSON.stringify(sv1) === JSON.stringify(["Ugneta · Ridinstruktör", "Försöket är klart",
    "Du har ridit ett försök på Uppvärmning.", "Prova igen", "Se ritten", "Gå vidare"]),
    "försöksvalet: svenskan efter ett försök är panelens gamla text", JSON.stringify(sv1));
  saga(JSON.stringify(sv2) === JSON.stringify(["Ugneta · Ridinstruktör", "Momentet är klart",
    "Du har ridit klart Uppvärmning.", "Gå vidare",
    "Den här ritten spelades inte in, så det finns inget att se om."]),
    "försöksvalet: svenskan efter sista försöket är panelens gamla text", JSON.stringify(sv2));
  saga(kor("sv", { slut: true, nr: 2 }).includes("Se ritten och jämför")
    && kor("sv", { namn: "" }).includes("Du har ridit ett försök på momentet."),
    "försöksvalet: jämförknappen och reservnamnet är kvar på svenska");
  const en = [...kor("en"), ...kor("en", { slut: true, nr: 2 }), ...kor("en", { finns: false, namn: "" })];
  saga(en.includes("Try again") && en.includes("Watch the ride") && en.includes("Move on")
    && en.includes("Watch the ride and compare") && en.includes("The attempt is done")
    && en.includes("The exercise is done") && en.includes("You have ridden an attempt at the exercise.")
    && !en.some(t => /[åäöÅÄÖ]/.test(t) && !t.includes("Uppvärmning")),
    "försöksvalet: engelskan är egen och ingen svensk rad är kvar", JSON.stringify(en));
  saga(!/>(Prova igen|Gå vidare|Se ritten)</.test(fKod) && !fKod.includes("Ugneta · ridinstruktör"),
    "försöksvalet: ingen knapptext står kvar utanför nyckel");
}

/* 34. Lektionens moment (#426). Svenskan är OVNINGAR:s namn och första
       utförandepunkt ordagrant och de fasta momentens gamla text; varje
       moment en lektion kan bygga bär en nyckel, och visningen går genom
       momentVisning(). Lektionerna byggs här på riktigt, för alla grupper,
       platser och frön, så att inget moment slinker förbi. */
{
  const ovKod = fs.readFileSync(path.join(ROT, "src/ovningar.js"), "utf8");
  const ut = (namn) => { const a = ovKod.indexOf(namn); return ovKod.slice(a, ovKod.indexOf("\n}\n", a) + 2); };
  const blk = (start, slut) => ovKod.slice(ovKod.indexOf(start), ovKod.indexOf(slut, ovKod.indexOf(start)) + slut.length);
  const ovningar = blk("const OVNINGAR=[", "\n];");
  const nivaidx = ovKod.slice(ovKod.indexOf("const NIVAIDX="), ovKod.indexOf("\n", ovKod.indexOf("const NIVAIDX=")));
  const GRUPPSTEGE = ["ledlektion","knatte","minior","grupp1","grupp2","grupp3","grupp4","grupp5","hoppgrupp"];
  const bygg = (sprak) => new Function("GRUPPSTEGE", "tSpr", "window",
    `${ovningar}\n${nivaidx}\n${ut("function byggLektion")}\n${ut("function momentVisning")}\n` +
    "return {OVNINGAR, byggLektion, momentVisning};")(
    GRUPPSTEGE, (n, ...a) => W.sprakText(n, sprak, ...a), { SPRAK: W.SPRAK });
  const SV = bygg("sv"), EN = bygg("en");
  saga(SV.OVNINGAR.length >= 16, "lekmoment: OVNINGAR lästa ur ovningar.js", `${SV.OVNINGAR.length} övningar`);
  for (const o of SV.OVNINGAR) {
    const k = `lekmoment.${o.id}`;
    saga(W.sprakText(k + ".namn", "sv") === o.namn && W.sprakText(k + ".text", "sv") === o.utforande[0]
      && W.SPRAK[k + ".namn"] && W.SPRAK[k + ".namn"].en !== o.namn
      && W.SPRAK[k + ".text"] && W.SPRAK[k + ".text"].en !== o.utforande[0],
      `${k}: svenskan är OVNINGAR ordagrant, engelskan egen`);
  }
  const moment = [];
  for (const g of GRUPPSTEGE) for (const plats of ["ridhus", "stor", "utebana", "stig"])
    for (let seed = 0; seed < 40; seed++) moment.push(...SV.byggLektion(g, seed, plats));
  const utan = moment.filter(m => !m.sprak || !W.SPRAK[m.sprak + ".namn"] || !W.SPRAK[m.sprak + ".text"]);
  saga(moment.length > 0 && utan.length === 0, "lekmoment: varje byggt moment har nyckel i katalogen",
    [...new Set(utan.map(m => m.id))].join(", "));
  const avvik = moment.filter(m => {
    const sv = SV.momentVisning(m);
    return sv.namn !== m.namn || sv.text !== m.text;
  });
  saga(avvik.length === 0, "lekmoment: svenskan i visningen är momentets gamla text ordagrant",
    [...new Set(avvik.map(m => m.id))].join(", "));
  const enSv = moment.filter(m => { const e = EN.momentVisning(m); return e.namn === m.namn || e.text === m.text; });
  saga(enSv.length === 0, "lekmoment: engelskan i visningen är egen för varje moment",
    [...new Set(enSv.map(m => m.id))].join(", "));
  const tav = { id: "halsning", namn: "Halt and salute", text: "In at A", tid: 14 };
  saga(EN.momentVisning(tav).namn === tav.namn && SV.momentVisning(null).namn === "",
    "lekmoment: moment utan nyckel (tävlingens) visas som de är");
  const gKod = fs.readFileSync(path.join(ROT, "src/game.js"), "utf8");
  const sKod = fs.readFileSync(path.join(ROT, "src/scenes.js"), "utf8");
  const rKod = fs.readFileSync(path.join(ROT, "src/replayvy.js"), "utf8");
  saga(!/textContent=m\.(namn|text)\b/.test(gKod) && !/saga\(m\.text/.test(gKod)
    && !sKod.includes("<li>${m.namn}</li>") && !/return m\?m\.namn:k/.test(sKod)
    && !/const namn = m\.namn \|\|/.test(rKod),
    "lekmoment: momentraden, resultatlistan och försöksvalet läser inte m.namn/m.text direkt");
}

/* 35. Rittens mätare (#428). Svenskan är Skala.LABEL, gångarternas namn
       och HUD:ens gamla text ordagrant, engelskan är egen, och ingen
       svensk etikett står kvar utanför nyckel i HUD-koden. */
{
  const mKod = fs.readFileSync(path.join(ROT, "src/model.js"), "utf8");
  const lab = mKod.slice(mKod.indexOf("LABEL:{") + 6, mKod.indexOf("}", mKod.indexOf("LABEL:{")) + 1);
  const LABEL = new Function(`return ${lab};`)();
  for (const [k, sv] of Object.entries(LABEL)) {
    const p = W.SPRAK["skala." + k];
    saga(p && p.sv === sv && p.en && p.en !== sv, `skala.${k}: svenskan är Skala.LABEL ordagrant, engelskan egen`);
  }
  const GAMLA = {
    "matare.utbildningsskalan": "Utbildningsskalan", "matare.inverkan": "Inverkan",
    "matare.hjalper": "Hjälper", "matare.skankel": "Skänkel", "matare.tygel": "Tygel",
    "matare.sits": "Sits", "matare.styr": "Styr", "matare.gangart": "Gångart",
    "matare.lattridning": " · lättridning", "matare.nedsittning": " · nedsittning",
    "matare.spand": "SPÄND", "matare.fel_diagonal": "FEL DIAGONAL (Q)", "matare.spanning": "SPÄNNING",
    "matare.hast_slappnar": "Hästen slappnar av", "matare.du_mjukare": "Du blir mjukare",
  };
  for (const [n, sv] of Object.entries(GAMLA)) {
    const p = W.SPRAK[n];
    saga(p && p.sv === sv && p.en && p.en !== sv && !/[åäöÅÄÖ]/.test(p.en),
      `${n}: svenskan är den gamla texten, engelskan egen`);
  }
  const html = fs.readFileSync(path.join(ROT, "index.html"), "utf8");
  for (const sv of ["Utbildningsskalan", "Inverkan", "Hjälper", "Gångart", "Hästen slappnar av", "Du blir mjukare"])
    saga(html.includes(`>${sv}<`), `mätare: «${sv}» står kvar i index.html som reserv innan skriptet kört`);
  const gKod = fs.readFileSync(path.join(ROT, "src/game.js"), "utf8");
  const hud = gKod.slice(gKod.indexOf("/* ── HUD ── */"), gKod.indexOf("if(G.aids)for(const k in IN.kan)"));
  saga(!hud.includes("Skala.LABEL[k]}") && !/txt="(SPÄND|FEL DIAGONAL|SPÄNNING)/.test(hud)
    && !hud.includes('?" · lättridning":') && !hud.includes("textContent=g.namn")
    && !/\.toFixed\(\d\)\.replace\("\.",","\)/.test(hud),
    "mätare: ingen svensk etikett eller fast decimalkomma utanför nyckel i HUD-koden");
  const oKod = fs.readFileSync(path.join(ROT, "src/ovningar.js"), "utf8");
  saga(oKod.includes('sprBok("skala."+k,Skala.LABEL[k])') && !oKod.includes("<span>${Skala.LABEL[k]}"),
    "mätare: träningsbokens övningssida läser utbildningsskalans namn genom nyckeln");
  const wKod = fs.readFileSync(path.join(ROT, "src/world.js"), "utf8");
  const se = wKod.slice(wKod.indexOf("function sprakEtiketter"), wKod.indexOf("function ridVyEtikett"));
  saga(se.includes("matareEtiketter()"), "mätare: språkbytet skriver om mätarnas etiketter");
}

/* 36. Teorisalens frågor och svar (#430). Svenskan är FRAGOR ordagrant,
       engelskan egen, och frågan och alternativen visas genom nyckeln. */
{
  const oKod = fs.readFileSync(path.join(ROT, "src/ovningar.js"), "utf8");
  const blk = oKod.slice(oKod.indexOf("const FRAGOR=["), oKod.indexOf("];", oKod.indexOf("const FRAGOR=[")) + 1);
  const FRAGOR = new Function(`return ${blk.slice(blk.indexOf("["))};`)();
  saga(FRAGOR.length === 12 && new Set(FRAGOR.map(q => q.id)).size === FRAGOR.length,
    "teorisalen: tolv frågor med unika id");
  for (const q of FRAGOR) {
    const p = W.SPRAK["teori.q." + q.id];
    let ok = p && p.sv === q.f && p.en && p.en !== q.f;
    q.alt.forEach((a, i) => {
      const pa = W.SPRAK[`teori.q.${q.id}.alt${i}`];
      ok = ok && pa && pa.sv === a && pa.en;
    });
    saga(ok, `teori.q.${q.id}: frågan och alla tre svaren, svenskan ordagrant, engelskan finns`);
  }
  const fr = oKod.slice(oKod.indexOf("function visaFraga"), oKod.indexOf("function visaFraga") + 4000);
  saga(fr.includes("${fragaText(q)}") && fr.includes("${altText(q,i)}") && fr.includes("altText(q,q.ratt)")
    && !fr.includes("${q.f}") && !fr.includes("${q.alt[i]}") && !fr.includes("q.alt[q.ratt]"),
    "teorisalen: frågan, alternativen och rätta svaret visas genom nyckeln");
  saga(!/swedish/i.test(W.sprakText("teori.lbl_fraga", "en", 1, 3)),
    "teorisalen: den engelska rubriken säger inte längre att frågorna är på svenska");
}

/* 37. Träningsbokens kunskapskapitel (#432). Svenskan är KUNSKAP ordagrant,
       engelskan egen, och rubrik, text och källa visas genom nyckeln. */
{
  const oKod = fs.readFileSync(path.join(ROT, "src/ovningar.js"), "utf8");
  const blk = oKod.slice(oKod.indexOf("const KUNSKAP=["), oKod.indexOf("];", oKod.indexOf("const KUNSKAP=[")) + 1);
  const KUNSKAP = new Function(`return ${blk.slice(blk.indexOf("["))};`)();
  saga(KUNSKAP.length === 11 && new Set(KUNSKAP.map(k => k.id)).size === KUNSKAP.length,
    "träningsboken: elva kunskapskapitel med unika id");
  for (const k of KUNSKAP) {
    const ok = ["titel", "text", "kalla"].every(f => {
      const p = W.SPRAK[`bok.k.${k.id}.${f}`];
      return p && p.sv === k[f] && p.en && p.en !== k[f];
    });
    saga(ok, `bok.k.${k.id}: rubrik, text och källa, svenskan ordagrant, engelskan egen`);
  }
  const lista = oKod.slice(oKod.indexOf("function visaTraningsbok"), oKod.indexOf("function visaTraningsbok") + 600);
  const sida = oKod.slice(oKod.indexOf("function visaKunskap"), oKod.indexOf("function visaOvning"));
  saga(lista.includes('${kapText(K,"titel")}') && !lista.includes("${K.titel}")
    && sida.includes('${kapText(K,"titel")}') && sida.includes('${kapText(K,"text")}') && sida.includes('kapText(K,"kalla")')
    && !sida.includes("${K.titel}") && !sida.includes("${K.text}"),
    "träningsboken: kapitlens rubrik, text och källa visas genom nyckeln");
  saga(!/in Swedish/i.test(W.sprakText("bok.inledning", "en")),
    "träningsboken: den engelska inledningen säger inte längre att något är kvar på svenska");
}

/* 38. Träningsbokens övningar (#435): namn, gångart, grupp och syfte visas
       genom nyckeln. Syftets svenska är OVNINGAR ordagrant, engelskan egen. */
{
  const oKod = fs.readFileSync(path.join(ROT, "src/ovningar.js"), "utf8");
  const a = oKod.indexOf("const OVNINGAR=[");
  const OVN = new Function(`${oKod.slice(a, oKod.indexOf("\n];", a) + 3)} return OVNINGAR;`)();
  saga(OVN.length === 16 && new Set(OVN.map(o => o.id)).size === 16, "träningsboken: sexton övningar med unika id");
  const GANG = new Function(`return ${/const OVN_GANGART=(\{[^}]*\})/.exec(oKod)[1]};`)();
  const egen = k => W.SPRAK[k] && W.SPRAK[k].en && W.SPRAK[k].en !== W.SPRAK[k].sv;
  for (const o of OVN) {
    const s = W.SPRAK[`bok.o.${o.id}.syfte`];
    saga(s && s.sv === o.syfte && egen(`bok.o.${o.id}.syfte`) && egen(`lekmoment.${o.id}.namn`)
      && GANG[o.gangart] && W.sprakText(`gangart.${GANG[o.gangart]}`, "sv").toLowerCase() === o.gangart && egen(`bok.niva.${o.niva}`),
      `bok.o.${o.id}: syftet ordagrant på svenska, egen engelska, namn, gångart och grupp har nyckel`);
  }
  const lista = oKod.slice(oKod.indexOf("function visaTraningsbok"), oKod.indexOf("function OVNIN_ANTAL"));
  const sida = oKod.slice(oKod.indexOf("function visaOvning"), oKod.indexOf("const NIVAIDX"));
  saga(["ovnNamn(o)", "ovnGang(o)", "ovnNiva(o)"].every(x => lista.includes("${" + x + "}"))
    && sida.includes("${ovnNamn(o)}") && sida.includes("${ovnSyfte(o)}") && sida.includes("ovnGang(o),ovnNiva(o))")
    && ![lista, sida].some(k => /\$\{o\.(namn|gangart|niva|syfte)\}/.test(k)),
    "träningsboken: övningarnas namn, gångart, grupp och syfte visas genom nyckeln");
}

/* 39. Övningarnas steg och vanliga fel (#437). Svenskan är OVNINGAR ordagrant,
       engelskan egen, och första steget är lektionens rad. Sidan ritas på
       riktigt på båda språken, så en rad som visas utanför nyckeln syns. */
{
  const oKod = fs.readFileSync(path.join(ROT, "src/ovningar.js"), "utf8");
  const rita = (sprak, id) => {
    let html = "";
    new Function("overlay", "tSpr", "Skala", "document", `${oKod}\nvisaOvning(${JSON.stringify(id)},"meny");`)(
      (_, h) => { html = h; }, (n, ...a) => W.sprakText(n, sprak, ...a),
      { LABEL: {} }, { getElementById: () => ({}), querySelectorAll: () => [] });
    return [...html.matchAll(/<li>(.*?)<\/li>/g)].map(m => m[1]);
  };
  const a = oKod.indexOf("const OVNINGAR=[");
  const OVN = new Function(`${oKod.slice(a, oKod.indexOf("\n];", a) + 3)} return OVNINGAR;`)();
  for (const o of OVN) {
    const nycklar = [`lekmoment.${o.id}.text`,
      ...o.utforande.slice(1).map((_, i) => `bok.o.${o.id}.steg${i + 2}`),
      ...o.fel.map((_, i) => `bok.o.${o.id}.fel${i + 1}`)];
    const svenska = [...o.utforande, ...o.fel];
    const finns = nycklar.every((k, i) => W.SPRAK[k] && W.SPRAK[k].sv === svenska[i]
      && W.SPRAK[k].en && W.SPRAK[k].en !== svenska[i] && !/[åäöÅÄÖ]/.test(W.SPRAK[k].en));
    saga(finns && rita("sv", o.id).join("|") === svenska.join("|")
      && rita("en", o.id).join("|") === nycklar.map(k => W.SPRAK[k]?.en).join("|"),
      `bok.o.${o.id}: stegen och felen ordagrant på svenska, egen engelska, och sidan visar dem genom nyckeln`);
  }
}

/* 40. Hoppningens besked (#439). Modellen körs på riktigt över avstånd,
       steg, höjder och utfall; varje rad den ger ska ha en nyckel vars svenska
       är raden ordagrant, och engelskan ska vara egen. */
{
  const mKod = fs.readFileSync(path.join(ROT, "src/model.js"), "utf8");
  const blk = mKod.slice(mKod.indexOf("const Approach={"), mKod.indexOf("\n};", mKod.indexOf("const Approach={")) + 3);
  const A = new Function("clamp", `${blk} return Approach;`)((x, a, b) => Math.min(b, Math.max(a, x)));
  const sedda = new Set(), daliga = new Set();
  const prova = (text, nyckel, args) => {
    sedda.add(nyckel);
    const en = W.sprakText(nyckel, "en", ...args);
    if (!W.SPRAK[nyckel] || W.sprakText(nyckel, "sv", ...args) !== text || en === text || /[åäöÅÄÖ%]/.test(en)
      || /\b1 strides\b/.test(en)) daliga.add(`${nyckel}: ${text}`);
  };
  for (let steg = 0; steg <= 4; steg += 0.2) for (let avst = 0; avst <= 26; avst += 0.05) {
    const l = A.los(avst, steg, 0.6); prova(l.rad, l.nyckel, l.args || ["saknas"]);
  }
  for (const kval of [0.1, 0.5, 0.9]) for (const hojd of [0.4, 1.3]) for (const kap of [0, 0.7])
    for (let r = 0; r < 1; r += 0.01) {
      const u = A.utfall(kval, hojd, kap, 0.6, 1, 0, () => r); prova(u.kommentar, u.nyckel, []);
    }
  const modell = Object.keys(W.SPRAK).filter(k => new RegExp(`"${k.replace(/_ett$/, "")}"`).test(blk));
  saga(daliga.size === 0, "hoppningen: varje rad modellen ger har nyckel, svenskan ordagrant, engelskan egen", [...daliga].slice(0, 4).join(" | "));
  saga(modell.length === 17 && modell.every(k => sedda.has(k)), "hoppningen: provet når alla modellens rader",
    `${sedda.size} av ${modell.length}, missade: ${modell.filter(k => !sedda.has(k)).join(", ")}`);
  const bana = gameKod.slice(gameKod.indexOf("function stegaBana"), gameKod.indexOf("function flash("))
    + gameKod.slice(gameKod.indexOf("function avslutaBana"), gameKod.indexOf("passSlut();", gameKod.indexOf("function avslutaBana")));
  saga(!/textContent=los\.rad|saga\(utfall\.kommentar|flash\("|<span>[A-ZÅÄÖ]|saga\(dom\.utesluten\?`/.test(bana),
    "hoppningen: ingen rad visas utanför nyckeln");
  for (const m of bana.matchAll(/sprBesked\("([\w.]+)",(?:"([^"]*)"|`([^`]*)`)/g)) {
    const p = W.SPRAK[m[1]], sv = (m[2] ?? m[3]).replace(/\$\{[^}]*\}/g, "%s");
    saga(p && p.sv === sv && p.en && p.en !== p.sv, `${m[1]}: svenskan är den gamla texten, engelskan egen`);
  }
}

/* 41. Vägvisarens etikett (#441). Utan utdelad häst visar den uppdragets
       rubrik, och på tävlingsdagen stod den på svenska för alla. Kedjan körs
       på riktigt på båda språken i varje läge spelaren kan nå till fots;
       hagen och ledningen till boxen nås inte och är inte med. */
{
  const uKod = fs.readFileSync(path.join(ROT, "src/uppdrag.js"), "utf8");
  const rubriker = sprak => new Function("tSpr", `const window=undefined, HORSES={jack:{namn:"Jack"}};
    let G={}; ${uKod}
    return [{tavling:{typ:"dressyr"}},{hastId:"jack",hastPlats:"box"},{hastId:"jack",hastPlats:"box",skotselRes:{}}]
      .map(g=>{G={scen:"gard",...g};uppdragHastPunkt=uppdragUppsittning=()=>null;return uppdragMal().rubrik;});`)(
    (n, ...a) => W.sprakText(n, sprak, ...a));
  const sv = rubriker("sv"), en = rubriker("en");
  saga(sv.join("|") === "Prata med ridläraren|Gå till Jack|Sitt upp på Jack", "vägvisaren: svenskan är den gamla texten", sv.join(" | "));
  saga(en.every((r, i) => r && r !== sv[i] && !/[åäöÅÄÖ%]/.test(r)), "vägvisaren: varje rubrik har egen engelska", en.join(" | "));
}

/* 42. Profilrutan i menyn (#447). Rutan ritas på riktigt på båda språken för
       en ny ryttare, en ritt med och utan snitt och en uteslutning. */
{
  const rKod = fs.readFileSync(path.join(ROT, "src/ryttare.js"), "utf8");
  const kod = rKod.slice(rKod.indexOf("function profilHTML"), rKod.indexOf("laddaRyttare();", rKod.indexOf("function profilHTML")));
  const rita = (sprak, historik) => {
    const knapp = { dataset: {}, classList: { add() {} } };
    const html = new Function("tSpr", "SPRAKET", "SPAR", "HORSES", "UPPFLYTT_KRAV", "gruppNamn", "document",
      `${kod}; kopplaProfil(); return profilHTML();`)((n, ...a) => W.sprakText(n, sprak, ...a), sprak,
      { historik, fortroende: { jack: { pass: 3 }, troy: { pass: 0 } }, grupp: "g", pass: 3, poang: 1 },
      { jack: { namn: "Jack" } }, 2, () => "GRUPP", { getElementById: () => knapp });
    knapp.onclick();
    return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() + " | " + knapp.textContent;
  };
  const lagen = [
    [[], "Första passet väntar."],
    [[{ hast: "jack", fel: 4, snitt: 0.75 }], "Senast: Jack — 4 fel, snitt 0,75"],
    [[{ hast: "jack", fel: 0, snitt: null }], "Senast: Jack — 0 fel"],
    [[{ hast: "jack", fel: 9, snitt: 0.5, utesluten: true }], "Senast: Jack — uteslutning, snitt 0,5"],
  ];
  for (const [h, rad] of lagen) {
    const sv = rita("sv", h), en = rita("en", h);
    saga(sv === `GRUPP · 3 pass · uppflyttning 1/2 · hästar du känner: 1 ${rad} Nollställ ryttaren | Säker? Allt raderas`,
      `profilrutan: svenskan är den gamla texten (${rad})`, sv);
    saga(!/[åäöÅÄÖ%]|\b(pass|uppflyttning|Senast|fel|snitt|uteslutning)\b|\d,\d/.test(en)
      && /sessions: 3 · moving up 1\/2 · horses you know: 1/.test(en) && /Reset rider \| Sure\?/.test(en),
      "profilrutan: engelskan är egen, utan svenska ord eller decimalkomma", en);
  }
}

/* 40. Ledning och manuell skötsel är borttagna (produktbeslut 2026-10-04).
       Texterna nedan når spelaren och bad henne om det ändå (#486). */
{
  const forbjudet = {
    sv: /sköt(a|er|t)? om|\b(led|leda|leder|rykta|borsta|mocka|fodra)\b/i,
    en: /(look|looking) after|(take|taking) (\w+ )*care|\b(lead|leading|groom|brush|muck|feed)\b/i,
  };
  const Aldrig = (n, ...a) => { for (const sp of ["sv", "en"])
    saga(!!W.SPRAK[n] && !forbjudet[sp].test(W.sprakText(n, sp, ...a)),
      `${n} (${sp}): ber inte om ledning eller manuell skötsel`, W.sprakText(n, sp, ...a)); };
  Aldrig("forb.stopp_ingen_frisk");
  Aldrig("tilldel.tav_hopp", "Klass 1", "Jack", "Jack");
  Aldrig("tilldel.ingen_text");
  Aldrig("egenskap.pondus_kort");
  Aldrig("egenskap.pondus_effekt");
}

console.log(fel ? `\n${fel} FEL` : "\nSpråkgrinden (webb): katalogen är EN sanning på båda ytorna.");
process.exit(fel ? 1 : 0);
