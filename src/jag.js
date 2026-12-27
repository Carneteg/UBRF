/* ══════════════════════════════════════════════════════════════════
   JAG — ryttaren du skapar, och det du redan bär med dig.

   Två delar som hör ihop men gör olika saker:

     UTSEENDET  ändrar ingenting i hur hästen går. Det är ditt, och det
                enda kravet är att det syns i sadeln, i stallet och på
                gården — samma färger i klossläget som i det svepta.

     EGENSKAPERNA är tre av åtta, valda en gång. De är en LUTNING, inte
                en genväg: var och en flyttar en tolerans i ridmodellen
                någon tiondel, och ingen av dem låter dig hoppa över att
                lära dig något. En egenskap som gjorde ett moment
                onödigt vore ett designfel, inte en belöning.

   Sju av egenskaperna kommer ur artikeln "7 egenskaper hos en skicklig
   ryttare", den åttonde — Pondus — ur Markus Holsts Ridhandbok, samma
   delar som `KUNSKAP` i ovningar.js sammanfattar. Varje egenskap bär sin
   källa med sig, och skaparrutan skriver ut både vad den gör i spelet
   och varför källan säger så. Det är hela poängen: valet ska lära dig
   något om ridning, inte bara ge dig en siffra.

   Allt bor i ryttarprofilen (SPAR) och följer därmed med både till
   localStorage och till molnet, utan egen lagring.
   ══════════════════════════════════════════════════════════════════ */
"use strict";

/* ── Utseendet ────────────────────────────────────────────────────
   Färgerna är valda så att varje kombination fungerar mot stallets
   ljus. Inga fria färgväljare: en ryttare i neongrönt hör inte hemma
   på en ridskola, och begränsningen gör valet lättare, inte fattigare. */
const JAGVAL={
  hy:      [["ljus","#E8C4A2"],["mellan","#D2A074"],["oliv","#B98455"],
            ["brun","#8D5A38"],["mörk","#5E3A25"]],
  har:     [["ljus","#D8B968"],["ljusbrun","#A87B4A"],["brun","#6B4526"],
            ["mörk","#2E241C"],["röd","#A8502C"],["grå","#B8B2A6"]],
  harstil: [["hästsvans","svans"],["fläta","flata"],["kort","kort"],
            ["uppsatt","uppsatt"]],
  kavaj:   [["marinblå","#33465F"],["mörkgrön","#2E4638"],["vinröd","#6E2F3A"],
            ["grå","#4A4F57"],["svart","#23282F"],["ljusblå","#5B7C99"]],
  byxa:    [["beige","#D6C9AE"],["vit","#EDE9DE"],["grå","#9AA0A8"],
            ["mörkblå","#3A4553"],["svart","#2A2A2C"]],
  hjalm:   [["svart","#23282F"],["marinblå","#2C3A50"],["mörkgrön","#2C4636"],
            ["vinröd","#5E2A33"]],
};
/* Klubbens färg på hjälmen är inte valbar. Alla på UBRF bär den. */
const KLUBBFARG="#3E6B47";

/* ── Egenskaperna ─────────────────────────────────────────────────
   Åtta att välja mellan, tre att bära. `mod` är lutningen: nycklarna är
   samma som fardighetsMod() i framsteg.js skickar in i ridmodellen,
   plus tre egna: `skygghet` dämpar hästens skygghet i modellen,
   `larande` snabbar på färdighetsväxten i framsteg.js, och
   `visaSpanning` är ingen kraft alls utan information — HUD:en visar
   spänningen i stället för att bara varna när den redan är för hög.

   Sju av dem kommer ur artikeln "7 egenskaper hos en skicklig ryttare"
   (Ophena). Produktdelarna i den — säkerhetsstigbyglarna — är inte med:
   det här är ett spel, ingen annonsplats. Pondus är den åttonde och
   kommer ur Ridhandbokens del om hästhantering.

   Texterna säger «hästen», aldrig han/hon: de gäller vilken häst som
   helst, och språkgrindens ordregel gäller dem sedan de ligger i
   katalogen (#395).

   Håll talen små — de ska kännas, inte bära passet. */
