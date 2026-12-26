/* ══════════════════════════════════════════════════════════════════
   MODELLEN — rak port av Luau-modulerna. Samma konstanter, samma
   formler, samma pyramidregel. Om något känns annorlunda än i
   Roblox-versionen är det en bugg här, inte ett designbeslut.
   ══════════════════════════════════════════════════════════════════ */
"use strict";
const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
const approach=(nuv,mal,upp,ner,dt)=> mal>nuv ? nuv+Math.min(mal-nuv,upp*dt) : nuv-Math.min(nuv-mal,ner*dt);

/* ── Utbildningsskalan ── */
const Skala={
  ORDER:["takt","losgjordhet","kontakt","schvung","rakriktning","samling"],
  LABEL:{takt:"Takt",losgjordhet:"Lösgjordhet",kontakt:"Kontakt",schvung:"Schvung",rakriktning:"Rakriktning",samling:"Samling"},
  TOL:0.12,
  FORVANTAN:{ledlektion:.25,knatte:.35,minior:.42,grupp1:.52,grupp2:.58,grupp3:.64,grupp4:.70,grupp5:.76,hoppgrupp:.72},
  VIKTER:{
    grupp2:{takt:.28,losgjordhet:.26,kontakt:.22,schvung:.16,rakriktning:.08},
    grupp3:{takt:.22,losgjordhet:.22,kontakt:.22,schvung:.18,rakriktning:.16},
    grupp4:{takt:.18,losgjordhet:.18,kontakt:.20,schvung:.20,rakriktning:.18,samling:.06},
    hoppgrupp:{takt:.30,losgjordhet:.15,kontakt:.18,schvung:.20,rakriktning:.17},
  },
  tom(){const t={};for(const k of this.ORDER)t[k]=0;return t;},
  /* Taket sätts av den SVAGASTE nivån under — golvregeln. */
  pyramid(s){let golv=1.0;for(const k of this.ORDER){let v=s[k]||0;const tak=golv+this.TOL;
    if(v>tak)v=tak; s[k]=clamp(v,0,1); if(s[k]<golv)golv=s[k];}return s;},
  inverkan(s,niva){const w=this.VIKTER[niva]||this.VIKTER.grupp3;let su=0,vi=0;
    for(const k in w){su+=(s[k]||0)*w[k];vi+=w[k];}return vi>0?su/vi:0;},
  svagaste(s,niva){const w=this.VIKTER[niva]||this.VIKTER.grupp3;
    const krav=(this.FORVANTAN[niva]||0.55)*0.85;
    for(const k of this.ORDER) if(w[k]!==undefined && (s[k]||0)<krav) return k;
    let varst="takt",lo=9;for(const k of this.ORDER)if(w[k]!==undefined&&(s[k]||0)<lo){lo=s[k];varst=k;}
    return varst;},
};

/* ── GaitConfig ── */
const Gait={
  SPRANG:{hast:3.50,D:3.25,C:3.00,B:2.75},
  G:{
    /* `upp`/`ner` är tempots svar INOM gångarten, i m/s², och `svangTau`
       hur trögt kurvaturen följer styrningen (multiplikator på basen i
       game.js). Före G02-A.1 P3 var alla tre lika för varje gångart, och
       det var därför skritt, trav och galopp kändes som samma sak i olika
       hastighet.

       Nu har de var sin karaktär, byggd av tröghet och inte av animation:
         skritt  lugn och planterad, snabbast att rätta sig, snävast sväng
         trav    mest framåtenergi, svarar villigt utan att bli nervös
         galopp  tyngst rörelsemängd, vidast känsla i svängen, mjukast ned

       Att galoppen har LÄGST `ner` är avsikten: en galopp som bromsar lika
       tvärt som en skritt känns som ett fordon. Arbetsordern säger
       uttryckligen "smoothest decel" för galopp.

       TALEN ÄR ROBLOX EGNA. Gaits.luau hade redan accel/retard per
       gångart — precis som den hade cue-modellen före webben. Jag skrev
       först ett eget set och bytte till Roblox när jag såg det: två
       genomtänkta uppsättningar är sämre än en, och paritetskravet
       avgör vilken som ska bort. `svangTau` är däremot ny och speglas
       till Roblox i stället. */
    halt:{namn:"Halt",min:0,max:0.20,norm:0,steg:0,upp:3.2,ner:5.5,svangTau:1.00},
    skritt:{namn:"Skritt",min:0.90,max:2.00,norm:1.45,steg:0.46,upp:2.6,ner:3.4,svangTau:0.85},
    trav:{namn:"Trav",min:2.40,max:4.30,norm:3.20,steg:0.63,upp:2.9,ner:3.6,svangTau:1.00},
    galopp:{namn:"Galopp",min:4.60,max:8.00,norm:5.60,steg:1.00,upp:3.4,ner:3.2,svangTau:1.45},
  },
  HYST:0.35,
  forTempo(t,nuv){const h=this.HYST,k=nuv&&this.G[nuv];
    if(k&&t>=k.min-h&&t<=k.max+h)return nuv;
    if(t<0.25)return"halt"; if(t<2.20)return"skritt"; if(t<4.45)return"trav"; return"galopp";},
  /* CYKELLÄNGD: sträckan hästen färdas under ETT helt fasvarv (fas 0→1),
     alltså ett helt gångartsvarv — inte ett enskilt hovnedslag. Samma
     storhet som Gaits.cycleLength i Roblox (norm ÷ cycles). Vid normtempo
     och neutral häst: skritt 1,61 m, trav 2,21 m, galopp 3,50 m, mot
     Roblox 1,45 / 2,13 / 3,20. Den som driver gångartsfasen ska dela
     sträckan med DEN HÄR siffran och ingenting annat. */
  steglangd(kat,g,schvung,spanning){const bas=this.SPRANG[kat]||3.5,gg=this.G[g];
    if(!gg||gg.steg===0)return 0;
    return bas*gg.steg*clamp(1+0.22*(schvung-0.5)-0.18*spanning,0.72,1.28);},
};

