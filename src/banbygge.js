/* ══════════════════════════════════════════════════════════════════
   BANBYGGAREN — spelarens egna banor (Tobias 2026-12-06: «gör så att
   spelaren kan bygga sina egna banor också»; hinder och koner, i
   ridhuset och på utebanan). Webbens lokala sparning. Ridhusets
   ridordning och banbygge finns också i Roblox EgenBana.

   Byggvyn är banan sedd uppifrån i RIDRAMEN: x tvärs banan (0 = K–H-
   sidan i ridhuset), y längs banan från A (ridhuset) eller från grinden
   (utebanan). Måtten kommer ur samma källor som väggarna i ritten
   (ridBanMatt: RIDHUSINNE.bana, UTEBANA) — inga egna tal.

   Delar:
     rakt, kryss, oxer  — hinder, numrerade i den ordning de läggs ut och
                          bedömda som Påskhoppet (stegaBana, domaRitt);
     bom, kon           — markbom och kon, bara bild.
   Ett hinder har riktning (språngets, rot) och höjd (0,30–1,00 m).

   Banorna sparas i profilen (SPAR.banor, localStorage via sparaRyttare),
   högst BANOR_MAX per plats. Den här filen laddas före ryttare.js, så att
   laddaRyttare kan rensa en sparad bana med banorRensa.
   ══════════════════════════════════════════════════════════════════ */
const BANOR_MAX=5, BANA_DELAR_MAX=EGEN_TRANING.maxDelar, BANA_HINDER_MAX=EGEN_TRANING.maxHinder;
const BANDEL_TYPER=EGEN_TRANING.typer;
const BANDEL_HINDER=new Set(["rakt","kryss","oxer"]);
const BAN_HOJD_MIN=EGEN_TRANING.minHojd, BAN_HOJD_MAX=EGEN_TRANING.maxHojd;
const bbEng=()=>typeof SPRAKET!=="undefined"&&SPRAKET==="en";
const bbOrd=()=>bbEng()?EGEN_TRANING.en:EGEN_TRANING.sv;
function bbOrdning(lista,plats){
  if(plats!=="ridhus"||!Array.isArray(lista)||lista.length>EGEN_TRANING.maxMal)return [];
  for(let i=0;i<lista.length;i++)
    if(!DRESSYRBOKSTAVER.some(p=>p.b===lista[i])||lista[i]===lista[i-1])return [];
  return lista.slice();
}
function bbSteg(bana,x,y){
  if(!bana?.mal||bana.index>=bana.mal.length)return;
  const p=bana.mal[bana.index];
  const inne=bbVid(p,x,y);
  if(!inne)bana.lamna=false;
  else if(!bana.lamna)bana.index++;
}
function bbVid(p,x,y){
  return Math.hypot(x-p.x,y-p.y)<=EGEN_TRANING.radie;
}
function bbOm(b,x,y){
  if(!b.mal?.length||b.index!==b.mal.length)return;
  b.index=0;
  b.lamna=bbVid(b.mal[0],x,y);
}
function bbSlut(){
  G.egenBana=null; G.hoppVantar=null; G.hinderAktiva=false; G.egenResultat=null;
  G.rivna.clear(); G.handelser=[]; G.p3Fore=null;
  document.getElementById("protWrap").hidden=true;
  document.getElementById("approach").textContent="";
}
function bbKanBygga(){
  return G.p3&&!G.tavling&&G.scen==="lektion"&&G.plats==="ridhus"&&G.ride&&
    G.ride.gangart==="halt"&&!ridAvsittVantar()&&!Lektionsmeny.lektion();
}
// En vald bokstavsväg behåller företrädet även efter sista skylten.
function bbMal(b){
  if(!b||b.mal?.length)return b?.mal?.[b.index];
  if(b!==G.egenBana||G.plats!=="ridhus"||!G.hinderAktiva)return;
  return b.hinder?.[G.nastaHinder-1];
}
function bbTips(b){
  const t=bbOrd();
  if(bbMal(b)?.nr)return t.hopptips;
  if(b.lamna)return t.tillbaka.replace("{b}",b.mal[0].b);
  if(b.visaKarta&&b.mal?.[b.index])return t.karttips+(b.mal[b.index+1]?" "+t.sedan:"");
  return b.mal?.length?(b.index<b.mal.length?t.tips:t.klartTips):t.delTips;
}
function bbPanel(){
  if(G.plats!=="ridhus"||ridAvsittVantar()||Lektionsmeny.lektion())return "";
  const b=G.egenBana, t=bbOrd(), halt=bbKanBygga();
  let rad="";
  if(b?.mal?.length){
    const m=b.mal[b.index];
    rad=m?`<button class="skSmal" data-bb="pil" aria-pressed="${!b.utanPil}">${t.nasta} ${m.b} · ${b.index+1}/${b.mal.length}</button>
      <span>${b.mal.slice(b.index+1,b.index+4).map(q=>" → "+q.b).join("")}</span>`
      :`<strong>${t.klart}</strong> <button class="skSmal" data-bb="om">↻ ${t.om}</button>`;
  }
  else if(bbMal(b))rad=`<button class="skSmal" data-bb="pil" aria-pressed="${!b.utanPil}">${t.hinder} ${G.nastaHinder}/${b.hinder.length}</button>`;
  return `<div class="bbRad">${rad}
    ${bbMal(b)?`<button class="skSmal${b.visaKarta?" pa":""}" data-bb="karta" aria-pressed="${!!b.visaKarta}">${t.karta}</button>`:""}
    <button class="skSmal" data-bb="bygg" ${halt?"":"disabled"}>${halt?t.rubrik:t.halt}</button>
    ${b?`<button class="skSmal" data-bb="slut">${t.slut}</button>`:""}</div>`;
}
function bbBind(el){
  const b=G.egenBana;
  for(const knapp of el.querySelectorAll("[data-bb]"))knapp.onclick=()=>{
    if(!ridpanelAktiv()||b!==G.egenBana||ridAvsittVantar())return;
    if(knapp.dataset.bb==="bygg"&&bbKanBygga())banbyggeOppna("ridhus",true);
    if(knapp.dataset.bb==="pil"&&b)b.utanPil=!b.utanPil;
    if(knapp.dataset.bb==="karta"&&bbMal(b))b.visaKarta=!b.visaKarta;
    if(knapp.dataset.bb==="om"&&b)bbOm(b,G.px,G.py);
    if(knapp.dataset.bb==="slut"&&b)bbSlut();
  };
}