const EGENSKAP=[
  {id:"balans", namn:"Balans och kärnstyrka",
   kort:"Grunden i sadeln",
   effekt:"Hästen glider mindre ifrån dig, och du hittar tillbaka snabbare efter ett ryck.",
   varfor:"Allt du gör i sadeln börjar i kärnan. Är du obalanserad känner hästen det "+
     "omedelbart och kompenserar för dina viktförskjutningar — det påverkar hästens "+
     "rörelser och kan göra ont över tid.",
   kalla:"7 egenskaper hos en skicklig ryttare · Ridhandboken del 6",
   mod:{halla:0.10, mjukhetFart:0.22}},

  {id:"oberoende", namn:"Oberoende sits",
   kort:"Hand, ben och sits var för sig",
   effekt:"Hästen blir mindre spänd av dig. Du tynger inte hästen framåt.",
   varfor:"En stark kärna ger en oberoende sits: händer, ben och sits kan arbeta "+
     "separat utan att du tappar balansen. Utan den ger varje benrörelse också ett "+
     "handutslag, och hästen får två besked när du menade ett.",
   kalla:"7 egenskaper hos en skicklig ryttare · Ridhandboken del 6",
   mod:{lugn:0.12}},

  {id:"timing", namn:"Timing",
   kort:"Rätt ögonblick, inte rätt kraft",
   effekt:"Halvhalten får ett bredare tidsfönster och gesten får vara mindre.",
   varfor:"Hästar lever i nuet. Ber du om en galoppövergång precis när yttre bakbenet "+
     "är på väg att ta steget talar du deras språk; dålig timing skapar förvirring, "+
     "för hästen står inte rätt för att göra det du ber om.",
   kalla:"7 egenskaper hos en skicklig ryttare · Ridhandboken del 10",
   mod:{hhFonster:0.30, hhAmplitud:-0.12}},

  {id:"sjalvfortroende", namn:"Självförtroende",
   kort:"Utan vårdslöshet",
   effekt:"Hästens spänning sjunker undan fortare när något skrämt hästen.",
   varfor:"Självförtroende är inte oräddhet — det är att lita på sin förberedelse och "+
     "känna sina gränser. Duktiga ryttare blir också nervösa; skillnaden är att de "+
     "arbetar sig igenom nervositeten i stället för att bli paralyserade av den. "+
     "Hästen känner skillnaden.",
   kalla:"7 egenskaper hos en skicklig ryttare",
   mod:{spanningFall:0.22}},

  {id:"kansla", namn:"Känsla och lyhördhet",
   kort:"Ditt sjätte sinne",
   effekt:"Du ser hästens spänning hela tiden, inte bara när den redan är för hög.",
   varfor:"Känsla är att märka vad som händer under dig — spänningen i ryggen, den "+
     "lilla tvekan innan hästen skyggar. Det går inte att läsa sig till, men det går att "+
     "träna: blunda i skritt och känn efter hur ryggen svänger och när varje bakben "+
     "tar av.",
   kalla:"7 egenskaper hos en skicklig ryttare · Ridhandboken del 5",
   mod:{visaSpanning:1}},

  {id:"mjukhet", namn:"Mjukhet",
   kort:"En förbindelse, inte ett grepp",
   effekt:"Du får ta mer tygel innan hästen tolkar det som hårdhet.",
   varfor:"Hästar känner när en fluga landar på huden. Använder du kraft dämpar du "+
     "hästens svarsförmåga med tiden; lätta, vältajmade hjälper som hästen knappt kan se "+
     "skapar en villig partner.",
   kalla:"7 egenskaper hos en skicklig ryttare · Ridhandboken del 7",
   mod:{tygelband:0.035}},

  {id:"larande", namn:"Kontinuerligt lärande",
   kort:"Du slutar aldrig ta lektioner",
   effekt:"Färdigheterna växer omkring en tiondel snabbare — men bara av pass som räknas.",
   varfor:"De bästa ryttarna du känner tar fortfarande lektioner. Bra hästhantering är "+
     "inget mål man når och sedan vilar på; varje ritt bär en lärdom om man är "+
     "uppmärksam. Egenskapen ger dig ingenting gratis — den gör bara att det du "+
     "faktiskt gör bra fastnar lite fortare.",
   kalla:"7 egenskaper hos en skicklig ryttare",
   mod:{larande:0.15}},

  {id:"pondus", namn:"Pondus",
   kort:"Lugn och tydlig nära hästen",
   effekt:"En skygg häst blir mindre skygg av dig. Märks mest på de nervösa.",
   varfor:"Rätt hantering är den viktigaste olycksförebyggande åtgärd som finns. "+
     "Led i grimskaft med handen nära grimman, och låt hästen veta var du är.",
   kalla:"Ridhandboken del 2 · Säkerhet och hästhantering",
   mod:{skygghet:0.30}},
];
const EGENSKAP_ANTAL=3;