/* ── RideModel ── */
const K={
  AMPLITUD_SKALA:0.22, AIDS_TAU:0.30, MJUKHET_EMA:3.0,
  TYGEL_BAND_MIN:0.22, TYGEL_BAND_MAX:0.58, TYGEL_HART:0.72,
  SKANKEL_TROSKEL:0.28, SKANKEL_FOR_MYCKET:0.85,
  HH_FONSTER:0.45, HH_MIN_AMPLITUD:0.18, HH_COOLDOWN:1.2,
  BAS_STIGNING:0.55, BAS_FALL:0.95,
  SPANNING_STIGNING:1.10, SPANNING_FALL:0.42,
  /* ── GRUNDHJÄLPEN ÄR EN CUE, INTE EN GASPEDAL (PO 2026-09-05) ──
     Förut låg skänkeln som en konstant term ovanpå hästens egen norm:
     `begäran = (skänkel − tygel·0,9)·3,2`. Etablerade du skritt och höll
     kvar skänkeln hamnade målet över skrittens tak och hon travade iväg;
     släppte du helt föll takten. Skritt gick alltså bara att hålla genom
     att balansera skänkeln på ett exakt värde — en bilgas.

     Nu ber en FRAMÅTDRIVANDE IMPULS om nästa gångart. Hästen bär den
     därefter själv tills ryttaren ber om något annat: halvhalt, tygel
     eller sits tar henne ner ett steg. Det som mäts är alltså ändringen
     i hjälpen, inte dess nivå.

     Trösklarna ligger över handens normala darr (mjukheten mäter samma
     storhet med K.AMPLITUD_SKALA 0,22) så att en ostadig hand inte råkar
     be om galopp. Spärren hindrar att en enda rörelse räknas två gånger
     och ger övergången tid att bli klar innan nästa kan begäras. */
  CUE_UPP:0.16, CUE_NER:0.13, CUE_SPARR:0.9, SITS_PARAD:0.78,
  /* #461: kortaste tid mellan en hjälp och nästa tryck på DRIV eller BROMS.
     Samma tal som Roblox Config.RIDINPUT.ImpulsSparr; ridtest jämför dem. */
  TRYCK_SPARR:0.6,
  /* ── IMPULSEN MÄTS ÖVER ETT FÖNSTER, INTE PER BILDRUTA (P4) ──
     Det här är rättelsen av ett fel som P2 införde och som inga tester
     såg, därför att varje test körde stepRide direkt med hjälper som
     hoppar färdigt på en bildruta.

     I SPELET gör de inte det. src/game.js rampar hjälpen mot sitt mål
     med STIG = 0,28 s, alltså 3,57 enheter i sekunden, alltså 0,0595
     per bildruta i 60 Hz. Tröskeln för en framåtimpuls är 0,16. En
     rampad hjälp når den ALDRIG. Uppmätt på byggd sida före rättelsen:
     W i botten från stillastående, sex sekunder — hästen stannade i
     skritt, och gjorde det för alltid. Hela gångartsstegen var
     onåbar för en spelare med tangentbord eller pekskärm.

     Impulsen är därför resan från hjälpens LÄGSTA värde under det
     senaste fönstret upp till nu. En ramp som klättrar 0,36 på 0,10 s
     räknas som 0,36, inte som sex separata 0,0595. En HÅLLEN hjälp ger
     fortfarande ingenting: fönstret kommer ikapp och resan blir noll
     igen. Det var poängen med PO-beslutet och den står kvar.

     0,45 s är valt så att hela inrampningen (0,28 s) ryms med marginal
     och så att spärren (0,9 s) fortfarande är dubbelt så lång — annars
     hade ETT tryck kunnat räknas två gånger.

     Roblox löser samma sak utan fönster: där är gaitUp/gaitDown
     tangentflanker, alltså redan diskreta händelser. Webbens hjälp är
     analog och utjämnad, och fönstret är den analoga motsvarigheten
     till en flank. Regeln är densamma på båda ytorna. */
  CUE_FONSTER:0.45,
  /* NEUTRALLÄGET. Ryttaren sitter aldrig med släppt skänkel; det som
     gäller när ingenting hålls är ett mittvärde. Fönstret sås med de
     här talen, så att en ryttare som sätter sig upp och INTE gör något
     inte råkar be om skritt.

     Det var det andra felet P4 mätte fram: `_prev` såddes med noll
     hjälp, neutral skänkel är 0,42, och hästen läste alltså sin egen
     uppsittning som en framåtimpuls och gick i väg av sig själv.
     Sådden med noll fanns av ett riktigt skäl — en hjälp som redan
     ligger på ska räknas som pålagd — och det skälet överlever: en
     ryttare som sätter sig med 0,78 i skänkeln ligger 0,36 över
     neutral och ber alltså om skritt, precis som förut.

     TALEN MÅSTE VARA SAMMA som mittvärdena i ridAvsiktTillHjalp() i
     src/game.js. tools/ridtest.mjs har ett prov som faller om de
     glider isär — modellen kan inte läsa spelets inputlager, så
     kopplingen måste bevakas i stället för antas. */
  SKANKEL_NEUTRAL:0.42, TYGEL_NEUTRAL:0.34, SITS_NEUTRAL:0.20,
  /* Och hjälpens TAK, av samma skäl. Ryttaren når aldrig 1,0: tygeln
     går till 0,80 och sitsen till 0,85 i ridAvsiktTillHjalp(). En
     styrka som räknas mot 1,0 skulle alltså aldrig kunna bli hel, och
     paradens bestämda ände vore omöjlig att be om. Bevakas av samma
     prov i tools/ridtest.mjs som neutralvärdena. */
  TYGEL_MAX:0.80, SITS_MAX:0.85,
  /* Kvar av den gamla termen: hjälpen får fortfarande variera tempot
     INOM gångarten — det är skillnaden mellan en samlad och en utsträckt
     skritt — men inte längre bära över ett gångartsband. Skrittens band
     är 1,10 brett, så 0,6 räcker till nyans och inte till att byta. */
  HALL_BAND:0.60,
  /* ── ÖVERGÅNGEN ÄR ETT FÖRLOPP, INTE ETT SNÄPP (G02-A.1 P2) ──
     Mätt före trimningen: halt→skritt tog 0,14 s, skritt→trav 0,18 och
     trav→galopp 0,26 — hästen bytte gångart nästan omedelbart. Nedåt tog
     paraden 1,99 s. Obalansen kändes som att gasa en maskin uppåt och
     bromsa en lastbil nedåt.

     Längderna nedan ligger i mitten av arbetsorderns kuvert (0,6–1,0 /
     0,7–1,2 / 0,9–1,5 uppåt, 0,6–1,2 nedåt). De är TRIMVÄRDEN, inte
     realismkanon: en verklig häst varierar med utbildning och dagsform,
     och den variationen hör G02-B till.

     Tempot följer en mjukstegskurva över förloppet — ingen platå att
     fastna på, ingen studs i slutet. Gångartsetiketten byter en bit in i
     förloppet (BYTPUNKT), inte vid dess början: hästen är på väg in i
     travet en stund innan travet syns. */
  OVERGANG:{ upp:{skritt:0.80, trav:0.95, galopp:1.20}, ner:0.90, BYTPUNKT:0.55,
    /* ── PARADEN FÅR VARA MJUK ELLER BESTÄMD (G02-A.1 P5) ──
       Nedåt var förloppet lika långt oavsett hur ryttaren bad. Uppmätt:
       en normal parad (tygel 0,65) och en mycket stark (tygel 0,95 +
       full sits) stannade från galopp på 2,58 respektive 2,57 s och
       6,33 respektive 6,29 m, med samma toppinbromsning 5,1 m/s².
       VARJE halt var alltså en nödbromsning, och hjälpens styrka
       ändrade ingenting.

       Nu ligger längden mellan nerMjuk och nerHart efter hur långt
       tygeln och sitsen går förbi sitt eget hållande läge. Båda ändarna
       ryms i arbetsorderns kuvert för nedåtgående övergångar
       (0,6–1,2 s) efter att hästens tyngd och tröghet skalat dem —
       provet i tools/ridtest.mjs mäter stallets lättaste och tyngsta
       häst, inte bara den neutrala.

       nerMjuk stod på 1,05 tills skalan rebasades till 1,0 för en
       neutral häst (senior review 2026-09-05). Då blev talen literala,
       och den lättaste hästen landade på 1,22 s — utanför taket.
       0,98 ger 1,10–1,14 s för ytterhästarna, alltså marginal åt båda
       håll.

       Roblox har samma skillnad sedan tidigare, men uttryckt som en
       tangent: M.BrakeExtra läggs på när S hålls. Webbens hjälp är
       analog, så styrkan läses ur hjälpen i stället för ur en knapp.
       Beteendet är detsamma — ber du bestämdare stannar hon fortare. */
    nerMjuk:0.98, nerHart:0.78,
    /* KUVERTEN ur arbetsordern, i sekunder, som hårda gränser och inte
       som förhoppningar. Baslängderna ovan ligger inne i dem, men
       hästens tyngd och tröghet skalar längden med mellan ungefär 0,75
       och 1,3 — en tung, seg häst hamnade utanför uppåt och en lätt,
       villig utanför nedåt. Uppmätt: nedåt 0,54 s med full parad på en
       lätt häst, mot golvet 0,60.

       Att klippa längden här i stället för att trimma bort skalningen
       är avsiktligt: skalningen ÄR hästens karaktär och ska finnas
       kvar, men kuvertet är ett produktbeslut och gäller alla hästar. */
    /* KUVERTEN ur arbetsordern (nedåt 0,60–1,20 s) bevakas av ett prov
       i tools/ridtest.mjs som mäter tyngsta och lättaste hästen, inte
       av en klippning här.

       Jag skrev först klippningen. Den visade sig aldrig slå till för
       någon häst i stallet — och hade den gjort det hade den TYSTAT
       provet i stället för att låta det säga ifrån. En gräns som gömmer
       just det den finns för att fånga är sämre än ingen gräns. */ },
};
/* Gångarterna i ordning. Cue:n stegar i den här listan, ett steg i taget. */
const GANGORDNING=["halt","skritt","trav","galopp"];

