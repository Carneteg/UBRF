/* ══════════════════════════════════════════════════════════════════
   SPELET — scener, input, fysik på planen, lektion, hoppning, betyg.
   ══════════════════════════════════════════════════════════════════ */

/* ── Input: tryck är handlingar, inte tillstånd ── */

/* ── Ridinputkontraktet ───────────────────────────────────────────
   ETT normaliserat lager mellan enheten och ridmodellen. Tangentbord
   och pekskärm skriver båda hit, och ridningen läser bara härifrån —
   den vet inte vilken enhet spelaren har.

   Förut översattes joysticken till syntetiska W/A/S/D när dess axlar
   passerade en tröskel. Spaken såg analog ut men ridningen fick tre
   lägen, och 25, 50 och 100 procents utslag gav samma sväng. Det är
   den buggen det här lagret finns för.

   Fälten är avsikter, inte hjälper: hur mycket spelaren ber om, i
   spannet −1 till 1. Översättningen till skänkel, tygel och sits sker
   i stegaInput, på ett ställe. ]] */
const RIDIN={
  skankel:0,      // −1 håll tillbaka … 0 neutral … 1 be om framåt
  styr:0,         // −1 vänster … 0 rakt … 1 höger   (styraxeln)
  tygel:0,        // 0 lös … 1 tagen
  sits:0,         // −1 lätt (avlastad) … 0 normal … 1 djup
  /* G02-B: PARADEN ÄR EN EGEN AVSIKT, inte tre hjälper som råkar röra
     sig ihop. 0 = ingen begäran, 1 = ge en halvhalt/parad nu. Kanalen
     är en IMPULS: flanken uppåt startar förloppet i stegaInput, och att
     hålla tangenten ger inte en oändlig parad. */
  parad:0,
  pek:false,      // sant när spaken senast rörde värdena
};

/* Utgångsvärdena SKRIVS INTE HÄR. De sätts av ridNollstallHjalp() längre
   ned, ur samma mittvärden som ridAvsiktTillHjalp() ger — se raden efter
   den funktionen.

   Före G02-A.1 P4 stod det .15 i skänkelraden medan neutralläget i
   ridAvsiktTillHjalp() är 0,42. Första ridsekunden rampade hjälpen
   alltså 0,15 → 0,42 av sig själv, och ridmodellen läste den resan som
   en framåtimpuls: hästen gick i skritt så fort man satt upp, utan att
   ryttaren rört någonting. Höll man sedan in W låg resan kvar och gav
   ett andra steg, så en enda tangent tog ekipaget till trav.

   Nollorna nedan är alltså platshållare som skrivs över innan första
   bildrutan. Att skriva neutralläget på två ställen och sedan prova att
   de är lika vore att bevaka en dubblett som inte behöver finnas. */
const IN={
  kan:{skankel:{v:0,mal:0},tygel:{v:0,mal:0},sits:{v:0,mal:0},styrning:{v:0,mal:0}},
  latt:true,diagonal:1,spo:false,hh:-1,paradFore:0,ned:{},
  /* #273 S1 — DRIV OCH BROMS SOM IMPULSER (Roblox ActionDriv/ActionBroms).
     `broms` är en begäran om EN halvhalt: stegaInput startar samma
     paradförlopp som F ger, och modellen läser det som ett steg ned.
     `driv` är hur länge till skänkeln ligger på efter ett tryck på
     pekknappen DRIV — en impuls, inte en gaspedal. Räknarna läses av
     lektionens «en hjälp besvarar kortet» (stegaP3). */
  broms:false,driv:0,bromsN:0,drivN:0,
  /* #461: `bromsTryck` skiljer spelarens eget tryck på BROMS från stallets
     nedtagning (ridAvsittSteg), och `hhTryck` bär det genom förloppet. */
  bromsTryck:false,hhTryck:false,drivTryck:false,
  /* När varje tangent trycktes ned, och hur länge ett släppt håll varade —
     hållprompterna (world.js interagera) mäter på HÄNDELSERNA, inte på
     bildrutorna, så att ett håll räknas även när bildtakten är låg. */
  nedT:{},slappt:{},
  styrDigital:null,styrKansla:{v:0},
  /* D3: ackumulerad hålltid (simulerad tid, se stegaInput) för den
     nuvarande styrDigital-riktningen, och vilken riktning den gällde
     förra bildrutan — så ett riktningsbyte kan upptäckas och nollställa
     rampen. */
  styrHallt:0,_styrForra:null,
  joy:null,          // pekskärmens analoga spak: {x,y,styrka} eller null
};

/* Avsikt → hjälpvärde. Neutralläget — det som gäller när ingenting
   hålls — är inte noll skänkel: en häst rids inte med släppt skänkel.
   Det är därför nollan i varje rad nedan är ett mittvärde och inte 0. Samma kurva för tangent och spak, så att ett
   halvt spakutslag ger precis halva vägen mot tangentens läge. */
/* Sätt hjälpfiltret i neutralläget. Körs när en ritt börjar: annars
   följer förra passets utslag med in i det nya, och en kvarliggande
   skänkel läses som en impuls av en häst som just satt sig i sadeln. */
function ridNollstallHjalp(){
  RIDIN.skankel=0; RIDIN.tygel=0; RIDIN.sits=0; RIDIN.styr=0; RIDIN.parad=0; RIDIN.pek=false;
  IN.styrDigital=null; IN.styrKansla.v=0;
  IN.styrHallt=0; IN._styrForra=null;
  IN.broms=false; IN.bromsTryck=false; IN.hhTryck=false; IN.driv=0; IN.drivTryck=false;
  ridAvsiktTillHjalp();
  for(const n in IN.kan)IN.kan[n].v=IN.kan[n].mal;
  IN.hh=-1; IN.paradFore=0;
}

/* ── #273 S1: ETT TRYCK = ETT STEG ───────────────────────────────────
   Spelaren ska kunna rida med styra, snabbare, långsammare och sitt av.
   Förut fanns inget ensamt reglage för «långsammare»: S tog bara bort
   skänkeln, och när tangenten släpptes läste modellen skänkelns resa
   tillbaka till neutralläget som en framåtimpuls — uppmätt 2026-10-01:
   trav, S i 0,6 s, släpp → galopp.

   BROMS går genom den befintliga halvhaltskanalen i inputlagret. Ingen
   ridfysik ändras: det är samma förlopp som F. Varje tryck är ett steg
   när det gått K.TRYCK_SPARR sedan förra hjälpen (#461, samma tid som
   Roblox); tätare hamrande ger inget extra steg. DRIV ger också en minsta skänkel
   för W/↑ i huvudritten. Annars försvinner ett tryck mellan två bildrutor.
   Hålls tangenten längre tar den vanliga skänkeln vid utan nytt tillslag. */
const DRIV_PULS=0.24;      // sekunder skänkeln ligger på efter ett tryck
function ridBroms(){
  if(!iSadeln())return false;
  IN.broms=true; IN.bromsTryck=true; IN.bromsN++;
  return true;
}
function ridDriv(){
  if(!iSadeln())return false;
  IN.driv=DRIV_PULS; IN.drivTryck=true; IN.drivN++;
  return true;
}

function ridAvsiktTillHjalp(){
  const r=RIDIN, k=IN.kan;
  /* DRIV håller skänkeln på så länge impulsen varar (#273). */
  const sk = IN.driv>0 ? 1 : r.skankel;
  k.skankel.mal = sk>=0
    ? 0.42+sk*(0.78-0.42)
    : 0.42+sk*(0.42-0.05);
  k.tygel.mal   = 0.34+clamp(r.tygel,0,1)*(0.80-0.34);
  k.sits.mal    = r.sits>=0 ? 0.2+r.sits*(0.85-0.2) : 0.2+r.sits*(0.2-(-0.6));
  /* Fullt styrutslag ligger i HJALP_KANON.STYR_FULLT — samma tal som
     hjälpsemantiken normaliserar böjkravet mot. Låg förut som en
     literal på båda ställena. */
  k.styrning.mal= clamp(r.styr,-1,1)*((typeof HJALP_KANON!=="undefined")?HJALP_KANON.STYR_FULLT:0.72);
}
/* Och sätt filtret i neutralläge NU, vid inläsningen. Utan den här raden
   startar hjälpen på noll och rampar upp till sitt mittvärde av sig
   själv — en resa som ridmodellen med rätta läser som en framåtimpuls. */
ridNollstallHjalp();
const STIG=0.28,FALL=0.22;
/* ── EN TANGENT I ETT TEXTFÄLT ÄR TEXT, INTE ETT KOMMANDO (Kimi Q4, H1) ──
   Reproducerat 2026-09-30 (engångsskript, nu regressionen
   tools/kameratest.mjs): att skriva namnet
   «Vera» i karaktärsskaparen bytte vyn till kartan bakom rutan (V), och
   spelaren möttes av en ovanifrånvy hon aldrig bett om när rutan stängdes.
   Samma sak gällde varje bokstav som är ett reglage (R, Q, E, T, M…).
   Ett fält som tar text äger tangenten; spelet ser den inte. */
function tangentIText(e){
  const m=e&&e.target;
  if(!m||m===window||m===document||typeof m.closest!=="function")return false;
  const tag=String(m.tagName||"").toLowerCase();
  if(tag==="textarea"||tag==="select")return true;
  if(tag==="input"){const typ=String(m.type||"text").toLowerCase();
    return !["button","checkbox","radio","range","submit","reset","color","file","image"].includes(typ);}
  return !!m.isContentEditable;
}
/* I sadeln i huvudvägen (P3): ridpanelen, lektionerna och fri träning. */
function iSadeln(){return G.scen==="lektion"||G.scen==="bana";}
addEventListener("keydown",e=>{
  if(e.repeat)return;
  if(typeof BB!=="undefined"&&BB.ritt&&overlayUppe()){
    if(e.code==="Escape")banbyggeStang();
    return;
  }
  if(tangentIText(e))return;
  const wasDown=!!IN.ned[e.code];
  IN.ned[e.code]=true;
  if(!wasDown)IN.nedT[e.code]=(typeof performance!=="undefined"?performance:Date).now();
  /* E är en engångshandling i gångläget. Bevara den tills spelet samplar,
     men skapa aldrig en impuls från autorepeat, en overlay eller ridning. */
  if(e.code==="KeyE"&&!wasDown&&
     (G.scen==="gard"||G.scen==="stallinne"||G.scen==="ridhusinne")&&
     !overlayUppe())InputImpulse.press("KeyE",G.scen);
  if((e.code==="KeyW"||e.code==="ArrowUp")&&!wasDown&&G.p3&&iSadeln()){
    if(overlayUppe()||ridAvsittVantar())return;
    ridDriv();
  }
  switch(e.code){
    /* ↑/↓ är samma som W/S i sadeln (Roblox binder båda, P3 § 3). */
    case"ArrowUp":if(!iSadeln())break;e.preventDefault();IN.ned.KeyW=true;RIDIN.skankel=1;RIDIN.pek=false;break;
    /* #273 S1: S/↓ i sadeln är BROMS — ett steg ned per tryck, som Roblox.
       Skänkeln rörs inte: resan tillbaka från «ingen skänkel» lästes som
       en framåtimpuls när tangenten släpptes. */
    case"ArrowDown":if(!iSadeln())break;e.preventDefault();IN.ned.KeyS=true;ridBroms();RIDIN.pek=false;break;
    case"KeyW":RIDIN.skankel=1;RIDIN.pek=false;break;
    case"KeyS":if(iSadeln())ridBroms();else RIDIN.skankel=-1;RIDIN.pek=false;break;
    case"Space":RIDIN.tygel=1;e.preventDefault();break;
    case"ShiftLeft":case"ShiftRight":RIDIN.sits=-1;break;
    case"ControlLeft":case"ControlRight":RIDIN.sits=1;e.preventDefault();break;
    case"KeyA":IN.styrDigital=-1;RIDIN.pek=false;break;
    case"KeyD":IN.styrDigital=1;RIDIN.pek=false;break;
    /* Till fots hör R till «Rida nu» vid hästen (paritetspasset P1a R1,
       Roblox RidaNuPrompt). Lättridningen växlas bara i sadeln. */
    case"KeyR":if(G.scen!=="gard"&&G.scen!=="stallinne"&&G.scen!=="ridhusinne")IN.latt=!IN.latt;break;
    case"KeyQ":IN.diagonal=1-IN.diagonal;break;
    /* BINDNINGARNA I SADELN (P3 § 3, Roblox Input): E = sitt av,
       F = halvhalt, G = spö (webbens egen hjälp, bara under `?`). Till fots
       är E «använd» (InputImpulse ovan) och F är sadlingsprompten —
       inget där ändras. Ridfysiken rörs inte: bara vilken tangent som
       matar vilken befintlig kanal. */
    case"KeyF":if(iSadeln())RIDIN.parad=1;break;
    case"KeyG":IN.spo=true;break;
    case"KeyE":if(iSadeln()&&!wasDown&&!overlayUppe()&&typeof ridAvsittning==="function")ridAvsittning();break;
    case"KeyN":G.hoppaMoment=true;break;
    case"KeyP":G.auto=!G.auto;saga(G.auto?sprBesked("ritt.visar","Jag visar. Titta på vägen jag väljer."):sprBesked("ritt.din_tur","Din tur."),2.5);break;
    case"KeyV":if(!overlayUppe())vaxlaVy();break;
    /* #399: K byter kameravy under ritten. Tangenten var fri; C är sits. */
    case"KeyK":if(!overlayUppe()&&typeof ridVyNasta==="function")ridVyNasta();break;
    /* G02-D: H visar reglagen. Tangenten är fri — game.js tar W A S D,
       Space, Shift, Ctrl, E, R, Q, F, N, P, V, M, T. */
    case"KeyH":if(typeof vaxlaKontrollHjalp==="function")vaxlaKontrollHjalp();break;
    case"KeyM":ljudToggle();break;
    case"KeyT":{
      const ov2=document.getElementById("ov");
      if(!ov2.classList.contains("hide"))break;
      if(G.scen==="lektion"||G.scen==="bana"){
        const oid=G.moment&&(G.moment.ovning||MOMENT_OVNING[G.moment.id]);
        if(oid)visaOvning(oid,"spel");
      }else if(G.scen==="gard"||G.scen==="stallinne"||G.scen==="ridhusinne")visaTraningsbok("spel");
      break;}
  }
});
addEventListener("keyup",e=>{
  IN.ned[e.code]=false;
  if(IN.nedT[e.code]!=null){
    IN.slappt[e.code]={s:((typeof performance!=="undefined"?performance:Date).now()-IN.nedT[e.code])/1000,
      fran:IN.nedT[e.code]};
    IN.nedT[e.code]=null;
  }
  switch(e.code){
    case"ArrowUp":IN.ned.KeyW=false;RIDIN.skankel=0;break;
    case"ArrowDown":IN.ned.KeyS=false;RIDIN.skankel=IN.ned.KeyW?1:0;break;
    case"KeyW":RIDIN.skankel=0;break;
    case"KeyS":RIDIN.skankel=IN.ned.KeyW?1:0;break;
    case"Space":RIDIN.tygel=0;break;
    case"ShiftLeft":case"ShiftRight":case"ControlLeft":case"ControlRight":RIDIN.sits=0;break;
    case"KeyA":if(!RIDIN.pek)IN.styrDigital=IN.ned.KeyD?1:0;break;
    case"KeyD":if(!RIDIN.pek)IN.styrDigital=IN.ned.KeyA?-1:0;break;
    case"KeyG":IN.spo=false;break;
    case"KeyF":RIDIN.parad=0;break;
  }
});
/* ── FOKUS FÖRSVINNER — SLÄPP ALLT ────────────────────────────────
   Alt-tab, en app som växlas in på iPaden, en flik som göms. Sidan slutar
   få `keyup`, och tangenten som var nere BLIR KVAR nere: skänkeln låg på
   1 och hästen gick vidare medan spelaren var någon annanstans. Mätt i
   tools/inputsemantiktest.mjs — elva mätningar föll före de här raderna,
   på telefon, iPad landscape och skrivbord.

   `IN.ned` måste tömmas med hjälperna. Den är sanningen om vilka
   tangenter som är nere, och keyup-grenarna läser den: släpps A medan
   `IN.ned.KeyD` fortfarande påstår att D är nere, härleds en styrning
   spelaren aldrig bad om.

   Pekvägen har redan sitt: `src/mobil.js` lyssnar på pointercancel och
   pointerleave. Det här är tangentbordets motsvarighet. */
