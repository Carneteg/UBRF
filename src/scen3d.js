/* ══════════════════════════════════════════════════════════════════
   RIDSCENEN I 3D — hästen, ryttaren och anläggningen byggda av riktig
   geometri och renderade med djupbuffert, sol och skuggor.
   Hästen är riggad: skuldror, höfter, knän och kotor är egna leder
   som animeras ur gångartens takt — skritt fyra slag, trav diagonala
   par, galopp tre slag med ledande ben — och tucken i språnget är
   samma led som bär hästen i stancen. Allt är byggt i spelet: inga
   modellfiler, inga texturer utifrån.
   Koordinater: banans x → världens X, banans y → världens Z, upp = Y.
   ══════════════════════════════════════════════════════════════════ */
"use strict";

const S3={
  redo:false, forsokt:false, canvas:null,
  plats:null, rum:null, statiskt:[], hinderNat:null, stolpNat:null,
  del:{}, tex:{},
  /* `lage`/`vikt`/`egetHuvud` är kameralägets utfall (G02-E del 1) och
     står här med sadelvärden, så att den allra första bildrutan är
     ryttarperspektiv även om den ritas innan s3Kamera hunnit köra. */
  kam:{x:10,y:2.6,z:52, tx:10,ty:1.4,tz:46, satt:false,
       lage:"ryttare", vikt:0, vinkel:null, oga:null, egetHuvud:0},
};

/* ── Ljussättning per plats och väder ─────────────────────────── */
function s3Ljus(over){
  /* Alla värden bor i src/ljus.js — justera dem där. */
  return ljusFor(over||G.plats, (G.vader&&G.vader.typ)||"sol");
}

/* ── Texturer, målade i spelet ────────────────────────────────── */
function s3Texturer(){
  const T=S3.tex;
  T.sand=glCanvasTex(256,256,(c,w,h)=>{
    c.fillStyle=MARKFARG.sand;c.fillRect(0,0,w,h);
    for(let i=0;i<2600;i++){
      const x=Math.random()*w,y=Math.random()*h,r=Math.random();
      c.fillStyle=r<0.5?glTonRGBA(MARKFARG.sandMork,.32)
        :r<0.82?glTonRGBA(MARKFARG.sandLjus,.34):"rgba(120,98,58,.26)";
      c.fillRect(x,y,1+Math.random()*2,1+Math.random()*2);
    }
    c.strokeStyle=glTonRGBA(MARKFARG.sandMork,.26);c.lineWidth=1.5;  // harvspåren
    for(let i=0;i<16;i++){c.beginPath();c.moveTo(0,i*16+4);c.lineTo(w,i*16+4);c.stroke();}
  },true);
  T.gras=glCanvasTex(256,256,(c,w,h)=>{
    c.fillStyle=MARKFARG.gras;c.fillRect(0,0,w,h);
    for(let i=0;i<3200;i++){
      const x=Math.random()*w,y=Math.random()*h,r=Math.random();
      c.fillStyle=r<0.46?glTonRGBA(MARKFARG.grasLjus,.34)
        :r<0.92?glTonRGBA(MARKFARG.grasMork,.30):"rgba(255,255,255,.07)";
      c.fillRect(x,y,2,2+Math.random()*4);
    }
  },true);
  T.grus=glCanvasTex(256,256,(c,w,h)=>{
    c.fillStyle="#8A8176";c.fillRect(0,0,w,h);
    for(let i=0;i<2200;i++){
      const x=Math.random()*w,y=Math.random()*h;
      c.fillStyle=Math.random()<0.5?"rgba(112,104,94,.6)":"rgba(160,152,140,.5)";
      c.beginPath();c.arc(x,y,0.7+Math.random()*1.8,0,7);c.fill();
    }
  },true);
  T.tra=glCanvasTex(128,128,(c,w,h)=>{
    c.fillStyle="#6B4A34";c.fillRect(0,0,w,h);
    c.strokeStyle="rgba(0,0,0,.16)";c.lineWidth=1;
    for(let i=0;i<10;i++){c.beginPath();c.moveTo(0,i*13+3);c.lineTo(w,i*13+5);c.stroke();}
  },true);
  T.plat=glCanvasTex(128,128,(c,w,h)=>{
    c.fillStyle="#3A3E44";c.fillRect(0,0,w,h);
    for(let i=0;i<16;i++){
      c.fillStyle=i%2?"rgba(255,255,255,.05)":"rgba(0,0,0,.10)";
      c.fillRect(i*8,0,4,h);
    }
  },true);
  /* Sponsorbanderollerna på västerväggen. */
  T.skyltar=(RIDHUSINNE.skyltar||[]).map(s=>glCanvasTex(512,128,(c,w,h)=>{
    c.fillStyle=s.bg;c.fillRect(0,0,w,h);
    c.fillStyle=s.fg;c.textAlign="center";c.textBaseline="middle";
    let px=64;c.font=`600 ${px}px "IBM Plex Sans", sans-serif`;
    while(c.measureText(s.text).width>w-40&&px>14){px-=3;
      c.font=`600 ${px}px "IBM Plex Sans", sans-serif`;}
    c.fillText(s.text,w/2,h/2);
  }));
  /* Dressyrbokstäverna på sargen — två små skyltar bredvid varandra,
     bilden till vänster och bokstaven till höger, precis som i verkligheten. */
  T.bokstav={};
  for(const b of DRESSYRBOKSTAVER) if(!T.bokstav[b.b])
    T.bokstav[b.b]=glCanvasTex(256,128,(c,w,h)=>{
      c.clearRect(0,0,w,h);
      const skylt=(x0,x1)=>{
        c.fillStyle="#F6F2E8";c.fillRect(x0,10,x1-x0,h-20);
        c.strokeStyle="#4A4E52";c.lineWidth=4;c.strokeRect(x0+2,12,x1-x0-4,h-24);
      };
      skylt(4,118); skylt(138,252);
      s3BokstavsBild(c,b.bild,61,64,84);
      c.fillStyle="#2E3238";c.textAlign="center";c.textBaseline="middle";
      c.font='700 82px Petrona, Georgia, serif';
      c.fillText(b.b,195,68);
    });
}

/* ── Bildgåtorna ──────────────────────────────────────────────────
   Ritade som få, feta former: de ska läsas på tio meters håll i ett
   ridhus, inte granskas. Mitt i (x,y), ungefär s stor. */
function s3BokstavsBild(c,id,x,y,s){
  const r=s/2, F=(f,fn)=>{c.fillStyle=f;c.beginPath();fn();c.fill();};
  switch(id){
    case"banan":
      F("#F2C53D",()=>{c.arc(x,y-r*0.15,r*0.92,0.25*Math.PI,0.95*Math.PI);
        c.arc(x,y+r*0.30,r*0.92,0.95*Math.PI,0.25*Math.PI,true);});
      break;
    case"morot":
      F("#E2801E",()=>{c.moveTo(x-r*0.42,y-r*0.35);c.lineTo(x+r*0.42,y-r*0.35);c.lineTo(x,y+r*0.92);});
      F("#4E9B3A",()=>{c.moveTo(x-r*0.45,y-r*0.42);c.lineTo(x,y-r*0.95);c.lineTo(x+r*0.45,y-r*0.42);});
      break;
    case"cykel":
      c.strokeStyle="#2E3238";c.lineWidth=s*0.10;
      for(const d of [-1,1]){c.beginPath();c.arc(x+d*r*0.52,y+r*0.22,r*0.44,0,7);c.stroke();}
      c.beginPath();c.moveTo(x-r*0.52,y+r*0.22);c.lineTo(x,y-r*0.42);
      c.lineTo(x+r*0.52,y+r*0.22);c.stroke();
      break;
    case"fisk":
      F("#3E7FB8",()=>{c.ellipse(x+r*0.10,y,r*0.70,r*0.45,0,0,7);});
      F("#3E7FB8",()=>{c.moveTo(x-r*0.55,y);c.lineTo(x-r*0.98,y-r*0.45);c.lineTo(x-r*0.98,y+r*0.45);});
      F("#F6F2E8",()=>{c.arc(x+r*0.45,y-r*0.12,r*0.10,0,7);});
      break;
    case"ananas":
      F("#E8B93C",()=>{c.ellipse(x,y+r*0.22,r*0.52,r*0.68,0,0,7);});
      F("#4E9B3A",()=>{c.moveTo(x-r*0.50,y-r*0.38);c.lineTo(x,y-r*0.98);c.lineTo(x+r*0.50,y-r*0.38);});
      break;
    case"elefant":
      F("#8E96A0",()=>{c.ellipse(x-r*0.10,y+r*0.05,r*0.62,r*0.50,0,0,7);});
      F("#8E96A0",()=>{c.ellipse(x-r*0.62,y-r*0.10,r*0.34,r*0.38,0,0,7);});
      c.strokeStyle="#8E96A0";c.lineWidth=s*0.13;c.beginPath();
      c.moveTo(x-r*0.80,y+r*0.10);c.quadraticCurveTo(x-r*1.00,y+r*0.70,x-r*0.62,y+r*0.86);c.stroke();
      break;
    case"hus":
      F("#B0332E",()=>{c.rect(x-r*0.52,y-r*0.12,r*1.04,r*0.94);});
      F("#3A3E44",()=>{c.moveTo(x-r*0.72,y-r*0.12);c.lineTo(x,y-r*0.86);c.lineTo(x+r*0.72,y-r*0.12);});
      break;
    /* H = HÄST (Batch 2.3, delen H). Skylten vid H visar en grå häst i
       profil, vänd åt vänster — references/buildings/ridhus/
       ridhus-inne-30-sargen-vid-h.jpg. «hus» ovan var ett antagande och
       används inte längre av någon bokstav; fallet står kvar så att en
       äldre sparad lista inte ritas tom. */
    case"hast":{
      const G="#9EA4AB";
      F(G,()=>{c.ellipse(x+r*0.10,y+r*0.02,r*0.56,r*0.30,0,0,7);});            // bålen
      F(G,()=>{c.moveTo(x-r*0.36,y+r*0.02);c.lineTo(x-r*0.70,y-r*0.70);       // halsen
        c.lineTo(x-r*0.34,y-r*0.86);c.lineTo(x+r*0.06,y-r*0.22);});
      F(G,()=>{c.ellipse(x-r*0.70,y-r*0.62,r*0.28,r*0.15,0.55,0,7);});         // huvudet
      F(G,()=>{c.moveTo(x-r*0.52,y-r*0.80);c.lineTo(x-r*0.42,y-r*1.04);       // örat
        c.lineTo(x-r*0.34,y-r*0.82);});
      for(const bx of [-0.30,-0.12,0.38,0.56])                                 // benen
        F(G,()=>{c.rect(x+r*bx-r*0.07,y+r*0.14,r*0.14,r*0.80);});
      F(G,()=>{c.moveTo(x+r*0.60,y-r*0.14);c.quadraticCurveTo(x+r*0.92,y+r*0.10, // svansen
        x+r*0.78,y+r*0.62);c.lineTo(x+r*0.66,y+r*0.58);
        c.quadraticCurveTo(x+r*0.74,y+r*0.14,x+r*0.52,y-r*0.02);});
      break;}
    case"katt":
      F("#E09A3E",()=>{c.arc(x,y+r*0.14,r*0.60,0,7);});
      for(const d of [-1,1])F("#E09A3E",()=>{c.moveTo(x+d*r*0.18,y-r*0.34);
        c.lineTo(x+d*r*0.62,y-r*0.92);c.lineTo(x+d*r*0.66,y-r*0.20);});
      F("#2E3238",()=>{c.arc(x-r*0.22,y+r*0.02,r*0.09,0,7);});
      F("#2E3238",()=>{c.arc(x+r*0.22,y+r*0.02,r*0.09,0,7);});
      break;
    case"sol":
      F("#F0C24A",()=>{c.arc(x,y,r*0.50,0,7);});
      c.strokeStyle="#F0C24A";c.lineWidth=s*0.09;
      for(let i=0;i<8;i++){const a=i*Math.PI/4;c.beginPath();
        c.moveTo(x+Math.cos(a)*r*0.66,y+Math.sin(a)*r*0.66);
        c.lineTo(x+Math.cos(a)*r*0.95,y+Math.sin(a)*r*0.95);c.stroke();}
      break;
    case"vante":
      F("#B0332E",()=>{c.roundRect?c.roundRect(x-r*0.40,y-r*0.55,r*0.80,r*1.15,r*0.30)
        :c.rect(x-r*0.40,y-r*0.55,r*0.80,r*1.15);});
      F("#B0332E",()=>{c.ellipse(x-r*0.58,y+r*0.10,r*0.22,r*0.34,0,0,7);});
      F("#F6F2E8",()=>{c.rect(x-r*0.46,y+r*0.42,r*0.92,r*0.22);});
      break;
    case"paron":
      F("#9BB84A",()=>{c.ellipse(x,y+r*0.32,r*0.52,r*0.60,0,0,7);});
      F("#9BB84A",()=>{c.ellipse(x,y-r*0.28,r*0.34,r*0.40,0,0,7);});
      c.strokeStyle="#6B4A34";c.lineWidth=s*0.08;c.beginPath();
      c.moveTo(x,y-r*0.62);c.lineTo(x+r*0.12,y-r*0.96);c.stroke();
      break;
    case"ros":
      F("#C8404E",()=>{c.arc(x,y-r*0.18,r*0.48,0,7);});
      F("#E8737E",()=>{c.arc(x,y-r*0.18,r*0.24,0,7);});
      c.strokeStyle="#4E9B3A";c.lineWidth=s*0.09;c.beginPath();
      c.moveTo(x,y+r*0.28);c.lineTo(x,y+r*0.95);c.stroke();
      F("#4E9B3A",()=>{c.ellipse(x+r*0.30,y+r*0.60,r*0.26,r*0.13,0,0,7);});
      break;
    default:
      F("#8E96A0",()=>{c.arc(x,y,r*0.5,0,7);});
  }
}

/* ── Ryttarens delar ──────────────────────────────────────────────
   Bryts ut ur hästbygget för att de ska kunna byggas om ensamma: byter
   du färg i skaparrutan är det bara de här näten som ska ersättas, inte
   hela hästen. Färgerna kommer ur ryttarprofilen (jag.js) — samma
   källa som klossläget läser, så de två kan aldrig glida isär. */
const RYTTARDELAR=["bal","torso","arm","lar","vad","stovel","huvudR","har","hjalm"];
const RYTTARE_NORM={kavaj:"#33465F",byxa:"#D6C9AE",hy:"#E0B490",har:"#6B4526",
  hjalm:"#23282F",stovel:"#1E1A16",klubb:"#3E6B47",harstil:"svans"};

/* Anropas två gånger: en gång för de andra eleverna i ridhuset, som ska
   se ut som de alltid gjort, och en gång för dig. Näten är små, så två
   uppsättningar kostar mindre än att göra din färg till allas. */
function s3BygRyttare(){
  const D=S3.del;
  s3BygRyttarSet(D, RYTTARE_NORM);
  D.jag=D.jag||{};
  s3BygRyttarSet(D.jag,
    (typeof jagFarg==="function")?jagFarg():RYTTARE_NORM);
}
function s3BygRyttarSet(D,J0){
  const lp=STIL==="kloss", nyNat=b=>GL.nat(lp?glPlatta(b):b);
  const J={...J0};
  J.hjalmMork=(typeof jagMorkare==="function")?jagMorkare(J.hjalm,0.14):J.hjalm;
  /* I klossläget är ryttaren rätblock, inte svepta ytor. Samma lokala
     rum, så riggen nedan ritar dem utan att veta om bytet. */
  if(lp&&typeof klossRyttarDelar==="function"){ klossRyttarDelar(D,J); return; }
  /* Ryttaren: ridkavaj, ljusa ridbyxor, långa stövlar och hjälm med
     hästsvans — samma siluett som en elev på ridskolan. */
  D.bal=nyNat(new Bygge().klot(1,J.byxa,M4.skala(0.165,0.125,0.185),11));
  D.torso=nyNat((()=>{
    const b=new Bygge();
    b.klot(1,J.kavaj,M4.mul(M4.translation(0,-0.02,0),M4.skala(0.125,0.215,0.155)),13);
    b.klot(1,J.kavaj,M4.mul(M4.translation(-0.01,0.15,0),M4.skala(0.135,0.105,0.185)),12);
    b.klot(1,"#F4F1E8",M4.mul(M4.translation(0.02,0.235,0),M4.skala(0.075,0.045,0.085)),9);
    b.klot(0.062,J.hy,M4.translation(0.01,0.27,0),9);          // halsen
    return b;})());
  D.arm=nyNat(new Bygge().cyl(0.044,0.038,1,J.kavaj,null,11));
  D.lar=nyNat(new Bygge().cyl(0.078,0.058,1,J.byxa,null,11));
  D.vad=nyNat(new Bygge().cyl(0.056,0.048,1,J.stovel,null,11));
  D.stovel=nyNat((()=>{
    const b=new Bygge();
    b.klot(1,J.stovel,M4.mul(M4.translation(0.02,0,0),M4.skala(0.115,0.052,0.062)),10);
    return b;})());
  D.huvudR=nyNat((()=>{
    const b=new Bygge();
    b.klot(1,J.hy,M4.skala(0.098,0.115,0.098),13);
    b.klot(1,J.hy,M4.mul(M4.translation(0.048,-0.048,0),M4.skala(0.042,0.052,0.058)),9);
    for(const s of [-1,1]){                                   // ögonen
      b.klot(1,"#FFFFFF",M4.mul(M4.translation(0.062,0.004,s*0.034),
        M4.skala(0.015,0.019,0.016)),7);
      b.klot(1,"#2B2118",M4.mul(M4.translation(0.072,0.002,s*0.035),
        M4.skala(0.010,0.013,0.011)),7);
    }
    b.klot(1,"#B9755E",M4.mul(M4.translation(0.082,-0.054,0),
      M4.skala(0.010,0.008,0.024)),6);                        // munnen
    return b;})());
  /* Håret: nacklugg under hjälmen, och därefter den valda frisyren.
     Hästsvansen faller längst, flätan smalnar av, kort hår slutar vid
     nacken och uppsatt syns bara som luggen. */
  D.har=nyNat((()=>{
    const b=new Bygge();
    b.klot(1,J.har,M4.mul(M4.translation(-0.052,0.012,0),M4.skala(0.092,0.104,0.098)),12);
    const n={svans:5, flata:4, kort:2, uppsatt:0}[J.harstil];
    for(let i=0;i<(n===undefined?5:n);i++){
      const t=i/4, av=J.harstil==="flata"?(1-0.16*i):1;
      b.klot(1,J.har,M4.mul(M4.translation(-0.085-0.035*t*t,-0.055-0.115*t,0),
        M4.skala(0.055*av,0.070,0.062*av)),9);
    }
    return b;})());
  D.hjalm=nyNat((()=>{
    const b=new Bygge();
    b.klot(1,J.hjalm,M4.mul(M4.translation(-0.014,0,0),
      M4.skala(0.114,0.082,0.110)),14);
    b.klot(1,J.hjalmMork,M4.mul(M4.translation(0.090,-0.012,0),
      M4.skala(0.076,0.012,0.086)),12);                        // skärmen
    b.klot(1,J.klubb,M4.mul(M4.translation(-0.03,0.062,0),
      M4.skala(0.070,0.026,0.080)),10);                        // klubbens färg
    return b;})());
}