function nyState(dagsform,rang,sadellage){
  /* UTGÅNGSLÄGET ÄR KANON (senior re-review #87, blocker 2). Talen
     stod som literaler här; nu står de i SVAR_START i
     src/riding/svar.js, och Roblox läser samma tal ur RidKanon.START.
     Inget värde ändrades på webben — men de två ytorna startade förut
     olika ritt, och det är blockeraren. */
  const ST = (typeof SVAR_START !== "undefined") ? SVAR_START : null;
  const st = {skala:Skala.tom(),spanning:ST.SPANNING,tempo:0,gangart:"halt",steglangd:0,
    /* Den gångart ryttaren senast BAD om. Hästen bär den tills hon ombeds
       något annat; `gangart` är vad hon faktiskt går just nu, och de två
       skiljer sig under en övergång. */
    malGangart:"halt", cue:null, cueTid:-99, overgang:null,
    /* ── TRE TIDER, TRE NAMN (senior review #87, blocker 3) ───────────
       Fältet hette `senasteOvergang` och mätte en tredje sak än de två
       kommentarerna påstod. Uppmätt på b01e90c, halt→skritt genom
       spelet: svarstid 0,147 s · etablering 0,55 s efter svaret ·
       förloppet 1,017 s. Fältet rapporterade 0,55 — alltså varken
       "begäran → etablerad" eller "förloppets längd", utan avståndet
       från svaret till att etiketten byter.

       G02-C ska bedöma timing och mjukhet och får inte gissa. Därför
       tre fält med var sin låsta betydelse:

         svarstid        begäran → hästen BÖRJAR svara
         overgangstid    förloppets faktiska längd (svar → rörelsen klar)
         etableringstid  begäran → `gangart` ÄR den beddna

       Etableringen ligger mellan de två: etiketten byter vid
       K.OVERGANG.BYTPUNKT av förloppet, så etableringstid ≈ svarstid +
       BYTPUNKT × overgangstid. Att den ändå mäts och inte räknas fram
       är avsikten — räknas den fram kan den inte avslöja att modellen
       slutat följa sin egen kurva. */
    overgangstid:0, etableringstid:0,
    /* Senast LÄSTA parad och när. 0/-99 tills ryttaren gett en. */
    paradKval:0, paradTid:-99,
    /* ── HÄSTENS SVAR (G02-B punkt 2) ─────────────────────────────
       Den gångart ryttaren BAD om, som kan skilja sig från den hästen
       bär åt sig — under svarstiden har hon hört hjälpen men ännu inte
       börjat svara. Före G02-B fanns ingen sådan lucka: cue:n startade
       förloppet i samma bildruta.

       `balans` och `fokus` fanns bara som härledningar i telemetrin.
       Nu är de tillstånd med egna källor, och `energi` är ny. Alla tre
       startar där en utvilad, uppmärksam häst står, så att Gate 01:s
       beteende är utgångsläget och avvikelsen växer därifrån. */
    beddGangart:"halt", svarstid:0, svarTid:-99,
    balans:ST.BALANS, fokus:ST.FOKUS, energi:0,
    rang:rang??ST.RANG,dagsform:dagsform??ST.DAGSFORM,
    sadellage:sadellage??ST.SADELLAGE,mjukhet:ST.MJUKHET,
    _prev:null,_medel:null,_hist:[],_hh:{fas:0,t:0,kval:0},_senasteHH:-99,_senastePar:-99,_tid:0,
    _cueSparr:0,_overgangStart:-99,_cueFonster:null,_vantar:null};
  /* Energin börjar i dagsformen. En häst som haft en tung dag går ut
     med mindre i tanken, och det är samma tal ridläraren redan ser. */
  st.energi = svarStartEnergi(st.dagsform);
  return st;
}