function ridSlappAllt(){
  for(const k in IN.ned)delete IN.ned[k];
  IN.spo=false;
  RIDIN.pek=false;
  ridNollstallHjalp();
}
addEventListener("blur",ridSlappAllt);
document.addEventListener("visibilitychange",()=>{
  if(document.visibilityState==="hidden")ridSlappAllt();
});

function stegaInput(dt){
  // Forma digital A/D före det befintliga hjälp- och kurvaturfiltret.
  // Direkta modellprov och analog spak behåller hela sitt omfång.
  if(RIDIN.pek){IN.styrDigital=null;IN.styrKansla.v=RIDIN.styr;}
  else if(IN.styrDigital!==null){
    /* D3: hur länge den nuvarande styrriktningen hållits, räknat i
       SIMULERAD tid (ackumulerad dt) — inte väggklocka. Allt annat i
       den här kedjan är dt-drivet och bildrutetaksoberoende (CLAUDE.md:s
       släppspärr), och väggklocka hade gjort rampen beroende av hur
       snabbt bildrutor faktiskt hinner köras, inte hur länge spelaren
       bett om styrning. Byter riktning (eller släpper) nollställs
       räknaren — ett nytt tryck startar alltid om på digitalGain. */
    if(IN.styrDigital!==IN._styrForra)IN.styrHallt=0;
    IN.styrHallt=IN.styrDigital===0?0:(IN.styrHallt||0)+dt;
    IN._styrForra=IN.styrDigital;
    RIDIN.styr=InputFeel.ride(IN.styrDigital,dt,IN.styrKansla,IN.styrHallt);
  }
  ridAvsiktTillHjalp();          // avsikt → hjälpmål, en gång per bildruta
  for(const n in IN.kan){const k=IN.kan[n];
    const fart=(k.mal>k.v?1/STIG:1/FALL)*dt;
    if(Math.abs(k.mal-k.v)<=fart)k.v=k.mal;else k.v+=k.mal>k.v?fart:-fart;}
  /* ── PARADEN: EN KANAL, INTE TRE KNUFFAR (G02-B punkt 1) ─────────
     Förut lade den här envelopen 0,26–0,28 ovanpå skänkel, tygel OCH
     sits samtidigt. Modellen kände då igen halvhalten på att de tre
     steg ihop — tangenten spelade ryttare. Det fungerade, men i
     telemetrin syntes tre hjälper röra sig och ingen parad, och det
     gick därför varken att mäta eller lära ut.

     Nu bär `parad` sin egen kanal hela vägen. Formen är exakt densamma
     — 0,14 s an, 0,10 s kvar, 0,18 s efterge — för det är formen som
     gör den till en halvhalt och inte ett drag. Vad som ändrats är att
     signalen har ett namn. Mönsterläsningen i modellen finns kvar för
     den som rider paraden med riktiga hjälper; båda vägarna mynnar i
     samma signal. */
  const paradNu=clamp(RIDIN.parad||0,0,1);
  if(paradNu>0.05&&IN.paradFore<=0.05&&IN.hh<0){IN.hh=0;IN.hhTryck=false;}
  IN.paradFore=paradNu;
  /* #273 S1: BROMS begär samma förlopp. En begäran som kommer medan ett
     förlopp redan pågår förbrukas utan att starta ett till — ett tryck
     är en hjälp, inte två. */
  if(IN.broms){
    if(IN.hh<0){IN.hh=0;IN.hhTryck=IN.bromsTryck;}
    IN.broms=false;IN.bromsTryck=false;}
  if(IN.driv>0)IN.driv=Math.max(0,IN.driv-dt);
  const drivTryck=IN.drivTryck; IN.drivTryck=false;   // ett tryck, en bildruta
  let par=0;
  if(IN.hh>=0){IN.hh+=dt;const t=IN.hh;
    if(t<0.14)par=t/0.14;else if(t<0.24)par=1;else if(t<0.42)par=1-(t-0.24)/0.18;else IN.hh=-1;}
  return{skankel:clamp(IN.kan.skankel.v,0,1),tygel:clamp(IN.kan.tygel.v,0,1),
    sits:clamp(IN.kan.sits.v,-1,1),styrning:clamp(IN.kan.styrning.v,-1,1),
    parad:clamp(par,0,1),bromsTryck:IN.hhTryck&&IN.hh>=0,drivTryck,
    lattridning:IN.latt,diagonal:IN.diagonal,spo:IN.spo};
}

/* ── Speltillstånd ── */
const G={
  scen:"meny",vy:"3d",t:0,grupp:"grupp2",plats:"ridhus",tavling:null,
  hastId:null,ride:null,aids:null,skotselRes:null,
  utrustning:false,lerig:false,spolad:0,felUtrustning:0,hastMott:false,
  px:10,py:52,rikt:-Math.PI/2,gaitFas:0,
  dagsform:0.7,sadellage:0.8,stallro:0.9,humor:0.6,
  moment:null,momentIx:0,momentT:0,momentHall:0,momentKlart:false,momentForsok:1,
  /* Lektionen står stilla medan spelaren svarar på ett val. Hästen
     rider inte vidare bakom en panel hon inte kan se förbi. */
  paus:false,
  betyg:{},npcs:[],
  hinderAktiva:false,nastaHinder:0,rivna:new Set(),handelser:[],banTid:0,banStart:0,egenBana:null,egenBanaPending:null,egenResultat:null,
  vagranStopp:0,sisteHopp:0,luft:0,auto:false,
  rngHopp:null,spanningPuls:0,hoppaMoment:false,
  sagaT:0,sagaCd:8,naraRop:0,seed:1,
  kappa:0,           // aktuell kurvatur, 1/m — se svängmodellen i stegaRitt
  banLut:0,          // kroppens lutning i svängen, radianer
  accel:0,           // utjämnad tempoderivata, m/s² — ryttarens tröghet
  forraTempo:0,      // förra bildrutans tempo, för derivatan
  ryttarPitch:0,     // ryttarens tröghet framåt/bakåt, radianer
  ryttarRoll:0,      // ryttarens balans i svängen, radianer
  gaitSpar:0,        // tillryggalagd sträcka i m, driver gångartsfasen
  /* ── VAR HÄSTEN ÄR — EN ENDA SANNING ────────────────────────────
     Tobias produkttest 2026-09-06, blocker 2. Läget bars förut av TVÅ
     booleaner, `leder` och `hamtad`, som kunde motsäga varandra:
     `leder && hamtad` betyder ingenting, och ingen rad hindrade det.

     Nu finns ETT fält med tre lägen, och de gamla namnen är HÄRLEDDA
     (se defineProperty nedan) så att alla befintliga läsningar lever
     kvar utan att kunna hålla en egen kopia:

       "hage"  hästen står i hagen och ska hämtas
       "leds"  ryttaren leder henne
       "box"   hon står i sin box — förberedelse och uppsittning härifrån

     PRODUKTBESLUT (Tobias, samma test): dagen börjar i "box". Vägen
     ut till hagen var för lång för att komma åt ridningen, och hagen
     är kvar att utforska men inte obligatorisk. */
  hastPlats:"box",
};
/* De gamla namnen är LÄSVYER av `hastPlats` — och bara det.

   Första försöket lät dem också SKRIVAS, med översättning tillbaka in i
   fältet. Det räckte inte, och Tobias produkttest 2026-09-06 visade
   exakt varför: `G.hamtad=false` i scenes.js (när ridläraren delar ut
   hästen) översattes till `hastPlats="hage"`, så dagen startade i boxen
   och hoppade ut i hagen så fort man fick sin häst. "Hämta Lydia i
   hagen" stod kvar i uppgiftstexten.

   Ett gammalt booleskt derivat kunde alltså fortfarande välja
   hageflödet. Nu KASTAR skrivningen: varje ställe som flyttar hästen
   måste säga vilket av de tre lägena som gäller. Det är hela poängen
   med en enda platssanning — den som skriver ska behöva mena det. */
function hastPlatsVy(namn, lage){
  Object.defineProperty(G, namn, {
    get(){ return G.hastPlats === lage; },
    set(){ throw new Error(
      `G.${namn} är en läsvy av G.hastPlats — sätt G.hastPlats till `
      + `"hage", "leds" eller "box" i stället.`); },
  });
}
hastPlatsVy("leder", "leds");
hastPlatsVy("hamtad", "box");

/* ── VAR SPELAREN SKA GÅ HÄRNÄST, I ORD ─────────────────────────────
   PO-regel 2026-09-06: nästa handling ska vara självklar utan att
   spelaren behöver gissa, och TEXTEN SKA ALLTID SPEGLA FAKTISK
   RUNTIME-STATE.

   Funktionen finns för att texterna annars driver isär. Tobias fick
   "Hämta Lydia i hagen" ur ridlärarens dialogruta långt efter att
   uppgiftspanelen sagt rätt — de var två strängar med var sin
   uppfattning om var hästen stod. Nu är det EN funktion, och den läser
   `G.hastPlats`.

   Returnerar {vart, hur, kort} — rubrikens riktning, en mening som
   säger vägen, och en knapptext. */
function hastAnvisning(namn){
  /* Texten följer spelarens språk (#378); svenskan är reserven. */
  const S=(k,sv,...a)=>typeof tSpr==="function"?tSpr(k,...a):sv;
  const n = namn || (G.hastId && typeof HORSES!=="undefined" && HORSES[G.hastId]
    ? HORSES[G.hastId].namn : S("anvisning.hasten","hästen"));
  if(G.hastPlats==="box") return {
    vart:S("anvisning.box_vart",`Gå till ${n} i boxen`,n),
    hur:S("anvisning.box_hur","Följ namnskylten på boxdörren."),
    kort:S("anvisning.box_kort",`Gå till ${n} i stallet`,n)};
  if(G.hastPlats==="leds") return {
    vart:S("anvisning.leds_vart",`Led ${n} till boxen`,n),
    hur:S("anvisning.leds_hur","In genom stalldörren och fram till boxen."),
    kort:S("anvisning.leds_kort",`Led ${n}`,n)};
  return {
    vart:S("anvisning.hage_vart",`Hämta ${n} i hagen`,n),
    hur:S("anvisning.hage_hur","Grinden sitter på hagens västra sida, öster om stallet."),
    kort:S("anvisning.hage_kort",`Hämta ${n} i hagen`,n)};
}
/* Standardvyn är 3D bakom figuren: det är så spelet är tänkt att
   spelas, och kartan är ett uppslag man tar när man vill orientera
   sig. Med kartan som förval landade en ny spelare i en ovanifrånvy
   där styrningen har en annan referens än den hon strax byter till. */
/* ── KAMERAN EFTER EN FLYTT (Kimi Q4) ─────────────────────────────
   Roblox har ingen ovanifrånkamera. Webben har kartan (G.vy "2d"), och den
   ska bara synas när spelaren själv valt den. Reproducerat 2026-09-30:
     H1  V i ett textfält bytte vy bakom rutan — se tangentIText ovan;
     H2  kartan överlevde varje flytt och uppsittning, så en karta öppnad
         till fots var fortfarande kartan i sadeln;
     +   växlaren startade med «Bana» markerad medan vyn var 3D.
   Regeln: kartan gäller i den scen där hon valde den. En teleport, en dörr
   eller en uppsittning till en ANNAN scen ger 3D-vyn igen. */
function vyMarkera(){
  if(typeof document==="undefined")return;
  document.querySelectorAll("#viewToggle button").forEach(b=>b.classList.toggle("on",b.dataset.v===G.vy));}
function vaxlaVy(){G.vy=G.vy==="2d"?"3d":"2d";
  G.vyScen=G.vy==="2d"?G.scen:null;
  vyMarkera();}
function vyEfterFlytt(nyScen){
  if(G.vy==="2d"&&G.vyScen!==nyScen){G.vy="3d";G.vyScen=null;}
  vyMarkera();
}
document.querySelectorAll("#viewToggle button").forEach(b=>b.addEventListener("click",()=>{
  if(typeof overlayUppe==="function"&&overlayUppe())return;
  if(b.dataset.v!==G.vy)vaxlaVy();
  /* #399: redan i 3D under ritten — samma knapp stegar kameravyn, så att
     kameravalet nås med ett tryck också utan tangentbord. */
  else if(b.dataset.v==="3d"&&typeof ridVyNasta==="function")ridVyNasta();}));
