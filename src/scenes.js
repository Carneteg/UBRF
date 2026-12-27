/* ══════════════════════════════════════════════════════════════════
   SCENER — meny, hästtilldelning, skötsel, resultat. Overlay-ark.
   ══════════════════════════════════════════════════════════════════ */
const ov=document.getElementById("ov"),sheet=document.getElementById("sheet");
/* En overlay täcker bilden. En feedbackvy som fortsätter tona bakom ett
   ark är en vy spelaren varken ser eller kan avbryta — och som ligger kvar
   när arket stängs. Den släpps därför här, i samma andetag som den
   väntande E-impulsen (G02-E del 1, #150). */
/* En ny ruta börjar överst. `behall` är en väljare: fanns det elementet redan
   är det samma ruta som ritas om (ett färgval), och då ligger rullningen kvar. */
function overlay(on,html,behall){if(on){InputImpulse.clear("KeyE");
  if(typeof ridKameraNollstall==="function")ridKameraNollstall("overlay");}
  /* Läses före visningen: en stängd ruta har rullningen 0 och börjar om. */
  const y=behall&&sheet.querySelector(behall)?sheet.scrollTop:0;
  ov.classList.toggle("hide",!on);if(html!==undefined){
    sheet.innerHTML=html; sheet.scrollTop=y;}}

/* ── Meny ── */
function visaMeny(){
  G.scen="meny";
  const forsta=SPAR.pass===0;
  /* Menyn hade 142 ord och en tabell med arton tangenter innan man fick
     rida. Den som redan vet vad spelet är ska inte behöva läsa om det,
     och den som inte vet lär sig det snabbare i sadeln än i en meny.
     Tangenterna bor numera i träningsboken och i HUD-remsan. */
  /* Menyns text går genom språkkanonen (meny.*); svenskan är den gamla
     texten och står kvar som reserv. */
  const S=(n,sv,...a)=>typeof tSpr==="function"?tSpr(n,...a):sv;
  overlay(true,`
  <h1>Ridskolan</h1>
  <p style="font-size:16px;margin-top:4px">
    ${forsta
      ? S("meny.intro_forsta","Styr, driv på och bromsa — mer behöver du inte för att rida. Ridläraren visar dig resten.")
      : S("meny.intro","Styr, driv på och bromsa. Hästen svarar på dig.")}</p>
  <div class="btnrow" style="margin-top:16px">
    <button class="btn" id="bStart">${forsta?S("meny.rid_nu","Rid nu"):S("meny.till_stallet","Till stallet")}</button>
    ${forsta?`<button class="btn ghost" id="bUtforska">${S("meny.utforska","Gå runt på UBRF")}</button>`:""}
    <button class="btn ghost" id="bTavling">${S("meny.tavling","Tävlingsdag")}</button>
    <button class="btn ghost" id="bBok">${S("meny.bok","Träningsboken")}</button>
  </div>
  <p class="dim" style="font-size:13px;margin-top:10px">
    ${S("meny.dagens","Dagens lektion: "+gruppNamn(G.grupp),gruppNamn(G.grupp))}${
      forsta?S("meny.sadlat"," · ridläraren har sadlat åt dig idag"):""}</p>
  ${typeof jagPanelHTML==="function"?jagPanelHTML():""}
  ${profilHTML()}
  ${typeof synkPanelHTML==="function"?synkPanelHTML():""}`);
  document.getElementById("bStart").onclick=()=>{G.tavling=null;G.utforska=false;startaVandring();};
  /* GÅ RUNT PÅ UBRF (Tobias 2026-12-06: «man kan inte upptäcka ubrf som
     stall och ridhus»). Första gången tar «Rid nu» spelaren rakt upp i
     sadeln (First Ride). Den här knappen börjar i stället till fots på
     gården, så att stallet och ridhuset går att gå runt i först; hästen
     står i boxen och ritten startas därifrån som vanligt. */
  const bU=document.getElementById("bUtforska");
  if(bU)bU.onclick=()=>{G.tavling=null;G.utforska=true;startaVandring();};
  document.getElementById("bTavling").onclick=visaTavlingsval;
  document.getElementById("bBok").onclick=()=>visaTraningsbok("meny");
  kopplaProfil();
  if(typeof kopplaJagPanel==="function")kopplaJagPanel();
  if(typeof kopplaSynkPanel==="function")kopplaSynkPanel();
}

/* ── Ingen häst i tjänst i dag ──────────────────────────────────
   Väntläget när gruppens alla hästar vilar. Det ska LÄSA som ett besked
   från ridläraren, inte som ett fel: spelaren har inte gjort något
   tokigt, stallet har bara ingen frisk häst på hennes nivå just nu.
   Skälen hämtas ur `dagensHandelser()` — samma källa som schemat i
   `sysslor.js` — så att inget hittas på här. */
function visaIngenHastIdag(){
  const S=(n,sv,...a)=>typeof tSpr==="function"?tSpr(n,...a):sv;
  const hand=(typeof dagensHandelser==="function")?dagensHandelser():{};
  const rader=Object.entries(hand)
    .map(([id,e])=>`<li><b style="color:var(--ink)">${HORSES[id]?HORSES[id].namn:id}</b> — ${handelseText(e)}</li>`);
  overlay(true,`
  <span class="lbl">${S("tilldel.lbl","Ridläraren fördelar hästarna")}</span>
  <h1 style="margin-top:8px">${S("tilldel.ingen_rubrik","Ingen häst för dig i dag")}</h1>
  <p style="font-size:15px;margin-top:4px">”${S("tilldel.ingen_text","Jag har ingen häst på din nivå som är i tjänst i dag. Vi rider inte en häst som vilar — då blir vilan längre. Kom tillbaka nästa dag, så ser vi.")}”</p>
  ${rader.length?`<div class="note" style="font-size:13px">
    <b class="lbl" style="display:block;margin-bottom:4px;color:var(--gold-2)">${S("schema.gar_ej","Går ej i dag")}</b>
    <ul style="list-style:none;padding:0;margin:0;display:grid;gap:4px">${rader.join("")}</ul></div>`:""}
  <p class="dim" style="font-size:13px">${S("tilldel.ingen_fot","Skador läker på vila, ett pass i taget. Du kan fortfarande gå runt i stallet och titta till hästarna.")}</p>
  <div class="btnrow">
    <button class="btn" id="bIngenHastOk">${S("schema.tillbaka","Tillbaka till stallet")}</button>
  </div>`);
  const k=document.getElementById("bIngenHastOk");
  if(k)k.onclick=()=>overlay(false);
}