/* ── Profilen ─────────────────────────────────────────────────────── */
function nyJag(){
  return {namn:"", hy:1, har:2, harstil:0, kavaj:0, byxa:0, hjalm:0,
    egenskaper:[], skapad:false};
}
/* Läses ur SPAR, som redan sparas och synkas. Saknas något fält fylls
   det med normalvärdet — en gammal sparning ska aldrig krascha. */
function jag(){
  if(typeof SPAR==="undefined"||!SPAR)return nyJag();
  if(!SPAR.jag)SPAR.jag=nyJag();
  const d=nyJag();
  for(const k in d)if(SPAR.jag[k]===undefined)SPAR.jag[k]=d[k];
  if(!Array.isArray(SPAR.jag.egenskaper))SPAR.jag.egenskaper=[];
  return SPAR.jag;
}
function jagKlar(){ return !!jag().skapad; }
function jagNamn(){ return jag().namn||"Ryttaren"; }
/* Namnet som VISAS. jagNamn() är det som sparas och synkas och får inte
   ändras: «Ryttaren» är reservnamnet som skrivs in i sparfilen när
   spelaren hoppar över skaparen. Visningen byter bara just reservnamnet
   (eller ett tomt namn) mot spelarens språk; ett eget namn visas som det
   är. Sparfilen ändras aldrig (#381). */
function jagVisaNamn(){
  const n=jag().namn;
  if(n&&n!=="Ryttaren")return n;
  return typeof tSpr==="function"?tSpr("jag.reservnamn"):"Ryttaren";
}

/* Samma byte för namnfälten: reservnamnet visas på spelarens språk och
   blir reservnamnet igen när fältet läses, så att «The rider» aldrig
   sparas som ett eget namn. Ett tomt namn förblir tomt. */
function jagFaltNamn(n){ return n==="Ryttaren"?jagVisaReserv():(n||""); }
function jagLasNamn(n){ return n.trim()===jagVisaReserv()?"Ryttaren":n; }
function jagVisaReserv(){ return typeof tSpr==="function"?tSpr("jag.reservnamn"):"Ryttaren"; }

/* Färgerna som 3D-delarna byggs av. En enda källa, så klossläget och
   det svepta läget aldrig kan glida isär. */
function jagFarg(){
  const j=jag(), v=(lista,i)=>lista[Math.min(Math.max(i|0,0),lista.length-1)][1];
  return {
    hy:    v(JAGVAL.hy, j.hy),
    har:   v(JAGVAL.har, j.har),
    kavaj: v(JAGVAL.kavaj, j.kavaj),
    byxa:  v(JAGVAL.byxa, j.byxa),
    hjalm: v(JAGVAL.hjalm, j.hjalm),
    stovel:"#1E1A16",
    klubb: KLUBBFARG,
    harstil:(JAGVAL.harstil[Math.min(Math.max(j.harstil|0,0),
      JAGVAL.harstil.length-1)]||["",""])[1],
  };
}

/* En mörkare ton av en färg — hjälmens skärm, kavajens skugga. */
function jagMorkare(hex,f){
  const n=parseInt(hex.slice(1),16), k=1-(f===undefined?0.18:f);
  const r=Math.round(((n>>16)&255)*k), g=Math.round(((n>>8)&255)*k), b=Math.round((n&255)*k);
  return "#"+((1<<24)|(r<<16)|(g<<8)|b).toString(16).slice(1);
}

/* ── Lutningen ────────────────────────────────────────────────────
   Summan av de valda egenskapernas mod. Nycklarna läses av
   fardighetsMod() i framsteg.js (ridmodellen), av dagens stallro och av
   förtroendetaket i ryttare.js. Ingen annan läser den här. */
function jagMod(){
  const ut={};
  for(const id of jag().egenskaper){
    const e=EGENSKAP.find(x=>x.id===id);
    if(!e)continue;
    for(const k in e.mod)ut[k]=(ut[k]||0)+e.mod[k];
  }
  return ut;
}
function jagHar(id){ return jag().egenskaper.includes(id); }

/* Egenskapens text på spelarens språk (egenskap.<id>_<fält>, #395).
   EGENSKAP ovan är svenskan och står kvar som reserv; källan (`kalla`)
   är titlar och översätts inte. */
function egText(e,falt){
  return typeof tSpr==="function"?tSpr(`egenskap.${e.id}_${falt}`):e[falt];
}

/* ══ SKAPARRUTAN ═══════════════════════════════════════════════════
   Ritas som ett vanligt overlay-ark. Förhandsbilden är 2D — samma
   klossiga siluett som i sadeln, men den behöver ingen WebGL-kontext
   och fungerar därför även innan spelet startat. */
const SKAP={flik:0, utkast:null, retur:null};

