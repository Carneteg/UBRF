/* ══════════════════════════════════════════════════════════════════
   LJUSET — alla färg- och ljusvärden för 3D-scenen på ett ställe.

   Facit är referensbilderna i references/: klar solig dag, mättade
   färger, frodig natur, mjukt ljus, stiliserad 3D. Ingen grå eller
   svart himmel någonstans, inga krossade svarta skuggor — skuggan är
   färgad och mjuk.

   Justera här, ingen annanstans. Varje värde har en kommentar om vad
   det gör så att det går att skruva utan att läsa shadern.

   FOTOLÄGET (Batch 1.5) är standard sedan 2026-12-10. Det använder
   `real…`-förinställningarna längst ner, räknade i linjär färg. Stilen
   för dem står i ART_STYLE.md, «Ljus och stämning» (Tobias 2026-12-26):
   svalt och klart ute, varmt i stallet, dagsljus i ridhuset. De fyra
   första förinställningarna hör till det gamla utseendet (`?realism=0`)
   och är oförändrade.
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

  /* ══ FOTOLÄGET, standard sedan 2026-12-10 (`?realism=0` slår av) ═══
     Gemensamt: `linjar:true` (belysningen räknas i linjärt ljus),
     ingen höjd mättnad, ingen extra exponering, och ett omgivningsljus
     utan grönt återsken — skuggsidan är grå, inte grön. Alla tal är
     [antagande], trimmade mot skärmdumpar från STALL-GANG-A bredvid
     references/buildings/stall/stall-inne-05-stallgangen.jpg. */

  /* Klart väder ute (ART_STYLE «Ljus och stämning», Tobias 2026-12-26):
     svalt, klart ljus med lätt dis på avstånd. Solen ger tydliga skuggor
     som aldrig blir svarta, och det som ligger långt bort bleknar i en
     sval blågrå ton. Nära bilden är diset orört. */
  realUte:{
    linjar:true,
    sol:[-0.42,0.66,0.52], solFarg:"#FFF6E8", solStyrka:0.62, halvskugga:0.46,
    himmel:"#D3DFEC", mark:"#9C9FA2", ambient:0.80,
    himmelTopp:"#7F9DBC", himmelMitt:"#A9BFD3", himmelBotten:"#CFDBE6",
    solskiva:"#FFF9EC", solGloria:"#E9EEF2",
    dimFarg:"#C3D1E0", dimNara:28, dimFjarr:150, dimStyrka:0.94,
    skuggAlfa:0.34, skuggFarg:"#2F3640", skuggMjukhet:0.07,
    aoHojd:0.90, aoStyrka:0.26,
    kantFarg:"#E6EEF5", kant:0.06,
    mattnad:1.00, exponering:1.00, bloomTroskel:0.92, bloomStyrka:0.10,
  },

  /* Mulet och regn ute: jämnt ljus från hela himlen, svag sol, ljusgrå
     himmel. Talen är de som `realUte` hade för allt väder före 2026-12-26. */
  realMulet:{
    linjar:true,
    sol:[-0.28,0.84,0.46], solFarg:"#F4F2EC", solStyrka:0.42, halvskugga:0.60,
    himmel:"#E2E5E8", mark:"#A3A29C", ambient:0.92,
    himmelTopp:"#AEB8C2", himmelMitt:"#C6CDD3", himmelBotten:"#DDE1E4",
    solskiva:"#D2D8DD", solGloria:"#D6DBDF",
    dimFarg:"#D3D8DC", dimNara:60, dimFjarr:185, dimStyrka:0.94,
    skuggAlfa:0.20, skuggFarg:"#3A3C3A", skuggMjukhet:0.09,
    aoHojd:0.90, aoStyrka:0.24,
    kantFarg:"#E8ECEE", kant:0.05,
    mattnad:1.00, exponering:1.00, bloomTroskel:0.92, bloomStyrka:0.10,
  },

  /* Stallet invändigt: VARM STÄMNING STYR (Tobias 2026-12-26, ART_STYLE).
     Pendlarna lyser varmare än i verkligheten. Undantaget gäller bara
     ljusets färg och styrka: lamporna sitter där de sitter på UBRF och
     ytorna bär sina egna färger. Himmelsljuset är varmt men blekare än
     lamporna, så att en vit skylt fortfarande läses som vit och en brun
     häst som brun. Motsvaras av `Stallarmatur` i Belysning.luau. */
  realStall:{
    linjar:true,
    sol:[0.10,0.97,0.22], solFarg:"#FFD9B0", solStyrka:0.54, halvskugga:0.48,
    himmel:"#F0DECF", mark:"#BFB8B1", ambient:0.78,
    himmelTopp:"#E6E6E2", himmelMitt:"#EAEAE6", himmelBotten:"#EEEEEA",
    solskiva:"#EEEEEA", solGloria:"#EEEEEA",
    dimFarg:"#CDBDAC", dimNara:40, dimFjarr:160, dimStyrka:0.35,
    skuggAlfa:0.32, skuggFarg:"#3A3028", skuggMjukhet:0.06,
    aoHojd:1.00, aoStyrka:0.30,
    kantFarg:"#FFE9C8", kant:0.05,
    mattnad:1.00, exponering:1.00, bloomTroskel:0.90, bloomStyrka:0.30,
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
  if(REALLJUS){                                   // FOTOLÄGET
    if(plats!=="ridhus")return (vader==="mulet"||vader==="regn")?LJUS.realMulet:LJUS.realUte;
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