/* ── Ridläraren tilldelar häst ── */
function visaTilldelning(){
  // rotation ur gruppens hästpool — känsligare hästar på högre nivåer.
  // På tävlingsdag startar ingen häst som är mitt i sin rehab.
  let kandidater=hastpool(G.grupp);
  if(G.tavling){
    const friska=kandidater.filter(id=>!hastminne(id).rehab);
    if(friska.length)kandidater=friska;
  }
  /* FÖRSTA ORDINARIE DAGEN ÄR JACKS. Produktbeslut 2026-09-07,
     `docs/FIRST-DAY-HORSE.md`: på spelarens allra första ridskoledag
     tilldelar ridläraren Blackrock Jack — inte en rotation som kan ge
     vilken häst som helst. Senare ordinarie dagar rullar som förut, och
     tävlingsdagen styrs av tävlingslogiken.

     Han ligger med FLIT utanför `hastpool()`: Jack står inte i
     HAST_MINGRUPP, och att lägga in honom där hade ändrat rotationen
     för alla efterföljande pass. Det här är en tilldelning, inte en ny
     pool.

     Villkoret läser hästkanonen innan det pekar ut honom. Saknas han
     faller dagen tillbaka på rotationen i stället för att kasta — en
     första dag utan häst vore värre än en första dag med fel häst.

     Villkoret frågar numera OCKSÅ om Jack är i tjänst. Tilldelningen går
     med flit utanför `hastpool()`, och därför gick den också utanför
     välfärdsspärren: en skadad Jack sattes i arbete på dag ett. Att stå
     utanför rotationen är inte samma sak som att stå utanför vilan.
     Vilar han rullar dagen på rotationen precis som när han saknas. */
  const FORSTA_DAGEN_HAST="blackrock_jack";
  const forstaOrdinarie=!G.tavling&&typeof SPAR!=="undefined"&&SPAR&&SPAR.pass===0;
  const jackKanRida=!!HORSES[FORSTA_DAGEN_HAST]
    &&!(typeof hastVilarForSkada==="function"&&hastVilarForSkada(FORSTA_DAGEN_HAST));
  /* INGEN HÄST ATT DELA UT. Poolen får vara tom sedan välfärdsspärren
     slutade återinföra vilande hästar, och då finns det ingenting att
     välja på. Ridläraren säger det i stället för att spelet hittar på en
     häst — det är dagens besked, inte ett fel. */
  if(!kandidater.length&&!(forstaOrdinarie&&jackKanRida))
    return visaIngenHastIdag();
  const val=(forstaOrdinarie&&jackKanRida)
    ? FORSTA_DAGEN_HAST
    : kandidater[G.seed%kandidater.length];
  /* HÄSTEN STÅR I SIN BOX när ridläraren delar ut henne (produktbeslut
     2026-09-06). Raden satte förut `G.hamtad=false`, vilket flyttade ut
     henne i hagen igen direkt efter tilldelningen — dagen började i
     boxen och hoppade till hagen på första repliken.

     Tilldelningen går genom sattAktivHast() — samma rad kod som ett
     hästbyte — så att ingen av dem kan glömma ett fält den andra
     nollar. */
  sattAktivHast(val);
  const h=HORSES[val];
  /* Skärmens text går genom språkkanonen (tilldel.*, #376); svenskan är
     den gamla texten och står kvar som reserv. Undantag: fyra
     motiveringar sa «han» (Toblerone, Air, Hamilton, Jack). Det stämde —
     hästlistan kallar dem valack — men katalogen får inte ha könade
     pronomen (ordvalsregeln i tools/sprakgrind.mjs), så de säger hästens
     namn. Raderna för chip, tina, makadu, mara och husky är borta: de
     hästarna finns inte i HORSES, så raderna kunde aldrig visas. */
  const S=(n,sv,...a)=>typeof tSpr==="function"?tSpr(n,...a):sv;
  const dec=v=>{const t=v.toFixed(2);return typeof window!=="undefined"&&window.SPRAKET==="en"?t:t.replace(".",",");};
  const MOTIV={toblerone:"Toblerone förlåter det mesta — och du ska få jobba på följsamheten idag.",
    lydia:"Lydia tar hand om dig. Lyssna — då kommer takten.",
    cosmo:"Snäll och okomplicerad. Bra dag att träna vägen till hindret.",
    air:"Air går i alla grupper — idag går Air med dig. Rid framåt.",
    larry:"Larry hoppar gärna. Ge en rak linje, så gör Larry resten.",
    dexter:"Håll i dig. Dexter har lite mer fart — låt inte hästen bestämma tempot.",
    hamilton:"Arbetsvillig men känslig — sitt stilla, så växer Hamilton.",
    crokino:"Stor men lättriden. Och du såg lappen om spöet, va?",
    conor:"Du får Conor idag. Mjuk hand, balanserad sits — Conor ger tillbaka exakt vad du ger.",
    lady:"Lady kan det här bättre än vi båda. Din uppgift är att inte störa.",
    westside:"Westside gör jobbet om du gör ditt. Rak och ärlig — som en lektionshäst ska vara.",
    kennedy:"Kennedy är ung och allt är på riktigt. Visa att världen är ofarlig."};
  const motiv=MOTIV[val]?S("tilldel.motiv_"+val,MOTIV[val])
    /* Första dagen har man inte ridit senast. Standardmotiveringen
       nedan förutsätter ett förra pass, och Jack hade ingen egen rad —
       han fick alltså en replik som inte stämde på dagen han delas ut. */
    :(forstaOrdinarie?S("tilldel.motiv_forsta","Din första dag. Jack är känslig men ärlig — är du lugn, är Jack lugn.")
      :S("tilldel.motiv_std","Rid som du red senast — fast bättre."));
  const tavMotiv=G.tavling?(G.tavling.typ==="hoppning"
    ?S("tilldel.tav_hopp",`Tävlingsdag — ${G.tavling.klass.namn} i Påskhoppet. Du rider ${h.namn}. Stallet gör ${h.namn} redo — du rider lugnt och rakt mot varje hinder.`,typeof klassNamn==="function"?klassNamn(G.tavling.klass):G.tavling.klass.namn,h.namn,h.namn)
    :S("tilldel.tav_dressyr",`Tävlingsdag — dressyr LC i ridhuset. Du rider ${h.namn}. Ren ridning slår djärv ridning i dag.`,h.namn)):null;
  const minne=hastminne(val);
  const EGENHET={radd_for_spo:"är rädd för spö — det står på hästlistan. Låt bli spöet.",
    blaser_upp_magen:"blåser upp magen när du gjordar. Vänta en stund och dra åt igen innan du sitter upp.",
    kittlig:"är kittlig — rykta med lugna, långsamma drag, annars registreras de inte.",
    svarfangad:"är svårfångad i hagen. Drar hästen sig undan: stå still och gå lugnt fram en gång till."};
  const egenheter=Object.keys(h.flaggor||{}).filter(f=>EGENHET[f])
    .map(f=>S("tilldel.egen_"+f,`${h.namn} ${EGENHET[f]}`,h.namn));
  const trott=minne.pass>0&&minne.sistaPassNr===SPAR.pass;
  const rehab=!!minne.rehab;
  const form=typeof minne.sistaForm==="number"?S("tilldel.minne_form",` · dagsform senast ${dec(minne.sistaForm)}`,dec(minne.sistaForm)):"";
  overlay(true,`
  <span class="lbl">${G.tavling?S("tilldel.lbl_tavling","Tävlingsdag · ridläraren fördelar hästarna"):S("tilldel.lbl","Ridläraren fördelar hästarna")}</span>
  <h1 style="margin-top:8px">${S("tilldel.du_far",`Du får ${h.namn}`,h.namn)}</h1>
  <div class="hcard">
    <div style="flex:1">
      <div class="n">${h.namn}</div>
      <div class="k">”${SPRAKET === "en" && h.beskEn ? h.beskEn : h.besk}”</div>
      <div class="tr">
        <span>${S("tilldel.kanslighet","Känslighet")} <b>${dec(h.kanslighet)}</b></span>
        <span>${S("tilldel.forlater","Förlåter")} <b>${dec(h.forlatande)}</b></span>
        <span>${S("tilldel.framat","Framåt")} <b>${dec(h.framatbjudning)}</b></span>
        <span>${S("tilldel.maxhojd","Maxhöjd")} <b>${dec(h.maxhojd)} m</b></span>
      </div>
      <div class="why">”${tavMotiv||motiv}”</div>
      ${minne.pass>0?`<div class="dim" style="font-size:12px;margin-top:8px">${S("tilldel.minne",
        `Ni har ridit ${minne.pass} pass ihop — ${h.namn} minns dig (rang ${dec(minne.rang)})${form}.`,
        minne.pass,h.namn,dec(minne.rang),form)}</div>`
        :`<div class="dim" style="font-size:12px;margin-top:8px">${S("tilldel.forsta_mote","Första gången ni möts.")}</div>`}
    </div>
  </div>
  ${egenheter.map(e=>`<div class="note bad">${e}</div>`).join("")}
  ${rehab?`<div class="note" style="font-size:13px"><b class="gold">${S("tilldel.rehab_rubrik","Vägen tillbaka:")}</b> ${S("tilldel.rehab",`${h.namn} är åter i tjänst efter sin skada. Första passet rids försiktigt — bara skritt och trav, säger ridläraren.`,h.namn)}</div>`:""}
  ${trott?`<div class="note" style="font-size:13px">${S("tilldel.trott",`${h.namn} gick lektion alldeles nyss och är inte utvilad — det kommer märkas på dagsformen.`,h.namn)}</div>`:""}
  <p class="dim" style="font-size:13.5px">${S("tilldel.regel","Du väljer inte häst på en ridskola. Ridläraren tilldelar — att få rida en bättre häst är belöningen. Nästa gång du spelar får du en annan.")}</p>
  <div class="btnrow">
    <button class="btn" id="bGroom">${hastAnvisning(h.namn).kort}</button>
    <button class="btn ghost" id="bAnnan">${S("tilldel.annan","Fråga om en annan häst")}</button>
  </div>`);
  /* Repliken läser PLATSEN (PO 2026-09-06). Den sa förut alltid "går i
     hagen ... ta grimman och hämta honom", oavsett var hästen faktiskt
     stod — det var den sista strängen som fortfarande skickade spelaren
     till hagen efter att uppgiftspanelen hade rättats. */
  document.getElementById("bGroom").onclick=()=>{overlay(false);
    const a=hastAnvisning(h.namn);
    const tacke=G.vader&&G.vader.tacke;
    saga(G.hastPlats==="box"
      ? S("anvisning.star_i_box",`${h.namn} står i sin box inne i stallet${tacke?" — täcket hänger på boxdörren":""}. ${a.hur}`,
          h.namn,tacke?S("anvisning.tacke_box"," — täcket hänger på boxdörren"):"",a.hur)
      : S("anvisning.gar_i_hagen",`${h.namn} går i hagen öster om stallet${tacke?" — med täcke i det här vädret":""}. Ta grimman och hämta ${h.namn}.`,
          h.namn,tacke?S("anvisning.tacke_hage"," — med täcke i det här vädret"):"",h.namn),4);};
  document.getElementById("bAnnan").onclick=()=>{G.seed++;visaTilldelning();
    setTimeout(()=>{const w=document.querySelector(".why");
      if(w&&G.seed%3===0)w.textContent="”"+S("tilldel.nej","Nej. Du rider den du fått. Så fungerar det här.")+"”";},50);};
}

