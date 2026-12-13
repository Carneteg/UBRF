/* ══════════════════════════════════════════════════════════════════
   DATA — hästarna (urval ur HorseRoster med ordagranna beskrivningar
   från ubrf.se/hastar), lektionen, banan och anläggningen.
   ══════════════════════════════════════════════════════════════════ */
/* HORSES bor nu i src/spel/hastar.js — delad med Roblox. */
// NPC-ryttare i lektionen (namn ur LessonDirector)
const NPC_ELEVER=[
  {namn:"Alva", hast:"lydia", skick:.62},
  {namn:"Vera", hast:"air", skick:.48},
  {namn:"Hugo", hast:"cosmo", skick:.71},
];

/* Lektion — hopplektionens moment ur LessonDirector, komprimerade för POC.
   Andelarna är samma; längden är POC-vänlig. */
const LEKTION=[
  {id:"skritt", namn:"Skritt på lång tygel", tid:26, bedoms:false, gangart:"skritt",
   text:"Skritta ett varv på fyrkanten och låt honom titta sig omkring."},
  {id:"uppvarmning", namn:"Uppvärmning", tid:45, bedoms:true, gangart:"trav",
   text:"Trav på fyrkanten. Lättridning — och sitt på rätt ben (Q byter diagonal)."},
  {id:"losgorande", namn:"Lösgörande", tid:40, bedoms:true, gangart:"trav",
   text:"Stora volten vid A. Håll den rund — inre skänkel, yttre tygel."},
  {id:"galopp", namn:"Galoppfattning", tid:40, bedoms:true, gangart:"galopp",
   text:"Fatta galopp i hörnet. Lätt sits (Shift) om det rusar."},
  {id:"bana", namn:"Banan", tid:0, bedoms:true,
   text:"Nu hela banan — sex hinder, 60 cm. Rid vägen, inte hindret."},
];

/* Banan — 6 hinder i ridhuset (20 × 60 m), Påskhoppet Klass 2-höjder.
   Avstånd enligt banbyggarreglerna: hinder 1 mot ingången, inga
   avstånd under fem galoppsprång, minst 15 m från kortsidan. */
const BANA={
  hojd:0.60,
  hinder:[
    {nr:1,x:10,y:44,rot:Math.PI,   typ:"rattupp"},
    {nr:2,x:5.5,y:22,rot:Math.PI,  typ:"rattupp"},
    {nr:3,x:10,y:9,rot:Math.PI/2,  typ:"oxer"},
    {nr:4,x:14.5,y:24,rot:0,       typ:"rattupp"},
    {nr:5,x:14.5,y:45,rot:0,       typ:"rattupp"},
    {nr:6,x:10,y:30,rot:-Math.PI/2+0.35, typ:"oxer"},
  ],
};

/* Anläggningen — ur anläggningsskisserna (ubrf.se/tavling) och
   forening-sidan: ridhus 20×60 med läktare, stall intill, uteridbana
   36×80, fyra rasthagar, framridning, infart från Husbyvägen. */
const SITE={
  ridhus:{x:0,y:0,w:20,h:60},           // interiör-koordinater används i spelet
  stall:{x:24,y:6,w:14,h:42, label:"STALL"},
  sadelkammare:{x:24,y:48,w:8,h:8, label:"SADELKAMMARE"},
  cafe:{x:33,y:48,w:6,h:8, label:"CAFÉ"},
  utebana:{x:-44,y:8,w:36,h:80, label:"UTERIDBANA 36×80"},
  hagar:[{x:44,y:0,w:20,h:14},{x:44,y:16,w:20,h:14},{x:44,y:32,w:20,h:14},{x:44,y:48,w:20,h:14}],
  framridning:{x:-18,y:-16,w:16,h:12, label:"FRAMRIDNING"},
};

