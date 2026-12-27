/* ══════════════════════════════════════════════════════════════════
   G02-A — RIDNINGENS TELEMETRI OCH TILLSTÅNDSKONTRAKT (issue #82)

   Det här lagret UPPFINNER INGEN RIDKÄNSLA. Gate 01 byggde redan
   ridkärnan — `Gait`/`stepRide` i src/model.js, ridinputkontraktet
   `RIDIN`/`ridAvsiktTillHjalp` och kurvaturstyrningen i src/game.js,
   den analoga spaken i src/mobil.js, kameran i src/scen3d.js och
   MovementController/Gaits på Roblox-sidan. Ordern i #82 är
   konsolidering, inte omskrivning: "bygg inte om Gate 01 från noll".

   Modulen gör därför tre saker och inget mer:

   1. LÄSER ut den telemetri G02-B/C behöver (gångart, faktisk och
      önskad fart, kurvatur/svängradie, rytm, balans, spänning/fokus,
      hjälperna) ur tillstånd som redan finns. Ren avläsning — den
      ändrar ingenting och kan inte påverka känslan.
   2. Namnger UPPSUTTEN/AVSUTTEN som ett riktigt tillstånd i stället
      för något som bara framgår av vilken scen som är igång.
   3. Skriver ned gångartsövergångarnas kontrakt, så att ett olagligt
      hopp (halt → galopp) går att UPPTÄCKA. Gångarten kommer fortsatt
      ur `Gait.forTempo` med hysteres — kontraktet dömer, det styr
      inte, och kan alltså inte ändra hur ridningen känns.

   Allt som mäts i tiondelar här är samma storheter som Gate 01 mätte,
   så att G02-B/C kan bedöma utförande i stället för att gissa. ── */

/* Lagliga gångartsbyten. Grannbyten i ordningen, plus halt från vad som
   helst (en häst kan stanna ur galopp). Att hoppa halt → trav → galopp
   uppåt utan mellansteg är däremot inte en övergång utan ett glapp. */
const RID_ORDNING = ["halt", "skritt", "trav", "galopp"];
const RID_TILLSTAND = {
  uppsutten: false,
  hast: null,
  plats: null,
  /* Senast sedda gångart, för övergångskontraktet. */
  gangart: "halt",
  glapp: 0,          // räknare: olagliga gångartshopp sedan uppsittning
};

function ridLagligtByte(fran, till) {
  if (fran === till) return true;
  if (till === "halt") return true;                     // stanna får man alltid
  const i = RID_ORDNING.indexOf(fran), j = RID_ORDNING.indexOf(till);
  if (i < 0 || j < 0) return false;
  return Math.abs(i - j) === 1;                         // bara grannsteg uppåt/nedåt
}

function ridSittUpp(hastId, plats) {
  RID_TILLSTAND.uppsutten = true;
  RID_TILLSTAND.hast = hastId || null;
  RID_TILLSTAND.plats = plats || null;
  RID_TILLSTAND.gangart = "halt";
  RID_TILLSTAND.glapp = 0;
  return RID_TILLSTAND;
}
function ridSittAv() {
  RID_TILLSTAND.uppsutten = false;
  RID_TILLSTAND.hast = null;
  RID_TILLSTAND.plats = null;
  return RID_TILLSTAND;
}

/* Följ gångarten och räkna glapp. Anropas av den som redan stegar
   ritten; returnerar den gångart som gäller nu. Dömer, styr inte. */
function ridFoljGangart(gangart) {
  const fran = RID_TILLSTAND.gangart;
  if (gangart !== fran && !ridLagligtByte(fran, gangart)) RID_TILLSTAND.glapp++;
  RID_TILLSTAND.gangart = gangart;
  return gangart;
}

/* HÄSTENS SVAR — de fält i telemetrin som beskriver vad hon GÖR av
   hjälpen, till skillnad från `hjalper`, som är vad ryttaren gör.
   Indelningen är kontraktet G02-C bygger på. */
