/* ══════════════════════════════════════════════════════════════════
   LJUSET — alla färg- och ljusvärden för 3D-scenen på ett ställe.

   Facit är referensbilderna i references/: klar solig dag, mättade
   färger, frodig natur, mjukt ljus, stiliserad 3D. Ingen grå eller
   svart himmel någonstans, inga krossade svarta skuggor — skuggan är
   färgad och mjuk.

   Justera här, ingen annanstans. Varje värde har en kommentar om vad
   det gör så att det går att skruva utan att läsa shadern.

   PROVFÖRINSTÄLLNINGARNA (Batch 1.5, Tobias 2026-11-27). Det ovan gäller
   grundförinställningarna och är oförändrat. `realUte`, `realStall` och
   `realInne` längst ner räknas i linjär färg och är det spelaren ser sedan
   2026-12-10 (`?realism=0` slår av dem). `realUte` och `realStall` följer
   3D-stilen Tobias godkände 2026-12-26 (ART_STYLE.md § Ljus och stämning):
   varmt i stallet, svalt med dis ute. `realInne` följer ridhusets foton.
   ══════════════════════════════════════════════════════════════════ */
"use strict";

const LJUS={

  /* ── Klar dag: scenens normalläge ───────────────────────────── */
  dag:{
    /* Solen står högt och något bakom vänster axel, som i förlagan. */
    sol:[-0.34,0.78,0.52],
    solFarg:"#FFF4DA",        // varmt vitt solljus
    solStyrka:0.62,           // direktljusets andel
    halvskugga:0.38,          // hur långt ljuset viker runt formen

    /* Omgivningsljuset: himmel ovanifrån, grönt återsken underifrån. */
    himmel:"#A8D6F0",
    mark:"#7FA65A",
    ambient:0.74,

    /* Himlakupolen — tre steg, aldrig grått. */
    himmelTopp:"#2E7FC4",
    himmelMitt:"#6FB6E4",
    himmelBotten:"#CDE8F7",
    solskiva:"#FFF6C9", solGloria:"#FFE070",

    /* Dimman ligger långt bort och är ljusblå, inte grå. Räckvidden är
       satt efter markplanet: det är 400 × 400, så kanten ligger ~200 m
       bort, och dimman måste vara framme där. Med de gamla 380 m tog
       marken slut mot himlen i en skarp linje vid horisonten. */
    dimFarg:"#C7E4F5", dimNara:70, dimFjarr:195, dimStyrka:0.92,

    /* Skuggan: färgad, mjuk, aldrig svart. Talen höjdes efter en
       mätning — den innersta ringen låg på 6,7 % alfa och syntes inte
       alls, och en häst utan kontaktskugga ser ut att sväva. */
    skuggAlfa:0.42, skuggFarg:"#3A5230", skuggMjukhet:0.075,

    /* Kontaktocklusion: mörkare nära marken, som i en riktig scen. */
    aoHojd:0.85, aoStyrka:0.22,

    /* Kantljus — tänder konturen och ger volym åt runda former. */
    kantFarg:"#FFF6D0", kant:0.20,

    /* Efterbehandling. */
    mattnad:1.10,             // höjd färgmättnad — över 1,15 blir gräset neon
    exponering:0.99,          // solen lyser redan; ingen extra uppljusning
    bloomTroskel:0.84,        // vad som räknas som ljust nog att blomma
    bloomStyrka:0.26,         // hur mycket glöden syns
  },

  /* ── Mulet: samma värld, dämpat ljus. Fortfarande blå himmel. ─ */
  mulet:{
    sol:[-0.28,0.84,0.46], solFarg:"#EDEFE8", solStyrka:0.40, halvskugga:0.52,
    himmel:"#C2D2DC", mark:"#7E9464", ambient:0.88,
    himmelTopp:"#6E93B4", himmelMitt:"#9FBCD2", himmelBotten:"#D8E4EC",
    solskiva:"#F4F2E4", solGloria:"#E8E6D4",
    dimFarg:"#D4E2EC", dimNara:60, dimFjarr:185, dimStyrka:0.94,
    skuggAlfa:0.24, skuggFarg:"#3E4A38", skuggMjukhet:0.075,
    aoHojd:0.90, aoStyrka:0.26,
    kantFarg:"#EAF2F6", kant:0.14,
    mattnad:1.08, exponering:1.02, bloomTroskel:0.86, bloomStyrka:0.18,
  },

  /* ── Regn: tyngre, men marken behåller sin gröna färg. ───────── */
  regn:{
    sol:[-0.24,0.86,0.44], solFarg:"#DCE4EA", solStyrka:0.30, halvskugga:0.58,
    himmel:"#A8BAC8", mark:"#6E8656", ambient:0.86,
    himmelTopp:"#55738E", himmelMitt:"#7C97AC", himmelBotten:"#B4C6D2",
    solskiva:"#E4EAEE", solGloria:"#D2DCE4",
    dimFarg:"#BCCEDA", dimNara:45, dimFjarr:170, dimStyrka:0.96,
    skuggAlfa:0.20, skuggFarg:"#33402E", skuggMjukhet:0.09,
    aoHojd:0.95, aoStyrka:0.28,
    kantFarg:"#DCE8F0", kant:0.12,
    mattnad:1.02, exponering:1.00, bloomTroskel:0.90, bloomStyrka:0.12,
  },

  /* ── Ridhuset invändigt: takfönstren ger ett svalt, jämnt ljus. ─ */
  ridhus:{
    sol:[0.22,0.92,0.30], solFarg:"#FFF0CE", solStyrka:0.46, halvskugga:0.50,
    himmel:"#D8DCE0", mark:"#8A7E62", ambient:0.82,
    himmelTopp:"#EDE9DE", himmelMitt:"#F2EEE4", himmelBotten:"#F6F2E8",
    solskiva:"#FFF8DC", solGloria:"#FFEFC0",
    dimFarg:"#E4DED0", dimNara:60, dimFjarr:180, dimStyrka:0.55,
    skuggAlfa:0.34, skuggFarg:"#4A3E2E", skuggMjukhet:0.05,
    aoHojd:1.10, aoStyrka:0.30,
    kantFarg:"#FFF4D8", kant:0.16,
    mattnad:1.12, exponering:1.04, bloomTroskel:0.84, bloomStyrka:0.22,
  },

  /* ══ DET SPELAREN SER (`?realism=0` slår av) ═══════════════════
     Gemensamt: `linjar:true` (belysningen räknas i linjärt ljus), ingen
     höjd mättnad, ingen extra exponering, och inget grönt återsken
     underifrån. Alla tal är [antagande] och trimmade mot skärmdumpar. */

  /* Ute: svalt, klart ljus och lätt dis på avstånd (ART_STYLE.md § Ljus,
     steg 1). Solen ritar tydligare former än förut, och träd och hus
     bleknar mot horisonten. Himlens botten och dimman har samma ton, annars
     syns en skarv vid horisonten. */
  realUte:{
    linjar:true,
    sol:[-0.34,0.78,0.52], solFarg:"#F3F5F8", solStyrka:0.54, halvskugga:0.52,
    himmel:"#D3DEEA", mark:"#9A9EA2", ambient:0.90,
    himmelTopp:"#93A9C0", himmelMitt:"#B1C3D4", himmelBotten:"#CBD8E4",
    solskiva:"#D8E0E8", solGloria:"#D0DBE5",
    dimFarg:"#C8D6E3", dimNara:35, dimFjarr:175, dimStyrka:0.94,
    skuggAlfa:0.28, skuggFarg:"#343C46", skuggMjukhet:0.075,
    aoHojd:0.90, aoStyrka:0.24,
    kantFarg:"#E4ECF4", kant:0.06,
    mattnad:0.95, exponering:1.00, bloomTroskel:0.92, bloomStyrka:0.10,
  },

  /* Stallet invändigt: varmt lampljus (Tobias beslut 2026-12-26, ett
     medvetet undantag från fotona som bara gäller ljusets färg och styrka).
     `solFarg` är lampornas färg och är SAMMA som Stallarmatur i
     roblox/src/server/Belysning.luau. Ytornas egna färger är orörda. */
  realStall:{
    linjar:true,
    sol:[0.10,0.97,0.22], solFarg:"#FFDBB4", solStyrka:0.52, halvskugga:0.58,
    himmel:"#F6DFCB", mark:"#CBAF98", ambient:0.92,
    himmelTopp:"#E6E6E2", himmelMitt:"#EAEAE6", himmelBotten:"#EEEEEA",
    solskiva:"#EEEEEA", solGloria:"#EEEEEA",
    dimFarg:"#D2BCA6", dimNara:40, dimFjarr:160, dimStyrka:0.35,
    skuggAlfa:0.32, skuggFarg:"#3A2F24", skuggMjukhet:0.06,
    aoHojd:1.00, aoStyrka:0.30,
    kantFarg:"#FFE4C6", kant:0.06,
    mattnad:1.00, exponering:1.00, bloomTroskel:0.88, bloomStyrka:0.20,
  },

  /* Ridhuset invändigt: fönsterband och lysrör, svalt och jämnt. */
  realInne:{
    linjar:true,
    sol:[0.22,0.92,0.30], solFarg:"#FBF7EE", solStyrka:0.40, halvskugga:0.60,
    himmel:"#E2E3E2", mark:"#A6A39C", ambient:0.90,
    himmelTopp:"#E6E6E2", himmelMitt:"#EAEAE6", himmelBotten:"#EEEEEA",
    solskiva:"#EEEEEA", solGloria:"#EEEEEA",
    dimFarg:"#D6D3CA", dimNara:60, dimFjarr:180, dimStyrka:0.45,
    skuggAlfa:0.28, skuggFarg:"#3E3A33", skuggMjukhet:0.05,
    aoHojd:1.10, aoStyrka:0.28,
    kantFarg:"#F2EEE4", kant:0.04,
    mattnad:1.00, exponering:1.00, bloomTroskel:0.90, bloomStyrka:0.12,
  },
};