function stepRide(s,a,h,ctx,dt){
  if(dt<=0)return s; s._tid+=dt;
  /* Hjälperna i ridningens ord, en gång per bildruta. Både hästens svar
     och målvärdena läser dem; att räkna dem två gånger vore två
     sanningar om samma bildruta. */
  const HS=(typeof hjalpSemantik==="function")?hjalpSemantik(a):null;
  // mjukhet: amplitud mot glidande medel
  /* `_prev` är bildrutan innan. Den används av HALVHALTEN, som är en
     rörelse med riktning och vändpunkt och därför måste läsas bildruta
     för bildruta. Cue:n läser i stället fönstret nedan.

     Glidande medelvärdet sås med den faktiska hjälpen — det mäter
     handens darr, och där är utgångsläget inte noll utan det hon
     håller. */
  if(!s._medel){s._medel={skankel:a.skankel,tygel:a.tygel,sits:a.sits,styrning:a.styrning};
    s._prev={...a};
    /* Fönstret sås med NEUTRALLÄGET, inte med noll och inte med den
       första bildrutans hjälp. Se K.SKANKEL_NEUTRAL för varför. */
    s._cueFonster=[{t:s._tid,k:K.SKANKEL_NEUTRAL,ty:K.TYGEL_NEUTRAL,si:K.SITS_NEUTRAL}];}
  else{
    const m=s._medel,beta=clamp(dt/K.AIDS_TAU,0,1);
    const avvik=Math.abs(a.skankel-m.skankel)+Math.abs(a.tygel-m.tygel)
      +0.7*Math.abs(a.sits-m.sits)+0.7*Math.abs(a.styrning-m.styrning);
    m.skankel+=(a.skankel-m.skankel)*beta; m.tygel+=(a.tygel-m.tygel)*beta;
    m.sits+=(a.sits-m.sits)*beta; m.styrning+=(a.styrning-m.styrning)*beta;
    /* Färdigheten vidgar fönstret: en van hand får darra mer innan
       mjukheten faller, och hittar tillbaka snabbare efter ett ryck.
       Saknas F gäller nybörjarens värden — modellen fungerar utan. */
    const F=ctx.fard||{};
    const kvot=avvik/(K.AMPLITUD_SKALA*(F.amplitud||1)), tick=1/(1+kvot*kvot);
    s.mjukhet+= (tick-s.mjukhet)*clamp(K.MJUKHET_EMA*(F.mjukhetFart||1)*dt,0,1);
  }
  // halvhalt
  let hhKval=0;
  /* `_hh` skapas av nyState(). Ett ridtillstånd som passerat JSON —
     molnsynk, sparning, ett prov som byter ut G.ride — har `_prev` men
     inget `_hh`, och kastade då "Cannot read properties of undefined
     (reading 'fas')" på ANDRA bildrutan, eftersom `_prev` skrivs i slutet
     av den första. Halvhalten återupptas hellre från vila än fäller
     ridsteget. */
  {const hh=s._hh||(s._hh={fas:0,t:0,kval:0}),p=s._prev;
   if(p){const dS=a.sits-p.sits,dK=a.skankel-p.skankel,dT=a.tygel-p.tygel;
    if(hh.fas===0){
      const hhMin=K.HH_MIN_AMPLITUD*((ctx.fard&&ctx.fard.hhAmplitud)||1);
      if(dS>0&&dK>0&&dT>0&&(dS+dK+dT)>=hhMin&&(s._tid-s._senasteHH)>K.HH_COOLDOWN){
        hh.fas=1;hh.t=0;const m=(dS+dK+dT)/3;
        const av=(Math.abs(dS-m)+Math.abs(dK-m)+Math.abs(dT-m))/3;
        hh.kval=clamp(1-av/Math.max(m,0.05),0,1);}
    }else{hh.t+=dt;
      if(hh.t>K.HH_FONSTER*((ctx.fard&&ctx.fard.hhFonster)||1)){hh.fas=0;hhKval=-0.35;}
      else if(dT<-0.02&&a.tygel<=p.tygel){hh.fas=0;s._senasteHH=s._tid;hhKval=hh.kval;}}}
  }
  /* ── PARADEN SOM EGEN SIGNAL (G02-B punkt 1) ──────────────────────
     Två vägar in, EN signal ut.

       `a.parad`  ryttaren ber uttryckligen om en halvhalt — en egen
                  kanal från tangenten/knappen, inte tre hjälper som
                  knuffas samtidigt för att låtsas vara en.
       mönstret   sits, skänkel och tygel som stiger ihop och en tygel
                  som ger efter. Den som rider paraden med riktiga
                  hjälper ska fortfarande få den, och gör det här.

     Den uttryckliga signalen läses på FLANKEN uppåt. Kanalen är en
     ramp, så utan flankläsning skulle en enda parad räknas i varje
     bildruta den är över tröskeln. Kvaliteten fryses i samma ögonblick:
     en halvhalt bedöms på hjälperna som fanns när den gavs, inte på
     dem som råkar finnas när rampen klingar av.

     hhKval < 0 — en påbörjad parad som rann ut i sanden — lämnas orörd.
     Det är ett straff mönsterläsningen delar ut, och den uttryckliga
     kanalen kan varken orsaka eller lösa upp det. */
  let paradKval=0, bromsNu=false;
  {const pIn=clamp(a.parad||0,0,1);
   const pFore=s._prev?clamp(s._prev.parad||0,0,1):0;
   const TR=(typeof HJALP_KANON!=="undefined")?HJALP_KANON.PARAD_TROSKEL:0.05;
   /* #461: ett tryck på BROMS är ett steg ned även när det kommer innan
      halvhalten kan ges igen. Halvhaltens verkan på fokus och samling har
      kvar sin egen spärr nedan; det är bara steget som räknas. */
   bromsNu=!!a.bromsTryck&&pIn>TR&&pFore<=TR;
   if(pIn>TR&&pFore<=TR&&(s._tid-s._senastePar)>K.HH_COOLDOWN){
     paradKval=(typeof paradKvalitet==="function")?paradKvalitet(a):0.75;
     s._senastePar=s._tid;
     /* PUBLICERAD, inte bara använd. Kvaliteten är det enda som skiljer
        en halvhalt från ett ryck i tygeln, och den ska gå att läsa ut —
        av telemetrin, av ridläraren och av G02-C. Att bara låta den
        gångas in i samlingen vore att gömma den bakom en skala som
        dessutom faller tillbaka mellan halvhalterna.

        [KÄND BEGRÄNSNING] Samlingen sjunker 0,16 per bildruta utan
        halvhalt (raden i målvärdena nedan är Gate 01:s), så en serie
        halvhalter bygger inte upp samling i dag oavsett kvalitet.
        Mätt 2026-09-05: fjorton halvhalter i trav gav samling 0,000
        både välridna och slarviga. Att ändra samlingens dynamik är en
        känsloändring och hör hemma i G02-B punkt 2 (hästens svar), inte
        i den här punkten. Kvaliteten publiceras därför nu; vad hästen
        gör av den är nästa checkpoint. */
     s.paradKval=paradKval; s.paradTid=s._tid;}}
  /* Den signal resten av modellen läser. Mönstret får företräde bara
     när det faktiskt lästes den här bildrutan. */
  const parad=paradKval>0?paradKval:(hhKval>0?hhKval:0);
  /* ── CUE: ryttaren BER om en gångart, hästen bär den ──────────────
     Uppåt av en framåtdrivande impuls — skänkeln ökar tydligt medan
     tygeln inte håller emot. Nedåt av en fullbordad halvhalt, eller av
     tygel eller sits som tas på. Halvhalten är den ridmässigt rätta
     nedåtgående hjälpen och får därför gälla även när den är svag.

     Spärren gör att en enda rörelse inte räknas två gånger, och att
     hästen hinner göra klart övergången innan nästa kan begäras. */
  {const p=s._prev;
   s._cueSparr=Math.max(0,(s._cueSparr||0)-dt);
   /* Fönstret: hjälpens lägsta värde den senaste K.CUE_FONSTER-sekunden.
      Impulsen är resan därifrån upp till nu. Bufferten är ~27 poster i
      60 Hz och skrivs framifrån, så ingen allokering per bildruta. */
   const CF=s._cueFonster||(s._cueFonster=[{t:s._tid,k:K.SKANKEL_NEUTRAL,ty:K.TYGEL_NEUTRAL,si:K.SITS_NEUTRAL}]);
   CF.push({t:s._tid,k:a.skankel,ty:a.tygel,si:a.sits});
   while(CF.length>1&&CF[0].t<s._tid-K.CUE_FONSTER)CF.shift();
   let botK=CF[0].k,botT=CF[0].ty,botS=CF[0].si;
   for(let i=1;i<CF.length;i++){
     if(CF[i].k<botK)botK=CF[i].k;
     if(CF[i].ty<botT)botT=CF[i].ty;
     if(CF[i].si<botS)botS=CF[i].si;}
   /* Bildrutan är marginalen: ett tryck efter exakt 0,6 s ska räknas. */
   const fri=s._cueSparr<=0;
   const tryckFri=s._cueSparr<=K.CUE_SPARR-K.TRYCK_SPARR+Math.min(dt,1/30);
   const broms=bromsNu&&tryckFri;
   /* DRIV räknas på trycket, inte på skänkelns resa: är skänkeln redan uppe
      finns ingen resa att mäta. En hållen skänkel är fortfarande inget tryck. */
   const driv=!!a.drivTryck&&!broms&&tryckFri&&a.tygel<=K.TYGEL_BAND_MAX;
   const tryck=broms||driv;
   if(p&&(fri||tryck)){
     const dK=a.skankel-botK, dT=a.tygel-botT, dS=a.sits-botS;
     /* Ett tryck på DRIV eller BROMS räknas från den gångart spelaren SENAST
        BAD OM, som Roblox `_targetGait`: två tryck är två steg även om hästen inte
        hunnit svara på det första. Andra hjälper kommer tidigast efter
        CUE_SPARR, och då har stegen redan börjat. */
     let i=GANGORDNING.indexOf((tryck?s.beddGangart:s.malGangart)||s.gangart); if(i<0)i=0;
     let cue=null;
     /* ASYMMETRIN ÄR AVSIKTLIG, och den är ridmässig.

        UPPÅT krävs en NY impuls varje gång. En hållen skänkel är inte en
        fortsatt begäran om mer fart — man rider framåt med skänkeln på
        utan att hästen accelererar. Det var precis den gaspedalen
        beslutet tog bort.

        NEDÅT räcker det att den starka hjälpen LIGGER KVAR. En tygel som
        hålls an är en fortsatt begäran om att komma tillbaka, och en
        parad från galopp till halt är en sammanhängande hjälp, inte tre
        separata ryck. En lätt halvhalt ger däremot ett steg och sedan
        inget mer — den är en impuls till sin natur. */
     const hallerAn=a.tygel>=K.TYGEL_BAND_MAX||a.sits>=K.SITS_PARAD;
     if((driv||(fri&&dK>=K.CUE_UPP&&a.tygel<=K.TYGEL_BAND_MAX))&&i<GANGORDNING.length-1){
       i++; cue="framåt";
     }else if((broms||(fri&&(parad>0||dT>=K.CUE_NER||dS>=K.CUE_NER||hallerAn)))&&i>0){
       i--; cue=broms||parad>0?"halvhalt":(hallerAn&&dT<K.CUE_NER&&dS<K.CUE_NER?"parad":(dT>=K.CUE_NER?"tygel":"sits"));
     }
     if(cue){
       const fran=s.gangart, till=GANGORDNING[i];
       /* ── ATT BE ÄR INTE ATT FÅ (G02-B punkt 2) ──────────────────
          Här slutar ryttarens del. `beddGangart` är vad hon bad om och
          `cue`/`cueTid` NÄR hon bad; hästens svar startar först när
          svarstiden gått, i svarsblocket längre ned.

          Före G02-B satte den här raden `malGangart` direkt, och
          tempoblocket började dra mot den nya gångarten i samma
          bildruta. Det är därför fördröjningen inte kan läggas på
          utanpå modellen: den måste ligga mellan begäran och svaret,
          annars svarar hästen redan innan hon fått tid att göra det. */
       s.beddGangart=till; s.cue=cue; s.cueTid=s._tid;
       s._cueSparr=K.CUE_SPARR;
       /* Resan är förbrukad. Utan den här raden ligger den kvar i
          fönstret och skulle kunna räknas igen så fort spärren släpper,
          fast ryttaren inte gjort något nytt. */
       CF.length=0; CF.push({t:s._tid,k:a.skankel,ty:a.tygel,si:a.sits});

       /* FÖRLOPPET startas här, från det tempo hon FAKTISKT har. Att utgå
          från nuvarande tempo och inte från gångartens norm är det som
          gör förloppet avbrytbart: kommer en motsatt hjälp mitt i, börjar
          nästa förlopp där hon är, inte där hon var. */
       const upp=GANGORDNING.indexOf(till)>GANGORDNING.indexOf(fran);
       /* Paradens bestämdhet: hur långt tygeln respektive sitsen går
          förbi sitt hållande läge, det starkaste av de två. */
       const kraft=clamp(Math.max(
         (a.tygel-K.TYGEL_BAND_MAX)/(K.TYGEL_MAX-K.TYGEL_BAND_MAX),
         (a.sits -K.SITS_PARAD)   /(K.SITS_MAX -K.SITS_PARAD)),0,1);
       const bas=upp?(K.OVERGANG.upp[till]||0.9)
                    :K.OVERGANG.nerMjuk-(K.OVERGANG.nerMjuk-K.OVERGANG.nerHart)*kraft;
       /* LÄNGDEN LAGRAS FÄRDIGSKALAD. Hästens tyngd och tröghet skalade
          förut längden på ett ställe (kurvan) men inte på det andra
          (villkoret som håller förloppet vid liv). För en lätt häst låg
          förloppet därför kvar en stund efter att kurvan var klar, och
          för en tung KLIPPTES det av vid 97 % — tempot hoppade den sista
          biten när approach() tog över. Nu betyder ov.langd samma sak på
          båda ställena. */
       const D0=ctx.avdrift||{tröghet:1};
       /* HJÄLPENS TYDLIGHET, 0–1 — SAMORDNINGEN, inte storleken.
          En tydlig hjälp får snabbare svar. Frågan är vad "tydlig"
          betyder, och det första svaret var fel: impulsens marginal
          över tröskeln. Genom det riktiga inputlagret faller cue:n på
          den FÖRSTA bildruta rampen passerar tröskeln, och rampen går
          lika fort oavsett hur långt tangenten trycks — marginalen är
          alltså ~0 för både ett halvt och ett helt tryck. Termen hade
          varit en konstant förklädd till ett mätvärde, och den hade
          inte gått att göra röd genom spelarens väg in.

          Tydlighet är i stället SAMORDNING: skänkeln framför tröskeln
          och handen i kontaktbandet — samma sak som gör en halvhalt
          till en halvhalt, och därför samma formel. En häst som rids
          framför skänkeln svarar snabbare på allt.

          [ÄRLIG BEGRÄNSNING] Med tangentbord ligger samordningen nästan
          alltid högt när man ber om mer fart, så termen syns mest på
          paraderna (uppmätt spann 0,46–1,00). På analog input finns mer
          rum. Provet ligger därför på paraden, där den varierar. */
       const klarhet=parad>0?parad
         :((typeof paradKvalitet==="function")?paradKvalitet(a):0.75);
       /* SKALAN ÄR 1,0 FÖR EN NEUTRAL HÄST (senior review 2026-09-05).
          Den stod förut som (0,75 + 0,35·tyngd), vilket ger 0,89 vid
          normaltyngden 0,4 — basvärdena ovan betydde alltså inte det de
          sa, och Roblox kunde inte mäta samma tid utan att kopiera in
          en förskjutning på 11 %. Nu är 0,80 s verkligen 0,80 s för en
          normal häst, och hästens tyngd flyttar den därifrån med samma
          spridning som förut (0,84 vid tyngd 0, 1,24 vid tyngd 1). */
       /* Förloppets längd räknas HÄR, ur hjälpen som gavs, men startar
          först när hästen svarar. Att flytta beräkningen till svaret
          hade betytt att en parad mätte den tygel ryttaren råkar ha en
          halv sekund senare i stället för den hon parerade med. */
       s._vantar={fran,till,upp,bad:s._tid,stegvis:tryck,
         kvar:(typeof svarSvarstid==="function")
           ? svarSvarstid(h,s.fokus,s.energi,klarhet) : 0,
         langd:bas*(1+0.393*(h.tyngd-0.40))*(D0.tröghet||1)};
       s.svarstid=s._vantar.kvar;
     }
   }
  }
  // spänning
  /* MÅLVÄRDET bor i src/riding/svar.js (senior review #87, blocker 1).
     Det låg som en literalsoppa här och gick därför inte att porta till
     Roblox utan att skrivas av — och en avskriven formel är två formler.
     Ingen siffra är ändrad; paritetsspecens golden-rader bevakar det. */
  {const mal=(typeof svarSpanningMal==="function")?svarSpanningMal(a,h,s,ctx):s.spanning;
   /* Fallet är hur fort spänningen släpper när pressen lättar. En lugn
      ryttare får den att sjunka undan fortare — hon smittar av sig. */
   const fall=(ctx.fard&&ctx.fard.spanningFall)||1;
   const SP=(typeof SVAR_KANON!=="undefined")?SVAR_KANON:null;
   s.spanning=clamp(approach(s.spanning,mal,
     K.SPANNING_STIGNING*((SP?SP.SP_STIG_BAS:0.6)+(SP?SP.SP_STIG_KANSL:0.8)*h.kanslighet),
     K.SPANNING_FALL*((SP?SP.SP_FALL_BAS:0.5)+(SP?SP.SP_FALL_FORLAT:1.0)*h.forlatande)*fall,
     dt),0,1);
  }

  /* ── HÄSTENS SVAR (G02-B punkt 2) ────────────────────────────────
     Fokus, balans och energi uppdateras här — efter spänningen, som de
     alla tre läser, och före tempot, som läser dem tillbaka. Sedan
     räknas svarstiden ned, och när den gått börjar hästen svara.

     Ordningen är inte godtycklig: lägger man svaret före spänningen
     bygger balansen på förra bildrutans spänning, och lägger man det
     efter tempot svarar hästen en bildruta för sent på sitt eget svar. */
  {const S=(typeof SVAR_KANON!=="undefined")?SVAR_KANON:null;
   if(S){
     /* FOKUS. Paraden lyfter den i samma ögonblick den läses — en
        halvhalt är en uppmärksamhetssignal, och det är där paradens
        kvalitet från punkt 1 får sin verkan på hästen. */
     const fMal=svarFokusMal(s,ctx,paradKval,h);
     s.fokus+=(fMal-s.fokus)*clamp(dt/S.FOKUS_TAU,0,1);
     /* Ett paradlyft ska verka NU och inte sippra in över tre sekunder.
        Tau:n gäller den långsamma driften mot vardagsläget. */
     if(paradKval>0)s.fokus=clamp(Math.max(s.fokus,
       s.fokus+S.FOKUS_PARAD*((typeof svarProfil==="function")?svarProfil(h).fokus:1)
         *paradKval*0.55),0,1);

     /* BALANS. Böjkravet och yttertygelstödet kommer ur hjälpsemantiken,
        fartkravet ur samma centripetaluttryck som takten redan använder
        (v²/r), och övergången ur att ett förlopp pågår. */
     const bojkrav=HS?Math.min(1,Math.abs(HS.styrning)/
       ((typeof HJALP_KANON!=="undefined")?HJALP_KANON.STYR_FULLT:0.72)):0;
     const stodNu=HS?HS.ytterstod:1;
     let fartkrav=0;
     if(s.tempo>0.5&&ctx.svangradie<40)
       fartkrav=clamp(((s.tempo*s.tempo)/Math.max(ctx.svangradie,1)-3.0)/9.0,0,1);
     /* #273 T4: i grundridningen är yttertygel och sits inte ett krav. */
     const bMal=svarBalansMal(s,h,bojkrav,stodNu,fartkrav,!!s._ov,a.sits,S.HJALP_KRAV);
     const bTau=bMal<s.balans?S.BALANS_TAU_NER:S.BALANS_TAU_UPP;
     s.balans+=(bMal-s.balans)*clamp(dt/bTau,0,1);

     /* ENERGI. Arbetet tär, halten ger tillbaka, skritten går jämnt ut.
        Talen är satta på en lektion och inte på ett testfönster — se
        SVAR_KANON.ENERGI_TAPP. */
     s.energi=clamp(s.energi+svarEnergiTakt(s.gangart,s.spanning,h)*dt,0,1);
   }

   /* SVARET. Hjälpen tappas aldrig bort: när väntan är slut startar
      förloppet, och det är först här `malGangart` byter och
      övergångstiden börjar räknas. Övergångens KANON — längderna i
      K.OVERGANG — mäter alltså fortfarande själva förloppet och inte
      fördröjningen, precis som före G02-B. Svarstiden redovisas för sig
      i telemetrin, som den egna storhet den är. */
   const v=s._vantar;
   if(v){
     v.kvar-=dt;
     /* #461: flera tryck på DRIV eller BROMS tas en gångart i taget. Nästa
        steg börjar när hon går i grannen till det, så ingen gångart hoppas över. */
     let nasta=v.till, redo=true, langd=v.langd;
     if(v.stegvis){
       const iM=GANGORDNING.indexOf(s.malGangart), iT=GANGORDNING.indexOf(v.till);
       const hall=Math.sign(iT-iM);
       if(hall)nasta=GANGORDNING[iM+hall];
       redo=(GANGORDNING.indexOf(nasta)-GANGORDNING.indexOf(s.gangart))*hall<=1;
       /* Uppåt har varje gångart sin egen längd; mellansteget tar sin. */
       if(hall>0&&nasta!==v.till)langd*=K.OVERGANG.upp[nasta]/K.OVERGANG.upp[v.till];
     }
     if(v.kvar<=0&&redo){
       s.malGangart=nasta;
       /* Etableringen mäts på den gångart hon bad om, inte på en mellan. */
       s.overgang={fran:v.fran,till:nasta,klar:false,bad:v.bad,mellan:nasta!==v.till};
       s._overgangStart=s._tid;
       s.svarTid=s._tid;
       /* Förloppets klocka startar HÄR, med rörelsen. Etableringens
          klocka startade redan när ryttaren bad (cueTid). */
       s._ovStart=s._tid;
       s._ov={fran:s.tempo,t:0,langd};
       if(nasta===v.till)s._vantar=null; else v.fran=nasta;
     }
   }
  }
  // tempo — förhandling, inte kommando
  {const g=Gait.G[s.gangart]||Gait.G.halt;
   /* Avdriften: hästens eget tempo ligger inte still. Hon glider sakta
      åt sitt håll och rycker till ibland, och hur mycket beror på
      lydnaden och dagens humör. Det är den här termen som gör att
      stillasittande inte längre är optimalt — släpper du henne faller
      takten, och takten är det inverkan mäter.

      Två frekvenser med olika period, så att vandringen aldrig blir en
      förutsägbar sinus man lär sig utantill. */
   const D=ctx.avdrift||{glid:0,ryck:0,tröghet:1};
   const t=s._tid;
   const vandring=D.glid*(0.62*Math.sin(t*0.41)+0.38*Math.sin(t*0.97+1.3))
     + D.ryck*Math.max(0,Math.sin(t*0.23+2.1))**6;
   /* Hästen bär den gångart hon senast ombads, inte den hon råkar ha.
      Det är skillnaden mot förr: `eget` läste `s.gangart`, så tempot
      hade ingen minneskälla utom sig självt och föll tillbaka så fort
      hjälpen släpptes. */
   const gm=Gait.G[s.malGangart]||g;
   /* ENERGIN SITTER I FRAMÅTBJUDNINGEN (G02-B punkt 2). En trött häst
      bjuder mindre men blir inte en annan häst: vid full energi är
      faktorn exakt 1 och raden betyder vad den betydde före G02-B.

      Referenspunkten är alltså en HELT utvilad häst, och en häst startar
      på 0,45 + 0,55 × dagsform. Den som har en toppdag går ut på Gate
      01:s tal; den som har en medelmåttig dag går ut någon procent
      lugnare, och det är vad dagsform borde ha betytt hela tiden. */
   const eBjud=(typeof SVAR_KANON!=="undefined")
     ? 1-SVAR_KANON.ENERGI_BJUD*(1-clamp(s.energi,0,1)) : 1;
   const eget=gm.norm*(0.80+0.40*h.framatbjudning*eBjud)+vandring*(gm.norm>0?1:0);
   /* Hjälpen nyanserar INOM gångarten — samlad eller utsträckt skritt —
      men bär inte längre över ett band. Se K.HALL_BAND. */
   const begaran=(a.skankel-a.tygel*0.9)*K.HALL_BAND;
   /* D2 (ridmekanik-grind 0.2): halt betyder noll rörelse, inte "nästan
      noll". gm.norm är 0 bara för halt, så eget är redan 0 där — men
      begaran och spänningstermen nedan kunde ändå lämna ett litet,
      STABILT positivt mål (uppmätt: halt glider ~6,8 cm/s, inte en
      klingande transient). En stilla, lite spänd häst med god
      framåtbjudning höll alltså aldrig en riktig halt. Hästen är fortsatt
      inte ett dött ting i halt — spänning/olydnad syns i andra kanaler
      (t.ex. ryck/sido) — men just TEMPOT hon jagar mot ska vara exakt 0. */
   let mal=gm.norm<=0?0:clamp(eget+begaran+s.spanning*0.8*h.framatbjudning,0,9);
   if(s.gangart==="galopp"&&s.malGangart==="galopp"){
     if(ctx.falt)mal=Math.min(gm.max,FALTSPAR.tempo);
     else if(ctx.sakta)mal=Math.min(mal,gm.norm);
   }
   /* Trögheten: en olydig häst svarar segare på skänkeln. Hon blir inte
      omöjlig, hon kräver att du ber tydligare och håller kvar. */
   const tr=(1.6+1.4*h.tyngd)*D.tröghet;
   const forra=s.gangart;
   const ov=s._ov;
   if(ov&&ov.t<ov.langd){
     /* UNDER FÖRLOPPET styr kurvan, inte approach(). Mjukstegskurvan
        u²(3−2u) startar och slutar med noll lutning, vilket ger en
        övergång utan ryck i någon ände och utan platå på mitten.
        Trögheten skalar längden: en tung häst tar längre på sig, men
        formen på förloppet är densamma. */
     ov.t+=dt;
     const u=clamp(ov.t/ov.langd,0,1), mjuk=u*u*(3-2*u);
     s.tempo=ov.fran+(mal-ov.fran)*mjuk;
     /* Etiketten byter en bit in i förloppet — hästen är på väg in i
        travet en stund innan travet syns. Före bytpunkten behåller hon
        den gamla gångarten även om tempot råkat passera ett band. */
     s.gangart=u>=K.OVERGANG.BYTPUNKT?s.malGangart:ov.franG||forra;
     if(!ov.franG)ov.franG=forra;
     /* FÖRLOPPETS FAKTISKA LÄNGD, klockad och inte avläst ur ov.langd.
        Skillnaden är poängen: läses längden ur planen kan provet inte
        upptäcka att kurvan slutar någon annanstans än den skulle. */
     if(u>=1){s.overgangstid=s._tid-(s._ovStart!==undefined?s._ovStart:s._tid); s._ov=null;}
   }else{
     /* INOM gångarten svarar tempot med gångartens egen tröghet. Talen
        låg förut som 8,8 och 11 delat med hästens tyngd, lika för alla
        gångarter; nu bär varje gångart sina, och tyngden skalar dem.

        FAKTORN 2 är ingen enhetsomräkning och ska inte läsas som en.
        Roblox tal ligger på halva webbens gamla nivå (halt 5,5 × 2 = 11,
        exakt det gamla `ner`). Utan faktorn hade HELA ridningen blivit
        trögare på en gång, vilket är just den regression arbetsordern
        förbjuder. Faktorn håller alltså kvar webbens NIVÅ; Roblox tal
        sätter SPRIDNINGEN mellan gångarterna.

        Följden, ärligt: paritetsspecen prövar att TABELLERNA är samma
        tal — inte att uppmätt m/s² är samma på båda ytorna. Webbens
        approach() ger ungefär nominellt/2,16 i uppmätt acceleration
        (8,8 gav 4,07; 5,2 ger 2,41). Vad som verkligen har paritet är
        ordningen och förhållandet mellan gångarterna. Att mäta samma
        absoluta acceleration på båda ytorna kräver Studio och är
        [ANTAGANDE] tills det gjorts. */
     const gg=Gait.G[s.gangart]||Gait.G.halt;
     s.tempo=approach(s.tempo,mal,(gg.upp??3.2)*2/tr,(gg.ner??5.5)*2/tr,dt);
     s.gangart=Gait.forTempo(s.tempo,s.gangart);
     /* D2: exponentiell approach() når aldrig exakt 0, bara allt
        närmare — en svans som i teorin aldrig tar slut. Nollställ sub-
        0,02 m/s-resten exakt när gångarten redan räknas som halt, så
        att "hon står still" blir sant och mätbart, inte "nästan sant". */
     if(s.gangart==="halt"&&Math.abs(s.tempo)<0.02)s.tempo=0;
   }
   s._avdrift=vandring;
   /* ÖVERGÅNGSTIDEN: från att ryttaren bad till att hästen faktiskt går
      i den gångarten. Det är måttet G02-B/C ska kunna bygga på, och det
      enda som säger om en övergång var mjuk eller ryckig. */
   if(s.gangart!==forra&&s.overgang&&!s.overgang.klar&&s.gangart===s.malGangart){
     s.overgang.klar=true;
     /* ETABLERINGEN: från att ryttaren BAD till att hon faktiskt går i
        gångarten. Mäts från cueTid och inte från svaret, så att
        fördröjningen ingår — det är den tid en ryttare upplever. */
     if(!s.overgang.mellan)s.etableringstid=s._tid-(s.overgang.bad??s.cueTid);
   }
   s._hist.push(s.tempo); if(s._hist.length>12)s._hist.shift();
  }
  // målvärden
  const mal={};
  {let stab=1;const n=s._hist.length;
   if(n>=3){let me=0;for(const v of s._hist)me+=v;me/=n;
     let sp=0;for(const v of s._hist)sp+=Math.abs(v-me);sp/=n;stab=clamp(1-sp/0.9,0,1);}
   let svang=0;
   if(s.tempo>0.5&&ctx.svangradie<40){
     const krav=(s.tempo*s.tempo)/Math.max(ctx.svangradie,1);
     svang=clamp((krav-3.0)/9.0,0,0.55);}
   let diag=0;
   if(s.gangart==="trav"&&a.lattridning)diag=(1-clamp(a.diagonal,0,1))*0.30;
   if(s.gangart==="trav"&&!a.lattridning&&s.spanning>0.5)diag+=0.10;
   mal.takt=clamp(0.15+0.42*stab+0.28*s.mjukhet+0.15*h.utbildning-svang-diag-0.30*s.spanning,0,1);
   const handMjuk=1-clamp((a.tygel-K.TYGEL_BAND_MAX-((ctx.fard&&ctx.fard.tygelband)||0))/0.35,0,1);
   mal.losgjordhet=clamp(0.10+0.55*(1-s.spanning)+0.20*handMjuk+0.18*s.dagsform
     +0.12*s.sadellage+0.10*h.forlatande-0.15*(1-s.mjukhet),0,1);
   const mitt=(K.TYGEL_BAND_MIN+K.TYGEL_BAND_MAX)/2,halv=(K.TYGEL_BAND_MAX-K.TYGEL_BAND_MIN)/2;
   const iband=clamp(1-Math.abs(a.tygel-mitt)/(halv*1.6),0,1);
   mal.kontakt=clamp(0.05+0.48*iband+0.32*s.mjukhet+0.20*mal.losgjordhet-0.25*s.spanning,0,1);
   const kravS=K.SKANKEL_TROSKEL+0.35*h.tyngd;
   let driv=clamp((a.skankel-kravS)/0.45,0,1);
   if(a.skankel>K.SKANKEL_FOR_MYCKET)driv*=clamp(1-(a.skankel-K.SKANKEL_FOR_MYCKET)*2,0.25,1);
   mal.schvung=clamp(0.02+0.50*Math.min(driv,iband+0.25)+0.22*mal.kontakt
     +0.16*h.framatbjudning-0.28*s.spanning,0,1);
   const sb=Math.abs(a.styrning);let rak;
   if(ctx.svangradie>100)rak=clamp(1-sb*2.2,0,1);
   else{const onskad=clamp(12/Math.max(ctx.svangradie,4),0,1);
     rak=clamp(1-Math.abs(sb-onskad)*1.8,0,1)*clamp(0.45+a.skankel*0.9,0,1);}
   /* ── YTTERTYGELN BÄR SVÄNGEN (G02-B punkt 1) ───────────────────
      Rakriktning i en sväng är inte att styra lagom mycket — det är att
      innertygeln BER om böjningen och yttertygeln BEGRÄNSAR den. En
      sväng riden på bara innertygel låter hästen falla in på inre
      skuldran; hon kommer runt, men inte rak.

      `ytterstod` är 1 på rakt spår, så termen kan inte röra en rak
      ridning: faktorn är då exakt 1 och raden betyder vad den betydde
      före G02-B. Först när styrningen läggs på finns det en inner- och
      en yttersida att göra rätt eller fel med, och då avgör den
      kontakt ryttaren HÅLLER genom svängen hur mycket stöd hon ger.

      Golvet 0,55 är avsiktligt inte 0: en sväng utan yttertygel är
      dåligt riden, inte omöjlig.

      TVÅ SKILDA SAKER, INTE EN RÄKNAD TVÅ GÅNGER. Den här termen läser
      yttertygelstödet DIREKT: den är mekanisk och omedelbar — vad handen
      begränsar just nu. Hästens BALANS är något annat, ett tillstånd som
      byggs upp och tappas med tröghet, och den har sin egen verkan på
      annat håll: en häst ur balans FALLER IN i svängen (se
      SVAR_KANON.INFALL_MAX och kurvaturen i src/game.js). Att låta
      balansen också styra rakriktningen hade räknat samma yttertygel
      två gånger; att ta bort den här termen hade gjort punkt 1:s
      mekanik osynlig. De är komplement. */
   /* #273 T4 (granskning R1): I GRUNDRIDNINGEN ÄR YTTERTYGELN INTE ETT
      KRAV — inte i balansen, och inte här heller. Termen skalas med samma
      kanontal som balansmodellen (SVAR_KANON.HJALP_KRAV): vid 0 är stödet
      fullgott oavsett tygel, så en ryttare som bara styr får inte en
      lägre rakriktning för att hon låter bli en avancerad hjälp. Linjens
      egen kvalitet (`rak`: hur väl styrningen följer bågen) räknas som
      förut, och mekaniken finns kvar när kravet slås på. */
   const stodKrav=(typeof SVAR_KANON!=="undefined"&&SVAR_KANON.HJALP_KRAV!==undefined)?clamp(SVAR_KANON.HJALP_KRAV,0,1):1;
   const stod=1-stodKrav*(1-(HS?HS.ytterstod:1));
   mal.rakriktning=clamp(0.02+0.46*rak*(0.55+0.45*stod)+0.26*mal.schvung+0.20*s.mjukhet-0.20*s.spanning,0,1);
   if(parad>0)mal.samling=clamp(s.skala.samling+parad*0.22*(0.5+0.7*h.utbildning),0,1);
   else if(hhKval<0)mal.samling=clamp(s.skala.samling+hhKval*0.4,0,1);
   else mal.samling=clamp(s.skala.samling-0.16,0,1);
  }
  // KÄNSLIGHET ÄR KONTRAST
  {const kontrast=0.78+0.85*h.kanslighet,PIVOT=0.44;
   for(const k of Skala.ORDER)if(k!=="samling")mal[k]=clamp(PIVOT+(mal[k]-PIVOT)*kontrast,0,1);
   const gain=0.55+0.95*h.kanslighet;
   const upp=K.BAS_STIGNING*gain, ner=K.BAS_FALL*gain*(1.35-0.70*h.forlatande);
   for(const k of Skala.ORDER)s.skala[k]=approach(s.skala[k],mal[k],upp,ner,dt);
   Skala.pyramid(s.skala);
  }
  s.steglangd=Gait.steglangd(h.kategori,s.gangart,s.skala.schvung,s.spanning);
  /* Rangen ligger i svar.js sedan blocker 2 — Roblox räknar den med
     samma formel i stället för att hålla 0,5 hela ritten. */
  s.rang=svarRangSteg(s.rang,s.mjukhet,s.spanning,dt);
  s._prev={...a};
  return s;
}