function visaSkaparen(retur){
  SKAP.retur=retur||"meny";
  SKAP.utkast=SKAP.utkast||{...jag()};
  const u=SKAP.utkast;
  const forsta=!jag().skapad;
  /* Ritas samma ruta om (ett färgval) ska namnfältet inte ta fokus igen:
     på iPad fäller varje sådant fokus upp skärmtangentbordet. */
  const ny=!document.getElementById("skapDelar");
  /* Rutans egna ord går genom språkkanonen (skapare.*, #393); svenskan
     är den gamla texten och står kvar som reserv. Valens namn läses per
     rad och plats (skapval.<rad><i>) — JAGVAL ändras inte, sparfilen
     sparar bara platsen. */
  const T=(n,sv,...a)=>typeof tSpr==="function"?tSpr(n,...a):sv;
  const valNamn=(nyckel,i,sv)=>T(`skapval.${nyckel}${i}`,sv);

  const rad=(nyckel,etikett)=>`
    <div class="skapRad">
      <span class="skapEtikett">${etikett}</span>
      <div class="skapChipp">${JAGVAL[nyckel].map((v,i)=>`
        <button class="skapChip${u[nyckel]===i?" pa":""}" data-f="${nyckel}" data-i="${i}"
          ${nyckel==="harstil"?"":`style="--prov:${v[1]}"`}>
          ${nyckel==="harstil"?"":'<i class="skapProv"></i>'}${valNamn(nyckel,i,v[0])}
        </button>`).join("")}</div>
    </div>`;

  const valda=u.egenskaper.length;
  const egenskapKort=EGENSKAP.map(e=>{
    const pa=u.egenskaper.includes(e.id);
    const full=!pa&&valda>=EGENSKAP_ANTAL;
    return `<button class="egKort${pa?" pa":""}${full?" tom":""}" data-eg="${e.id}">
      <span class="egNamn">${egText(e,"namn")}</span>
      <span class="egKort2">${egText(e,"kort")}</span>
      <span class="egEffekt">${egText(e,"effekt")}</span>
      <span class="egVarfor">${egText(e,"varfor")}<br><i>${e.kalla}</i></span>
    </button>`;}).join("");

  overlay(true,`
  <span class="lbl">${forsta?T("skapare.valkommen","Välkommen till UBRF"):T("skapare.din","Din ryttare")}</span>
  <h1 style="margin-top:6px">${forsta?T("skapare.vem","Vem är du?"):T("skapare.andra","Ändra din ryttare")}</h1>
  <p class="dim" style="font-size:13.5px;margin-top:2px">
    ${T("skapare.intro",`Utseendet är ditt och ändrar ingenting i ridningen. Egenskaperna är <b>tre av ${EGENSKAP.length}</b>, och var och en lutar spelet en aning — ingen av dem gör något moment onödigt. Sju kommer ur artikeln <i>7 egenskaper hos en skicklig ryttare</i>, den åttonde ur Ridhandboken.`,EGENSKAP.length)}</p>

  <div id="skapDelar">
    <div>
      <canvas id="skapDuk"></canvas>
      <div class="skapNamn">
        <input id="skapNamnFalt" maxlength="18" placeholder="${T("skapare.namn","Ditt namn")}"
          value="${jagFaltNamn(u.namn).replace(/"/g,"&quot;")}">
      </div>
    </div>
    <div id="skapVal">
      <div class="skapFlikar">
        <button class="skapFlik${SKAP.flik===0?" pa":""}" data-flik="0">${T("skapare.utseende","Utseende")}</button>
        <button class="skapFlik${SKAP.flik===1?" pa":""}" data-flik="1">
          ${T("skapare.egenskaper","Egenskaper")} <span class="dim">${valda}/${EGENSKAP_ANTAL}</span></button>
      </div>
      <div id="skapKropp">
        ${SKAP.flik===0
          ? rad("hy",T("skapare.hy","Hy"))+rad("har",T("skapare.har","Hårfärg"))+
            rad("harstil",T("skapare.harstil","Frisyr"))+rad("kavaj",T("skapare.kavaj","Kavaj"))+
            rad("byxa",T("skapare.byxa","Ridbyxor"))+rad("hjalm",T("skapare.hjalm","Hjälm"))+
            `<p class="dim" style="font-size:12px;margin-top:10px">
              ${T("skapare.klubbband","Hjälmens gröna band är klubbens och går inte att byta.")}</p>`
          : `<p class="dim" style="font-size:12.5px;margin:0 0 10px">
              ${T("skapare.valj",`Välj <b>${EGENSKAP_ANTAL}</b>. Du kan ändra dem när du vill — de är en lutning, inte ett låst öde.`,EGENSKAP_ANTAL)}</p>
             <div id="egLista">${egenskapKort}</div>`}
      </div>
    </div>
  </div>

  <div class="btnrow">
    <button class="btn" id="bSkapKlar">${forsta?T("skapare.klar","Så här ser jag ut"):T("skapare.spara","Spara")}</button>
    ${forsta
      ? `<button class="btn ghost" id="bSkapHoppa">${T("skapare.hoppa","Rid direkt — jag fixar det sen")}</button>`
      : `<button class="btn ghost" id="bSkapAvbryt">${T("skapare.avbryt","Avbryt")}</button>`}
    <span class="dim" style="font-size:13px" id="skapVarning"></span>
  </div>
  ${forsta?`<p class="dim" style="font-size:12.5px;margin-top:10px">
    ${T("skapare.konto","Inget konto behövs för att spela — allt sparas i den här webbläsaren. Utseende och egenskaper går att ändra när som helst från menyn.")}</p>`:""}`,"#skapDelar");

  kopplaSkaparen(forsta,ny);
}