/* Dressyrbokstäverna på en 20×60-bana. A och C på kortsidorna,
   K-V-E-S-H på ena långsidan och F-P-B-R-M på den andra, med sex meter
   till första bokstaven och tolv meter mellan resten.

   VILKEN LÅNGSIDA SOM ÄR VILKEN avgörs av var A och C ligger, och det
   avgörs av utrymningsplanen och fotona — inte av var spelet släpper in
   folk. A ligger i SÖDER och C i NORR (se noten nedan). Sargöppningen i
   banans norra kortsida (`SPELABSTRAKTIONER.ridhus.sargport`) är en
   spelabstraktion för folk till fots och säger ingenting om A; hästen
   kommer in via hästgången och grinden i sargens ÖSTRA långsida
   (`RIDHUSINNE.sargGrind`). Står man vid A och tittar mot C har man
   västra långsidan till vänster — och på vänster sida sitter K-V-E-S-H.

   Fotobeviset för E: `IMG_0198` (se DRIVE-SOURCE-INDEX) visar E med en låg
   upphöjd träläktarnivå bakom sargen och en trappa upp till ett litet bås —
   E står alltså på läktarsidan. Med läktaren i väster enligt planen och A i
   söder hamnar E i väster, och fotot och planen säger samma sak. (Samma
   bild lästes 2026-08-30 med läktaren i öster och A i norr; det var fel —
   se noten nedan.)

   Och bildgåtorna. På UBRF sitter en liten bildskylt till vänster om
   varje bokstav — banan vid B, morot vid M, cykel vid C. Barnen lär sig
   banan på bilderna innan de lär sig bokstäverna, och det är bilderna
   man känner igen sargen på. Fem av dem går att läsa i fotona (C, F, B,
   M och — sedan 2026-11-26 — H, som är en häst); de övriga är märkta
   [antagande] i ridhuskortet och behöver en bild. Vid H sitter bilden
   till HÖGER om bokstaven sedd inifrån banan (ridhus-inne-30); hur det
   är vid de andra är inte kontrollerat, och skyltarnas sida är inte
   ändrad här. */
/* Vända 2026-09-03: utrymningsplanen lägger C-blocket (bänkarna med de två
   trapporna, `ridhus-inne-01`) vid NORRA änden och läktaren längs VÄSTRA
   långsidan. C står alltså i norr och A i söder, och sedd från A är vänster
   sida (K–V–E–S–H) den västra — där läktaren står, precis som `IMG_0198`
   visar E mot läktaren och `-14`/`-15` visar H vid läktarens hörn. Förut
   stod A i norr och E i öster; det var en följd av att läktaren låg fel. */
const DRESSYRBOKSTAVER=[
  {b:"A",x:10,y:0,  bildKalla:"antagande", bild:"ananas"},   // [antagande] — södra kortsidan
  {b:"C",x:10,y:60, bildKalla:"foto", bild:"cykel", paSarg:"N"}, // ur foto — på NORRA SARGEN framför C-blocket; layoutens 60-m-linje ligger 5,5 m söder om sargen, skylten hänger där fotot visar den (bokstavLage)
  {b:"K",x:0, y:6,  bildKalla:"antagande", bild:"katt"},     // [antagande] — vänster sida sedd från A = väster
  {b:"V",x:0, y:18, bildKalla:"antagande", bild:"vante"},    // [antagande]
  {b:"E",x:0, y:30, bildKalla:"antagande", bild:"elefant"},  // [antagande] — mot läktaren, IMG_0198
  {b:"S",x:0, y:42, bildKalla:"antagande", bild:"sol"},      // [antagande]
  {b:"H",x:0, y:54, bildKalla:"foto", bild:"hast"},     // ur foto — grå häst i profil, ridhus-inne-30-sargen-vid-h.jpg (var «hus», ett antagande)
  {b:"F",x:20,y:6,  bildKalla:"foto", bild:"fisk"},     // ur foto
  {b:"P",x:20,y:18, bildKalla:"antagande", bild:"paron"},    // [antagande]
  {b:"B",x:20,y:30, bildKalla:"foto", bild:"banan"},    // ur foto
  {b:"R",x:20,y:42, bildKalla:"antagande", bild:"ros"},      // [antagande]
  {b:"M",x:20,y:54, bildKalla:"foto", bild:"morot"},    // ur foto
];

/* Egen träning (2026-12-13). Spelvärden [ASSUMPTION], inga nya mått
   på anläggningen. Exporteras tillsammans med de fysiska skyltarna. */