/* Banans mått där den byggs — samma som ritten använder. */
function banMatt(plats){
  if(plats==="utebana"&&typeof UTEBANA!=="undefined")return {B:UTEBANA.w, L:UTEBANA.h};
  if(typeof RIDHUSINNE!=="undefined"&&RIDHUSINNE.bana){
    const D=RIDHUSINNE.dressyr||RIDHUSINNE.bana, b=RIDHUSINNE.bana;
    return {B:b.w, L:b.y+b.h-D.y};
  }
  return {B:20, L:60};
}

/* En sparad bana in i spelet: bara kända typer, inom banan, rimliga tal.
   En trasig sparning ska ge en tom bana, aldrig en krasch. */
function banaRensa(b,plats){
  const M=banMatt(plats), tal=v=>typeof v==="number"&&isFinite(v);
  const delar=[];
  for(const d of (b&&Array.isArray(b.delar)?b.delar:[])){
    if(!d||!BANDEL_TYPER.includes(d.typ)||!tal(d.x)||!tal(d.y))continue;
    const ny={typ:d.typ, x:Math.min(M.B-0.5,Math.max(0.5,d.x)), y:Math.min(M.L-0.5,Math.max(0.5,d.y)),
      rot:tal(d.rot)?d.rot:Math.PI/2};
    if(BANDEL_HINDER.has(d.typ))ny.hojd=Math.min(BAN_HOJD_MAX,Math.max(BAN_HOJD_MIN,tal(d.hojd)?d.hojd:0.6));
    delar.push(ny);
    if(delar.length>=BANA_DELAR_MAX)break;
  }
  const namn=(b&&typeof b.namn==="string"?b.namn:"Min bana").slice(0,30);
  return {namn, delar, ordning:bbOrdning(b&&b.ordning,plats),
    sits:plats==="ridhus"&&EGEN_TRANING.sitsVal.includes(b?.sits)?b.sits:"auto",
    fattning:plats==="ridhus"&&EGEN_TRANING.fattningVal.includes(b?.fattning)?b.fattning:"auto"};
}
function banorRensa(v){
  const ut={};
  if(!v||typeof v!=="object"||Array.isArray(v))return ut;
  for(const plats of ["ridhus","utebana"])
    if(Array.isArray(v[plats]))ut[plats]=v[plats].slice(0,BANOR_MAX).map(b=>banaRensa(b,plats));
  return ut;
}

