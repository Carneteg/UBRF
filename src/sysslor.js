/* ═══════════════════════════════════════════════════════════════
   STALLET — hästbyte hos ridläraren och dagens schema.

   PRODUKTBESLUT 2026-10-04: stallsysslorna (mocka, fodra, spola,
   boxmenyn) och sadelkammarpusslet är borttagna. Stallet sköter boxen
   och utrustningen; spelaren väljer «Rida nu». Kvar är det som inte är
   skötsel: att byta häst och att läsa dagens schema.
   ═══════════════════════════════════════════════════════════════ */
"use strict";

/* ── Byt häst hos ridläraren ──────────────────────────────────── */
/* PO-order 2026-09-06: en tydlig men ENKEL väg att byta häst före
   ridmomentet. Kort lista, ett klick, ingen lång text — och hela
   vägledningskedjan följer med genom sattAktivHast(). */
function visaHastbyte(){
  const S=(n,sv,...a)=>typeof tSpr==="function"?tSpr(n,...a):sv;
  const nu=G.hastId?HORSES[G.hastId]:null;
  const lista=valbaraHastar();
  const knapp=id=>{
    const h=HORSES[id];
    return `<button class="btn ghost hb-val" data-id="${id}"
      style="justify-content:space-between;width:100%${id===G.hastId?";outline:1px solid var(--gold)":""}">
      <span>${h.namn}</span>
      <span class="dim" style="font-size:12px">${h.typ==="ponny"?S("hastbyte.ponny","ponny"):S("hastbyte.hast","häst")}${id===G.hastId?S("hastbyte.din"," · din i dag"):""}</span></button>`;
  };
  overlay(true,`
  <span class="lbl">${S("hastbyte.lbl","Ridläraren · stallgången")}</span>
  <h1 style="margin-top:6px">${S("hastbyte.titel","Byt häst")}</h1>
  <p class="dim" style="font-size:13.5px;margin-top:2px">${nu
    ? S("hastbyte.har",`Du har ${nu.namn} i dag. Byter du gör stallet den nya hästen redo i stället.`,nu.namn)
    : S("hastbyte.valj","Välj hästen du ska rida i dag.")}</p>
  <div style="display:grid;gap:8px;margin-top:14px;max-height:46vh;overflow:auto">
    ${lista.map(knapp).join("")}
  </div>
  <div class="btnrow"><button class="btn" id="bHbStang">${S("hastbyte.behall",`Behåll ${nu?nu.namn:"—"}`,nu?nu.namn:"—")}</button></div>`);
  for(const b of document.querySelectorAll(".hb-val"))
    b.onclick=()=>{
      const id=b.dataset.id;
      if(id!==G.hastId){
        sattAktivHast(id);
        saga(typeof tSpr==="function"?tSpr("anvisning.din_i_dag",HORSES[id].namn,hastAnvisning().hur)
          :`${HORSES[id].namn} är din i dag. ${hastAnvisning().hur}`,4);
      }
      overlay(false);
    };
  document.getElementById("bHbStang").onclick=()=>overlay(false);
}

/* ── Whiteboarden — dagens schema som checklista ─────────────── */
/* Texten går genom språkkanonen (schema.*, #385); svenskan är den gamla
   texten och står kvar som reserv. Skadans namn kommer ur hästminnet
   och visas som det sparades. */
/* Varför en häst inte går i dag, på spelarens språk. Delas av schemat och
   ridlärarens besked «Ingen häst för dig i dag» (scenes.js). */
function handelseText(e){
  const S=(n,sv,...a)=>typeof tSpr==="function"?tSpr(n,...a):sv;
  /* Skadans namn sparas på svenska. Fyndets id (`vad`) ger den engelska
     texten; äldre sparade skador utan id visas som de sparades. */
  const skada=k=>{
    const en=typeof window!=="undefined"&&window.SPRAKET==="en"&&k.vad
      &&typeof VISITFYND_EN!=="undefined"&&VISITFYND_EN[k.vad];
    return en?en.replace(/\.$/,"").replace(/^./,c=>c.toLowerCase()):k.namn;
  };
  return e.typ==="hovslagare"?S("schema.hovslagare",e.text)
    :e.typ==="veterinar"?S("schema.veterinar",e.text)
    :e.typ==="skada"&&e.skada?S("schema.skada",e.text,skada(e.skada),e.skada.passKvar)
    :e.text;
}
function visaSchema(){
  const S=(n,sv,...a)=>typeof tSpr==="function"?tSpr(n,...a):sv;
  const v=G.vader||{typ:"sol",temp:12,tacke:false};
  const vnamn={sol:S("schema.sol","Sol"),mulet:S("schema.mulet","Mulet"),regn:S("schema.regn","Regn")};
  const vtxt=vnamn[v.typ]+` · ${v.temp} °C`
    +(v.tacke?S("schema.tacke"," — hästarna går med täcke"):"");
  const hast=G.hastId?HORSES[G.hastId].namn:"—";
  const rad=(klar,txt)=>`<li style="display:flex;gap:10px;align-items:baseline">
    <span class="${klar?'grn':'dim'}" style="font-family:'IBM Plex Mono',monospace">${klar?"✓":"○"}</span>
    <span class="${klar?'':'dim'}">${txt}</span></li>`;
  overlay(true,`
  <span class="lbl">${S("schema.lbl","Whiteboarden i servicedelen · dagens schema")}</span>
  <h1 style="margin-top:8px">${vtxt}</h1>
  <p class="dim" style="font-size:13.5px">${S("schema.din_hast","Din häst i dag:")} <b style="color:var(--ink)">${hast}</b>.
  ${S("schema.galler","Schemat gäller tills lektionen börjar — ridläraren bockar av resten.")}</p>
  <ul style="list-style:none;padding:0;margin:14px 0;display:grid;gap:9px;font-size:14.5px">
    ${rad(!!G.hastId,S("schema.rad_hast","Din häst i dag — stallet gör hästen redo"))}
    ${rad(!!G.skotselRes,S("schema.rad_rida","Rida nu — hästen står i ridhuset"))}
    ${rad(false,S("schema.rad_lektion","Lektion — sitt upp vid sargporten i ridhuset"))}
  </ul>
  ${(()=>{
    const hand=(typeof dagensHandelser==="function")?dagensHandelser():{};
    const rader=Object.entries(hand)
      .map(([id,e])=>`<li><b style="color:var(--ink)">${HORSES[id]?HORSES[id].namn:id}</b> — ${handelseText(e)}</li>`);
    return rader.length?`<div class="note" style="font-size:13px">
      <b class="lbl" style="display:block;margin-bottom:4px;color:var(--gold-2)">${S("schema.gar_ej","Går ej i dag")}</b>
      <ul style="list-style:none;padding:0;margin:0;display:grid;gap:4px">${rader.join("")}</ul></div>`:"";
  })()}
  <div class="btnrow"><button class="btn" id="bSchemaOk">${S("schema.tillbaka","Tillbaka till stallet")}</button></div>`);
  document.getElementById("bSchemaOk").onclick=()=>overlay(false);
}