/* ── Hästens delar. Byggs en gång i mankhöjd 1,60 m och skalas. ── */
function s3BygHast(){
  const D=S3.del, vit="#FFFFFF";
  /* Lågpolyläget: samma form, färre segment och plana ytnormaler.
     Förlagans hästar är inte klossiga — de är fasetterade. Anatomin är
     kvar in i minsta detalj, men varje polygon läser som ett eget plan
     eftersom ljuset bryts vid varje kant i stället för att glida över
     ytan. Det är fasetteringen som gör uttrycket, inte grovheten. */
  const lp=STIL==="kloss";
  const S=(hog,lag)=>lp?lag:hog;
  const nyNat=b=>GL.nat(lp?glPlatta(b):b);
  /* Måtten är en varmblodshäst på 1,62 m i mankhöjd: bålen 1,85 m
     lång, 0,72 m hög och 0,58 m bred, benen 1,08 m från bog till hov. */
  /* Bålen sveps i ett stycke: bringan smal och djup, gjordläget vidast,
     flanken indragen och korset runt igen. Ryggen är smalare än buken,
     så ryggraden syns som en linje i stället för som ett rör. */
  const ROND=(t,a,b)=>{                        // rundar av ändarna
    if(t<a)return Math.sqrt(Math.max(0,1-Math.pow((a-t)/a,2)));
    if(t>b)return Math.sqrt(Math.max(0,1-Math.pow((t-b)/(1-b),2)));
    return 1;
  };
  const KX=[[0,0.98],[0.22,0.60],[0.50,0.14],[0.78,-0.52],[1,-1.04]];
  const KTOPP=[[0,1.335],[0.10,1.450],[0.22,1.520],[0.42,1.478],[0.62,1.466],
               [0.80,1.516],[0.90,1.498],[1,1.420]];
  const KBUK=[[0,1.140],[0.10,1.030],[0.25,0.990],[0.50,1.000],[0.70,1.090],
              [0.85,1.200],[1,1.300]];
  const KBRE=[[0,0.105],[0.10,0.200],[0.22,0.266],[0.42,0.300],[0.60,0.296],
              [0.74,0.254],[0.85,0.296],[0.94,0.238],[1,0.115]];
  D.kropp=nyNat(s3Svep(new Bygge(),vit,S(30,17),S(16,10),(t,u)=>{
    const a=u*Math.PI*2, ca=Math.cos(a), sa=Math.sin(a);
    const r=ROND(t,0.045,0.965);
    const topp=s3Stn(t,KTOPP), buk=s3Stn(t,KBUK);
    const yc=(topp+buk)/2, h=(topp-buk)/2*r;
    const w=s3Stn(t,KBRE)*r*(1-0.28*Math.max(0,ca)*Math.max(0,ca));
    return [s3Stn(t,KX), yc+h*ca, w*sa];
  }));
  /* Halsen: djup och smal, med kam ovanpå och struphuvud under.
     Byggs i halsens eget rum, x 0→1 från manken till nacken. */
  D.hals=nyNat(s3Svep(new Bygge(),vit,S(18,10),S(13,8),(p,u)=>{
    const t=-0.12+1.18*p, a=u*Math.PI*2, ca=Math.cos(a), sa=Math.sin(a);
    const r=ROND(p,0.05,0.94);
    const topp=s3Stn(t,lp
      ?[[-0.12,0.21],[0.05,0.31],[0.45,0.270],[0.80,0.215],[1.06,0.160]]
      :[[-0.12,0.20],[0.05,0.30],[0.45,0.245],[0.80,0.175],[1.06,0.120]]);
    const buk=s3Stn(t,lp
      ?[[-0.12,-0.23],[0.05,-0.285],[0.40,-0.250],[0.75,-0.180],[1.06,-0.140]]
      :[[-0.12,-0.22],[0.05,-0.275],[0.40,-0.225],[0.75,-0.135],[1.06,-0.100]]);
    const bre=s3Stn(t,lp
      ?[[-0.12,0.21],[0.05,0.215],[0.45,0.185],[0.80,0.145],[1.06,0.118]]
      :[[-0.12,0.20],[0.05,0.205],[0.45,0.160],[0.80,0.108],[1.06,0.082]]);
    const yc=(topp+buk)/2, h=(topp-buk)/2*r;
    const w=bre*r*(1-0.34*Math.max(0,ca)*Math.max(0,ca));
    return [t, yc+h*ca, w*sa];
  }));
  /* Huvudet: pannben brett, käkpartiet tungt, nosen avsmalnande. */
  D.huvud=nyNat(s3Svep(new Bygge(),vit,S(18,10),S(13,7),(p,u)=>{
    const x=-0.32+0.68*p, a=u*Math.PI*2, ca=Math.cos(a), sa=Math.sin(a);
    const r=ROND(p,0.06,0.93);
    const topp=s3Stn(x,[[-0.32,0.075],[-0.20,0.135],[-0.05,0.126],[0.08,0.096],
                        [0.20,0.058],[0.36,0.046]]);
    const buk=s3Stn(x,[[-0.32,-0.075],[-0.20,-0.128],[-0.05,-0.156],[0.08,-0.163],
                       [0.20,-0.114],[0.36,-0.086]]);
    const bre=s3Stn(x,[[-0.32,0.072],[-0.20,0.106],[-0.05,0.114],[0.08,0.099],
                       [0.20,0.068],[0.36,0.059]]);
    const yc=(topp+buk)/2, h=(topp-buk)/2*r;
    return [x, yc+h*ca, bre*r*sa];
  }));
  D.ora=nyNat(new Bygge().cyl(0.038,0.004,0.14,vit,null,S(7,4)));
  D.overben=nyNat(new Bygge().cyl(S(0.078,0.096),S(0.058,0.072),1,vit,null,S(12,6)));
  D.skenben=nyNat(new Bygge().cyl(S(0.050,0.062),S(0.040,0.052),1,vit,null,S(12,6)));
  D.hov=nyNat(new Bygge().cyl(S(0.062,0.078),S(0.058,0.072),S(0.10,0.125),"#2E2A26",null,S(9,6)));
  D.svansrot=nyNat(new Bygge().cyl(0.085,0.075,1,vit,null,S(8,5)));
  D.svanstagel=nyNat(new Bygge().cyl(0.095,0.030,1,vit,null,S(8,5)));
  D.man=nyNat(new Bygge().lada(1,1,0.030,vit));
  /* Manen hänger som lockar, inte som en kam: varje lock är en smal
     avsmalnande sträng som faller längs halsens sida. */
  D.lock=nyNat(new Bygge().cyl(0.082,0.030,1,vit,null,S(9,4)));
  /* Manen byggs en gång som en hel matta i halsens eget rum: x går
     0→1 från manken till nacken, y uppåt, z ut åt sidan manen faller.
     Överlappande klot ger en sammanhängande massa i stället för en kam. */
  /* Manen i två lager: ett mörkare under och ett ljusare över, båda
     med skålad kant så att lockarna syns. */
  /* I lågpolyläget ligger manen tätt mot halsen som en kam med grova
     flikar, inte som ett draperi — det är så förlagan ser ut. */
  const mFall=lp?0.58:1, mFrek=lp?2.6:4.5, mTjock=lp?0.032:0.014;
  const manYta=(skal,djup)=>s3Yta(new Bygge(),vit,S(22,13),S(10,6),(t,v)=>{
    const r=0.215-0.108*t+0.020+djup;
    const kl=Math.min(v/0.26,1), th=-0.34+0.88*kl;
    const h=Math.max(0,v-0.26)/0.74;
    const lock=0.80+0.20*Math.cos(t*Math.PI*2*mFrek);   // lockarnas kant
    const fall=(0.15+0.16*Math.sin(t*Math.PI*0.85))
      *(1-0.45*Math.max(0,t-0.72)/0.28)*lock*skal*mFall;
    return [t+0.020*h*h,
            r*Math.cos(th)-fall*h*(1.30-0.30*h),
            r*Math.sin(th)+0.028*h*h+0.014*Math.sin(t*Math.PI*2*mFrek)*h];
  },mTjock);
  D.manunder=nyNat(manYta(0.86,0.0));
  D.manmatta=nyNat(manYta(1.0,0.026));
  /* Svanstageln: en tofs som faller från svansroten och smalnar av. */
  D.svansmassa=nyNat(lp
    ? s3Svep(new Bygge(),vit,9,6,(t,u)=>{
        const a=u*Math.PI*2;
        const w=(0.095+0.080*Math.sin(t*Math.PI*0.90))*(1-0.78*t*t);
        return [Math.cos(a)*w*0.85 - 0.10*t*t, -t*1.06, Math.sin(a)*w];
      })
    : s3Yta(new Bygge(),vit,10,12,(u,t)=>{
        const vin=u*Math.PI*2;
        const w=(0.105+0.075*Math.sin(t*Math.PI*0.85))*(1-t*t*0.92);
        return [Math.sin(vin)*w*0.80 - 0.16*t*t, -t*0.98, Math.cos(vin)*w];
      },0.010));
  /* Hovskägget — den tunga typens flikar över kotan. */
  D.fjader=nyNat(new Bygge().cyl(0.052,0.098,0.19,vit,null,S(12,6)));
  /* Strumpan måste vara GROVARE än skenbenet den läggs över. Radierna
     var fasta medan skenbenet går genom S(), som i klossläget väljer de
     tjockare lågpolytalen (0,062/0,052) — strumpan hamnade alltså inuti
     benet och syntes aldrig, på nio av sjutton hästar. */
  D.strumpa=nyNat(new Bygge().cyl(S(0.050,0.062)*1.10,S(0.040,0.052)*1.10,
    1,"#F2EFE6",null,S(10,6)));
  /* Kontaktskuggan: en platt skiva som läggs i tre storlekar med
     fallande täckning. En mjuk fläck kostar tjugo trianglar; en
     projicerad silhuett av hela hästen kostar tusentals. */
  D.skuggflack=nyNat(new Bygge().disk(1,"#FFFFFF",null,24));
  D.blas=nyNat(new Bygge().klot(1,"#F2EFE6",M4.skala(0.19,0.030,0.048),12));
  D.sadel=nyNat((()=>{
    const b=new Bygge();
    // Schabraket följer bålen. Kantband, kåpor, fram- och bakvalv
    // är lokala modellformer, inte mått på en viss UBRF-sadel.
    const kudde=(x,y,z,rx,ry,rz,farg,v=0)=>b.klot(1,farg,
      M4.mul(M4.translation(x,y,z),M4.mul(M4.rotX(v),M4.skala(rx,ry,rz))),16);
    kudde(-.02,-.025,0,.346,.064,.244,"#254C49");
    for(const sida of [-1,1]){
      kudde(-.035,-.168,sida*.258,.359,.245,.053,"#DCCCAF",-sida*.49);
      kudde(-.035,-.164,sida*.262,.351,.238,.054,"#345B52",-sida*.49);
      kudde(.043,-.119,sida*.266,.197,.202,.048,"#39271D",-sida*.46);
      kudde(.169,-.104,sida*.284,.066,.148,.038,"#5C3C2B",-sida*.38);
    }
    kudde(0,.026,0,.272,.058,.193,"#442D22");
    kudde(-.212,.067,0,.084,.061,.182,"#563A29");
    kudde(.203,.058,0,.084,.053,.143,"#523625");
    return b;})());
  D.tacke=nyNat(new Bygge().klot(1,"#7A2E33",M4.skala(0.90,0.38,0.33),14));
  s3BygRyttare();
  D.led=nyNat(new Bygge().klot(0.042,"#FFFFFF",null,9));
  D.hand=nyNat(new Bygge().klot(1,"#2B2620",M4.skala(0.046,0.050,0.038),9));
  D.bygel=nyNat(new Bygge().cyl(0.009,0.009,1,"#E1D8BF",null,8));
  D.jackSadel=nyNat(s3JackSadel());
  D.jackTrans=nyNat(s3JackTrans());
  D.rem=nyNat(new Bygge().cyl(0.012,0.012,1,"#241A12",null,S(5,4)));
  /* Hinder och stolpar. */
  D.bom=nyNat(new Bygge().cyl(0.055,0.055,1,vit,null,S(8,6)));
  D.stod=nyNat(new Bygge().lada(0.10,1,0.10,"#4A3F30"));
  /* P3: ridhusets egna hinder (vita stöd, som gå-lägets ridhus) och
     lektionernas vägvisning — ett platt streck som tonas grönt. */
  D.stodVit=nyNat(new Bygge().lada(0.10,1,0.10,vit));
  /* Banbyggarens kon (samma form som ridhusets: 0,44 m, orange). */
  D.kon=nyNat(new Bygge().cyl(0.17,0.035,0.44,"#D4551E",null,S(10,1)));
  D.streck=nyNat(new Bygge().lada(1,0.02,1,vit));
  /* Natur och staket. */
  D.stam=nyNat(new Bygge().cyl(0.16,0.11,1,"#4A3A28",null,S(7,5)));
  D.krona=nyNat(new Bygge().klot(1,vit,null,S(12,6)));
  D.pale=nyNat(new Bygge().lada(0.12,1,0.12,"#5A4633"));
  D.regel=nyNat(new Bygge().lada(1,0.10,0.05,"#6B5540"));
  D.person=nyNat((()=>{
    const b=new Bygge();
    b.klot(1,vit,M4.mul(M4.translation(0,0.55,0),M4.skala(0.19,0.32,0.17)),10);
    b.klot(0.13,"#D8B08C",M4.translation(0,0.98,0),10);
    return b;})());
  /* UGNETA (G02-C). Samma kroppsbyggnad som publikens figur — samma
     stiliserade UBRF-stil, ingen ny art direction — men igenkännbar
     som just henne: äldre kvinna, GRÅTT HÅR och GLASÖGON, som Tobias
     karaktärsbeslut säger. Färgerna ligger i meshen och figuren ritas
     utan `ton`; uTon multiplicerar vertexfärgen, så en tonad figur
     hade grumlat både håret och glasögonen.

     Bågarna är två tunna lådor med en näsbrygga emellan — läsbart på
     avstånd utan att bli en detaljerad modell. */
  D.ugneta=nyNat((()=>{
    const b=new Bygge();
    b.klot(1,"#4B5A52",M4.mul(M4.translation(0,0.55,0),M4.skala(0.20,0.33,0.18)),10); // kavaj
    b.klot(0.132,"#E2C0A2",M4.translation(0,0.99,0),10);                              // ansikte
    b.klot(1,"#C9CDD2",M4.mul(M4.translation(0,1.045,-0.005),M4.skala(0.150,0.115,0.150)),10); // grått hår
    b.lada(0.058,0.030,0.014,"#2B2E34",M4.translation(-0.050,0.985,0.118));           // vänster glas
    b.lada(0.058,0.030,0.014,"#2B2E34",M4.translation( 0.050,0.985,0.118));           // höger glas
    b.lada(0.034,0.008,0.010,"#2B2E34",M4.translation(0,0.985,0.120));                // näsbrygga
    return b;})());
  /* Klosstilen ersätter delarna i samma lokala rum, så riggen ovan
     ritar dem utan att veta om bytet. */
  if(STIL==="kloss")klossDelar(D);
}

/* Slät yta ur en punktfunktion f(t,v) — ger mjuka normaler och en
   tunn skiva åt båda håll. Manen och svansen ska läsas som hår, inte
   som ett pärlband av klot. */
function s3Yta(b,farg,nt,nv,f,tjock){
  const rut=[],nrm=[],P=[],N=[],U=[],I=[];
  for(let i=0;i<=nt;i++){const rad=[];
    for(let j=0;j<=nv;j++)rad.push(f(i/nt,j/nv));
    rut.push(rad);}
  for(let i=0;i<=nt;i++){const rad=[];
    for(let j=0;j<=nv;j++){
      const a=rut[Math.min(i+1,nt)][j], c=rut[Math.max(i-1,0)][j];
      const d=rut[i][Math.min(j+1,nv)], e=rut[i][Math.max(j-1,0)];
      const u=[a[0]-c[0],a[1]-c[1],a[2]-c[2]];
      const w=[d[0]-e[0],d[1]-e[1],d[2]-e[2]];
      let n=[u[1]*w[2]-u[2]*w[1], u[2]*w[0]-u[0]*w[2], u[0]*w[1]-u[1]*w[0]];
      const L=Math.hypot(n[0],n[1],n[2])||1;
      rad.push([n[0]/L,n[1]/L,n[2]/L]);}
    nrm.push(rad);}
  const tj=tjock===undefined?0.018:tjock;
  for(const sida of [1,-1]){
    const bas=P.length/3;
    for(let i=0;i<=nt;i++)for(let j=0;j<=nv;j++){
      const q=rut[i][j], n=nrm[i][j];
      P.push(q[0]+n[0]*tj*sida, q[1]+n[1]*tj*sida, q[2]+n[2]*tj*sida);
      N.push(n[0]*sida, n[1]*sida, n[2]*sida);
      U.push(i/nt, j/nv);}
    for(let i=0;i<nt;i++)for(let j=0;j<nv;j++){
      const a=bas+i*(nv+1)+j, c=a+1, d=a+nv+1, e=d+1;
      if(sida>0)I.push(a,d,e, a,e,c); else I.push(a,e,d, a,c,e);}
  }
  return b.las(P,N,U,I,farg,null);
}

/* ── Svepta kroppar ───────────────────────────────────────────────
   Ett djur är inte staplade klot. s3Svep bygger en sluten, solid yta
   av ringar längs en led: f(t,u) ger punkten där t går längs kroppen
   och u varvet runt. Normalerna räknas ur grannringarna, så ytan blir
   len över hela längden — bog, buk och kors i ett stycke.
   Ringarna måste smalna av mot noll i båda ändarna; då sluter sig
   kroppen av sig själv. ── */
function s3Svep(b,farg,nt,nu,f){
  const rut=[],P=[],N=[],U=[],I=[];
  for(let i=0;i<=nt;i++){const rad=[];
    for(let j=0;j<=nu;j++)rad.push(f(i/nt, j/nu));
    rut.push(rad);}
  for(let i=0;i<=nt;i++)for(let j=0;j<=nu;j++){
    const q=rut[i][j];
    const a=rut[Math.min(i+1,nt)][j], c=rut[Math.max(i-1,0)][j];
    const d=rut[i][(j+1)%nu], e=rut[i][(j-1+nu)%nu];
    const t=[a[0]-c[0],a[1]-c[1],a[2]-c[2]];
    const w=[d[0]-e[0],d[1]-e[1],d[2]-e[2]];
    /* w×t, inte t×w (motor-engineering 0.1 / A1): w×t pekar UTÅT på en
       sluten svept kropp. t×w gav en normal som konsekvent pekade
       INÅT (dot mot den analytiska utåtnormalen var exakt -1 för
       varje testad punkt på ett rent rör, se tools/kullningsgrind.mjs).
       Det syntes aldrig som att geometrin försvann — svepningens EGET
       varv (triangelordningen a,d,e / a,e,c nedan) följer redan GL.js
       kamerans vänstervridna projektion (se kommentaren vid
       M4.skala(-1,1,1) i gl.js:kamera) och kulas korrekt. Bara
       LJUSNORMALEN var vänd, så hästkroppen, halsen och huvudet (och
       people-torson/jeans/hand i varld3d.js som återanvänder samma
       funktion) lästes belysta från fel håll — mörkast där solen
       borde träffa som starkast. */
    let n=[w[1]*t[2]-w[2]*t[1], w[2]*t[0]-w[0]*t[2], w[0]*t[1]-w[1]*t[0]];
    let L=Math.hypot(n[0],n[1],n[2]);
    if(L<1e-9){n=[0,1,0];L=1;}
    P.push(q[0],q[1],q[2]); N.push(n[0]/L,n[1]/L,n[2]/L); U.push(i/nt, j/nu);
  }
  for(let i=0;i<nt;i++)for(let j=0;j<nu;j++){
    const a=i*(nu+1)+j, c=a+1, d=a+nu+1, e=d+1;
    I.push(a,d,e, a,e,c);
  }
  return b.las(P,N,U,I,farg,null);
}
/* Linjär tolkning över stationer [[t,v],…] — kroppens mått anges
   där de betyder något: bog, gjordläge, flank, kors. */
function s3Stn(t,st){
  if(t<=st[0][0])return st[0][1];
  for(let i=1;i<st.length;i++){
    if(t<=st[i][0]){
      const a=st[i-1], b=st[i], k=(t-a[0])/Math.max(b[0]-a[0],1e-6);
      const s=k*k*(3-2*k);                       // mjuk övergång
      return a[1]+(b[1]-a[1])*s;
    }
  }
  return st[st.length-1][1];
}

/* Matris som lägger en enhetscylinder (radie 1, höjd 1, längs +Y)
   mellan två punkter — används till ben, tyglar, bommar och reglar. */
function s3Segment(a,b,r){
  const dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2];
  const len=Math.hypot(dx,dy,dz)||1e-6;
  const ay=[dx/len,dy/len,dz/len];
  const tmp=Math.abs(ay[1])>0.985?[1,0,0]:[0,1,0];
  let ax=[tmp[1]*ay[2]-tmp[2]*ay[1], tmp[2]*ay[0]-tmp[0]*ay[2], tmp[0]*ay[1]-tmp[1]*ay[0]];
  const l1=Math.hypot(ax[0],ax[1],ax[2])||1; ax=[ax[0]/l1,ax[1]/l1,ax[2]/l1];
  const az=[ay[1]*ax[2]-ay[2]*ax[1], ay[2]*ax[0]-ay[0]*ax[2], ay[0]*ax[1]-ay[1]*ax[0]];
  return new Float32Array([
    ax[0]*r, ax[1]*r, ax[2]*r, 0,
    ay[0]*len, ay[1]*len, ay[2]*len, 0,
    az[0]*r, az[1]*r, az[2]*r, 0,
    a[0], a[1], a[2], 1]);
}

/* ── Gångarternas takt ────────────────────────────────────────────
   Benföljden LÄSES ur den delade tabellen GANGFAS (src/riding/
   gangfas.js) — samma rad som Roblox ritar ben, hovslag och lättridning
   ur. Förut stod en egen tabell här (S3FAS), och den var inte förenklad
   utan fel: skritten satte i vf → hb → vb → hf, som inte är någon
   gångart, och galoppen slog bakben → inre framben → diagonalen, i tre
   lika långa slag utan svävmoment och utan fattning (rörelse-grind 0.4,
   C1). Två tabeller glider isär i tysthet; nu finns en.

   Varje ben har en isättning (`td`) och en stödandel (`stod`). Under
   stödet bär benet och förs bakåt i markens jämna takt; under svängen
   viks knät och benet förs fram. Benindex 0–3 = LF, RF, LH, RH
   (GANGBEN), samma ordning som BEN_FASTE.

   `fattning` väljer galoppens rad ("hoger"/"vanster"). Okänd gångart
   eller halt: alla fyra bär, ingen benföljd ritas. ── */
/* VIKTERNA: hur mycket av varje gångart som ritas just nu. Ditt eget
   ekipage bär en korsblandning (`o.gangVikt`, stegad i stegaRitt) så att
   ett gångartsbyte inte poppar på en bildruta; alla andra hästar har en
   enda gångart med vikt 1. */
function s3Vikter(o){ return o.gangVikt||{[o.gangart||"halt"]:1}; }

/* ── BENENS MÅTT ───────────────────────────────────────────────────
   Skenbenen var 6 cm för korta: bog 1,12 m över marken, men överben +
   skenben + hov blev bara 1,06 — hästen SVÄVADE sex centimeter, i varje
   scen (uppmätt, C3). De är nu så långa att ett rakt ben precis når
   golvet. Mankhöjden, sadeln och ryttarens ögon är orörda; det är benen
   som rättats, inte hästen som sänkts.

   [ANTAGANDE] Lyfthöjder, bogens följsamhet och töjningstaket är
   stiliserade första värden. De ska bedömas i rörelse. */
const BEN_FASTE=[[0.64,1.12,0.17],[0.64,1.12,-0.17],[-0.70,1.16,0.19],[-0.70,1.16,-0.19]];
const BEN_L1=[0.50,0.50,0.52,0.52], BEN_L2=[0.52,0.52,0.54,0.54];
const HOV_H=0.10;                    // kotan över sulan
const BEN_VILA=[0.02,0.02,-0.03,-0.03];  // hovens viloläge fram/bak om fästet
/* Bogen och höften följer med steget: en riktig häst har skulderblad och
   lår ovanför det här benet, och de för fästpunkten fram och bak. Utan
   det räcker ett 1 m långt ben inte till ett 1 m långt stöd. */
const BEN_GLID=0.30;
const BEN_TOJ_MIN=0.97, BEN_TOJ_MAX=1.12;
const HOV_LYFT={fyrsprang_hoger:.225,fyrsprang_vanster:.225,skritt:0.10, trav:0.16, galopp_hoger:0.20, galopp_vanster:0.20, rygga:0.07};
/* Cykellängd när ingen skickats med (andra hästar än din): normtempots
   värden ur Gait.steglangd, se src/model.js. */
const CYKEL_RESERV={skritt:1.61, trav:2.21, galopp:3.50};

/* HOVENS MÅL i en gångart: `x` fram/bak om viloläget (hästens egna
   meter), `lyft` över golvet.

   STÖDET: hoven står STILL på marken. Kroppen färdas `stod × cykel`
   under ett stöd, så hoven förs exakt den sträckan bakåt, linjärt. Det
   är hela skillnaden mot förut, då svepet var en fast vinkel oavsett
   fart och hoven gled 0,2–0,5 m per stöd.
   SVÄNGEN: hoven lyfts (sin², mjukt i båda ändar) och förs fram. Kurvan
   börjar och slutar i stödets egen takt, så avlyft och isättning inte
   rycker. */
function s3Hov(fas,gangart,i,fattning,cykel){
  const namn=gangMonsterNamn(gangart,fattning), m=namn&&GANGFAS[namn];
  if(!m)return {x:0,lyft:0};
  const {u,stod}=gangBen(m,GANGBEN[i],fas);
  const S=stod*cykel*(namn==="rygga"?-1:1);
  if(u<stod)return {x:S*(0.5-u/Math.max(stod,1e-3)), lyft:0};
  const q=(u-stod)/Math.max(1-stod,1e-3), sn=Math.sin(Math.PI*q);
  /* Hermite från −S/2 till +S/2 med stödets lutning i ändarna (kapad,
     så att en kort galoppsväng inte slänger benet långt förbi). */
  const t=-S*Math.min((1-stod)/Math.max(stod,1e-3),0.6);
  const q2=q*q, q3=q2*q;
  const x=(2*q3-3*q2+1)*(-S/2)+(q3-2*q2+q)*t+(-2*q3+3*q2)*(S/2)+(q3-q2)*t;
  return {x, lyft:(HOV_LYFT[namn]||0.1)*(i>=2?0.85:1)*sn*sn};
}