/* ROP och ridlararRop låg här: bildrutans lägsta tal på
   utbildningsskalan slogs upp i en replikbank och lästes upp var
   trettonde sekund. Det bytte ämne så fort den lägsta siffran bytte,
   och det är inte undervisning — det är en felrapport uppläst högt.
   Ridläraren bor numera i src/larare.js och håller ETT tema per
   lektion. Skala.svagaste finns kvar; den är en modellfråga och inte
   en pedagogisk. */

/* ── ApproachSolver ──
   Raderna bär sin nyckel i språkkanonen (#439): `rad`/`kommentar` är
   svenskan, `nyckel` och `args` är vad skärmen översätter. */
const Approach={
  zon(steg,hojd){return clamp(0.50*steg+0.35*hojd,0.90,2.60);},
  los(avstand,steg,hojd){
    if(steg<=0)return{sprang:0,fel:0,kvalitet:0,mojlig:false,rad:"Du står still framför hindret.",nyckel:"hopp.still",args:[]};
    const zon=this.zon(steg,hojd),eff=avstand-zon;
    if(eff<0)return{sprang:0,fel:-0.5,kvalitet:0,mojlig:false,rad:"För nära! Du red rakt in i hindret.",nyckel:"hopp.rakt_in",args:[]};
    const n=Math.max(1,Math.round(eff/steg)),rest=eff-n*steg,fel=rest/steg;
    const kval=clamp(1-Math.abs(fel)/0.42,0,1),just=rest/n,mojlig=Math.abs(just)<=steg*0.22;
    let rad,nyckel,args=[];
    const ett=n===1?"_ett":"", cm=Math.round(Math.abs(just)*100);
    if(Math.abs(fel)<0.08){rad=`Perfekt. ${n} språng och du är där.`;nyckel="hopp.perfekt"+ett;args=[n];}
    else if(rest>0){
      if(mojlig){rad=`Sträck ut — ${n} språng, ${cm} cm mer per språng.`;nyckel="hopp.strack_ut"+ett;args=[n,cm];}
      else{rad="Du kommer långt. Rid på ordentligt.";nyckel="hopp.langt";}
    }else if(mojlig){rad=`Vänta — ${n} språng, ta bort ${cm} cm per språng.`;nyckel="hopp.vanta"+ett;args=[n,cm];}
    else{rad="Du kommer för nära. Sitt still och låt hästen lösa det.";nyckel="hopp.nara";}
    return{sprang:n,fel,kvalitet:kval,mojlig,rad,nyckel,args};
  },
  kvalitet(losning,skala,spanning,dagsform){
    let q=0.46*losning.kvalitet+0.20*(skala.takt||0)+0.14*(skala.rakriktning||0)
      +0.12*(skala.kontakt||0)+0.08*(skala.schvung||0);
    q*=(1-0.35*spanning); q*=(0.70+0.30*dagsform);
    return clamp(q,0,1);
  },
  utfall(kval,hojd,hoppk,hoppl,maxh,rang,rng){
    if(hoppk<=0.001)return{resultat:"vagran",kommentar:"Den här hästen hoppar inte.",nyckel:"hopp.hoppar_inte"};
    const bel=hojd/Math.max(maxh,0.20),over=Math.max(0,bel-1),dalig=1-kval;
    let pV=0.40*dalig*dalig*(1.45-hoppl)+0.55*(1-Math.exp(-2.2*over))-rang*0.10;
    pV=clamp(pV,0,0.85);
    let pR=(0.30*Math.pow(dalig,1.5)+0.95*(1-Math.exp(-3.2*over))+0.14*(1-hoppk))*(1-pV);
    pR=clamp(pR,0,0.95);
    const r=rng();
    if(r<pV)return over>0
      ?{resultat:"vagran",kommentar:"Hindret var för högt för hästen.",nyckel:"hopp.for_hogt"}
      :{resultat:"vagran",kommentar:"Hästen läste inte hindret — inridningen gav inget att hoppa på.",nyckel:"hopp.laste_inte"};
    if(r<pV+pR)return kval<0.4
      ?{resultat:"rivning",kommentar:"Fel avstånd. Bommen följde med.",nyckel:"hopp.fel_avstand"}
      :{resultat:"rivning",kommentar:"Snuddade bara.",nyckel:"hopp.snuddade"};
    return kval>0.8
      ?{resultat:"felfritt",kommentar:"Precis där du ville ha hästen.",nyckel:"hopp.precis"}
      :{resultat:"felfritt",kommentar:"Igenom.",nyckel:"hopp.igenom"};
  },
  rng(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;
    return()=>{s=(s*16807)%2147483647;return(s-1)/2147483646;};},
};