/* Byggd bana → det ritten läser (aktivBana i src/game.js): hindren
   numrerade i utläggningsordning, markbommar och koner som bild. */
function banaTillRitt(b){
  let nr=0;
  const hinder=b.delar.filter(d=>BANDEL_HINDER.has(d.typ)).slice(0,BANA_HINDER_MAX)
    .map(d=>({nr:++nr, x:d.x, y:d.y, rot:d.rot, typ:d.typ==="oxer"?"oxer":d.typ==="kryss"?"kryss":"rattupp", hojd:d.hojd}));
  const ordning=bbOrdning(b.ordning,"ridhus");
  const traning=ordning.length||hinder.length?egenTraning(RIDHUSINNE):null;
  const skyltar=traning?.skyltar||[];
  for(const h of hinder){
    const k=traning.karta;
    h.b=String(h.nr);
    h.kx=k.kant+h.x*k.skala;
    h.ky=k.kant+k.h-h.y*k.skala;
  }
  return {traning, namn:b.namn, sits:b.sits, fattning:b.fattning, mal:ordning.map(id=>skyltar.find(p=>p.b===id)), index:0, hojd:0.6, hinder, delar:b.delar.filter(d=>!BANDEL_HINDER.has(d.typ))};
}

/* ── Byggvyn ───────────────────────────────────────────────────── */
const BB_MATT=EGEN_TRANING.matt;
const BB={plats:null, bana:null, vald:-1, typ:"rakt", drar:false, plats_ix:-1};