/* TVÅLEDSKEDJAN: från fästet `f` till kotan `kota`, i hästens sidoplan.
   Knät viks åt samma håll som förut (bakåt fram, framåt bak). Är målet
   längre bort än benet räcker töjs benet upp till `tojMax` — segmenten
   är ändå cylindrar som sträcks mellan sina ändpunkter — och räcker inte
   det pekar benet rakt mot målet och hoven hamnar kort. */
function s3BenLos(f,kota,L1,L2,bak,tojMax){
  const dx=kota[0]-f[0], dy=kota[1]-f[1], d=Math.hypot(dx,dy)||1e-6;
  const toj=Math.max(BEN_TOJ_MIN,Math.min(tojMax,d/(0.999*(L1+L2))));
  const a=L1*toj, b=L2*toj;
  const dd=Math.min(d,(a+b)*0.99999);
  const A=Math.acos(Math.max(-1,Math.min(1,(a*a+dd*dd-b*b)/(2*a*dd))));
  const d1=Math.atan2(dx,-dy)+(bak?A:-A);
  const kna=[f[0]+Math.sin(d1)*a, f[1]-Math.cos(d1)*a, f[2]];
  const k=d>a+b?[f[0]+dx/d*(a+b), f[1]+dy/d*(a+b), f[2]]:[kota[0],kota[1],f[2]];
  return {f, kna, kota:k, toj};
}

/* Ett bens förskjutning i gångarten: hovens läge längs kroppen (`x`,
   från viloläget) och dess lyft, blandat över gångarternas vikter. Delas
   av den svepta hästen (s3BenPunkter) och modellhästen (s3HastStyr), så
   att båda sätter i hovarna i GANGFAS-tabellens ordning. */
function s3BenForskjut(o,K,i,vikt){
  let x=0, lyft=0;
  for(const g in vikt){
    const w=vikt[g]; if(!(w>0))continue;
    const cykel=(o.cykel>0.05?o.cykel:(CYKEL_RESERV[g]||1.6))/K.M;
    const andel=g==="galopp"?(o.faltVikt??(o.fyrsprang?1:0)):0;
    if(andel<1){
      const h=s3Hov(K.fas,g,i,o.fattning,cykel);
      x+=w*(1-andel)*h.x; lyft+=w*(1-andel)*h.lyft;
    }
    if(andel>0){
      const h=s3Hov(K.fas,"fyrsprang",i,o.fattning,cykel);
      x+=w*andel*h.x; lyft+=w*andel*h.lyft;
    }
  }
  return {x,lyft};
}

/* ALLA FYRA BEN — en ren funktion, så att provet mäter exakt de punkter
   som ritas. `bas` är hästens riktiga grundmatris: sulans höjd löses
   genom den, och då står hoven på golvet oavsett gung, galoppens
   rullning, svängens lutning och ponnyns skala.

   I språnget finns ingen mark att stå på: där ritas tucken som förut. */
function s3BenPunkter(o,K,bas){
  const M=K.M, vikt=s3Vikter(o), ut=[];
  const golv=o.golv||0;
  for(let i=0;i<4;i++){
    const f0=BEN_FASTE[i], bak=i>=2, L1=BEN_L1[i], L2=BEN_L2[i];
    if(K.luft>0){
      const fram=!bak, u=K.u;
      const tuck=fram?Math.max(0,Math.sin(Math.PI*Math.min(u*1.4,1)))
                     :Math.max(0,Math.sin(Math.PI*Math.max((u-0.25)*1.35,0)));
      const t1=fram?(0.55*tuck-0.1):(-0.65*tuck+0.05);
      const t2=(fram?1.55:1.25)*tuck+0.1;
      const d2=t1+(bak?-t2:t2);
      const kna=[f0[0]+Math.sin(t1)*L1, f0[1]-Math.cos(t1)*L1, f0[2]];
      ut.push({f:f0, kna, kota:[kna[0]+Math.sin(d2)*L2, kna[1]-Math.cos(d2)*L2, f0[2]], toj:1});
      continue;
    }
    const {x,lyft}=s3BenForskjut(o,K,i,vikt);
    const f=[f0[0]+BEN_GLID*x, f0[1], f0[2]];
    const kx=f0[0]+BEN_VILA[i]+x;
    /* Sulans lokala höjd så att den hamnar på golvet i VÄRLDEN. */
    const ySula=(golv-bas[13]-bas[1]*kx-bas[9]*f0[2])/bas[5];
    /* Benet får töjas bara medan hoven bär eller just ska sätta i. I
       svängen hänger det med kroppen — annars drogs benen ner mot marken
       genom hela svävmomentet. */
    const nara=lyft>0?Math.max(0,1-lyft/0.03):1;
    ut.push(s3BenLos(f,[kx,ySula+HOV_H+lyft,f0[2]],L1,L2,bak,1+(BEN_TOJ_MAX-1)*nara));
  }
  return ut;
}

/* ── Hästens kropp och grundmatris — EN sanning ────────────────────
   Bröts ut ur s3RitaHast när sadelkameran kom (G02-E del 1, #150).
   Kameran ska stå i ryttarens ögon, och ögonen sitter i den här
   matrisen. Räknade renderaren och kameran fram den var för sig hade vi
   haft två sanningar om var spelaren faktiskt är — precis det som
   läktarlärdomen i #114 förbjuder ("rendering, kollision, kamera och
   avatarhöjd ska verifieras tillsammans i den faktiska spelarvägen").
   Nu bygger båda sin matris ur den här funktionen, med samma indata, i
   samma bildruta.

   Rena funktioner utan sidoeffekter: de läser `o` och returnerar tal.
   Att anropa dem två gånger i en bildruta ger identiskt svar, vilket är
   vad som gör kamerans läge deterministiskt. */
/* MANKHÖJDEN som hästen ritas i. Hästarna 1,62 m. Ponnyerna efter sin
   tävlingskategori (hästdatans `kategori`, A–D enligt Svenska
   Ridsportförbundet): mitten av kategorins spann — B 108–130 cm,
   C 131–140 cm, D 141–148 cm. Ingen ponnys mankhöjd finns i källan
   (`mankhojd:null`), så talen är [antagande] ur kategorin, inte mätta.
   En ponny utan känd kategori behåller den gamla 1,42 m. */
const S3_PONNY_MANK={B:1.19, C:1.355, D:1.445};
function s3Mankhojd(h){
  if(!h||h.typ!=="ponny")return 1.62;
  return S3_PONNY_MANK[h.kategori]||1.42;
}
function s3HastKropp(o){
  const h=o.hast, M=s3Mankhojd(h)/1.62;                     // skala mot 1,62 m
  const gangart=o.gangart||"halt", fas=o.fas||0;
  const luft=o.luft||0;
  const u=luft>0?1-luft/0.55:0;                          // 0→1 genom språnget
  const bage=luft>0?Math.sin(Math.PI*u):0;
  /* Kroppens rörelse: takten lyfter, galoppen vaggar, språnget stiger.
     Det här är gångartens egen rytm, räknad ur fasen — den ska hållas
     skild från svängens lutning, annars går det inte att trimma den ena
     utan att den andra ändras. */
  /* FASLÄGET FÖLJER TABELLEN (rörelse-grind 0.4). Förut var gunget en
     fri sinus som inte visste när benen bar: traven var som högst mitt
     i stödet, då kroppen i verkligheten är som lägst.
       · trav   — två gung per cykel, högst i svävmomentet mellan
                  diagonalparen (stödet slutar vid 0,42 och 0,92).
       · galopp — EN rullning per cykel: bogen upp medan bakdelen bär
                  (första slaget, fas ~0,12), bogen ner när det ledande
                  frambenet bär; högst i svävet efter tredje slaget.
       · skritt — två små gung per cykel, ingen rullning.
     `lut` > 0 lyfter BOGEN (hästen är byggd mot +X och rotZ vrider +X
     mot +Y) — uppmätt i tools/gangposetest.mjs, inte antaget.
     Amplituderna är stiliserade [ANTAGANDE]; faserna är tabellens. */
  const vikt=s3Vikter(o), wS=vikt.skritt||0, wT=vikt.trav||0, wG=vikt.galopp||0;
  let bob=wT*0.035*Math.cos(4*Math.PI*(fas-0.46))
    +wG*0.06*Math.cos(2*Math.PI*(fas-0.875))
    +wS*0.018*Math.sin(4*Math.PI*fas);
  let lut=wG*0.07*Math.cos(2*Math.PI*(fas-0.12));
  /* SPRÅNGET: bogen stiger FÖRST och landar först. Förut stod det
     `lut-=`, och hästen tippade nosen i backen i avstampet för att sedan
     landa med bogen i vädret (C2). */
  /* Lyftet följer hinderhöjden (o.hoppLyft, satt av ridHoppStarta); utan
     uppgift gäller den gamla fasta bågen. */
  if(luft>0){bob+=(o.hoppLyft>0?o.hoppLyft:1.15)*bage; lut+=0.52*Math.cos(Math.PI*u);}
  return {M,gangart,fas,luft,u,bage,bob,lut};
}
/* Grundmatris: position, riktning (hästen är byggd mot +X), skala.
   Svängens lutning är en rullning kring färdriktningen och läggs som en
   egen rotation efter kursen, så att den inte blandas ihop med
   gångartens vaggning. */
function s3HastBas(o,K){
  return M4.mul(
    M4.mul(M4.translation(o.x,K.bob*K.M,o.z), M4.rotY(-o.rikt)),
    M4.mul(M4.mul(M4.rotX(o.banlut||0), M4.rotZ(K.lut)), M4.skala(K.M)));
}

/* ── HÄSTEN SOM RIGGAD MODELL (Tobias 2026-12-06: som standard) ────
   Alla hästar ritas ur EN modell (assets/modeller/hast-sport.glb,
   tools/gor-hastgenerisk.py): en atletisk Tripo-varmblodshäst med
   fyrbent skelett och ingen animation — längre och smalare ben, längre
   välvd hals, finare huvud (Tobias 2026-12-06: «yes it replaces»; den
   tidigare, tyngre modellen hast-generisk.glb är borttagen). Varje häst får sin päls, man, bläs och sina strumpor
   som hörnfärger.

   RÖRELSEN ÄR SPELETS EGEN, inte en animations. Benen sätts i med
   s3BenForskjut — samma GANGFAS-räkning som den svepta hästen — och
   löses i modellens egna ben med en tvåledskedja: framben bog→knä→kota,
   bakben knäled→has→kota med låret riktat mot den förskjutna knäleden.
   Halsen och huvudet vrids lika mycket som s3HuvudLokal vrider dem från
   sitt grundläge, svansen svänger med takten. Hovarna landar därför i
   samma ordning, i samma takt och på samma golv som förut; bara formen
   är ny.

   MODELLENS RUM → HÄSTENS RUM (s3HastBas): modellen står vänd mot +Z
   med Y upp och marken i y = 0. Hästen är byggd mot +X. Skalan 2,36
   lägger sadelläget (modellens z −0,075, ryggens lägsta punkt) på den
   svepta hästens rygghöjd, 1,48 m; storleken sätts sedan av mankhöjden
   [uppmätt i modellen; proportionerna i övrigt är Tripos antagande].
   Modellens −X blir hästens +Z — där LF och LH står (BEN_FASTE). Riggen
   heter oregelbundet: vänster framben bone_9–11, vänster bakben
   0_Right_Limb_0–3, höger bakben 1_Left_Limb_0–3, svansen bone_20 →
   Tail_0 → 1_Right_Limb_0.

   Saknas modellen i bygget ritas den svepta hästen. */
/* Modellerna, en per typ. `s` är skalan från modellens rum, `X0`/`Z0`
   lägger modellens punkt (Z0 längs modellens längd) på hästens x = X0.
   Värdena är uppmätta i respektive modell (se rubriken ovan). Saknas
   ponnymodellen i bygget ritas ponnyerna med hästmodellen. */
const S3_HASTMODELL="hast-sport.glb";
/* Benkedjorna per modell, i spelets benordning (GANGBEN: LF, RF, LH, RH).
   `a`, `b`, `c` är tvåledskedjans rot, mittled och kota (index i `ked`);
   `lar` betyder att kedjans första led (höften) riktas först, som ett
   lår. `fram`: mittleden sticker ut framåt när benet böjs (knät), annars
   bakåt (hasen). Leder efter kotan (hoven) följer kotan. */
const S3_HASTBEN=[
  {ked:["bone_9","bone_10","bone_11"], a:0,b:1,c:2, fram:true},
  {ked:["0_Left_Limb_0","0_Left_Limb_1","0_Left_Limb_2"], a:0,b:1,c:2, fram:true},
  {ked:["0_Right_Limb_0","0_Right_Limb_1","0_Right_Limb_2","0_Right_Limb_3"], lar:true, a:1,b:2,c:3, fram:false},
  {ked:["1_Left_Limb_0","1_Left_Limb_1","1_Left_Limb_2","1_Left_Limb_3"], lar:true, a:1,b:2,c:3, fram:false}];
/* Tränsets punkter i modellens vila (huvudets rum) [uppmätta på modellen,
   avstämda i bild]. */
const S3_TRANS={
  bett:[0.045,0.600,0.450], nos:[0.060,0.650,0.435], nosTopp:[0,0.700,0.445],
  kind:[0.062,0.640,0.410], nacke:[0.055,0.830,0.345], panna:[0.055,0.805,0.370], pannaMitt:[0,0.825,0.380]};
/* `d` är modellens framåt längs Z: −1 eller +1 (båda dagens modeller +1). */
function s3HmKonfig(c){const d=c.d;
  c.A=[0,0,-d*c.s,0, 0,c.s,0,0, d*c.s,0,0,0, c.X0-d*c.s*c.Z0,0,0,1]; return c;}
const S3HM=s3HmKonfig({fil:S3_HASTMODELL, d:1, s:2.36, X0:0.10, Z0:-0.075, ben:S3_HASTBEN, trans:S3_TRANS,
  hals:["Spine_2","Head_0"], huvud:["Head_0","Head_1"], svans:["bone_20","Tail_0"]});
/* PONNYN (Tobias 2026-12-06: «gör ponnyerna mindre och mer ponnylika»):
   en egen Tripo-ponny — kortare ben, rundare bål, tjockare hals och man.
   Riggen skiljer sig från hästens: den står vänd mot +Z, högra bakbenet
   heter Spine_4/bone_6–8, svansen 1_Right_Limb_0–1, frambenen saknar
   knäled (bog → armbåge → kota → hov) och halsen har två ben. Skalan
   lägger ryggen i sadelläget på 1,48 m som hästens; storleken sätts
   sedan av mankhöjden (s3Mankhojd). [Uppmätt i modellen.] */
const S3HM_PONNY=s3HmKonfig({fil:"hast-ponny.glb", d:1, s:2.47, X0:0.10, Z0:-0.05,
  ben:[
    {ked:["0_Right_Limb_0","0_Right_Limb_1","0_Right_Limb_2","0_Right_Limb_3"], a:0,b:1,c:2, fram:true},
    {ked:["0_Left_Limb_0","0_Left_Limb_1","0_Left_Limb_2","0_Left_Limb_3"], a:0,b:1,c:2, fram:true},
    {ked:["Spine_4","bone_6","bone_7","bone_8"], lar:true, a:1,b:2,c:3, fram:false},
    {ked:["1_Left_Limb_0","1_Left_Limb_1","1_Left_Limb_2","1_Left_Limb_3"], lar:true, a:1,b:2,c:3, fram:false}],
  trans:{bett:[0.045,0.595,0.460], nos:[0.058,0.640,0.440], nosTopp:[0,0.725,0.450],
    kind:[0.060,0.660,0.400], nacke:[0.055,0.820,0.310], panna:[0.055,0.800,0.340], pannaMitt:[0,0.820,0.355]},
  hals:["bone_23","Head_0","Head_1"], huvud:["Head_1","Head_2"], svans:["1_Right_Limb_0","1_Right_Limb_1"]});
function s3HmModell(p,c){c=c||S3HM; return [-p[2]/(c.d*c.s), p[1]/c.s, c.Z0+(p[0]-c.X0)/(c.d*c.s)];}
function s3HmLokal(q,c){c=c||S3HM; return [c.X0+c.d*c.s*(q[2]-c.Z0), c.s*q[1], -c.d*c.s*q[0]];}
/* Vilken modell en häst ritas med: ponnyer med ponnymodellen när den
   finns i bygget, allt annat med hästmodellen. */
// Jack, egen UBRF-rigg. Modellpunkter från tools/gor-jack.py, inte
// kroppsmått på ponnyn. D-ponnyns befintliga kategoriskala ligger utanpå.
const S3_SADELLAGE=[0.10,1.52,0];
// Träns i jack.glb:s vilokoordinater. Tvärsnitt tagna på spelnätet,
// inte mått på Jacks verkliga utrustning. Samma nät exporteras till Luau.
const JACK_RING=[.105,1.477,1.344], JACK_RADIE=.034;
const S3_TYGEL={sida:.249, ned:.055};
function s3JackTrans(){
  const b=new Bygge(), lader="#68432D", metall="#DCC8A4";
  // Profilens första axel är utåt, den andra tvärs över lädret.
  function band(farg,n,djup,bredd,snitt){
    s3Svep(b,farg,n,4,(t,u)=>{
      const [p,ut,tvars]=snitt(t);
      const a=2*Math.PI*u+Math.PI/4;
      return p.map((v,i)=>v+Math.SQRT2*(djup*Math.cos(a)*ut[i]+bredd*Math.sin(a)*tvars[i]));
    });
  }
  // Nosgrimma runt hela nosryggen och under käken.
  band(lader,16,.005,.017,t=>{
    const a=2*Math.PI*t, x=Math.sin(a), r=Math.cos(a);
    const ut=[x,.57*r,.822*r];
    return [[.111*x,1.614+.109*ut[1],1.323+.109*ut[2]],ut,[0,-.822,.57]];
  });
  // Spegla en sammanhängande rem över mittlinjen. Varje punkt
  // består av läge och ytans riktning på den högra sidan.
  function rem(halva,bredd){
    const rad=halva.concat(halva.slice(0,-1).reverse().map(([x,y,z,a,b,c])=>[-x,y,z,-a,b,c]));
    band(lader,rad.length-1,.005,bredd,t=>{
      const i=Math.round(t*(rad.length-1)), p=rad[i];
      const fran=rad[Math.max(0,i-1)], till=rad[Math.min(i+1,rad.length-1)];
      const [x,y,z]=till.map((v,j)=>v-fran[j]), [a,b,c]=p.slice(3);
      const w=[y*c-z*b,z*a-x*c,x*b-y*a], L=Math.hypot(...w);
      return [p.slice(0,3),[a,b,c],w.map(v=>v/L)];
    });
  }
  const [x,y,z]=JACK_RING;
  // Kindstyckena går från bettring till bettring över nacken.
  rem([[x,y+JACK_RADIE,z,1,0,0],[.103,1.56,1.331,1,0,0],
    [.118,1.612,1.293,1,0,0],[.121,1.67,1.25,1,0,0],
    [.152,1.75,1.18,1,0,0],[.156,1.82,1.14,1,0,0],
    [.149,1.90,1.09,1,0,0],[.123,1.96,1.05,.94,.34,0],
    [.087,2.003,1.02,.71,.71,0],[.048,2.026,1.012,.38,.92,0],
    [0,2.038,1.01,0,1,0]],.011);
  rem([[.123,1.96,1.05,1,0,0],[.131,1.959,1.1,1,0,0],
    [.123,1.958,1.158,.97,0,.24],[.107,1.955,1.209,.87,0,.5],
    [.079,1.952,1.25,.64,0,.77],[.043,1.950,1.272,.36,0,.93],
    [0,1.949,1.28,0,0,1]],.013);
  for(const s of [-1,1]){
    band(metall,14,.004,.004,t=>{
      const a=t*2*Math.PI, h=Math.cos(a), f=Math.sin(a);
      return [[s*x,y+JACK_RADIE*h,z+JACK_RADIE*f],[0,h,f],[-1,0,0]];
    });
    // Främre delen av ringen fäster i modellens mungipa.
    band(metall,1,.006,.006,t=>[[s*(.083+t*(x-.083)),y,z+JACK_RADIE],[0,1,0],[0,0,s]]);
    // Smala beslag runt kindstycket.
    for(const dy of [0,.041]){
      band(metall,2,.003,.014,t=>{
        const h=dy+.006*t;
        return [[s*(.162-.082*h),1.826+h,1.136-.625*h],[s,0,0],[0,-s*.53,-s*.848]];
      });
    }
  }
  return b;
}
// Jack i hästens koordinater (X framåt, Z åt vänster). Form efter
// tvärsnitt i jack.glb. Spelgrafik, inga mått på en verklig sadel.
const S3_JACK_BYGEL={faste:[.178,1.446,.289],fot:[.115,1.045,.394],
  bredd:.072,hojd:.129,fram:.13,under:.004};