/* ── Skötseln — fyra handgrepp på en canvas ── */
const SK={steg:0,ryktning:new Set(),hovar:[0,0,0,0],sadelX:0.5,gjord:0.1,visitering:0,betsling:0,
  start:0,drar:false,sista:null};
function visaSkotsel(){
  SK.steg=0;SK.ryktning=new Set();SK.hovar=[0,0,0,0];SK.sadelX=0.42;SK.gjord=0.10;
  SK.visitering=0;SK.betsling=0;SK.start=performance.now();
  ryktNollstall();sadelNollstall();visitNollstall();hovNollstall();
  if(typeof introNollstall==="function")introNollstall();
  /* Första passet i livet är förberett av ridläraren. Utan det får en
     nybörjare som trycker "Sitt upp" dagsform 0,35 och fem risker
     samtidigt — utskälld innan hon ridit en meter. */
  const forberett=(typeof introForstaPasset==="function")&&introForstaPasset();
  G.forberettPass=forberett;   // efter-passet säger vad som blir ditt nästa gång
  const h=HORSES[G.hastId];
  /* Egenhet: en häst som blåser upp magen släpper sakta ut luften —
     gjorden glider ner igen tills du drar åt en gång till. */
  if(SK.magTimer){clearInterval(SK.magTimer);SK.magTimer=null;}
  if(h.flaggor&&h.flaggor.blaser_upp_magen)
    SK.magTimer=setInterval(()=>{
      if(SK.gjord>0.30&&!SK.drar){
        SK.gjord=Math.max(0.30,SK.gjord-0.025);
        if(SK.steg===3){dok3();ritaGroom();}
      }},900);
  overlay(true,`
  <span class="lbl">Före lektionen · stallregel 10</span>
  <h1 style="margin-top:6px">Visitera, rykta, kratsa, sadla</h1>
  <p class="dim" style="font-size:13.5px;margin-top:2px">${forberett
    ? `Ridläraren har sadlat och tränsat ${h.namn} åt dig — det som måste sitta rätt. Ryktning och hovar är påbörjade; prova gärna, annars: sitt upp.`
    : `Skickligt, inte länge. Det du gör nu avgör hur ${h.namn} går på lektionen.`}</p>
  <div id="groom">
    <div>
      <canvas id="groomCanvas"></canvas>
      <div id="groomHint"></div>
    </div>
    <div>
      <div class="gstep" data-s="0"><span><span class="gn">1 · Visitera</span><br>mungipor och skav</span><span class="gv" id="gv0">—</span></div>
      <div class="gstep" data-s="1"><span><span class="gn">2 · Rykta</span><br>dra över hela kroppen</span><span class="gv" id="gv1">0 %</span></div>
      <div class="gstep" data-s="2"><span><span class="gn">3 · Kratsa hovar</span><br>alla fyra</span><span class="gv" id="gv2">0/4</span></div>
      <div class="gstep" data-s="3"><span><span class="gn">4 · Sadla</span><br>läge + gjord i bandet</span><span class="gv" id="gv3">—</span></div>
      <div style="margin-top:14px"><button class="btn" id="bKlar">Sitt upp</button></div>
      <div class="dim" style="font-size:12px;margin-top:10px">${forberett
        ? "Sadel och träns är klara — det är det som måste sitta rätt.<br>Resten är ditt nästa gång."
        : "Du kan sitta upp när du vill.<br>Hästen märker vad du hoppade över."}</div>
    </div>
  </div>`);
  for(const el of document.querySelectorAll(".gstep"))
    el.onclick=()=>{SK.steg=+el.dataset.s;hovStang();VIS.oppen=null;
      momentKamTill(SK.steg);groomHint();};
  document.getElementById("bKlar").onclick=avslutaSkotsel;
  initGroomCanvas();momentKamTill(1,true);groomHint();   // hela hästen tills man gått fram
  /* Fyllningen görs EFTER att rutan byggts, så att räknarna visar det
     ridläraren gjort i stället för nollor. */
  if(forberett&&typeof introForberedd==="function"){
    introForberedd();
    /* Räknarna ska visa vad som FAKTISKT är gjort. Med en hårdkodad
       "4/4" på hovar som ligger på 0,55 ljuger rutan om hästen. */
    dok(0,visitKlar()?"klart":`${VIS.sedd.size}/${VISITPUNKT.length}`);
    dok(1,Math.round(ryktAndel()*100)+" %");
    dok(2,SK.hovar.filter(v=>v>0.6).length+"/4");
    dok3(); ritaGroom();
  }
}
function groomHint(){
  const h=HORSES[G.hastId];
  let t=["Gå fram först — hästen ska se dig komma. Sedan de fem ställena i tur och ordning, framifrån och bakåt: ögon, mungipor, sadelläge, gjordläge, ben. De flesta dagar är allt bra, och det är därför man slutar titta.",
    "Tre redskap, i den ordningen: gummiskrapan i cirklar på musklerna, kardborsten i korta drag med hårets riktning, och den mjuka borsten över hela hästen. Ringen runt varje fläck visar vilka redskap som varit där.",
    "Klicka på en hov. Bilden går ner till sulan, och där kratsar du från trakten mot tån — längs fårorna på var sida om strålen. Alla fyra.",
    "Fyra moment i ordning: underlägget högt på manken och bakåt, sadeln bakåt på plats bakom bogbladet, lyft upp underlägget i sadelbommen, och gjorda i tre tag med paus emellan."][SK.steg];
  if(SK.steg===1&&h.flaggor&&h.flaggor.kittlig)
    t+=` OBS: ${h.namn} är kittlig — bara lugna, långsamma drag räknas.`;
  if(SK.steg===3&&h.flaggor&&h.flaggor.blaser_upp_magen)
    t+=` OBS: ${h.namn} blåser upp magen — gjorden glider ner igen. Dra åt en sista gång precis innan du sitter upp.`;
  document.getElementById("groomHint").textContent=t;
  document.querySelectorAll(".gstep").forEach(e=>e.classList.toggle("on",+e.dataset.s===SK.steg));
}
let gcv,gcx,lyftHov=-1;
/* Ankarpunkter på hästen (normaliserade canvaskoordinater) — hästen
   ritas med ritaHastSida: mitt 0.55W, mark 0.88H, mankhöjd 0.52H,
   huvudet åt vänster. */