const RID_SVAR_FALT = ["balans", "energi", "fokus", "spanning", "mjukhet",
  "svarstid", "svarAlder", "paradKvalitet", "paradAlder"];

/* TELEMETRIN. `ride` är RideModel-tillståndet (nyState/stepRide), `aids`
   de utjämnade hjälpvärdena, `extra` det som bara den körande scenen
   känner till: kurvatur, gångartsfas och önskat tempo.

   Fälten är de #82 räknar upp. `balans` och `fokus` finns ännu inte som
   egna storheter i modellen — de härleds ur mjukhet och spänning och är
   märkta som härledda, inte påhittade mätvärden. G02-B ger dem riktiga
   källor; tills dess ljuger de inte om sin proveniens. */
function ridTelemetri(ride, aids, extra) {
  const e = extra || {};
  const g = (typeof Gait !== "undefined" && Gait.G[ride.gangart]) || null;
  const kappa = e.kappa || 0;
  return {
    uppsutten: RID_TILLSTAND.uppsutten,
    hast: RID_TILLSTAND.hast,
    gangart: ride.gangart,
    gangartGlapp: RID_TILLSTAND.glapp,
    fart: ride.tempo,                                   // m/s, faktisk
    onskadFart: e.onskadFart !== undefined ? e.onskadFart : (g ? g.norm : 0),
    kurvatur: kappa,                                    // 1/m, tecknad
    svangradie: Math.abs(kappa) > 0.002 ? 1 / Math.abs(kappa) : Infinity,
    vridhastighet: kappa * ride.tempo,                  // rad/s, faller ur kurvatur × tempo
    rytm: e.fas !== undefined ? e.fas : 0,              // gångartsfas 0–1, ur markförflyttning
    steglangd: ride.steglangd || 0,
    spanning: ride.spanning,
    mjukhet: ride.mjukhet,
    /* ── HÄSTENS SVAR (G02-B punkt 2) ────────────────────────────
       `balans` och `fokus` var HÄRLEDDA: balansen räknades ur kurvatur
       och spänning, fokus var bara 1 − spänning. De var alltså två
       omskrivningar av tillstånd som redan publicerades, och det stod
       de öppet som i `_harledda`.

       Nu är de tillstånd i modellen med egna källor — yttertygelstöd,
       svängens fartkrav, övergångar och spänning för balansen; handens
       stadga, lugnet, utomhus och den lästa halvhalten för fokus — och
       `energi` är ny. Ingen av dem är längre härledd. */
    balans: ride.balans,
    fokus: ride.fokus,
    energi: ride.energi,
    /* HJÄLPERNA I RIDNINGENS ORD (G02-B punkt 1). Axlarna ligger kvar
       oförändrade — de är enhetens språk — och ovanpå dem publiceras
       innertygel, yttertygel, yttertygelstöd, böjsida, vikt och paraden
       som en egen signal. Vad som är härlett ur axlarna och vad som är
       en egen kontroll står i HJALP_HARLEDDA, inte i en kommentar. */
    hjalper: aids
      ? ((typeof hjalpSemantik === "function")
          ? hjalpSemantik(aids)
          : { skankel: aids.skankel, tygel: aids.tygel,
              sits: aids.sits, styrning: aids.styrning })
      : null,
    hjalpHarledda: (typeof HJALP_HARLEDDA !== "undefined") ? HJALP_HARLEDDA.slice() : [],
    /* HJÄLPEN SOM CUE (PO 2026-09-05). `gangart` är vad hästen gör,
       `beddGangart` är vad ryttaren senast bad om. Skiljer de sig pågår
       en övergång, och det är den skillnaden G02-B/C ska kunna läsa —
       en ryttare som ber om trav och får skritt är inte samma sak som en
       som rider skritt med avsikt. */
    beddGangart: ride.beddGangart || ride.malGangart || ride.gangart,
    /* SVARSTIDEN: hur länge hästen tog på sig innan hon började svara på
       den senaste hjälpen, och hur länge sedan det var. Skilj den från
       `overgangstid`, som mäter själva förloppet. Under väntan skiljer
       sig `beddGangart` från `gangart` utan att `iOvergang` är sant —
       hon har hört, men inte börjat. */
    svarstid: ride.svarstid || 0,
    svarAlder: (ride.svarTid !== undefined && ride.svarTid > -90)
      ? Math.max(0, (ride._tid || 0) - ride.svarTid) : null,
    cue: ride.cue || null,                              // framåt · halvhalt · tygel · sits · parad
    /* PARADEN SOM MÄTT HJÄLP (G02-B punkt 1). `parad` i `hjalper` är
       kanalen ryttaren skickar; de här två är vad hästen LÄSTE: hur väl
       samordnad halvhalten var och hur länge sedan den gavs. En
       halvhalt utan skänkel och med en hand utanför kontaktbandet är
       inte samma hjälp som en ridd — och nu syns skillnaden. */
    paradKvalitet: ride.paradKval || 0,
    paradAlder: (ride.paradTid !== undefined && ride.paradTid > -90)
      ? Math.max(0, (ride._tid || 0) - ride.paradTid) : null,
    cueAlder: ride.cueTid !== undefined && ride.cueTid > -90
      ? Math.max(0, (ride._tid || 0) - ride.cueTid) : null,   // s sedan hjälpen gavs
    /* ── TRE TIDER, TRE LÅSTA BETYDELSER (senior review #87) ─────────
       Fältet mätte förut varken det ena eller det andra av vad
       kommentarerna påstod. G02-C ska bedöma timing och mjukhet och får
       inte gissa vilken semantik ett fält har.

         svarstid        begäran → hästen BÖRJAR svara     (ovan)
         overgangstid    förloppets faktiska längd, klockad
         etableringstid  begäran → `gangart` ÄR den beddna

       Etableringen ligger mellan de två: etiketten byter vid BYTPUNKT av
       förloppet. Alla tre mäts; ingen räknas fram ur de andra. */
    overgangstid: ride.overgangstid || 0,
    etableringstid: ride.etableringstid || 0,
    iOvergang: !!(ride.overgang && !ride.overgang.klar),
    /* Tomt sedan G02-B punkt 2: balans och fokus har riktiga källor i
       modellen. Fältet står kvar som kontrakt — nästa härledda storhet
       ska deklareras här och inte smygas in som ett mätvärde. */
    _harledda: [],
    /* ── KONTRAKTET G02-C LÄSER (G02-B punkt 5) ──────────────────────
       Ordern säger att telemetrin ska exponera BÅDE hjälpen och
       responsen. Fältnamnen räcker inte: en läsare måste kunna se VILKA
       fält som är vad, annars får den gissa, och en gissning i ett
       kontrakt är en bugg som väntar.

       `_hjalpFalt` är vad ryttaren gör, `_svarFalt` vad hästen svarar.
       Listorna kommer ur modulerna själva, inte ur en handskriven
       uppräkning, och exporteras till Roblox där paritetsspecen provar
       att båda ytorna publicerar samma indelning. */
    _hjalpFalt: (typeof HJALP_FALT !== "undefined") ? HJALP_FALT.slice() : [],
    _svarFalt: RID_SVAR_FALT.slice(),
  };
}