function s3JackSadel(){
  const b=new Bygge(), mork="#35231D", lader="#583626", kant="#CFB48A";
  // Svep en rundad läder- eller tygprofil över ryggen. Glesare
  // passform vid manken och avsmalnande bakåt ned på flanken.
  function svep(farg,antal,form){
    const start=b.antal;
    s3Svep(b,farg,antal,12,(t,u)=>{
      const [x,v,radie,bredd,tjock]=form(t);
      const h=2*Math.PI*u;
      const rund=n=>Math.sign(n)*Math.abs(n)**.46;
      const langs=-rund(Math.sin(h)), fram=x+bredd*langs;
      const r=radie+tjock*rund(Math.cos(h))
        +Math.max(0,fram-.18)*.49*Math.pow(Math.max(0,Math.cos(v)),9)
        -Math.max(0,-fram-.08)*.14*Math.sin(v)**2;
      return [fram,1.165+r*Math.cos(v),r*Math.sin(v)];
    });
    // Slut båda ändarna med en egen plan yta. Behåll sömmen i
    // normalerna så att kantbandet är läsbart även från sidan.
    for(const sida of [-1,1]){
      const k=start+(sida===1?antal*13:0);
      const h=b.p.slice(3*k,3*(k+12));
      const mitt=[0,1,2].map(j=>(h[j]+h[j+18])*.5);
      const [,v]=form(sida===1?1:0);
      const n=[0,-sida*Math.sin(v),sida*Math.cos(v)];
      const index=[];
      for(let j=0;j<12;j++){
        const a=j+1, c=(j+1)%12+1;
        index.push(0,sida>0?c:a,sida>0?a:c);
      }
      b.las([...mitt,...h],Array(13).fill(n).flat(),Array(26).fill(0),index,farg);
    }
  }
  // Gjorden följer under buken hela vägen mellan kåporna.
  svep(mork,32,t=>[.185,.74+t*(2*Math.PI-1.48),.347-.01*Math.cos(2*Math.PI*t),.046,.009]);
  const form=(t,rymd,bredd,radie)=>{
    const u=2*t-1;
    return [.023+.03*u*u,rymd*u,radie,bredd-.066*u**10,.013];
  };
  svep(kant,32,t=>form(t,1.703,.332,.355));
  svep("#24574F",32,t=>form(t,1.657,.316,.363));
  // Diagonala sömmar inom kantbandet, i schabrakets egna koordinater.
  for(const s of [-1,1])for(const lut of [-1,1])for(let i=-3;i<=3;i++){
    const u0=Math.max(.31,(-.241+.298-i*.057)/.3);
    const u1=Math.min(.91,(-.058+.298-i*.057)/.3);
    if(u1-u0<.04)continue;
    s3Svep(b,"#38675F",7,4,(t,a)=>{
      const u=u0+t*(u1-u0), v=s*(lut>0?u:1.22-u)*1.657;
      const x=-.298+i*.057+.3*u, fas=2*Math.PI*a;
      const r=.376-.14*Math.max(0,-x-.08)*Math.sin(v)**2+.0015*Math.cos(fas);
      return [x-.0016*s*lut*Math.sin(fas),1.165+r*Math.cos(v),r*Math.sin(v)];
    });
  }
  // Ridytan är skålad. Kåporna följer knät, valven går tvärs över
  // ryggen. Samma färger och nät används av Roblox-klienten.
  svep(lader,24,t=>{
    const u=2*t-1;
    return [.082+.081*u*u,1.34*u,.381,.209-.062*u**6,.018];
  });
  svep(mork,16,t=>[.052,.68*(2*t-1),.403,.179,.015]);
  svep(lader,16,t=>[-.144+.034*(2*t-1)**2,.55*(2*t-1),.411-.03*(2*t-1)**2,.04,.034]);
  svep("#65422E",14,t=>[.243,.47*(2*t-1),.408-.017*(2*t-1)**2,.036,.024]);
  for(const s of [-1,1]){
    // Knästöd. Låt ändarna gå in i kåpan.
    svep("#744B32",12,t=>[.222+.047*t,s*.795+(t-.5)*.88,.397-.022*(2*t-1)**2,.04,.021]);
  }
  return b;
}
const S3HM_JACK=s3HmKonfig({fil:"jack.glb",d:1,s:1,X0:0,Z0:0,
  ben:[
    ...["L","R"].map(s=>({ked:[s+"Shoulder",s+"Carpus",s+"FrontFetlock",s+"FrontHoof"],a:0,b:1,c:2,fram:true})),
    ...["L","R"].map(s=>({ked:[s+"Hip",s+"Stifle",s+"Hock",s+"HindFetlock",s+"HindHoof"],lar:true,a:1,b:2,c:3,fram:false}))],
  hals:["Neck","Poll"],huvud:["Poll","Muzzle"],svans:["Tail","Tip"],
  trans:{bett:[JACK_RING[0],JACK_RING[1],JACK_RING[2]-JACK_RADIE]}});
function s3HmFor(h){
  if(h?.egenModell===S3HM_JACK.fil&&typeof glbLas==="function"&&glbLas(S3HM_JACK.fil))return S3HM_JACK;
  if(h&&h.typ==="ponny"&&typeof glbLas==="function"&&glbLas(S3HM_PONNY.fil))return S3HM_PONNY;
  return S3HM;
}
const S3_HAST_GRUND={hals:0.77, nick:-0.28};   // s3HuvudLokal vid samling 0,4 i halt
const S3_ROT_SANK=0.036;                       // modellens rum: 8 cm i spelet

const s3v=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const s3p=(a,d,l)=>[a[0]+d[0]*l,a[1]+d[1]*l,a[2]+d[2]*l];
function s3Len(a){return Math.hypot(a[0],a[1],a[2]);}
/* Tvåledskedjan i modellens rum: roten P, benlängderna l1 och l2, målet T,
   böjningsriktningen `hint`. Räcker benet inte pekar det rakt mot målet. */
function s3Ik2(P,l1,l2,T,hint){
  const d=s3v(T,P), dist=s3Len(d)||1e-6, n=[d[0]/dist,d[1]/dist,d[2]/dist];
  const dd=Math.min(dist,(l1+l2)*0.999);
  const a=(l1*l1-l2*l2+dd*dd)/(2*dd), h=Math.sqrt(Math.max(0,l1*l1-a*a));
  const k=hint[0]*n[0]+hint[1]*n[1]+hint[2]*n[2];
  let b=[hint[0]-k*n[0],hint[1]-k*n[1],hint[2]-k*n[2]];
  const lb=s3Len(b)||1; b=[b[0]/lb,b[1]/lb,b[2]/lb];
  return {Q:[P[0]+n[0]*a+b[0]*h, P[1]+n[1]*a+b[1]*h, P[2]+n[2]*a+b[2]*h], R:s3p(P,n,dd), nar:dist<=(l1+l2)*0.999};
}
/* Vridning kring modellens X (resning, + lyfter framåt) och Y (gir). */
function s3RotX(v,t){const c=Math.cos(t),s=Math.sin(t);return [v[0],v[1]*c-v[2]*s,v[1]*s+v[2]*c];}
function s3RotY(v,t){const c=Math.cos(t),s=Math.sin(t);return [v[0]*c+v[2]*s,v[1],-v[0]*s+v[2]*c];}

/* Styrningen av skelettet för en häst `o` (glbPose: sikta/flytta), plus
   de mål benen löstes mot — provet läser `mal` och mäter hovarna. */
function s3HastStyr(m,V,o,K,bas,C){
  C=C||S3HM;
  const N=m.nod, sikta={}, flytta={}, behall={}, plan={}, s=C.s, vikt=s3Vikter(o), golv=o.golv||0;
  const tuck=K.luft>0?s3BenPunkter(o,K,bas):null;
  // Golvets normal i Jacks modellrum. Både bogens gung och lutning i
  // kurvan påverkar den. Alla tre axlar har samma skala.
  const upp=C===S3HM_JACK&&!tuck?[-bas[9]/K.M,bas[5]/K.M,bas[1]/K.M]:null;
  const mal=[];
  for(let i=0;i<4;i++){
    const B=C.ben[i], ked=B.ked, bak=!!B.lar;
    const kota=V[ked[B.c]], hc=kota[1];
    /* Bakbenet: låret (höft→knäled) följer, kedjan börjar i knäleden.
       Frambenet: kedjan börjar i bogen. */
    const rot0=V[ked[0]], led1=V[ked[B.a]], led2=V[ked[B.b]];
    let T, glid=0;
    if(tuck){
      /* Språnget: den svepta hästens tuck, flyttad till modellens ben och
         skalad med benlängden. */
      const b=tuck[i];
      const lp=(BEN_L1[i]+BEN_L2[i]), lm=s3Len(s3v(kota,rot0))*s;
      const dk=s3v(b.kota,b.f), r=s3HmLokal(rot0,C);
      T=s3HmModell([r[0]+dk[0]*lm/lp, r[1]+dk[1]*lm/lp, r[2]],C);
    }else{
      let {x,lyft}=s3BenForskjut(o,K,i,vikt);
      /* Vilande bakben: ett i taget, bytt var fjortonde sekund, hoven
         lyft på tån och lite framflyttad. */
      if(o.idle>0&&bak){
        const t=o.idleT||0, halv=S3_VILA_PERIOD/2;
        if(i===2+Math.floor(t/halv)%2){
          // Sätt ner första hoven innan den andra lämnar marken.
          const u=clamp(Math.min(t%halv,halv-t%halv)/S3_VILA_TONA,0,1);
          const vila=o.idle*u*u*(3-2*u);
          lyft+=0.045*vila; x+=0.07*vila;
        }
      }
      const vila=s3HmLokal([kota[0],0,kota[2]],C);
      const kx=vila[0]+x, kz=vila[2];
      const ySula=(golv-bas[13]-bas[1]*kx-bas[9]*kz)/bas[5];
      T=s3HmModell([kx, ySula+lyft+hc*s, kz],C);
      if(upp){
        // Sätt kotan över den önskade markpunkten, inte över den i
        // hästens lutande koordinatsystem. Tona ut när hoven lyfter.
        const w=clamp(1-lyft/.045,0,1), andel=w*w*(3-2*w);
        const normal=s3p([0,1,0],s3v(upp,[0,1,0]),andel);
        const n=s3Len(normal);
        for(let j=0;j<3;j++)T[j]+=hc*(normal[j]/n-(j===1?1:0));
        plan[N[ked[B.c]]]=normal;
      }
      glid=BEN_GLID*x/s;                       // bogen/knäleden glider med
    }
    mal.push(T);
    const l1=s3Len(s3v(led2,led1)), l2=s3Len(s3v(kota,led2));
    /* Modellens ben är nästan raka i vila och räcker inte till stödets
       ändlägen. Den svepta hästen töjer benet; här sjunker i stället
       bogen/höften mot hoven (skulderbladet och bäckenet vrids), högst
       15 cm i Jacks skala, S3_ROT_SANK i äldre modeller [ASSUMPTION]. */
    let rot=[rot0[0],rot0[1],rot0[2]+C.d*glid];
    {
      const P0=bak?s3p(rot,s3v(led1,rot0),1):rot, d=s3v(T,P0), dist=s3Len(d), nar=(l1+l2)*0.995;
      if(C===S3HM_JACK){
        // Tona in skuldrans/höftens förflyttning innan kedjan blir rak.
        // Annars tvärstannar knäleden från en bildruta till nästa.
        // [ASSUMPTION] Övergångsbredd i modellens koordinater.
        const q=dist-nar, band=.025;
        const folj=q<=-band?0:q>=band?q:(q+band)**2/(4*band);
        if(folj>0)rot=s3p(rot,d,Math.min(folj,.15)/dist);
      }else if(dist>nar)rot=s3p(rot,d,Math.min(dist-nar,S3_ROT_SANK)/dist);
    }
    let P;
    if(bak){
      /* Höften följer, och låret riktas mot den förskjutna knäleden. */
      if(rot[1]!==rot0[1]||rot[2]!==rot0[2])flytta[N[ked[0]]]=rot;
      const l0=s3Len(s3v(led1,rot0));
      const mal1=s3p(rot,s3v(led1,rot0),1), d=s3v(mal1,rot), l=s3Len(d)||1;
      P=s3p(rot,d,l0/l);
      sikta[N[ked[0]]]=P;
    }else{
      P=rot;
      if(rot[1]!==rot0[1]||rot[2]!==rot0[2])flytta[N[ked[0]]]=P;
    }
    const ik=s3Ik2(P,l1,l2,T,[0,0,B.fram?C.d:-C.d]);
    sikta[N[ked[B.a]]]=ik.Q; sikta[N[ked[B.b]]]=ik.R;
    behall[N[ked[B.c]]]=1;                   // utgå från hovens vila
  }
  /* Halsen och huvudet: samma vridning från grundläget som s3HuvudLokal.
     Halsens ben vrids som en stel kedja kring sin första led; huvudet
     sedan kring nacken. Resningen är kring modellens X, med tecknet efter
     modellens framåt (C.d). */
  const HL=s3HuvudLokal(o);
  /* Nosar: huvudet sänks långsamt då och då när hon vilar. */
  const nosa=o.idle>0?o.idle*Math.pow(Math.max(0,Math.sin(2*Math.PI*(o.idleT||0)/11)),2):0;
  const dH=-C.d*(HL.halsVin-S3_HAST_GRUND.hals-0.30*nosa), dN=-C.d*(HL.nick-S3_HAST_GRUND.nick-0.15*nosa), g=HL.gir;
  const hl=C.hals.map(n=>V[n]), hv=C.huvud.map(n=>V[n]);
  if(hl.every(Boolean)&&hv.every(Boolean)){
    const p0=hl[0], vr=(v,t)=>s3RotY(s3RotX(v,t),g), ny=hl.map(p=>s3p(p0,vr(s3v(p,p0),dH),1));
    for(let k=0;k<hl.length-1;k++)sikta[N[C.hals[k]]]=ny[k+1];
    const nacke=ny[C.hals.indexOf(C.huvud[0])]||ny[ny.length-1];
    sikta[N[C.huvud[0]]]=s3p(nacke,vr(s3v(hv[1],hv[0]),dN),1);
  }
  /* Svansen svänger med takten, som den svepta (svSv). */
  const t0=V[C.svans[0]], t1=V[C.svans[1]], vrid={};
  if(t0&&t1){
    /* Takten svänger svansen (starkare i galopp, där den också bärs
       högre); vilar hon slår den då och då mot flugorna. */
    const vk=s3Vikter(o), ga=vk.galopp||0;
    let sv=Math.sin((K.fas||0)*Math.PI*2)*(0.09+0.07*ga)*(K.gangart==="halt"?0.2:1);
    if(o.idle>0){const t=o.idleT||0;
      sv+=o.idle*0.45*Math.sin(2*Math.PI*1.7*t)*Math.pow(Math.max(0,Math.sin(2*Math.PI*t/7)),4);}
    const d=s3v(t1,t0), l=s3Len(d);
    sikta[N[C.svans[0]]]=[t1[0]+sv*1.2*l, t1[1]+0.35*ga*l, t1[2]];
    if(C===S3HM_JACK){
      // Taglets tyngd bromsar riktningsbytet. Böj nedre leden i
      // svansrotens rum. Fasförskjutning och utslag är spelvärden
      // [ASSUMPTION]. Ingen bildhistorik, så även omstart fungerar.
      const fas=(K.fas||0)*2*Math.PI;
      const vikt=1-(vk.halt||0);
      const styrka=(.088+.036*ga)*vikt;
      const halv=styrka*(Math.sin(fas-.95)-Math.sin(fas))*.5;
      vrid[N[C.svans[1]]]=[0,0,Math.sin(halv),Math.cos(halv)];
    }
  }
  return {styr:{sikta,flytta,behall,plan,vrid}, mal};
}

/* En pool av instanser per bildruta: samma häst får samma instans nästa
   ruta (ritordningen är densamma), och en häst vars pose inte ändrats
   skinnas inte om. */
const S3_HASTPOOL={};
function s3RitaHastModell(o){
  const C=s3HmFor(o.hast);
  const m=typeof glbLas==="function"&&glbLas(C.fil);
  if(!m||(!m.region&&!m.rgb))return false;
  S3.tex.hastar=S3.tex.hastar||{};
  if(!S3.tex.hastar[C.fil]){
    const c=document.createElement("canvas"); c.width=c.height=4;
    const k=c.getContext("2d"); k.fillStyle=m.rgb?"#FFFFFF":"#CCCCCC"; k.fillRect(0,0,4,4);
    S3.tex.hastar[C.fil]=m.rgb?GL.textur(c,false):GL.bildTextur(m.textur,c,false);
  }
  /* En pool per modell: en instans har en modells buffertar. */
  const pool=S3_HASTPOOL[C.fil]=S3_HASTPOOL[C.fil]||{bild:-1,n:0,lista:[]};
  if(pool.bild!==GL.bildNr){pool.bild=GL.bildNr; pool.n=0;}
  const nr=pool.n++;
  while(pool.lista.length<=nr)pool.lista.push(glbInstans(m));
  const inst=pool.lista[nr];
  const h=o.hast, K=s3HastKropp(o), bas=s3HastBas(o,K), V=glbVila(m);
  const tk=h.tecken||{}, st=tk.strumpor||[], vit="#F4F1EA";
  const farger={pals:h.farg, man:h.man||h.farg, hov:"#3A3430", blas:tk.blas?vit:h.farg};
  for(let i=0;i<4;i++)farger["strumpa"+i]=st[i]?vit:h.farg;
  const S=s3HastStyr(m,V,o,K,bas,C);
  const modell=M4.mul(bas,C.A), opt={tex:S3.tex.hastar[C.fil], farger};
  /* Posen beror bara på styrningen (och den beror på o och golvet). */
  const sig=JSON.stringify([S.styr,farger]);
  if(inst.sig!==sig||!inst.nat){
    glbRita(m,0,null,modell,opt,0,inst,S.styr);
    inst.sig=sig;
    /* Tränsets punkter i den här posen, i hästens rum. */
    const jH=m.leder.indexOf(m.nod[C.huvud[0]]), L=m.ledM[jH], tr={};
    for(const k in C.trans){
      const q=C.trans[k];
      for(const sd of (q[0]?[-1,1]:[1])){
        const x=q[0]*sd, y=q[1], z=q[2];
        tr[k+(q[0]?(sd<0?"V":"H"):"")]=s3HmLokal([L[0]*x+L[4]*y+L[8]*z+L[12], L[1]*x+L[5]*y+L[9]*z+L[13], L[2]*x+L[6]*y+L[10]*z+L[14]],C);
      }
    }
    inst.trans=tr;
    // ledM återanvänds av nästa häst. Behåll den här instansens pose.
    if(C===S3HM_JACK)inst.transMat=L.slice();
    /* Kotornas lägen (hovskägget) i hästens rum. */
    inst.kotor=C.ben.map(B=>{const W=m.varld[m.nod[B.ked[B.c]]]; return s3HmLokal([W[12],W[13],W[14]],C);});
  }else GL.rita(inst.nat,modell,opt);
  S3.hastModell={o, mal:S.mal, inst, modell, fil:C.fil};      // för proven
  const D=S3.del, rita=(nat,mat,ton)=>GL.rita(nat,M4.mul(bas,mat),{ton});
  if(o.skugga)s3Skuggflack(o.x,o.z,1.05*K.M,1-Math.min(K.luft/0.55,1)*0.55);
  const tr=inst.trans;
  if(h.fjader)for(let i=0;i<4;i++){const k=inst.kotor[i];
    rita(D.fjader,M4.translation(k[0],k[1]-0.10,k[2]),st[i]?"#F6F3EA":glMorka(h.man,1.0));}
  if(o.tacke)rita(D.tacke,M4.translation(-0.02,1.18,0),"#FFFFFF");
  if(o.sadel){
    if(C===S3HM_JACK)GL.rita(D.jackSadel,bas,{});
    else{
      rita(D.sadel,M4.translation(...S3_SADELLAGE),"#FFFFFF");
      for(const sd of [-1,1])   // gjorden runt bålen, ner under buken
        rita(D.rem,s3Segment([0.10,1.48,sd*0.17],[0.10,0.86,sd*0.21],1),"#4A3526");
    }
    /* Tränset: nosgrimma, kindstycken, nackstycke och pannband. */
    if(C===S3HM_JACK){
      GL.rita(D.jackTrans,M4.mul(modell,inst.transMat),{});
    }else{
      const R=(a,b,t)=>rita(D.rem,s3Segment(a,b,t||1.5),"#6B4A2E");
      for(const sd of ["V","H"]){
        R(tr["nos"+sd],tr.nosTopp); R(tr["bett"+sd],tr["kind"+sd]); R(tr["kind"+sd],tr["nacke"+sd]);
        R(tr["panna"+sd],tr.pannaMitt);
      }
      R(tr.nackeV,tr.nackeH);
    }
  }
  if(o.ryttare){
    const bett=[(tr.bettV[0]+tr.bettH[0])/2,(tr.bettV[1]+tr.bettH[1])/2,(tr.bettV[2]+tr.bettH[2])/2];
    s3RitaRyttare(bas,{...o,fas:K.fas,gangart:K.gangart,luft:K.luft,u:K.u,bage:K.bage,banlut:o.banlut||0,jackSadel:C===S3HM_JACK,huvudPos:bett,bettV:tr.bettV,bettH:tr.bettH});
  }
  return true;
}