function banbyggeOppna(plats,uppsutten=false){
  if(uppsutten&&!bbKanBygga())return;
  BB.ritt=uppsutten?G.ride:null;
  if(uppsutten)G.paus=true;
  BB.plats=plats; BB.vald=-1; BB.typ="rakt"; BB.drar=false;
  const lista=(SPAR.banor&&SPAR.banor[plats])||[];
  BB.plats_ix=lista.length?0:-1;
  BB.bana=lista.length?banaRensa(lista[0],plats):{namn:bbOrd().rubrik, delar:[], ordning:[]};
  if(uppsutten&&G.egenBana?.kalla){
    BB.plats_ix=G.egenBana.plats_ix;
    BB.bana=banaRensa(G.egenBana.kalla,plats);
  }
  banbyggeVisa();
}
function banbyggeVisa(){
  const M=banMatt(BB.plats), lista=(SPAR.banor&&SPAR.banor[BB.plats])||[];
  const ute=BB.plats==="utebana";
  const kanRida=!G.tavling&&(BB.ritt?BB.ritt===G.ride&&bbKanBygga():G.leder&&G.skotselRes&&G.hastId);
  const t=bbOrd(), en=bbEng(), skyltar=ute?[]:egenTraning(RIDHUSINNE).skyltar;
  const val=k=>`<label style="flex:1">${t[k]}
    <select id="bb-${k}" style="display:block;width:100%;min-height:38px;border-radius:6px;padding:4px;background:#374849;color:#fff;font:inherit">
    ${EGEN_TRANING[k+"Val"].map(v=>`<option value="${v}" ${BB.bana[k]===v?"selected":""}>${t[v]}</option>`).join("")}</select></label>`;
  overlay(true,`
  <style>
    #bbPlan{display:flex;gap:18px;flex-wrap:wrap;align-items:flex-start}
    #bbPlan .btn{padding:8px 11px;min-height:40px;font-size:14px}
    #bbPlan .bbGrupp{display:flex;gap:6px;flex-wrap:wrap;margin:7px 0}
    #bbPlan .bbOrdning{display:grid;grid-template-columns:repeat(6,1fr)}
    #bbPlan .bb-bokstav{min-width:0;font-variant-numeric:tabular-nums}
    #bbPlan .btn:disabled{opacity:.5}
    #bbVag{display:block;color:var(--gold-2);font-weight:600;line-height:1.55;overflow-wrap:anywhere}
  </style>
  <span class="lbl">${ute?(en?"Outdoor arena":"Utebanan"):(en?"Indoor arena":"Ridhuset")}</span>
  <h1 style="margin:5px 0 12px">${t.rubrik}</h1>
  <div id="bbPlan">
    <canvas id="bbYta" aria-label="${t.rubrik}" style="background:#8B6E52;border:3px solid #EFEAE0;border-radius:4px;touch-action:none;cursor:crosshair"></canvas>
    <div style="flex:1;min-width:215px">
      ${ute?"":`<div class="lbl">${t.ordning}</div>
        <div class="bbGrupp bbOrdning">${skyltar.map(p=>`<button class="btn ghost bb-bokstav" data-b="${p.b}">${p.b}</button>`).join("")}</div>
        <output id="bbVag"></output><div class="bbGrupp">
        <button class="btn ghost" id="bbAngra">↶ ${t.angra}</button><button class="btn ghost" id="bbTom">${t.rensa}</button></div>
        <div class="bbGrupp">${val("sits")}${val("fattning")}</div>`}
      <p class="dim" style="font-size:13px">${en?"Choose an item, tap to place it and drag to move it.":"Välj en del, tryck på banan och dra för att flytta."}</p>
      <div class="bbGrupp" id="bbTyper">${BANDEL_TYPER.map(q=>`<button class="btn ${q===BB.typ?"":"ghost"} bb-typ" data-t="${q}">${t[q]}</button>`).join("")}</div>
      <div class="lbl" id="bbValdText"></div>
      <div class="bbGrupp">${Object.entries({Vrid:t.vrid,Lagre:t.lagre,Hogre:t.hogre,TaBort:t.bort,Rensa:en?"Clear items":"Rensa delar"}).map(([id,v])=>`<button class="btn ghost" id="bb${id}">${v}</button>`).join("")}</div>
      <div class="lbl">${en?"Saved courses":"Sparade banor"}</div>
      <div class="bbGrupp">
        ${lista.map((b,i)=>`<button class="btn ${i===BB.plats_ix?"":"ghost"} bb-slot" data-i="${i}">${i+1}</button>`).join("")}
        ${lista.length<BANOR_MAX?`<button class="btn ghost" id="bbNy">+ ${en?"New":"Ny"}</button>`:""}
        <button class="btn ghost" id="bbSpara">${en?"Save":"Spara"}</button>
      </div>
    </div>
  </div>
  <div class="btnrow">
    <button class="btn" id="bbRid" ${kanRida?"":"disabled"}>${t.start}</button>
    <button class="btn ghost" id="bbStang">${t.stang}</button>
  </div>
  <p class="dim" id="bbStatus" role="status">${kanRida?"":en?"Mount first to ride your course.":"Sitt upp först för att rida din bana."}</p>`);
  if(!ute){
    for(const k of ["sits","fattning"])document.getElementById("bb-"+k).onchange=e=>BB.bana[k]=e.target.value;
    const o=BB.bana.ordning;
    for(const knapp of document.querySelectorAll(".bb-bokstav"))knapp.onclick=()=>{
      if(o.length<EGEN_TRANING.maxMal&&o[o.length-1]!==knapp.dataset.b)o.push(knapp.dataset.b);
      banbyggeRita();
    };
    document.getElementById("bbAngra").onclick=()=>{o.pop(); banbyggeRita();};
    document.getElementById("bbTom").onclick=()=>{o.length=0; banbyggeRita();};
  }
  const cv=document.getElementById("bbYta");
  const maxH=Math.min(420,(window.innerHeight||700)-260), skala=Math.max(5,Math.min(maxH/M.L,300/M.B));
  cv.width=Math.round(M.B*skala); cv.height=Math.round(M.L*skala);
  BB.skala=skala; BB.cv=cv;
  const tillBana=e=>{const r=cv.getBoundingClientRect();
    return {x:(e.clientX-r.left)*(cv.width/r.width)/skala, y:M.L-(e.clientY-r.top)*(cv.height/r.height)/skala};};
  cv.onpointerdown=e=>{
    const p=tillBana(e); let ix=-1, bd=1.4;
    BB.bana.delar.forEach((d,i)=>{const a=Math.hypot(d.x-p.x,d.y-p.y); if(a<bd){bd=a;ix=i;}});
    if(ix>=0){BB.vald=ix; BB.drar=true; cv.setPointerCapture&&cv.setPointerCapture(e.pointerId);}
    else BB.vald=banbyggeLagg(BB.typ,p.x,p.y);
    banbyggeRita();
  };
  cv.onpointermove=e=>{ if(!BB.drar||BB.vald<0)return;
    const p=tillBana(e), d=BB.bana.delar[BB.vald];
    bbPlacera(d,p.x,p.y,M); banbyggeRita(); };
  cv.onpointercancel=()=>{BB.drar=false;};
  cv.onpointerup=()=>{BB.drar=false;};
  for(const b of document.querySelectorAll(".bb-typ"))b.onclick=()=>{BB.typ=b.dataset.t;
    for(const c of document.querySelectorAll(".bb-typ"))c.className="btn "+(c===b?"":"ghost")+" bb-typ";};
  const vald=()=>BB.vald>=0?BB.bana.delar[BB.vald]:null;
  document.getElementById("bbVrid").onclick=()=>{const d=vald(); if(d){d.rot=(d.rot+Math.PI/4)%(2*Math.PI); banbyggeRita();}};
  document.getElementById("bbLagre").onclick=()=>{const d=vald(); if(d&&d.hojd){d.hojd=Math.max(BAN_HOJD_MIN,+(d.hojd-0.1).toFixed(2)); banbyggeRita();}};
  document.getElementById("bbHogre").onclick=()=>{const d=vald(); if(d&&d.hojd){d.hojd=Math.min(BAN_HOJD_MAX,+(d.hojd+0.1).toFixed(2)); banbyggeRita();}};
  document.getElementById("bbTaBort").onclick=()=>{if(BB.vald>=0){BB.bana.delar.splice(BB.vald,1); BB.vald=-1; banbyggeRita();}};
  document.getElementById("bbRensa").onclick=()=>{BB.bana.delar=[]; BB.vald=-1; banbyggeRita();};
  for(const b of document.querySelectorAll(".bb-slot"))b.onclick=()=>{BB.plats_ix=+b.dataset.i;
    BB.bana=banaRensa(lista[BB.plats_ix],BB.plats); BB.vald=-1; banbyggeVisa();};
  const ny=document.getElementById("bbNy");
  if(ny)ny.onclick=()=>{BB.plats_ix=-1; BB.bana={namn:bbOrd().rubrik, delar:[], ordning:[]}; BB.vald=-1; banbyggeVisa();};
  document.getElementById("bbSpara").onclick=()=>{banbyggeSpara(); banbyggeVisa();
    document.getElementById("bbStatus").textContent=en?"Course saved.":"Banan är sparad.";};
  document.getElementById("bbRid").onclick=()=>{ if(!kanRida)return; banbyggeSpara(); banbyggeRid(); };
  document.getElementById("bbStang").onclick=banbyggeStang;
  banbyggeRita();
}
// Bevara koordinater i äldre sparningar. Ge nya och flyttade hinder plats
// även när spelaren vrider en oxer nära sargen.
function bbPlacera(d,x,y,M){
  const kant=d.typ==="kon"?BB_MATT.konKant:BB_MATT.kant;
  d.x=Math.min(M.B-kant,Math.max(kant,x));
  d.y=Math.min(M.L-kant,Math.max(kant,y));
}
/* Lägger ut en del; svarar med dess index, eller -1 om banan är full. */
function banbyggeLagg(typ,x,y){
  const M=banMatt(BB.plats), d=BB.bana.delar;
  const hinder=d.filter(q=>BANDEL_HINDER.has(q.typ)).length;
  if(d.length>=BANA_DELAR_MAX||(BANDEL_HINDER.has(typ)&&hinder>=BANA_HINDER_MAX))return -1;
  const ny={typ,rot:Math.PI/2};
  bbPlacera(ny,x,y,M);
  if(BANDEL_HINDER.has(typ))ny.hojd=BB_MATT.startHojd;
  d.push(ny); return d.length-1;
}
function banbyggeSpara(){
  SPAR.banor=SPAR.banor||{};
  const lista=SPAR.banor[BB.plats]=SPAR.banor[BB.plats]||[];
  const ren=banaRensa(BB.bana,BB.plats);
  if(BB.plats_ix>=0&&BB.plats_ix<lista.length)lista[BB.plats_ix]=ren;
  else if(lista.length<BANOR_MAX){lista.push(ren); BB.plats_ix=lista.length-1;}
  if(typeof sparaRyttare==="function")sparaRyttare();
}
function banbyggeStang(){
  if(BB.ritt===G.ride&&BB.ritt)G.paus=false;
  BB.ritt=null; overlay(false);
}
function banbyggeRid(){
  if(G.tavling)return;
  const kalla=banaRensa(BB.bana,BB.plats);
  const bana={...banaTillRitt(kalla),kalla,plats_ix:BB.plats_ix};
  if(BB.ritt){
    if(BB.ritt!==G.ride||!bbKanBygga())return banbyggeStang();
    bbSlut(); G.egenBana=bana;
    if(bana.hinder.length)startaBana();
    return banbyggeStang();
  }
  G.egenBanaPending=bana;
  banbyggeStang();
  try{sittUpp(BB.plats);}finally{G.egenBanaPending=null;}
}
function banbyggeRita(){
  const cv=BB.cv; if(!cv)return;
  const k=cv.getContext("2d"), s=BB.skala, M=banMatt(BB.plats);
  const X=x=>x*s, Y=y=>(M.L-y)*s;
  k.clearRect(0,0,cv.width,cv.height);
  k.fillStyle=BB.plats==="utebana"?"#B9B3A6":"#7A5C43"; k.fillRect(0,0,cv.width,cv.height);
  if(BB.plats!=="utebana"&&typeof DRESSYRBOKSTAVER!=="undefined"){   // bokstäverna, för att hitta
    k.fillStyle="#F2EDE2"; k.font="bold 11px sans-serif"; k.textAlign="center"; k.textBaseline="middle";
    const skyltar=egenTraning(RIDHUSINNE).skyltar, ord=BB.bana.ordning;
    const t=bbOrd(), full=ord.length>=EGEN_TRANING.maxMal;
    document.getElementById("bbVag").textContent=ord.length?ord.join(" → ")+(full?" · "+t.full:""):t.valj;
    for(const q of document.querySelectorAll(".bb-bokstav"))q.disabled=full||q.dataset.b===ord[ord.length-1];
    k.beginPath(); k.strokeStyle="#FFE09C"; k.lineWidth=2; k.setLineDash([5,4]);
    for(const id of ord){
      const p=skyltar.find(b=>b.b===id);
      k.lineTo(X(clamp(p.x,1.3,M.B-1.3)),Y(clamp(p.y,1.3,M.L-1.3)));
    }
    k.stroke(); k.setLineDash([]);
    for(const bo of skyltar){
      const bx=Math.min(M.B-1.3,Math.max(1.3,bo.x)), by=Math.min(M.L-1.3,Math.max(1.3,bo.y));
      k.fillStyle=ord.includes(bo.b)?"#644509":"#372A21"; k.beginPath();
      k.arc(X(bx),Y(by),7,0,Math.PI*2); k.fill();
      k.fillStyle=ord.includes(bo.b)?"#FFDB78":"#FFF";
      k.fillText(bo.b,X(bx),Y(by));
    }
  }
  let nr=0;
  BB.bana.delar.forEach((d,i)=>{
    const vald=i===BB.vald, ax=Math.cos(d.rot+Math.PI/2), ay=Math.sin(d.rot+Math.PI/2);
    k.lineCap="round";
    if(d.typ==="kon"){
      k.fillStyle=vald?"#FFE08A":"#E8702A"; k.beginPath(); k.arc(X(d.x),Y(d.y),Math.max(4,0.35*s),0,7); k.fill(); return;
    }
    const L=d.typ==="bom"?BB_MATT.halvBom:BB_MATT.halvHinder, dra=(o,farg,bredd)=>{
      const ox=Math.cos(d.rot)*o, oy=Math.sin(d.rot)*o;
      k.strokeStyle=farg; k.lineWidth=bredd; k.beginPath();
      k.moveTo(X(d.x-ax*L+ox),Y(d.y-ay*L+oy)); k.lineTo(X(d.x+ax*L+ox),Y(d.y+ay*L+oy)); k.stroke(); };
    const farg=vald?"#FFE08A":(d.typ==="bom"?"#9FC3E8":"#F2EDE2");
    if(d.typ==="kryss"){
      k.strokeStyle=farg; k.lineWidth=3; k.beginPath();
      const fx=Math.cos(d.rot)*0.4, fy=Math.sin(d.rot)*0.4;
      k.moveTo(X(d.x-ax*L-fx),Y(d.y-ay*L-fy)); k.lineTo(X(d.x+ax*L+fx),Y(d.y+ay*L+fy));
      k.moveTo(X(d.x-ax*L+fx),Y(d.y-ay*L+fy)); k.lineTo(X(d.x+ax*L-fx),Y(d.y+ay*L-fy)); k.stroke();
    }else{
      dra(0,farg,d.typ==="bom"?3:4);
      if(d.typ==="oxer")dra(BB_MATT.oxerDjup,farg,4);
    }
    if(BANDEL_HINDER.has(d.typ)){            // nummer och språngets riktning
      nr++;
      const fx=Math.cos(d.rot), fy=Math.sin(d.rot);
      k.strokeStyle=vald?"#FFE08A":"#E7C86B"; k.lineWidth=2; k.beginPath();
      k.moveTo(X(d.x-fx*1.8),Y(d.y-fy*1.8)); k.lineTo(X(d.x-fx*0.5),Y(d.y-fy*0.5)); k.stroke();
      k.fillStyle="#1E1E1E"; k.beginPath(); k.arc(X(d.x-fx*2.3),Y(d.y-fy*2.3),9,0,7); k.fill();
      k.fillStyle="#FFFFFF"; k.font="bold 11px sans-serif"; k.textAlign="center"; k.textBaseline="middle";
      k.fillText(String(nr),X(d.x-fx*2.3),Y(d.y-fy*2.3));
    }
  });
  const d=BB.vald>=0?BB.bana.delar[BB.vald]:null, t=document.getElementById("bbValdText");
  if(t)t.textContent=d?`${bbOrd()[d.typ]}${d.hojd?` · ${d.hojd.toFixed(2).replace(".",",")} m`:""}`
    :`${BB.bana.delar.filter(q=>BANDEL_HINDER.has(q.typ)).length} ${bbEng()?"jumps":"hinder"} · ${BB.bana.delar.length} ${bbOrd().del}`;
}
if(typeof window!=="undefined")window.Banbygge={oppna:banbyggeOppna, lagg:banbyggeLagg, spara:banbyggeSpara,
  rid:banbyggeRid, tillRitt:banaTillRitt, rensa:banaRensa, matt:banMatt, BB};