/* Ryktzonerna och visiteringens punkter bor i moment.js sedan de blev
   egna moment. Här står bara hovarnas lägen och sadelns rätta plats. */
const HOVP=[[0.44,0.85],[0.49,0.85],[0.68,0.85],[0.735,0.85]];
const SADEL_RATT=0.565;
function initGroomCanvas(){
  gcv=document.getElementById("groomCanvas");gcx=gcv.getContext("2d");
  const fit=()=>{const r=gcv.getBoundingClientRect();gcv.width=r.width*DPR;gcv.height=r.height*DPR;
    gcx.setTransform(DPR,0,0,DPR,0,0);ritaGroom();};
  fit();new ResizeObserver(fit).observe(gcv);
  const pos=e=>{const r=gcv.getBoundingClientRect();
    const p=e.touches?e.touches[0]:e;return[(p.clientX-r.left)/r.width,(p.clientY-r.top)/r.height];};
  const ned=e=>{SK.drar=true;SK.sista=pos(e);hantera(pos(e),true);e.preventDefault();};
  const rr=e=>{if(!SK.drar)return;hantera(pos(e),false);SK.sista=pos(e);e.preventDefault();};
  const upp=()=>{SK.drar=false;HOV.sista=null;if(HOV.i<0)lyftHov=-1;ritaGroom();};
  gcv.addEventListener("pointerdown",ned);gcv.addEventListener("pointermove",rr);
  addEventListener("pointerup",upp);
}
function hantera(p,klick){
  /* Hoven först: när närbilden är uppe är det den som tar dragen. */
  if(HOV.i>=0){
    const r=gcv.getBoundingClientRect();
    if(klick&&hovTillbakaTraff(p[0],p[1],r.width,r.height)){hovStang();ritaGroom();return;}
    if(SK.drar)hovDrag(hovTillLokal(p[0],p[1],r.width,r.height));
    dok(2,SK.hovar.filter(v=>v>0.6).length+"/4");
    ritaGroom(); return;
  }
  if(SK.steg===0&&klick){
    const r0=gcv.getBoundingClientRect();
    if(visitKlick(p[0],p[1],r0.width,r0.height)){
      SK.visitering=visitAndel();
      if(VIS.gang>=0&&!VIS.oppen)momentKamTill(0);
      dok(0,visitKlar()?"klart":`${VIS.sedd.size}/${VISITPUNKT.length}`);
      ritaGroom(); return;
    }
  }
  if(SK.steg===1&&klick){
    const r0=gcv.getBoundingClientRect();
    if(ryktKlickChipp(p[0],p[1],r0.width,r0.height)){ritaGroom();return;}
  }
  const[x,y]=momentTillBild(p[0],p[1]);
  if(SK.steg===0&&klick){
    let b=null,bd=0.085;
    for(const v of VISITPUNKT){const d=Math.hypot(x-v.x,y-v.y);if(d<bd){bd=d;b=v;}}
    if(b)visitOppna(b.id);
    else if(VIS.gang>=0&&!VIS.oppen)momentKamTill(0);
    SK.visitering=visitAndel();
    SK.betsling=VIS.sedd.has("mun")?0.9:0.2;
    dok(0,visitKlar()?"klart":`${VIS.sedd.size}/${VISITPUNKT.length}`);
  }
  if(SK.steg===1){
    const fs=SK.sista?momentTillBild(SK.sista[0],SK.sista[1]):null;
    if(SK.drar)ryktDrag([x,y],fs);
    SK.ryktning=new Set();                       // för utvärderingen
    for(let i=0;i<RYKTZON.length;i++)
      if(RY.gjort[i]&&RY.gjort[i].size>=RYKTKRAV[RYKTZON[i].typ].length)SK.ryktning.add(i);
    dok(1,Math.round(ryktAndel()*100)+" %");
  }
  if(SK.steg===2&&klick){
    /* Klicka på en hov: bilden zoomar in på sulan och kratsandet sker
       där, inte som ett drag längs benet i profil. */
    let bi=-1,bd=0.075;
    for(let i=0;i<4;i++){const d=Math.hypot(x-HOVP[i][0],y-HOVP[i][1]);
      if(d<bd){bd=d;bi=i;}}
    if(bi>=0&&SK.hovar[bi]<1){lyftHov=bi;hovOppna(bi);}
    dok(2,SK.hovar.filter(v=>v>0.6).length+"/4");
  }
  if(SK.steg===3){
    const fs=SK.sista?momentTillBild(SK.sista[0],SK.sista[1]):null;
    sadelDrag([x,y],SK.drar?fs:null,klick);
    dok3();
  }
  ritaGroom();
}
function dok(i,v){const el=document.getElementById("gv"+i);if(el)el.textContent=v;}
function dok3(){
  const lage=1-clamp(Math.abs(SK.sadelX-SADEL_RATT)/0.16,0,1);
  const gOk=SK.gjord>=0.42&&SK.gjord<=0.74;
  dok(3,(lage>0.7?"läge ✓":"läge ✗")+(SA.mankfri?" manke ✓":" manke ✗")
    +(gOk&&SA.tag>=3?" gjord ✓":" gjord ✗"));
}
function ritaGroom(){
  const W=gcv.clientWidth,H=gcv.clientHeight,h=HORSES[G.hastId];
  gcx.clearRect(0,0,W,H);
  // stallmiljö bakom: varmt golv och väggpanel
  const gr=gcx.createLinearGradient(0,0,0,H);
  gr.addColorStop(0,"#3A342C"); gr.addColorStop(0.72,"#4A423A"); gr.addColorStop(0.73,"#6E6152"); gr.addColorStop(1,"#5E5346");
  gcx.fillStyle=gr; gcx.fillRect(0,0,W,H);
  gcx.strokeStyle="rgba(0,0,0,.12)"; gcx.lineWidth=1;
  for(let i=1;i<8;i++){gcx.beginPath();gcx.moveTo(W*i/8,0);gcx.lineTo(W*i/8,H*0.72);gcx.stroke();}
  /* Utsnittet för momentet. Allt som ritas i bildens koordinater ligger
     innanför — hästen, zonerna och markörerna. */
  gcx.save();
  gcx.translate(W/2,H/2); gcx.scale(KAM.s,KAM.s); gcx.translate(-KAM.x*W,-KAM.y*H);
  // hästen i profil, huvudet åt vänster
  ritaHastSida(gcx, W*0.55, H*0.88, H*0.52, -1, h.farg, h.man, {pose:"sta"});
  /* Ryktzonerna. Varje zon är en ring delad i lika många bågar som den
     kräver redskap, och bågen tänds när det redskapet varit där. */
  if(SK.steg===1)for(let i=0;i<RYKTZON.length;i++){
    const z=RYKTZON[i], krav=RYKTKRAV[z.typ], r=W*0.040;
    gcx.fillStyle="rgba(230,228,222,.09)";
    gcx.beginPath();gcx.arc(W*z.x,H*z.y,r,0,Math.PI*2);gcx.fill();
    for(let k=0;k<krav.length;k++){
      const gjort=RY.gjort[i]&&RY.gjort[i].has(krav[k]);
      const red=RYKTREDSKAP.find(v=>v.id===krav[k]);
      gcx.beginPath();
      gcx.arc(W*z.x,H*z.y,r*1.22,-Math.PI/2+k*2*Math.PI/krav.length+0.10,
        -Math.PI/2+(k+1)*2*Math.PI/krav.length-0.10);
      gcx.lineWidth=3.2; gcx.strokeStyle=gjort?red.farg:"rgba(230,228,222,.16)";
      gcx.stroke();
    }
  }

  // hovar
  if(SK.steg===2){
    for(let i=0;i<4;i++){const[hx,hy]=HOVP[i];
      gcx.fillStyle=SK.hovar[i]>0.6?"rgba(127,180,137,.85)":lyftHov===i?"rgba(214,174,60,.9)":"rgba(240,238,232,.35)";
      gcx.beginPath();gcx.arc(W*hx,H*hy+(lyftHov===i?-H*0.05:0),W*0.024,0,Math.PI*2);gcx.fill();}}
  // sadel
  if(SK.steg===3){
    /* Underlägget ligger först, sadeln kommer i fas 1. */
    gcx.fillStyle=SA.fas>=1?"rgba(240,238,232,.90)":"rgba(240,238,232,.65)";
    gcx.beginPath();
    gcx.ellipse(W*(SA.fas>=1?SADEL_RATT:SA.ux),H*0.352,W*0.088,H*0.070,0,0,Math.PI*2);
    gcx.fill();
    if(SA.fas<1){ gcx.restore(); ritaSadel(gcx,W,H); return; }
    const sx=W*SK.sadelX;
    const ok=Math.abs(SK.sadelX-SADEL_RATT)<0.11;
    gcx.fillStyle=ok?"rgba(107,160,117,.92)":"rgba(214,174,60,.92)";
    gcx.beginPath();gcx.ellipse(sx,H*0.345,W*0.068,H*0.055,0,0,Math.PI*2);gcx.fill();
    gcx.strokeStyle=gcx.fillStyle;gcx.lineWidth=5;
    gcx.beginPath();gcx.moveTo(sx,H*0.39);gcx.quadraticCurveTo(sx-W*0.01,H*0.52,sx,H*0.62);gcx.stroke();
    // rätt läge-markering
    gcx.strokeStyle="rgba(240,238,232,.4)";gcx.setLineDash([4,5]);gcx.lineWidth=1.5;
    gcx.beginPath();gcx.moveTo(W*SADEL_RATT,H*0.22);gcx.lineTo(W*SADEL_RATT,H*0.56);gcx.stroke();gcx.setLineDash([]);
    // gjordmätare
    gcx.fillStyle="rgba(11,13,16,.85)";gcx.fillRect(W*0.2,H*0.90,W*0.6,10);
    gcx.fillStyle="rgba(127,180,137,.35)";gcx.fillRect(W*0.2+W*0.6*0.42,H*0.90,W*0.6*0.32,10);
    gcx.fillStyle="#D6AE3C";gcx.fillRect(W*0.2,H*0.90,W*0.6*SK.gjord,10);
    gcx.fillStyle="#8E939B";gcx.font='10px "IBM Plex Mono",monospace';gcx.textAlign="center";
    gcx.fillText("GJORD — dra hit",W*0.5,H*0.90-6);
    if(SA.mankfri){                              // manken fri: bommen markerad
      gcx.strokeStyle="rgba(127,180,137,.85)";gcx.lineWidth=2.5;
      gcx.beginPath();gcx.arc(sx,H*0.315,W*0.030,0,Math.PI*2);gcx.stroke();
    }
  }
  gcx.restore();
  if(SK.steg===0)ritaVisit(gcx,W,H);
  if(SK.steg===1)ritaRykt(gcx,W,H);
  if(SK.steg===3)ritaSadel(gcx,W,H);
  /* Hovens närbild ligger över allt annat — den är ett eget moment. */
  ritaHov(gcx,W,H);
}
function avslutaSkotsel(){
  if(SK.magTimer){clearInterval(SK.magTimer);SK.magTimer=null;}
  const tid=(performance.now()-SK.start)/1000;
  // stallron byggs i boxen: mockat och rätt foder ger en lugnare häst
  const sys=G.sysslor||{mockat:0,fodrat:0};
  G.stallro=clamp(0.72+0.14*sys.mockat+0.14*sys.fodrat,0,1);
  const res=utvarderaSkotsel({
    visitering:SK.visitering, ryktning:ryktAndel(),
    hovar:SK.hovar,
    /* Sadelläget är inte bara var sadeln hamnade. En sadel som ligger
       rätt men med underlägget nedtryckt i manken, eller en gjord som
       drogs i ett enda tag, är inte en sadlad häst. */
    sadellage:(1-clamp(Math.abs(SK.sadelX-SADEL_RATT)/0.16,0,1))
      *(SA.mankfri?1:0.62)*(SA.tag>=3?1:SA.tag>=2?0.86:0.70),
    gjord:SK.gjord, betsling:SK.betsling, tid,
  },HORSES[G.hastId].forlatande,G.stallro);
  /* Individen: gårdagens skötsel sitter i kroppen, och en häst som
     gick lektion nyss är inte utvilad. */
  /* Skärmens text på spelarens språk (#370). Svenskan står kvar som
     reserv och är den text som stod här före ändringen; decimalkomma bara
     på svenska. Regler och siffror är orörda. */
  const S=(n,sv,...a)=>typeof tSpr==="function"?tSpr(n,...a):sv;
  const dec=(v,d)=>{const t=v.toFixed(d);return typeof window!=="undefined"&&window.SPRAKET==="en"?t:t.replace(".",",");};
  const m0=hastminne(G.hastId);
  const trott=m0.pass>0&&m0.sistaPassNr===SPAR.pass;
  let igarRad=S("skotres.igar_forsta","första passet på länge"), vilaRad=S("skotres.vila_utvilad","utvilad");
  if(typeof m0.sistaForm==="number"){
    res.dagsform=clamp(res.dagsform+(m0.sistaForm-0.66)*0.18,0,1);
    const f=dec(m0.sistaForm,2);
    igarRad=m0.sistaForm>=0.72?S("skotres.igar_sitter",f+" — det sitter i",f)
      :m0.sistaForm<0.55?S("skotres.igar_slarv",f+" — slarvet sitter i",f):f;
  }
  if(trott){res.dagsform=clamp(res.dagsform-0.08,0,1);vilaRad=S("skotres.vila_trott","gick lektion nyss (−0,08)",dec(0.08,2));}
  /* Leran från hagen: spolad häst går att sköta, olerad gör det inte. */
  let lerRad=S("skotres.ler_torr","torr efter hagen");
  if(G.spolad>=0.8&&!G.lerig){res.dagsform=clamp(res.dagsform+0.03,0,1);
    lerRad=S("skotres.ler_spolad","avspolad i spiltan (+0,03)",dec(0.03,2));}
  else if(G.lerig){res.dagsform=clamp(res.dagsform-0.09,0,1);
    res.risker.push("lera_kvar");
    lerRad=S("skotres.ler_kvar","lera kvar på benen (−0,09)",dec(0.09,2));
    res.omdomeId="lera";
    res.omdome="Du sköter ingen häst genom leran. Spola av benen i spiltan innan du borstar nästa gång.";}
  /* Fel utrustning räknades men kostade ingenting. Nu gör den det: varje
     vända tillbaka till sadelkammaren är en häst som står uppbunden och
     väntar, och det syns på dagsformen. Priset är litet — poängen är att
     misstaget inte glöms bort utan får ett skäl. */
  let utrRad=S("skotres.utr_ratt","rätt sadel och träns direkt");
  if(G.felUtrustning>0){
    res.dagsform=clamp(res.dagsform-0.03*Math.min(G.felUtrustning,3),0,1);
    const n=G.felUtrustning, avdr=dec(0.03*Math.min(n,3),2);
    utrRad=S(n>1?"skotres.utr_fel_flera":"skotres.utr_fel_en",
      `fel utrustning ${n} gång${n>1?"er":""} (−${avdr}) — hästen stod uppbunden och väntade`,n,avdr);
  }
  /* Att komma rakt bakifrån skrämmer henne, och det sitter i hela
     passet. Det är den enda regeln på en ridskola som kan sluta illa. */
  let gangRad=S("skotres.gang_ok","du gick fram där hästen kunde se dig");
  if(visitSkrammd()){
    res.dagsform=clamp(res.dagsform-0.07,0,1);
    res.risker.push("skrammd_bakifran");
    gangRad=S("skotres.gang_bakifran","du kom rakt bakifrån (−0,07) — hästen rycker till",dec(0.07,2));
  }else if(VIS.gang<0)gangRad=S("skotres.gang_rakt","du gick rakt på utan att hälsa");
  /* Visiteringen ska löna sig, inte bara straffa. Hittade du något och
     sa till får hon en bättre dag — det är hela poängen med att titta. */
  let visRad=S("skotres.vis_inget","inget att anmärka");
  if(visitMissat()){
    if(!res.risker.includes("missat_skav"))res.risker.push("missat_skav");
    visRad=VIS.sedd.has(VIS.fynd)?S("skotres.vis_lat","du såg det och lät det vara")
      :S("skotres.vis_hann","du hann inte gå igenom allt");
  }else if(VIS.fynd){
    res.dagsform=clamp(res.dagsform+0.05,0,1);
    visRad=S("skotres.vis_hittade","du hittade det och sa till (+0,05)",dec(0.05,2));
  }
  G.dagsform=res.dagsform;G.sadellage=res.sadellage;G.skotselRes=res;
  /* Skötseln ger hästkunskap. Måttet är dagsformen du lyckades lämna
     hästen i — det är den enda siffra som säger något om hur väl du
     faktiskt skötte henne, och den syns redan på skärmen. */
  {const foreSk=(typeof fard==="function")?fard().skotsel:0;
   const steg=fardighetSkotsel(res.dagsform);
   if(typeof passSkotsel==="function")
     passSkotsel(foreSk,(typeof fard==="function")?fard().skotsel:0,res);
   if(steg&&typeof visaFardighetsSteg==="function")
     setTimeout(()=>visaFardighetsSteg(steg),900);}
  /* Humöret sätts en gång, här, av skötseln du just gjort och av vad ni
     har ihop sedan tidigare. Sedan ligger det fast under passet. */
  G.humor=dagensHumor(G.hastId);
  G.ride=nyState(G.dagsform,hastminne(G.hastId).rang,G.sadellage);
  /* Hjälpfiltret i neutralläge innan första bildrutan — se
     ridNollstallHjalp() i src/game.js. */
  if(typeof ridNollstallHjalp==="function")ridNollstallHjalp();
  initNPC();
  G.px=10;G.py=52;G.rikt=-Math.PI/2;
  const hn=HORSES[G.hastId].namn;
  /* Riskernas id visas som text; ett okänt id faller tillbaka på det
     gamla sättet (understreck blir mellanslag). */
  const riskTxt=id=>S("skotres.risk_"+id,id.replaceAll("_"," "));
  overlay(true,`
  <span class="lbl">${S("skotres.lbl","Ridläraren tittar på "+hn,hn)}</span>
  <p class="humor">${humorText(G.hastId,G.humor)}</p>
  <h1 style="margin-top:8px" ${res.dagsform<0.55?'class="red"':""}>”${res.omdomeId?S("skotres.omd_"+res.omdomeId,res.omdome):res.omdome}”</h1>
  <table><tbody>
    <tr><td>${S("skotres.dagsform","Dagsform")}</td><td class="num">${dec(res.dagsform,2)}</td></tr>
    <tr><td>${S("skotres.sadellage","Sadelläge")}</td><td class="num">${dec(res.sadellage,2)}</td></tr>
    <tr><td>${S("skotres.risker","Risker under lektionen")}</td><td class="num">${res.risker.length?res.risker.map(riskTxt).join(", "):S("skotres.inga","inga")}</td></tr>
    <tr><td>${S("skotres.igar","Gårdagens dagsform")}</td><td class="num">${igarRad}</td></tr>
    <tr><td>${S("skotres.vila","Vila")}</td><td class="num">${vilaRad}</td></tr>
    <tr><td>${S("skotres.benen","Benen efter hagen")}</td><td class="num">${lerRad}</td></tr>
    <tr><td>${S("skotres.utrustning","Utrustningen")}</td><td class="num">${utrRad}</td></tr>
    <tr><td>${S("skotres.framgang","Framgången till hästen")}</td><td class="num">${gangRad}</td></tr>
    <tr><td>${S("skotres.visitering","Visiteringen")}</td><td class="num">${visRad}</td></tr>
    <tr><td>${S("skotres.mockad","Boxen mockad")}</td><td class="num">${Math.round(sys.mockat*100)} %</td></tr>
    <tr><td>${S("skotres.fodrat","Fodrat efter schema")}</td><td class="num">${Math.round(sys.fodrat*100)} %</td></tr>
    <tr><td>${S("skotres.stallro","Stallro")}</td><td class="num">${dec(G.stallro,2)}</td></tr>
    <tr><td>${S("skotres.tid","Tid i stallet")}</td><td class="num">${Math.round(tid)} s</td></tr>
  </tbody></table>
  ${sys.mockat<0.99||sys.fodrat<0.99?`<div class="note bad" style="font-size:13px">${
    sys.mockat<0.99?S("skotres.ej_mockat","Boxen är inte färdigmockad. "):""}${
    sys.fodrat<0.99?S("skotres.ej_fodrat","Fodringen stämmer inte med schemat. "):""}${S("skotres.oreda","Det sänker stallron — hästen känner av oredan.")}</div>`:""}
  <p class="dim" style="font-size:13.5px">${S("skotres.varfor","Dagsformen skalar hela avsprångskvaliteten i hoppningen, och sadelläget sätter tak på lösgjordheten. Det är därför de tjugo minuterna före lektionen finns.")}</p>
  <div class="btnrow"><button class="btn" id="bLek">${S("skotres.led_ut","Led "+hn+" ut till lektionen",hn)}</button></div>`);
  document.getElementById("bLek").onclick=()=>{overlay(false);
    G.hastPlats="leds";VD.spår.length=0;
    const gIdx=GRUPPSTEGE.indexOf(G.grupp);
    saga(gIdx>=5
      ?S("skotres.saga_ut_skog","Led hästen ut. I dag kan ni ta lektionen i ridhuset eller rida fritt på utebanan — eller sitta upp för uteritt på skogsstigen.")
      :S("skotres.saga_ut","Led hästen ut. I dag kan ni ta lektionen i ridhuset eller rida fritt på utebanan."),4.5);};
}