function kopplaSkaparen(forsta,ny){
  const rita=()=>ritaSkapDuk();
  const T=(n,sv,...a)=>typeof tSpr==="function"?tSpr(n,...a):sv;
  for(const b of document.querySelectorAll(".skapChip"))
    b.onclick=()=>{ SKAP.utkast[b.dataset.f]=+b.dataset.i; visaSkaparen(SKAP.retur); };
  for(const b of document.querySelectorAll(".skapFlik"))
    b.onclick=()=>{ SKAP.flik=+b.dataset.flik; visaSkaparen(SKAP.retur); };
  for(const b of document.querySelectorAll(".egKort"))
    b.onclick=()=>{
      const id=b.dataset.eg, e=SKAP.utkast.egenskaper, i=e.indexOf(id);
      if(i>=0)e.splice(i,1);
      else if(e.length<EGENSKAP_ANTAL)e.push(id);
      else{ const v=document.getElementById("skapVarning");
        if(v)v.textContent=T("skapare.full",`Du bär redan ${EGENSKAP_ANTAL}. Ta bort en först.`,EGENSKAP_ANTAL);
        return; }
      visaSkaparen(SKAP.retur);
    };
  const namn=document.getElementById("skapNamnFalt");
  if(namn)namn.oninput=()=>{ SKAP.utkast.namn=jagLasNamn(namn.value); };

  /* Vägen förbi skaparen. En elva-åring som öppnar spelet ska kunna
     rida, inte fylla i ett formulär först: knappen slumpar ett utseende
     och tar de tre egenskaper som är minst laddade, och allt går att
     ändra sedan. Utan den här knappen är skaparen en registrering. */
  const hoppa=document.getElementById("bSkapHoppa");
  if(hoppa)hoppa.onclick=()=>{
    const u=SKAP.utkast, sl=n=>Math.floor(Math.random()*n);
    for(const k of ["hy","har","harstil","kavaj","byxa","hjalm"])
      if(JAGVAL[k])u[k]=sl(JAGVAL[k].length);
    if(!u.namn)u.namn="Ryttaren";
    if(u.egenskaper.length<EGENSKAP_ANTAL){
      u.egenskaper=EGENSKAP.slice(0,EGENSKAP_ANTAL).map(e=>e.id);
    }
    u.namn=(u.namn||"Ryttaren").trim(); u.skapad=true;
    SPAR.jag={...u}; sparaRyttare(); jagBygg();
    SKAP.utkast=null; SKAP.flik=0;
    if(SKAP.retur==="meny")visaMeny(); else overlay(false);
  };

  const klar=document.getElementById("bSkapKlar");
  if(klar)klar.onclick=()=>{
    const v=document.getElementById("skapVarning");
    if(SKAP.utkast.egenskaper.length<EGENSKAP_ANTAL){
      SKAP.flik=1; visaSkaparen(SKAP.retur);
      const w=document.getElementById("skapVarning");
      if(w)w.textContent=T("skapare.saknas",`Välj ${EGENSKAP_ANTAL} egenskaper innan du börjar.`,EGENSKAP_ANTAL);
      return;
    }
    SKAP.utkast.namn=(SKAP.utkast.namn||"").trim();
    SKAP.utkast.skapad=true;
    SPAR.jag={...SKAP.utkast};
    sparaRyttare();
    jagBygg();                       // ryttarens 3D-delar byggs om i nya färger
    SKAP.utkast=null; SKAP.flik=0;
    if(SKAP.retur==="meny")visaMeny(); else overlay(false);
    if(v)v.textContent="";
  };
  const avb=document.getElementById("bSkapAvbryt");
  if(avb)avb.onclick=()=>{ SKAP.utkast=null; SKAP.flik=0;
    if(SKAP.retur==="meny")visaMeny(); else overlay(false); };

  const duk=document.getElementById("skapDuk");
  if(duk){
    const passa=()=>{ const r=duk.getBoundingClientRect();
      duk.width=r.width*DPR; duk.height=r.height*DPR;
      duk.getContext("2d").setTransform(DPR,0,0,DPR,0,0); rita(); };
    passa(); new ResizeObserver(passa).observe(duk);
  }
  if(forsta&&ny&&namn)namn.focus();
}