/* ── En häst: rigg, ben, man, svans, sadel, ryttare ───────────── */
function s3RitaHast(o){
  if(s3RitaHastModell(o))return;
  const D=S3.del, gl=GL;
  const h=o.hast;
  const farg=h.farg, man=h.man;
  const K=s3HastKropp(o);
  const M=K.M, gangart=K.gangart, fas=K.fas, luft=K.luft, u=K.u, bage=K.bage;

  /* ── Svängens lutning ─────────────────────────────────────────────
     Kroppen lade sig inte i svängen: positionen böjde av medan hästen
     såg neutral ut, och det är en av de tydligaste sakerna som får en
     ridning att läsa som ett fordon.

     Signalen är centripetalkraften — kurvatur gånger tempo i kvadrat,
     alltså samma storhet som faktiskt drar i en kropp i en böj — inte
     rå knappinput. Låg fart ger då nästan ingen lutning, och trav och
     galopp ger tydlig men kontrollerad. Klampningen finns för att en
     häst inte lägger sig som en motorcykel: fyra grader är mycket på en
     häst, och mer läser som fel. */
  const banLut=o.banlut||0;

  const bas=s3HastBas(o,K);
  const P=(x,y,z)=>[x,y,z];                              // lokala punkter
  const rita=(nat,mat,ton)=>{ gl.rita(nat,M4.mul(bas,mat),{ton}); };
  /* Skuggan läggs en gång för hela ekipaget, som en mjuk fläck under
     buken — inte som en projicerad silhuett per kroppsdel. */
  if(o.skugga)s3Skuggflack(o.x,o.z,1.05*M,1-Math.min(luft/0.55,1)*0.55);

  /* Bålen — en enda svept kropp, redan i hästens egna mått. */
  rita(D.kropp,M4.ny(),farg);
  /* Halsen och huvudet: SAMMA räkning som s3HuvudLokal (kameraprovets
     huvudpunkt läser den funktionen, inte en egen kopia av formeln —
     läktarlärdomen i #114, tillämpad här med flit). */
  const HL=s3HuvudLokal(o);
  const samling=HL.samling, halsL=HL.halsL, halsVin=HL.halsVin,
    halsA=P(HALS_ANKARE[0],HALS_ANKARE[1],HALS_ANKARE[2]),
    halsB=P(HL.halsB[0],HL.halsB[1],HL.halsB[2]), nick=HL.nick;
  /* Halsens gir (böjningen inåt i en sväng) ligger som en vridning kring
     Y i manken, FÖRE halsens resning — så följer hals, man, huvud, träns
     och tygelfäste samma båge och ingenting lossnar från det andra. */
  const girM=M4.rotY(HL.gir), vrid=HL.vrid;
  const halsM=M4.mul(M4.mul(M4.mul(M4.translation(halsA[0],halsA[1],0),girM),M4.rotZ(halsVin)),
    M4.skala(halsL,1,1));
  rita(D.hals,halsM,farg);
  const huvudM=M4.mul(M4.mul(M4.translation(HL.huvud.x,HL.huvud.y,HL.huvud.z),girM),M4.rotZ(nick));
  rita(D.huvud,huvudM,farg);
  for(const s of [-1,1])
    rita(D.ora,M4.mul(M4.mul(huvudM,M4.translation(-0.10,0.10,s*0.085)),
      M4.rotZ(-0.25*s*0+0.15)),glMorka(farg,0.9));
  if(h.tecken&&h.tecken.blas)     // bläsen längs nosryggen
    rita(D.blas,M4.mul(huvudM,M4.translation(0.07,0.105,0)),"#FFFFFF");
  /* Tränset: nosgrimma, kindstycke och pannband i läder. */
  if(o.sadel){
    const HP=(x,y,z)=>{
      const m=M4.mul(huvudM,M4.translation(x,y,z));
      return [m[12],m[13],m[14]];
    };
    for(const s of [-1,1]){
      rita(D.rem,s3Segment(HP(0.04,0.09,s*0.085),HP(0.04,-0.09,s*0.075),1.6),"#6B4A2E");
      rita(D.rem,s3Segment(HP(-0.16,0.11,s*0.09),HP(0.05,0.05,s*0.10),1.5),"#6B4A2E");
    }
    rita(D.rem,s3Segment(HP(0.04,0.10,-0.085),HP(0.04,0.10,0.085),1.5),"#6B4A2E");
    rita(D.rem,s3Segment(HP(-0.17,0.12,-0.09),HP(-0.17,0.12,0.09),1.5),"#6B4A2E");
  }
  /* Manen: en sammanhängande matta som följer halsen. */
  {
    const sv=Math.sin(fas*Math.PI*2)*0.05*(gangart==="halt"?0.2:1);
    const mm=M4.mul(M4.mul(M4.mul(M4.mul(
      M4.translation(halsA[0],halsA[1],0), girM), M4.rotZ(halsVin)),
      M4.rotX(sv)), M4.skala(halsL,1,1));
    rita(D.manunder,mm,glMorka(man,0.72));
    rita(D.manmatta,mm,man);
  }
  /* Pannlugg mellan öronen. */
  for(const d of [-1,0,1]){
    const l0=vrid(Math.cos(nick)*0.10, Math.sin(nick)*0.10+0.05, d*0.045);
    const l1=vrid(Math.cos(nick)*0.10+0.16, Math.sin(nick)*0.10-0.15, d*0.05);
    rita(D.lock,s3Segment([halsB[0]+l0[0],halsB[1]+l0[1],halsB[2]+l0[2]],
      [halsB[0]+l1[0],halsB[1]+l1[1],halsB[2]+l1[2]],0.8),man);
  }
  /* Benen: fram vh/hf, bak vb/hb. Knät viks bakåt fram, framåt bak.
     Punkterna kommer ur s3BenPunkter — hoven står på golvet. */
  const benen=s3BenPunkter(o,K,bas);
  for(let i=0;i<4;i++){
    const {f,kna,kota}=benen[i];
    rita(D.overben,s3Segment(f,kna,1),farg);
    rita(D.skenben,s3Segment(kna,kota,1),glMorka(farg,0.94));
    const tecken=h.tecken||{};
    if(tecken.strumpor&&tecken.strumpor[i])
      rita(D.strumpa,s3Segment([kna[0],kna[1]-0.10,kna[2]],kota,1),"#FFFFFF");
    if(h.fjader)   // hovskägget faller över kotan
      rita(D.fjader,M4.translation(kota[0],kota[1]-0.17,kota[2]),
        tecken.strumpor&&tecken.strumpor[i]?"#F6F3EA":glMorka(man,1.0));
    rita(D.hov,M4.translation(kota[0],kota[1]-HOV_H,kota[2]),"#FFFFFF");
  }
  /* Svansen. */
  const svSv=Math.sin(fas*Math.PI*2)*0.09*(gangart==="halt"?0.2:1);
  const rotA=P(-1.00,1.48,0), rotB=P(-1.13,1.30,svSv*0.12);
  rita(D.svansrot,s3Segment(rotA,rotB,1),farg);          // svansroten bär pälsens färg
  rita(D.svansmassa,M4.mul(M4.translation(rotB[0],rotB[1]+0.02,0),
    M4.rotZ(svSv*0.35)),man);
  /* Täcke, sadel och ryttare. */
  if(o.tacke)rita(D.tacke,M4.translation(-0.02,1.20,0),"#FFFFFF");
  if(o.sadel){
    rita(D.sadel,M4.translation(0.10,1.56,0),"#FFFFFF");
    for(const s of [-1,1])   // gjorden runt bålen
      rita(D.rem,s3Segment(P(0.10,1.52,s*0.16),P(0.10,1.06,s*0.26),1),"#4A3526");
  }
  if(o.ryttare)s3RitaRyttare(bas,{...o,fas,gangart,luft,u,bage,banlut:banLut,huvudPos:huvudB(halsB,nick)});
  function huvudB(hb,n){const v=vrid(Math.cos(n)*0.34, Math.sin(n)*0.34-0.04, 0);
    return [hb[0]+v[0], hb[1]+v[1], hb[2]+v[2]];}
}

/* Mjuk kontaktskugga på marken. Fem ringar av en SKIVA med fallande
   täckning — förut var det tre fyrkanter, och tre staplade rutor på
   marken läser sämre än ingen skugga alls.

   Den innersta ringen låg dessutom på 0,16 × 0,42 = 6,7 % alfa, alltså
   osynlig. Kontaktskuggan är det enskilt starkaste tecknet på att något
   står på marken i stället för att sväva; den ska synas.

   Solens riktning skjuter fläcken något åt sidan, och ringarna glider
   med — så skuggan tänjs åt det håll ljuset faller. */
/* `golv` är den nivå figuren står på (P0 #81). Utan den låg skuggan kvar
   på marken medan spelaren gick uppför läktartrappan — en skugga under
   däcket i stället för under fötterna. Default 0 = marknivå, så alla
   befintliga anrop är oförändrade. */
function s3Skuggflack(x,z,r,styrka,golv){
  const D=S3.del, L=GL.ljus; if(!D.skuggflack||!L)return;
  const sl=Math.hypot(L.sol[0],L.sol[1],L.sol[2])||1;
  const dx=-L.sol[0]/sl*0.45, dz=-L.sol[2]/sl*0.45;
  const gl=GL.gl, a=(L.skuggAlfa===undefined?0.22:L.skuggAlfa)*(styrka===undefined?1:styrka);
  gl.enable(gl.BLEND); gl.depthMask(false);
  /* Ringarna syntes som band: fem skivor med rejäla alfasteg ritar fem
     synliga kanter på marken. Fler ringar med mindre steg gör samma
     avtoning utan att man ser trappan. */
  const ringar=[];
  for(let i=0;i<9;i++){
    const t=i/8;                            // 0 innerst, 1 ytterst
    ringar.push([0.62+t*1.62, 0.30*(1-t)*(1-t)]);
  }
  for(const [k,v] of ringar){
    /* Den yttersta ringen har alfa 0 (t=1) och syns inte — den ritas inte
       (prestanda, 2026-12-06; bilden är densamma). */
    if(!(v>0))continue;
    GL.rita(D.skuggflack,
      M4.mul(M4.translation(x+dx*k*0.4,(golv||0)+0.045,z+dz*k*0.4),
             M4.skala(r*2.3*k,1,r*1.5*k)),
      {platt:true, alfa:a*v, ton:L.skuggFarg||"#000000"});
  }
  gl.depthMask(true); gl.disable(gl.BLEND);
}

/* ── Ryttarens sits och ögonpunkt — EN sanning ─────────────────────
   Bröts ut ur s3RitaRyttare för sadelkameran (G02-E del 1, #150). Allt
   som avgör var ryttarens huvud sitter räknas HÄR, en gång, och läses
   både av den som ritar henne och av den som ställer kameran i hennes
   ögon. Två kopior av den här matematiken hade betytt att bilden och
   ögat kunde glida isär i en trav — samma sorts dubbla sanning som
   #114 kostade oss en gång.

   Ren funktion: samma `o` ger samma svar, utan sidoeffekter. */
function s3Sits(o){
  const a=o.aids||{sits:0.5,tygel:0.3,lattridning:true,diagonal:1};
  /* Lättridning: EN uppresning per hel travcykel (C2). Förut stod
     `sin(4π·fas)` här, och hon reste sig vid BÅDA diagonalparen — två
     gånger per steg, vilket är att studsa, inte att rida lätt.

     Hon reser sig medan det YTTRE frambenet förs fram och sitter ned
     när det sätts i (gangLattridning, samma räkning som Roblox). Vilket
     ben som är det yttre följer varvet; okänt varv behåller vänster.
     Rider hon på FEL diagonal (Q, a.diagonal 0) visas det också: då
     reser hon sig med det inre frambenet, och det är precis vad
     ridläraren ser. Höjden är kanonens LATTRIDNING.hojd_m. */
  const yttre=gangYttreFram(o.varv)||"LF";
  const lattBen=a.diagonal===0?(yttre==="LF"?"RF":"LF"):yttre;
  const vikt=s3Vikter(o);
  const avlastad=a.sits<0||o.luft>0;
  const latt=(vikt.trav||0)>0&&a.lattridning&&!avlastad&&a.sits<0.7
    ? (vikt.trav||0)*LATTRIDNING.hojd_m*gangLattridning(GANGFAS.trav,o.fas||0,lattBen) : 0;
  /* Sitsen: Ctrl djupt ner, Shift lätt sits framåt. Språng = framåt.
     Det här är den PEDAGOGISKA sitsen — den ryttaren väljer — och den
     ändras inte av det som läggs till nedan. */
  let lutning=0.14+0.34*(0.2-clamp(a.sits??.2,-.6,.85));
  if(o.luft>0)lutning=0.55*(o.bage||0)+0.16;

  /* ── Sekundärrörelsen ─────────────────────────────────────────────
     Ovanpå sitsen, aldrig i stället för den: de ofrivilliga rörelser en
     kropp gör när den sitter på en annan kropp som rör sig.

       · RYTMEN — bäckenet följer hästens takt. Skritt gungar långsamt i
         fyrtakt, trav studsar i tvåtakt, galopp vaggar i entakt. Mycket
         små tal: den stora rörelsen i trav är lättridningen ovan, och
         två rytmer som konkurrerar läser som skakning.
       · TRÖGHETEN — accelererar hästen hamnar ryttaren efter och lutar
         bakåt en aning; bromsar hästen kommer hon före. Signalen är den
         utjämnade tempoderivatan från stegaRitt.
       · BALANSEN — i en sväng söker hon sig inåt, men mindre än hästen:
         kroppen ska följa hästen, inte lägga sig som en motorcyklist.
         Därför bara en tredjedel av hästens banlutning.

     Allt är klampat. En ryttare som studsar mer än några centimeter
     eller lutar mer än ett par grader läser som ragdoll, och det är
     precis vad Gate-dokumentet varnar för. */
  const rytm=(vikt.skritt||0)*0.008*Math.sin(4*Math.PI*o.fas)
    +(vikt.trav||0)*0.014*Math.sin(4*Math.PI*o.fas)
    +(vikt.galopp||0)*0.020*Math.sin(2*Math.PI*o.fas);
  /* Tröghet och balans räknas i stegaRitt och läses här — samma tal
     som mätningarna använder. Andra ekipage än ditt får noll: de rids
     av NPC-logik utan tempoderivata. */
  const troghet=(o.jag&&typeof G!=="undefined"&&G.ryttarPitch)||0;
  const balans=(o.jag&&typeof G!=="undefined"&&G.ryttarRoll)||0;

  const lyft=0.6*LATTRIDNING.hojd_m*Math.max(clamp(-(a.sits??.2)/.6,0,1),o.bage||0);
  const satY=1.64+latt+rytm+lyft, satX=0.06+lutning*0.10+latt*.39;
  /* Huvudet blickar dit hästen ska; håret följer med. Huvudet håller
     sig stillare än överkroppen — en ryttare stabiliserar blicken, och
     det är också det som skiljer en ryttare från en säck. */
  const hx=satX+0.04+Math.sin(lutning)*0.50, hy=satY+0.28+Math.cos(lutning)*0.33;
  const huvM=M4.mul(M4.mul(M4.translation(hx,hy,0),
    M4.rotZ(-lutning*0.6-troghet*0.35)), M4.rotX(balans*0.4));
  return {a,latt,lyft,lutning,rytm,troghet,balans,satX,satY,hx,hy,huvM};
}

/* Ögonpunkten i huvudets EGET rum.

   Talen är inte valda, de är AVLÄSTA: `D.huvudR` byggs med två pupiller
   på x 0,072, y 0,002, z ±0,035 (se ryttarnätet ovan). Kameran ställs
   alltså där ryttarens ögon faktiskt är modellerade, mitt emellan dem —
   inte på en uppfunnen ögonhöjd. Ändras huvudnätet ska den här raden
   ändras med det, och `ryttarvytest` mäter att den följer med. */
const RYTTAR_OGA=[0.072,0.002,0];

/* Ögonpunkten i VÄRLDEN för ett ekipage. Returnerar matrisen, så att
   både läge och blickriktning kan läsas ur samma transform. */
function s3OgaMatris(o){
  const K=s3HastKropp(o);
  const bas=s3HastBas(o,K);
  const S=s3Sits({...o,bage:K.bage});
  return M4.mul(M4.mul(bas,S.huvM),
    M4.translation(RYTTAR_OGA[0],RYTTAR_OGA[1],RYTTAR_OGA[2]));
}

/* Manken — där halsen börjar, i hästens eget rum. Stod som ett par
   siffror inne i s3RitaHast tills sadelvyn behövde veta var hästen är i
   bild: `ryttarvytest` mäter att hals och öron LIGGER i synfältet, och
   den mätningen måste läsa samma punkt som renderaren ritar. */
const HALS_ANKARE=[0.84,1.34,0];

/* Mankens världspunkt för ett ekipage. Samma bas som ögat, alltså samma
   bildruta och samma sanning. */
function s3HalsPunkt(o){
  const K=s3HastKropp(o);
  const m=M4.mul(s3HastBas(o,K),
    M4.translation(HALS_ANKARE[0],HALS_ANKARE[1],HALS_ANKARE[2]));
  return {x:m[12], y:m[13], z:m[14]};
}

/* Halsens och huvudets LOKALA geometri — samma räkning som s3RitaHast
   gör för att placera D.hals/D.huvud, bruten ut till en ren funktion så
   att kameraprovet frågar EXAKT samma punkt som ritas, inte en egen
   uppskattning av var huvudet ungefär är.

   Manken (HALS_ANKARE) sitter nästan rakt under och strax framför
   ryttarens öga på nära håll — det är rätt för en KROPPSDEL man sitter
   ovanpå, men fel mätpunkt för "syns hästen i bild": en ryttare tittar
   mot HUVUDET/öronen längre fram, inte ner på sin egen manke. Provet
   ska alltså fråga efter huvudpunkten nedan, inte manken. */
/* HALSEN RÖR SIG MED STEGET OCH MED SVÄNGEN (rörelse-grind 0.4, C2).
   Förut stod hals och huvud blickstilla i varje gångart och hästen
   svängde som en stel bit.

     · NICKEN — skritt nickar två gånger per cykel, lägst strax efter
       varje frambens isättning (LF 0,25 · RF 0,75 i tabellen). Galopp
       gungar en gång per cykel, i takt med bogens rullning. Trav är
       nästan stilla: det är så man känner igen en trav.
     · GIREN — i en sväng ställer hon sig inåt. Signalen är `o.bojning`
       (banans krökning, 1/m, positiv = HÖGER sväng — stegaRitt räknar
       `G.rikt-=omega*dt`), som redan är utjämnad
       i stegaRitt; halsen kan därför inte rycka av ett tangenttryck.
       Tak 0,15 rad: en skolhäst är ställd, inte hopvikt.

   Amplituderna är stiliserade första värden [ANTAGANDE], i samma
   storleksordning som Roblox HastGang; de ska bedömas i rörelse av en
   ridkunnig person. Faserna är tabellens. */
const HALS_GIR_PER_KAPPA=0.5, HALS_GIR_TAK=0.15;
function s3HalsNick(vikt,fas){
  return -(vikt.skritt||0)*0.050*Math.cos(4*Math.PI*(fas-0.31))
    +(vikt.galopp||0)*0.040*Math.cos(2*Math.PI*(fas-0.12))
    +(vikt.trav||0)*0.010*Math.cos(4*Math.PI*(fas-0.46));
}
function s3HuvudLokal(o){
  const samling=o.samling===undefined?0.4:o.samling;
  const luft=o.luft||0;
  const u=luft>0?1-luft/0.55:0;
  const halsL=0.88+0.07*(1-samling);
  const steg=(o.beta||luft>0)?0:s3HalsNick(s3Vikter(o),o.fas||0);
  /* I språnget MOTVERKAR halsen bogens lutning, så att huvudet håller
     sig lugnare än bålen: sänkt i avstampet (bogen är uppe), buren i
     landningen. Termen fanns förut med omvänt tecken, eftersom bålens
     lutning också var omvänd — de vändes tillsammans. */
  const halsVin=o.beta ? -0.72
    : 0.55+0.55*samling+steg-(luft>0?0.25*Math.cos(Math.PI*u):0);
  const gir=o.beta?0:Math.max(-HALS_GIR_TAK,Math.min(HALS_GIR_TAK,
    (o.bojning||0)*HALS_GIR_PER_KAPPA));
  const cg=Math.cos(gir), sg=Math.sin(gir);
  /* M4.rotY(gir) på en lokal vektor — samma vridning som s3RitaHast
     lägger i halsens och huvudets matriser. */
  const vrid=(x,y,z)=>[x*cg+z*sg, y, -x*sg+z*cg];
  const hv=vrid(Math.cos(halsVin)*halsL, Math.sin(halsVin)*halsL, 0);
  const halsB=[HALS_ANKARE[0]+hv[0], HALS_ANKARE[1]+hv[1], hv[2]];
  /* Huvudet tar inte hela nicken: nacken ger efter, så ansiktet håller
     sig stadigare än halsen. */
  const nick=o.beta ? -1.15 : halsVin-0.95-0.25*samling-0.6*steg;
  const nv=vrid(Math.cos(nick)*0.19, Math.sin(nick)*0.19-0.02, 0);
  const huvud={x:halsB[0]+nv[0], y:halsB[1]+nv[1], z:halsB[2]+nv[2]};
  return {samling, halsL, halsVin, halsB, nick, huvud, gir, vrid};
}

/* Huvudets/öronens världspunkt — det ekipaget en ryttare faktiskt
   siktar mot över halsen. Samma bas som ögat och manken. */
function s3HuvudPunkt(o){
  const K=s3HastKropp(o), hl=s3HuvudLokal(o).huvud;
  const m=M4.mul(s3HastBas(o,K), M4.translation(hl.x,hl.y,hl.z));
  return {x:m[12], y:m[13], z:m[14]};
}

/* DITT ekipage som ritfunktionen ser det. En enda beskrivning, byggd ur
   samma speltillstånd som `rita3D` skickar in i `s3RitaHast` samma
   bildruta — kameran och renderaren får aldrig läsa olika hästar. */
function s3MittEkipage(){
  const h=(typeof HORSES!=="undefined")&&HORSES[G.hastId];
  if(!h)return null;
  const faltVikt=G.plats==="stor"?(G.ride?.faltVikt||0):0;
  const sits=G.aids?.sits??.2;
  const aids=faltVikt>0?{...G.aids,sits:sits+(-.6-sits)*faltVikt}
    :G.egenBana?.sits==="light"?{...G.aids,sits:-.6}:G.aids;
  /* Samlingen stod förut bara i ritanropet, inte här: kameran och
     renderaren läste då två olika halsar. Nu finns alla fält som avgör
     var kropp, hals och ryttare är på ETT ställe, och ritanropet i
     rita3D sprider den här beskrivningen. */
  return {hast:h, jag:true, x:G.px, z:G.py, rikt:G.rikt,
    gangart:G.ride?G.ride.gangart:"halt", fas:G.gaitFas, faltVikt,
    /* Bågens FORM räknas i den gamla skalan (0,55 s); dess verkliga
       längd och höjd kommer ur farten och hindret (ridHoppMatt). */
    luft:ridLuftNorm(), hoppLyft:G.hoppLyft||0,
    banlut:G.banLut||0, aids,
    /* Blandningen mellan gångarter och den cykellängd fasen stegas med
       (stegaRitt). Fattningen hålls kvar medan galoppen tonas ut, så
       att benen inte byter sida i övergången. */
    gangVikt:G.visGang?ridVisVikter(G.visGang):undefined, cykel:G.visCykel||0,
    fattning:G.fattning||G.visFattning||null, varv:G.varv||null, bojning:G.kappa||0,
    samling:G.ride?clamp(G.ride.skala.samling*0.6+G.ride.skala.kontakt*0.4,0,1):0.4,
    ...s3Vila()};
}
/* LIV I STILLHET (Tobias 2026-12-06: «mer liv i stillhet»). Står din
   häst still börjar hon efter några sekunder vila som en riktig häst:
   byter vilande bakben, sänker huvudet och nosar, slår med svansen.
   `idle` är 0…1 (tonas in), `idleT` sekunder sedan hon stannade.
   Talen är [antagande], valda för att synas utan att störa. */
const S3_VILA_START=3, S3_VILA_TONA=1.5, S3_VILA_PERIOD=28;
function s3ViloPose(t){
  // Avsluta huvud- och svansrörelsen mjukt före nästa varv.
  t=Math.max(0,t)%S3_VILA_PERIOD;
  const u=clamp(Math.min(t-S3_VILA_START,S3_VILA_PERIOD-t)/S3_VILA_TONA,0,1);
  return {idle:u*u*(3-2*u),idleT:t};
}
function s3Vila(){
  const nu=(typeof G!=="undefined"&&G.t)||0;
  const still=!G.ride||(G.ride.gangart==="halt"&&(G.ride.tempo||0)<0.05);
  if(!still){S3.stillSedan=null;return {idle:0,idleT:0};}
  if(S3.stillSedan==null)S3.stillSedan=nu;
  const t=nu-S3.stillSedan;
  return s3ViloPose(t);
}

/* Din egen ögonpunkt, byggd ur exakt de tillstånd renderaren ritar
   hästen med i samma bildruta. Saknas häst finns ingen sadel att sitta
   i, och då säger funktionen det i stället för att gissa en punkt. */
function s3MinOgonpunkt(){
  const o=s3MittEkipage();
  if(!o)return null;
  const m=s3OgaMatris(o);
  return {x:m[12], y:m[13], z:m[14]};
}

/* Din hästs manke i världen. Ligger nästan rakt under och strax framför
   ryttarens öga på nära håll — rätt punkt för en kollisions-/geometri-
   kontroll, men FEL mätpunkt för "hästen syns i bild": ingen ryttare
   tittar ner på sin egen manke. Behålls som en egen accessor eftersom
   den beskriver en verklig, namngiven kroppsdel — men se
   `s3MinHuvudPunkt` för vad blicken faktiskt siktar mot. */
function s3MinHalsPunkt(){
  const o=s3MittEkipage();
  return o?s3HalsPunkt(o):null;
}

/* Din hästs huvud/öron i världen — mätpunkten för "hästen syns i bild".
   Det är huvudet, inte manken, en ryttare ser över halsen när hon
   tittar framåt. */
function s3MinHuvudPunkt(){
  const o=s3MittEkipage();
  return o?s3HuvudPunkt(o):null;
}

/* ── Ryttaren: sits, lättridning, lätt sits och tyglarna ──────── */
/* ── RYTTAREN SOM RIGGAD MODELL (Tobias 2026-12-06, som standard) ──
   «ryttaren ska vara mer realistisk och mänsklig i stället för klossar»
   — en AI-modell (Tripo, assets/modeller/folk-ryttare.glb) för alla
   personer. Sitsen är spelets egen: samma punkter som klossryttaren
   ritades mellan (höft, knä, häl, axel, armbåge, hand ur s3Sits och
   tygeln) blir mål som modellens ben och armar RIKTAS mot
   (glbPose → sikta). Lättridning, lutning, tröghet och tygeltag följer
   därmed med utan egen animation. Hjälmen sitter alltid på.

   Färgerna: du får karaktärsskaparens kavaj, byxa, hy och hjälm
   (jagFarg), övriga elever normaluppsättningen. Saknas modellen i bygget
   ritas klossryttaren som förut. */