vyMarkera();

/* ── NPC-ekipage: rider fyrkantspåret olika bra ── */
function initNPC(){
  G.npcs=NPC_ELEVER.map((n,i)=>({...n,farg:HORSES[n.hast].farg,
    s:15+i*19, fart:1.2+n.skick*1.6, x:0,y:0,rikt:0}));
}
/* ── Trafiken på fyrkantspåret ────────────────────────────────────
   Ett hästlängds avstånd är en riktig stallregel, inte en spelregel, och
   den gäller alla på spåret — även dig. Förut red alla i konstant fart
   rakt igenom varandra; en NPC kunde stå mitt i kameran med huvudet över
   halva bilden.

   Ekipagen KROCKAR inte, de BROMSAR. Det är vad man gör på en lektion:
   kommer man ikapp den framför så saktar man ner, man kör inte in i
   henne. Bromsningen är mjuk och proportionell mot luckan, så en NPC som
   hinner ikapp lägger sig på avstånd i stället för att tvärstanna. */
const HASTLANGD=3.2;      // avståndet man håller på spåret
const HASTRUM=2.1;        // närmare än så kommer ingen — hästen är i vägen

/* Hur mycket ska n sakta ner för det som ligger framför? Returnerar
   0 (stilla) till 1 (fri väg). Bara det som ligger i färdriktningen
   räknas — man bromsar inte för någon man just passerat. */
function npcBroms(n){
  let minsta=Infinity;
  const fx=Math.cos(n.rikt), fy=Math.sin(n.rikt);
  const kolla=(x,y)=>{
    const dx=x-n.x, dy=y-n.y, d=Math.hypot(dx,dy);
    if(d<0.001||d>HASTLANGD*2)return;
    /* Framförkonen: 0,55 ≈ 57° åt vardera hållet. Bredare än så och man
       bromsar för ekipage på andra långsidan. */
    if((dx*fx+dy*fy)/d<0.55)return;
    if(d<minsta)minsta=d;
  };
  for(const m of G.npcs)if(m!==n)kolla(m.x,m.y);
  if(G.scen==="lektion"||G.scen==="bana")kolla(G.px,G.py);
  if(minsta===Infinity)return 1;
  return clamp((minsta-HASTRUM)/(HASTLANGD-HASTRUM),0,1);
}

function stegaNPC(dt){
  // fyrkantspåret som sluten bana: omkrets 2*(17+57)=148 m
  for(const n of G.npcs){
    if(G.scen==="bana"){ // står på medellinjen och tittar på
      n.x=4+G.npcs.indexOf(n)*2.2;n.y=56.5;n.rikt=-Math.PI/2;continue;}
    /* Bromsen glider mot sitt mål i stället för att slå till — en häst
       som saktar ner gör det över ett par steg. */
    const mal=npcBroms(n);
    n.broms=(n.broms===undefined?1:n.broms)+(mal-(n.broms===undefined?1:n.broms))
      *Math.min(1,dt*2.6);
    n.s=(n.s+n.fart*n.broms*dt*(0.95+0.1*Math.sin(G.t*0.5+n.skick*9)))%148;
    const s=n.s;
    if(s<57){n.x=1.5;n.y=58.5-s;n.rikt=-Math.PI/2;}
    else if(s<74){n.x=1.5+(s-57);n.y=1.5;n.rikt=0;}
    else if(s<131){n.x=18.5;n.y=1.5+(s-74);n.rikt=Math.PI/2;}
    else{n.x=18.5-(s-131);n.y=58.5;n.rikt=Math.PI;}
    /* Att bara bromsa räcker inte: står någon still på spåret köar alla
       bakom och stannar för gott. Tre hästar frös i en hög i provet.
       Det man gör på riktigt är att gå om på INSIDAN — så ekipaget
       skjuts inåt banan medan det är blockerat och söker sig ut mot
       spåret igen när vägen är fri. */
    const blockad=n.broms<0.55;
    /* Taket måste vara större än HASTRUM, annars räcker sidosteget inte
       för att komma förbi någon som står still på spåret — då lägger sig
       hela gruppen i en klunga bredvid hindret i stället. */
    n.sido=clamp((n.sido||0)+(blockad?1.1:-0.7)*dt,0,2.8);
    if(n.sido>0.001){
      const ix=10-n.x, iy=30-n.y, il=Math.hypot(ix,iy)||1;
      n.x+=ix/il*n.sido; n.y+=iy/il*n.sido;
    }
  }
}

/* ── Ritt-fysik på planen ── */
let kursHist=[];
/* ── DEN VISUELLA GÅNGARTEN (rörelse-grind 0.4, C3) ───────────────
   Benen ritades rakt ur modellens etikett, och det gav tre fel:
     · ett gångartsbyte poppade på EN bildruta,
     · hon gled iväg ur halt med stilla ben (etiketten är «halt» ända
       upp till 0,25 m/s),
     · fastklämd mot sargen galopperade benen på stället.

   Här avgörs vad som RITAS, och bara det. Underlaget är den faktiska
   markfarten (förflyttning per sekund, lågpassad som i Roblox HastGang),
   inte tempot i modellen:
     · står hon i praktiken still → halt, vad etiketten än säger,
     · rör hon sig med etiketten «halt» → skritt.
   Två trösklar (gå över 0,06, stanna under 0,04 m/s) så att benen inte
   fladdrar kring gränsen.

   BYTET korsblandas: varje gångart har en vikt som går linjärt mot 1
   eller 0 över ett halvt steg (0,5 × cykellängd ÷ tempo, 0,15–0,45 s).
   Linjärt i TID, så resultatet är detsamma vid 30 som vid 120 bilder per
   sekund. Vikterna är råa och normeras först när de läses.

   [ANTAGANDE] Trösklarna och blandningstiden är designvärden, inte
   uppmätta; de trimmas om när rörelseklippen (G5) finns.

   Ingenting i fysiken, bedömningen, telemetrin eller ljudet läser det
   här. Ren funktion av sina argument, så att provet kan köra den. */
const VIS_FART_TAU=0.16, VIS_GA=0.06, VIS_STA=0.04;
function ridVisNy(){return {mal:"halt",fart:0,ra:{halt:1,skritt:0,trav:0,galopp:0}};}
function ridVisGang(V,etikett,markfart,tempo,cykel,dt){
  V.fart+=(markfart-V.fart)*(1-Math.exp(-dt/VIS_FART_TAU));
  const stilla=V.mal==="halt"?V.fart<VIS_GA:V.fart<VIS_STA;
  let vill=etikett in V.ra?etikett:"halt";
  if(stilla)vill="halt"; else if(vill==="halt")vill="skritt";
  V.mal=vill;
  const T=clamp(0.5*(cykel>0.05?cykel:1.6)/Math.max(tempo,0.3),0.15,0.45);
  const steg=dt/T;
  for(const g in V.ra)V.ra[g]=clamp(V.ra[g]+(g===vill?steg:-steg),0,1);
  return V;
}
function ridVisVikter(V){
  let sum=0; for(const g in V.ra)sum+=V.ra[g];
  const ut={}; for(const g in V.ra)ut[g]=sum>0?V.ra[g]/sum:(g===V.mal?1:0);
  return ut;
}


/* BANANS MÅTT DÄR MAN RIDER (Tobias 2026-12-06). I ridhuset rider man på
   HELA den riktiga banan, 20 × RIDHUSINNE.bana.h (65,53 m) — som i
   Roblox, där bara sargen stänger. Dressyrlayouten 20 × 60 (RID_KANON,
   lektionerna, telemetrin) ligger kvar förankrad vid A; bortom C finns
   5,5 m sand till norra sargen. Ute rider man på den lilla utebanan vid
   hagarna (UTEBANA). Övriga platser: ridkanonens 20 × 60. */
function ridBanMatt(KB){
  const B=KB?KB.BANA_BREDD:20, L=KB?KB.BANA_LANGD:60;
  if(G.plats==="ridhus"&&typeof RIDHUSINNE!=="undefined"&&RIDHUSINNE.bana){
    const D=RIDHUSINNE.dressyr||RIDHUSINNE.bana, b=RIDHUSINNE.bana;
    return {B:b.w, L:b.y+b.h-D.y};
  }
  if(G.plats==="stor")return {B:PADDOCK.w,L:PADDOCK.h};
  if(G.plats==="utebana"&&typeof UTEBANA!=="undefined")return {B:UTEBANA.w, L:UTEBANA.h};
  return {B, L};
}