/* ── Resultatet ── */
/* ── #273 S3 (T1): EFTERVÅRDEN ÄR ETT VAL ─────────────────────────
   Efter avsittningen i huvudvägen: «Stallet tar hand om henne» eller «Ta
   hand om henne själv». Reglerna bor i `Efter` (src/forberedelse.js, porten
   av Roblox Pass.handlingar); den här funktionen ritar och skickar.

   Egen eftervård är tre handlingar, en i taget, och stallet finns kvar som
   väg ut hela tiden. Den lilla positiva effekten läggs på hästens
   förtroende (webbens relation) när eftervården är klar — stallets hand
   ger noll, och det är golvet, inte ett avdrag.

   PASSET RÄKNAS HÄR, när valet är gjort — inte vid avsittningen. Samma
   ordning som Roblox (`GameplayService.avslutaPass` efter eftervården):
   den som sitter av och lämnar vid valet har inte avslutat passet. */
const EFTER_TEXT={
  sadla_av:{knapp:()=>tSpr("eftervard.sadla_av"),text:()=>tSpr("eftervard.sadla_av_text")},
  transa_av:{knapp:()=>tSpr("eftervard.transa_av"),text:()=>tSpr("eftervard.transa_av_text")},
  ta_hand:{knapp:()=>tSpr("eftervard.ta_hand"),text:()=>tSpr("eftervard.ta_hand_text")},
};
function efterKlar(dom){
  const e=G.efter, andel=Efter.egenAndel(e);
  /* Först passet (en gång — `raknaPass` bär kvittot), sedan den lilla
     bonusen ovanpå det passet gav. `e.bonus` är vad som faktiskt lades på,
     för redovisningen och för provet. */
  if(typeof raknaPass==="function")raknaPass(dom);
  e.bonus=0;
  if(andel>0&&typeof SPAR!=="undefined"&&SPAR&&SPAR.fortroende&&SPAR.fortroende[e.hastId]){
    const m=SPAR.fortroende[e.hastId], fore=m.rang??0.45;
    m.rang=clamp(fore+Efter.BONUS*andel,0,1);
    e.bonus=m.rang-fore;
    if(typeof sparaRyttare==="function"){
      const sparat=sparaRyttare();
      if(G.passRes)G.passRes.sparat=sparat;
    }
  }
  visaResultat(dom);
}
function visaEftervard(dom){
  const e=G.efter;
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const sv=typeof SPRAKET==="undefined"||SPRAKET!=="en";
  const hd=Efter.nastaHandling(e);
  const sjalv=e.sjalv||Efter.borjad(e);
  const T=hd&&EFTER_TEXT[hd.id];
  /* Kunskapslagret: handlingens moment med kanonens egna meningar. Stängt
     tills spelaren öppnar det. */
  const kunskap=sjalv&&hd?hd.moment.map(m=>`${(!sv&&m.namnEn)||m.namn} — ${(!sv&&m.textEn)||m.text}`):[];
  overlay(true,`
  <span class="lbl">${esc(tSpr("hud.ta_hand_om_henne"))}</span>
  <h1 style="margin-top:8px" id="efterText">${esc(sjalv&&T?T.text():tSpr("eftervard.val_text"))}</h1>
  ${kunskap.length?`<details class="note" style="font-size:13px"><summary>${esc(tSpr("handling.kunskap"))}</summary>
    <ul style="margin:6px 0 0 18px">${kunskap.map(t=>`<li>${esc(t)}</li>`).join("")}</ul></details>`:""}
  <div class="btnrow">
    ${sjalv&&T
      ?`<button class="btn" id="bEfterHandling" data-handling="${hd.id}">${esc(T.knapp())}</button>
        <button class="btn ghost" id="bEfterStallet">${esc(tSpr("eftervard.stallet_resten"))}</button>`
      :`<button class="btn" id="bEfterStallet">${esc(tSpr("eftervard.stallet"))}</button>
        <button class="btn ghost" id="bEfterSjalv">${esc(tSpr("eftervard.sjalv"))}</button>`}
  </div>`);
  const bS=document.getElementById("bEfterStallet");
  if(bS)bS.onclick=()=>{Efter.stallet(e);efterKlar(dom);};
  const bJ=document.getElementById("bEfterSjalv");
  if(bJ)bJ.onclick=()=>{e.sjalv=true;visaEftervard(dom);};
  const bH=document.getElementById("bEfterHandling");
  if(bH)bH.onclick=()=>{
    const r=Efter.utforHandling(e,bH.dataset.handling);
    if(!r[0]){saga(typeof skAvslag==="function"?skAvslag(r):tSpr(r[1]),3);return;}
    if(e.klar)efterKlar(dom);else visaEftervard(dom);
  };
}