const S3_RYTTARMODELL="folk-ryttare.glb";
function s3RyttarFarger(o){
  const J=(o.jag&&typeof jagFarg==="function")?jagFarg():RYTTARE_NORM;
  return {kavaj:J.kavaj, byxa:J.byxa, hy:J.hy, hjalm:J.hjalm};
}
function s3RitaRyttareModell(bas,o,S){
  const m=typeof glbLas==="function"&&glbLas(S3_RYTTARMODELL);
  if(!m)return false;
  S3.ryttarInst=S3.ryttarInst||new Map();
  const nyckel=o.jag?"jag":((o.hast&&o.hast.namn)||"elev");
  let inst=S3.ryttarInst.get(nyckel);
  if(!inst){inst=glbInstans(m); S3.ryttarInst.set(nyckel,inst);}
  if(!S3.tex.ryttare){
    const c=document.createElement("canvas"); c.width=c.height=4;
    const k=c.getContext("2d"); k.fillStyle="#4A4F57"; k.fillRect(0,0,4,4);
    S3.tex.ryttare=GL.bildTextur(m.textur||"folk-ryttare.jpg",c,false);
  }
  const vila=glbVila(m);
  /* Vilken sida som är modellens vänstra (−z eller +z i sitt rum). */
  const VS=Math.sign(vila.LeftUpLeg[2])||-1;
  const {a,lutning,troghet,balans,satX,satY}=S;
  const sadY=satY-S.latt-S.rytm-S.lyft;
  const N=m.nod, sikta={}, flytta={}, skala={};
  flytta[N.Hips]=[satX+0.03,satY-0.02,0];
  /* Överkroppen: framåt med lutning och tröghet, åt sidan med balansen. */
  const A=lutning+troghet, B=balans;
  const upp=[Math.sin(A),Math.cos(A)*Math.cos(B),Math.cos(A)*Math.sin(B)];
  const pa=(p,d,l)=>[p[0]+d[0]*l,p[1]+d[1]*l,p[2]+d[2]*l];
  const hoft=flytta[N.Hips];
  sikta[N.Spine]=pa(hoft,upp,1); sikta[N.Spine1]=pa(hoft,upp,2); sikta[N.Spine2]=pa(hoft,upp,3);
  sikta[N.Neck]=pa(hoft,[upp[0]+0.05,upp[1],upp[2]],4);
  /* Benen: lår mot knät, vad mot hälen, foten framåt med hälen ner. */
  for(const s of [-1,1]){
    const sida=s===VS?"Left":"Right";
    if(o.jackSadel){
      // Utgå från stigbygeln i sadelns rum. Knäleden öppnar sig när
      // höften lyfts. Benlängderna kommer från ryttarens egen rigg.
      const [x,y,z]=S3_JACK_BYGEL.fot, fot=[x,y,s*z];
      const lar=vila[sida+"UpLeg"], kna=vila[sida+"Leg"];
      const P=s3p(hoft,s3v(lar,vila.Hips),1);
      const led=s3Ik2(P,s3Len(s3v(kna,lar)),s3Len(s3v(vila[sida+"Foot"],kna)),fot,[1,0,s*.69]);
      sikta[N[sida+"UpLeg"]]=led.Q;
      sikta[N[sida+"Leg"]]=fot;
      // Tålederna i folk-ryttare.glb har olika vinkel mot sulan.
      const taLyft=sida==="Left" ? .072 : .016;
      sikta[N[sida+"Foot"]]=[x+.25,y+taLyft,s*(z+.012)];
      continue;
    }
    const kna=[satX+0.268,sadY-0.28,s*0.396];
    const hal=[0.119,kna[1]-0.42,s*0.38];
    sikta[N[sida+"UpLeg"]]=kna; sikta[N[sida+"Leg"]]=hal;
    sikta[N[sida+"Foot"]]=[hal[0]+0.25,hal[1]-0.02,s*0.30];
  }
  /* Armarna: armbågen vid sidan, händerna framför manken på tygeln. */
  const drag=clamp(a.tygel,0,1);
  const hand=[satX+0.44-drag*0.06+(o.bage||0)*0.16,
    sadY+0.06+S.latt*0.18-lutning*0.10, 0];
  for(const s of [-1,1]){
    const sida=s===VS?"Left":"Right";
    const bage=[satX+0.10,(satY+0.44+hand[1])/2+0.05,s*0.19];
    sikta[N[sida+"Arm"]]=bage;
    sikta[N[sida+"ForeArm"]]=[hand[0],hand[1],s*0.10];
    sikta[N[sida+"Hand"]]=[hand[0]+0.3,hand[1]-0.02,s*0.10];
  }
  /* Sadelvyn: ditt eget huvud göms (samma vikt som kameran flyttas med). */
  const huvAlfa=o.jag&&S3.kam&&S3.kam.egetHuvud!==undefined?S3.kam.egetHuvud:1;
  if(huvAlfa<0.5)skala[N.Head]=0.001;
  glbRita(m,0,null,bas,{tex:S3.tex.ryttare, farger:s3RyttarFarger(o)},0,inst,{sikta,flytta,skala});
  /* Tygeln från modellens egna händer till bettet. */
  if(o.huvudPos)for(const s of [-1,1]){
    const p=glbNodLage(m,(s===VS?"Left":"Right")+"Hand"); if(!p)continue;
    const bett=(s>0?o.bettV:o.bettH)||[o.huvudPos[0],o.huvudPos[1],(o.huvudPos[2]||0)+s*0.075];
    // Tygeln löper utanför halsen från handen till respektive bettring.
    const mitt=[(p[0]+bett[0])/2,(p[1]+bett[1])/2-S3_TYGEL.ned*(1-drag),s*S3_TYGEL.sida];
    for(const [a,b] of [[p,mitt],[mitt,bett]])GL.rita(S3.del.rem,M4.mul(bas,s3Segment(a,b,.72)),{ton:"#A88658"});
  }
  for(const s of [-1,1]){
    const p=glbNodLage(m,(s===VS?"Left":"Right")+"Foot"); if(!p)continue;
    if(o.jackSadel){
      const B=S3_JACK_BYGEL, [x,y,z]=B.fot, [fx,fy,fz]=B.faste;
      const golv=y-B.under, mitt=x+B.fram;
      const punkt=(h,d)=>[mitt,golv+h*B.hojd,s*(z+d*B.bredd)];
      const topp=punkt(1,0), inner=punkt(0,-1), ytter=punkt(0,1);
      // Lädret går innanför ryttarens lår, bygeln runt stöveln.
      GL.rita(S3.del.rem,M4.mul(bas,s3Segment([fx,fy,s*fz],topp,.97)),{});
      for(const d of [-1,1]){
        const sida=punkt(.78,d*.92);
        for(const [a,b] of [[topp,sida],[sida,punkt(0,d)]])
          GL.rita(S3.del.bygel,M4.mul(bas,s3Segment(a,b,.8)),{});
      }
      GL.rita(S3.del.bygel,M4.mul(bas,s3Segment(inner,ytter,1.15)),{});
      continue;
    }
    const topp=[p[0]+.064,p[1]+.077,p[2]+s*.04];
    GL.rita(S3.del.rem,M4.mul(bas,s3Segment([.16,sadY-.104,s*.301],topp,1.05)),{ton:"#AB815A"});
    const kant=d=>[topp[0]+.028,p[1]-.065,topp[2]+d*.071];
    for(const [a,b] of [[topp,kant(-1)],[topp,kant(1)],[kant(-1),kant(1)]])
      GL.rita(S3.del.bygel,M4.mul(bas,s3Segment(a,b,1)),{});
  }
  return true;
}

function s3RitaRyttare(bas,o){
  if(s3RitaRyttareModell(bas,o,s3Sits(o)))return;
  /* o.jag sant = du. Övriga elever ritas ur normaluppsättningen. */
  const D=(o.jag&&S3.del.jag&&S3.del.jag.torso)?S3.del.jag:S3.del, gl=GL;
  const rita=(nat,mat,ton,alfa)=>{ gl.rita(nat,M4.mul(bas,mat),
    alfa===undefined?{ton}:{ton,alfa}); };
  const S=s3Sits(o);
  const {a,lutning,troghet,balans,satX,satY,huvM}=S;
  /* Bäckenet bär rytmen och tröghetens halva; överkroppen hela, så att
     kroppen viker sig i midjan i stället för att luta som en stolpe. */
  const bal=M4.mul(M4.mul(M4.translation(satX,satY,0),M4.rotZ(-lutning*0.5-troghet*0.5)),
    M4.rotX(balans*0.5));
  rita(D.bal,bal,"#FFFFFF");
  const torso=M4.mul(M4.mul(M4.translation(satX+0.02,satY+0.28,0),
    M4.rotZ(-lutning-troghet)), M4.rotX(balans));
  rita(D.torso,torso,"#FFFFFF");
  /* Huvudet, håret och hjälmen. Matrisen kommer ur s3Sits — samma
     transform som kameran läser sin ögonpunkt ur.

     SADELVYN (G02-E del 1): ditt eget huvud sitter runt objektivet, och
     ett huvud som ritas ovanpå kameran är bara en vägg av hy och hjälm.
     Det tonas därför ut när kameran går in i sadeln och tonas in igen
     när den lämnar den. `S3.kam.egetHuvud` är kamerans EGEN vikt — samma
     tal som flyttade den — så synligheten kan inte glida ur synk med var
     kameran faktiskt står. Resten av kroppen ritas som förut: armar,
     händer, tyglar, ben och stövlar är vad man SKA se från sadeln.

     Bara ditt eget huvud rörs. Övriga ekipage sitter i sina sadlar, inte
     i din. */
  const huvAlfa=o.jag&&S3.kam&&S3.kam.egetHuvud!==undefined?S3.kam.egetHuvud:1;
  if(huvAlfa>0.004){
    const opak=huvAlfa>=0.999?undefined:huvAlfa;
    rita(D.har,huvM,"#FFFFFF",opak);
    rita(D.huvudR,huvM,"#FFFFFF",opak);
    rita(D.hjalm,M4.mul(huvM,M4.translation(0,0.100,0)),"#FFFFFF",opak);
  }
  /* Benen: låret ner mot stigbygeln, vaden längs hästens sida.

     KNÄ OCH HÄL SITTER I SADELN, inte i sätet (C2). Förut räknades de
     från `satY`, så hela benet åkte upp med lättridningen: stöveln
     lyfte ur stigbygeln varje steg. I verkligheten står hon i
     stigbygeln och öppnar knä- och höftvinkeln — bara höften reser sig.
     Detsamma gäller bäckenets lilla rytm: den är sätets, inte sadelns. */
  const sadY=satY-S.latt-S.rytm-S.lyft;
  for(const s of [-1,1]){
    const hoft=[satX-0.02,satY-0.02,s*0.19];
    const kna=[satX+0.268,sadY-0.28,s*0.396];
    const hal=[0.119,kna[1]-0.42,s*0.38];
    rita(D.lar,s3Segment(hoft,kna,1),"#FFFFFF");
    rita(D.vad,s3Segment(kna,hal,1),"#FFFFFF");
    rita(D.stovel,M4.translation(hal[0]+0.03,hal[1]-0.03,hal[2]),"#FFFFFF");
    // stigbygeln hänger i sadeln, inte i sätet
    rita(S3.del.rem,s3Segment([satX+0.02,sadY-0.06,s*0.26],[hal[0],hal[1]+0.02,hal[2]],1),"#9A9AA0");
  }
  /* Armarna och tyglarna: handen närmare kroppen när du tar tygel.
     Axelleden är vit i nätet och färgas här, så den följer kavajen. */
  const kavajTon=(o.jag&&typeof jagFarg==="function")?jagFarg().kavaj:"#33465F";
  const drag=clamp(a.tygel,0,1);
  const hand=[satX+0.44-drag*0.06+(o.bage||0)*0.16,
    sadY+0.06+S.latt*0.18-lutning*0.10, 0];
  for(const s of [-1,1]){
    const axel=[satX+0.01,satY+0.44,s*0.145];
    const bage=[axel[0]+0.09,(axel[1]+hand[1])/2+0.05,s*0.155];
    rita(S3.del.led,M4.translation(axel[0],axel[1],axel[2]),kavajTon); // axeln
    rita(D.arm,s3Segment(axel,bage,1),"#FFFFFF");
    rita(D.arm,s3Segment(bage,[hand[0],hand[1],s*0.13],1),"#FFFFFF");
    rita(S3.del.hand,M4.translation(hand[0],hand[1]-0.02,s*0.13),"#FFFFFF");
    // tygeln till bettet
    if(o.huvudPos)
      rita(S3.del.rem,s3Segment([hand[0],hand[1],s*0.13],
        [o.huvudPos[0],o.huvudPos[1],(o.huvudPos[2]||0)+s*0.075],1),"#3A2E20");
  }
}

/* Himlen: en ring av band från horisont till zenit, plus ett lock.
   Ritas obelyst, så färgen i banden är gradienten. Centrum flyttas
   med scenen så att kupolen alltid omsluter kameran. */
/* MOLNEN RITAS BARA UTE (miljö-grind 0.12).
   Molnen är ett nät som ritas först, utan djupskrivning, runt kameran.
   Inomhus ritades det också — och syntes då i varje springa mellan vägg
   och tak, och genom allt som inte täckte hela bilden: klotmoln inne i
   ridhuset och i stallgången.

   Himlens GRADIENT (GL.himmel) ritas som förut, också inne: genom ett
   fönster eller en öppen port ska man se himmel. Det är bara
   molngeometrin som hör utomhus till.

   EN funktion för båda ritvägarna (ritten i scen3d.js, till fots i
   varld3d.js), så att villkoret inte kan glida isär mellan dem. */
function s3RitaMoln(k,inne){
  if(inne||!S3.himmel)return false;
  const gl=GL.gl;
  gl.depthMask(false);
  GL.rita(S3.himmel.nat,M4.translation(k.x-S3.himmelC[0],0,k.z-S3.himmelC[1]),{platt:true,baksidor:true});
  gl.depthMask(true);
  return true;
}
function s3Himmel(centrum){
  /* Gradienten och solen ritas av GL.himmel som ett helskärmspass.
     Här byggs bara molnen — klungor av tillplattade klot högt upp. */
  if(S3.himmel)GL.fritt(S3.himmel.nat);
  const himmel=new Bygge();
  const cx0=centrum[0], cz0=centrum[1];
  let fro=91; const rnd=()=>{fro=(fro*16807)%2147483647;return fro/2147483647;};
  for(let i=0;i<14;i++){
    const v=rnd()*Math.PI*2, r=74+rnd()*54, y=26+rnd()*20;
    const mx=cx0+Math.cos(v)*r, mz=cz0+Math.sin(v)*r;
    const st=4.5+rnd()*4.0;
    for(const [ox,oy,oz,rr] of [[-1.25,.10,.2,.80],[-.30,-.30,-.1,1.05],
        [.62,-.05,.15,.92],[1.34,.18,-.2,.70],[.15,.34,.3,.72]]){
      himmel.klot(1,"#FFFFFF",M4.mul(
        M4.translation(mx+ox*st, y+oy*st, mz+oz*st),
        M4.skala(rr*st, rr*st*0.55, rr*st*0.8)),8);
    }
  }
  S3.himmel={nat:GL.nat(himmel)};
  S3.himmelC=centrum;
}

/* ── Anläggningen: byggs om när platsen byter ─────────────────── */
function s3ByggPlats(plats){
  for(const s of S3.statiskt)GL.fritt(s.nat);
  S3.statiskt=[];
  if(S3.ridOppningar){GL.fritt(S3.ridOppningar.nat);S3.ridOppningar=null;}
  S3.ridOrigo=null;
  S3.ridMarkY=0;
  /* RIDA I DET RIKTIGA RIDHUSET (Tobias 2026-12-06: «ja» till att rida i
     samma ridhus som man går i). Ridscenen bygger inte längre en egen hall
     på 30 × 72 m — den bygger gångvärldens ridhus (v3dRidhus, husets
     lokala meter) och ritar det förskjutet med dressyrlayoutens ankare,
     så att ridramens (px, py) med A i (10, 0) hamnar på husets bana.
     Samma ankare som Roblox (Ridhusplats.luau: origo i A). Den gamla
     hallen nedan finns kvar bara som reserv när varld3d.js saknas
     (proven som kör scen3d.js ensam). */
  if(plats==="ridhus"&&typeof v3dRidhus==="function"&&typeof RIDHUSINNE!=="undefined"){
    const R=RIDHUSINNE, D=R.dressyr||R.bana;
    v3dTexturer(); if(!S3.tex.skyltar)s3Texturer();
    const lagg=(bygge,tex)=>S3.statiskt.push({nat:GL.nat(bygge),tex});
    const opp=new Bygge();
    /* Näten får sin gränslåda medan de byggs, så att rita3D kan hoppa
       över dem som ligger helt utanför kamerans synfält (GL.isikte). Det
       ändrar ingenting som syns, men huset är tyngre än den gamla hallen
       och lektion-e2e-test hann inte fram på CI (2026-12-06). */
    const natGL=GL.nat;
    GL.nat=function(b){const n=natGL.call(GL,b); if(n&&b&&b.p)n.box=v3dBox(b); return n;};
    if(typeof V3D!=="undefined")V3D.ridscen=true;
    try{v3dRidhus(lagg,opp);}finally{if(typeof V3D!=="undefined")V3D.ridscen=false; GL.nat=natGL;}
    if(opp.antal)S3.ridOppningar={nat:GL.nat(opp)};
    S3.ridOrigo=[D.x,D.y];
    /* Kameran hålls inne i hallen: hela husets bredd, från södra gaveln
       till norra sargen (entrédelen bortom den är ett eget rum). */
    const B=R.bana;
    S3.rum={x0:-D.x+0.3, x1:R.bredd-D.x-0.3, z0:-D.y+0.1, z1:B.y+B.h-D.y+0.6};
    s3Himmel([10,30]);
    S3.plats=plats;
    S3.vaderNyckel=(G.vader&&G.vader.typ)||"sol";
    if(typeof V3D!=="undefined")V3D.plats=null;
    return;
  }
  /* UTEBANORNA. Ridscenen ute är
     gårdens riktiga värld (v3dGard: staket, skjul, master, träd, hagar),
     förskjuten så att ridramens (0, 0) ligger i sandytans hörn — samma
     läsriktning som ridhuset (x längs kortsidan, y längs långsidan).
     Den generiska banan på 20 × 60 nedan är reserv utan varld3d.js. */
  if((plats==="utebana"||plats==="stor")&&typeof v3dGard==="function"&&typeof UTEBANA!=="undefined"){
    v3dTexturer(); if(!S3.tex.skyltar)s3Texturer();
    const lagg=(bygge,tex)=>S3.statiskt.push({nat:GL.nat(bygge),tex});
    const opp=new Bygge();
    const ute=plats==="stor"?PADDOCK:UTEBANA;
    S3.ridMarkY=v3dGard(lagg,opp,ute);
    if(opp.antal)S3.ridOppningar={nat:GL.nat(opp)};
    S3.ridOrigo=[ute.x,ute.y];
    S3.rum=null;
    s3Himmel([ute.w/2,ute.h/2]);
    S3.plats=plats;
    S3.vaderNyckel=(G.vader&&G.vader.typ)||"sol";
    if(typeof V3D!=="undefined")V3D.plats=null;
    return;
  }
  /* Rummet kameran måste hålla sig inom. Ridhusets golv är 30 × 72 med
     mitten i (10, 30); marginalen håller kameran innanför panelen.
     Utomhus finns inga väggar och boomen får vara fri. */
  S3.rum=plats==="ridhus"?{x0:-4.3,x1:24.3,z0:-5.3,z1:65.3}:null;
  const T=S3.tex, lagg=(bygge,tex)=>S3.statiskt.push({nat:GL.nat(bygge),tex});
  s3Himmel([10,30]);

  if(plats==="ridhus"){
    /* Fotomaterialen från ridhuset man går i (varld3d.js, V3D_FOTO) — bara
       med ?realism=1. Brytaren läses inte här: V3DREAL är varld3d.js egen
       rad, och den här funktionen körs först när alla skript är laddade. */
    const FOTO=(typeof V3DREAL!=="undefined")&&V3DREAL&&(typeof v3dFoto==="function");
    /* Golvet: hallens betong och banans fibersand. */
    /* Texturerade ytor får bära sin egen färg — vertexfärgen vit,
       annars mörkas underlaget två gånger. */
    const golv=new Bygge().yta(30,72,"#FFFFFF",M4.translation(10,0,30),9);
    lagg(golv,T.grus);
    const sand=new Bygge().yta(20,60,"#FFFFFF",M4.translation(10,0.02,30),7);
    if(FOTO)S3.statiskt.push({nat:GL.nat(sand), tex:v3dFoto("ridsand"), varld:V3D_FOTO.ridsand.meter});
    else lagg(sand,T.sand);
    /* Sargen runt banan: vit panel med mörk sockel. */
    const sarg=new Bygge();
    const sargS=FOTO?new Bygge():sarg, sargB=FOTO?new Bygge():sarg;
    const vagg=(x0,z0,x1,z1)=>{
      const dx=x1-x0, dz=z1-z0, len=Math.hypot(dx,dz), vin=Math.atan2(dz,dx);
      const mitt=M4.mul(M4.translation((x0+x1)/2,0,(z0+z1)/2),M4.rotY(-vin));
      sargS.lada(len,0.26,0.14,FOTO?"#FFFFFF":"#2E2E2C",M4.mul(mitt,M4.translation(0,0.13,0)));
      sargB.lada(len,1.10,0.12,FOTO?"#FFFFFF":"#E9E5DC",M4.mul(mitt,M4.translation(0,0.81,0)));
      sarg.lada(len,0.06,0.16,"#CFC8BC",M4.mul(mitt,M4.translation(0,1.38,0)));
    };
    vagg(0,0,20,0); vagg(20,0,20,60); vagg(20,60,0,60); vagg(0,60,0,0);
    if(FOTO){
      S3.statiskt.push({nat:GL.nat(sargS), tex:v3dFoto("sockel"), varld:V3D_FOTO.sockel.meter});
      S3.statiskt.push({nat:GL.nat(sargB), tex:v3dFoto("sarg"), varld:V3D_FOTO.sarg.meter});
    }
    lagg(sarg,null);
    /* Hallens väggar och tak med limträbalkar. */
    const hall=new Bygge();
    const yv=(x,z,w,d,h,f)=>hall.lada(w,h,d,f,M4.translation(x,h/2,z));
    yv(10,-4.5,30,0.3,5.2,"#E9E5DC"); yv(10,64.5,30,0.3,5.2,"#E9E5DC");
    yv(-4.8,30,0.3,72,5.2,"#E9E5DC"); yv(24.8,30,0.3,72,5.2,"#E9E5DC");
    /* Sadeltaket: två fall från takfoten på 5,2 m upp till nocken på
       8,2 m, burna av limträbalkar var sjätte meter. */
    const halvSpann=14.8, resning=3.0;
    const takLen=Math.hypot(halvSpann,resning), takVin=Math.atan2(resning,halvSpann);
    for(const s of [-1,1]){
      const mx=10+s*halvSpann/2, my=5.2+resning/2;
      hall.lada(takLen,0.18,72,"#3A3E44",
        M4.mul(M4.translation(mx,my,30),M4.rotZ(s*takVin)));
    }
    for(let z=-3;z<=63;z+=6){       // limträbalkar och nockås
      hall.lada(29.8,0.24,0.22,"#7A5C3E",M4.translation(10,5.30,z));
      hall.lada(0.20,2.9,0.20,"#7A5C3E",M4.translation(10,6.7,z));
    }
    hall.lada(0.26,0.26,72,"#6B4F35",M4.translation(10,8.18,30));
    for(let z=0;z<=60;z+=7.5){      // lysrörsarmaturer
      hall.lada(1.2,0.10,0.24,"#F6F2E4",M4.translation(5.5,5.25,z));
      hall.lada(1.2,0.10,0.24,"#F6F2E4",M4.translation(14.5,5.25,z));
    }
    lagg(hall,null);
    /* Läktaren i öster med trappstegsbänkar. */
    const lak=new Bygge();
    for(let i=0;i<3;i++){
      lak.lada(1.1,0.45,32,"#FFFFFF",M4.translation(20.9+i*1.05,0.22+i*0.45,30));
      lak.lada(1.0,0.10,32,"#F0EAE0",M4.translation(20.9+i*1.05,0.47+i*0.45,30));
    }
    lak.lada(0.16,1.6,32,"#C8BCA8",M4.translation(24.2,0.8,30));
    lagg(lak,T.tra);
    /* Spegelbandet och sponsorväggen i väster. */
    const panel=new Bygge();
    for(let z=16;z<=44;z+=4.6)
      panel.lada(0.08,1.9,4.2,"#7E858C",M4.translation(-0.30,2.2,z));
    lagg(panel,null);
    S3.skyltNat=(RIDHUSINNE.skyltar||[]).map((s,i)=>{
      const b=new Bygge();
      b.panel(s.b,s.b*0.25,"#FFFFFF",
        M4.mul(M4.translation(-0.34,2.6,s.y),M4.rotY(Math.PI/2)));
      return {nat:GL.nat(b), tex:T.skyltar[i]};
    });
    /* Dressyrbokstäverna på sargen. */
    S3.bokstavNat=DRESSYRBOKSTAVER.map(b=>{
      const bb=new Bygge();
      let mat;
      if(b.x===0)      mat=M4.mul(M4.translation(0.10,0.95,b.y),M4.rotY(Math.PI/2));
      else if(b.x===20)mat=M4.mul(M4.translation(19.90,0.95,b.y),M4.rotY(-Math.PI/2));
      else if(b.y===0) mat=M4.mul(M4.translation(b.x,0.95,0.10),M4.rotY(Math.PI));
      else             mat=M4.translation(b.x,0.95,59.90);
      bb.panel(0.55,0.55,"#FFFFFF",mat);
      return {nat:GL.nat(bb), tex:T.bokstav[b.b]};
    });
  }else{
    /* Utomhus: gräsmark, banunderlag och skogsbryn. */
    const mark=new Bygge().yta(400,400,"#FFFFFF",M4.translation(10,0,30),80);
    lagg(mark,T.gras);
    if(plats==="utebana"){
      const sand=new Bygge().yta(22,62,"#FFFFFF",M4.translation(10,0.03,30),8);
      lagg(sand,T.sand);
      const stak=new Bygge();
      const post=(x,z)=>stak.lada(0.12,1.30,0.12,"#D8CCB8",M4.translation(x,0.65,z));
      for(let z=0;z<=60;z+=4){post(-0.6,z);post(20.6,z);}
      for(let x=0;x<=20;x+=4){post(x,-0.6);post(x,60.6);}
      const regel=(x0,z0,x1,z1,y)=>{
        const dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz),vin=Math.atan2(dz,dx);
        stak.lada(len,0.10,0.05,"#E0D4C0",
          M4.mul(M4.translation((x0+x1)/2,y,(z0+z1)/2),M4.rotY(-vin)));
      };
      for(const y of [0.62,1.16]){
        regel(-0.6,-0.6,20.6,-0.6,y); regel(-0.6,60.6,20.6,60.6,y);
        regel(-0.6,-0.6,-0.6,60.6,y); regel(20.6,-0.6,20.6,60.6,y);
      }
      lagg(stak,T.tra);
      /* Anläggningen i fonden: ridhuset och stallet i falurött. */
      const byggn=new Bygge();
      byggn.lada(26,6.4,66,"#6E1F1D",M4.translation(52,3.2,26));
      byggn.lada(27,0.4,68,"#3A3E44",M4.translation(52,6.6,26));
      byggn.lada(15,3.6,54,"#7C2A24",M4.translation(86,1.8,30));
      byggn.lada(16,0.4,56,"#7E8288",M4.translation(86,3.9,30));
      lagg(byggn,null);
    }else{
      /* Skogsstigen: grusvägen längs spåret. */
      const stig=new Bygge();
      const band=(x0,z0,x1,z1,br)=>{
        const dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz),vin=Math.atan2(dz,dx);
        stig.lada(len+br,0.06,br,"#FFFFFF",
          M4.mul(M4.translation((x0+x1)/2,0.03,(z0+z1)/2),M4.rotY(-vin)));
      };
      band(1.5,1.5,18.5,1.5,3.2); band(18.5,1.5,18.5,58.5,3.2);
      band(18.5,58.5,1.5,58.5,3.2); band(1.5,58.5,1.5,1.5,3.2);
      lagg(stig,T.grus);
    }
    /* Träden. */
    const skog=new Bygge();
    const TF=LOVFARG;
    let fro=7;
    const rnd=()=>{fro=(fro*16807)%2147483647;return fro/2147483647;};
    const trad=(x,z,h,f)=>{
      if(STIL==="kloss")return klossTrad(skog,x,z,h,f,glMorka(f,0.86));
      skog.cyl(0.20,0.13,h*0.42,"#4A3A28",M4.translation(x,0,z),7);
      skog.klot(1,f,M4.mul(M4.translation(x,h*0.62,z),M4.skala(h*0.36,h*0.42,h*0.36)),10);
      skog.klot(1,f,M4.mul(M4.translation(x+h*0.10,h*0.85,z),M4.skala(h*0.24,h*0.26,h*0.24)),9);
    };
    const tat=plats==="stig"?46:22;
    for(let i=0;i<tat;i++){
      const kant=i%4;
      let x,z;
      if(kant===0){x=-4-rnd()*16; z=-10+rnd()*82;}
      else if(kant===1){x=24+rnd()*16; z=-10+rnd()*82;}
      else if(kant===2){x=-14+rnd()*48; z=-6-rnd()*14;}
      else {x=-14+rnd()*48; z=66+rnd()*14;}
      trad(x,z,5+rnd()*4.5,TF[Math.floor(rnd()*TF.length)]);
    }
    lagg(skog,null);
  }
  S3.plats=plats;
  S3.vaderNyckel=(G.vader&&G.vader.typ)||"sol";
  if(typeof V3D!=="undefined")V3D.plats=null;   // gå-lägets nät är frigjorda
}