/* ── GroomingModel (utvärdering) ── */
function utvarderaSkotsel(sk,forlatande,stallro){
  const risker=[];
  let hovM=0,samst=1;for(const h of sk.hovar){hovM+=h;if(h<samst)samst=h;}
  hovM/=sk.hovar.length;
  if(samst<0.35)risker.push("sten_i_hoven");
  let gjordFel=0;
  if(sk.gjord<0.42){gjordFel=(0.42-sk.gjord)/0.42;if(sk.gjord<0.25)risker.push("sadeln_glider");}
  else if(sk.gjord>0.74)gjordFel=(sk.gjord-0.74)/0.26;
  const sadel=clamp(sk.sadellage*(1-0.55*gjordFel),0,1);
  if(sk.sadellage<0.4)risker.push("gar_inte_igenom_ryggen");
  if(sk.betsling<0.4)risker.push("skav_i_mungipan");
  if(sk.visitering<0.3)risker.push("missat_skav");
  const tid=Math.pow(clamp(sk.tid/240,0,1),0.6);
  let df=0.30*sk.ryktning+0.22*hovM+0.18*sadel+0.12*sk.betsling+0.08*sk.visitering+0.10*tid;
  df*=(0.80+0.20*stallro); df=clamp(0.25+0.75*df,0,1);
  df=clamp(df+(forlatande-0.5)*0.14,0,1);
  /* omdomeId pekar ut samma omdöme i språkkanonen (skotres.omd_*), så
     att skötselns resultatskärm kan visa det på spelarens språk (#370).
     Den svenska texten står kvar oförändrad i omdome. */
  let omdome,omdomeId;
  if(risker.includes("skrammd_bakifran")){omdomeId="skrammd";omdome="Du kom rakt bakifrån. Hästen är på helspänn nu — gå fram där den ser dig nästa gång, och säg något.";}
  else if(risker.includes("gar_inte_igenom_ryggen")){omdomeId="ryggen";omdome="Sadeln ligger på bogbladet. Lägg om den, annars kan hästen inte gå igenom ryggen.";}
  else if(risker.includes("sadeln_glider")){omdomeId="glider";omdome="Dra åt gjorden ett hål till innan du sitter upp.";}
  else if(risker.includes("sten_i_hoven")){omdomeId="sten";omdome="Kratsa hovarna ordentligt — alla fyra.";}
  else if(risker.length){omdomeId="visitera";omdome="Visitera hästen innan du sadlar. Mungipor och skav.";}
  else if(df>0.82){omdomeId="fint";omdome="Fint skött. Det syns på hästen.";}
  else if(df>0.62){omdomeId="godkant";omdome="Godkänt. Rykta lite noggrannare där sadeln ligger.";}
  else{omdomeId="bratt";omdome="Du hade bråttom idag. Det märks.";}
  return{dagsform:df,sadellage:sadel,risker,omdome,omdomeId};
}