/* ── #273 S2 (A3): TILLBAKA TILL STEGKORTET, inte till den gamla skötseln ──
   «Samma häst igen» och «Rid igen — ny häst» öppnade förut `visaSkotsel`
   (det gamla minispelet, med straff för den som hoppade över) och
   ridlärarens `visaTilldelning`. Nu går båda till samma väg som första
   gången: hästen i sin box, stegkortet med «Rida nu» eller «själv».

   En ny häst väljs med tilldelningens egen regel (rotationen förbi den hon
   just red och förbi dem som vilar). En vilande häst delas aldrig ut. */
function ridIgenMed(id){
  overlay(false);hudLage("gang");
  if(!id||!sattAktivHast(id)){
    G.hastId=null;G.skotselRes=null;
    gaTill("stallinne",{x:7.5,y:40,rikt:-Math.PI/2});
    saga(tSpr("spel.ingen_hast"),5);
    return false;
  }
  const b=(typeof hittaBox==="function"&&hittaBox(id))||{dorr:[7.5,40]};
  gaTill("stallinne",{x:7.5,y:b.dorr[1],rikt:0});
  saga(tSpr("spel.dagens_hast",HORSES[id].namn),4);
  return true;
}
function nastaHastEfter(nuvarande){
  const vilande={},upptagna={};
  for(const id of Object.keys(HORSES))
    if(typeof hastVilarForSkada==="function"&&hastVilarForSkada(id))vilande[id]=true;
  if(nuvarande)upptagna[nuvarande]=true;
  return tilldelaLedig(tilldelningsId(),upptagna,vilande,null)
    ||tilldelaLedig(tilldelningsId(),{},vilande,null);
}

