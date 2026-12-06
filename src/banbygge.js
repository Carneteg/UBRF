/* ══════════════════════════════════════════════════════════════════
   BANBYGGAREN — spelarens egna banor (Tobias 2026-12-06: «gör så att
   spelaren kan bygga sina egna banor också»; hinder och koner, i
   ridhuset och på utebanan, bara webben, sparas lokalt).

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
const BANOR_MAX=5, BANA_DELAR_MAX=30, BANA_HINDER_MAX=12;
const BANDEL_TYPER=["rakt","kryss","oxer","bom","kon"];
const BANDEL_NAMN={rakt:"Rakt hinder",kryss:"Kryss",oxer:"Oxer",bom:"Markbom",kon:"Kon"};
const BANDEL_HINDER=new Set(["rakt","kryss","oxer"]);
const BAN_HOJD_MIN=0.30, BAN_HOJD_MAX=1.00;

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
  return {namn, delar};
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
  return {namn:b.namn, hojd:0.6, hinder, delar:b.delar.filter(d=>!BANDEL_HINDER.has(d.typ))};
}

/* ── Byggvyn ───────────────────────────────────────────────────── */
const BB={plats:null, bana:null, vald:-1, typ:"rakt", drar:false, plats_ix:-1};

function banbyggeOppna(plats){
  BB.plats=plats; BB.vald=-1; BB.typ="rakt"; BB.drar=false;
  const lista=(SPAR.banor&&SPAR.banor[plats])||[];
  BB.plats_ix=lista.length?0:-1;
  BB.bana=lista.length?banaRensa(lista[0],plats):{namn:"Min bana", delar:[]};
  banbyggeVisa();
}
function banbyggeVisa(){
  const M=banMatt(BB.plats), lista=(SPAR.banor&&SPAR.banor[BB.plats])||[];
  const ute=BB.plats==="utebana";
  const kanRida=!!(G.leder&&G.skotselRes&&G.hastId);
  overlay(true,`
  <span class="lbl">Banbyggaren · ${ute?"utebanan vid hagarna":"ridhuset"} · ${M.B.toFixed(0)} × ${M.L.toFixed(1).replace(".",",")} m</span>
  <h1 style="margin-top:6px">Bygg din egen bana</h1>
  <p class="dim" style="font-size:13px">Välj en del och klicka på banan för att lägga ut den. Klicka på en del
  för att välja den, dra för att flytta. Hindren numreras i den ordning du lägger ut dem${ute?"":" — A är nederst, C överst"}.</p>
  <div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0" id="bbTyper">
    ${BANDEL_TYPER.map(t=>`<button class="btn ${t===BB.typ?"":"ghost"} bb-typ" data-t="${t}" style="padding:7px 11px">${BANDEL_NAMN[t]}</button>`).join("")}
  </div>
  <div style="display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap">
    <canvas id="bbYta" style="background:#8B6E52;border:3px solid #EFEAE0;border-radius:4px;touch-action:none;cursor:crosshair"></canvas>
    <div style="display:flex;flex-direction:column;gap:6px;min-width:170px">
      <div class="lbl" id="bbValdText">Ingen del vald</div>
      <button class="btn ghost" id="bbVrid">Vrid 45°</button>
      <button class="btn ghost" id="bbLagre">Lägre</button>
      <button class="btn ghost" id="bbHogre">Högre</button>
      <button class="btn ghost" id="bbTaBort">Ta bort</button>
      <button class="btn ghost" id="bbRensa">Rensa banan</button>
      <div class="lbl" style="margin-top:8px">Sparade banor</div>
      <div style="display:flex;gap:4px;flex-wrap:wrap">
        ${lista.map((b,i)=>`<button class="btn ${i===BB.plats_ix?"":"ghost"} bb-slot" data-i="${i}" style="padding:5px 9px">${i+1}</button>`).join("")}
        ${lista.length<BANOR_MAX?`<button class="btn ghost" id="bbNy" style="padding:5px 9px">+ ny</button>`:""}
      </div>
      <button class="btn" id="bbSpara">Spara</button>
    </div>
  </div>
  <div class="btnrow">
    <button class="btn" id="bbRid" ${kanRida?"":"disabled"}>Rid banan</button>
    <button class="btn ghost" id="bbStang">Stäng</button>
  </div>
  <p class="dim" style="font-size:12.5px;margin-top:6px" id="bbStatus">${kanRida?"":"För att rida banan: hämta din häst och gör henne i ordning först. Banan kan byggas och sparas ändå."}</p>`);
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
    d.x=Math.min(M.B-0.5,Math.max(0.5,p.x)); d.y=Math.min(M.L-0.5,Math.max(0.5,p.y)); banbyggeRita(); };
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
  if(ny)ny.onclick=()=>{BB.plats_ix=-1; BB.bana={namn:"Min bana", delar:[]}; BB.vald=-1; banbyggeVisa();};
  document.getElementById("bbSpara").onclick=()=>{banbyggeSpara(); banbyggeVisa();
    document.getElementById("bbStatus").textContent="Banan är sparad.";};
  document.getElementById("bbRid").onclick=()=>{ if(!kanRida)return; banbyggeSpara(); banbyggeRid(); };
  document.getElementById("bbStang").onclick=()=>overlay(false);
  banbyggeRita();
}
/* Lägger ut en del; svarar med dess index, eller -1 om banan är full. */
function banbyggeLagg(typ,x,y){
  const M=banMatt(BB.plats), d=BB.bana.delar;
  const hinder=d.filter(q=>BANDEL_HINDER.has(q.typ)).length;
  if(d.length>=BANA_DELAR_MAX||(BANDEL_HINDER.has(typ)&&hinder>=BANA_HINDER_MAX))return -1;
  const ny={typ, x:Math.min(M.B-0.5,Math.max(0.5,x)), y:Math.min(M.L-0.5,Math.max(0.5,y)), rot:Math.PI/2};
  if(BANDEL_HINDER.has(typ))ny.hojd=0.6;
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
function banbyggeRid(){
  G.egenBanaPending=banaTillRitt(banaRensa(BB.bana,BB.plats));
  overlay(false);
  sittUpp(BB.plats);
}
function banbyggeRita(){
  const cv=BB.cv; if(!cv)return;
  const k=cv.getContext("2d"), s=BB.skala, M=banMatt(BB.plats);
  const X=x=>x*s, Y=y=>(M.L-y)*s;
  k.clearRect(0,0,cv.width,cv.height);
  k.fillStyle=BB.plats==="utebana"?"#B9B3A6":"#7A5C43"; k.fillRect(0,0,cv.width,cv.height);
  if(BB.plats!=="utebana"&&typeof DRESSYRBOKSTAVER!=="undefined"){   // bokstäverna, för att hitta
    k.fillStyle="#F2EDE2"; k.font="bold 11px sans-serif"; k.textAlign="center"; k.textBaseline="middle";
    for(const bo of DRESSYRBOKSTAVER){
      const bx=Math.min(M.B-0.4,Math.max(0.4,bo.x)), by=Math.min(M.L-0.4,Math.max(0.4,bo.y));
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
    const L=d.typ==="bom"?1.6:1.75, dra=(o,farg,bredd)=>{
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
      if(d.typ==="oxer")dra(0.9,farg,4);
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
  if(t)t.textContent=d?`${BANDEL_NAMN[d.typ]}${d.hojd?` · ${d.hojd.toFixed(2).replace(".",",")} m`:""}`
    :`${BB.bana.delar.filter(q=>BANDEL_HINDER.has(q.typ)).length} hinder · ${BB.bana.delar.length} delar`;
}
if(typeof window!=="undefined")window.Banbygge={oppna:banbyggeOppna, lagg:banbyggeLagg, spara:banbyggeSpara,
  rid:banbyggeRid, tillRitt:banaTillRitt, rensa:banaRensa, matt:banMatt, BB};