/* ── Förhandsbilden ───────────────────────────────────────────────
   Ryttaren rakt framifrån, byggd av rätblock precis som i 3D. Måtten
   är samma proportioner som klossRyttarDelar() använder, omräknade till
   dukens höjd — så det du ser här är det du får i sadeln. */
/* ── Förhandsbilden i 3D (Tobias 2026-12-10: «när man loggar in så är
   det fortfarande roblox design»). Startskärmen visar samma ryttare som
   i spelet: den riggade modellen (folk-ryttare.glb) i dina färger,
   ritad med spelets egen motor och kopierad till förhandsduken. Motorn
   har en enda duk; den lånas för en bild och ritas om av spelet vid nästa
   ruta, som ligger bakom startskärmen. Saknas modellen eller WebGL ritas
   klossfiguren nedan, som förut. */
function ritaSkapDuk3D(duk,u,W,H){
  if(typeof GL==="undefined"||typeof glbLas!=="function"||typeof v3dRitaPerson!=="function")return false;
  /* Motorn startas annars först med 3D-vyn; GL.init är säker att anropa
     igen (rita3D får tillbaka samma kontext). */
  if(!GL.gl){const c=document.getElementById("gl"); if(!c||!GL.init(c))return false;}
  const m=glbLas("folk-ryttare.glb"); if(!m||!m.anim||!m.anim.length)return false;
  const f=(lista,i)=>lista[Math.min(Math.max(i|0,0),lista.length-1)][1];
  const farger={hy:f(JAGVAL.hy,u.hy), har:f(JAGVAL.har,u.har), kavaj:f(JAGVAL.kavaj,u.kavaj),
    byxa:f(JAGVAL.byxa,u.byxa), hjalm:f(JAGVAL.hjalm,u.hjalm), stovel:"#1E1A16"};
  const L=typeof LJUS!=="undefined"&&(LJUS.realInne||LJUS.ridhus);
  if(!L)return false;
  try{
    GL.start(W,H,DPR,L);
    /* Panelens egen mörkgröna ton bakom figuren (#402: den gamla
       vinröda rutan stack ut mot den gröna panelen). */
    const gl=GL.gl; gl.clearColor(0.165,0.205,0.180,1); gl.clear(gl.COLOR_BUFFER_BIT); gl.clearColor(0,0,0,0);
    /* Rakt framifrån och lite ovanifrån, hela figuren i bild. Modellen
       tittar mot +X; kameran står framför henne. */
    GL.kamera([3.2,1.15,0.35],[0,0.86,0],0.62);
    const ok=v3dRitaPerson({x:0,z:0,rikt:0,golv:0,rorlig:false,modell:"ryttare",farger});
    if(!ok)return false;
    GL.efter();
    const cx=duk.getContext("2d");
    cx.save(); cx.setTransform(1,0,0,1,0,0); cx.clearRect(0,0,duk.width,duk.height);
    cx.drawImage(GL.canvas,0,0,GL.canvas.width,GL.canvas.height,0,0,duk.width,duk.height);
    cx.restore();
    /* Provet (tools/utforskatest.mjs) läser vilket läge texturen hade
       när bilden som syns ritades. */
    const tp=GL._bild&&GL._bild[m.textur]; duk.dataset.textur=tp?tp.lage:"";
    skapDukVantaTextur(m);
    return true;
  }catch(e){return false;}
}
/* Klädernas färger är ett tal gånger modellens textur. Bilden laddas
   först efter att rutan öppnats, och dessförinnan ligger en grå
   reservruta i dess ställe: förhandsbilden, som ritas en gång, fick då
   ljusblå hjälm, för ljus kavaj och fläckar vid jackans nederkant (#402).
   Väntar texturen ritas bilden om när den är laddad, så länge rutan
   är öppen. Spelet ritar om varje ruta och behöver inte detta. */