/* Kamerakoordinater, inte hästens färdriktning. Sidovyn ska också peka
   mot rätt skylt. Normalisera till skärmytan efter perspektivdelningen. */
function bbSikte(b,bas,oga){
  const m=bbMal(b);
  if(!m||b.utanPil||!bas||!oga)return null;
  const v=EGEN_TRANING.visare;
  const punkt=a=>(m.x-oga[0])*a[0]+(v.hojd-oga[1])*a[1]+(m.y-oga[2])*a[2];
  const z=punkt(bas.fwd), sida=punkt(bas.hj);
  if(z<=0)return {x:.5,y:v.tak,pil:sida<0?"↶":"↷",b:m.b};
  const x=.5+.5*sida/(z*bas.asp*bas.tanF);
  if(x<v.kant||x>1-v.kant)
    return {x:x<.5?v.kant:1-v.kant,y:v.tak,pil:x<.5?"←":"→",b:m.b};
  return {x,y:clamp(.5-.5*punkt(bas.upp)/(z*bas.tanF),v.tak,b.hinder?.length?v.hinder:v.botten),pil:"",b:m.b};
}
/* Översikt i samma riktning som byggvyn, oberoende av kameran.
   Alla symboler är spelgrafik i den exporterade kartans skala. */
function bbRitaKarta(){
  const b=G.egenBana;
  if(!b?.visaKarta||!b.traning||G.plats!=="ridhus"||!G.p3||G.paus||ridAvsittVantar())return;
  const mal=bbMal(b), sedan=b.mal[b.index+1];
  if(!mal)return;
  const {karta:k,skyltar}=b.traning;
  const w=k.w+k.kant*2,h=k.h+k.kant*2,zoom=Math.min(1,CH*.46/h);
  const X=x=>k.kant+x*k.skala,Y=y=>k.kant+k.h-y*k.skala;
  const mork="#142C29", guld="#FFDA86", vit="#FFF9E8", bla="#64EFE5";
  const linje=(x,y,u,v,f,t)=>{
    cx.strokeStyle=f; cx.lineWidth=t; cx.beginPath(); cx.moveTo(x,y); cx.lineTo(u,v); cx.stroke();
  };
  const prick=(x,y,r,f)=>{
    cx.fillStyle=f; cx.beginPath(); cx.arc(x,y,r,0,Math.PI*2); cx.fill();
  };
  cx.save();
  cx.translate(CW-14-w*zoom,16); cx.scale(zoom,zoom);
  cx.lineCap="round";
  cx.fillStyle="rgba(16,35,33,.93)"; cx.strokeStyle="#FFFFFF55"; cx.lineWidth=1;
  cx.beginPath();
  if(cx.roundRect)cx.roundRect(0,0,w,h,16);else cx.rect(0,0,w,h);
  cx.fill();cx.stroke();
  cx.fillStyle="#765C46";cx.fillRect(k.kant,k.kant,k.w,k.h);
  cx.strokeStyle="#C8B99B"; cx.strokeRect(k.kant,k.kant,k.w,k.h);
  for(const d of [...b.delar,...b.hinder]){
    const x=X(d.x),y=Y(d.y);
    if(d.typ==="kon"){prick(x,y,3,"#FF833A");continue;}
    const dx=Math.sin(d.rot)*7,dy=Math.cos(d.rot)*7;
    linje(x-dx,y-dy,x+dx,y+dy,d.typ==="bom"?vit:"#9DCBFF",3);
  }
  if(sedan)linje(mal.kx,mal.ky,sedan.kx,sedan.ky,"#FFF9E899",2);
  const x=X(G.px),y=Y(G.py);
  if(mal.nr){
    const {avstand,spets,vinge}=EGEN_TRANING.anridning;
    const u=Math.cos(mal.rot),v=-Math.sin(mal.rot);
    const a=mal.kx-u*avstand,b=mal.ky-v*avstand;
    linje(a,b,mal.kx,mal.ky,guld,3);
    for(const i of [-1,1])linje(mal.kx,mal.ky,mal.kx-u*spets-i*v*vinge,mal.ky-v*spets+i*u*vinge,guld,3);
  }else{
    linje(x,y,mal.kx,mal.ky,guld,2);
    prick(mal.kx,mal.ky,4,guld);
  }
  cx.textAlign="center";cx.textBaseline="middle";cx.font="bold 14px system-ui";
  for(const p of skyltar){
    if(p===mal)prick(p.tx,p.ty,11,guld);
    if(p===sedan){prick(p.tx,p.ty,10,vit);prick(p.tx,p.ty,9,mork);}
    cx.fillStyle=p===mal?mork:p===sedan?vit:"#ABBDB6";
    cx.fillText(p.b,p.tx,p.ty);
  }
  cx.translate(x,y);cx.rotate(-G.rikt);
  linje(0,0,11,0,mork,5); linje(0,0,11,0,bla,3);
  prick(0,0,6,mork);prick(0,0,4,bla);
  cx.restore();
}
function bbRitaSikte(){
  if(!G.egenBana||G.plats!=="ridhus"||!G.p3||G.paus||ridAvsittVantar())return;
  const m=bbSikte(G.egenBana,GL.kamBas,GL.ogaPos);
  if(!m)return;
  cx.save();
  // Håll siktpilen fri från kartan och hoppresultatet i högra kanten.
  const banan=G.egenBana;
  let x=CW*m.x;
  if(banan.visaKarta){
    const k=banan.traning.karta, h=k.h+2*k.kant;
    const zoom=Math.min(1,CH*.46/h);
    if(CH*m.y-38<16+h*zoom)x=Math.min(x,CW-52-(k.w+2*k.kant)*zoom);
    if(banan.hinder.length){
      const ruta=document.getElementById("protWrap").getBoundingClientRect();
      if(ruta.width&&CH*m.y>=ruta.top&&CH*m.y-38<=ruta.bottom&&x>ruta.left-38&&x<ruta.right+38)
        x=ruta.left-38;
    }
  }
  cx.translate(Math.round(x),Math.round(CH*m.y));
  const w=m.pil?62:36;
  cx.fillStyle="#193A32"; cx.strokeStyle="#FFE09C"; cx.lineWidth=2;
  cx.shadowColor="#0008"; cx.shadowBlur=6;
  cx.beginPath();
  if(cx.roundRect)cx.roundRect(-w/2,-38,w,34,11);
  else cx.rect(-w/2,-38,w,34);
  cx.fill(); cx.stroke();
  cx.shadowBlur=0;
  cx.fillStyle="#FFE09C";
  if(!m.pil){
    cx.beginPath(); cx.moveTo(-6,-4); cx.lineTo(0,3); cx.lineTo(6,-4); cx.fill();
  }
  cx.textAlign="center"; cx.textBaseline="middle"; cx.font="bold 19px system-ui";
  const motHoger=m.pil==="→"||m.pil==="↷";
  cx.fillText(m.pil?(motHoger?m.b+" "+m.pil:m.pil+" "+m.b):m.b,0,-21);
  cx.restore();
}