// En extra framåthjälp i etablerad galopp på rak långsida.
// Håll inte kvar begäran genom ett hörn, en avsittning eller en paus.
function ridFalt(r){
  const driv=RIDIN.skankel>.5||IN.driv>0;
  const ny=driv&&!r.faltDriv;
  r.faltDriv=driv;
  const fri=G.plats==="stor"&&!G.tavling&&!G.egenBana&&!G.auto&&!G.paus&&
    !ridAvsittVantar()&&!(G.luft>0)&&!r._ov&&!r._vantar&&RIDIN.skankel>=0&&
    !G.aids.parad&&!G.stege&&!hastminne(G.hastId).rehab&&
    !(RIDIN.parad>0||RIDIN.tygel>.5||RIDIN.sits>.5)&&
    r.gangart==="galopp"&&r.malGangart==="galopp"&&r.beddGangart==="galopp"&&
    r.energi>=FALTSPAR.energi;
  const lage=fri?faltLage(G.px,G.py,Math.sin(G.rikt)):0;
  // En kvarhållen skänkel får inte motverka avsaktningen.
  if(r.faltDrar&&!lage)r.faltSaktar=true;
  if(r.tempo<FALTSPAR.byte&&!driv)r.faltSaktar=false;
  r.faltDrar=lage>0&&(!!r.faltDrar||ny&&lage===2);
  r.faltRedo=lage===2&&!r.faltDrar;
}
function stegaRitt(dt){
  G.aids=stegaInput(dt);
  if(G.egenBana&&G.p3&&Lektionsmeny.lektion())bbSlut();
  if(G.egenBana){
    const val=G.egenBana.sits;
    if(val==="seated"||val==="light")G.aids.lattridning=false;
    if(val==="other"){G.aids.lattridning=true; G.aids.diagonal=0;}
  }
  if(G.auto)autopilot(dt);
  const h=HORSES[G.hastId];
  /* INGEN HÄST, INGEN RITT.

     `h` användes oskyddat två dussin rader ned (`h.kanslighet`), och när
     G.hastId inte pekar på en häst dog hela animationsloopen med
     "Cannot read properties of undefined (reading 'kanslighet')".

     Det felet sågs EN gång under #128 och gick inte att reproducera då;
     det stod kvar som öppen risk. G02-D:s replay-prov reproducerade det:
     loopen fortsätter köra medan lektionen sätts upp, och i det
     glappet finns ingen giltig häst. Att stega en ritt utan häst betyder
     ingenting — så den gör det inte längre, i stället för att krascha
     bildrutan och ta med sig allt annat som loopen skulle ha gjort. */
  if(!h)return;

  /* ── Svängen som KURVATUR, inte som vridhastighet ────────────────
     Förut: omega = styrning × (0,5 + 0,22 × tempo). Vridhastigheten
     växte alltså med farten — i fyrsprång kunde hästen snurra 2,2 rad/s,
     alltså 126° i sekunden. Det ger snäva, fordonslika kurvor och gör
     att man kan vika hästen genom en sväng i stället för att rida en
     båge.

     Nu ber styraxeln om en KURVATUR: hur snävt hästen ska böja sig, i
     1/meter. Vridhastigheten faller ut som kurvatur × tempo, vilket är
     samma sak som att svängradien blir 1/kurvatur oavsett fart. Varje
     gångart har ett tak för hur snävt den kan böja — en häst i fyrsprång
     böjer sig inte som en häst i skritt — och taken är samma siffror som
     Roblox-spårets turn-faktorer, så designen bara översätts. */
  /* STYRKANONEN ligger i RID_KANON i src/riding/telemetri.js. Värdena är
     Gate 01:s, oförändrade sedan 33559d9 — PO-beslutet 2026-09-05 valde
     dem till kanon, det ändrade dem inte. Fallbacken finns kvar för att
     modellen ska gå att köra utan telemetrimodulen. */
  const KAN=(typeof ridKanon==="function")?ridKanon():null;
  const GANGSVANG=KAN?KAN.GANGSVANG:{halt:1.00, skritt:1.00, trav:0.82, galopp:0.52};
  const KAPPA_MAX=KAN?KAN.KAPPA_MAX:0.42;   // 1/m vid full styrning i skritt ≈ 2,4 m radie
  const gv=GANGSVANG[G.ride.gangart]||1.00;
  /* Smidigheten sitter i hästen och i ryttarens hand: en vig häst böjer
     sig snävare, och den som rider mjukt får mer båge för samma utslag. */
  const kappaTak=KAPPA_MAX*gv*(0.78+0.44*clamp(h.kanslighet,0,1));
  let kappaBegard=clamp(G.aids.styrning,-1,1)*kappaTak;
  /* ── HÄSTEN FALLER IN (G02-B punkt 2) ────────────────────────────
     Den enda plats i hela G02-B där hästens tillstånd ändrar VAR hon
     hamnar och inte bara vad hon får för betyg. En häst som tappat
     balansen i en sväng faller in på inre skuldran: bågen blir snävare
     än ryttaren bad om.

     Talet kommer ur SVAR_KANON.INFALL_MAX och är noll i två fall som
     båda är avsiktliga: på rakt spår (böjkravet är noll) och när hästen
     är i balans. Boten är alltså inte att sluta svänga utan att rida
     svängen med yttertygel — precis den hjälp punkt 1 gav ryttaren.

     Taket ligger på begäran och inte på den integrerade kurvaturen, så
     kurvaturens egen tröghet och P4:s ändringstak gäller oförändrat.
     Infallet kan därför inte göra styrningen ryckig; det flyttar var
     bågen hamnar, inte hur snabbt den ändras. */
  if(typeof svarInfall==="function"&&G.ride){
    const bojkrav=Math.min(1,Math.abs(G.aids.styrning)/
      ((typeof HJALP_KANON!=="undefined")?HJALP_KANON.STYR_FULLT:0.72));
    kappaBegard*=1+svarInfall(G.ride.balans===undefined?1:G.ride.balans,bojkrav);
  }
  /* Kurvaturen tar tag och släpper mjukt, dt-baserat. Utan den snäpper
     bågen till sin nya radie i samma bildruta som fingret rör sig.
     Att lägga sig i en båge går fortare än att räta upp sig ur den —
     det är så en häst gör, och det är också vad som känns rätt. */
  /* Gångartens egen tröghet i svängen (G02-A.1 P3). Galoppen lägger sig
     i bågen långsammare och känns därför vidare, skritten rättar sig
     kvickast. Faktorn ligger i kanonen så Roblox speglar samma tal. */
  const svangTau=(KAN&&KAN.SVANGTAU&&KAN.SVANGTAU[G.ride.gangart])||1.00;
  const kappaTau=(Math.abs(kappaBegard)>Math.abs(G.kappa)?0.13:0.19)*svangTau;
  /* ── BÅGEN MÅSTE UR KROPPEN INNAN DEN LÄGGS ÅT ANDRA HÅLLET (P4) ──
     Kurvaturen får inte ändras fortare än hästen lägger sig i en båge
     från rakt. Taket är gångartens kurvaturtak delat med KAPPA_RAT_TID
     och skalar därför med både gångart och hästens smidighet.

     Uppmätt före: ett riktningsbyte svepte bågen igenom 1,4 gånger
     snabbare än den hårdaste insvängningen — full vänster till full
     höger på 0,30 s i skritt, alltså en halv meter av en tvåochenhalv
     meter lång häst. Det är rycket man känner som skating, och det är
     det enda i styrningen som gjorde det.

     En vanlig insvängning ligger under taket och rörs inte. */
  const kappaRat=kappaTak/((KAN&&KAN.KAPPA_RAT_TID)||0.32);
  let dKappa=(kappaBegard-G.kappa)*(1-Math.exp(-dt/kappaTau));
  const takSteg=kappaRat*dt;
  if(Math.abs(dKappa)>takSteg)dKappa=dKappa>0?takSteg:-takSteg;
  G.kappa+=dKappa;
  if(Math.abs(G.kappa)<0.0015)G.kappa=0;
  const omega=G.kappa*G.ride.tempo;
  const radie=Math.abs(G.kappa)>0.002?1/Math.abs(G.kappa):1000;
  /* Utomhus väger skyggheten tyngre (modellen har faktorn), och regn
     gör underlaget tyngre än ridhusets harvade fiber. */
  const ute=G.plats!=="ridhus";
  const underlag=ute?(G.vader&&G.vader.typ==="regn"?0.76:0.88):0.92;
  /* Färdigheter plus de valda egenskaperna, i ett anrop — modellen ska
     inte behöva veta att lutningen har två källor. */
  const F=fardighetsModMedJag();
  if(G.plats==="stor")ridFalt(G.ride);
  stepRide(G.ride,G.aids,h,{falt:G.plats==="stor"&&G.ride.faltDrar,
    sakta:G.plats==="stor"&&G.ride.faltSaktar,svangradie:clamp(radie,3,1000),underlag,stallro:G.stallro,
    utomhus:ute,fard:F,
    avdrift:hastAvdrift(h,G.humor===undefined?0.6:G.humor,F.halla)},dt);
  /* Färdigheterna växer av det som just hände. Returnerar ett id när en
     färdighet passerar ett helt tiondelssteg, så att det går att visa. */
  {const steg=stegaFardighet(G.ride,G.aids,dt);
   if(steg)visaFardighetsSteg(steg);}
  passSteg(dt);
  /* MINUS, inte plus. Kursen är atan2-vinkeln i ett y-uppåt-plan
     (framåt = cos, sin), och där betyder VÄXANDE vinkel moturs — alltså
     vänster. D gav styrning +0,72 och därmed en vänstersväng: höger och
     vänster har varit spegelvända i hela spelet.

     Uppmätt före rättningen: med nosen rakt norrut (90°) och D nedtryckt
     en halv sekund gick kursen till 130° i ridningen och 167° i gå-läget
     — bägge moturs, alltså vänster.

     Rättningen ligger HÄR och inte i tangentborden, så att styrning > 0
     genomgående betyder höger: det är vad D ger, vad pekstyrningens
     högerdrag ger, och vad HUD:ens markör visar. Kameran var oskyldig —
     en punkt rakt öster om spelaren projiceras till NDC-x +13,9, alltså
     höger på skärmen, precis som den ska. */
  /* Ingen extra fartgrind behövs: omega är kurvatur × tempo, så en
     stillastående häst svänger inte av sig själv. Det är också kravet
     om att inga vridningar på stället får ske under rörelse. */
  G.rikt-=omega*dt;
  /* ── Väggen: glid längs den, snäpp inte ──────────────────────────
     Korrigeringen mot sargen använde en fast lerp-faktor per bildruta,
     alltså 0,06 oavsett om spelet gick i 30 eller 144 Hz. Samma vägg
     kändes då olika hård på olika datorer. Faktorn är nu dt-baserad med
     samma tidskonstant som resten av rörelsen.

     Hästen vrids mot väggens riktning i stället för att stoppas mot den,
     så att man glider längs sargen — det är vad som händer när en häst
     rider på spåret, och det är också vad kravet ber om. */
  let nx=G.px+Math.cos(G.rikt)*G.ride.tempo*dt;
  let ny=G.py+Math.sin(G.rikt)*G.ride.tempo*dt;
  const VAGG_TAU=0.55;                      // sekunder att lägga sig längs sargen
  const vaggT=1-Math.exp(-dt/VAGG_TAU);
  /* Sargen ligger på banans mått; hästens MITT kommer som närmast sin
     egen halvbredd. Talen står i RID_KANON — se HAST_HALVBREDD för
     varför den var 0,8 och vad det kostade. */
  const KB=(typeof ridKanon==="function")?ridKanon():null;
  const HB=KB?KB.HAST_HALVBREDD:0.35;
  const {B:BB, L:BL}=ridBanMatt(KB);
  /* D1 (ridmekanik-grind 0.2), "begränsa väggstyrd sväng till gångartens
     egen gräns": en tvingad vägg-/hörnomriktning får aldrig vrida hästen
     snävare än hon själv kan böja sig i den här gångarten — annars känns
     smällen mot sargen som ett fordon, inte en häst. kappaTak är samma
     kurvaturtak styrningen lyder under, räknat tidigare i den här
     funktionen. Golvet på tempot (0,4 m/s) är ett ANTAGANDE: utan det
     blir taket ~0 för en nästan stillastående häst, och varken
     hörnflykten eller mittvakten nedan skulle hinna verka. */
  const vridMotRiktning=(mal)=>{
    let d=mal-G.rikt; while(d>Math.PI)d-=2*Math.PI; while(d<-Math.PI)d+=2*Math.PI;
    let steg=d*vaggT;
    const maxDTheta=kappaTak*Math.max(G.ride.tempo,0.4)*dt;
    if(Math.abs(steg)>maxDTheta)steg=steg>0?maxDTheta:-maxDTheta;
    G.rikt+=steg;
  };
  const xLag=nx<HB, xHog=nx>BB-HB, yLag=ny<HB, yHog=ny>BL-HB;
  if(xLag)nx=HB; if(xHog)nx=BB-HB;
  if(yLag)ny=HB; if(yHog)ny=BL-HB;
  if(xLag||xHog||yLag||yHog){
    if((xLag||xHog)&&(yLag||yHog)){
      /* HÖRN (D1, uppmätt: fast i hörnet i 18/18 försök efter ~25 s utan
         styrning). De gamla, separata en-väggs-grenarna kördes EFTER
         varandra och skrev över varandras riktning: den andra grenens
         tie-break (`nx>G.px`) jämförde DEN HÄR BILDRUTANS redan klippta
         nx mot FÖREGÅENDE bildrutas G.px — i ett riktigt hörn är de
         nästan identiska, så tie-breaket kunde peka rakt in i hörnet
         lika ofta som ut ur det, och hästen satt fast permanent.
         Riktningen mot öppen bana är i stället en ren geometrisk diagonal
         ut från just DET hörnet, oberoende av vilken väg hästen kom
         ifrån eller vad gårdagens bildruta råkade stå på. */
      vridMotRiktning(Math.atan2(yLag?1:-1, xLag?1:-1));
    }else if(xLag||xHog){
      vridMotRiktning(ny>G.py?Math.PI/2:-Math.PI/2);
    }else{
      vridMotRiktning(nx>G.px?0:Math.PI);
    }
  }
  /* D1, "vakt på långvarig låg markfart → sväng mot centrum": ett sista
     skyddsnät, oberoende av exakt VARFÖR hästen råkat fastna (en NPC-häst
     i vägen precis vid sargen, ett hörn geometrin ovan ändå inte löser).
     Står hon i praktiken still i mer än FASTTID sekunder utan att
     spelaren styr bort henne, svänger hon mjukt mot banans mitt —
     samma rate-begränsade vridning som hörnflykten, aldrig en snäpp.
     Trösklarna är ANTAGANDEN, inte uppmätta; sänk FASTTID hellre än att
     ta bort vakten om den visar sig trög i provet. */
  {
    const FASTFART=0.05, FASTTID=2.5;
    const fart=Math.hypot(nx-G.px,ny-G.py)/Math.max(dt,1e-4);
    G._fastDt=(fart<FASTFART&&Math.abs(G.aids.styrning)<0.05)?(G._fastDt||0)+dt:0;
    if(G._fastDt>FASTTID)vridMotRiktning(Math.atan2(BL/2-ny,BB/2-nx));
  }
  /* Ekipagen framför är också väggar. Man kan inte rida genom en häst,
     och kommer man för nära blir hon spänd — avståndsregeln i ridhuset
     är till för hästarnas skull, inte för ordningens. */
  for(const n of G.npcs){
    const dx=nx-n.x, dy=ny-n.y, d=Math.hypot(dx,dy);
    if(d>=HASTRUM||d<0.001)continue;
    const k=(HASTRUM-d)/d;
    nx+=dx*k; ny+=dy*k;                       // mjuk utknuffning
    /* Hästen tvärnitar inte, men hon vägrar gå in i en annan häst: farten
       bryts och spänningen stiger. Utan farttappet gick det att stå och
       trycka mot ekipaget framför utan att märka något. */
    G.ride.tempo*=0.90;
    G.ride.spanning=clamp(G.ride.spanning+1.1*dt,0,1);
    if(G.t-(G.narkontaktT||-99)>9){
      G.narkontaktT=G.t; G.narkontakter=(G.narkontakter||0)+1;
      G.naraRop=G.t;                          // repliken köas, se nedan
    }
  }
  /* Tillsägelsen om avståndet köas i stället för att sägas på fläcken.
     Ridläraren har numera ett tema och säger få saker, och mätt över tre
     pass landade avståndsropet gång på gång en till fyra tiondelar efter
     hennes rättelse och skrev över den innan den gick att läsa — sju till
     åtta gånger per pass. Nu väntar ropet tills rutan hunnit läsas, som
     mest sex sekunder; är man fortfarande för nära då kommer nästa
     tillsägelse ändå på sin egen niosekunderstakt.

     Straffet — farttappet, spänningen och räkningen — ligger kvar där
     uppe och tas ut i samma bildruta som förut. Det är bara repliken som
     väntar, aldrig regeln. */
  if(G.naraRop){
    if(G.t-G.naraRop>6)G.naraRop=0;           // för gammal att säga
    else if(G.sagaT<=0.9){
      G.naraRop=0;
      /* Och hon tystnar en stund efteråt: säkerheten har sin egen röst
         och ska inte trängas med en rättelse om handen. */
      if(typeof LARARE!=="undefined")LARARE.cd=Math.max(LARARE.cd,4.5);
      saga(sprBesked("ritt.for_nara","För nära! Håll en hästlängd till ekipaget framför."),3.2);
    }
  }
  /* ── Gångartsfasen följer MARKEN, inte klockan ────────────────────
     Förut drevs fasen av en frekvens gånger tempot, vilket är nästan
     rätt men inte riktigt: samma sträcka i samma gångart kunde ge olika
     många hovnedslag beroende på hur tempot råkade variera på vägen, och
     hovarna gled synligt mot underlaget.

     Nu räknas den tillryggalagda sträckan, och fasen är sträckan delad
     med gångartens CYKELLÄNGD. Då landar hovarna på samma ställen varje
     varv, och stillastående häst rör inte fasen alls: står man still går
     man inte på stället.

     CYKELLÄNGD betyder EN sak, på båda plattformarna: sträckan hästen
     färdas under ett helt normaliserat fasvarv, fas 0 → 1. Det är inte
     samma sak som en hovs kliv. GANGFAS (src/riding/gangfas.js) lägger
     alla fyra ben inuti samma fasvarv med var sin isättning — vb 0, vf
     0,25, hb 0,50, hf 0,75 i skritt — så ett ben hinner precis ett stöd
     och en sväng per varv. Antalet hovnedslag är alltså redan inbakat i
     benens förskjutningar och får inte multipliceras in en gång till.

     Gait.steglangd är just den sträckan: SPRANG-basen gånger gångartens
     steg-faktor, med hästens schvung och spänning inräknade. Den låg
     tidigare multiplicerad med antalet hovnedslag, vilket gjorde
     fasvarvet 2,7–4 gånger för långt — hovarna gled fortfarande, bara
     långsammare. Roblox räknar samma storhet som norm ÷ cycles. */
  const strackaSteg=Math.hypot(nx-G.px, ny-G.py);
  G.px=nx;G.py=ny;
  G.gaitSpar+=strackaSteg;
  {/* Den visuella gångarten först: den avgör om hon går i skritt fast
      modellen ännu säger «halt», och då ska fasen stegas med skrittens
      cykellängd i stället för att frysa. */
   const V=G.visGang||(G.visGang=ridVisNy());
   const r=G.ride;
   r.fyrsprang=G.plats==="stor"&&r.faltDrar&&r.gangart==="galopp"&&
     r.tempo>=FALTSPAR.byte&&faltLage(G.px,G.py,Math.sin(G.rikt))>0;
   // Tona mellan tretakt och fyrtakt utan att starta om steget.
   if(G.plats==="stor")r.faltVikt=clamp((r.faltVikt||0)+(r.fyrsprang?1:-1)*dt/.2,0,1);
   let cykelLangd=r.fyrsprang?FALTSPAR.cykel:G.ride.steglangd;
   ridVisGang(V,G.ride.gangart,strackaSteg/Math.max(dt,1e-4),G.ride.tempo,cykelLangd,dt);
   if(!(cykelLangd>0.05)&&V.mal==="skritt")
     cykelLangd=Gait.steglangd(h.kategori,"skritt",G.ride.skala.schvung,G.ride.spanning);
   /* Cykellängden som benen sveper med jämnas ut över bytet, så att
      hoven inte hoppar när skrittens 1,6 m blir travens 2,2. */
   if(cykelLangd>0.05)
     G.visCykel=G.visCykel>0.05?G.visCykel+(cykelLangd-G.visCykel)*(1-Math.exp(-dt/0.15)):cykelLangd;
   if(cykelLangd>0.05){
     G.gaitFas=(G.gaitFas+strackaSteg/cykelLangd)%1;
   }else if(G.ride.gangart!=="halt"){
     /* Har modellen ingen steglängd att ge (första bildrutan efter ett
        gångartsbyte) faller fasen tillbaka på tempot, så att den aldrig
        fryser mitt i ett steg. */
     G.gaitFas=(G.gaitFas+G.ride.tempo*dt*0.5)%1;
   }}
  /* ── VARV OCH FATTNING (rörelse-grind 0.4, C1) ────────────────────
     Port av MovementController._varvOchLedande i Roblox. VARVET är
     vilken hand hon rider på: ligger banans mitt till höger eller
     vänster om kursen (gangVarv). Rakt mot eller från mitten finns
     inget svar, och då behålls det senast giltiga.

     FATTNINGEN är galoppens ledande framben, och den väljs i själva
     galoppfattningen: varvets hand, i andra hand svängens håll. Den
     hålls sedan tills galoppen lämnas — en häst byter inte fattning av
     att man svänger, och gör hon det är det en rörelse för sig.

     BARA BILD. Ingenting i fysiken, bedömningen eller telemetrin läser
     de här två fälten; de avgör vilket ben som ritas först och vilket
     framben ryttaren reser sig med. */
  {/* I EN BÅGE ÄR INSIDAN DIT HON SVÄNGER. Banans mitt avgör bara på
      rakt spår. Utan den ordningen byter en volt som rids en bit från
      mittlinjen varv två gånger per varv (mitten ligger omväxlande till
      höger och vänster om kursen), och ryttaren hade bytt sittben mitt
      i volten. Positiv krökning är en högersväng (`G.rikt-=omega*dt`).
      [PLATTFORMSSKILLNAD att ta ställning till: Roblox läser bara
      banans mitt — se docs/ACTIVE-GATE.md, rörelse-grind 0.4.] */
   const varv=G.kappa>0.05?"hoger":G.kappa<-0.05?"vanster"
     :gangVarv(G.px,G.py,G.rikt,BB/2,BL/2);
   if(varv)G.varv=varv;
   const galopp=G.ride.gangart==="galopp";
   if(galopp&&!G.fattning)
     G.fattning=G.egenBana?.fattning==="left"?"vanster":G.egenBana?.fattning==="right"?"hoger":
       G.varv||(G.kappa<-0.02?"vanster":"hoger");
   else if(!galopp)G.fattning=null;
   if(G.fattning)G.visFattning=G.fattning;}
  /* G02-A: gångarten följs av övergångskontraktet och telemetrin läggs
     på G.telemetri, så att G02-B/C har en enda avläsningspunkt. Ren
     avläsning — inget här får påverka ridkänslan. */
  if(typeof ridFoljGangart==="function"&&G.ride){
    ridFoljGangart(G.ride.gangart);
    G.telemetri=ridTelemetri(G.ride,G.aids,{kappa:G.kappa,fas:G.gaitFas});
  }
  /* Hovslagen följer det som RITAS (den visuella gångarten och dess
     fattning) och tystnar i luften — ljud och ben läser samma rad i
     GANGFAS med samma fas. */
  ljudRittSteg(G.gaitFas,G.luft>0?"halt":G.ride.fyrsprang?"fyrsprang":(G.visGang?G.visGang.mal:G.ride.gangart),
    ytaForRitt(G.plats),G.fattning||G.visFattning||null,dt,
    /* Regnet ligger OVANPÅ underlaget och når inte in i ridhuset. */
    !!(G.vader&&G.vader.typ==="regn")&&G.plats!=="ridhus");
  G.spanningPuls=clamp(G.ride.spanning-0.55,0,1)/0.45;

  /* ── Kroppens lutning i svängen ───────────────────────────────────
     Centripetalaccelerationen är kurvatur gånger tempo i kvadrat. Den
     storheten är noll när hästen står still hur mycket man än styr, växer
     med farten i en given böj, och är densamma oavsett vilken enhet
     spelaren håller i — allt tre är precis vad lutningen ska göra.

     Utjämningen är dt-baserad och trögare än styrningen: kroppen lägger
     sig i böjen efter att riktningen ändrats, inte samtidigt. Taket på
     0,075 rad är knappt fyra och en halv grad, vilket är mycket på en
     häst; mer läser som motorcykel. */
  {const centripetal=G.kappa*G.ride.tempo*G.ride.tempo;
   const mal=clamp(centripetal*0.012,-0.075,0.075);
   G.banLut=(G.banLut||0)+(mal-(G.banLut||0))*(1-Math.exp(-dt/0.22));}

  /* ── Ryttarens tröghetssignaler ───────────────────────────────────
     En ryttare är en massa ovanpå en annan massa. Accelererar hästen
     hamnar hon en aning efter; bromsar hästen kommer hon en aning före.
     I en sväng söker hon balansen inåt, men mindre än hästen gör.

     Här räknas bara SIGNALERNA — själva rörelsen ritas i scen3d.js, så
     att den pedagogiska sitslogiken (Ctrl djupt, Shift lätt) inte blandas
     ihop med den ofrivilliga. Accelerationen jämnas ut hårt: rå
     tempoderivata hackar, och en ryttare som ryckte per bildruta skulle
     läsa som ragdoll. */
  {const dTempo=(G.ride.tempo-(G.forraTempo||0))/Math.max(dt,1e-4);
   G.forraTempo=G.ride.tempo;
   G.accel=(G.accel||0)+(clamp(dTempo,-6,6)-(G.accel||0))*(1-Math.exp(-dt/0.18));
   /* Signalerna räknas HÄR och inte i ritfunktionen, så att de går att
      mäta och så att konstanterna finns på ett ställe. Skalan är satt
      så att det mest extrema fallet — full skänkel ur halt, drygt
      4 m/s² — landar strax under taket i stället för att klippa mot
      det, och en vanlig övergång ger drygt en grad.

      Ryttaren följer hästen i svängen men lägger sig inte som hästen:
      en tredjedel av banlutningen. Kroppen ska följa, inte tävla. */
   G.ryttarPitch=clamp(-G.accel*0.014,-0.055,0.055);
   G.ryttarRoll=clamp((G.banLut||0)*0.34,-0.030,0.030);}
}
function lerpAngle(a,b,t){let d=b-a;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return a+d*t;}