/* ── Hindren ──────────────────────────────────────────────────── */
function s3RitaHinder(){
  const A=EGEN_TRANING.matt, D=S3.del, bana=aktivBana(), egen=!!G.egenBana;
  for(const h of bana.hinder){
    const riven=G.rivna.has(h.nr), nasta=G.nastaHinder===h.nr;
    /* Påskhoppets hinder är 4 m breda; banbyggarens 3,5 m (ridhusets). */
    const L=egen?A.halvHinder:2.0, dx=Math.cos(h.rot+Math.PI/2)*L, dz=Math.sin(h.rot+Math.PI/2)*L;
    const H=hinderHojd(h);
    const stod=h.typ==="kryss"?Math.max(H+A.stodTillagg,H*2-A.kryssFot+.08):H+A.stodTillagg;
    for(const s of [-1,1]){        // stöden
      const x=h.x+dx*s, z=h.y+dz*s;
      const m=M4.mul(M4.translation(x,(stod)/2,z),M4.skala(1,stod,1));
      GL.rita(egen?D.stodVit:D.stod,m,{});
      GL.skugga(D.stod,m,0);
      if(h.typ==="oxer"){          // oxerns bakre stödpar
        const bx=Math.cos(h.rot)*A.oxerDjup, bz=Math.sin(h.rot)*A.oxerDjup;
        const m2=M4.mul(M4.translation(x+bx,(stod)/2,z+bz),M4.skala(1,stod,1));
        GL.rita(egen?D.stodVit:D.stod,m2,{});
      }
    }
    const bom=(y,farg,fall,y2,forsk)=>{
      const f=forsk||0, fx=Math.cos(h.rot)*f, fz=Math.sin(h.rot)*f;
      const a=[h.x-dx+fx,y,h.y-dz+fz], b=[h.x+dx+fx,y2===undefined?y:y2,h.y+dz+fz];
      const m=fall
        ? s3Segment([a[0],0.06,a[2]+0.35],[b[0],0.06,b[2]+0.42],1)
        : s3Segment(a,b,1);
      GL.rita(D.bom,m,{ton:farg});
      GL.skugga(D.bom,m,0);
    };
    const gul=nasta?"#E7C86B":(egen?"#3E7FB8":"#D6AE3C");
    if(riven)bom(0.06,"#7A5A50",true);
    else if(h.typ==="kryss"){      // två korslagda bommar, mitten på höjden
      bom(A.kryssFot,gul,false,H*2-A.kryssFot); bom(H*2-A.kryssFot,"#E6E4DE",false,A.kryssFot);
    }else{
      bom(H,gul);
      bom(H*A.undre,"#E6E4DE");
      if(h.typ==="oxer")bom(H*A.bakre,gul,false,undefined,A.oxerDjup);
    }
  }
  /* Banbyggarens markbommar och koner — bara bild, ingen bedömning. */
  if(egen)for(const d of (G.egenBana.delar||[])){
    if(d.typ==="kon"){
      const m=M4.translation(d.x,0,d.y);
      GL.rita(D.kon,m,{}); GL.skugga(D.kon,m,0);
    }else if(d.typ==="bom"){
      const ex=Math.cos(d.rot+Math.PI/2)*A.halvBom, ez=Math.sin(d.rot+Math.PI/2)*A.halvBom;
      const m=s3Segment([d.x-ex,A.mark,d.y-ez],[d.x+ex,A.mark,d.y+ez],1);
      GL.rita(D.bom,m,{ton:"#3E7FB8"}); GL.skugga(D.bom,m,0);
    }
  }
}

/* ── P3: RIDHUSETS HINDER OCH LEKTIONENS VÄGVISNING ────────────────
   Hindren är ridhusets BEFINTLIGA, ur den delade källan (src/site.js
   RIDHUSINNE.hinder — samma lista som Roblox bygger i Anlaggningen och som
   gå-lägets ridhus ritar): vita stöd, bommar i blå-vitt eller röd-vitt,
   och bommen på marken (h 0) som markbomslektionen rider över. Ridbanans
   koordinater är banans, så x och y läses rakt.

   Vägvisningen är samma streck som Roblox VoltLektionController ritar,
   räknade i src/lektioner/guide.js ur lektionens egen `referens`. Samma
   färg (77,174,142); delmålet starkt, resten svagt. */
function s3RitaLektion(){
  const D=S3.del;
  const lista=(typeof RIDHUSINNE!=="undefined"&&RIDHUSINNE.hinder)||[];
  for(const hi of lista){
    const fa=hi.farg==="rod"?"#B0332E":"#3E7FB8";
    for(const s of [-1,1]){
      const m=M4.mul(M4.translation(hi.x+s*hi.b/2,0.64,hi.y),M4.skala(1,1.28,1));
      GL.rita(D.stodVit,m,{ton:"#EFEAE0"});
      GL.skugga(D.stodVit,m,0);
    }
    const y=hi.h>0.02?hi.h:0.055, n=6;
    for(let i=0;i<n;i++){
      const x0=hi.x-hi.b/2+hi.b/n*i;
      const m=s3Segment([x0,y,hi.y],[x0+hi.b/n,y,hi.y],1);
      GL.rita(D.bom,m,{ton:i%2?fa:"#F2EDE2"});
      GL.skugga(D.bom,m,0);
    }
  }
  if(typeof LektionGuide==="undefined")return;
  for(const st of LektionGuide.aktuella()){
    const x=LektionGuide.X(st.u), z=LektionGuide.Y(st.v);
    const dx=-st.du, dz=st.dv, L=st.half*2, B=st.bredd;
    const m=new Float32Array([dz*B,0,-dx*B,0, 0,1,0,0, dx*L,0,dz*L,0, x,0.035,z,1]);
    GL.rita(D.streck,m,{ton:"#4DAE8E",platt:true,alfa:st.ring?0.5:(st.stark?0.75:0.22)});
  }
}

/* ── Kameran under ritten: SADELN ÄR STANDARD ─────────────────────
   G02-E del 1 (#150), Tobias produktbeslut 2026-09-08.

   Före det här satt ridkameran på en bom 3,8–5,1 m BAKOM hästen. Det är
   en tredjepersonskamera: man ser sig själv rida. Beslutet är att
   standardvyn ska vara RYTTARENS — vyn från sadeln, med hästens hals och
   öron och vägen framåt.

   Kameran har därför två färdiga mål varje bildruta:

     A. SADELN — ögonpunkten hämtas ur riggens egen ryttare via
        `s3MinOgonpunkt()`, alltså ur exakt samma sits- och huvudmatris
        som `s3RitaRyttare` ritar henne med. Ingen uppfunnen ögonhöjd och
        inga anläggningskoordinater: flyttas ryttaren i modellen flyttas
        kameran med, för det är samma matris.
     B. BOMMEN — den gamla utifrånvyn, oförändrad, numera lånad ut som
        feedbackvinkel.

   `Kameralage` ger vikten mellan dem. Vikt 0 är sadeln, vikt 1 är
   vinkeln, och renderaren interpolerar. En halv vikt är alltså en kamera
   på väg — inte ett tredje specialfall som kan gå sönder för sig.

   INGEN SKAKNING. Roblox-sidans kamerakommentar säger det redan och det
   gäller dubbelt här: skakning läser som skada, inte som fart, och gör
   folk åksjuka i förstapersonsnära vinklar. Sadelvyn LÄGGER därför inte
   till någon rörelse. Den DÄMPAR den rörelse riggen redan har: taktens
   studs och lättridningens lyft mjukas hårt i höjdled och klampas mot
   huvudets faktiska läge, medan sidled sitter nästan stelt — man ska
   sitta i sadeln, inte sväva bredvid den. */

/* Bomkamerans lägen per gångart.

   TALEN ÄR OFÖRÄNDRADE. BETYDELSEN ÄR DET INTE (G02-E del 1). Fram till
   #150 beskrev tabellen ridningens standardvy. Det gör den inte längre —
   standarden är sadeln. Tabellen beskriver nu den UTIFRÅNVY som lånas ut
   som feedbackvinkel `utifran`, och de andra vinklarna skalar den.

   Att talen står kvar orörda är avsiktligt: gångartens andning är ett
   trimmat Gate 01-uttryck, och `RidKanon.KAMERA` samt paritetsspecen
   mäter kvoterna mellan dem. Meningsändringen är skriven i
   tools/exportera-ridkanon.mjs och i roblox/tests/paritet.spec.luau, så
   att ingen läser tabellen som "så här ser ridningen ut" igen. */
const KAM_GANG={
  halt  :{bak:3.78, hojd:1.88, fov:0.000},
  skritt:{bak:4.05, hojd:1.95, fov:0.000},
  trav  :{bak:4.59, hojd:2.10, fov:0.017},
  galopp:{bak:5.13, hojd:2.25, fov:0.070},
};

/* Sadelvyns egna konstanter. DERIVED — spelkänsla, inte UBRF-fakta, och
   alltså Tobias sak att döma i den riktiga webbläsaren.

   TRE AV DEM BÄR PARITETEN och står därför som enhetslösa tal eller
   kvoter, inte som meter: sekunder är sekunder på båda ytorna, och en
   kvot är en kvot. Roblox `Config.SADELKAMERA` bär EXAKT samma tal, och
   `camera.spec` mäter att de inte glidit isär. Det som INTE kan vara
   lika är längder — webben räknar i meter, Roblox i studs — och de
   räknas därför ur ytans egna bomvärden i stället för att kopieras. */
const KAM_SADEL={
  YAW_TAU  :0.10,   // s — blicken hinner ifatt hästens kurs; kortare än bommens
  TAU_XZ   :0.05,   // s — ögat sitter nästan stelt i sadeln i sidled
  TAU_Y    :0.30,   // s — taktens studs dämpas hårt i höjdled
  FOV_KVOT :1.128,  // × bomkamerans synfält: hals, öron OCH väg ska rymmas
  NED_KVOT :0.0607, // fall delat med siktavstånd = 3,5° under horisonten
  TAK_Y    :0.11,   // m — ögat får aldrig glida längre än så från huvudet
  BLICK_KVOT:5.38,  // × bommens siktavstånd (2,6 m) = 14,0 m
};
/* Längderna och synfältet HÄRLEDS ur bomkamerans egna tal, precis som
   Roblox härleder sina ur sina. Det är hela paritetstricket: kvoterna är
   lika, alltså blir synfältet och blickens vinkel lika, medan meter
   förblir meter och studs förblir studs. */
KAM_SADEL.BLICK=2.6*KAM_SADEL.BLICK_KVOT;              // 14,0 m
KAM_SADEL.FALL =KAM_SADEL.BLICK*KAM_SADEL.NED_KVOT;    // 0,85 m
KAM_SADEL.FOV  =1.02*KAM_SADEL.FOV_KVOT;               // 1,15 rad ≈ 66°
const KAM_BOM_YAW_TAU=0.16;