/* ── CourseJudge (bedömning A, låg klass) ── */
/* #366: varje protokollrad sparas också som nyckel + argument i
   `r.rader`, så att resultatskärmen kan visa raden på spelarens språk.
   `r.protokoll` är oförändrad svensk text — den är facit och reserv. */
function domaRitt(handelser,tid,lagKlass){
  const r={hinderfel:0,tidsfel:0,totalfel:0,utesluten:false,anledning:null,
    olydnader:0,nedslag:0,tid,tillatenTid:180,protokoll:[],rader:[]};
  const rad=(sv,k,...a)=>{r.protokoll.push(sv);r.rader.push({k,a,sv});};
  const uteslut=(v,k)=>{if(!r.utesluten){r.utesluten=true;r.anledning=v;rad("UTESLUTEN — "+v,"dom.utesluten",{k,sv:v});}};
  for(const h of handelser){
    if(r.utesluten)break;
    if(h.typ==="nedslag"){r.nedslag++;r.hinderfel+=4;
      rad(`Hinder ${h.hinder}: nedslag, 4 fel`,"dom.nedslag",h.hinder);}
    else if(h.typ==="olydnad"){r.olydnader++;
      if(r.olydnader===1){r.hinderfel+=4;rad(`Hinder ${h.hinder}: första olydnaden, 4 fel`,"dom.olydnad1",h.hinder);}
      else if(r.olydnader===2){
        if(lagKlass){r.hinderfel+=8;rad(`Hinder ${h.hinder}: andra olydnaden, 8 fel — ritten fortsätter (låg klass)`,"dom.olydnad2_lag",h.hinder);}
        else uteslut("andra olydnaden","dom.ute_olydnad2");}
      else uteslut("tredje olydnaden","dom.ute_olydnad3");}
    else if(h.typ==="avfallning")uteslut("avfallning","dom.ute_avfallning");
    if(!r.utesluten&&r.hinderfel>16)uteslut("mer än 16 hinderfel","dom.ute_hinderfel");
  }
  if(!r.utesluten&&tid>r.tillatenTid)uteslut("överskriden tillåten tid","dom.ute_tid");
  r.totalfel=r.hinderfel+r.tidsfel;
  if(!r.utesluten&&r.totalfel===0)rad(`Felfritt på ${tid.toFixed(1).replace(".",",")} sekunder.`,"dom.felfritt",tid.toFixed(1));
  return r;
}