/* Autopilot — "ridläraren visar". Styr mot nästa hinders anridningslinje,
   håller arbetstempo och mjuka hjälper. Finns för demo och för test;
   den använder samma hjälper som spelaren, inga genvägar i modellen. */
function autopilot(dt){
  let mx=10,my=30;
  const h=G.hinderAktiva?aktivBana().hinder.find(x=>x.nr===G.nastaHinder):null;
  if(h){
    // Tvåfas, som en riktig inridning: först TILL anridningspunkten
    // (12 m ut på hindrets linje), checka in där, och först därefter
    // rakt mot hindret. Utan incheckningen orbitar man — sikta direkt
    // på ett mål som kräver mindre svängradie än hästen har, och du
    // cirklar runt det för evigt. Precis som på riktigt, för övrigt.
    if(!G._ap||G._ap.nr!==h.nr)G._ap={nr:h.nr,inne:false};
    const S={x:clamp(h.x-Math.cos(h.rot)*12,1.5,18.5),
             y:clamp(h.y-Math.sin(h.rot)*12,1.5,58.5)};
    if(!G._ap.inne&&Math.hypot(S.x-G.px,S.y-G.py)<3.2)G._ap.inne=true;
    if(G._ap.inne){mx=h.x+Math.cos(h.rot)*2;my=h.y+Math.sin(h.rot)*2;}
    else{mx=S.x;my=S.y;}
  }else{ // rid fyrkantspåret
    const mal=[[1.8,1.8],[18.2,1.8],[18.2,58.2],[1.8,58.2]];
    let bi=0,bd=1e9;
    for(let i=0;i<4;i++){const d=Math.hypot(mal[i][0]-G.px,mal[i][1]-G.py);
      if(d<bd&&d>3){bd=d;bi=i;}}
    [mx,my]=mal[bi];
  }
  const onskad=Math.atan2(my-G.py,mx-G.px);
  let d=onskad-G.rikt;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;
  /* Minustecknet följer av rättningen ovan: d är hur mycket kursen ska
     ÖKA för att peka på målet, och sedan kursen räknas moturs betyder en
     ökning vänster — alltså negativ styrning. */
  G.aids.styrning=clamp(-d*1.4,-0.8,0.8);
  G.aids.skankel=0.62; G.aids.tygel=0.37; G.aids.sits=0.2;
  G.aids.lattridning=true; G.aids.diagonal=1; G.aids.spo=false;
}

/* ── Hoppningen ── */
/* DEN BANA SOM RIDS: spelarens egen (banbyggaren, Tobias 2026-12-06)
   eller Påskhoppets BANA. Samma bedömning för båda; ett hinder kan bära
   sin egen höjd (h.hojd), annars gäller banans. */
function aktivBana(){ return (G.egenBana&&G.egenBana.hinder)?G.egenBana:BANA; }
function hinderHojd(h){ return (h&&h.hojd>0)?h.hojd:aktivBana().hojd; }
function startaBana(){
  G.hinderAktiva=true;G.nastaHinder=1;G.rivna.clear();G.handelser=[];
  G.banStart=G.t;G.vagranStopp=0;
  G.rngHopp=Approach.rng(G.seed*7919+13);
  document.getElementById("protWrap").hidden=false;
  uppdateraProt();
}
function hinderRel(h){
  // avstånd längs hindrets anridningsriktning + sidled
  // rot är SPRÅNGETS riktning. Vektorn spelare→hinder projicerad på den
  // är positiv så länge hindret ligger framför — dvs. före avsprånget.
  const ax=Math.cos(h.rot),ay=Math.sin(h.rot);
  const dx=h.x-G.px,dy=h.y-G.py;
  const fram=dx*ax+dy*ay;
  const sida=-dx*ay+dy*ax;
  return{fram,sida};
}
/* ── SPRÅNGET SOM BILD (hopp-grind 0.5, D4) ────────────────────────
   Förut började språnget när hon KORSADE hindret: bågen låg efter
   bommen, så hon gick igenom den på marken och flög sedan över tom sand.
   Alla hinder fick dessutom samma 1,15 m höga och 0,55 s långa båge.

   Nu räknas tre saker ur ritten och hindret:
     · AVSTAMPET ligger FÖRE hindret. Avståndet är samma avsprångszon som
       anridningsmodellen redan använder (Approach.zon: halva steget plus
       en del av höjden) — en sanning om var hon lämnar marken.
     · BÅGENS LÄNGD följer farten: hon är i luften från avstampet till
       lika långt bakom hindret, och tiden är sträckan delad med farten
       (klämd till 0,45–0,85 s så att ett skritthopp inte svävar).
     · LYFTET följer hinderhöjden.
   Toppen hamnar då över bommen, vilket är hela poängen.

   BARA BILD. Vägran, rivning, felpoäng och HinderObs avgörs som förut;
   det här bestämmer bara när och hur högt ekipaget ritas i luften.

   [ANTAGANDE] Tidsklämman och lyftets 0,25 + 0,9 × höjd är stiliserade
   första värden, inte uppmätta. */
function ridHoppMatt(hojd,fart,steglangd){
  const zon=Approach.zon(Math.max(steglangd||0,0.6),hojd);
  const v=Math.max(fart,0.5);
  const T=clamp(2*zon/v,0.45,0.85);
  return {T, avstamp:v*T/2, lyft:clamp(0.25+0.9*hojd,0.45,1.60)};
}
/* `fart` är farten MOT hindret; utelämnad gäller ridtempot. */
function ridHoppStarta(hojd,fart){
  const m=ridHoppMatt(hojd,fart>0?fart:G.ride.tempo,G.ride.steglangd);
  G.luft=G.luftT=m.T; G.hoppLyft=m.lyft; G.hoppVantar=null;
}
/* Banans språng är redan AVGJORT när det begärs (utfallet räknas i
   avsprångszonen). Bilden väntar bara tills hon är framme vid sitt
   avstamp. (ax, ay) är språngets riktning; hindret står i (x, y). */
function ridHoppBegar(x,y,ax,ay,hojd){G.hoppVantar={x,y,ax,ay,hojd,tid:0};}
function ridHoppSteg(dt){
  if(G.luft>0){G.luft-=dt; if(G.luft<0)G.luft=0; return;}
  const v=G.hoppVantar; if(!v)return;
  v.tid+=dt;
  const avst=(v.x-G.px)*v.ax+(v.y-G.py)*v.ay;
  const m=ridHoppMatt(v.hojd,G.ride.tempo,G.ride.steglangd);
  /* Framme vid avstampet — eller redan förbi, eller väntat orimligt
     länge: ett begärt språng ska aldrig bli hängande. */
  if(avst<=m.avstamp||v.tid>2.5)ridHoppStarta(v.hojd);
}
/* Luften i den GAMLA skalan (0,55 s), för de ritvägar som räknar bågen
   ur det talet: 2D-vyn, kartan och 3D-kroppen. Språngets verkliga längd
   varierar nu; formen på bågen gör det inte. */
function ridLuftNorm(){return G.luft>0?0.55*G.luft/(G.luftT>0?G.luftT:0.55):0;}
/* Ridhusets stående hinder: avstampet räknas ur hennes verkliga fart mot
   bommen. `fore` är förra bildrutans läge. */