/* ── Marken och naturen: samma palett som himlen är stämd mot. ─── */
const MARKFARG={
  gras:"#4E9B3A",          // mättat, aldrig neon
  grasMork:"#2F6E28",
  grasLjus:"#7CC456",
  sand:"#C9A263",          // varm ridbanesand som i förlagan
  sandMork:"#A8823E",
  sandLjus:"#DFC189",
  grus:"#A79881",
  tra:"#8B5A2B",
  faluro:"#9E2B22",        // UBRF:s röda byggnader
  knut:"#F2ECE0",          // vita knutar och foder
  plat:"#5E6470",
};

/* Lövverket: mättade höstfärger vid sidan av det gröna. */
const LOVFARG=["#4E9B3A","#3F8A30","#6BB84A","#D97B2A","#E8A33C","#C25A22"];

/* Strömbrytaren `?realism=1` (definieras i en fil som laddas före den
   här). Läses på EN rad; provet för brytaren håller listan över läsarna. */
const REALLJUS=(typeof REALISM!=="undefined")&&REALISM.pa;

/* Vilket ljus som gäller just nu. */
function ljusFor(plats,vader){
  if(REALLJUS){                                   // 3D-STILENS LJUS
    if(plats!=="ridhus")return LJUS.realUte;
    return (typeof G!=="undefined"&&G&&G.scen==="stallinne")?LJUS.realStall:LJUS.realInne;
  }
  if(plats==="ridhus")return LJUS.ridhus;
  if(vader==="regn")return LJUS.regn;
  if(vader==="mulet")return LJUS.mulet;
  return LJUS.dag;
}

/* Hexfärg som rgba-sträng — för texturerna som målas på canvas. */
function glTonRGBA(hex,a){
  const n=parseInt(hex.slice(1),16);
  return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${a})`;
}

/* Världens formspråk. "kloss" bygger häst, ryttare, figurer och träd
   av rätblock; "svept" är den äldre handbyggda geometrin. Byt här —
   allt annat läser den här raden.

   Batch 1.8 (Tobias 2026-11-27): med `?realism=1` PROVAS "svept" —
   mjuka former i stället för klossar. Standard är fortfarande "kloss".
   Raden läses när näten byggs, så valet måste vara gjort före första
   bildrutan; det är det, eftersom brytaren läses när sidan laddas. */
let STIL=REALLJUS?"svept":"kloss";