const EGEN_TRANING={
  // Visuella val i fri träning. Gångart och tillåten fart påverkas inte.
  sitsVal:["auto","seated","light","other"],
  fattningVal:["auto","left","right"],
  // Siktpunkt i spelets vy ovanför bokstaven, inget skyltmått.
  // Lämna bildens mitt fri för bommar när egna hinder är utställda.
  visare:{hojd:1.75, kant:.10, tak:.38, botten:.74, hinder:.44},
  // Symbol i kartans pixlar, på den sida man rider från.
  anridning:{avstand:15,spets:6,vinge:4},
  maxMal:24, radie:2.8, maxDelar:30, maxHinder:12, minHojd:0.30, maxHojd:1,
  // Banbyggarens befintliga spelgeometri i meter. Samma mitt på krysset.
  matt:{halvBom:1.6,halvHinder:1.75,oxerDjup:0.9,bakre:1.02,undre:0.55,
    kryssFot:0.15,stodTillagg:0.35,bomDiameter:0.11,mark:0.06,konHojd:0.44,
    kant:2,konKant:0.5,startHojd:0.6},
  typer:["rakt","kryss","oxer","bom","kon"],
  sv:{auto:"Auto",seated:"Nedsittning",light:"Lätt sits",other:"Byt diagonal",left:"Vänster",right:"Höger",
    sits:"Sits",fattning:"Galopp",rakt:"Rakt hinder",kryss:"Kryss",oxer:"Oxer",bom:"Markbom",kon:"Kon",
    tips:"Följ bokstäverna i din ordning. Tryck på målet i panelen för att visa eller dölja pilen.",
    hinder:"Hinder", hopptips:"Följ numren. Den gula pilen på kartan visar från vilket håll du ska rida mot hindret.",
    karttips:"Du är den turkosa pricken. Rid mot den gula bokstaven.", sedan:"Den vita ringen visar vart du ska sedan.",
    karta:"Karta", tillbaka:"Rid bort från {b} och kom tillbaka för att börja om.",
    klartTips:"Du har följt hela ridvägen. Rid igen eller välj en ny väg.",
    delTips:"Rid i ditt eget tempo. Gör halt för att ändra banan.",
    rubrik:"Min bana", ordning:"Ridordning", angra:"Ångra", rensa:"Rensa",
    start:"Rid banan", stang:"Stäng", klart:"Färdigridet!", om:"Rid igen", slut:"Avsluta bana",
    halt:"Gör halt för att bygga", nasta:"Rid mot", valj:"Välj bokstäver i den ordning du vill rida.",
    vrid:"Vrid 45°", bort:"Ta bort", lagre:"Lägre", hogre:"Högre", full:"Full ridväg", del:"delar"},
  en:{auto:"Auto",seated:"Sitting",light:"Light seat",other:"Other diagonal",left:"Left",right:"Right",
    sits:"Seat",fattning:"Canter",rakt:"Vertical",kryss:"Cross rail",oxer:"Oxer",bom:"Ground pole",kon:"Cone",
    tips:"Follow your letters in order. Tap the target in the panel to show or hide the arrow.",
    hinder:"Fence", hopptips:"Follow the numbers. The gold arrow on the map shows which way to approach the fence.",
    karttips:"You are the turquoise dot. Ride to the gold letter.", sedan:"The white ring shows where to go next.",
    karta:"Map", tillbaka:"Ride away from {b} and return to start again.",
    klartTips:"You finished the route. Ride again or choose a new route.",
    delTips:"Ride at your own pace. Halt to edit your course.",
    rubrik:"My course", ordning:"Riding order", angra:"Undo", rensa:"Clear",
    start:"Ride course", stang:"Close", klart:"Route complete!", om:"Ride again", slut:"End course",
    halt:"Halt to build", nasta:"Ride to", valj:"Choose letters in the order you want to ride.",
    vrid:"Turn 45°", bort:"Delete", lagre:"Lower", hogre:"Raise", full:"Route full", del:"items"}
};
function egenTraning(R){
  const d=R.dressyr, b=R.bana;
  const skyltar=DRESSYRBOKSTAVER.map(p=>({b:p.b,x:p.x,
    y:p.paSarg==="N"?b.y+b.h-d.y:p.paSarg==="S"?b.y-d.y:p.y}));
  // Samma kartbild i båda klienterna. Marginalerna rymmer skyltarna
  // utanför sargen, så att de aldrig täcker ryttaren eller ett hinder.
  const langd=b.y+b.h-d.y, skala=222/langd, kant=32;
  const karta={skala,kant,w:d.w*skala,h:langd*skala};
  for(const p of skyltar){
    p.kx=kant+p.x*skala;
    p.ky=kant+karta.h-p.y*skala;
    p.tx=p.kx+(p.x===0?-16:p.x===d.w?16:0);
    p.ty=p.ky+(p.y===0?16:p.y===langd?-16:0);
  }
  return {...EGEN_TRANING,skyltar,karta};
}