/* ══════════════════════════════════════════════════════════════════
   STYRKANONEN — EN uppsättning, inget alternativ

   PO-beslut 2026-09-05: A, webbens Gate 01-baseline, är kanon. Den är
   den enda subjektivt provade grunden, och Roblox harmoniseras mot den
   i stället för att två produktfysiker lever vidare.

   Den review-only A/B-switchen (`?ridab=`, `ridSattAB()`, uppsättning B)
   är därmed borta enligt mergevillkoret i
   docs/G02-A-AB-BESLUTSUNDERLAG.md: ingen dold alternativ fysik följer
   med mot merge. Värdena nedan ÄR A, oförändrade — beslutet valde dem,
   det ändrade dem inte.

   Den som vill jämföra en framtida trimning får göra det som ett nytt,
   uttryckligt underlag med eget beslut. Det finns ingen väg att byta
   fysik i en byggd sida längre, och det är avsikten.
   ══════════════════════════════════════════════════════════════════ */

const RID_KANON = {
  /* ── HÄSTENS HALVBREDD MOT SARGEN ────────────────────────────────
     Hur nära sargen hästens MITT kan komma. Talet är hennes halva
     bredd: en ridhäst är 0,60–0,80 m bred över bålen, alltså 0,30–0,40 m
     från mitt till sida. 0,35 ligger mitt i det spannet.

     TALET STOD FÖRUT SOM 0,8 i src/game.js, och det är inte en
     halvbredd — det är nästan en hel hästbredd. Följden var geometrisk
     och träffade ett acceptanskriterium: den fria bredden i en 20 m bred
     ridbana blev 20 − 2 × 0,8 = 18,4 m, och en 20 m volt fick därför per
     definition inte plats. Senior review av #87 fångade att jag skrivit
     ned det som ett faktum om volten i stället för som det det var — en
     följd av ett för stort tal.

     Med en riktig halvbredd blir den fria bredden 19,3 m för hästens
     mitt, och hennes KROPP spänner då 19,3 + 0,7 = 20,0 m. Det är precis
     vad en 20 m volt är: figuren mäts till sargen, inte till hästens
     mittlinje, och hon rider på spåret med kroppen mot sargen.

     [HUMAN GATE] Ändringen flyttar hur nära sargen man kan rida, och det
     är game feel. Den är avsiktlig och mätbar, inte en biverkning. */
  HAST_HALVBREDD: 0.35,
  /* Ridbanans mått, i meter. Standardbanan 20 × 60. */
  BANA_BREDD: 20, BANA_LANGD: 60,
  namn: "Gate 01 — webbens baseline, kanon sedan 2026-09-05",
  kalla: "src/game.js, src/model.js; PO-beslut på #86",
  KAPPA_MAX: 0.42,
  /* Sekunder att lägga sig i bågen, och att räta upp sig ur den. */
  KAPPA_TAU_LAGG: 0.13, KAPPA_TAU_RATA: 0.19,
  /* Hästens VIGHET skalar kurvaturtaket: VIG_BAS + VIG_UTB × utbildning.
     En utbildad häst böjer sig snävare. Samma egenskap och samma tal som
     Roblox (`Agility` är hästens utbildning, se Stallet.luau), Tobias
     beslut A i #479. Webben läste förut hästens känslighet. */
  VIG_BAS: 0.70, VIG_UTB: 0.60,
  GANGSVANG: { halt: 1.00, skritt: 1.00, trav: 0.82, galopp: 0.52 },
  galoppMax: 8.00,
  /* G02-A.1 P3: hur trögt kurvaturen följer styrningen, per gångart.
     Multiplikator på baskonstanterna i game.js. Låg = rättar sig snabbt,
     hög = lägger sig i bågen långsammare och känns vidare.

     Skritten är snävast och kvickast att rätta; galoppen vidast och
     trögast. Det är den enda skillnaden i STYRNING mellan gångarterna
     utöver GANGSVANG, som sätter hur snävt de alls kan svänga — den ena
     är hur snabbt bågen ändras, den andra hur snäv den får bli. */
  SVANGTAU: { halt: 1.00, skritt: 0.85, trav: 1.00, galopp: 1.45 },
  /* G02-A.1 P4: sekunder från rakt till full båge. Talet är inte en
     trimning utan ett TAK på hur fort kurvaturen får ändras, uttryckt
     som en tid: hastighetstaket blir gångartens kurvaturtak delat med
     den här tiden, och skalar därför av sig självt med gångart och med
     hästens smidighet.

     Härlett ur mätningar, inte valt på känsla (tools/styrkansla.mjs,
     max κ̇ i 1/(m·s)):

       insvängning full styrning   skritt 1,23  trav 0,95  galopp 0,50
       riktningsbyte v→h           skritt 1,75  trav 1,34  galopp 0,74

     Taket ska ligga ÖVER varje insvängning — en vanlig sväng får inte
     bromsas — och UNDER varje riktningsbyte, som är det enda som
     ändrade bågen snabbare än hästen någonsin lägger sig i en. Det ger
     0,294 < tid < 0,342 s. 0,32 ligger mitt i, med 7–43 % marginal
     uppåt och 8–25 % nedåt.

     Marginalerna är oberoende av hästen: både taket och insvängningen
     skalar med kurvaturtaket, så kvoten står still oavsett smidighet. */
  KAPPA_RAT_TID: 0.32,
  /* ── AVSITTNING BARA FRÅN HALT (Batch 0.11, E2) ──────────────────
     Man sitter av en häst som STÅR. Begärs avsittning i rörelse tar
     stallet ner henne genom de nedåtgående övergångar som redan finns,
     och avsittningen sker när hon står.

     STILLA är gränsen för «står»: gångarten är halt OCH markfarten är
     högst så här många m/s. Samma 0,05 m/s som bilden använder för att
     skilja stilla ben från skritt (VIS_STA i src/game.js).

     NODUTGANG_S är hur länge spelaren som mest väntar. Går tiden ut
     sitter hon av ändå — ingen ska bli fast i sadeln av en häst som
     inte kommer till halt.

     Talet är satt ur MÄTNING (tools/avsittningtest.mjs, 2026-11-26):
       skritt → halt 1,30 s · trav → halt 2,65 s · galopp → halt 4,00 s
       trav, med en drivande hjälp given strax före trycket: 5,35 s —
       modellen tappar aldrig bort en hjälp, så hästen fullföljer
       övergången UPP till galopp innan stallet tar ner henne.
     6 s rymmer det värsta uppmätta fallet med marginal, så att
     nödutgången förblir just en nödutgång. [ANTAGANDE] Arbetsordern
     sade 5 s; det räckte inte för det sista fallet. */
  AVSITTNING: { STILLA: 0.05, NODUTGANG_S: 6 },
};