function ridHinderSprang(fore,dt){
  if(!fore||G.plats!=="ridhus"||G.luft>0)return;
  const steg=Math.hypot(G.px-fore.x,G.py-fore.y);
  /* En flytt (ny ritt, teleport) är inget hopp. */
  if(steg>=1||!(dt>0))return;
  const vx=(G.px-fore.x)/dt, vy=(G.py-fore.y)/dt;
  for(const hi of ((typeof RIDHUSINNE!=="undefined"&&RIDHUSINNE.hinder)||[])){
    if(!(hi.h>0.02))continue;
    const y0=fore.y-hi.y, y1=G.py-hi.y;
    /* Reserven, som förut: korsar hon bommen utan att ha stampat av
       (nästan stillastående, eller snett in) hoppar hon där. */
    if((y0<0&&y1>=0)||(y0>0&&y1<=0)){
      const k=y0/(y0-y1), x=fore.x+(G.px-fore.x)*k;
      if(Math.abs(x-hi.x)<=hi.b/2){ridHoppStarta(hi.h);return;}
      continue;
    }
    if(Math.abs(vy)<0.3)continue;
    const avst=(hi.y-G.py)*Math.sign(vy);
    if(avst<=0)continue;
    const m=ridHoppMatt(hi.h,Math.abs(vy),G.ride.steglangd);
    if(avst>m.avstamp)continue;
    /* Var hon korsar bommen om hon håller kursen. */
    const x=G.px+vx*(avst/Math.abs(vy));
    if(Math.abs(x-hi.x)<=hi.b/2){ridHoppStarta(hi.h,Math.abs(vy));return;}
  }
}

let protT=0;
function stegaBana(dt){
  protT+=dt; if(protT>0.5){protT=0;uppdateraProt();}
  if(G.t-G.banStart>180){avslutaBana(domaRitt(G.handelser,G.t-G.banStart,true));return;}
  if(G.vagranStopp>0){G.vagranStopp-=dt;return;}
  const bana=aktivBana(), h=bana.hinder.find(x=>x.nr===G.nastaHinder), hojd=hinderHojd(h);
  if(!h)return;
  const rel=hinderRel(h);
  const avst=rel.fram; // >0 = före hindret
  const ap=document.getElementById("approach");
  // heading-koll: rider vi mot hindret?
  const riktMot=Math.abs(angDiff(G.rikt,h.rot))<1.1;
  if(avst>0&&avst<26&&Math.abs(angDiff(G.rikt,h.rot))<1.1&&Math.abs(rel.sida)<4&&G.ride.tempo>1.2){
    const los=Approach.los(avst,Math.max(G.ride.steglangd,0.6),hojd);
    ap.textContent=sprBesked(los.nyckel,los.rad,...los.args);
    G._losning=los;
  } else ap.textContent="";
  // passage av avsprångszonen?
  const zon=Approach.zon(Math.max(G.ride.steglangd,0.6),hojd);
  if(avst<zon&&avst>-1&&riktMot&&Math.abs(rel.sida)<2.6&&G.t-G.sisteHopp>1.2){
    G.sisteHopp=G.t;
    const los=G._losning||Approach.los(Math.max(avst,zon),Math.max(G.ride.steglangd,0.6),hojd);
    const q=Approach.kvalitet(los,G.ride.skala,G.ride.spanning,G.dagsform);
    const hh=HORSES[G.hastId];
    const utfall=Approach.utfall(q,hojd,hh.hoppkapacitet,hh.hopplust,hh.maxhojd,G.ride.rang,G.rngHopp);
    if(utfall.resultat==="vagran"){
      G.handelser.push({typ:"olydnad",hinder:h.nr});
      G.ride.tempo=0;G.vagranStopp=1.4;
      flash(sprBesked("hopp.vagran","VÄGRAN"));saga(sprBesked(utfall.nyckel,utfall.kommentar),3.2);
      const dom=domaRitt(G.handelser,G.t-G.banStart,true);
      if(dom.utesluten){avslutaBana(dom);return;}
    }else{
      ridHoppBegar(h.x,h.y,Math.cos(h.rot),Math.sin(h.rot),hojd); // språngets bild
      if(utfall.resultat==="rivning"){G.rivna.add(h.nr);G.handelser.push({typ:"nedslag",hinder:h.nr});
        flash(sprBesked("hopp.fyra_fel","4 FEL"));saga(sprBesked(utfall.nyckel,utfall.kommentar),2.6);
        /* Vägran prövade uteslutning direkt, nedslag gjorde det inte —
           man kunde riva sig långt förbi gränsen och hoppa färdigt hela
           banan, och fick beskedet retroaktivt på resultatskärmen.
           Uteslutning ska komma när den inträffar. */
        const domR=domaRitt(G.handelser,G.t-G.banStart,true);
        if(domR.utesluten){avslutaBana(domR);return;}}
      else if(q>0.8)saga(sprBesked(utfall.nyckel,utfall.kommentar),2.2);
      G.nastaHinder++;
      if(G.nastaHinder>bana.hinder.length){
        avslutaBana(domaRitt(G.handelser,G.t-G.banStart,true));return;}
    }
    uppdateraProt();
  }
}
function angDiff(a,b){let d=a-b;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return Math.abs(d);}
function uppdateraProt(){
  const dom=domaRitt(G.handelser,G.t-G.banStart,true);
  const el=document.getElementById("prot");
  /* Höjden ur banan, inte hårdkodad — Klass 2 och 3 rids på 0,75 och
     0,85 m och protokollet påstod 0,60 hela ritten. */
  const bana=aktivBana(), n=bana.hinder.length;
  const hojd=mDec((bana&&bana.hojd)||0.60,2);
  let rows=`<div class="lbl" style="margin-bottom:6px">${G.egenBana?sprBesked("hopp.prot_egen","Protokoll · egen bana"):sprBesked("hopp.prot",`Protokoll · ${hojd} m`,hojd)}</div>`;
  rows+=`<div class="r"><span>${sprBesked("hopp.hinder","Hinder")}</span><b>${Math.min(G.nastaHinder,n)} / ${n}</b></div>`;
  rows+=`<div class="r ${dom.hinderfel?"bad":""}"><span>${sprBesked("hopp.fel","Fel")}</span><b>${dom.hinderfel}</b></div>`;
  rows+=`<div class="r"><span>${sprBesked("hopp.olydnader","Olydnader")}</span><b>${dom.olydnader}</b></div>`;
  rows+=`<div class="r"><span>${sprBesked("lekres.tid","Tid")}</span><b>${(G.t-G.banStart).toFixed(0)} s</b></div>`;
  el.innerHTML=rows;
}
function flash(txt){const f=document.getElementById("faults");
  f.textContent=txt;f.style.opacity=1;f.style.transform="translate(-50%,-50%) scale(1.06)";
  setTimeout(()=>{f.style.opacity=0;f.style.transform="translate(-50%,-50%) scale(1)";},900);}
/* Repliken SKRIVS, den läses inte upp. Här stod `ljudRost(txt)`, som
   skickade samma text till webbläsarens svenska talsyntes. Tobias
   produktbeslut 2026-09-10 (#161): ingen röst agerar ridlärare. Texten
   är oförändrad — det var uppläsningen som togs bort, inte innehållet. */
/* Rittens besked på spelarens språk (#354). Svenskan står kvar i anropet
   som reserv om språkkanonen saknas; nyckeln avgör annars texten. */
function sprBesked(nyckel,sv,...args){
  return typeof tSpr==="function"?tSpr(nyckel,...args):sv;
}
function saga(txt,dur){const s=document.getElementById("saga");
  s.textContent=txt;s.classList.add("on");G.sagaT=dur||3;}

/* ── Lektionen ── */
function startaLektion(){
  G.scen="lektion";G.momentIx=0;G.momentT=0;G.momentForsok=1;G.betyg={};
  G.p3=false;               // sätts av startaRidP3 i huvudvägen, se nedan
  /* En ny lektion börjar aldrig pausad. Lämnade spelaren förra passet
     med valpanelen uppe låg flaggan kvar och hästen stod stilla. */
  G.paus=false;
  G.narkontakter=0; G.narkontaktT=-99; G.naraRop=0;
  G.bedomda=0; G.klarade=0;
  if(typeof lararNollstall==="function")lararNollstall();
  /* VARJE RITT BÖRJAR I SADELN (G02-E del 1, #150). Kravet är att en
     riktig ritt startar i ryttarperspektiv utan att spelaren väljer
     något — så lektionen nollar kameraläget i stället för att ärva vad
     förra passet råkade lämna efter sig. */
  if(typeof ridKameraNollstall==="function")ridKameraNollstall("lektionsstart");
  /* EN RITT BÖRJAR I SADELN (G02-E del 1, #150). Ingen manuell
     kameravalsituation, ingen kvarhängande feedbackvy från förra passet
     — lektionen börjar i ryttarens perspektiv, varje gång. */
  if(typeof ridKameraNollstall==="function")ridKameraNollstall("lektionsstart");
  /* HUD:en tillbaka i ridläge. Gå-läget döljer pyramiden, hjälpmätarna
     och gångartsrutan, och bara tävlingsvägen slog på dem igen — en
     vanlig lektion reds alltså helt utan utbildningsskalan, som är den
     återkoppling hela modellen vilar på. Menyn hänvisade till och med
     till "mätaren" som inte fanns på skärmen. Anropet hör hemma här, i
     lektionen, inte hos varje anropare. */
  if(typeof hudLage==="function")hudLage("ritt");
  passStart();                       // avskrift av allt som ska jämföras efteråt
  document.getElementById("approach").textContent="";
  if(G.tavling){
    G.lektion=byggTavlingsprogram(G.tavling);
    G.hadeBana=G.lektion.some(m=>m.id==="bana");
    G.moment=G.lektion[0];visaMoment();
    /* Startbeskedet på spelarens språk (#416); klassen via klassNamn. */
    const kn=klassNamn(G.tavling.klass);
    saga(G.tavling.typ==="hoppning"
      ?sprKlubb("tavprog.start_hopp",`Framridning. Sedan är det din tur i ${kn} — publiken sitter på läktaren.`,kn)
      :sprKlubb("tavprog.start_dressyr","Domaren sitter i kuren vid C. In på medellinjen när klockan ringer."),4.5);
    ljudKlocka();
    overlay(false);document.getElementById("viewToggle").hidden=false;
    return;
  }
  /* P3: HUVUDVÄGEN RIDER SOM ROBLOX — ridpanelen, lektionsmenyn och fri
     träning. Gruppstegen (momentserien nedan) är inte längre huvudvägen;
     koden och dess sparade läge står kvar orörda, och var den erbjuds som
     sidoaktivitet är Tobias beslut (P3 § 9, § 11.3). */
  if(!G.stege){startaRidP3();return;}
  G.lektion=byggLektion(G.grupp,G.seed,G.plats);
  /* Vägen tillbaka: första passet efter en skada rids utan galopp
     och utan bana — stegrande arbete, som efter en hälta. */
  const mReh=hastminne(G.hastId);
  if(mReh.rehab){
    G.lektion=G.lektion.filter(m=>{
      if(m.id==="bana")return false;
      const o=OVNINGAR.find(o=>o.id===m.ovning);
      return !o||o.gangart!=="galopp";
    });
  }
  G.hadeBana=G.lektion.some(m=>m.id==="bana");
  /* Ridläraren bestämmer dagens tema INNAN första momentet visas. Hon
     säger det själv några sekunder in (se lararSteg) — en tävling har
     en domare i stället och får inget tema alls, därför står valet här
     och inte högre upp. */
  if(typeof lararValjFokus==="function")lararValjFokus();
  G.moment=G.lektion[0];visaMoment();
  if(mReh.rehab)
    saga(sprBesked("ritt.rehab",`${HORSES[G.hastId].namn} är på väg tillbaka efter sin skada — bara skritt och trav i dag, säger ridläraren.`,HORSES[G.hastId].namn),4.5);
  else if(G.plats!=="ridhus"&&G.vader&&G.vader.typ==="regn")
    saga(sprBesked("ritt.regn","Regnet gör underlaget tungt — räkna med mindre schvung och rid med marginal."),4.5);
  else if(G.plats==="stig")
    saga(sprBesked("ritt.stig","Uteritt på skogsstigen. Lydighetsövningar behöver ingen bana — grusvägar duger."),4.5);
  overlay(false);document.getElementById("viewToggle").hidden=false;
}
/* ── P3: RITTEN I HUVUDVÄGEN ────────────────────────────────────────
   En ny ritt får ett nytt rittId och nya observationer (RittLektion).
   Fri träning startar vid uppsittningen under menyn (FriPass); en vald
   lektion (Lektionsmeny) tar över och fri träning tiger — exakt Roblox
   LektionController.start → VoltLektionController.start. Inga NPC-ekipage:
   Roblox huvudväg rider ensam med Ugneta, och ett ekipage på spåret hade
   knuffat spelaren ur lektionernas korridorer. */
function startaRidP3(){
  // Vandringskortet ritas inte längre när rittloopen tagit över.
  if(typeof stegkortRita==="function")stegkortRita(true);
  if(G.skotselRes?.forstaRitten){G.sagaT=0;document.getElementById("saga").classList.remove("on");}
  G.p3=true;
  G.lektion=[];G.moment=null;G.npcs=[];
  G.hinderAktiva=false;G.hadeBana=false;
  document.getElementById("protWrap").hidden=true;
  const id=RittLektion.start();
  // Stora banan är fri ridning. Ingen tidtagning för ridhusets övningar.
  const fri=()=>G.plats==="stor"?FriPass.avbryt():FriPass.nyttPass();
  fri();
  Lektionsmeny.start(id,fri);
  G.p3CueTid=G.ride?G.ride.cueTid:null;G.p3Parad=0;G.p3Fore=null;G.p3BromsN=IN.bromsN;G.p3DrivN=IN.drivN;
  if(typeof RIDPANEL!=="undefined"){RIDPANEL.hjalpUt=false;RIDPANEL.installOppen=false;RIDPANEL.radLage=null;}
  if(typeof vyEfterFlytt==="function")vyEfterFlytt("lektion");
  overlay(false);document.getElementById("viewToggle").hidden=false;
}
/* En bildruta i huvudvägen. Observationerna i serverns takt, lektionen
   efter varje observationssteg, fri träning när ingen lektion är vald. */