function s3Kamera(dt){
  const k=S3.kam;

  /* ── KAMERALÄGET (G02-E del 1) ────────────────────────────────────
     Stegas HÄR för att drivas av samma dt som resten av kameran och
     aldrig av väggklockan — det är vad som gör återgången deterministisk.
     Saknas modulen är vikten noll, alltså sadeln, vilket är rätt sorts
     degradering: standardvyn ska inte kunna gå förlorad. */
  const KL=(typeof Kameralage!=="undefined")
    ? Kameralage.stega(Kameralage.ritten,dt)
    : {lage:"ryttare",vald:"sadel",id:null,vikt:0,fbVikt:0,yaw:0,bak:1,hojd:1,fov:1,blick:1};

  /* ── Kamerans egen kurs ───────────────────────────────────────────
     Kameran satt fastsvetsad i hästens kurs: varje styrutslag vred hela
     bilden i samma bildruta som hästen vred sig, vilket läser som att
     man styr en kamera snarare än rider framåt. Nu har den en EGEN kurs
     som följer hästens med kort fördröjning — hästen svänger först,
     bilden hinner ifatt.

     I sadeln är fördröjningen KORTARE. Där är man ryttaren, inte en
     kamera bakom henne, och en ryttare vrider huvudet in i svängen
     tidigare än en släpande bom gör. Konstanten glider med vikten, så
     att det bara finns EN kurs att hålla reda på.

     Skillnaden räknas den korta vägen runt cirkeln, annars snurrar
     kameran ett helt varv när kursen passerar noll. */
  const w=Math.max(0,Math.min(1,KL.vikt||0));
  const yawTau=KAM_SADEL.YAW_TAU+(KAM_BOM_YAW_TAU-KAM_SADEL.YAW_TAU)*w;
  if(k.yaw===undefined)k.yaw=G.rikt;
  {let d=G.rikt-k.yaw;
   while(d>Math.PI)d-=2*Math.PI; while(d<-Math.PI)d+=2*Math.PI;
   k.yaw+=d*(1-Math.exp(-dt/yawTau));}

  /* Boomen ligger bakom kamerans kurs; blicken siktar i hästens
     FÄRDRIKTNING, så att vägen framåt är läsbar även mitt i en sväng.
     Feedbackvinkeln vrider BOOMEN, inte hästens kurs — därför fortsätter
     styrningen läsa exakt samma riktning som förut. */
  /* RYTTARENS BLICK (#399): höger musdrag eller ett finger på fri yta
     vrider BILDEN, aldrig hästen. Den läggs på kamerakursen efter
     utjämningen, som Roblox `lookYaw`, och ligger kvar där spelaren
     lämnade den tills ritten är slut. Styrningen läser G.rikt och rörs
     inte. */
  const bY=k.blickYaw||0, bP=k.blickPitch||0;
  const kurs=k.yaw+bY;
  /* SIDOVYN VID SARGEN (#399): från fel sida står kameran mot väggen och
     ser bara en bit av hästen. Kameran väljer därför den sida där bommen
     ryms, med marginal så att den inte pendlar, och byter mjukt — den
     glider runt bakom hästen i stället för att hoppa. Tecknet gäller alla
     vinklar med yaw ≠ 0, så följvyn hamnar också på den öppna sidan. */
  if(k.sida===undefined)k.sida=1;
  if(k.sidaMal===undefined)k.sidaMal=1;
  if(Math.abs(KL.yaw)>0.05&&S3.rum){
    const Rm=S3.rum, L=(KAM_GANG.skritt.bak)*(KL.bak||1);
    const ledigt=t=>{
      const a=kurs+KL.yaw*t;
      for(let f=1;f>0.15;f-=0.1){
        const px=G.px-Math.cos(a)*L*f, pz=G.py-Math.sin(a)*L*f;
        if(px>=Rm.x0&&px<=Rm.x1&&pz>=Rm.z0&&pz<=Rm.z1)return f;
      }
      return 0;
    };
    const nu=ledigt(k.sidaMal), annan=ledigt(-k.sidaMal);
    if(annan>nu+0.25)k.sidaMal=-k.sidaMal;
  }
  k.sida+=(k.sidaMal-k.sida)*(1-Math.exp(-dt/0.35));
  const yawEff=KL.yaw*k.sida;
  const bakat=[Math.cos(kurs+yawEff),0,Math.sin(kurs+yawEff)];
  /* Bommen siktar i hästens färdriktning — vriden med blicken, så att
     musdraget också flyttar vad bommen tittar på. */
  const fram=[Math.cos(G.rikt+bY),0,Math.sin(G.rikt+bY)];
  /* Sadelns blick följer kamerakursen, inte hästens ögonblickskurs: det
     är den som är stabiliserad, och en blick som rycker per styrutslag
     är precis vad man inte ska ha nära förstaperson. */
  const blickFram=[Math.cos(kurs),0,Math.sin(kurs)];

  /* ── MÅL B: BOMMEN — KAMERAN ANDAS MED GÅNGARTEN (G02-A.1 P6) ─────
     Boomen låg fast på 4,05 m i alla gångarter. Galoppen såg därför ut
     precis som skritten, bara snabbare — och den enda signalen om att
     hästen går fortare var att marken rullade förbi.

     Roblox har haft skillnaden hela tiden: Gaits.camera bär avstånd,
     höjd och fov-tillägg per gångart. Talen här är DERAS förhållanden,
     förankrade i webbens nuvarande skrittvärden — 15 studs blir 4,05 m,
     och de övriga följer samma kvoter (14/15, 17/15, 19/15 för
     avståndet; 5,0/5,2, 5,6/5,2, 6,0/5,2 för höjden). Fov-tilläggen är
     Roblox grader omräknade till radianer.

     Absoluta kameratal behöver inte vara lika på de två ytorna —
     rendering får vara plattformsspecifik — men FÖRHÅLLANDET ska vara
     det, för det är förhållandet man känner.

     Bommen räknas VARJE bildruta, även när den inte syns. Annars hade
     dess utjämnade längd stått och ruttnat på ett gammalt värde och
     hoppat till fram första gången en feedbackvinkel begärdes. */
  const KG=KAM_GANG[(G.ride&&G.ride.gangart)||"halt"]||KAM_GANG.skritt;
  /* Feedbackvinkeln SKALAR bomkamerans tal i stället för att sätta egna.
     Gångartens andning finns alltså kvar även i feedbackvyn — och en
     vinkel kan aldrig råka nollställa den. */
  const bomHojd=(G.luft>0?2.30:KG.hojd)*KL.hojd;
  let bakMal=(G.luft>0?5.0:KG.bak)*KL.bak;

  /* Boomen kortas tills kameran ligger innanför rummets väggar. Utan
     det går kameran rakt genom sargen så fort man rider i ett hörn —
     och man rider i hörnen hela tiden, eftersom fyrkantspåret går där.
     Att korta boomen i stället för att flytta kameran i sidled håller
     hästen kvar mitt i bilden. */
  const R=S3.rum;
  /* Kameran väjer för väggar OCH för andra ekipage. Utan hästarna kunde
     boompunkten hamna närmare en NPC än ryttaren själv, och då fyllde ett
     annat hästhuvud hela skärmen. */
  const fritt=(px,pz)=>{
    if(R&&(px<R.x0||px>R.x1||pz<R.z0||pz>R.z1))return false;
    for(const n of (G.npcs||[]))
      if(Math.hypot(px-n.x,pz-n.y)<1.9)return false;
    return true;
  };
  for(let i=0;i<10&&bakMal>1.35;i++){
    if(fritt(G.px-bakat[0]*bakMal, G.py-bakat[2]*bakMal))break;
    bakMal*=0.82;
  }
  /* Boomlängden mjukas i stället för att hoppa. Söksteget ovan ger
     diskreta längder — 4,05, 3,32, 2,72 — och utan utjämningen syntes
     varje steg som ett ryck när man red längs sargen. Den drar in sig
     snabbare än den åker ut, så att kameran aldrig hinner fastna i en
     vägg men lugnt återtar sitt läge när det är fritt igen. */
  if(k.bak===undefined)k.bak=bakMal;
  k.bak+=(bakMal-k.bak)*(1-Math.exp(-dt/(bakMal<k.bak?0.10:0.42)));

  const bomX=G.px-bakat[0]*k.bak, bomZ=G.py-bakat[2]*k.bak;
  const bomTx=G.px+fram[0]*2.6*KL.blick;
  const bomTy=1.58+(G.luft>0?0.6:0)+bP;
  const bomTz=G.py+fram[2]*2.6*KL.blick;
  const bomFov=(1.02+KG.fov)*KL.fov;

  /* ── MÅL A: SADELN ────────────────────────────────────────────────
     Ögonpunkten kommer ur riggen. Finns ingen häst finns ingen sadel att
     sitta i — då faller kameran tillbaka på bommen i stället för att
     gissa fram en punkt i luften. Rätt sorts degradering: hellre den
     gamla kända vyn än en påhittad. */
  const oga=s3MinOgonpunkt();
  /* Ingen sadel ⇒ full bomvikt, oavsett vad läget säger. */
  const vb=oga?w:1;

  let malX,malY,malZ,malTx,malTy,malTz,malFov,tauXZ,tauY;
  if(oga){
    /* Blicken siktar framåt och något nedåt, så att både hästens hals
       och vägen framför henne ligger i bild. Fallet är litet — en
       ryttare tittar dit hon ska, inte ner i manen. */
    const sadTx=oga.x+blickFram[0]*KAM_SADEL.BLICK;
    const sadTy=oga.y-KAM_SADEL.FALL+bP*KAM_SADEL.BLICK/2.6;
    const sadTz=oga.z+blickFram[2]*KAM_SADEL.BLICK;
    malX =oga.x+(bomX -oga.x)*vb;
    malY =oga.y+(bomHojd-oga.y)*vb;
    malZ =oga.z+(bomZ -oga.z)*vb;
    malTx=sadTx+(bomTx-sadTx)*vb;
    malTy=sadTy+(bomTy-sadTy)*vb;
    malTz=sadTz+(bomTz-sadTz)*vb;
    malFov=KAM_SADEL.FOV+(bomFov-KAM_SADEL.FOV)*vb;
    tauXZ=KAM_SADEL.TAU_XZ+(0.13-KAM_SADEL.TAU_XZ)*vb;
    tauY =KAM_SADEL.TAU_Y +(0.13-KAM_SADEL.TAU_Y )*vb;
  }else{
    malX=bomX; malY=bomHojd; malZ=bomZ;
    malTx=bomTx; malTy=bomTy; malTz=bomTz;
    malFov=bomFov; tauXZ=0.13; tauY=0.13;
  }

  if(!k.satt){k.x=malX;k.y=malY;k.z=malZ;k.tx=malTx;k.ty=malTy;k.tz=malTz;k.satt=true;}

  /* Position och blickpunkt har SEPARATA svar. Blicken är snabbare än
     kroppen: den ska ligga stadigt på vägen framåt medan kameran själv
     glider mjukare. Med en gemensam faktor blev det antingen en slängig
     blick eller en trög kamera.

     Höjden har ett EGET svar, och det är sadelvyns hela dämpning: i
     trav lyfter lättridningen huvudet 8,5 cm två gånger per steg, och
     den rörelsen ska kännas i bilden utan att bli en studsmatta. */
  const fXZ=1-Math.exp(-dt/tauXZ);
  const fY=1-Math.exp(-dt/tauY);
  const fBlick=1-Math.exp(-dt/0.09);
  k.x+=(malX-k.x)*fXZ; k.z+=(malZ-k.z)*fXZ;
  k.y+=(malY-k.y)*fY;
  /* Dämpningen får inte bli en gummisnodd: ögat ska aldrig hamna längre
     från huvudets faktiska höjd än takvärdet. Taket lyfts med vikten,
     för bomkameran har ingen sådan koppling. */
  {const tak=KAM_SADEL.TAK_Y+vb*3.0;
   k.y=Math.max(malY-tak,Math.min(malY+tak,k.y));}
  /* Mjukningen kan glida ut genom en vägg i en sväng även när målet
     ligger innanför. Ett hårt tak efteråt, så att det aldrig händer. */
  if(R){
    k.x=Math.max(R.x0,Math.min(R.x1,k.x));
    k.z=Math.max(R.z0,Math.min(R.z1,k.z));
  }
  k.tx+=(malTx-k.tx)*fBlick;
  k.ty+=(malTy-k.ty)*fBlick;
  k.tz+=(malTz-k.tz)*fBlick;
  /* Synfältet mjukas för sig, och HÄR — det är kameratillstånd, inte
     rendering. Första försöket låg i ritfunktionen, och då fanns fov
     inte alls när kameran stegades utan att ritas. Ett hopp i synfältet
     vid ett gångartsbyte läser dessutom som en zoom, inte som fart. */
  if(k.fov===undefined)k.fov=malFov;
  k.fov+=(malFov-k.fov)*(1-Math.exp(-dt/0.45));

  /* ── Vad renderaren behöver veta om läget ─────────────────────────
     `egetHuvud` är alfan på ditt eget huvud, hår och hjälm. I sadeln
     sitter de runt objektivet och ska bort; på bommen ska de tillbaka.
     Att tona i stället för att slå av/på gör att bytet inte poppar mitt
     i en övergång. Fälten sparas på kameran och inte på en egen
     modul, för de ÄR kamerans läge — en andra sanning om samma sak är
     precis det #114 kostade oss. */
  k.vikt=vb;
  /* `lage` som förut: "ryttare" i sadeln, "feedback" medan en vinkel är
     utlånad — och det valda läget (följ/sido) när spelaren valt en bom. */
  k.lage=(KL.fbVikt||0)>=0.5?"feedback":(vb<0.5?"ryttare":(KL.vald&&KL.vald!=="sadel"?KL.vald:"feedback"));
  k.vald=KL.vald||"sadel";
  k.vinkel=KL.id||null;
  k.oga=oga;
  {const p=Math.max(0,Math.min(1,(vb-0.30)/0.40));
   k.egetHuvud=p*p*(3-2*p);}
  return k;
}

/* Nollställ ridkameran HÅRT (G02-E del 1, #150).

   Ett anrop, en sanning, för alla de tillfällen där bilden ändå byts ut
   eller täcks: scenbyte, avsittning, overlay och lektionsstart. Två
   saker händer, och båda måste hända ihop:

     · kameraläget släpps utan uttoning, så att ingen begäran kan ligga
       kvar och tändas i nästa scen,
     · kameran SNAPPAR i stället för att flyga, av samma skäl som
       `kameraNollstall()` i src/world.js snappar vandringskameran —
       en halv sekunds flygning genom väggar efter ett scenbyte.

   Returnerar om en feedbackvy faktiskt var uppe, så att tester kan mäta
   att avbrottet gjorde något. */
function ridKameraNollstall(orsak){
  /* #399: VALET AV VY HÖR TILL RITTEN. Bara en overlay (karta, menyer,
     kort) mitt i ritten behåller valet och släpper feedbackvinkeln.
     Allt annat avslutar eller börjar om ritten — ny uppsittning
     (lektionsstart), scenbyte, återgång till menyn — och börjar i
     sadeln. */
  const ny=orsak!=="overlay";
  const KLm=typeof Kameralage!=="undefined"?Kameralage:null;
  const varAktiv=KLm?KLm.aktiv(KLm.ritten):false;
  if(KLm){ if(ny)KLm.avslutaRitt(KLm.ritten,orsak); else KLm.nollstall(KLm.ritten,orsak||"nollstall"); }
  const brots=varAktiv;
  if(S3&&S3.kam){
    S3.kam.satt=false;
    S3.kam.vinkel=null;
    if(ny){
      S3.kam.vikt=0; S3.kam.lage="ryttare"; S3.kam.egetHuvud=0; S3.kam.vald="sadel";
      S3.kam.blickYaw=0; S3.kam.blickPitch=0; S3.kam.sida=1; S3.kam.sidaMal=1;
    }else if(KLm){
      /* Feedbacken är borta NU — kameran står på det valda direkt. */
      const L=KLm.las(KLm.ritten);
      S3.kam.vikt=L.vikt; S3.kam.lage=L.lage; S3.kam.vald=L.vald;
    }
  }
  ridBlickSlapp();
  return brots;
}

/* ── VAL AV VY OCH BLICK UNDER RITTEN (#399) ─────────────────────
   K eller kameraknappen stegar sadel → följ → sido → sadel. Höger musdrag
   och ett finger på fri yta vrider blicken. Klick på gränssnittet når
   aldrig hit: lyssnarna sitter på 3D-duken, inte på dokumentet. */
function ridVyNasta(){
  if(typeof Kameralage==="undefined")return null;
  if(!(G.vy==="3d"&&typeof iSadeln==="function"&&iSadeln()))return null;
  const id=Kameralage.nastaVy(Kameralage.ritten);
  if(typeof ridVyEtikett==="function")ridVyEtikett();
  return id;
}
const RIDBLICK={aktiv:false, id:null, x:0, y:0};
const RIDBLICK_YAW=0.006, RIDBLICK_PITCH=0.012, RIDBLICK_UPP=1.6, RIDBLICK_NED=0.9;
function ridBlickVrid(dx,dy){
  if(!S3||!S3.kam||!isFinite(dx)||!isFinite(dy))return;
  const k=S3.kam;
  let y=(k.blickYaw||0)+dx*RIDBLICK_YAW;
  while(y>Math.PI)y-=2*Math.PI; while(y<-Math.PI)y+=2*Math.PI;
  k.blickYaw=y;
  k.blickPitch=Math.max(-RIDBLICK_NED,Math.min(RIDBLICK_UPP,(k.blickPitch||0)-dy*RIDBLICK_PITCH));
}
function ridBlickSlapp(){ RIDBLICK.aktiv=false; RIDBLICK.id=null; }
(function ridBlickLyssna(){
  if(typeof document==="undefined")return;
  const fas=()=>{
    /* #cv ligger överst (regn och skärmtext i 3D) och tar alltså pekarna. */
    const c=document.getElementById("cv");
    if(!c){ setTimeout(fas,200); return; }
    const ridning=()=>G&&G.vy==="3d"&&typeof iSadeln==="function"&&iSadeln()&&!(typeof overlayUppe==="function"&&overlayUppe());
    c.addEventListener("contextmenu",e=>{ if(ridning())e.preventDefault(); });
    c.addEventListener("pointerdown",e=>{
      if(!ridning()||RIDBLICK.aktiv)return;
      /* Mus: bara höger knapp. Pek: ett finger på duken — spaken och
         knapparna ligger ovanpå och tar sina egna fingrar. */
      if(e.pointerType==="mouse"&&e.button!==2)return;
      RIDBLICK.aktiv=true; RIDBLICK.id=e.pointerId; RIDBLICK.x=e.clientX; RIDBLICK.y=e.clientY;
      try{c.setPointerCapture(e.pointerId);}catch(_){}
    });
    c.addEventListener("pointermove",e=>{
      if(!RIDBLICK.aktiv||e.pointerId!==RIDBLICK.id)return;
      if(!ridning()){ ridBlickSlapp(); return; }
      ridBlickVrid(e.clientX-RIDBLICK.x,e.clientY-RIDBLICK.y);
      RIDBLICK.x=e.clientX; RIDBLICK.y=e.clientY;
    });
    const slut=e=>{ if(e.pointerId===RIDBLICK.id)ridBlickSlapp(); };
    c.addEventListener("pointerup",slut);
    c.addEventListener("pointercancel",slut);
    c.addEventListener("lostpointercapture",slut);
    addEventListener("blur",ridBlickSlapp);
    document.addEventListener("visibilitychange",()=>{ if(document.hidden)ridBlickSlapp(); });
  };
  fas();
})();

/* ── Bildrutan ────────────────────────────────────────────────── */
let s3Sist=0;
function rita3D(Gs){
  if(S3.trasig)return false;
  if(!S3.redo){
    if(S3.forsokt)return false;
    S3.forsokt=true;
    /* #cv ligger överst (regn och skärmtext i 3D) och tar alltså pekarna. */
    const c=document.getElementById("cv");
    if(!c||!GL.init(c)){S3.trasig=true;return false;}
    S3.canvas=c;
    try{ s3Texturer(); GL.behallCpu=true; s3BygHast(); }
    catch(e){console.warn("3D-uppbyggnad misslyckades:",e);S3.trasig=true;return false;}
    finally{ GL.behallCpu=false; }
    S3.redo=true;
  }
  const nu=performance.now(), dt=s3Sist?Math.min((nu-s3Sist)/1000,0.1):0.016;
  s3Sist=nu;
  const plats=G.plats||"ridhus";
  const vader=(G.vader&&G.vader.typ)||"sol";
  if(S3.plats!==plats||S3.vaderNyckel!==vader||S3.egen!==!!G.egenBana){S3.egen=!!G.egenBana;s3ByggPlats(plats);}
  const L=s3Ljus();
  GL.start(CW,CH,DPR,L);
  const k=s3Kamera(dt);
  GL.kamera([k.x,k.y,k.z],[k.tx,k.ty,k.tz],k.fov||1.02);
  /* Himlen först: gradient och sol som ett helskärmspass, molnen som
     geometri ovanpå. Ingen djupskrivning. */
  const gl=GL.gl;
  GL.himmel(L);
  s3RitaMoln(k,plats==="ridhus");
  /* Anläggningen. */
  if(S3.ridOrigo){
    /* Det riktiga ridhuset, förskjutet till ridramen. Glas och
       halvgenomskinligt i ett andra pass, som i gångvärlden; granskningens
       abstraktionsytor ritas inte i sadeln. */
    // Flytta hela gården tillsammans så även hinder och skuggor
    // möter sanden utan att hästen, kameran eller banans mått ändras.
    const M=M4.translation(-S3.ridOrigo[0],-S3.ridMarkY,-S3.ridOrigo[1]), glas=[];
    for(const s of S3.statiskt){
      if(s.abstraktion)continue;
      if(s.nat.box&&!GL.isikte(s.nat.box,-S3.ridOrigo[0],-S3.ridOrigo[1]))continue;
      if(s.glas){glas.push(s);continue;}
      GL.rita(s.nat,M,{tex:s.tex,baksidor:s.baksidor,platt:s.platt,varld:s.varld});
    }
    for(const s of glas)GL.rita(s.nat,M,{alfa:s.alfa,baksidor:true});
    if(S3.ridOppningar)GL.rita(S3.ridOppningar.nat,M,{baksidor:true});
    /* Publiken sitter på läktarens bänkrader (västra långsidan, K–H). */
    const L=RIDHUSINNE.laktare, rader=(plats==="ridhus"&&typeof laktarRader==="function")?laktarRader(L):[];
    if(rader.length){
      const lE=(RIDHUSINNE.sidor&&RIDHUSINNE.sidor.laktare==="E");
      const kant=lE?L.x0:L.x0+L.dackDjup, inat=lE?1:-1, rad=rader[Math.min(1,rader.length-1)];
      const px=kant+inat*(rad.in0+rad.in1)/2-S3.ridOrigo[0];
      const antal=G.tavling?14:3, steg=G.tavling?2.2:7.5, z0=G.tavling?10:16;
      const kul=["#8A4A3A","#3E5C74","#6B5E3C","#4E6B4A"];
      for(let i=0;i<antal;i++)
        GL.rita(S3.del.person,M4.translation(px,rad.z-0.4,z0+i*steg),{ton:kul[i%4]});
    }
  }else for(const s of S3.statiskt)GL.rita(s.nat,M4.ny(),{tex:s.tex, varld:s.varld, platt:s.platt});
  if(plats==="ridhus"&&!S3.ridOrigo){
    for(const s of (S3.skyltNat||[]))GL.rita(s.nat,M4.ny(),{tex:s.tex,baksidor:true});
    for(const s of (S3.bokstavNat||[]))GL.rita(s.nat,M4.ny(),{tex:s.tex,baksidor:true});
    /* Publiken på läktaren. */
    const antal=G.tavling?14:3, steg=G.tavling?2.2:7.5, z0=G.tavling?16:22;
    const kul=["#8A4A3A","#3E5C74","#6B5E3C","#4E6B4A"];
    for(let i=0;i<antal;i++)
      GL.rita(S3.del.person,M4.mul(M4.translation(21.6+(i%2)*1.05,0.5+(i%2)*0.45,z0+i*steg),
        M4.skala(1)),{ton:kul[i%4]});
  }
  /* UGNETA VID SARGEN (G02-C, UX-variant 1). Hon står fysiskt i
     lektionen, vid A utanför kortsidans sarg — samma punkt som
     `ugnetaPlats()` ger 2D-kartan, så rendering och logik läser EN
     sanning om var hon står (läktarlärdomen, #114). Personmeshen är
     samma som publiken använder; ingen ny geometri hittas på. */
  /* Ute är det fri ridning — Ugneta står i ridhuset, inte på utebanan. */
  if(plats==="ridhus"&&typeof ugnetaPlats==="function"&&typeof ugnetaNarvarande==="function"&&ugnetaNarvarande()){
    const u=ugnetaPlats();
    /* Ingen `ton`: meshen bär sina egna färger, annars tonas det grå
       håret och glasögonen bort och hon blir en anonym figur igen. */
    /* Som riggad modell (2026-12-06): instruktörsmodellen vänd mot dig,
       med grått hår. Glasögonen finns inte i modellen [känd brist]. */
    const modell=u&&typeof v3dRitaPerson==="function"&&v3dRitaPerson({x:u.x, z:u.y,
      rikt:Math.atan2(G.py-u.y,G.px-u.x), golv:0, rorlig:false, modell:"instruktor",
      farger:{kavaj:"#2E4638", har:"#B8B2A6"}});
    if(u&&!modell)GL.rita(S3.del.ugneta,M4.mul(M4.translation(u.x,0,u.y),M4.skala(1)),{});
  }
  if(G.hinderAktiva||G.egenBana)s3RitaHinder();
  if(plats==="ridhus"&&G.p3&&!G.egenBana)s3RitaLektion();
  /* NPC-ekipagen. */
  for(const n of G.npcs)
    s3RitaHast({hast:HORSES[n.hast]||{typ:"hast",farg:n.farg,man:"#2B1E15"},
      x:n.x, z:n.y, rikt:n.rikt, gangart:G.scen==="bana"?"halt":"trav",
      fas:(G.t*1.4+n.s*0.1)%1, sadel:true, ryttare:true, skugga:true,
      aids:{sits:0.5,tygel:0.35,lattridning:true}, samling:0.35});
  /* Din häst. */
  const mitt=s3MittEkipage();
  if(mitt)s3RitaHast({...mitt, sadel:true, ryttare:true, skugga:true});
  GL.efter();          // glöd och mättnad
  /* Regnet ritas av 2D-lagret ovanpå. */
  return true;
}

/* Växlar mellan WebGL-lagret och den handrullade vyn. */
function gl3dLage(pa){
  const app=document.getElementById("app");
  if(app&&app.classList.contains("gl3d")!==!!pa)app.classList.toggle("gl3d",!!pa);
}
/* Ridvyn: äkta 3D bakom hästen. Saknas WebGL faller den tillbaka på
   den handrullade målarvyn. Sidovyn i src/ritt2d.js ligger kvar men
   används inte. */
function draw3D(Gs){
  if(rita3D(Gs)){
    gl3dLage(true);
    cx.clearRect(0,0,CW,CH);
    if(typeof bbRitaKarta==="function")bbRitaKarta();
    if(typeof bbRitaSikte==="function")bbRitaSikte();
    if(G.plats!=="ridhus"&&G.vader&&G.vader.typ==="regn"){
      cx.strokeStyle="rgba(210,226,238,.30)";cx.lineWidth=1;
      const off=(G.t*640)%CH;
      cx.beginPath();
      for(let i=0;i<70;i++){
        const rx=(i*97+i*i*13)%CW, ry=((i*173)%CH+off)%CH;
        cx.moveTo(rx,ry);cx.lineTo(rx-3,ry+14);
      }
      cx.stroke();
    }
    return;
  }
  gl3dLage(false);
  draw3DCanvas(Gs);
}