const SKAP_TEXTURVANTAN={tid:null};
function skapDukVantaTextur(m){
  const post=GL._bild&&GL._bild[m.textur];
  if(!post||post.lage!=="vantar"||SKAP_TEXTURVANTAN.tid)return;
  let varv=0;
  const kolla=()=>{
    SKAP_TEXTURVANTAN.tid=null;
    if(!document.getElementById("skapDuk"))return;
    if(post.lage==="vantar"){ if(++varv<100)SKAP_TEXTURVANTAN.tid=setTimeout(kolla,100); return; }
    ritaSkapDuk();
  };
  SKAP_TEXTURVANTAN.tid=setTimeout(kolla,100);
}
function ritaSkapDuk(){
  const duk=document.getElementById("skapDuk"); if(!duk)return;
  const cx=duk.getContext("2d");
  const W=duk.width/DPR, H=duk.height/DPR;
  const u=SKAP.utkast||jag();
  const f=(lista,i)=>lista[Math.min(Math.max(i|0,0),lista.length-1)][1];
  const HY=f(JAGVAL.hy,u.hy), HAR=f(JAGVAL.har,u.har);
  const KAV=f(JAGVAL.kavaj,u.kavaj), BYX=f(JAGVAL.byxa,u.byxa);
  const HJ=f(JAGVAL.hjalm,u.hjalm);
  const stil=(JAGVAL.harstil[Math.min(Math.max(u.harstil|0,0),3)]||["",""])[1];

  if(ritaSkapDuk3D(duk,u,W,H)){
    duk.dataset.stil="3d";
    ritaSkapNamn(cx,u,W,H);
    return;
  }
  duk.dataset.stil="kloss";

  cx.clearRect(0,0,W,H);
  /* Stallgången bakom: en vägg och ett golv, inget mer. */
  const him=cx.createLinearGradient(0,0,0,H);
  him.addColorStop(0,"#2E3A32"); him.addColorStop(1,"#222B25");
  cx.fillStyle=him; cx.fillRect(0,0,W,H);
  cx.fillStyle="#4A3B2E"; cx.fillRect(0,H*0.84,W,H*0.16);

  /* Figuren är 1,68 m hög och centrerad. Allt nedan i meter. */
  const mark=H*0.90, hojd=H*0.74, m=hojd/1.68, mx=W*0.5;
  const P=(x,y,w,h,farg)=>{ cx.fillStyle=farg;
    cx.fillRect(mx+x*m-w*m/2, mark-(y+h)*m, w*m, h*m); };
  const kant=(x,y,w,h)=>{ cx.strokeStyle="rgba(0,0,0,.22)"; cx.lineWidth=1;
    cx.strokeRect(mx+x*m-w*m/2, mark-(y+h)*m, w*m, h*m); };

  cx.save();
  cx.globalAlpha=0.30; cx.fillStyle="#000";
  cx.beginPath(); cx.ellipse(mx,mark,0.30*m,0.075*m,0,0,7); cx.fill();
  cx.restore();

  /* Håret först, så att det hamnar BAKOM kroppen. En hästsvans faller
     bakom axeln — ritad efteråt låg den över bröstet i stället. */
  const hjY=1.53;
  /* Framifrån syns svansen och flätan vid sidan av nacken, inte över
     bröstet — därför ligger de utanför huvudets halva bredd. */
  if(stil==="svans"){ P(0,hjY-0.46,0.115,0.40,HAR);
    for(const s of [-1,1])P(s*0.125,hjY-0.30,0.05,0.26,HAR); }
  else if(stil==="flata"){ for(let i=0;i<3;i++)
      P(0, hjY-0.16-i*0.13, 0.105-i*0.018, 0.13, HAR);
    for(const s of [-1,1])for(let i=0;i<3;i++)
      P(s*0.122, hjY-0.16-i*0.10, 0.045,0.10, HAR); }
  else if(stil==="kort"){ P(0,hjY-0.14, 0.235,0.17, HAR);
    for(const s of [-1,1])P(s*0.115,hjY-0.12,0.045,0.16,HAR); }

  /* Stövlar och ben. Vaden är stöveln hela vägen upp, som i sadeln. */
  for(const s of [-1,1]){
    P(s*0.105,0,     0.155,0.44,"#1E1A16");     // stövelskaft
    P(s*0.105,0.44,  0.170,0.34,BYX);           // lår
    kant(s*0.105,0.44,0.170,0.34);
  }
  P(0,0.74, 0.34,0.14, BYX);                    // höften
  /* Bålen med kavaj, krage och knäppning. */
  P(0,0.86, 0.40,0.46, KAV); kant(0,0.86,0.40,0.46);
  cx.fillStyle="rgba(0,0,0,.20)";
  cx.fillRect(mx-0.008*m, mark-1.30*m, 0.016*m, 0.44*m);
  P(0,1.30, 0.30,0.05, "#F4F1E8");              // kragen
  /* Armarna hänger, händerna i handskar. */
  for(const s of [-1,1]){
    P(s*0.255,0.92, 0.11,0.40, KAV); kant(s*0.255,0.92,0.11,0.40);
    P(s*0.255,0.84, 0.115,0.09, "#2B2620");
  }
  /* Huvudet, med luggen under hjälmkanten. */
  P(0,1.35, 0.21,0.22, HY); kant(0,1.35,0.21,0.22);
  for(const s of [-1,1]){ P(s*0.05,1.46, 0.035,0.035, "#241A14"); }
  P(0,1.40, 0.06,0.018, "#B9755E");
  P(0,1.55, 0.225,0.035, HAR);                  // luggen
  /* Hjälmen sist, med klubbens band. */
  P(0,hjY+0.03, 0.245,0.15, HJ); kant(0,hjY+0.03,0.245,0.15);
  P(0,hjY+0.16, 0.13,0.035, KLUBBFARG);
  P(0,hjY+0.02, 0.245,0.030, "rgba(0,0,0,.35)");

  ritaSkapNamn(cx,u,W,H);
}
/* Namnet under figuren. */
function ritaSkapNamn(cx,u,W,H){
  const namn=jagFaltNamn(u.namn).trim();
  cx.textAlign="center"; cx.fillStyle="#E6E4DE";
  cx.font=`600 ${Math.max(12,Math.round(H*0.045))}px "IBM Plex Sans", sans-serif`;
  const reserv=typeof tSpr==="function"?tSpr("skapare.namnlos"):"Namnlös ryttare";
  cx.fillText(namn||reserv, W*0.5, H*0.965);
}