/* ── SVÄNGEN SOM RENA FUNKTIONER (#479) ─────────────────────────────
   stegaRitt() i src/game.js svänger hästen med de här två, och
   tools/exportera-ridkanon.mjs kör samma funktioner för att skriva facit
   till Roblox (`RidKanon.STYRPROV`). Kedjan går alltså inte att ändra på
   den ena ytan utan att movement.spec blir röd på den andra. */

/* Hur snävt hästen kan böja sig i den här gångarten, i 1/meter. */
function kurvaturTak(gangart, utbildning) {
  const K = RID_KANON, u = Number.isFinite(utbildning) ? Math.max(0, Math.min(1, utbildning)) : 0.5;
  return K.KAPPA_MAX * (K.GANGSVANG[gangart] || 1) * (K.VIG_BAS + K.VIG_UTB * u);
}
/* Ett steg av bågen: `kappa` nu, `begard` det styrningen ber om. */
function stegaKurvatur(kappa, begard, tak, gangart, dt) {
  const K = RID_KANON;
  const tau = (Math.abs(begard) > Math.abs(kappa) ? K.KAPPA_TAU_LAGG : K.KAPPA_TAU_RATA)
    * (K.SVANGTAU[gangart] || 1);
  const steg = tak / K.KAPPA_RAT_TID * dt;
  const d = Math.max(-steg, Math.min(steg, (begard - kappa) * (1 - Math.exp(-dt / tau))));
  const ny = kappa + d;
  return Math.abs(ny) < 0.0015 ? 0 : ny;
}

/* Läsare. Fanns som `ridAB()` medan A/B levde; namnet säger nu vad det
   är, och det finns ingen motsvarande skrivare. */
function ridKanon() { return RID_KANON; }