function stegaP3(dt){
  if(G.scen!=="lektion"||!G.p3)return;
  RittLektion.steg(dt,{x:G.px,y:G.py,gangart:G.ride&&G.ride.gangart,ridhus:G.plats==="ridhus"},
    G.ride,G.t,X=>Lektionsmeny.observation(X));
  Lektionsmeny.steg(dt);
  /* En hjälp besvarar Ugnetas kort (Roblox init.client #263 P1): en ny
     gångartsbegäran eller en halvhalt, inte en styrning eller en tygel. */
  /* Roblox räknar HJÄLPEN (intent.gaitUp/gaitDown/parad), inte om
     gångarten faktiskt byttes — i galopp finns inget steg upp, men ett
     tryck på W är fortfarande ett svar. Därför: en ny skänkelimpuls framåt
     eller bakåt (tangent eller spak förbi halva utslaget), en parad, eller
     en ny gångartsbegäran. */
  const cue=G.ride?G.ride.cueTid:null;
  const parad=RIDIN.parad||0, sk=RIDIN.skankel||0, skF=G.p3Sk||0;
  /* Batch 0.11: medan stallet tar ner hästen inför en avsittning är
     bromsen stallets, inte ryttarens — den besvarar inget kort (samma
     vakt som i Roblox init.client). */
  const hjalp=!ridAvsittVantar()&&((cue!==G.p3CueTid)||(parad>0.05&&G.p3Parad<=0.05)
    ||(sk>0.5&&skF<=0.5)||(sk<-0.5&&skF>=-0.5)
    ||(IN.bromsN!==G.p3BromsN)||(IN.drivN!==G.p3DrivN));
  G.p3CueTid=cue;G.p3Parad=parad;G.p3Sk=sk;G.p3BromsN=IN.bromsN;G.p3DrivN=IN.drivN;
  /* Över ett av ridhusets stående hinder hoppar hästen — bara bilden
     (samma G.luft som banans hopp). Passagen bedöms av HinderObs, inte här. */
  if(G.egenBana){ bbSteg(G.egenBana,G.px,G.py); if(G.hinderAktiva)stegaBana(dt); }   // egen bana: Påskhoppets bedömning
  else ridHinderSprang(G.p3Fore,dt);
  G.p3Fore={x:G.px,y:G.py};
  if(!G.egenBana&&!Lektionsmeny.tarOver())FriPass.steg(dt,hjalp);
  if(typeof ridpanelSteg==="function")ridpanelSteg(dt);
}
/* ── SITT AV BARA FRÅN HALT (Batch 0.11, E2) ─────────────────────────
   E och pekknappen SITT AV går hit. Står hästen sker avsittningen
   direkt. Rör hon sig BER trycket om halt: stallet tar ner henne, en rad
   säger vad som händer, och `ridAvsittSteg` sitter av när hon står —
   eller när nödutgången löser ut. Regeln själv bor i
   src/riding/avsittning.js och är densamma i Roblox.

   Svarar true när trycket togs emot (direkt eller som begäran). */
function ridAvsittVantar(){return !!(G.avsitt&&G.avsitt.vantar);}
function ridAvsittning(){
  if(G.scen!=="lektion"||!G.p3)return false;
  if(!G.avsitt)G.avsitt=Avsittning.ny();
  const r=G.ride||{};
  if(Avsittning.begar(G.avsitt,r.gangart,r.tempo)==="nu")return ridAvsittningNu();
  return true;
}
/* En bildruta av väntan. Anropas FÖRE ridsteget, så att bromsen den
   begär läses av samma bildrutas inmatning.

   NEDTAGNINGEN ÄR DEN SOM REDAN FINNS: samma halvhaltsförlopp som BROMS
   och S, med modellens egen spärr — en begäran som kommer medan ett
   förlopp pågår förbrukas utan att starta ett till. Ingen ny ridfysik.
   Skänkeln släpps, annars driver en hållen W-tangent emot bromsen.
   `IN.bromsN` rörs INTE: den räknar spelarens egna tryck, och det här
   är stallets hand, inte hennes. */
function ridAvsittSteg(dt){
  if(!ridAvsittVantar())return null;
  if(G.scen!=="lektion"||!G.p3){G.avsitt=null;return null;}
  const r=G.ride||{};
  const svar=Avsittning.steg(G.avsitt,r.gangart,r.tempo,dt);
  if(svar==="sitt_av"){ridAvsittningNu();return svar;}
  RIDIN.skankel=0;IN.driv=0;IN.drivTryck=false;IN.broms=true;
  return svar;
}
/* SJÄLVA AVSITTNINGEN. Ritten tar slut: ett pågående försök blir
   avbrutet (clear round: «avbruten»), fri träning släpps, och spelet
   lämnar över till den befintliga vägen efter ritten (P4 ersätter den). */
function ridAvsittningNu(){
  if(G.scen!=="lektion"||!G.p3)return false;
  G.avsitt=null;
  const X=RittLektion.kontext(G.t,RittLektion.tillRoblox(G.ride&&G.ride.gangart));
  Lektionsmeny.avbryt(X);
  FriPass.avbryt();
  RittLektion.slut();
  if(typeof doljKontrollHjalp==="function")doljKontrollHjalp();
  if(G.egenBana)bbSlut();
  G.p3=false;G.paus=false;
  const dom=domaRitt([],0,true);
  dom.tid=0;
  /* Inga moment bedömdes: efter-vägen visar inget snitt och ingen
     uppflyttningsrad för moment som inte längre finns (P3 § 9). */
  dom.p3=true;
  G.moment=null;G.momentKlart=false;
  /* #273 S3 (T1): efter avsittningen väntar VALET — stallet eller själv. */
  G.efter=(typeof Efter!=="undefined")?Efter.nyState(G.hastId):null;
  avslutaBana(dom);
  return true;
}
function visaMoment(){
  const m=G.moment;
  /* Raden visas på spelarens språk (#391). Svenskan är den gamla texten
     och står kvar som reserv; temats namn står gement som förut. */
  const T=(n,sv,...a)=>typeof tSpr==="function"?tSpr(n,...a):sv;
  const platsTxt=G.plats==="stor"?T("momentrad.stor"," · stora banan"):G.plats==="utebana"?T("momentrad.utebana"," · uteridbanan"):G.plats==="stig"?T("momentrad.stig"," · skogsstigen"):"";
  /* Dagens tema står kvar i rubriken hela lektionen. Hon säger det en
     gång, sex sekunder in, och sedan är det borta — men det är den enda
     saken hon bedömer, så det ska gå att läsa av när som helst. En
     tävling har en domare i stället för ett tema och får ingen. */
  const temaSv=(typeof lararFokusNamn==="function")?lararFokusNamn().toLowerCase():"";
  const temaId=(typeof lararFokusId==="function")?lararFokusId():null;
  const tema=temaSv&&temaId?T("larare.tema_"+temaId,temaSv).toLowerCase():temaSv;
  document.getElementById("momentLbl").textContent=
    T("momentrad.moment",`Moment ${G.momentIx+1} av ${G.lektion.length} · ${gruppNamn(G.grupp)}`,
      G.momentIx+1,G.lektion.length,gruppNamn(G.grupp))+platsTxt
    +(tema?T("momentrad.tema",` · tema: ${tema}`,tema):"");
  /* Namn och text på spelarens språk (#426); lektionen bär svenskan. */
  const mv=typeof momentVisning==="function"?momentVisning(m):m;
  document.getElementById("momentNamn").textContent=mv.namn;
  document.getElementById("momentText").textContent=
    mv.text+((m.ovning||MOMENT_OVNING[m.id])?T("momentrad.traningsbok"," · T öppnar övningen i träningsboken."):"");
  document.getElementById("momentMal").textContent=momentMalText(m,G.grupp);
  saga(mv.text,4);
}
/* ── DE TVÅ VÄGARNA UT UR ETT AVSLUTAT FÖRSÖK ────────────────────────
   Låg förut inbakade i stegaLektion. De är utbrutna för att panelen ska
   kunna kalla på exakt samma kod som lifecyclen gjorde — inte en kopia
   som kan glida isär från den. */

/* Rid om momentet. Samma moment-objekt, samma mätning, ny ackumulator. */
function momentProvaIgen(m){
  G.paus=false;
  G.momentForsok++;
  G.momentT=0;G.momentHall=0;G.momentKlart=false;
  if(typeof ugnetaNyttForsok==="function")ugnetaNyttForsok(m,G.momentForsok);
  visaMoment();
}

/* Betygsättningen av ett avslutat moment. Ett moment betygsätts EN
   gång — därför är den här utbruten och anropas från exakt ett ställe i
   varje väg ut. Ett tidigare utkast lät panelen sätta hoppaMoment och
   återinträda i grenen; då räknades momentet in i `bedomda` två gånger
   och godkäntgränsen flyttade sig tyst. */
function momentBetygsatt(m){
  if(!m||!m.bedoms)return;
  const mal2=momentMal(m,G.grupp);
  const andel=mal2?clamp((G.momentHall||0)/mal2.hall,0,1):1;
  G.betyg[m.id]=Skala.inverkan(G.ride.skala,G.grupp)*(0.25+0.75*andel);
  G.bedomda=(G.bedomda||0)+1;
  if(andel>=0.999)G.klarade=(G.klarade||0)+1;
}

/* Vidare till nästa moment, eller till domen om passet är slut. */
function momentNasta(){
  G.paus=false;
  G.momentIx++;
  G.momentForsok=1;
  if(G.momentIx<G.lektion.length){G.moment=G.lektion[G.momentIx];G.momentT=0;
    G.momentHall=0;G.momentKlart=false;visaMoment();}
  else{ // pass utan hoppning: inget hopprotokoll, ingen tidsregel
    const dom=domaRitt([],0,true);
    dom.tid=G.lektion.reduce((a,m)=>a+m.tid,0);
    G.moment=null; G.momentKlart=false;   // passet är över, inte pausat
    avslutaBana(dom);
  }
}

/* Nöj dig med försöket. Momentet BETYGSÄTTS fortfarande — spelaren
   hoppar över omridningen, inte bedömningen. */
function momentGaVidare(m){
  momentBetygsatt(m);
  momentNasta();
}