/* ── 3D-delarna byggs om ──────────────────────────────────────────
   Din ryttare ligger i S3.del.jag, eleverna i S3.del. Bara din byggs om
   när färgerna ändras — och de gamla buffrarna lämnas tillbaka först,
   annars läcker ett byte per ändring. */
function jagBygg(){
  if(typeof S3==="undefined"||!S3.redo||typeof GL==="undefined"||!GL.gl)return;
  if(typeof s3BygRyttarSet!=="function")return;
  const D=S3.del.jag=S3.del.jag||{};
  for(const k of RYTTARDELAR)if(D[k]){ GL.fritt(D[k]); D[k]=null; }
  s3BygRyttarSet(D, jagFarg());
}

/* ── Panelen i menyn ──────────────────────────────────────────────
   En rad som visar vem du är och vad du bär, med vägen tillbaka in i
   skaparrutan. Egenskaperna står med sin effekt, inte bara sitt namn —
   du ska aldrig behöva gissa vad ett val gjorde. */
function jagPanelHTML(){
  const j=jag();
  const F=jagFarg();
  const brickor=j.egenskaper.map(id=>{
    const e=EGENSKAP.find(x=>x.id===id); if(!e)return "";
    return `<span class="egBricka" title="${egText(e,"effekt")} (${e.kalla})">${egText(e,"namn")}</span>`;
  }).join("");
  const saknas=EGENSKAP_ANTAL-j.egenskaper.length;
  /* Radens egna ord går genom språkkanonen (jagpanel.*, #387); svenskan
     är den gamla texten och står kvar som reserv. */
  const T=(n,sv,...a)=>typeof tSpr==="function"?tSpr(n,...a):sv;
  return `<div class="note" id="jagRuta" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
    <span class="jagProv" style="--kavaj:${F.kavaj};--hjalm:${F.hjalm};--hy:${F.hy}"></span>
    <span style="flex:1 1 200px;min-width:0">
      <b class="gold">${jagVisaNamn()}</b>
      <span class="dim"> · ${gruppNamn(SPAR.grupp)}</span><br>
      <span class="egRad">${brickor||`<span class="dim">${T("jagpanel.inga","inga egenskaper valda")}</span>`}${
        saknas>0?`<span class="dim">${T("jagpanel.kvar",` · ${saknas} kvar att välja`,saknas)}</span>`:""}</span>
    </span>
    <button class="btn ghost" id="bJagAndra" style="padding:6px 12px;font-size:12px">${T("jagpanel.andra","Ändra ryttare")}</button>
  </div>`;
}
function kopplaJagPanel(){
  const b=document.getElementById("bJagAndra");
  if(b)b.onclick=()=>visaSkaparen("meny");
}