function visaResultat(dom){
  /* #273 S3: i huvudvägen kommer eftervårdens val först. */
  if(dom&&dom.p3&&G.efter&&!G.efter.klar&&typeof Efter!=="undefined"){visaEftervard(dom);return;}
  const h=HORSES[G.hastId];
  const inv=Object.values(G.betyg);
  const snitt=inv.length?inv.reduce((a,b)=>a+b,0)/inv.length:0;
  const P=G.passRes||{forv:Skala.FORVANTAN[G.grupp]??0.55,godkand:false,uppflyttad:false,
    gruppNamn:gruppNamn(G.grupp),poang:0};
  const forv=P.forv;
  const mvNamn=m=>typeof momentVisning==="function"?momentVisning(m).namn:m.namn;
  const radNamn=k=>{const m=(G.lektion||[]).find(x=>x.id===k);return m?mvNamn(m):k;};
  /* Skärmens text på spelarens språk (#368). Svenskan står kvar som
     reserv och är den text som stod här före ändringen; decimalkomma bara
     på svenska. Momentens namn visas genom momentVisning (#426). */
  const S=(n,sv,...a)=>typeof tSpr==="function"?tSpr(n,...a):sv;
  const dec=(v,d)=>{const t=v.toFixed(d);return typeof window!=="undefined"&&window.SPRAKET==="en"?t:t.replace(".",",");};
  let momRows="";
  for(const k in G.betyg)momRows+=`<tr><td>${radNamn(k)}</td><td class="num">${dec(G.betyg[k],2)}</td></tr>`;
  const domRows=(dom.rader||dom.protokoll.map(sv=>({sv})))
    .map(r=>`<li>${typeof domRad==="function"?domRad(r):r.sv}</li>`).join("");
  const omdome= P.uppflyttad?S("lekres.uppflyttad",`Det där satt. Från och med nästa vecka rider du i ${P.gruppNamn}.`,P.gruppNamn)
    : dom.utesluten?S("lekres.ute",`Det blev inte er dag. ${h.namn} förtjänade en lugnare ritt — vi tar det igen nästa vecka.`,h.namn)
    : !G.hadeBana?(snitt>=forv?S("lekres.bra","Bra ridet. Ridningen håller för din grupp — fortsätt så.")
      :S("lekres.vidare","Vi jobbar vidare. Snittet nådde inte gruppens förväntan idag — läs övningarna i träningsboken."))
    : dom.totalfel===0&&snitt>=forv?S("lekres.felfri_upp","Felfritt, och du red vägen — inte hindren. Jag flyttar upp dig en grupp efter jul.")
    : dom.totalfel===0?S("lekres.felfri_stokig","Felfritt! Men ridningen mellan hindren var stökigare än resultatet. Vi jobbar vidare där.")
    : snitt>=forv?S("lekres.fel_haller",`${dom.totalfel} fel, men ridningen håller. Felen försvinner när distanserna sätter sig.`,dom.totalfel)
    : S("lekres.fel",`${dom.totalfel} fel. Titta mindre på hindret och mer på vägen dit.`,dom.totalfel);
  /* P3: ritten i huvudvägen bedömer inga moment. Då visas inget snitt,
     ingen momenttabell och ingen uppflyttningsrad — bara att passet är
     klart. Sammanfattningen, eftervården i ordning och «Passet är klart»
     är P4 (docs/P3-RIDING-PANEL-LESSON-MENU-CONTRACT.md § 9). */
  const p3=!!dom.p3;
  const detaljer=typeof efterPassHTML==="function"?efterPassHTML():"";
  const egen=p3&&G.efter?Efter.egenAndel(G.efter):0;
  const nasta=p3&&typeof Lektionsmeny!=="undefined"?Lektionsmeny.nastaPass():null;
  overlay(true,`
  <span class="lbl">${p3?tSpr(P.sparat?"hud.passet_sparat":"hud.passet_osparat"):S("lekres.lbl","Efter lektionen")}</span>
  <h1 style="margin-top:8px">”${p3?tSpr("hud.bra_jobbat"):omdome}”</h1>
  ${nasta?`<p class="note" id="nastaPass">${nasta}</p>`:""}
  ${p3&&G.efter?`<p class="note" id="efterUtfall" style="font-size:14px">${
    tSpr(egen===1?"eftervard.egen_klar":egen>0?"eftervard.delad_klar":"eftervard.stallet_klar")}</p>`:""}
  ${p3?"":detaljer}
  <div style="display:${p3?"none":"grid"};grid-template-columns:1fr 1fr;gap:22px;margin-top:10px">
    <div>
      ${G.hadeBana?`<div class="lbl" style="margin-bottom:6px">${S("lekres.prot","Protokoll — bedömning A, låg klass")}</div>
      <ul style="font-size:13px;font-family:'IBM Plex Mono',monospace;line-height:1.7">${domRows||"<li>—</li>"}</ul>
      <table><tbody>
        <tr><td>${S("lekres.hinderfel","Hinderfel")}</td><td class="num">${dom.hinderfel}</td></tr>
        <tr><td>${S("lekres.tid","Tid")}</td><td class="num">${dec(dom.tid,1)} s</td></tr>
        <tr><td>${S("lekres.resultat","Resultat")}</td><td class="num">${dom.utesluten?S("lekres.utesluten","UTESLUTEN"):S("lekres.antal_fel",dom.totalfel+" fel",dom.totalfel)}</td></tr>
      </tbody></table>`
      :`<div class="lbl" style="margin-bottom:6px">${S("lekres.dagens","Dagens lektion — "+gruppNamn(P.riddenGrupp||G.grupp),gruppNamn(P.riddenGrupp||G.grupp))}${
        {utebana:S("lekres.plats_utebana"," · uteridbanan"),stig:S("lekres.plats_stig"," · uteritt på skogsstigen")}[G.plats]||""}</div>
      <ul style="font-size:13px;line-height:1.8">${(G.lektion||[]).map(m=>`<li>${mvNamn(m)}</li>`).join("")}</ul>
      <p class="dim" style="font-size:12.5px">${S("lekres.hopp_forst","Hoppning kommer först i hoppgruppen — vägen dit går genom utbildningsskalan.")}</p>`}
    </div>
    <div>
      <div class="lbl" style="margin-bottom:6px">${S("lekres.inverkan",`Inverkan per moment (förväntan ${P.riddenNamn||gruppNamn(G.grupp)}: ${dec(forv,2)})`,P.riddenNamn||gruppNamn(G.grupp),dec(forv,2))}</div>
      <table><tbody>${momRows}
        <tr><td><b style="color:var(--ink)">${S("lekres.snitt","Snitt")}</b></td><td class="num" style="color:${snitt>=forv?"var(--ok)":"var(--crit)"}">${dec(snitt,2)}</td></tr>
      </tbody></table>
      ${P.uppflyttad?`<div class="note" style="font-size:14px"><b class="gold">${S("lekres.uppflyttad_rub","UPPFLYTTAD.")}</b>
        ${S("lekres.uppflyttad_txt",`Du rider nu i <b>${P.gruppNamn}</b> — nya hästar väntar i rotationen.`,`<b>${P.gruppNamn}</b>`)}</div>`
        :`<div class="note" style="font-size:13px">${P.godkand
          ?S("lekres.godkant",`Godkänt pass — snittet höll gruppens förväntan. Uppflyttning: <b class="gold">${P.poang}/2</b>.`,`<b class="gold">${P.poang}/2</b>`)
          :S("lekres.krav",`Uppflyttning kräver snitt över gruppens förväntan (${dec(forv,2)}) utan uteslutning. Just nu: ${P.poang}/2.`,dec(forv,2),`${P.poang}/2`)}</div>`}
      ${P.skada?`<div class="note bad" style="font-size:13px">${S("lekres.skada",`Efter lektionen visar ${h.namn} <b>${P.skada.namn}</b>.`,h.namn,`<b>${P.skada.namn}</b>`)}
        ${S("lekres.vila",`${HORSES[P.skada.hast]?HORSES[P.skada.hast].namn:"Hästen"} sätts på vila i ${P.skada.passKvar} pass — och första passet tillbaka blir bara skritt och trav.`,
          HORSES[P.skada.hast]?HORSES[P.skada.hast].namn:S("lekres.hasten","Hästen"),P.skada.passKvar)}
        ${S("lekres.visitera","Nästa gång: visitera och kratsa ordentligt <em>före</em> lektionen.",`<em>${S("lekres.fore","före")}</em>`)}</div>`:""}
    </div>
  </div>
  <div class="btnrow">
    <button class="btn" id="bIgen">${tSpr("hud.ritt_ny")}</button>
    <button class="btn ghost" id="bSamma">${tSpr("hud.ritt_samma")}</button>
  </div>
  ${p3&&detaljer?`<details id="passDetaljer" class="note"><summary>${tSpr("hud.ritt_detaljer")}</summary>
    <div lang="${typeof SPRAKET!=="undefined"&&SPRAKET==="en"?"en":"sv"}">${detaljer}</div></details>`:""}`);
  if(typeof kopplaEfterPass==="function")kopplaEfterPass();
  /* #273 S2 (A3): båda knapparna leder till stegkortet vid boxen. */
  document.getElementById("bIgen").onclick=()=>{
    const forra=G.hastId;
    G.seed++;nollstall();G.efter=null;
    ridIgenMed(nastaHastEfter(forra));};
  document.getElementById("bSamma").onclick=()=>{
    const samma=G.hastId;
    const vilar=typeof hastVilarForSkada==="function"&&hastVilarForSkada(samma);
    nollstall();G.efter=null;
    if(vilar){G.seed++;ridIgenMed(nastaHastEfter(samma));return;}
    ridIgenMed(samma);};
}
function nollstall(){
  /* `nollstall` rör INTE var hästen är: den nollar ritten, inte
     platsen. Förut stod `G.leder=false` här och kunde knuffa läget. */
  G.auto=false;G.sysslor={mockat:0,fodrat:0};G.plats="ridhus";
  G.kappa=0;G.gaitSpar=0;G.gaitFas=0;G.accel=0;G.forraTempo=0;G.banLut=0;G.ryttarPitch=0;G.ryttarRoll=0;
  G._fastDt=0;
  G.varv=null;G.fattning=null;G.visGang=null;G.visCykel=0;G.visFattning=null;
  G.luft=0;G.luftT=0;G.hoppLyft=0;G.hoppVantar=null;G.avsitt=null;
  G.tavling=null;BANA.hojd=0.60;
  G.hinderAktiva=false;G.rivna.clear();G.handelser=[];G.nastaHinder=0;
  G.momentIx=0;G.moment=null;G.betyg={};G.scen="meny";
  /* Ritten nollas — då nollas kameraläget med den (G02-E del 1). */
  if(typeof ridKameraNollstall==="function")ridKameraNollstall("nollstall");
  document.getElementById("protWrap").hidden=true;
  document.getElementById("approach").textContent="";
}
/* Första gången: skapa ryttaren innan menyn. Den som redan har en
   profil ser den aldrig — men kan alltid öppna den från menyn. */
if(typeof jagKlar==="function"&&!jagKlar())visaSkaparen("meny");
else visaMeny();