function stegaLektion(dt){
  /* Passet är slut när scenen bytt. Utan den här raden räknar ett extra
     anrop in ett helt nytt pass: avslutaBana registrerar, men G.moment
     ligger kvar och G.momentKlart är fortfarande sant, så nästa anrop
     registrerar igen. I dag skyddas det av att loopen slutar anropa vid
     scenbytet — det är ett skydd på fel ställe. */
  if(G.scen!=="lektion"&&G.scen!=="bana")return;
  const m=G.moment;if(!m)return;
  /* Den ledda genomgången först. Så länge den pågår tickar inte
     momentets stapel — annars mäts spelaren mot ett krav hon inte fått
     höra än. */
  if(typeof introRittSteg==="function"&&introRittSteg(dt))return;
  G.momentT+=dt;
  if(m.id==="bana"){
    if(!G.hinderAktiva)startaBana();
    stegaBana(dt);
    document.querySelector("#momentBar i").style.width=(G.nastaHinder-1)/6*100+"%";
  }else{
    /* Momentet klaras genom att HÅLLA kvaliteten, inte genom att vänta ut
       en klocka. Stapeln visar hållen tid, inte förfluten. Sjunker du under
       kravet rinner den tillbaka — långsammare än den fylls, för att ett
       ögonblicks slarv inte ska radera en hel långsida. */
    const mal=momentMal(m,G.grupp);
    if(mal){
      /* Både kvaliteten OCH tempot måste hållas. Kvaliteten ensam går
         att nå genom att sitta still; tempobandet gör att hon glider
         ur det om du inte rider henne. */
      const kval=Skala.inverkan(G.ride.skala,G.grupp);
      /* Och du måste ha KONTAKT. Ett moment mäter hästens tillstånd, och
         hästen kan hamna rätt av sig själv — en häst som driver in i
         skritt låg i skrittens band utan att någon rörde en tangent, och
         tre grupper gick att bli uppflyttad ur på det viset.

         Kravet är medvetet LÅGT: tygeln ska ligga över slakgränsen.
         Vilovärdet efter ett släppt Space är 0,34, alltså mitt i bandet
         — har du en gång tagit upp tyglarna har du kontakt, och så är
         det på riktigt också. Kravet fångar därför den som ALDRIG tagit
         upp dem, inte den som släpper mellan tagen. Det är hela
         avsikten: att stänga rent passivt spel, inte att kräva att man
         håller nere en tangent i tre minuter. */
      const kontakt=G.aids&&G.aids.tygel>K.TYGEL_BAND_MIN;
      const over=kval>=mal.krav&&kontakt&&iTempoBand(G.ride,G.grupp,m);
      G.momentHall=clamp((G.momentHall||0)+(over?dt:-dt*0.45),0,mal.hall);
      document.querySelector("#momentBar i").style.width=G.momentHall/mal.hall*100+"%";
      document.querySelector("#momentBar").classList.toggle("haller",over);
      G.momentKlart=G.momentHall>=mal.hall;
    }else{
      document.querySelector("#momentBar i").style.width=clamp(G.momentT/m.tid*100,0,100)+"%";
      G.momentKlart=G.momentT>=m.tid;
    }
    {const mt=document.getElementById("momentMal");
     if(mt)mt.textContent=momentMalText(m,G.grupp);}
    /* Ridläraren. Förr lästes den lägsta siffran på utbildningsskalan
       upp var trettonde sekund, och bytte den lägsta siffran bytte hon
       ämne mitt i meningen — en felrapport, inte en instruktör. Nu
       håller hon ETT tema hela lektionen och tiger när det går bra.
       Hon räknar sin egen paus, så G.sagaCd behövs inte här. */
    if(G.momentT>6&&typeof lararSteg==="function"){
      const rop=lararSteg(dt);
      if(rop)saga(rop,4.2);
    }
    /* Taket: även ett moment man inte klarar tar slut till slut, så att
       ingen fastnar. Då blir det underkänt, inte oändligt. */
    if(G.momentKlart||G.momentT>=m.tid*2.2||G.hoppaMoment){
      G.hoppaMoment=false;
      /* Stäng försöket FÖRST. Betyget, valet och replayen ska alla se
         samma avslutade ritt — inte en som stängs en bildruta senare. */
      if(typeof ugnetaStangForsok==="function")ugnetaStangForsok();
      /* Betyget vägs med hur mycket av hålltiden du faktiskt klarade.
         Utan det gick hela lektionen att sitta av i HALT: kvaliteten
         driver upp mot 0,72 när ingenting händer, taket m.tid*2.2 tvingar
         fram varje moment ändå, och passet blev godkänt med
         uppflyttningspoäng utan en meter ridning. Ett moment man aldrig
         höll är inte ett ridet moment.

         Golvet på 0,25 finns för att en ryttare som kämpar och nästan
         lyckas inte ska nollas — men 0,72 × 0,25 = 0,18 ligger under
         varje grupps krav, så att stå still räcker aldrig. */
      /* Ett försök kvar? Frågan ställs EN gång och styr både betyget
         och repetitionen — två anrop kunde annars glida isär och ge ett
         moment som både betygsätts och rids om. */
      const forsokKvar=(typeof ugnetaVillRepetera==="function")
        && ugnetaVillRepetera(m,G.momentForsok);
      if(!forsokKvar)momentBetygsatt(m);
      /* G02-C: en känd övning rids TVÅ försök genom samma lifecycle.
         Efter försök 1 ger Ugneta en sak som var bra, en att förbättra
         och ett tydligt "Prova igen"; efter försök 2 jämför hon mot
         försök 1. Repetitionen sker på det ordinarie momentet — samma
         moment-objekt, samma mätning, ingen parallell modell vid sidan
         om (PO-direktiv 2026-09-06 på #119).

         Betyget sätts först på det SISTA försöket. Ett moment som rids
         om ska inte räknas två gånger i `bedomda`/`klarade`; det vore
         en tyst regeländring av godkäntgränsen. */
      if(forsokKvar){
        /* G02-D: omridningen är spelarens BESLUT, inte lifecyclens.
           Panelen tar över här och kallar tillbaka på momentProvaIgen()
           eller momentGaVidare(). Svarar den nej — ingen DOM, ingen
           återkoppling att visa — går det gamla automatiska försöket
           igång som förut. Ingen lektion får låsa sig på en panel som
           inte gick att rita. */
        if(typeof visaForsokVal==="function"&&visaForsokVal(m,G.momentForsok,false))return;
        momentProvaIgen(m);
        return;
      }
      /* Efter DET SISTA försöket på en övning som rids två gånger finns
         det något att jämföra: den här ritten mot den förra. Då — och
         bara då — erbjuds valet igen, nu utan "Prova igen" eftersom
         försöken är slut. Ett moment som bara rids en gång får ingen
         panel; ett val utan innehåll är sämre än inget val. */
      if(G.momentForsok>=2&&typeof visaForsokVal==="function"
         &&visaForsokVal(m,G.momentForsok,true))return;
      momentNasta();
    }
  }
}
function avslutaBana(dom){
  /* Egen bana: ritten fortsätter. Resultatet visas, och banan börjar om
     från hinder 1 — man rider den så många gånger man vill. */
  if(G.egenBana){
    const tid=Math.round(G.t-G.banStart);
    saga(dom.utesluten?sprBesked("hopp.egen_utesluten",`Utesluten — ${dom.olydnader} olydnader. Banan börjar om från hinder 1.`,dom.olydnader)
      :sprBesked("hopp.egen_klar",`Klar! ${dom.hinderfel} fel, ${dom.olydnader} olydnader, ${tid} s. Banan börjar om från hinder 1.`,dom.hinderfel,dom.olydnader,tid),5);
    G.egenResultat={fel:dom.hinderfel, olydnader:dom.olydnader, tid, utesluten:!!dom.utesluten};
    startaBana();
    return;
  }
  passSlut();                        // före registreraPass — färdigheterna ska stå still
  if(G.hadeBana)G.betyg.bana=Skala.inverkan(G.ride.skala,G.grupp);
  if(G.tavling){ // tävlingen ger placering och rosett, inte uppflyttning
    G.domare=dom;G.scen="resultat";
    document.getElementById("protWrap").hidden=true;
    document.getElementById("viewToggle").hidden=true;
    visaTavlingsResultat(dom);
    return;
  }
  G.domare=dom;G.scen="resultat";
  document.getElementById("protWrap").hidden=true;
  document.getElementById("viewToggle").hidden=true;
  /* #273 S3 (T1, granskning R1): I HUVUDVÄGEN RÄKNAS PASSET NÄR
     EFTERVÅRDENS VAL ÄR GJORT — «Stallet tar hand om henne» eller den egna
     eftervården klar — precis som i Roblox. Den som sitter av och stänger
     fliken vid valet har inte avslutat passet. `efterKlar` (src/scenes.js)
     räknar och synkar. */
  if(dom&&dom.p3&&G.efter&&!G.efter.klar&&typeof Efter!=="undefined"){
    G.passRes=null;
    visaEftervard(dom);
    return;
  }
  raknaPass(dom);
  visaResultat(dom);
}
/* Räknar passet och skickar det till molnet. EN väg in, så att passet
   aldrig kan räknas två gånger: `dom.raknat` är kvittot. */
function raknaPass(dom){
  if(dom.raknat)return false;
  dom.raknat=true;
  G.passRes=registreraPass(dom);
  /* Molnet är frivilligt och får misslyckas tyst — resultatrutan visas
     likadant vare sig raden kom fram eller inte. */
  if(typeof synkSparaPass==="function"){synkSparaPass(dom);synkTryck();}
  return true;
}

/* ── HUD ── */
const PCOL={takt:"#4A737E",losgjordhet:"#56888A",kontakt:"#5F9C85",schvung:"#86AE79",rakriktning:"#C0B063",samling:"#D6AE3C"};
/* Mätarnas text på spelarens språk (#428). Svenskan står kvar som reserv
   och är den gamla texten; decimalkomma bara på svenska. Etiketterna
   skrivs om av matareEtiketter() vid språkbyte (sprakEtiketter i world.js). */
const MT=(n,sv,...a)=>typeof tSpr==="function"?tSpr(n,...a):sv;
const mDec=(v,d)=>{const t=v.toFixed(d);return typeof window!=="undefined"&&window.SPRAKET==="en"?t:t.replace(".",",");};
const skalaNamn=k=>MT("skala."+k,Skala.LABEL[k]);
const GANG_NYCKEL={halt:"gangart.halt",skritt:"gangart.walk",trav:"gangart.trot",galopp:"gangart.canter"};
const gangNamn=id=>{const g=Gait.G[id];return GANG_NYCKEL[id]?MT(GANG_NYCKEL[id],g.namn):g.namn;};
const HJALPRADER=[["skankel","matare.skankel","Skänkel","W/S"],["tygel","matare.tygel","Tygel","Space"],
  ["sits","matare.sits","Sits","⇧/Ctrl"],["styrning","matare.styr","Styr","A/D"]];
(function initHUD(){
  const pr=document.getElementById("pyrRows");
  for(const k of [...Skala.ORDER].reverse()){
    const d=document.createElement("div");d.className="prow";d.dataset.k=k;
    d.innerHTML=`<span class="pname">${skalaNamn(k)}</span>
      <span class="ptrack"><i class="pfill" style="background:${PCOL[k]}"></i><i class="pcap"></i></span>`;
    pr.appendChild(d);}
  const ar=document.getElementById("aidRows");
  for(const[k,nyckel,n,key]of HJALPRADER){
    const d=document.createElement("div");d.className="arow";d.dataset.k=k;
    let band="";
    if(k==="tygel")band=`<i class="band" style="left:22%;width:36%"></i>`;
    if(k==="skankel")band=`<i class="band" style="left:28%;width:45%"></i>`;
    d.innerHTML=`<span class="aname">${MT(nyckel,n)}</span><span class="atrack">${band}<i class="v"></i></span><span class="akey">${key}</span>`;
    ar.appendChild(d);}
  matareEtiketter();
})();
function matareEtiketter(){
  if(typeof document==="undefined")return;
  const satt=(sel,txt)=>{const el=document.querySelector(sel);if(el)el.textContent=txt;};
  for(const k of Skala.ORDER)satt(`.prow[data-k="${k}"] .pname`,skalaNamn(k));
  for(const[k,nyckel,n]of HJALPRADER)satt(`.arow[data-k="${k}"] .aname`,MT(nyckel,n));
  satt("#pyr .lbl",MT("matare.utbildningsskalan","Utbildningsskalan"));
  satt("#inverkan span",MT("matare.inverkan","Inverkan"));
  satt("#aids .lbl",MT("matare.hjalper","Hjälper"));
  const gb=document.getElementById("gait");
  const gl=gb&&gb.previousElementSibling;
  if(gl&&gl.classList.contains("lbl"))gl.textContent=MT("matare.gangart","Gångart");
  if(gb&&!G.ride)gb.textContent=gangNamn("halt");
  const vr=document.querySelectorAll("#vaxer .vaxrad span");
  if(vr[0])vr[0].textContent=MT("matare.hast_slappnar","Hästen slappnar av");
  if(vr[1])vr[1].textContent=MT("matare.du_mjukare","Du blir mjukare");
}
function ritaHUD(){
  if(!G.ride)return;
  for(const k of Skala.ORDER){
    const row=document.querySelector(`.prow[data-k="${k}"]`);if(!row)continue;
    const v=G.ride.skala[k];
    row.querySelector(".pfill").style.width=(v*100).toFixed(1)+"%";
    // takmarkering: kapas nivån av golvet under?
    let golv=1;for(const kk of Skala.ORDER){if(kk===k)break;if(G.ride.skala[kk]<golv)golv=G.ride.skala[kk];}
    const kapad=v>=golv+Skala.TOL-0.005&&golv<0.98;
    const cap=row.querySelector(".pcap");
    cap.classList.toggle("on",kapad);
    if(kapad)cap.style.width=((golv+Skala.TOL)*100).toFixed(1)+"%";
  }
  document.querySelector("#inverkan b").textContent=
    mDec(Skala.inverkan(G.ride.skala,G.grupp),2);
  document.getElementById("gait").textContent=gangNamn(G.ride.gangart)+(G.ride.gangart==="trav"
    ?(IN.latt?MT("matare.lattridning"," · lättridning"):MT("matare.nedsittning"," · nedsittning")):"");
  document.getElementById("tempo").textContent=mDec(G.ride.tempo,1)+" m/s";
  /* Känsla är information, inte kraft: har du den ser du spänningen
     hela tiden, inte bara när den redan är för hög. */
  {const w=document.getElementById("gaitWarn"), sp=G.ride.spanning;
   const diag=G.ride.gangart==="trav"&&IN.latt&&IN.diagonal===0;
   const kanner=(typeof jagHar==="function")&&jagHar("kansla");
   let txt, ton="";
   if(sp>0.6){ txt=MT("matare.spand","SPÄND")+(kanner?" "+mDec(sp,2):""); ton="hog"; }
   else if(diag) txt=MT("matare.fel_diagonal","FEL DIAGONAL (Q)");
   else if(kanner){ txt=MT("matare.spanning","SPÄNNING")+" "+mDec(sp,2);
     ton=sp>0.40?"mitt":"lag"; }
   else txt="";
   w.textContent=txt;
   w.className=ton;}
  if(G.aids)for(const k in IN.kan){
    const row=document.querySelector(`.arow[data-k="${k}"] .v`);if(!row)continue;
    const v=k==="sits"?(G.aids[k]+1)/2:k==="styrning"?(G.aids[k]+1)/2:G.aids[k];
    if(k==="styrning"){row.style.left=(v*100-2)+"%";row.style.width="4%";}
    else{row.style.left=0;row.style.width=(v*100)+"%";}
  }
  if(typeof ritaIntroTangenter==="function")ritaIntroTangenter();
  if(G.sagaT>0){G.sagaT-=1/60;if(G.sagaT<=0)document.getElementById("saga").classList.remove("on");}
}

/* ── Huvudloop ── */
let last=performance.now();
function loop(now){
  /* Telefon (src/enhet.js, Tobias 2026-12-06): spelet startar aldrig. */
  if(typeof UBRF_TELEFON!=="undefined"&&UBRF_TELEFON)return;
  /* 3D-modulerna laddas efter den här filen — vänta tills de finns. */
  if(typeof gl3dLage!=="function"){requestAnimationFrame(loop);return;}
  /* Batch 1.2: mätaren får rutans VERKLIGA längd, före dt-taket. Den
     läser bara; spelets `dt` räknas exakt som förut. */
  if(typeof bildmatareSteg==="function")bildmatareSteg((now-last)/1000,now);
  const dt=Math.min((now-last)/1000,0.05);last=now;G.t+=dt;
  ljudPuls(dt);
  /* Väntande avsittning stegas FÖRE scenvalet: sitter hon av i den här
     bildrutan ska resten av rutan rita den nya scenen, inte en ritt som
     just tog slut. Pausen håller även den här klockan. */
  if(!G.paus&&iSadeln())ridAvsittSteg(dt);
  if(G.scen==="lektion"||G.scen==="bana"){
    /* PAUS: världen ritas fortfarande — spelaren ska se var hon står —
       men ingenting stegas. Utan det red hästen vidare medan replayen
       låg öppen, och försöket hon just tittade på hann bli ogiltigt. */
    if(G.paus&&G.plats==="stor"&&G.ride){
      G.ride.faltDrar=G.ride.fyrsprang=G.ride.faltRedo=false;
      G.ride.faltDriv=RIDIN.skankel>.5||IN.driv>0;
    }
    if(!G.paus){
      stegaRitt(dt);stegaNPC(dt);
      if(G.p3)stegaP3(dt);else stegaLektion(dt);
      ridHoppSteg(dt);
    }
    if(G.vy==="2d"){gl3dLage(false);draw2D(G);}else draw3D(G);
    if(G.vy==="2d"&&typeof bbRitaKarta==="function")bbRitaKarta();
    ritaHUD(); ritaVaxer();
  } else if(G.scen==="gard"||G.scen==="stallinne"||G.scen==="ridhusinne"){
    gl3dLage(false);
    stegaVandring(dt);ritaVandring();
  } else if(G.scen==="resultat"){
    if(G.vy==="2d"){gl3dLage(false);draw2D(G);}else draw3D(G);
  } else gl3dLage(false);
  /* Ridpanelen ritas (eller döljs) i VARJE scen: efter en avsittning ska
     den bort även när ingen ritt längre stegas. */
  if(typeof ridpanelRita==="function")ridpanelRita();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
