/* ═══════════════════════════════════════════════════════════════════════
   SPRÅKKANONEN — spelarens text på ett enda ställe, svenska och engelska.

   Produktkravet i #162: spelet ska visa svenska för svenska spelare och
   engelska annars, utan hårdkodad text i logiken. Filen är KÄLLAN till
   båda plattformarna, precis som `hastar.js` och `skotsel.js`:

     src/spel/sprak.js  →  roblox/game/UBRFSprak.luau   (tools/exportera-spel.js)
                        →  webben läser samma tabell direkt

   Två sanningar hade varit värre än ingen: en spelare som byter platta
   ska läsa samma ord, och en ny text ska inte kunna finnas på en yta men
   inte på den andra.

   ── VAD SOM LIGGER HÄR OCH VAD SOM INTE GÖR DET ────────────────────────
   Här ligger spelets EGEN text: prompter, HUD-rubriker, nej-svar,
   hjälpen, läraren, sparstatus. Alltså det spelet SÄGER.

   Här ligger INTE:
     · UBRF:s verkliga fakta (hästarnas namn, raser, beskrivningar) —
       de är verkligheten och kommer ur `hastar.js`,
     · skötselkanonens undervisande text (`skotsel.js`) — den är hämtad
       ur ridhandbokens struktur och är innehåll, inte gränssnitt.

   Båda är svenska idag. Att jag skulle översätta hästkunskapens
   terminologi till engelska på eget initiativ vore precis det som
   CLAUDE.md förbjuder: att hitta på innehåll för att fylla ett hål.
   De står därför som en redovisad ÖVERSÄTTNINGSSKULD i
   `SPRAK_BACKLOG` nedan, och grinden räknar dem — de faller tillbaka
   på svenska, aldrig tyst.

   ── FORMEN ─────────────────────────────────────────────────────────────
   Varje nyckel: { sv, en }. Platshållare skrivs som %s och %d i BÅDA
   språken, i samma ordning, så att samma formatering fungerar på båda
   plattformarna. Grinden fäller om ordningen skiljer sig.
   ═══════════════════════════════════════════════════════════════════════ */

const SPRAK = {
  /* ── Dörrar och prompter i världen ─────────────────────────────────── */
  "dorr.oppna": { sv: "Öppna", en: "Open" },
  "dorr.stang": { sv: "Stäng", en: "Close" },
  "dorr.objekt": { sv: "Dörr", en: "Door" },
  /* Stora skjut-/slagportar. Öppningstypen i geometrin skiljer `port*` från
     `dorr*`, och den skillnaden är verklig — porten till ridhuset är inte en
     dörr. Färgen i tokenet (`portbla`) är däremot bara färg och säger
     ingenting spelaren behöver läsa. */
  "dorr.port": { sv: "Port", en: "Gate" },
  "stall.titta_in": { sv: "Titta in", en: "Look in" },
  "stall.star_har": { sv: "%s står här", en: "%s is in here" },
  "interaktion.sitt_upp": { sv: "Sitt upp", en: "Mount" },
  /* NAROMRADETS reservetikett (#235). En prompt utan egen ActionText
     ska anda ga att trycka pa; raden far da det neutrala ordet i
     stallet for en tom knapp. */
  "interaktion.anvand": { sv: "Använd", en: "Use" },
  /* #264 ROBLOX_HUMAN_PLAYTEST_FIX: vänstermenyns rad når en prompt med
     håll-grind. Motorns bubbla ritade en hållring; den bubblan är borta
     när menyn ersätter den, så menyn säger det själv — medan hållet
     pågår, och när någon släppt för tidigt. */
  "interaktion.hall_inne": { sv: "Håll inne", en: "Hold" },
  /* Webbens promptrad längst ned (paritetspasset P1a R1): en omedelbar
     prompt. Hållprompterna skrivs med «Håll inne» ovan. */
  "interaktion.tryck_tangent": { sv: "Tryck %s — %s", en: "Press %s — %s" },
  /* #264 PLAYER_INTERACTION_CONSOLIDATION: panelens rubrik uppsutten visar
     den gångart servern säger att hästen går i. `Gaits.label` finns bara
     på svenska och är kanonens identitet, inte spelartext. */
  "gangart.halt": { sv: "Halt", en: "Halt" },
  "gangart.walk": { sv: "Skritt", en: "Walk" },
  "gangart.trot": { sv: "Trav", en: "Trot" },
  "gangart.canter": { sv: "Galopp", en: "Canter" },
  "falt.rakt": { sv: "Håll rakt spår. Vi saktar av före hörnet.", en: "Keep straight. We slow down before the corner." },
  "falt.inne": { sv: "Välj stora banan vid hästen i ridhuset.", en: "Choose the large arena beside your horse in the riding hall." },
  "falt.vanta": { sv: "Ingen fri plats vid grinden. Vänta lite eller rid inne.", en: "No space at the gate. Wait a moment or ride indoors." },
  "falt.upp": { sv: "Sitt upp på stora banan", en: "Mount in the large arena" },
  /* Sargporten och banbyggaren i ridhuset (#343). Tävlingens namn
     (Påskhoppet, Dressyr LC) är UBRF:s egna namn och översätts inte. */
  "sargport.objekt": { sv: "Sargporten", en: "Arena gate" },
  "sargport.forklaring": { sv: "Genom sargporten går man ut på banan. Hästarna kommer in genom hästgången från stallet.", en: "You go out onto the arena through the arena gate. The horses come in through the horse passage from the stable." },
  "sargport.sitt_upp_lektion": { sv: "Sitt upp på %s — lektionen börjar", en: "Mount %s — the lesson begins" },
  "sargport.sitt_upp_hoppning": { sv: "Sitt upp — Påskhoppet, %s", en: "Mount — Påskhoppet, %s" },
  "sargport.sitt_upp_dressyr": { sv: "Sitt upp — Dressyr LC börjar här", en: "Mount — Dressyr LC starts here" },
  "banbygge.ridhus": { sv: "Bygg egen bana", en: "Build your own course" },
  /* Utebanan och skogsstigen på gården (#346). */
  "banbygge.utebana": { sv: "Bygg bana på utebanan", en: "Build a course in the outdoor arena" },
  "utebana.sitt_upp": { sv: "Sitt upp på utebanan — fri ridning", en: "Mount in the outdoor arena — free riding" },
  "stig.sitt_upp": { sv: "Sitt upp för uteritt — skogsstigen", en: "Mount for a hack — the forest trail" },
  "stig.objekt": { sv: "Skogsstigen (uteritt rids från grupp 3)", en: "Forest trail (hacks are ridden from group 3)" },
  "stig.nej": { sv: "Uteritt får du följa med på från grupp 3 — skogen kräver en säker ryttare.", en: "You can join hacks from group 3 — the forest calls for a secure rider." },
  /* Gårdens dörrar (#348). Svenskan är exakt texten i site.js; UBRF:s
     egna namn (Café Krubban) översätts inte. */
  "gard.ridhus_o": { sv: "In i ridhuset (durkplåtdörrarna)", en: "Into the indoor arena (the checker-plate doors)" },
  "gard.ridhus_n": { sv: "In i ridhuset (entrén)", en: "Into the indoor arena (the entrance)" },
  "gard.in_ridhus": { sv: "In i ridhuset", en: "Into the indoor arena" },
  "gard.cafe": { sv: "Café Krubban (trappan upp)", en: "Café Krubban (up the stairs)" },
  "gard.cafe_info": { sv: "Café Krubban har stängt för kvällen. Kolla in vyn över banan från läktaren i stället.", en: "Café Krubban is closed for the evening. Take in the view over the arena from the stands instead." },
  "gard.stall_n": { sv: "Gå in i stallet (Entré, under verandan)", en: "Go into the stable (entrance, under the veranda)" },
  "gard.stall_n2": { sv: "Gå in i stallet (dörren på gårdssidan)", en: "Go into the stable (the door on the yard side)" },
  "gard.stall_s": { sv: "Gå in i stallet (gaveldörren vid gårdsplanen)", en: "Go into the stable (the gable door by the yard)" },
  "gard.in_stall": { sv: "Gå in i stallet", en: "Go into the stable" },
  /* Utgångarna inne i stallet och ridhuset (#350). Svenskan är exakt
     texten i site.js; Husbyvägen är ett platsnamn och översätts inte. */
  "inne.stall_ut_n": { sv: "Ut genom entrén — mot grusplanen", en: "Out through the entrance — towards the gravel yard" },
  "inne.stall_ut_n2": { sv: "Ut på gårdssidan", en: "Out on the yard side" },
  "inne.stall_ut_s": { sv: "Ut till gårdsplanen — mot Husbyvägen", en: "Out to the yard — towards Husbyvägen" },
  "inne.hastgang_ridhus": { sv: "Hästgången — in i ridhuset", en: "The horse passage — into the indoor arena" },
  "inne.hastgang_stall": { sv: "Hästgången — in i stallet", en: "The horse passage — into the stable" },
  "inne.ridhus_ut": { sv: "Ut på gården", en: "Out to the yard" },
  "inne.ut": { sv: "Ut", en: "Out" },
  /* Informationspunkterna inne i stallet och ridhuset (#352). Svenskan
     är exakt texten i site.js/world.js. Egennamn (Café Krubban,
     Påskhoppet, Mustang) och lappens ordagranna text översätts inte. */
  "info.cafe_trappor": { sv: "Trapporna till Café Krubban", en: "The stairs to Café Krubban" },
  "info.cafe_trappor_svar": { sv: "Café Krubban ligger ovanpå, bakom glasbandet. Trapporna går upp från läktarnivån — genom fönsterbanden ser man hela banan från borden där uppe.", en: "Café Krubban is upstairs, behind the band of glass. The stairs go up from the stand level — through the window bands you can see the whole arena from the tables up there." },
  "info.domarbas": { sv: "Domarbåset", en: "The judges' box" },
  "info.domarbas_svar": { sv: "Domarbåset — härifrån döms hoppklasserna på Påskhoppet. En trappa, en pall och bästa utsikten i huset.", en: "The judges' box — the jumping classes at Påskhoppet are judged from here. A staircase, a stool and the best view in the building." },
  "info.hinderforrad": { sv: "Hinderförrådet", en: "The jump store" },
  "info.hinderforrad_svar": { sv: "Hinderförrådet: bommar i blått, vitt och rött, kandelabrar, koner och cavaletti. ”HINDERSTÖD MED KLÄMHÅLLARE”, står det på lappen.", en: "The jump store: poles in blue, white and red, jump stands, cones and cavaletti. The note says ”HINDERSTÖD MED KLÄMHÅLLARE” (jump stands with clamp holders)." },
  "info.laktartrappa": { sv: "Läktaren — trappan upp", en: "The stand — stairs up" },
  "info.laktartrappa_svar": { sv: "Här går trappan upp till läktargången.", en: "The stairs up to the stand walkway are here." },
  "info.klubbrum": { sv: "Klubbrummet — rosettväggen", en: "The club room — the rosette wall" },
  "info.klubbrum_svar": { sv: "Uppehållsrummet: svarta soffor, hästfoton på pärlsponten och en rosa träponny med riktig sadel. Här väntar man in sin lektion.", en: "The common room: black sofas, horse photos on the panelled wall and a pink wooden pony with a real saddle. This is where you wait for your lesson." },
  "info.sadelkammare": { sv: "Sadelkammaren", en: "The tack room" },
  "info.sadelkammare_svar": { sv: "Sadelkammaren: sadelbyglar i två rader, träns på krokar och en vit pegboard med putsgrejer. Stallet lägger fram utrustningen åt dig.", en: "The tack room: saddle racks in two rows, bridles on hooks and a white pegboard with cleaning gear. The stable lays out the tack for you." },
  "info.teori": { sv: "Teorilektion i teorisalen", en: "Theory lesson in the classroom" },
  "info.spolspilta": { sv: "Spolspiltan", en: "The wash bay" },
  "info.spolspilta_svar": { sv: "Spolspiltan: gummimattor, duschblandare och slangvinda på väggen.", en: "The wash bay: rubber mats, a shower mixer and a hose reel on the wall." },
  "info.spanforrad": { sv: "Spånförrådet", en: "The shavings store" },
  "info.spanforrad_svar": { sv: "Spånförrådet: Mustang kutterspån på pall i galvad bur. Härifrån hämtas spånet du strör med när boxen är mockad.", en: "The shavings store: Mustang wood shavings on a pallet in a galvanised cage. This is where you fetch the shavings to bed the stall once it has been mucked out." },
  "info.whiteboard": { sv: "Dagens schema (whiteboarden)", en: "Today's schedule (the whiteboard)" },
  /* Rittens korta besked på spelarens språk (#354): avståndsvarningen,
     rittstartens besked om rehabhäst, regn och skogsstig, och när
     gå-till-målet fastnar. Hästens namn står ordagrant (%s). */
  "ritt.for_nara": { sv: "För nära! Håll en hästlängd till ekipaget framför.", en: "Too close! Keep a horse's length to the horse and rider in front." },
  "ritt.rehab": { sv: "%s är på väg tillbaka efter sin skada — bara skritt och trav i dag, säger ridläraren.", en: "%s is coming back from an injury — only walk and trot today, says the riding instructor." },
  "ritt.regn": { sv: "Regnet gör underlaget tungt — räkna med mindre schvung och rid med marginal.", en: "The rain makes the footing heavy — expect less impulsion and ride with a margin." },
  "ritt.stig": { sv: "Uteritt på skogsstigen. Lydighetsövningar behöver ingen bana — grusvägar duger.", en: "A hack on the forest trail. Obedience exercises don't need an arena — gravel roads will do." },
  /* Hoppningens besked (#439): anridningsraden, utfallet, protokollrutan
     och egen bana. Svenskan är texterna i src/model.js och src/game.js
     ordagrant. "_ett" är samma rad vid ett språng; bara engelskan böjs. */
  "hopp.still": { sv: "Du står still framför hindret.", en: "You are standing still in front of the fence." },
  "hopp.rakt_in": { sv: "För nära! Du red rakt in i hindret.", en: "Too close! You rode straight into the fence." },
  "hopp.perfekt": { sv: "Perfekt. %s språng och du är där.", en: "Perfect. %s strides and you are there." },
  "hopp.perfekt_ett": { sv: "Perfekt. %s språng och du är där.", en: "Perfect. %s stride and you are there." },
  "hopp.strack_ut": { sv: "Sträck ut — %s språng, %s cm mer per språng.", en: "Lengthen — %s strides, %s cm more per stride." },
  "hopp.strack_ut_ett": { sv: "Sträck ut — %s språng, %s cm mer per språng.", en: "Lengthen — %s stride, %s cm more." },
  "hopp.vanta": { sv: "Vänta — %s språng, ta bort %s cm per språng.", en: "Wait — %s strides, take off %s cm per stride." },
  "hopp.vanta_ett": { sv: "Vänta — %s språng, ta bort %s cm per språng.", en: "Wait — %s stride, take off %s cm." },
  "hopp.langt": { sv: "Du kommer långt. Rid på ordentligt.", en: "You are coming in long. Ride forward properly." },
  "hopp.nara": { sv: "Du kommer för nära. Sitt still och låt hästen lösa det.", en: "You are getting too close. Sit still and let the horse sort it out." },
  "hopp.hoppar_inte": { sv: "Den här hästen hoppar inte.", en: "This horse does not jump." },
  "hopp.for_hogt": { sv: "Hindret var för högt för hästen.", en: "The fence was too high for the horse." },
  "hopp.laste_inte": { sv: "Hästen läste inte hindret — inridningen gav inget att hoppa på.", en: "The horse did not read the fence — the approach gave it nothing to jump from." },
  "hopp.fel_avstand": { sv: "Fel avstånd. Bommen följde med.", en: "Wrong distance. The pole came down." },
  "hopp.snuddade": { sv: "Snuddade bara.", en: "Just a touch." },
  "hopp.precis": { sv: "Precis där du ville ha hästen.", en: "Exactly where you wanted the horse." },
  "hopp.igenom": { sv: "Igenom.", en: "Through." },
  "hopp.vagran": { sv: "VÄGRAN", en: "REFUSAL" },
  "hopp.fyra_fel": { sv: "4 FEL", en: "4 FAULTS" },
  "hopp.prot": { sv: "Protokoll · %s m", en: "Score sheet · %s m" },
  "hopp.prot_egen": { sv: "Protokoll · egen bana", en: "Score sheet · your own course" },
  "hopp.hinder": { sv: "Hinder", en: "Fence" },
  "hopp.fel": { sv: "Fel", en: "Faults" },
  "hopp.olydnader": { sv: "Olydnader", en: "Disobediences" },
  "hopp.egen_utesluten": { sv: "Utesluten — %s olydnader. Banan börjar om från hinder 1.", en: "Eliminated — disobediences: %s. The course starts again from fence 1." },
  "hopp.egen_klar": { sv: "Klar! %s fel, %s olydnader, %s s. Banan börjar om från hinder 1.", en: "Done! Faults: %s, disobediences: %s, time: %s s. The course starts again from fence 1." },
  "ga.kommer_inte_fram": { sv: "Du kommer inte fram den vägen.", en: "You can't get through that way." },
  /* Klubbrummets rosettvägg på spelarens språk (#356). Tävlingens namn
     och resultat är sparade i spelarens lista och står som de sparades. */
  "klubb.tom": { sv: "Uppehållsrummet: svarta soffor, hästfoton på pärlsponten och en rosa träponny med riktig sadel. Rosettväggen är tom ännu — klubbtävlingen väntar.", en: "The common room: black sofas, horse photos on the panelled wall and a pink wooden pony with a real saddle. The rosette wall is still empty — the club competition is waiting." },
  "klubb.rubrik": { sv: "Klubbrummet · rosettväggen", en: "The club room · the rosette wall" },
  "klubb.titel": { sv: "Resultat att peka på", en: "Results worth pointing at" },
  "klubb.pass": { sv: "pass %s", en: "session %s" },
  "klubb.plac": { sv: "%s:a", en: "Place %s" },
  "klubb.utesl": { sv: "utesl.", en: "elim." },
  "klubb.fot": { sv: "Rosetterna sitter kvar mellan passen — och hästens finaste hänger på boxdörren.", en: "The rosettes stay between sessions — and the horse's best one hangs on the stall door." },
  "klubb.tillbaka": { sv: "Tillbaka till stallet", en: "Back to the stable" },
  /* Resultatskärmen efter klubbtävlingen på spelarens språk (#358).
     Tävlings- och klassnamnen är UBRF:s egna och översätts inte; det
     sparade resultatet i spelarens lista står som det sparades. */
  "tavres.lbl": { sv: "%s · resultat", en: "%s · results" },
  "tavres.ute": { sv: "Inte er dag. %s förtjänar en lugn hemritt — och du en ny chans nästa tävling.", en: "Not your day. %s deserves a quiet ride home — and you another chance at the next competition." },
  "tavres.vann": { sv: "Ni vann. %s visste om det innan resultatet lästes upp.", en: "You won. %s knew it before the results were read out." },
  "tavres.plac3": { sv: "Placerade! Rosetten hängs på %ss boxdörr — förtjänad lika mycket av hästen som av dig.", en: "Placed! The rosette goes on %s's stall door — earned as much by the horse as by you." },
  "tavres.plac5": { sv: "En rosett på första försöket är inget att fnysa åt. Vidare mot nästa.", en: "A rosette at your first attempt is nothing to sniff at. On to the next one." },
  "tavres.ingen": { sv: "Ingen rosett i dag — men ridningen håller. Domarna såg samma sak som jag.", en: "No rosette today — but the riding holds up. The judges saw the same thing I did." },
  "tavres.lista": { sv: "Resultatlista", en: "Results" },
  "tavres.du_namn": { sv: "Du", en: "You" },
  "tavres.du": { sv: "DU", en: "YOU" },
  "tavres.utesl": { sv: "UTESL.", en: "ELIM." },
  "tavres.fel": { sv: "%s fel · %s s", en: "%s faults · %s s" },
  "tavres.pris1": { sv: "1:a pris", en: "1st prize" },
  "tavres.pris2": { sv: "2:a pris", en: "2nd prize" },
  "tavres.pris3": { sv: "3:e pris", en: "3rd prize" },
  "tavres.pris4": { sv: "4:e pris", en: "4th prize" },
  "tavres.pris5": { sv: "5:e pris", en: "5th prize" },
  "tavres.rosett_hangs": { sv: "Rosetten hängs i klubbrummet — och på boxdörren.", en: "The rosette hangs in the club room — and on the stall door." },
  "tavres.rosett_regel": { sv: "Rosett till placering 1–5.", en: "Rosettes for places 1–5." },
  "tavres.ute_ej": { sv: "Uteslutna placeras inte.", en: "Eliminated riders are not placed." },
  "tavres.din_plac": { sv: "Din placering: %s av %s.", en: "Your place: %s of %s." },
  "tavres.prot_hopp": { sv: "Protokoll — bedömning A", en: "Score sheet — judging table A" },
  "tavres.felfri": { sv: "Felfri runda.", en: "Clear round." },
  /* Domarprotokollets rader (#366). Svenskan är domaRitts text ordagrant.
     "Olydnad" är reglementets samlingsord för vägran och utbrytning;
     engelska regelverk kallar det "disobedience". */
  "dom.nedslag": { sv: "Hinder %s: nedslag, 4 fel", en: "Fence %s: knock-down, 4 faults" },
  "dom.olydnad1": { sv: "Hinder %s: första olydnaden, 4 fel", en: "Fence %s: first disobedience, 4 faults" },
  "dom.olydnad2_lag": { sv: "Hinder %s: andra olydnaden, 8 fel — ritten fortsätter (låg klass)", en: "Fence %s: second disobedience, 8 faults — the round continues (low class)" },
  "dom.utesluten": { sv: "UTESLUTEN — %s", en: "ELIMINATED — %s" },
  "dom.ute_olydnad2": { sv: "andra olydnaden", en: "second disobedience" },
  "dom.ute_olydnad3": { sv: "tredje olydnaden", en: "third disobedience" },
  "dom.ute_avfallning": { sv: "avfallning", en: "fall" },
  "dom.ute_hinderfel": { sv: "mer än 16 hinderfel", en: "more than 16 jumping faults" },
  "dom.ute_tid": { sv: "överskriden tillåten tid", en: "time allowed exceeded" },
  "dom.felfritt": { sv: "Felfritt på %s sekunder.", en: "Clear in %s seconds." },
  /* Resultatskärmen efter en vanlig lektion (#368). Svenskan är skärmens
     text före ändringen ordagrant. Fetstil och kursiv kommer in som
     argument, så att katalogen förblir ren text på båda ytorna. */
  "lekres.lbl": { sv: "Efter lektionen", en: "After the lesson" },
  "lekres.uppflyttad": { sv: "Det där satt. Från och med nästa vecka rider du i %s.", en: "That was it. From next week you ride in %s." },
  "lekres.ute": { sv: "Det blev inte er dag. %s förtjänade en lugnare ritt — vi tar det igen nästa vecka.", en: "It wasn't your day. %s deserved a calmer ride — we'll try again next week." },
  "lekres.bra": { sv: "Bra ridet. Ridningen håller för din grupp — fortsätt så.", en: "Well ridden. Your riding holds up for your group — keep it up." },
  "lekres.vidare": { sv: "Vi jobbar vidare. Snittet nådde inte gruppens förväntan idag — läs övningarna i träningsboken.", en: "We'll keep working on it. Your average didn't reach the group's expectation today — read the exercises in the training book." },
  "lekres.felfri_upp": { sv: "Felfritt, och du red vägen — inte hindren. Jag flyttar upp dig en grupp efter jul.", en: "Clear, and you rode the track — not the fences. I'm moving you up a group after Christmas." },
  "lekres.felfri_stokig": { sv: "Felfritt! Men ridningen mellan hindren var stökigare än resultatet. Vi jobbar vidare där.", en: "Clear! But the riding between the fences was messier than the result. That's what we'll work on." },
  "lekres.fel_haller": { sv: "%s fel, men ridningen håller. Felen försvinner när distanserna sätter sig.", en: "%s faults, but the riding holds up. The faults will go once the distances settle." },
  "lekres.fel": { sv: "%s fel. Titta mindre på hindret och mer på vägen dit.", en: "%s faults. Look less at the fence and more at the way there." },
  "lekres.prot": { sv: "Protokoll — bedömning A, låg klass", en: "Score sheet — judging table A, low class" },
  "lekres.hinderfel": { sv: "Hinderfel", en: "Jumping faults" },
  "lekres.tid": { sv: "Tid", en: "Time" },
  "lekres.resultat": { sv: "Resultat", en: "Result" },
  "lekres.utesluten": { sv: "UTESLUTEN", en: "ELIMINATED" },
  "lekres.antal_fel": { sv: "%s fel", en: "%s faults" },
  "lekres.dagens": { sv: "Dagens lektion — %s", en: "Today's lesson — %s" },
  "lekres.plats_utebana": { sv: " · uteridbanan", en: " · outdoor arena" },
  "lekres.plats_stig": { sv: " · uteritt på skogsstigen", en: " · hack on the forest trail" },
  "lekres.hopp_forst": { sv: "Hoppning kommer först i hoppgruppen — vägen dit går genom utbildningsskalan.", en: "Jumping comes in the jumping group — the way there goes through the training scale." },
  "lekres.inverkan": { sv: "Inverkan per moment (förväntan %s: %s)", en: "Rider influence per movement (expected for %s: %s)" },
  "lekres.snitt": { sv: "Snitt", en: "Average" },
  "lekres.uppflyttad_rub": { sv: "UPPFLYTTAD.", en: "MOVED UP." },
  "lekres.uppflyttad_txt": { sv: "Du rider nu i %s — nya hästar väntar i rotationen.", en: "You now ride in %s — new horses are waiting in the rotation." },
  "lekres.godkant": { sv: "Godkänt pass — snittet höll gruppens förväntan. Uppflyttning: %s.", en: "Session passed — your average met the group's expectation. Moving up: %s." },
  "lekres.krav": { sv: "Uppflyttning kräver snitt över gruppens förväntan (%s) utan uteslutning. Just nu: %s.", en: "Moving up needs an average above the group's expectation (%s) without elimination. Right now: %s." },
  "lekres.skada": { sv: "Efter lektionen visar %s %s.", en: "After the lesson %s shows %s." },
  "lekres.vila": { sv: "%s sätts på vila i %s pass — och första passet tillbaka blir bara skritt och trav.", en: "%s is rested for %s sessions — and the first session back is walk and trot only." },
  "lekres.hasten": { sv: "Hästen", en: "The horse" },
  "lekres.visitera": { sv: "Nästa gång: visitera och kratsa ordentligt %s lektionen.", en: "Next time: check the legs and pick out the hooves properly %s the lesson." },
  "lekres.fore": { sv: "före", en: "before" },
  /* Skötselns resultatskärm (#370). Svenskan är skärmens text före
     ändringen ordagrant; siffrorna kommer in som argument. */
  "skotres.lbl": { sv: "Ridläraren tittar på %s", en: "The instructor looks at %s" },
  "skotres.omd_skrammd": { sv: "Du kom rakt bakifrån. Hästen är på helspänn nu — gå fram där den ser dig nästa gång, och säg något.", en: "You came straight from behind. The horse is on edge now — next time approach where it can see you, and say something." },
  "skotres.omd_ryggen": { sv: "Sadeln ligger på bogbladet. Lägg om den, annars kan hästen inte gå igenom ryggen.", en: "The saddle is sitting on the shoulder blade. Put it back on, otherwise the horse can't work through its back." },
  "skotres.omd_glider": { sv: "Dra åt gjorden ett hål till innan du sitter upp.", en: "Tighten the girth one more hole before you mount." },
  "skotres.omd_sten": { sv: "Kratsa hovarna ordentligt — alla fyra.", en: "Pick out the hooves properly — all four." },
  "skotres.omd_visitera": { sv: "Visitera hästen innan du sadlar. Mungipor och skav.", en: "Check the horse over before you saddle up. Corners of the mouth and rubs." },
  "skotres.omd_fint": { sv: "Fint skött. Det syns på hästen.", en: "Nicely cared for. It shows on the horse." },
  "skotres.omd_godkant": { sv: "Godkänt. Rykta lite noggrannare där sadeln ligger.", en: "Good enough. Groom a little more carefully where the saddle sits." },
  "skotres.omd_bratt": { sv: "Du hade bråttom idag. Det märks.", en: "You were in a hurry today. It shows." },
  "skotres.omd_lera": { sv: "Du sköter ingen häst genom leran. Spola av benen i spiltan innan du borstar nästa gång.", en: "You can't groom a horse through the mud. Hose off the legs in the wash stall before you brush next time." },
  "skotres.dagsform": { sv: "Dagsform", en: "Condition today" },
  "skotres.sadellage": { sv: "Sadelläge", en: "Saddle position" },
  "skotres.risker": { sv: "Risker under lektionen", en: "Risks during the lesson" },
  "skotres.inga": { sv: "inga", en: "none" },
  "skotres.risk_sten_i_hoven": { sv: "sten i hoven", en: "stone in the hoof" },
  "skotres.risk_sadeln_glider": { sv: "sadeln glider", en: "saddle slips" },
  "skotres.risk_gar_inte_igenom_ryggen": { sv: "går inte igenom ryggen", en: "not working through the back" },
  "skotres.risk_skav_i_mungipan": { sv: "skav i mungipan", en: "rub at the corner of the mouth" },
  "skotres.risk_missat_skav": { sv: "missat skav", en: "missed rub" },
  "skotres.risk_lera_kvar": { sv: "lera kvar", en: "mud left" },
  "skotres.risk_skrammd_bakifran": { sv: "skrämd bakifrån", en: "startled from behind" },
  "skotres.igar": { sv: "Gårdagens dagsform", en: "Yesterday's condition" },
  "skotres.igar_forsta": { sv: "första passet på länge", en: "first session in a while" },
  "skotres.igar_sitter": { sv: "%s — det sitter i", en: "%s — it carries over" },
  "skotres.igar_slarv": { sv: "%s — slarvet sitter i", en: "%s — the carelessness carries over" },
  "skotres.vila": { sv: "Vila", en: "Rest" },
  "skotres.vila_utvilad": { sv: "utvilad", en: "rested" },
  "skotres.vila_trott": { sv: "gick lektion nyss (−%s)", en: "had a lesson just now (−%s)" },
  "skotres.benen": { sv: "Benen efter hagen", en: "Legs after the paddock" },
  "skotres.ler_torr": { sv: "torr efter hagen", en: "dry after the paddock" },
  "skotres.ler_spolad": { sv: "avspolad i spiltan (+%s)", en: "hosed off in the wash stall (+%s)" },
  "skotres.ler_kvar": { sv: "lera kvar på benen (−%s)", en: "mud left on the legs (−%s)" },
  "skotres.utrustning": { sv: "Utrustningen", en: "The tack" },
  "skotres.utr_ratt": { sv: "rätt sadel och träns direkt", en: "right saddle and bridle first time" },
  "skotres.utr_fel_en": { sv: "fel utrustning %s gång (−%s) — hästen stod uppbunden och väntade", en: "wrong tack %s time (−%s) — the horse stood tied up and waited" },
  "skotres.utr_fel_flera": { sv: "fel utrustning %s gånger (−%s) — hästen stod uppbunden och väntade", en: "wrong tack %s times (−%s) — the horse stood tied up and waited" },
  "skotres.framgang": { sv: "Framgången till hästen", en: "Approaching the horse" },
  "skotres.gang_ok": { sv: "du gick fram där hästen kunde se dig", en: "you approached where the horse could see you" },
  "skotres.gang_bakifran": { sv: "du kom rakt bakifrån (−%s) — hästen rycker till", en: "you came straight from behind (−%s) — the horse startles" },
  "skotres.gang_rakt": { sv: "du gick rakt på utan att hälsa", en: "you walked straight up without saying hello" },
  "skotres.visitering": { sv: "Visiteringen", en: "The check-over" },
  "skotres.vis_inget": { sv: "inget att anmärka", en: "nothing to remark on" },
  "skotres.vis_lat": { sv: "du såg det och lät det vara", en: "you saw it and let it be" },
  "skotres.vis_hann": { sv: "du hann inte gå igenom allt", en: "you didn't get through everything" },
  "skotres.vis_hittade": { sv: "du hittade det och sa till (+%s)", en: "you found it and told someone (+%s)" },
  "skotres.mockad": { sv: "Boxen mockad", en: "Stall mucked out" },
  "skotres.fodrat": { sv: "Fodrat efter schema", en: "Fed to schedule" },
  "skotres.stallro": { sv: "Stallro", en: "Calm in the stable" },
  "skotres.tid": { sv: "Tid i stallet", en: "Time in the stable" },
  "skotres.ej_mockat": { sv: "Boxen är inte färdigmockad. ", en: "The stall isn't fully mucked out. " },
  "skotres.ej_fodrat": { sv: "Fodringen stämmer inte med schemat. ", en: "The feeding doesn't match the schedule. " },
  "skotres.oreda": { sv: "Det sänker stallron — hästen känner av oredan.", en: "That lowers the calm in the stable — the horse feels the disorder." },
  "skotres.varfor": { sv: "Dagsformen skalar hela avsprångskvaliteten i hoppningen, och sadelläget sätter tak på lösgjordheten. Det är därför de tjugo minuterna före lektionen finns.", en: "Today's condition scales the whole take-off quality when jumping, and the saddle position caps the suppleness. That's why the twenty minutes before the lesson exist." },
  "skotres.led_ut": { sv: "Led %s ut till lektionen", en: "Lead %s out to the lesson" },
  "skotres.saga_ut": { sv: "Led hästen ut. I dag kan ni ta lektionen i ridhuset eller rida fritt på utebanan.", en: "Lead the horse out. Today you can take the lesson in the indoor arena or ride freely in the outdoor arena." },
  "skotres.saga_ut_skog": { sv: "Led hästen ut. I dag kan ni ta lektionen i ridhuset eller rida fritt på utebanan — eller sitta upp för uteritt på skogsstigen.", en: "Lead the horse out. Today you can take the lesson in the indoor arena or ride freely in the outdoor arena — or mount up for a hack on the forest trail." },
  /* Hästens humörrad (#372). Svenskan är radens gamla text, utom den
     första som sa «Hon» om vilken häst som helst (ordvalsregeln). */
  "humor.dorren": { sv: "%s möter dig i dörren och är med dig idag.", en: "%s meets you at the door and is with you today." },
  "humor.lugn": { sv: "%s är lugn och lyssnar.", en: "%s is calm and listening." },
  "humor.trog": { sv: "%s är lite trög idag — du får be om det två gånger.", en: "%s is a bit sluggish today — you'll have to ask twice." },
  "humor.spand": { sv: "%s är spänd. Ta det lugnt i början och vinn hästens förtroende.", en: "%s is tense. Take it easy at the start and win the horse's trust." },
  "humor.noterna": { sv: "%s är inte med på noterna idag. Rid försiktigt.", en: "%s isn't in the mood today. Ride carefully." },
  /* Sammanfattningen efter passet (src/efter.js, #374). Svenskan är
     skärmens gamla text; där den sa «hon» om vilken häst som helst står
     hästens namn (ordvalsregeln). Fetstil läggs runt argumenten i koden,
     inte i tabellen. */
  "efter.idag": { sv: "%s idag", en: "%s today" },
  "efter.vaxte": { sv: "%s växte", en: "%s grew" },
  "efter.du": { sv: "Du", en: "You" },
  /* Spelarens reservnamn när skaparen hoppats över (src/jag.js, #381).
     Sparfilen bär alltid den svenska formen; bara visningen översätts. */
  "jag.reservnamn": { sv: "Ryttaren", en: "The rider" },
  "efter.kom_ut": { sv: "%s kom ut i stallgången.", en: "%s came out into the stable aisle." },
  "efter.sp_sjonk": { sv: "Spänningen sjönk från %s till %s under passet. Det är du som fick ned den.", en: "Tension dropped from %s to %s during the session. You're the one who brought it down." },
  "efter.sp_steg": { sv: "Spänningen steg från %s till %s. Nästa gång: sakta ned innan hästen hinner låsa sig.", en: "Tension rose from %s to %s. Next time: slow down before the horse has a chance to lock up." },
  "efter.sp_still": { sv: "Spänningen låg still kring %s.", en: "Tension stayed steady at around %s." },
  "efter.lg_upp": { sv: "Lösgjordheten gick %s → %s. %s släppte ryggen.", en: "Suppleness went %s → %s. %s let go through the back." },
  "efter.lg_ned": { sv: "Lösgjordheten föll %s → %s. %s höll emot mot slutet.", en: "Suppleness fell %s → %s. %s resisted towards the end." },
  "efter.rang_upp": { sv: "%s minns passet. Förtroendet er emellan steg till %s.", en: "%s will remember this session. The trust between you rose to %s." },
  "efter.rang_ned": { sv: "Förtroendet sjönk till %s. Det byggs långsamt och tappas fort — som hos människor.", en: "Trust fell to %s. It builds slowly and is lost quickly — just like with people." },
  "efter.lamnade": { sv: "Du lämnade %s i morse. Det följer med till imorgon.", en: "You left %s this morning. It carries over to tomorrow." },
  "efter.och": { sv: "och", en: "and" },
  "efter.fard_sits": { sv: "Sits", en: "Seat" },
  "efter.fard_hand": { sv: "Hand", en: "Hands" },
  "efter.fard_kansla": { sv: "Känsla", en: "Feel" },
  "efter.fard_skotsel": { sv: "Hästkunskap", en: "Horse knowledge" },
  /* Beskedet under ritten när en färdighet växer ett steg (#488). */
  "fard.steg_sits": { sv: "Lugn i sadeln", en: "Calm in the saddle" },
  "fard.steg_hand": { sv: "Mjuk tygelkontakt", en: "Soft rein contact" },
  "fard.steg_kansla": { sv: "Timing och halvhalter", en: "Timing and half-halts" },
  "fard.steg_skotsel": { sv: "Skötsel och omvårdnad", en: "Horse care" },
  "ljud.pa": { sv: "Ljudet är på.", en: "Sound is on." },
  "ljud.av": { sv: "Ljudet är av.", en: "Sound is off." },
  "ritt.visar": { sv: "Jag visar. Titta på vägen jag väljer.", en: "I'll show you. Watch the path I choose." },
  "ritt.din_tur": { sv: "Din tur.", en: "Your turn." },
  "efter.varfor_sits": { sv: "Du satt still. Mjukheten låg över 0,62 stora delar av passet.", en: "You sat still. Softness stayed above 0.62 for much of the session." },
  "efter.varfor_hand": { sv: "Tygeln låg i det mjuka bandet — varken slak eller hård.", en: "The rein stayed in the soft band — neither slack nor hard." },
  "efter.varfor_kansla": { sv: "Du fick ned hästens spänning medan du red. Det är timing.", en: "You brought the horse's tension down while riding. That's timing." },
  "efter.varfor_skotsel": { sv: "Skötseln i morse höll måttet.", en: "This morning's care was up to standard." },
  "efter.inget_vaxte": { sv: "Ingenting växte den här gången. Färdigheter växer inte medan hästen är spänd över 0,70 — då lär man sig fel saker.", en: "Nothing grew this time. Skills don't grow while the horse's tension is above 0.70 — that's when you learn the wrong things." },
  "efter.inget_vaxte_lugn": { sv: "Ingenting växte den här gången. Färdigheterna växer när hästen går framåt i lagom tempo en stund.", en: "Nothing grew this time. Your skills grow when the horse moves forward at a steady pace for a while." },
  "efter.hamtningar": { sv: "%s gånger fick du hämta hem hästen", en: "%s times you had to bring the horse back" },
  "efter.hamtning_en": { sv: "En gång fick du hämta hem hästen", en: "You had to bring the horse back once" },
  "efter.utanfor": { sv: ", och %s sekunder red du utanför tempobandet", en: ", and for %s seconds you rode outside the tempo band" },
  "efter.nyborjare": { sv: "Samma häst, samma dag, utan din sits och känsla: ungefär %s.", en: "Same horse, same day, without your seat and feel: about %s." },
  "efter.nasta": { sv: "Nästa pass, med det du lärde dig idag: ungefär %s.", en: "Next session, with what you learned today: about %s." },
  "efter.amplitud": { sv: "Handen får darra %s mer innan mjukheten faller.", en: "Your hands can waver %s more before the softness drops." },
  "efter.forberett": { sv: "Idag hade ridläraren gjort i ordning %s åt dig.", en: "Today the instructor got %s ready for you." },
  "efter.sjalv": { sv: "Nästa gång gör du det själv", en: "Next time you do it yourself" },
  "efter.sjalv_hur": { sv: "— visitera, rykta, kratsa och sadla. Det du gör där avgör hur hästen går.", en: "— check over, groom, pick out the hooves and saddle up. What you do there decides how the horse goes." },
  /* Ridlärarens omdöme om dagens tema (lararOmdome i src/larare.js).
     Temats namn står som det stod: gement på svenska. */
  "larare.omd_battre": { sv: "%s blev tydligt bättre. Nästa pass går vi vidare.", en: "%s got clearly better. Next session we move on." },
  "larare.omd_mesta": { sv: "%s fungerade större delen av passet. Bra grund.", en: "%s worked for most of the session. A good foundation." },
  "larare.omd_ibland": { sv: "%s fungerade ibland. Nästa gång tränar vi samma sak igen.", en: "%s worked at times. Next time we'll practise the same thing again." },
  "larare.omd_tid": { sv: "%s behöver mer tid. Vi tar en sak i taget nästa pass.", en: "%s needs more time. We'll take one thing at a time next session." },
  "larare.tema_hand": { sv: "handen", en: "Your hands" },
  "larare.tema_sits": { sv: "sitsen", en: "Your seat" },
  "larare.tema_framat": { sv: "framåtbjudning", en: "Forward drive" },
  "larare.tema_timing": { sv: "timingen", en: "Your timing" },
  "larare.tema_lugn": { sv: "lugnet", en: "The calm" },
  "larare.tema_vagen": { sv: "vägen", en: "Your line" },
  /* Ridlärarens hästkort i hästvalet (visaTilldelning i src/scenes.js,
     #376). Svenskan är skärmens gamla text; där en motivering sa «han»
     står hästens namn (ordvalsregeln). */
  "tilldel.lbl": { sv: "Ridläraren fördelar hästarna", en: "The instructor assigns the horses" },
  "tilldel.lbl_tavling": { sv: "Tävlingsdag · ridläraren fördelar hästarna", en: "Competition day · the instructor assigns the horses" },
  "tilldel.du_far": { sv: "Du får %s", en: "You get %s" },
  "tilldel.kanslighet": { sv: "Känslighet", en: "Sensitivity" },
  "tilldel.forlater": { sv: "Förlåter", en: "Forgiving" },
  "tilldel.framat": { sv: "Framåt", en: "Forward" },
  "tilldel.maxhojd": { sv: "Maxhöjd", en: "Max height" },
  "tilldel.motiv_toblerone": { sv: "Toblerone förlåter det mesta — och du ska få jobba på följsamheten idag.", en: "Toblerone forgives most things — and today you'll get to work on suppleness." },
  "tilldel.motiv_lydia": { sv: "Lydia tar hand om dig. Lyssna — då kommer takten.", en: "Lydia will look after you. Listen — and the rhythm will come." },
  "tilldel.motiv_cosmo": { sv: "Snäll och okomplicerad. Bra dag att träna vägen till hindret.", en: "Kind and uncomplicated. A good day to practise your line to the fence." },
  "tilldel.motiv_air": { sv: "Air går i alla grupper — idag går Air med dig. Rid framåt.", en: "Air goes in every group — today Air goes with you. Ride forward." },
  "tilldel.motiv_larry": { sv: "Larry hoppar gärna. Ge en rak linje, så gör Larry resten.", en: "Larry loves to jump. Give a straight line and Larry does the rest." },
  "tilldel.motiv_dexter": { sv: "Håll i dig. Dexter har lite mer fart — låt inte hästen bestämma tempot.", en: "Hold on. Dexter has a bit more speed — don't let the horse set the pace." },
  "tilldel.motiv_hamilton": { sv: "Arbetsvillig men känslig — sitt stilla, så växer Hamilton.", en: "Willing but sensitive — sit still and Hamilton will grow." },
  "tilldel.motiv_crokino": { sv: "Stor men lättriden. Och du såg lappen om spöet, va?", en: "Big but easy to ride. And you saw the note about the whip, right?" },
  "tilldel.motiv_conor": { sv: "Du får Conor idag. Mjuk hand, balanserad sits — Conor ger tillbaka exakt vad du ger.", en: "You get Conor today. Soft hands, balanced seat — Conor gives back exactly what you give." },
  "tilldel.motiv_lady": { sv: "Lady kan det här bättre än vi båda. Din uppgift är att inte störa.", en: "Lady knows this better than both of us. Your job is not to get in the way." },
  "tilldel.motiv_westside": { sv: "Westside gör jobbet om du gör ditt. Rak och ärlig — som en lektionshäst ska vara.", en: "Westside does the job if you do yours. Straight and honest — the way a lesson horse should be." },
  "tilldel.motiv_kennedy": { sv: "Kennedy är ung och allt är på riktigt. Visa att världen är ofarlig.", en: "Kennedy is young and everything is for real. Show that the world is safe." },
  "tilldel.motiv_forsta": { sv: "Din första dag. Jack är känslig men ärlig — är du lugn, är Jack lugn.", en: "Your first day. Jack is sensitive but honest — if you're calm, Jack is calm." },
  "tilldel.motiv_std": { sv: "Rid som du red senast — fast bättre.", en: "Ride the way you rode last time — only better." },
  "tilldel.tav_hopp": { sv: "Tävlingsdag — %s i Påskhoppet. Du rider %s. Sköt om %s extra noga, domarna ser allt.", en: "Competition day — %s in the Easter jumping show. You're riding %s. Take extra good care of %s, the judges see everything." },
  "tilldel.tav_dressyr": { sv: "Tävlingsdag — dressyr LC i ridhuset. Du rider %s. Ren ridning slår djärv ridning i dag.", en: "Competition day — dressage LC in the indoor arena. You're riding %s. Clean riding beats bold riding today." },
  "tilldel.minne": { sv: "Ni har ridit %s pass ihop — %s minns dig (rang %s)%s.", en: "You've ridden %s sessions together — %s remembers you (rank %s)%s." },
  "tilldel.minne_form": { sv: " · dagsform senast %s", en: " · form last time %s" },
  "tilldel.forsta_mote": { sv: "Första gången ni möts.", en: "The first time you meet." },
  "tilldel.egen_radd_for_spo": { sv: "%s är rädd för spö — det står på hästlistan. Låt bli spöet.", en: "%s is afraid of the whip — it says so on the horse list. Leave the whip alone." },
  "tilldel.egen_blaser_upp_magen": { sv: "%s blåser upp magen när du gjordar. Vänta en stund och dra åt igen innan du sitter upp.", en: "%s puffs up their belly when you do up the girth. Wait a moment and tighten it again before you mount." },
  "tilldel.egen_kittlig": { sv: "%s är kittlig — rykta med lugna, långsamma drag, annars registreras de inte.", en: "%s is ticklish — groom with calm, slow strokes, otherwise they don't register." },
  "tilldel.egen_svarfangad": { sv: "%s är svårfångad i hagen. Drar hästen sig undan: stå still och gå lugnt fram en gång till.", en: "%s is hard to catch in the paddock. If the horse moves away: stand still and walk up calmly once more." },
  "tilldel.rehab_rubrik": { sv: "Vägen tillbaka:", en: "The way back:" },
  "tilldel.rehab": { sv: "%s är åter i tjänst efter sin skada. Första passet rids försiktigt — bara skritt och trav, säger ridläraren.", en: "%s is back in work after an injury. The first session is ridden carefully — only walk and trot, says the instructor." },
  "tilldel.trott": { sv: "%s gick lektion alldeles nyss och är inte utvilad — det kommer märkas på dagsformen.", en: "%s was in a lesson just now and isn't rested — it will show in today's form." },
  "tilldel.regel": { sv: "Du väljer inte häst på en ridskola. Ridläraren tilldelar — att få rida en bättre häst är belöningen. Nästa gång du spelar får du en annan.", en: "You don't choose your horse at a riding school. The instructor assigns them — getting to ride a better horse is the reward. Next time you play you'll get a different one." },
  /* Väntläget när alla hästar på spelarens nivå vilar. */
  "tilldel.ingen_rubrik": { sv: "Ingen häst för dig i dag", en: "No horse for you today" },
  "tilldel.ingen_text": { sv: "Jag har ingen häst på din nivå som är i tjänst i dag. Vi rider inte en häst som vilar — då blir vilan längre. Kom tillbaka nästa dag, så ser vi.", en: "I don't have a horse at your level that can work today. We don't ride a horse that's resting — that only makes the rest longer. Come back another day and we'll see." },
  "tilldel.ingen_fot": { sv: "Skador läker på vila, ett pass i taget. Du kan fortfarande gå runt i stallet och titta till hästarna.", en: "Injuries heal with rest, one session at a time. You can still walk around the stable and look in on the horses." },
  "tilldel.annan": { sv: "Fråga om en annan häst", en: "Ask for a different horse" },
  "tilldel.nej": { sv: "Nej. Du rider den du fått. Så fungerar det här.", en: "No. You ride the one you've been given. That's how it works here." },
  "tavres.prot_dressyr": { sv: "Protokoll — betyg per moment (0–10)", en: "Score sheet — marks per movement (0–10)" },
  "tavres.totalt": { sv: "Totalt", en: "Total" },
  "tavres.saga_rosett": { sv: "Rosetten sitter på boxdörren. Resultatlistan hänger i klubbrummet.", en: "The rosette is on the stall door. The results list hangs in the club room." },
  "tavres.saga_ingen": { sv: "Resultatlistan hänger i klubbrummet. Nästa tävling kommer.", en: "The results list hangs in the club room. There will be another competition." },
  /* Första passets ledda genomgång och tangentremsan (#360). */
  "intro.steg.skankel": { sv: "Lägg på skänkeln med W. Hästen behöver veta att du vill framåt.", en: "Put your leg on with W. The horse needs to know you want to go forward." },
  "intro.steg.tygel": { sv: "Bra. Ta upp tygeln med Space och håll kvar — sikta på det gröna bandet.", en: "Good. Take up the reins with Space and hold on — aim for the green band." },
  "intro.steg.gang": { sv: "Där. Nu går hästen. Känn rörelsen under dig.", en: "There. Now the horse is walking. Feel the movement under you." },
  "intro.steg.styr": { sv: "Styr med A och D. Rid mot långsidan.", en: "Steer with A and D. Ride towards the long side." },
  "intro.steg.klart": { sv: "Så. Mer än så är det inte — resten är att göra det jämnt. Nu rider vi.", en: "There. That's all there is to it — the rest is doing it evenly. Now we ride." },
  "intro.resten": { sv: "Vi tar resten medan vi rider. Nu kör vi.", en: "We'll take the rest as we ride. Let's go." },
  "intro.tangent.w": { sv: "skänkel på — be om framåt", en: "leg on — ask for forward" },
  "intro.tangent.s": { sv: "skänkel av", en: "leg off" },
  "intro.tangent.space": { sv: "tygeltag — håll i det gröna", en: "rein contact — keep it in the green" },
  "intro.tangent.ad": { sv: "styrning", en: "steering" },
  "intro.tangent.r": { sv: "lättridning", en: "rising trot" },
  "intro.tangent.q": { sv: "byt diagonal", en: "change diagonal" },
  "intro.tangent.e": { sv: "halvhalt — det enda som samlar", en: "half-halt — the only thing that collects" },
  "intro.tangent.shift": { sv: "lätt sits", en: "light seat" },
  "intro.tangent.ctrl": { sv: "djup nedsittning", en: "deep seat" },
  "intro.tangent.t": { sv: "träningsboken", en: "the training book" },
  "intro.tangent.v": { sv: "växla vy", en: "switch view" },
  "intro.tangent.m": { sv: "ljud av/på", en: "sound on/off" },
  "intro.tangent.p": { sv: "ridläraren visar", en: "the instructor demonstrates" },
  "intro.tangent.f": { sv: "spö — läs hästlistan först", en: "whip — read the horse list first" },
  /* Träningsbokens ram (#362). Kapitlen har egna nycklar (#432);
     övningarnas innehåll står ännu kvar på svenska. */
  "bok.lbl": { sv: "Träningsboken · efter Markus Ridhandbok (markusholst.com)", en: "The training book · after Markus Ridhandbok (markusholst.com)" },
  "bok.titel": { sv: "Allt du behöver veta", en: "Everything you need to know" },
  "bok.inledning": { sv: "Kunskapen och övningarna nedan följer ridhandbokens uppbyggnad — fem grundkommandon, formen, övergångarna, skolorna. Texterna är spelets egna. Lektionens moment hämtas härifrån.", en: "The knowledge and exercises below follow the riding handbook's structure — five basic commands, the frame, the transitions, the lateral work. The texts are the game's own. The lesson's movements come from here." },
  "bok.kunskap": { sv: "Hästkunskap", en: "Horse knowledge" },
  "bok.ovningsbanken": { sv: "Övningsbanken · %d övningar", en: "Exercise bank · %d exercises" },
  "bok.tangenter": { sv: "Tangenter", en: "Keys" },
  "bok.knappar": { sv: "Knappar", en: "Buttons" },
  "bok.fran": { sv: "(från %s)", en: "(from %s)" },
  "bok.ga": { sv: "gå — till fots", en: "walk — on foot" },
  "bok.interagera": { sv: "interagera (dörrar, ridlärare, box)", en: "interact (doors, instructor, stall)" },
  "bok.jogga": { sv: "jogga — till fots", en: "jog — on foot" },
  "bok.fot": { sv: "Raderna som är nedtonade kommer när du flyttas upp. I ridningen visas bara de du har, de tre första passen.", en: "The greyed-out rows arrive when you move up a group. While riding, only the ones you have are shown, for the first three lessons." },
  "bok.tillbaka": { sv: "Tillbaka", en: "Back" },
  "bok.lbl_kunskap": { sv: "Träningsboken · hästkunskap · %s", en: "The training book · horse knowledge · %s" },
  "bok.till": { sv: "Till träningsboken", en: "To the training book" },
  "bok.lbl_ovning": { sv: "Träningsboken · övning · %s · från %s", en: "The training book · exercise · %s · from %s" },
  "bok.utforande": { sv: "Utförande", en: "How to ride it" },
  "bok.vanliga_fel": { sv: "Vanliga fel", en: "Common mistakes" },
  "bok.bedoms": { sv: "Bedöms mot utbildningsskalan: %s", en: "Judged against the training scale: %s" },
  /* Träningsbokens kunskapskapitel (#432). Svenskan ordagrant ur KUNSKAP i
     src/ovningar.js; ridhandbokens svenska termer behåller sitt namn med
     förklaring där texten gäller själva ordet. */
  "bok.k.sakerhet.titel": { sv: "Säkerhet och hästhantering", en: "Safety and horse handling" },
  "bok.k.sakerhet.text": { sv: "Rätt hantering av hästen är den viktigaste olycksförebyggande åtgärden som finns. Gå aldrig rakt bakom en häst, led i grimskaft med handen nära grimman, och låt hästen veta var du är. Stallregler finns för hästens skull, inte för ordningens.", en: "Handling the horse correctly is the most important accident prevention there is. Never walk straight behind a horse, lead on the lead rope with your hand close to the headcollar, and let the horse know where you are. Stable rules exist for the horse's sake, not for the sake of order." },
  "bok.k.sakerhet.kalla": { sv: "Ridhandboken del 2", en: "Ridhandboken part 2" },
  "bok.k.sprak.titel": { sv: "Ryttarens och hästens språk", en: "The language of rider and horse" },
  "bok.k.sprak.text": { sv: "All inverkan bygger på att hästen går undan för tryck. Fem grundkommandon räcker för att rida allt: reglera tempot, reglera gångarten, flytta framdelen i sidled, flytta bakdelen i sidled och böj hästen — ett i taget, med en hjälp i taget. Skruva ner bakgrundsbruset: en hjälp som ges hela tiden slutar betyda något.", en: "All aids build on the horse moving away from pressure. Five basic commands are enough to ride everything: regulate the tempo, regulate the gait, move the forehand sideways, move the hindquarters sideways and bend the horse — one at a time, with one aid at a time. Turn down the background noise: an aid that is given all the time stops meaning anything." },
  "bok.k.sprak.kalla": { sv: "Ridhandboken del 5", en: "Ridhandboken part 5" },
  "bok.k.sits.titel": { sv: "Sitsen", en: "The seat" },
  "bok.k.sits.text": { sv: "Den lodräta sitsen är utgångsläget: axel–höft–häl i lodlinje, underskänkeln stilla. Lättridning avlastar hästens rygg i trav — och du ska sitta på rätt diagonal. Den lätta sitsen (fältsits) hör hemma över bommar, i hoppning och i terräng.", en: "The upright seat is the starting position: shoulder–hip–heel in a vertical line, the lower leg still. Rising trot takes weight off the horse's back in trot — and you should be on the correct diagonal. The light seat (jumping seat) belongs over poles, in jumping and out on the trails." },
  "bok.k.sits.kalla": { sv: "Ridhandboken del 6", en: "Ridhandboken part 6" },
  "bok.k.inverkan.titel": { sv: "Inverkan: hand, skänkel, spö", en: "The aids: hand, leg, whip" },
  "bok.k.inverkan.text": { sv: "Handen hör till en mjuk och jämn förbindelse — tygeltag är korta, aldrig hängande. Skänkeln driver; den som ligger på i varje steg blir brus som hästen lär sig sortera bort. Spöet är en förstärkning av skänkeln, inget straff — och på en spörädd häst låter du bli det helt.", en: "The hand belongs to a soft, even contact — rein aids are short, never hanging on. The leg drives; a leg that presses at every step becomes noise the horse learns to tune out. The whip reinforces the leg, it is not a punishment — and on a horse that is afraid of the whip you leave it out entirely." },
  "bok.k.inverkan.kalla": { sv: "Ridhandboken del 7", en: "Ridhandboken part 7" },
  "bok.k.form.titel": { sv: "Hästens form", en: "The horse's frame" },
  "bok.k.form.text": { sv: "Framåt–nedåt — lång hals, låg nos — är kontrollformen som alltid ska finnas ett tygeltag bort, och den första form unghästen lär sig. Arbetet strävar sedan framåt–uppåt. Eftergiften är kvittot: ger du efter med handen ska hästen söka bettet och bära sig själv, inte falla isär.", en: "Forward and down — long neck, low nose — is the control frame that should always be just one take of the rein away, and the first frame a young horse learns. The work then aims forward and up. The release is the receipt: when you give with the hand, the horse should seek the bit and carry itself, not fall apart." },
  "bok.k.form.kalla": { sv: "Ridhandboken del 8", en: "Ridhandboken part 8" },
  "bok.k.overgangar.titel": { sv: "Övergångar", en: "Transitions" },
  "bok.k.overgangar.text": { sv: "Det som skiljer den utbildade hästen från den ogymnastiserade är övergångarna den klarar. Byt, byt och byt igen — gångart, tempo, form — tills hästen väntar på nästa fråga i stället för att somna i den förra. Halvhalten är omdiskuterad som begrepp; det viktiga är omtaget: gör hästen uppmärksam, balansera om, släpp fram.", en: "What separates the trained horse from the ungymnasticised one is the transitions it can do. Change, change and change again — gait, tempo, frame — until the horse waits for the next question instead of falling asleep in the last one. The half-halt is a debated term; what matters is the rebalancing: make the horse attentive, rebalance, let it go forward." },
  "bok.k.overgangar.kalla": { sv: "Ridhandboken del 10", en: "Ridhandboken part 10" },
  "bok.k.rorelser.titel": { sv: "Rörelserna", en: "The movements" },
  "bok.k.rorelser.text": { sv: "Rörelserna delas i lösgörande — som framdelsvändning och skänkelvikning — och samlande, som piruetterna. De lösgörande öppnar kroppen och kan ridas tidigt; de samlande kräver bärighet men kan förberedas långt innan hästen är samlad. Samlade gångarter är beredskap: hästen är redo att göra något annat i varje steg.", en: "The movements are divided into loosening ones — such as turn on the forehand and leg-yield — and collecting ones, such as the pirouettes. The loosening ones open up the body and can be ridden early; the collecting ones need carrying power but can be prepared long before the horse is collected. Collected gaits are readiness: the horse is ready to do something else at every step." },
  "bok.k.rorelser.kalla": { sv: "Ridhandboken del 11", en: "Ridhandboken part 11" },
  "bok.k.skolorna.titel": { sv: "Sidvärtsrörelserna och skolorna", en: "Lateral work and the schools" },
  "bok.k.skolorna.text": { sv: "Fyra sidvärtsrörelser: skänkelvikning, öppna, sluta och förvänd sluta — de tre sista kallas skolorna. I öppnan rider du den böjda hästen ut från innerskänkeln; half-pass heter här diagonalsluta. Skolorna är lekmaterial: byt mellan dem, behåll riktningen men byt böjning, och hästen blir genomsläpplig på riktigt.", en: "Four lateral movements: leg-yield, shoulder-in, travers and renvers — the last three are called the schools. In shoulder-in you ride the bent horse out from the inside leg; half-pass is called diagonalsluta (diagonal travers) in the handbook. The schools are material to play with: switch between them, keep the direction but change the bend, and the horse becomes truly supple." },
  "bok.k.skolorna.kalla": { sv: "Ridhandboken del 13", en: "Ridhandboken part 13" },
  "bok.k.galopp.titel": { sv: "Galopparbete", en: "Canter work" },
  "bok.k.galopp.text": { sv: "Galoppfattningen beskrivs olika av alla klassiska mästare — mysteriet löses med balans: målet är att hästen kan fatta galopp direkt ur varje gångart och tempo. Kontragalopp med behållen böjning är grunden för goda galoppombyten. Rid serpentiner med byten mellan galopp och trav, och fatta galopp på tiometersvolter på långsidan.", en: "Every classical master describes the canter depart differently — the mystery is solved with balance: the goal is that the horse can strike off into canter directly from any gait and tempo. Counter-canter with the bend kept is the foundation for good flying changes. Ride serpentines with changes between canter and trot, and strike off into canter on ten-metre circles on the long side." },
  "bok.k.galopp.kalla": { sv: "Ridhandboken del 14", en: "Ridhandboken part 14" },
  "bok.k.utrustning.titel": { sv: "Utrustning", en: "Equipment" },
  "bok.k.utrustning.text": { sv: "Sadeln ska passa hästen — en pad som döljer felpassning är en tillfällig lösning, ingen permanent. Träns heter det bara om det bär ett tränsbett; annars är det betsel eller huvudlag. Kolla sömmar, spännen och bettets läge varje gång du tränsar: skav i mungipan syns först när det redan gjort ont.", en: "The saddle must fit the horse — a pad that hides a poor fit is a temporary fix, not a permanent one. In Swedish it is only called a träns (snaffle bridle) if it carries a snaffle bit; otherwise it is a betsel or huvudlag (bridle). Check the stitching, the buckles and how the bit sits every time you bridle: rubbing at the corner of the mouth shows only once it has already hurt." },
  "bok.k.utrustning.kalla": { sv: "Ridhandboken del 15", en: "Ridhandboken part 15" },
  "bok.k.markarbete.titel": { sv: "Longering och arbete för hand", en: "Lungeing and work in hand" },
  "bok.k.markarbete.text": { sv: "Longera med syfte — inte för att trötta ut hästen och inte för att tvinga fram en 'form'. Arbete för hand lär hästen böjning i stillastående, flyttningar och så småningom de långsamma rörelserna; mycket av det svåra kan och bör grundläggas från marken.", en: "Lunge with a purpose — not to tire the horse out and not to force a 'frame'. Work in hand teaches the horse bending at a standstill, yielding and eventually the slow movements; much of the difficult work can and should be laid down from the ground." },
  "bok.k.markarbete.kalla": { sv: "Ridhandboken del 17–18", en: "Ridhandboken part 17–18" },
  /* Träningsbokens övningar (#435): syftet och gruppen. Syftets
     svenska är ordagrant OVNINGAR i src/ovningar.js. Namnet är lektionens
     eget, lekmoment.<id>.namn, och gångarten spelets egen, gangart.*. */
  "bok.niva.alla": { sv: "alla", en: "all groups" },
  "bok.niva.grupp2": { sv: "grupp 2", en: "group 2" },
  "bok.niva.grupp3": { sv: "grupp 3", en: "group 3" },
  "bok.niva.grupp4": { sv: "grupp 4", en: "group 4" },
  "bok.niva.grupp5": { sv: "grupp 5", en: "group 5" },
  "bok.niva.hoppgrupp": { sv: "hoppgrupp", en: "jumping group" },
  "bok.o.langtygel.syfte": { sv: "Lösgörande start och avslut. Hästen får sträcka halsen framåt–nedåt och titta sig omkring; du kontrollerar att kontrollformen finns där.", en: "A loosening start and finish. The horse gets to stretch its neck forward and down and look around; you check that the control frame is there." },
  "bok.o.halt_skritt.syfte": { sv: "Ren lydnad. De lägsta dressyrprogrammen är lydnadsövningar — och de behöver ingen bana: en grusväg duger.", en: "Pure obedience. The lowest dressage tests are obedience exercises — and they need no arena: a gravel road will do." },
  "bok.o.trav_skritt.syfte": { sv: "Byt, byt och byt igen. Övergångarna gymnastiserar mer än momenten mellan dem och håller hästen på hjälperna.", en: "Change, change and change again. The transitions gymnasticise more than the movements between them and keep the horse on the aids." },
  "bok.o.storvolt.syfte": { sv: "Böjning och takt. Volten är rund bara om hästen är böjd runt innerskänkeln — annars är den en potatis.", en: "Bend and rhythm. The circle is only round if the horse is bent around the inside leg — otherwise it is a potato." },
  "bok.o.serpentin.syfte": { sv: "Ridvägar och omböjning. Varje båge är en ny volt med ny böjning — och ett nytt tillfälle att fråga om hästen faktiskt lyssnar.", en: "Riding accurate lines and changing the bend. Every loop is a new circle with a new bend — and a new chance to ask whether the horse is really listening." },
  "bok.o.framdelsvandning.syfte": { sv: "DEN grundläggande övningen för att lära bakdelen flytta i sidled — det finns ingen lika bra för något annat.", en: "THE basic exercise for teaching the hindquarters to move sideways — nothing else does it as well." },
  "bok.o.skankelvikning.syfte": { sv: "Första sidvärtsrörelsen: hästen rak, lätt ställd från rörelseriktningen, går undan för skänkeln.", en: "The first lateral movement: the horse straight, slightly flexed away from the direction of travel, yielding to the leg." },
  "bok.o.stromsholm.syfte": { sv: "Kedjan skänkelvikning → framdelsvändning → skänkelvikning tillbaka, allt för samma skänkel. En hel lektion i en övning.", en: "The chain leg-yield → turn on the forehand → leg-yield back, all for the same leg. A whole lesson in one exercise." },
  "bok.o.oppna.syfte": { sv: "Första skolan: den böjda hästen rids ut från innerskänkeln. Bogarna in från spåret, bakbenen kvar — hästen tittar bort från vägen den går.", en: "The first of the schools: the bent horse is ridden out from the inside leg. Shoulders in from the track, hind legs still on it — the horse looks away from the way it is going." },
  "bok.o.kontrabojning.syfte": { sv: "Rid med böjning åt fel håll — det tränar din hjälpgivning, hästens hjälpförståelse, och lägger grunden för kontragalopp och ombyten.", en: "Ride with the bend the wrong way — it trains your aids and the horse's understanding of them, and lays the foundation for counter-canter and flying changes." },
  "bok.o.galoppfattning.syfte": { sv: "Hörnet böjer hästen åt rätt håll och gör fattningen nästan självklar. Målet på sikt: kunna fatta ur varje gångart, i varje tempo.", en: "The corner bends the horse the right way and makes the strike-off almost a matter of course. The long-term goal: being able to strike off from any gait, at any tempo." },
  "bok.o.voltfattning.syfte": { sv: "Volten på långsidan ger tre fattningspunkter — i början, mitten och slutet. Precisionen är själva övningen.", en: "The circle on the long side gives three strike-off points — at the start, in the middle and at the end. The precision is the exercise itself." },
  "bok.o.galoppserpentin.syfte": { sv: "Varannan båge i galopp, varannan i trav. Övergångarna mitt i vägbytet gör hästen kvick på hjälperna utan att bli het.", en: "Every other loop in canter, every other in trot. The transitions in the middle of the change of direction make the horse quick to the aids without getting hot." },
  "bok.o.kontragalopp.syfte": { sv: "Galopp på 'fel' ben med behållen böjning — grunden för galoppombytet och det bästa balansprovet som finns.", en: "Canter on the 'wrong' lead with the bend kept — the foundation for the flying change and the best test of balance there is." },
  "bok.o.halvhalter.syfte": { sv: "Kärt barn har många namn — kalla det halvhalt eller omtag: gör hästen uppmärksam, balansera om, släpp fram. Före varje hörn, tills det sker av sig självt.", en: "It goes by many names — call it a half-halt or a rebalancing: make the horse attentive, rebalance, let it go forward. Before every corner, until it happens by itself." },
  "bok.o.ridvagar.syfte": { sv: "Hoppningens hemlighet: rid vägen, inte hindret. Hela banan i galopp med exakta vändpunkter — bommarna är oväsentliga, linjen är allt.", en: "The secret of jumping: ride the line, not the fence. The whole course in canter with exact turning points — the poles do not matter, the line is everything." },
  /* Övningarnas steg och vanliga fel (#437). Svenskan är ordagrant OVNINGAR.
     Första steget är lektionens egen rad, lekmoment.<id>.text. */
  "bok.o.langtygel.steg2": { sv: "Behåll rak väg med sätet och blicken, inte med handen.", en: "Keep a straight line with your seat and your eyes, not with your hand." },
  "bok.o.langtygel.steg3": { sv: "Ta upp tyglarna stegvis utan att takten ändras.", en: "Take up the reins gradually without the rhythm changing." },
  "bok.o.langtygel.fel1": { sv: "Hästen drar sig ihop när tyglarna tas upp — du tog upp för fort.", en: "The horse tenses up when you take up the reins — you did it too quickly." },
  "bok.o.langtygel.fel2": { sv: "Slingrande väg: styr med kroppen, inte tygeln.", en: "A wavering line: steer with your body, not the rein." },
  "bok.o.halt_skritt.steg2": { sv: "Stå kvar tills du bestämmer något annat. Stillastående är en övning.", en: "Stay there until you decide otherwise. Standing still is an exercise." },
  "bok.o.halt_skritt.steg3": { sv: "Skritta fram utan att hästen faller åt sidan.", en: "Walk on without the horse falling to one side." },
  "bok.o.halt_skritt.fel1": { sv: "Halten smyger fram över flera steg — begär den tydligare.", en: "The halt creeps forward over several steps — ask for it more clearly." },
  "bok.o.halt_skritt.fel2": { sv: "Hästen backar i halten: för mycket hand, för lite säte.", en: "The horse steps back in the halt: too much hand, too little seat." },
  "bok.o.trav_skritt.steg2": { sv: "Förbered varje övergång ett par steg innan — sitt ner, andas, be.", en: "Prepare every transition a few strides ahead — sit down, breathe, ask." },
  "bok.o.trav_skritt.steg3": { sv: "Nedåtgående övergång utan att hästen faller på framdelen.", en: "Ride the downward transition without the horse falling onto the forehand." },
  "bok.o.trav_skritt.fel1": { sv: "Hästen 'ramlar' ner i skritt: mer skänkel IN i övergången.", en: "The horse 'tumbles' down into walk: more leg INTO the transition." },
  "bok.o.trav_skritt.fel2": { sv: "Traven rusar iväg efteråt — halvera tempot med sätet direkt.", en: "The trot rushes off afterwards — halve the tempo with your seat straight away." },
  "bok.o.storvolt.steg2": { sv: "Inre skänkel böjer, yttre tygel bestämmer voltens storlek.", en: "The inside leg bends, the outside rein decides the size of the circle." },
  "bok.o.storvolt.steg3": { sv: "Samma takt hela varvet — räkna högt om det behövs.", en: "The same rhythm all the way round — count out loud if you need to." },
  "bok.o.storvolt.fel1": { sv: "Volten blir äggformad mot ingången: hästen drar hemåt.", en: "The circle turns egg-shaped towards the entrance: the horse is drawn towards home." },
  "bok.o.storvolt.fel2": { sv: "Inre tygeln gör böjningen — då faller ytterbogen ut.", en: "The inside rein is making the bend — then the outside shoulder falls out." },
  "bok.o.serpentin.steg2": { sv: "Byt böjning över medellinjen — några raka steg mitt i.", en: "Change the bend over the centre line — a few straight strides in between." },
  "bok.o.serpentin.steg3": { sv: "I lättridning: byt diagonal i varje bågbyte.", en: "In rising trot: change diagonal at every change of loop." },
  "bok.o.serpentin.fel1": { sv: "Bågarna olika stora — bestäm vändpunkterna i förväg.", en: "The loops are different sizes — decide the turning points in advance." },
  "bok.o.serpentin.fel2": { sv: "Omböjningen sker i handen i stället för i kroppen.", en: "The change of bend happens in the hand instead of in the body." },
  "bok.o.framdelsvandning.steg2": { sv: "Inre skänkeln bakom gjorden frågar; handen hindrar bara framåtsteg.", en: "The inside leg behind the girth asks; the hand only prevents steps forward." },
  "bok.o.framdelsvandning.steg3": { sv: "Ett steg i taget — belöna varje korrekt steg med paus.", en: "One step at a time — reward every correct step with a pause." },
  "bok.o.framdelsvandning.fel1": { sv: "Hästen går framåt: mer hand är fel svar, be om färre steg.", en: "The horse walks forward: more hand is the wrong answer, ask for fewer steps." },
  "bok.o.framdelsvandning.fel2": { sv: "Snurrar för fort — då flyttar hästen sig undan, inte på hjälp.", en: "Spinning too fast — then the horse is moving out of the way, not answering the aid." },
  "bok.o.skankelvikning.steg2": { sv: "Be hästen flytta sig i sidled mot spåret — framdel och bakdel samtidigt.", en: "Ask the horse to move sideways towards the track — forehand and hindquarters together." },
  "bok.o.skankelvikning.steg3": { sv: "Gör halt mitt i, stå, och fortsätt för samma skänkel.", en: "Halt halfway, stand, and carry on for the same leg." },
  "bok.o.skankelvikning.fel1": { sv: "Hästen blir öppen som en sax: för mycket sidled, för lite framåt.", en: "The horse opens up like a pair of scissors: too much sideways, too little forward." },
  "bok.o.skankelvikning.fel2": { sv: "Böjning i halsen i stället för ställning — släpp inre tygeln.", en: "Bend in the neck instead of flexion — release the inside rein." },
  "bok.o.stromsholm.steg2": { sv: "Halt — framdelsvändning för samma skänkel.", en: "Halt — turn on the forehand for the same leg." },
  "bok.o.stromsholm.steg3": { sv: "Skänkelvik tillbaka till spåret, fortfarande samma skänkel.", en: "Leg-yield back to the track, still for the same leg." },
  "bok.o.stromsholm.fel1": { sv: "Bytt skänkel halvvägs — då tränade du två halva övningar.", en: "Changed leg halfway — then you trained two half exercises." },
  "bok.o.stromsholm.fel2": { sv: "Vändningen rusar: dela den i enskilda steg igen.", en: "The turn rushes: split it into single steps again." },
  "bok.o.oppna.steg2": { sv: "Behåll böjningen och för framdelen ett spår in i banan.", en: "Keep the bend and bring the forehand one track into the arena." },
  "bok.o.oppna.steg3": { sv: "Rid framåt–sidvärts längs långsidan; avsluta med att rida rakt fram.", en: "Ride forward and sideways along the long side; finish by riding straight ahead." },
  "bok.o.oppna.fel1": { sv: "Bara halsen viks in — böjningen ska gå genom hela kroppen.", en: "Only the neck folds in — the bend should go through the whole body." },
  "bok.o.oppna.fel2": { sv: "Tempot dör: öppnan är en framåtrörelse, inte en broms.", en: "The tempo dies: shoulder-in is a forward movement, not a brake." },
  "bok.o.kontrabojning.steg2": { sv: "Samma sak i trav. Vägen bestäms av dig, inte av böjningen.", en: "The same thing in trot. You decide the line, not the bend." },
  "bok.o.kontrabojning.steg3": { sv: "Växla inner- och ytterböjning på långsidan utan att spåret ändras.", en: "Switch between inside and outside bend on the long side without leaving the track." },
  "bok.o.kontrabojning.fel1": { sv: "Hästen följer böjningen ut från spåret — sätet håller vägen.", en: "The horse follows the bend off the track — your seat keeps the line." },
  "bok.o.kontrabojning.fel2": { sv: "Omställningen sker med ryck: den ska ta flera steg.", en: "The change of flexion comes with a jerk: it should take several strides." },
  "bok.o.galoppfattning.steg2": { sv: "Yttre skänkeln bakom gjorden frågar; sitt ner och släpp fram språnget.", en: "The outside leg behind the girth asks; sit down and let the canter stride through." },
  "bok.o.galoppfattning.steg3": { sv: "Galoppera långsidan, fånga i trav före nästa kortsida.", en: "Canter the long side, come back to trot before the next short side." },
  "bok.o.galoppfattning.fel1": { sv: "Rusad trav före fattningen — då blev det fel galopp eller ingen.", en: "Rushed trot before the strike-off — that gives the wrong lead or no canter at all." },
  "bok.o.galoppfattning.fel2": { sv: "Fel galopp: fånga i trav direkt, gör om i nästa hörn i stället för att tvinga.", en: "Wrong lead: come back to trot at once and try again in the next corner instead of forcing it." },
  "bok.o.voltfattning.steg2": { sv: "Fatta galopp på voltens första fjärdedel. Fånga. Gör om — fatta i mitten.", en: "Strike off into canter in the first quarter of the circle. Come back to trot. Again — strike off in the middle." },
  "bok.o.voltfattning.steg3": { sv: "Tredje varvet: fatta i voltens sista fjärdedel, rakt ut på spåret.", en: "Third time round: strike off in the last quarter of the circle, straight out onto the track." },
  "bok.o.voltfattning.fel1": { sv: "Volten växer när du tänker på fattningen — vägen först, alltid.", en: "The circle grows when you think about the strike-off — the line first, always." },
  "bok.o.voltfattning.fel2": { sv: "Fattningen 'händer' i stället för att bestämmas: bestäm punkten högt.", en: "The strike-off 'happens' instead of being decided: say the point out loud." },
  "bok.o.galoppserpentin.steg2": { sv: "Fattningen ska komma ur bågens böjning — inte ur fart.", en: "The strike-off should come out of the bend of the loop — not out of speed." },
  "bok.o.galoppserpentin.steg3": { sv: "Sista bågen: behåll traven och rid framåt–nedåt som belöning.", en: "Last loop: stay in trot and ride forward and down as a reward." },
  "bok.o.galoppserpentin.fel1": { sv: "Ombytet blir stressigt: gör bågarna större, inte tempot lägre.", en: "The change gets stressful: make the loops bigger, not the tempo slower." },
  "bok.o.galoppserpentin.fel2": { sv: "Traven mellan bågarna rusar — sätt dig och vänta ut den.", en: "The trot between the loops rushes — sit down and wait it out." },
  "bok.o.kontragalopp.steg2": { sv: "Behåll ställningen över fattningsbenet hela vägen.", en: "Keep the flexion over the leading leg all the way." },
  "bok.o.kontragalopp.steg3": { sv: "Stora, mjuka vägar först; trängre vändningar allteftersom balansen bär.", en: "Large, soft lines first; tighter turns as the balance allows." },
  "bok.o.kontragalopp.fel1": { sv: "Hästen byter själv — vägarna för trånga för dagsformen.", en: "The horse changes lead by itself — the lines are too tight for its form today." },
  "bok.o.kontragalopp.fel2": { sv: "Ombytt böjning: då är det bara fel galopp, inte kontragalopp.", en: "The bend has switched: then it is just the wrong lead, not counter-canter." },
  "bok.o.halvhalter.steg2": { sv: "Hörnet rids som en kvarts volt — inte som en kana.", en: "Ride the corner as a quarter of a circle — not as a slide." },
  "bok.o.halvhalter.steg3": { sv: "Ut ur hörnet: kontrollera att tempot är exakt det du hade innan.", en: "Out of the corner: check that the tempo is exactly what you had before." },
  "bok.o.halvhalter.fel1": { sv: "Omtaget blir en broms som hänger kvar — eftergiften är halva övningen.", en: "The half-halt becomes a brake that hangs on — the release is half the exercise." },
  "bok.o.halvhalter.fel2": { sv: "Bara hand: utan säte och skänkel är det ett ryck, inget omtag.", en: "Only hand: without seat and leg it is a jerk, not a half-halt." },
  "bok.o.ridvagar.steg2": { sv: "Rid banans väg i galopp utan att hoppa — förbi varje hinder på anridningslinjen.", en: "Ride the line of the course in canter without jumping — past every fence on the approach line." },
  "bok.o.ridvagar.steg3": { sv: "Samma tempo hela vägen: banans takt sätts före första vändningen.", en: "The same tempo all the way: the rhythm of the course is set before the first turn." },
  "bok.o.ridvagar.fel1": { sv: "Blicken på hindret drar dig ur vägen — titta dit du ska, inte på bommen.", en: "Looking at the fence pulls you off your line — look where you are going, not at the pole." },
  "bok.o.ridvagar.fel2": { sv: "Tempot stiger för varje 'hinder': fång med omtag i varje sväng.", en: "The tempo rises with every 'fence': catch it with a half-halt in every turn." },
  /* Teorisalens ram (#364). Frågorna och svarsalternativen är undervisande
     text ur kunskapskapitlen och står kvar på svenska; här ligger bara ramen. */
  "teori.lbl_fraga": { sv: "Teorisalen · fråga %d av %d", en: "The classroom · question %d of %d" },
  "teori.avbryt": { sv: "Avbryt", en: "Cancel" },
  "teori.ratt": { sv: "Rätt.", en: "Correct." },
  "teori.fel": { sv: "Inte riktigt — %s.", en: "Not quite — %s." },
  "teori.lbl_resultat": { sv: "Teorisalen · resultat", en: "The classroom · result" },
  "teori.resultat": { sv: "%d rätt av %d", en: "%d out of %d correct" },
  "teori.omdome_3": { sv: "Ridläraren nickar. Teorin sitter — nu ska den ner i sadeln.", en: "The instructor nods. The theory is in place — now it needs to get down into the saddle." },
  "teori.omdome_2": { sv: "Nästan. Slå upp det sista i träningsboken.", en: "Almost. Look up the last one in the training book." },
  "teori.omdome_1": { sv: "Sätt dig en stund med träningsboken — teorin gör ridningen billigare.", en: "Sit down with the training book for a while — the theory makes the riding easier." },
  "teori.tillbaka": { sv: "Tillbaka till stallet", en: "Back to the stable" },
  "teori.oppna_bok": { sv: "Öppna träningsboken", en: "Open the training book" },
  /* Teorisalens frågor och svar (#430). Svenskan ordagrant ur FRAGOR i
     src/ovningar.js. Ridhandbokens svenska termer behåller sitt namn i
     engelskan, med förklaring i parentes, när frågan gäller själva ordet. */
  "teori.q.kontrollform": { sv: "Vilken form är ”kontrollformen” som alltid ska finnas ett tygeltag bort?", en: "Which frame is the “control frame” that should always be just one take of the rein away?" },
  "teori.q.kontrollform.alt0": { sv: "Framåt–nedåt", en: "Forward and down" },
  "teori.q.kontrollform.alt1": { sv: "Samlad form", en: "Collected frame" },
  "teori.q.kontrollform.alt2": { sv: "Bakom handen", en: "Behind the bit" },
  "teori.q.eftergift": { sv: "Vad prövar eftergiften?", en: "What does giving with the rein test?" },
  "teori.q.eftergift.alt0": { sv: "Att hästen söker bettet och bär sig själv", en: "That the horse seeks the bit and carries itself" },
  "teori.q.eftergift.alt1": { sv: "Hästens topptempo", en: "The horse's top speed" },
  "teori.q.eftergift.alt2": { sv: "Sadelns läge", en: "The position of the saddle" },
  "teori.q.skolorna": { sv: "Vad kallas öppna, sluta och förvänd sluta tillsammans?", en: "What are shoulder-in, travers and renvers called together?" },
  "teori.q.skolorna.alt0": { sv: "Skolorna", en: "The schools" },
  "teori.q.skolorna.alt1": { sv: "Vändningarna", en: "The turns" },
  "teori.q.skolorna.alt2": { sv: "Programmen", en: "The tests" },
  "teori.q.diagonalsluta": { sv: "Vad heter half-pass i ridhandbokens språk?", en: "What is half-pass called in the handbook's Swedish terms?" },
  "teori.q.diagonalsluta.alt0": { sv: "Diagonalsluta", en: "Diagonalsluta (diagonal travers)" },
  "teori.q.diagonalsluta.alt1": { sv: "Skänkelvikning", en: "Skänkelvikning (leg-yield)" },
  "teori.q.diagonalsluta.alt2": { sv: "Förvänd piruett", en: "Förvänd piruett (reverse pirouette)" },
  "teori.q.framdelsvandning": { sv: "Vilken övning lär bakdelen att flytta i sidled?", en: "Which exercise teaches the hindquarters to move sideways?" },
  "teori.q.framdelsvandning.alt0": { sv: "Framdelsvändning", en: "Turn on the forehand" },
  "teori.q.framdelsvandning.alt1": { sv: "Ryggning", en: "Rein-back" },
  "teori.q.framdelsvandning.alt2": { sv: "Stora volten", en: "The large circle" },
  "teori.q.samling": { sv: "Vad är det enda som bygger samling?", en: "What is the only thing that builds collection?" },
  "teori.q.samling.alt0": { sv: "Halvhalter — omtag", en: "Half-halts — rebalancing" },
  "teori.q.samling.alt1": { sv: "Mer skänkel hela tiden", en: "More leg all the time" },
  "teori.q.samling.alt2": { sv: "Kortare tyglar", en: "Shorter reins" },
  "teori.q.longering": { sv: "När är det rätt att longera enligt handboken?", en: "When is it right to lunge, according to the handbook?" },
  "teori.q.longering.alt0": { sv: "Med syfte — aldrig bara för att trötta ut hästen", en: "With a purpose — never just to tire the horse out" },
  "teori.q.longering.alt1": { sv: "För att få bort överskottsenergi", en: "To get rid of excess energy" },
  "teori.q.longering.alt2": { sv: "För att forma halsen", en: "To shape the neck" },
  "teori.q.overgang": { sv: "Vad gör en övergång?", en: "What does a transition do?" },
  "teori.q.overgang.alt0": { sv: "Byter gångart, tempo eller form", en: "Changes gait, tempo or frame" },
  "teori.q.overgang.alt1": { sv: "Byter varv", en: "Changes rein" },
  "teori.q.overgang.alt2": { sv: "Byter diagonal", en: "Changes diagonal" },
  "teori.q.kontrabojning": { sv: "Varför rids kontraböjning?", en: "Why is counter-flexion ridden?" },
  "teori.q.kontrabojning.alt0": { sv: "Den tränar hjälperna och förbereder galoppombyten", en: "It trains the aids and prepares for canter changes" },
  "teori.q.kontrabojning.alt1": { sv: "Den vilar hästens rygg", en: "It rests the horse's back" },
  "teori.q.kontrabojning.alt2": { sv: "Den ser snygg ut för domaren", en: "It looks good to the judge" },
  "teori.q.crokino": { sv: "Vad gäller för spöet på Crokino?", en: "What applies to the whip on Crokino?" },
  "teori.q.crokino.alt0": { sv: "Låt bli det helt — det står på hästlistan", en: "Leave it out entirely — it says so on the horse list" },
  "teori.q.crokino.alt1": { sv: "Bara lätta klappar", en: "Only light taps" },
  "teori.q.crokino.alt2": { sv: "Bara i galopp", en: "Only in canter" },
  "teori.q.utbildad": { sv: "Vad skiljer den utbildade hästen från den ogymnastiserade?", en: "What sets the trained horse apart from the ungymnasticised one?" },
  "teori.q.utbildad.alt0": { sv: "Övergångarna den klarar", en: "The transitions it can manage" },
  "teori.q.utbildad.alt1": { sv: "Hur hög den hoppar", en: "How high it jumps" },
  "teori.q.utbildad.alt2": { sv: "Färgen på täcket", en: "The colour of its rug" },
  "teori.q.tjugo_minuter": { sv: "Varför finns de tjugo minuterna i stallet före lektionen?", en: "Why are there twenty minutes in the stable before the lesson?" },
  "teori.q.tjugo_minuter.alt0": { sv: "Dagsformen och sadelläget avgör hela ritten", en: "The horse's form on the day and the saddle fit decide the whole ride" },
  "teori.q.tjugo_minuter.alt1": { sv: "Ridläraren behöver rast", en: "The instructor needs a break" },
  "teori.q.tjugo_minuter.alt2": { sv: "Hästen ska hinna äta klart", en: "The horse needs to finish eating" },
  "falt.rid": { sv: "Galoppera rakt längs långsidan. Driv en gång till för fyrsprång. Vi saktar av före hörnet.", en: "Canter straight down a long side. Ask for more pace again to gallop. We slow down before the corner." },
  "falt.driv": { sv: "Driv för fyrsprång", en: "Ask for gallop" },
  "gangart.gallop": { sv: "Fyrsprång", en: "Gallop" },
  "panel.leder": { sv: "Leder", en: "Leading" },
  "panel.fler": { sv: "Fler handlingar", en: "More actions" },
  "panel.hjalp": { sv: "Hjälp", en: "Help" },
  /* #264 GAIT_READABILITY_AND_UGNETA: gångartens läge i panelen. Sitsen
     är assisterad och får inte låta som en prestation. */
  "sits.lattridning": { sv: "lättridning (assisterad)", en: "rising trot (assisted)" },
  "sits.latt": { sv: "lätt sits", en: "light seat" },
  "sits.sittande": { sv: "sittande", en: "seated" },
  "galopp.hoger": { sv: "höger galopp", en: "right lead" },
  "galopp.vanster": { sv: "vänster galopp", en: "left lead" },
  "gangart.byte": { sv: "%s till %s", en: "%s to %s" },
  /* Ugneta är ridinstruktören, hon/henne. Titeln står i hennes yta. */
  /* #264 GAIT_UGNETA_REVIEW_R1: live-signalerna. Den svenska texten är
     EXAKT kanonens (RidKanon.UGNETA.LIVE, ur src/larare.js) — provet
     jämför dem — och signalens id är identiteten, aldrig texten. */
  "ugneta.live.framat.fel": { sv: "Rid framåt", en: "Ride forward" },
  "ugneta.live.framat.bra": { sv: "Bra rytm", en: "Good rhythm" },
  "ugneta.live.hand.fel": { sv: "Mjukare hand", en: "Softer hands" },
  "ugneta.live.hand.bra": { sv: "Mjuk hand", en: "Soft hands" },
  "ugneta.live.lugn.fel": { sv: "Andas ut", en: "Breathe out" },
  "ugneta.live.lugn.bra": { sv: "Fint lugn", en: "Nice and calm" },
  "ugneta.live.sits.fel": { sv: "Sitt stilla", en: "Sit still" },
  "ugneta.live.sits.bra": { sv: "Bra sits", en: "Good seat" },
  "ugneta.live.timing.fel": { sv: "Vänta på svaret", en: "Wait for the answer" },
  "ugneta.live.timing.bra": { sv: "Precis så", en: "Just like that" },
  "ugneta.live.vagen.fel": { sv: "Titta dit du ska", en: "Look where you are going" },
  "ugneta.live.vagen.bra": { sv: "Bra linje", en: "Good line" },
  "ugneta.titel": { sv: "Ugneta · Ridinstruktör", en: "Ugneta · Riding instructor" },
  /* Flaggan visar det språk som GÄLLER; trycket byter. */
  "sprak.nuvarande": { sv: "Svenska", en: "English" },
  "sprak.byt": { sv: "Byt språk till engelska", en: "Switch language to Swedish" },
  /* Ugnetas ridrader utanför lektionen. Beröm pekar på något som faktiskt
     hände; tangenten är den spelaren faktiskt har (%s). */
  "ugneta.rad.borja_skritt": { sv: "Börja i skritt. Tryck på %s en gång.", en: "Start in walk. Press %s once." },
  "ugneta.rad.bra_skritt": { sv: "Bra! Du håller en lugn skritt.", en: "Good! You're keeping a steady walk." },
  "ugneta.rad.be_om_trav": { sv: "Be om trav med ett tryck på %s.", en: "Ask for trot by pressing %s once." },
  "ugneta.rad.lattridning": { sv: "Nu rider du lätt. Ryttaren följer travens rytm automatiskt.", en: "You're rising to the trot. Your rider follows the rhythm automatically." },
  "ugneta.rad.galopp": { sv: "Nu galopperar du. Rid en stor båge.", en: "You're cantering now. Ride a large curve." },
  "ugneta.rad.fin_overgang": { sv: "Fint! Det blev en lugn övergång.", en: "Well done! That was a smooth transition." },
  "interaktion.sitt_av": { sv: "SITT AV", en: "DISMOUNT" },

  /* Utrustningsstegets namn är en RÄKNARE, inte kanon: "Utrustning 2/4"
     står inte i ridhandboken, den är HUD:ens sätt att numrera sadelfaserna.
     Därför ligger den här och inte i skotsel.js. */
  "forb.utrustning_steg": { sv: "Utrustning %d/%d", en: "Tacking up %d/%d" },

  /* ── Uppsittning och avsittning (HorseService) ─────────────────────── */
  "hast.inte_redo": { sv: "Hästen är inte färdig att sitta upp på",
    en: "The horse is not ready to be ridden" },
  "hast.oregistrerad": { sv: "Hästen är inte registrerad",
    en: "The horse is not registered" },
  "hast.upptagen": { sv: "Hästen är redan upptagen", en: "The horse is already taken" },
  "hast.rider_redan": { sv: "Du rider redan", en: "You are already riding" },
  "hast.ingen_karaktar": { sv: "Ingen karaktär", en: "No character" },
  "hast.for_langt": { sv: "För långt bort", en: "Too far away" },
  "hast.ingen_levande": { sv: "Ingen levande karaktär", en: "No living character" },
  "hast.sitsen_tog_inte": { sv: "Sitsen tog inte", en: "The seat did not take" },
  "hast.ogiltig": { sv: "Ogiltig häst", en: "Invalid horse" },

  /* ── Loopen (GameplayService) ──────────────────────────────────────── */
  "spel.ingen_hast": { sv: "Du har ingen tilldelad häst",
    en: "You have not been given a horse" },
  /* Ankomsten på webben (P2, L4): ridläraren tilldelar inte längre hästen,
     så meningen om henne i stallgången är borta. Vädret är ett eget
     argument, på samma språk. */
  "spel.framme": { sv: "Du är framme på Husbyvägen 1A. %s", en: "You have arrived at Husbyvägen 1A. %s" },
  "vader.sol": { sv: "Kvällssolen ligger över åkrarna.", en: "The evening sun lies over the fields." },
  "vader.mulet": { sv: "Mulet och stilla över Bro.", en: "Overcast and still over Bro." },
  "vader.regn": { sv: "Regnet trummar på plåttaken.", en: "Rain drums on the tin roofs." },
  "ugneta.nasta_steg": { sv: "Nästa steg", en: "Next step" },
  "spel.hast_saknas": { sv: "Din häst finns inte i världen än",
    en: "Your horse is not in the world yet" },
  "spel.for_langt": { sv: "Du står för långt bort", en: "You are standing too far away" },
  "spel.ogiltigt_steg": { sv: "Ogiltigt steg", en: "Invalid step" },
  "spel.ogiltigt_svar": { sv: "Ogiltigt svar", en: "Invalid answer" },
  "spel.inget_pass": { sv: "Du har inget pass igång", en: "You have no session going" },
  "spel.ingen_sparning": { sv: "Sparningen är inte igång", en: "Saving is not running" },
  "spel.inte_din_hast": { sv: "Det är inte din häst", en: "That is not your horse" },

  /* ── Takten (Skopa) ─────────────────────────────────────────────────
     #259 Gate 1A. Serverns fjärrfunktioner har en per-spelare-skopa, och
     den som trycker fortare än en människa hinner får det här nejet.
     Texten säger VAD spelaren ska göra — vänta — och inte att hon gjorde
     något fel: en ärlig spelare på dålig uppkoppling kan nå hit, och hon
     ska inte läsa en anklagelse. */
  "takt.for_snabbt": { sv: "Det där gick för snabbt — vänta ett ögonblick",
    en: "That was too quick — wait a moment" },
  "spel.redan_redo": { sv: "Hästen står redan färdig", en: "The horse is already ready" },
  "spel.redan_ridit": { sv: "Du har redan ridit idag", en: "You have already ridden today" },
  "spel.gammal_klient": { sv: "Skötseln görs moment för moment nu — uppdatera klienten.",
    en: "Care is done step by step now — please update your client." },

  /* ── Passet (Pass.luau) ────────────────────────────────────────────── */
  "pass.sitter_redan": { sv: "du sitter redan upp", en: "you are already mounted" },
  "pass.redan_igang": { sv: "passet är redan igång", en: "the session is already going" },
  "pass.rider_inte": { sv: "du rider inte", en: "you are not riding" },
  "pass.redan_raknat": { sv: "passet är redan räknat", en: "the session is already counted" },
  "pass.sitt_av_forst": { sv: "sitt av först", en: "dismount first" },
  "pass.inte_dags": { sv: "det är inte dags för eftervård", en: "it is not time for aftercare" },
  "pass.okant_moment": { sv: "okänt moment", en: "unknown step" },
  "pass.redan_gjort": { sv: "redan gjort", en: "already done" },
  "pass.fel_tur": { sv: "fel tur — %s står på tur", en: "wrong turn — %s is next" },
  "pass.sitter_fortfarande": { sv: "du sitter fortfarande upp", en: "you are still mounted" },
  "pass.inte_ridit": { sv: "du har inte ridit än", en: "you have not ridden yet" },
  "pass.aterstar": { sv: "%s återstår", en: "%s remains" },
  "pass.eftervarden": { sv: "eftervården", en: "the aftercare" },

  /* ── Förberedelsen (Preparation.luau) ──────────────────────────────── */
  "forb.fel_hast": { sv: "fel häst", en: "wrong horse" },
  "forb.oppet_fynd": { sv: "Stallet hittade något. Bestäm vad du gör åt det först.",
    en: "You found something. Decide what to do about it first." },
  "forb.okand_fas": { sv: "okänd fas", en: "unknown phase" },
  "forb.uppsittning_inte_steg": { sv: "uppsittningen är inget förberedelsesteg",
    en: "mounting is not a preparation step" },
  "forb.redan_gjort": { sv: "redan gjort", en: "already done" },
  "forb.fel_tur": { sv: "fel tur — %s står på tur", en: "wrong turn — %s is next" },
  // Fallback när ett avslag med %s saknar sitt argument (#246 A). Den
  // säger samma sak som nyckeln den fyller — nästa steg i HÄSTENS
  // förberedelse — och inför ingen annan betydelse: "fel tur" handlar om
  // ordningen i förberedelsen, aldrig om att en annan ryttare väntar.
  "forb.nasta_steget": { sv: "nästa steg i förberedelsen",
    en: "the next preparation step" },
  "forb.inget_kvar": { sv: "inget kvar", en: "nothing left" },
  "forb.nagot_annat": { sv: "något annat", en: "something else" },
  "forb.okant_moment": { sv: "okänt moment", en: "unknown step" },
  "forb.inget_att_rapportera": { sv: "det finns inget att rapportera",
    en: "there is nothing to report" },
  "forb.redan_rapporterat": { sv: "redan rapporterat", en: "already reported" },
  "forb.okant_svar": { sv: "okänt svar", en: "unknown answer" },
  "forb.inte_ditt_beslut": { sv: "Det är inte ditt beslut att ta. Säg till ridläraren.",
    en: "That is not your decision to make. Tell the instructor." },
  /* Om skötselkanonen saknar mening för just det fyndet. Ska inte hända —
     men om det gör det ska spelaren läsa något begripligt, inte en nyckel. */
  "forb.nagot_ar_fel": { sv: "Något är inte som det ska.", en: "Something is not right." },
  "forb.lararen_tar_over": { sv: "%s Ridläraren tar över — hästen ska inte arbeta i dag. Du har gjort precis rätt.",
    en: "%s The instructor takes over — the horse is not to work today. You did exactly the right thing." },
  "forb.inte_din_hast": { sv: "det är inte din häst", en: "that is not your horse" },
  "forb.utrustning_av": { sv: "Utrustning %d/%d", en: "Tack %d/%d" },

  /* ── Skötsel-HUD:en (PreparationController) ────────────────────────── */
  "hud.gor_i_ordning": { sv: "Gör i ordning din häst", en: "Get your horse ready" },
  "hud.lararen_tar_over": { sv: "Ridläraren tar över", en: "The instructor takes over" },
  "hud.du_hittade_nagot": { sv: "Stallet hittade något", en: "The stable found something" },
  /* #274: efter ett välfärdsstopp får spelaren en väg vidare. Knappen bär den friska
     hästens namn; finns ingen frisk häst är det ett besked, inte en tom knapp. */
  "hud.fortsatt_med": { sv: "Fortsätt med %s", en: "Continue with %s" },
  "spel.ingen_frisk_hast": { sv: "Det finns ingen frisk häst åt dig just nu", en: "There is no healthy horse for you right now" },
  "forb.inget_stopp": { sv: "Det finns inget stopp att fortsätta från", en: "There is no stop to continue from" },
  "forb.stopp_ingen_frisk": { sv: "Ridläraren har ingen frisk häst åt dig just nu. Kom tillbaka nästa dag — du kan fortfarande sköta om hästarna i stallet.",
    en: "The instructor has no healthy horse for you right now. Come back tomorrow — you can still look after the horses in the stable." },
  "hud.ta_hand_om_henne": { sv: "Ta hand om hästen", en: "Take care of your horse" },
  "hud.passet_osparat": { sv: "Passet är klart men inte sparat", en: "Session complete but not saved" },
  "lektionsminne.nasta_pass": { sv: "Nästa gång kan du välja ”%s” hos Ugneta.", en: "Next time, try “%s” with Ugneta." },
  "hud.passet_sparat": { sv: "Passet är klart och sparat", en: "The session is done and saved" },
  "hud.ritt_samma": { sv: "Samma häst igen", en: "Ride the same horse again" },
  "hud.ritt_ny": { sv: "Rid igen — ny häst", en: "Ride a different horse" },
  "hud.ritt_detaljer": { sv: "Mer om passet", en: "Ride details" },
  "eftervard.delad_klar": { sv: "Du hjälpte till. Stallet tar hand om resten.", en: "You helped out. The stable takes care of the rest." },
  "hud.bra_jobbat": { sv: "Bra jobbat. Du har ridit ditt pass idag.",
    en: "Well done. You have ridden your session today." },
  "hud.vantar_pa_hast": { sv: "Väntar på din häst", en: "Waiting for your horse" },
  "hud.hast_inte_i_varlden": { sv: "Hästen är tilldelad men står inte i världen än.",
    en: "Your horse has been assigned to you but is not in the world yet." },
  "hud.du_rider": { sv: "Du rider", en: "You are riding" },
  "hud.klar_sitt_upp": { sv: "Klar — du kan sitta upp", en: "Ready — you can mount" },
  "hud.kolla_gjorden": { sv: "Kontrollera gjorden en sista gång.",
    en: "Check the girth one last time." },
  "hud.gick_inte_nu": { sv: "Det gick inte just nu", en: "That did not work just now" },

  /* ── KONTEXTEN (P0-3) ───────────────────────────────────────────────
     HUD:en visade "Hälsa lugnt" medan spelaren stod någon annanstans i
     anläggningen. Instruktionen lovade alltså en handling servern
     samtidigt nekade med `spel.for_langt`. Rubriken pekar nu tillbaka i
     stället, och hästens EGENNAMN sätts in som argument — det översätts
     aldrig. */
  "hud.ga_till": { sv: "Gå till %s", en: "Go to %s" },
  "hud.ga_till_utan_namn": { sv: "Gå till din häst", en: "Go to your horse" },
  "guide.din_hast": { sv: "din häst", en: "your horse" },
  "guide.dorr_rubrik": { sv: "Öppna stalldörren", en: "Open the stable door" },
  "guide.dorr_text": { sv: "Öppna dörren framför dig. Den gyllene pilen visar var %s står.", en: "Open the door in front of you. The gold arrow shows where %s is." },
  "guide.ga_till_rubrik": { sv: "Gå till %s", en: "Go to %s" },
  "guide.ga_till_text": { sv: "Följ den gyllene pilen till boxen.", en: "Follow the gold arrow to the box." },
  "guide.valj_rubrik": { sv: "Dags att rida", en: "Time to ride" },
  "guide.valj_kort": { sv: "%s är din häst idag. Du behöver inte sadla eller tränsa själv — stallet gör %s redo.", en: "%s is your horse today. You do not need to saddle or bridle yourself — the stable gets %s ready." },
  "guide.val_rida_nu": { sv: "Rida nu — %s", en: "Ride now — %s" },
  "guide.val_sjalv": { sv: "Gör i ordning %s själv", en: "Get %s ready myself" },
  "guide.halsa_rubrik": { sv: "Hälsa på %s", en: "Greet %s" },
  /* Webbens sidoaktivitet vid boxen (TOBIAS_DECISION_WEB_EXTRAS_VISIBLE_20260928):
     mockning och fodring finns kvar, men under «Fler handlingar» — aldrig
     som ett steg i förberedelsen. */
  "guide.fler_boxen": { sv: "Boxen — mocka och fodra", en: "The stall — muck out and feed" },
  "guide.visitera_rubrik": { sv: "Kolla %s", en: "Check %s over" },
  "guide.rykta_rubrik": { sv: "Rykta %s", en: "Groom %s" },
  "guide.hovar_rubrik": { sv: "Kratsa hovarna", en: "Pick out the hooves" },
  "guide.hamta_sadel_rubrik": { sv: "Hämta sadeln", en: "Fetch the saddle" },
  "guide.hamta_sadel_text": { sv: "Sadeln hänger på boxfronten hos %s. Ta den därifrån.", en: "The saddle hangs on the box front at %s. Take it from there." },
  "guide.hamta_trans_rubrik": { sv: "Hämta tränset", en: "Fetch the bridle" },
  "guide.hamta_trans_text": { sv: "Tränset hänger också på boxfronten. Ta det med dig.", en: "The bridle hangs on the box front too. Take it with you." },
  "guide.sadla_rubrik": { sv: "Lägg på sadeln", en: "Put the saddle on" },
  "guide.transa_rubrik": { sv: "Sätt på tränset", en: "Put the bridle on" },
  "guide.leda_rubrik": { sv: "Led %s till ridhuset", en: "Lead %s to the arena" },
  "guide.leda_text": { sv: "Välj «Led» i listan. Hästen följer dig.", en: "Choose «Lead» in the list. The horse follows you." },
  "guide.leder_rubrik": { sv: "Led %s till ridhuset", en: "Lead %s to the arena" },
  "guide.leder_text": { sv: "Gå till ridhuset — %s följer dig. Där sitter du upp.", en: "Walk to the arena — %s follows you. You mount there." },
  "guide.sittupp_rubrik": { sv: "Sitt upp på %s", en: "Mount %s" },
  "guide.sittupp_text": { sv: "%s är klar och väntar i ridhuset. Välj «Sitt upp».", en: "%s is ready and waiting in the arena. Choose «Mount»." },
  "guide.ga_till_ridhus_text": { sv: "%s är klar och väntar i ridhuset. Följ den gyllene pilen dit och välj «Sitt upp».", en: "%s is ready and waiting in the arena. Follow the gold arrow there and choose «Mount»." },

  /* ── Hjälpen och kontrollerna (KontrollHjalp) ─────────────────────── */
  "hjalp.rubrik": { sv: "Kontroller", en: "Controls" },
  "hjalp.styrkors_upp": { sv: "Styrkors upp", en: "D-pad up" },
  "hjalp.styrkors_ned": { sv: "Styrkors ned", en: "D-pad down" },
  "hjalp.styrkors_vanster": { sv: "Styrkors vänster", en: "D-pad left" },
  "hjalp.styrkors_hoger": { sv: "Styrkors höger", en: "D-pad right" },
  "hjalp.namnlos_knapp": { sv: "(namnlös knapp: %s)", en: "(unnamed button: %s)" },
  "hjalp.sitt_upp_av": { sv: "Sitt upp / sitt av", en: "Mount / dismount" },
  "hjalp.vanster_hoger": { sv: "Vänster / höger", en: "Left / right" },
  "hjalp.vanster_spak": { sv: "Vänster spak", en: "Left stick" },
  "hjalp.hogre_gangart": { sv: "Ett steg upp i gångarterna", en: "One step up the gaits" },
  /* "ett steg ned" och inte "lagre gangart": ur halt ar steget RYGGA,
     och en hjalptext som lovar en langsammare gangart hade varit fel
     precis dar spelaren behover den mest. */
  "hjalp.lagre_gangart": { sv: "Ett steg ned — ur halt: rygga", en: "One step down — from halt: back up" },
  "hjalp.tygel": { sv: "Tygel (kontakt)", en: "Rein (contact)" },
  "hjalp.djupare_sits": { sv: "Djupare sits", en: "Deeper seat" },
  "hjalp.denna_hjalp": { sv: "Den här hjälpen", en: "This help" },
  "hjalp.stang": { sv: "Stäng", en: "Close" },
  "hjalp.stang_tangent": { sv: "Stäng  (%s)", en: "Close  (%s)" },
  "hjalp.styr": { sv: "Styr", en: "Steer" },
  "hjalp.halvhalt": { sv: "Halvhalt", en: "Half-halt" },
  "hjalp.hoppa": { sv: "Hoppa", en: "Jump" },
  "hjalp.spaken": { sv: "Spaken", en: "The stick" },
  "hjalp.pek": { sv: "pek", en: "touch" },

  /* ── Pekknapparnas EGNA etiketter (TouchControls) ──────────────────
     Versalerna hör till knappen: de är små ytor på en telefonskärm och
     läses i förbifarten. Samma form i båda språken. */
  /* SITT AV ar kvar nar de ovriga touch-etiketterna forsvann med panelen:
     den ar inget reglage utan enda vagen AV hasten pa en ren pekenhet
     (#162 blockerare 2). Den ar numera en ContextActionService-handling. */
  /* ── Byggidentiteten (#263) ────────────────────────────────────────
     Vilken build sitter jag i? Raderna läses av QA på en fysisk enhet,
     där serverloggen inte är tillgänglig för ett vanligt testkonto.
     "okänd" är inte en artighet utan ett krav: en saknad identitet får
     aldrig se ut som en matchad. */
  "bygg.rubrik": { sv: "Byggidentitet", en: "Build identity" },
  "bygg.stang": { sv: "Stäng", en: "Close" },
  "bygg.okand": { sv: "okänd", en: "unknown" },
  "bygg.kallhash": { sv: "Källhash", en: "Source hash" },
  "bygg.kallor": { sv: "Källfiler", en: "Source files" },
  "bygg.lage": { sv: "Läge", en: "Mode" },
  "bygg.genererad": { sv: "Genererad", en: "Generated" },
  "bygg.plats": { sv: "Plats", en: "Place" },
  "bygg.version": { sv: "Platsversion", en: "Place version" },
  "bygg.miljo": { sv: "Miljö", en: "Environment" },
  /* Motorn säger 0 för varje opublicerad upplevelse. Talet ensamt
     förklarar inte varför, så raden skriver ut skälet. */
  "bygg.opublicerad": { sv: "0 — opublicerad", en: "0 — unpublished" },
  /* Mätt i motorn: Studio rapporterar den version .rbxl-filen öppnades
     från, medan Rojo samtidigt synkat in annan kod. Talet är sant och
     vilseledande på en gång, så det får aldrig stå ensamt. */
  "bygg.studioversion": { sv: "%d — men Studio kör Rojos kod", en: "%d — but Studio runs Rojo's code" },
  "bygg.studio": { sv: "Studio (lokalt)", en: "Studio (local)" },
  "bygg.server": { sv: "Publicerad server", en: "Published server" },

  "touch.sitt_av": { sv: "SITT AV", en: "DISMOUNT" },
  /* Batch 0.11: avsittning bara från halt. Raden står medan stallet tar
     ner hästen efter ett SITT AV i rörelse. */
  "avsittning.bromsar": { sv: "Vi stannar först. Du sitter av när hästen står still.", en: "We stop first. You dismount once your horse stands still." },
  "touch.lugnare": { sv: "▼ LUGNARE", en: "▼ SLOWER" },
  "touch.framat": { sv: "▲ FRAMÅT", en: "▲ FORWARD" },

  /* ── Ugneta, ridläraren ────────────────────────────────────────────── */
  // "ugneta.rubrik" — avsändarraden i Ugnetas gamla nederpanel. Panelen är
  // riven (#244): lärartexten ligger i CoachBanner, som inte har någon
  // avsändarrad. Nyckeln är borttagen i stället för kvarlämnad, av samma
  // skäl som touch-panelens döda nycklar — en etikett ingen kan se drar
  // med sig en översättning att underhålla. Webbens egen `.ugneta-namn`
  // använde den aldrig; den skriver sin sträng direkt i src/larare.js.
  "ugneta.hastens_svar": { sv: "hästens svar", en: "the horse's response" },
  "ugneta.prova_igen": { sv: "Prova igen", en: "Try again" },
  "voltlektion.choose": { sv: "Träna volt", en: "Practice a circle" },
  "voltlektion.lessons": { sv: "Andra övningar", en: "Other exercises" },
  "voltlektion.fri_traning": { sv: "Fri träning med återspelning", en: "Free practice with replay" },
  "voltlektion.start": { sv: "Starta volten", en: "Start circle" },
  "voltlektion.retry": { sv: "Prova igen", en: "Try again" },
  "voltlektion.finish": { sv: "Avsluta voltlektionen", en: "Finish circle lesson" },
  "voltlektion.sync": { sv: "Hämta lektionsläget", en: "Check lesson state" },
  "voltlektion.intro": { sv: "Rid en volt kring mitten av dressyrbanan. Välj själv åt vilket håll.", en: "Ride a circle around the centre of the dressage arena. Choose either direction." },
  "voltlektion.approach": { sv: "Rid fram till det gröna bandet. Där börjar vi följa ditt varv.", en: "Ride to the green band. We will follow your circle from there." },
  "voltlektion.ride": { sv: "Titta runt volten och följ bandet hela vägen.", en: "Look around the circle and follow the band all the way." },
  "voltlektion.line": { sv: "Hitta bandet igen, så börjar vi ett nytt varv tillsammans.", en: "Find the band again and we will start a fresh circle together." },
  "voltlektion.line_ut": { sv: "Ni gled lite utåt från volten. Styr in mot mitten och titta dit du vill rida – hitta bandet igen, så börjar vi ett nytt varv.", en: "You drifted a little out from the circle. Steer in towards the middle and look where you want to go – find the band again and we will start a fresh circle." },
  "voltlektion.line_in": { sv: "Ni kom lite för nära mitten. Styr ut mot bandet och håll samma avstånd runt hela varvet – hitta bandet igen, så börjar vi ett nytt varv.", en: "You came a little too close to the middle. Steer out towards the band and keep the same distance all the way round – find the band again and we will start a fresh circle." },
  "voltlektion.unknown": { sv: "Jag tappade en bit av din väg. Hitta bandet igen för ett nytt varv.", en: "I missed part of your path. Find the band again for a fresh circle." },
  "voltlektion.complete": { sv: "Volt klar! Du red ett helt varv och höll dig nära voltlinjen.", en: "Circle completed! You rode a full circle and stayed close to the line." },
  "voltlektion.timeout": { sv: "Vi har inget helt varv att bedöma ännu. Ta en paus eller prova igen.", en: "We do not have a full circle to assess yet. Take a break or try again." },
  "voltlektion.closed": { sv: "Voltlektionen är avslutad.", en: "The circle lesson has ended." },
  "voltlektion.pending": { sv: "Väntar på lektionsbesked…", en: "Waiting for the lesson response…" },
  "voltlektion.network": { sv: "Lektionsbeskedet saknas. Hämta läget igen eller avsluta.", en: "The lesson response is missing. Check the state again or finish." },
  "voltlektion.place": { sv: "Rid in på dressyrbanan innan du startar volten.", en: "Enter the dressage arena before starting the circle." },
  "voltlektion.active": { sv: "Ett ridförsök pågår redan. Avsluta det innan du börjar ett nytt.", en: "A riding attempt is already active. Finish it before starting another." },
  "haltlektion.choose": { sv: "Träna start och halt", en: "Practice start and halt" },
  "haltlektion.start": { sv: "Starta övningen", en: "Start exercise" },
  "haltlektion.finish": { sv: "Avsluta start och halt", en: "Finish start and halt" },
  "haltlektion.intro": { sv: "Stå still i halt, skritta fram och gör en halt vid X – mitt på dressyrbanan.", en: "Stand still in halt, walk on and halt at X – the centre of the dressage arena." },
  "haltlektion.halt_first": { sv: "Börja med att stå helt still i halt.", en: "Start by standing completely still in halt." },
  "haltlektion.walk_on": { sv: "Fint! Be om skritt med en tydlig skänkel.", en: "Nice! Ask for walk with a clear leg aid." },
  "haltlektion.walk_only": { sv: "Stanna i skritt – lugnt och jämnt.", en: "Stay in walk – calm and even." },
  "haltlektion.to_x": { sv: "Skritta mot X, den gröna ringen mitt på banan.", en: "Walk towards X, the green ring in the middle of the arena." },
  "haltlektion.hold": { sv: "Halt vid X – håll hästen stilla en stund.", en: "Halt at X – keep your horse still for a moment." },
  "haltlektion.halt_outside": { sv: "Ett fint halt! Skritta vidare och prova att stanna inne i ringen vid X.", en: "A nice halt! Walk on and try stopping inside the ring at X." },
  "haltlektion.halt_at_x": { sv: "Be om halt när du är inne i ringen vid X.", en: "Ask for halt when you are inside the ring at X." },
  "haltlektion.unknown": { sv: "Jag tappade en bit av ritten. Vi börjar om från en halt.", en: "I missed part of the ride. Let us start again from a halt." },
  "haltlektion.complete": { sv: "Halt vid X klart! Du skrittade fram och stannade på rätt plats.", en: "Halt at X completed! You walked on and stopped in the right place." },
  "haltlektion.timeout": { sv: "Vi hann inte fram till en halt vid X. Ta en paus eller prova igen.", en: "We did not reach a halt at X yet. Take a break or try again." },
  "haltlektion.closed": { sv: "Start och halt är avslutad.", en: "Start and halt has ended." },
  "haltlektion.place": { sv: "Rid in på dressyrbanan innan du startar.", en: "Enter the dressage arena before you start." },
  "overganglektion.choose": { sv: "Träna övergångar", en: "Practice transitions" },
  "overganglektion.start": { sv: "Starta övergångarna", en: "Start transitions" },
  "overganglektion.finish": { sv: "Avsluta övergångarna", en: "Finish transitions" },
  "overganglektion.intro": { sv: "Skritta, trava vid första gröna ringen och skritta igen vid den andra. Ringarna ligger på medellinjen.", en: "Walk, trot at the first green ring and walk again at the second. The rings are on the centre line." },
  "overganglektion.walk_on": { sv: "Skritta fram med jämn takt.", en: "Walk on with an even rhythm." },
  "overganglektion.walk_first": { sv: "Bra försök! Skritta en bit först, sedan traven vid första ringen.", en: "Good try! Walk a little first, then trot at the first ring." },
  "overganglektion.trot_at_t1": { sv: "Fint! Be om trav inne i första ringen.", en: "Nice! Ask for trot inside the first ring." },
  "overganglektion.trot_outside": { sv: "Traven kom utanför ringen. Skritta igen och prova vid första ringen.", en: "The trot came outside the ring. Walk again and try at the first ring." },
  "overganglektion.trot_on": { sv: "Trav! Håll traven jämn mot andra ringen.", en: "Trot! Keep the trot even towards the second ring." },
  "overganglektion.trot_longer": { sv: "Trava lite längre innan du skrittar. Vi börjar om från skritt.", en: "Trot a little longer before walking. We start again from walk." },
  "overganglektion.walk_at_t2": { sv: "Be om skritt inne i andra ringen.", en: "Ask for walk inside the second ring." },
  "overganglektion.walk_outside": { sv: "Skritten kom utanför andra ringen. Vi börjar om från skritt.", en: "The walk came outside the second ring. We start again from walk." },
  "overganglektion.trot_early": { sv: "Traven kom innan ni var framme vid första ringen. Skritta igen och be om trav först när ni är inne i ringen.", en: "The trot came before you reached the first ring. Walk again and ask for trot only once you are inside the ring." },
  "overganglektion.trot_late": { sv: "Traven kom när ni redan hade passerat första ringen. Skritta igen och be om trav lite tidigare, när ni rider in i ringen.", en: "The trot came when you had already passed the first ring. Walk again and ask for trot a little earlier, as you ride into the ring." },
  "overganglektion.walk_early": { sv: "Skritten kom innan ni var framme vid andra ringen. Håll traven tills ni är inne i ringen. Vi börjar om från skritt.", en: "The walk came before you reached the second ring. Keep the trot until you are inside the ring. We start again from walk." },
  "overganglektion.walk_late": { sv: "Skritten kom när ni redan hade passerat andra ringen. Be om skritt lite tidigare, när ni rider in i ringen. Vi börjar om från skritt.", en: "The walk came when you had already passed the second ring. Ask for walk a little earlier, as you ride into the ring. We start again from walk." },
  "overganglektion.walk_calm": { sv: "Skritt! Låt hästen gå lugnt en bit.", en: "Walk! Let your horse walk calmly for a while." },
  "overganglektion.tired": { sv: "Hästen blev trött och föll av sig själv. Vila en stund och börja om från skritt.", en: "Your horse got tired and dropped on its own. Rest a while and start again from walk." },
  "overganglektion.walk_only": { sv: "Håll skritten – vi börjar om därifrån.", en: "Keep the walk – we start again from there." },
  "overganglektion.trot_only": { sv: "Stanna i trav tills du når andra ringen. Vi börjar om från skritt.", en: "Stay in trot until the second ring. We start again from walk." },
  "overganglektion.unknown": { sv: "Jag tappade en bit av ritten. Vi börjar om från skritt.", en: "I missed part of the ride. We start again from walk." },
  "overganglektion.complete": { sv: "Övergångarna klara! Trav vid första ringen och skritt vid den andra.", en: "Transitions completed! Trot at the first ring and walk at the second." },
  "overganglektion.timeout": { sv: "Vi hann inte hela vägen. Ta en paus eller prova igen.", en: "We did not get all the way. Take a break or try again." },
  "overganglektion.closed": { sv: "Övergångslektionen är avslutad.", en: "The transition lesson has ended." },
  "overganglektion.place": { sv: "Rid in på dressyrbanan innan du startar.", en: "Enter the dressage arena before you start." },
  "serpentinlektion.choose": { sv: "Rid en serpentin", en: "Ride a serpentine" },
  "serpentinlektion.start": { sv: "Starta serpentinen", en: "Start the serpentine" },
  "serpentinlektion.finish": { sv: "Avsluta serpentinen", en: "Finish the serpentine" },
  "serpentinlektion.intro": { sv: "Tre bågar som byter sida vid medellinjen. Börja i startringen nära A och följ de gröna strecken till slutringen.", en: "Three loops that change side at the centre line. Begin in the start ring near A and follow the green dashes to the end ring." },
  "serpentinlektion.to_start": { sv: "Rid in i startringen på medellinjen nära A.", en: "Ride into the start ring on the centre line near A." },
  "serpentinlektion.loop1": { sv: "Följ första bågen ut mot långsidan och tillbaka till medellinjen.", en: "Follow the first loop out towards the long side and back to the centre line." },
  "serpentinlektion.loop2": { sv: "Över medellinjen! Följ andra bågen åt andra hållet.", en: "Across the centre line! Follow the second loop the other way." },
  "serpentinlektion.loop3": { sv: "Sista bågen – åt samma håll som den första.", en: "Last loop – the same way as the first." },
  "serpentinlektion.to_end": { sv: "Nästan klart! Rid in i slutringen på medellinjen.", en: "Almost done! Ride into the end ring on the centre line." },
  "serpentinlektion.off_route": { sv: "Ni kom utanför strecken. Rid tillbaka till startringen och börja om.", en: "You left the dashes. Ride back to the start ring and begin again." },
  "serpentinlektion.reverse": { sv: "Serpentinen rids från A mot C. Rid till startringen och börja om.", en: "The serpentine goes from A towards C. Ride to the start ring and begin again." },
  "serpentinlektion.walk_or_trot": { sv: "Rid serpentinen i skritt eller trav. Rid till startringen och börja om.", en: "Ride the serpentine in walk or trot. Ride to the start ring and begin again." },
  "serpentinlektion.unknown": { sv: "Jag tappade en bit av ritten. Rid till startringen så börjar vi om.", en: "I missed part of the ride. Ride to the start ring and we begin again." },
  "serpentinlektion.complete": { sv: "Serpentinen klar! Tre bågar och två fina byten över medellinjen.", en: "Serpentine completed! Three loops and two nice changes across the centre line." },
  "serpentinlektion.timeout": { sv: "Vi hann inte hela serpentinen. Ta en paus eller prova igen.", en: "We did not finish the serpentine. Take a break or try again." },
  "serpentinlektion.closed": { sv: "Serpentinlektionen är avslutad.", en: "The serpentine lesson has ended." },
  "serpentinlektion.place": { sv: "Rid in på dressyrbanan innan du startar.", en: "Enter the dressage arena before you start." },
  "tempolektion.choose": { sv: "Rid i jämn fart", en: "Walk at a steady pace" },
  "tempolektion.start": { sv: "Starta jämn fart", en: "Start steady pace" },
  "tempolektion.finish": { sv: "Avsluta jämn fart", en: "Finish steady pace" },
  "tempolektion.intro": { sv: "Skritta framåt inne på dressyrbanan och håll samma fart en stund. Rakt eller i böjar går lika bra.", en: "Walk forward inside the dressage arena and keep the same speed for a while. Straight or on curves is fine." },
  "tempolektion.walk_on": { sv: "Skritta fram i lugn, jämn fart.", en: "Walk on at a calm, even speed." },
  "tempolektion.keep_going": { sv: "Fint, jämn fart! Fortsätt så.", en: "Nice, an even speed! Keep going." },
  "tempolektion.too_slow": { sv: "Lite för långsamt – skritta på lite mer.", en: "A little too slow – walk on a bit more." },
  "tempolektion.too_fast": { sv: "Lite för fort – ta det lugnt i skritt.", en: "A little too fast – take it easy in walk." },
  "tempolektion.steadier": { sv: "Farten ändrades. Håll den jämnare så börjar vi räkna igen.", en: "The speed changed. Keep it more even and we count again." },
  "tempolektion.walk_only": { sv: "Övningen görs i skritt. Skritta igen så börjar vi om.", en: "This exercise is in walk. Walk again and we start over." },
  "tempolektion.stay_inside": { sv: "Stanna inne på dressyrbanan. Skritta vidare därinne så börjar vi om.", en: "Stay inside the dressage arena. Keep walking in there and we start over." },
  "tempolektion.unknown": { sv: "Jag tappade en bit av ritten. Skritta vidare så börjar vi om.", en: "I missed part of the ride. Keep walking and we start over." },
  "tempolektion.complete": { sv: "Jämn fart klar! Du höll samma skrittfart hela sträckan.", en: "Steady pace completed! You kept the same walking speed all the way." },
  "tempolektion.timeout": { sv: "Vi hann inte klart. Ta en paus eller prova igen.", en: "We did not finish in time. Take a break or try again." },
  "tempolektion.closed": { sv: "Övningen i jämn fart är avslutad.", en: "The steady pace exercise has ended." },
  "tempolektion.place": { sv: "Rid in på dressyrbanan innan du startar.", en: "Enter the dressage arena before you start." },
  "lektionsval.gangart": { sv: "Gångarter och fart", en: "Gaits and pace" },
  "lektionsval.vagar": { sv: "Ridvägar", en: "Riding paths" },
  "lektionsval.tillbaka": { sv: "Tillbaka", en: "Back" },
  "lektionsval.valj": { sv: "Välj en övning.", en: "Choose an exercise." },
  "lektionsval.oppna": { sv: "Välj övning", en: "Choose exercise" },
  "vaglektion.choose_mitt": { sv: "Medellinjen", en: "Centre line" },
  "vaglektion.choose_diag": { sv: "Diagonalen", en: "Diagonal" },
  "vaglektion.start": { sv: "Starta ridvägen", en: "Start the riding path" },
  "vaglektion.finish": { sv: "Avsluta ridvägen", en: "Finish the riding path" },
  "vaglektion.intro_mitt": { sv: "Rid rakt längs medellinjen från startringen nära A till slutringen nära C. Pilarna visar hållet.", en: "Ride straight along the centre line from the start ring near A to the end ring near C. The arrows show the way." },
  "vaglektion.intro_diag": { sv: "Byt sida på diagonalen: från startringen nära A till slutringen på andra sidan nära C. Pilarna visar hållet.", en: "Change sides on the diagonal: from the start ring near A to the end ring on the other side near C. The arrows show the way." },
  "vaglektion.to_start": { sv: "Rid in i startringen och vänd mot pilarna.", en: "Ride into the start ring and face the arrows." },
  "vaglektion.ride_mitt": { sv: "Bra! Håll dig på medellinjen mot slutringen.", en: "Good! Stay on the centre line towards the end ring." },
  "vaglektion.ride_diag": { sv: "Bra! Följ diagonalen över till andra sidan.", en: "Good! Follow the diagonal across to the other side." },
  "vaglektion.to_end": { sv: "Nästan framme! Rid in i slutringen.", en: "Almost there! Ride into the end ring." },
  "vaglektion.off_route": { sv: "Ni kom av linjen. Rid tillbaka till startringen och börja om.", en: "You left the line. Ride back to the start ring and begin again." },
  "vaglektion.reverse": { sv: "Linjen rids mot pilarna. Rid till startringen och börja om.", en: "The line goes the way of the arrows. Ride to the start ring and begin again." },
  "vaglektion.utan_streck": { sv: "Rid utan streck", en: "Ride without lines" },
  "vaglektion.visa_vagen": { sv: "Visa vägen", en: "Show the way" },
  "vaglektion.walk_or_trot": { sv: "Rid linjen i skritt eller trav. Rid till startringen och börja om.", en: "Ride the line in walk or trot. Ride to the start ring and begin again." },
  "vaglektion.unknown": { sv: "Jag tappade en bit av ritten. Rid till startringen så börjar vi om.", en: "I missed part of the ride. Ride to the start ring and we begin again." },
  "vaglektion.complete": { sv: "Ridvägen klar! Du red hela linjen från start till mål.", en: "Riding path completed! You rode the whole line from start to finish." },
  "vaglektion.timeout": { sv: "Vi hann inte hela linjen. Ta en paus eller prova igen.", en: "We did not finish the line. Take a break or try again." },
  "vaglektion.closed": { sv: "Ridvägen är avslutad.", en: "The riding path has ended." },
  "vaglektion.place": { sv: "Rid in på dressyrbanan innan du startar.", en: "Enter the dressage arena before you start." },
  "lektionsval.linjer": { sv: "Raka linjer och markbom", en: "Straight lines and ground pole" },
  "halvvoltlektion.choose": { sv: "Halvvolt", en: "Half-circle" },
  "halvvoltlektion.start": { sv: "Starta halvvolten", en: "Start the half-circle" },
  "halvvoltlektion.finish": { sv: "Avsluta halvvolten", en: "Finish the half-circle" },
  "halvvoltlektion.intro": { sv: "Rid på spåret mot C, gör en halvvolt in mot mitten och rid tillbaka till spåret mot A. Följ de gröna strecken.", en: "Ride on the track towards C, make a half-circle towards the middle and ride back to the track towards A. Follow the green dashes." },
  "halvvoltlektion.to_start": { sv: "Rid in i startringen på spåret.", en: "Ride into the start ring on the track." },
  "halvvoltlektion.track": { sv: "Fint! Följ spåret fram till bågen.", en: "Nice! Follow the track up to the curve." },
  "halvvoltlektion.half_circle": { sv: "Nu halvvolten – följ bågen in mot mitten.", en: "Now the half-circle – follow the curve towards the middle." },
  "halvvoltlektion.return": { sv: "Bra! Rid rakt tillbaka mot spåret.", en: "Good! Ride straight back towards the track." },
  "halvvoltlektion.to_end": { sv: "Nästan klart! Rid in i slutringen på spåret.", en: "Almost done! Ride into the end ring on the track." },
  "halvvoltlektion.off_route": { sv: "Ni kom utanför strecken. Rid till startringen och börja om.", en: "You left the dashes. Ride to the start ring and begin again." },
  "halvvoltlektion.reverse": { sv: "Vägen rids åt pilarnas håll. Rid till startringen och börja om.", en: "The route goes the way of the arrows. Ride to the start ring and begin again." },
  "halvvoltlektion.halt_moved": { sv: "Hästen flyttade sig under halten. Rid till startringen och börja om.", en: "Your horse moved during the halt. Ride to the start ring and begin again." },
  "halvvoltlektion.walk_or_trot": { sv: "Rid halvvolten i skritt eller trav. Rid till startringen och börja om.", en: "Ride the half-circle in walk or trot. Ride to the start ring and begin again." },
  "halvvoltlektion.unknown": { sv: "Jag tappade en bit av ritten. Rid till startringen så börjar vi om.", en: "I missed part of the ride. Ride to the start ring and we begin again." },
  "halvvoltlektion.complete": { sv: "Halvvolten klar! Du bytte håll och kom tillbaka till spåret.", en: "Half-circle completed! You changed direction and came back to the track." },
  "halvvoltlektion.timeout": { sv: "Vi hann inte hela halvvolten. Ta en paus eller prova igen.", en: "We did not finish the half-circle. Take a break or try again." },
  "halvvoltlektion.closed": { sv: "Halvvolten är avslutad.", en: "The half-circle has ended." },
  "halvvoltlektion.place": { sv: "Rid in på dressyrbanan innan du startar.", en: "Enter the dressage arena before you start." },
  "halvvoltlektion.mindre_stod": { sv: "Rid utan strecken längs spåret", en: "Ride without the lines along the track" },
  "lektionsval.overgangar": { sv: "Övergångar", en: "Transitions" },
  "galopplektion.choose": { sv: "Galoppfattning", en: "Canter departure" },
  "galopplektion.start": { sv: "Starta galoppfattningen", en: "Start the canter departure" },
  "galopplektion.finish": { sv: "Avsluta galoppfattningen", en: "Finish the canter departure" },
  "galopplektion.intro": { sv: "Trava en bit, be om galopp inne i den gröna ringen på medellinjen och galoppera vidare. Galoppsidan bedöms inte här.", en: "Trot for a while, ask for canter inside the green ring on the centre line and canter on. The canter lead is not judged here." },
  "galopplektion.trot_on": { sv: "Trava på med jämn takt mot den gröna ringen.", en: "Trot on with an even rhythm towards the green ring." },
  "galopplektion.trot_first": { sv: "Bra försök! Trava lite längre först, sedan galopp i den gröna ringen.", en: "Good try! Trot a little longer first, then canter in the green ring." },
  "galopplektion.canter_at_k": { sv: "Fint! Be om galopp när du är inne i den gröna ringen.", en: "Nice! Ask for canter when you are inside the green ring." },
  "galopplektion.canter_outside": { sv: "Galoppen kom utanför ringen. Trava igen och prova i den gröna ringen.", en: "The canter came outside the ring. Trot again and try in the green ring." },
  "galopplektion.canter_early": { sv: "Galoppen kom innan ni var framme vid den gröna ringen. Trava igen och be om galopp först när ni är inne i ringen.", en: "The canter came before you reached the green ring. Trot again and ask for canter only once you are inside the ring." },
  "galopplektion.canter_late": { sv: "Galoppen kom när ni redan hade passerat den gröna ringen. Trava igen och be om galopp lite tidigare, när ni rider in i ringen.", en: "The canter came when you had already passed the green ring. Trot again and ask for canter a little earlier, as you ride into the ring." },
  "galopplektion.canter_on": { sv: "Galopp! Rid vidare en bit i galopp.", en: "Canter! Ride on for a while in canter." },
  "galopplektion.canter_longer": { sv: "Galoppera lite längre nästa gång. Trava igen så börjar vi om.", en: "Canter a little longer next time. Trot again and we start over." },
  "galopplektion.tired": { sv: "Hästen blev trött och föll av sig själv. Vila en stund och börja om i trav.", en: "Your horse got tired and dropped on its own. Rest a while and start again in trot." },
  "galopplektion.unknown": { sv: "Jag tappade en bit av ritten. Trava vidare så börjar vi om.", en: "I missed part of the ride. Keep trotting and we start over." },
  "galopplektion.complete": { sv: "Galoppfattningen klar! Du fattade galopp i den gröna ringen och galopperade vidare.", en: "Canter departure completed! You picked up canter in the green ring and cantered on." },
  "galopplektion.timeout": { sv: "Vi hann inte klart. Ta en paus eller prova igen.", en: "We did not finish in time. Take a break or try again." },
  "galopplektion.closed": { sv: "Galoppfattningen är avslutad.", en: "The canter departure has ended." },
  "galopplektion.place": { sv: "Rid in på dressyrbanan innan du startar.", en: "Enter the dressage arena before you start." },
  "markbomlektion.choose": { sv: "Bom på marken", en: "Ground pole" },
  "markbomlektion.start": { sv: "Starta bommen", en: "Start the ground pole" },
  "markbomlektion.finish": { sv: "Avsluta bommen", en: "Finish the ground pole" },
  "markbomlektion.intro": { sv: "Skritta rakt mot bommen på marken, över den mot C och en bit vidare. Följ de gröna strecken.", en: "Walk straight to the ground pole, over it towards C and on a little. Follow the green dashes." },
  "markbomlektion.to_approach": { sv: "Rid till de gröna strecken framför bommen och skritta rakt mot den.", en: "Ride to the green dashes in front of the pole and walk straight towards it." },
  "markbomlektion.walk_to_pole": { sv: "Fint! Skritta rakt fram mot bommen.", en: "Nice! Walk straight on towards the pole." },
  "markbomlektion.approach_longer": { sv: "Börja lite längre bak så att ni hinner skritta rakt fram.", en: "Start a little further back so you can walk straight in." },
  "markbomlektion.over_pole": { sv: "Skritta över bommen, mitt emellan märkena.", en: "Walk over the pole, between the marks." },
  "markbomlektion.walk_on_after": { sv: "Bra! Skritta rakt vidare en bit.", en: "Good! Walk straight on a little." },
  "markbomlektion.walk_on": { sv: "Hela vägen i skritt – rid tillbaka och skritta in igen.", en: "All the way in walk – ride back and walk in again." },
  "markbomlektion.walk_only": { sv: "Övningen görs i skritt. Rid tillbaka och skritta in igen.", en: "This exercise is in walk. Ride back and walk in again." },
  "markbomlektion.off_line": { sv: "Ni kom utanför strecken. Rid tillbaka och skritta in rakt.", en: "You left the dashes. Ride back and walk in straight." },
  "markbomlektion.reverse": { sv: "Skritta framåt mot C. Rid tillbaka och börja om.", en: "Walk forwards towards C. Ride back and begin again." },
  "markbomlektion.beside_pole": { sv: "Ni red vid sidan om bommen. Sikta mitt emellan märkena.", en: "You went beside the pole. Aim between the marks." },
  "markbomlektion.no_passage": { sv: "Ni kom inte över bommen. Skritta in igen och över den.", en: "You did not get over the pole. Walk in again and over it." },
  "markbomlektion.wrong_direction": { sv: "Bommen rids mot C här. Rid runt och skritta in igen.", en: "The pole is ridden towards C here. Ride round and walk in again." },
  "markbomlektion.pole_missing": { sv: "Bommen på marken är inte på sin plats just nu.", en: "The ground pole is not in its place right now." },
  "markbomlektion.unknown": { sv: "Jag tappade en bit av ritten. Rid tillbaka och skritta in igen.", en: "I missed part of the ride. Ride back and walk in again." },
  "markbomlektion.complete": { sv: "Bommen klar! Du skrittade rakt över den och vidare.", en: "Ground pole completed! You walked straight over it and on." },
  "markbomlektion.timeout": { sv: "Vi hann inte klart. Ta en paus eller prova igen.", en: "We did not finish in time. Take a break or try again." },
  "markbomlektion.closed": { sv: "Bommen på marken är avslutad.", en: "The ground pole has ended." },
  "markbomlektion.place": { sv: "Rid in i ridhuset innan du startar.", en: "Ride into the indoor arena before you start." },
  "markbomlektion.mindre_stod": { sv: "Rid bara efter bommen och märkena", en: "Ride by the pole and its marks only" },
  "ledlektion.choose": { sv: "Leda till ridhuset", en: "Lead to the arena" },
  "ledlektion.start": { sv: "Starta ledningen", en: "Start leading" },
  "ledlektion.retry": { sv: "Leda igen", en: "Lead again" },
  "ledlektion.finish": { sv: "Avsluta ledningen", en: "Finish leading" },
  "ledlektion.back": { sv: "Tillbaka", en: "Back" },
  "ledlektion.sync": { sv: "Försök igen", en: "Try again" },
  "ledlektion.intro": { sv: "Led din häst till fots hela vägen in på ridbanan. Hästen ska stå utanför när du startar.", en: "Lead your horse on foot all the way onto the arena track. The horse should be outside when you start." },
  "ledlektion.lead_first": { sv: "Ta din häst och börja leda.", en: "Take your horse and start leading." },
  "ledlektion.outside_first": { sv: "Hästen står redan på ridbanan. Led ut hästen först.", en: "Your horse is already on the arena track. Lead your horse out first." },
  "ledlektion.lead_on": { sv: "Fint! Led hästen lugnt mot ridhuset.", en: "Nice! Lead your horse calmly towards the arena." },
  "ledlektion.into_arena": { sv: "Bra! Led in hästen på ridbanan.", en: "Good! Lead your horse onto the arena track." },
  "ledlektion.settle": { sv: "Framme! Låt hästen stå kvar en stund.", en: "You are there! Let your horse stand for a moment." },
  "ledlektion.released": { sv: "Du släppte hästen. Ta hästen igen och led hela vägen.", en: "You let go of your horse. Take your horse again and lead all the way." },
  "ledlektion.wrong_horse": { sv: "Det där är inte din häst. Led din egen häst.", en: "That is not your horse. Lead your own horse." },
  "ledlektion.horse": { sv: "Jag hittar inte din häst just nu.", en: "I cannot find your horse right now." },
  "ledlektion.mounted": { sv: "Den här övningen gör du till fots. Sitt av och led hästen.", en: "You do this exercise on foot. Dismount and lead your horse." },
  "ledlektion.character": { sv: "Vänta tills du är tillbaka, så fortsätter vi.", en: "Wait until you are back, then we continue." },
  "ledlektion.target": { sv: "Ridbanan går inte att hitta just nu.", en: "The arena track cannot be found right now." },
  "ledlektion.inside": { sv: "Hästen står redan på ridbanan. Led ut hästen först.", en: "Your horse is already on the arena track. Lead your horse out first." },
  "ledlektion.unknown": { sv: "Jag tappade en bit av vägen. Led hästen vidare så börjar vi om.", en: "I missed part of the way. Keep leading your horse and we start over." },
  "ledlektion.active": { sv: "Avsluta ledningen först.", en: "Finish leading first." },
  "ledlektion.stale_attempt": { sv: "Det där gällde en äldre ledning. Här är den aktuella.", en: "That was for an earlier lead. Here is the current one." },
  "ledlektion.stale_context": { sv: "Hästen eller du har bytts sedan knappen visades. Här är läget nu.", en: "The horse or you changed since that button was shown. Here is the current state." },
  "ledlektion.pending": { sv: "Ett ögonblick…", en: "One moment…" },
  "ledlektion.network": { sv: "Jag nådde inte stallet. Försök igen.", en: "I could not reach the stable. Try again." },
  "ledlektion.complete": { sv: "Snyggt ledd! Du ledde hästen hela vägen in på ridbanan.", en: "Nicely led! You led your horse all the way onto the arena track." },
  "ledlektion.timeout": { sv: "Vi hann inte hela vägen. Ta en paus eller försök igen.", en: "We did not get all the way. Take a break or try again." },
  "ledlektion.closed": { sv: "Ledningen är avslutad.", en: "Leading has ended." },
  "aterkoppling.okant": { sv: "Övningen är klar, men jag har inga detaljer att visa den här gången.", en: "The exercise is complete, but I have no details to show this time." },
  "aterkoppling.timeout": { sv: "Tiden tog slut – du kom %s %% av vägen.", en: "Time ran out – you got %s %% of the way." },
  "aterkoppling.volt.klar": { sv: "Snyggt! %s helt varv på volten (radie %s m), i snitt %s m från linjen, på %s s.", en: "Nice! %s full circle(s) on the circle (radius %s m), on average %s m from the line, in %s s." },
  "aterkoppling.volt.nasta": { sv: "Nästa gång: rid samma volt åt andra hållet.", en: "Next time: ride the same circle the other way." },
  "aterkoppling.volt.igen": { sv: "Börja vid linjen och håll samma avstånd till mitten hela varvet.", en: "Start at the line and keep the same distance to the middle all the way round." },
  "aterkoppling.halt.klar": { sv: "Bra! Du skrittade %s m och stod stilla %s s vid X.", en: "Good! You walked %s m and stood still for %s s at X." },
  "aterkoppling.halt.nasta": { sv: "Nästa gång: bromsa lite tidigare så att hästen stannar mitt i ringen.", en: "Next time: ask a little earlier so your horse stops in the middle of the ring." },
  "aterkoppling.halt.igen": { sv: "Stå still först, skritta sedan fram och be om halt inne i ringen vid X.", en: "Stand still first, then walk on and ask for halt inside the ring at X." },
  "aterkoppling.overgang.klar": { sv: "Fint! Trav vid första ringen, %s m trav och %s m lugn skritt efter andra ringen.", en: "Nice! Trot at the first ring, %s m of trot and %s m of calm walk after the second ring." },
  "aterkoppling.overgang.nasta": { sv: "Nästa gång: sikta på att byta gångart mitt i ringarna.", en: "Next time: aim to change gait in the middle of the rings." },
  "aterkoppling.overgang.igen": { sv: "Skritta en bit, trava vid första ringen och skritta vid den andra.", en: "Walk a little, trot at the first ring and walk at the second." },
  "aterkoppling.serpentin.klar": { sv: "Snyggt! Alla tre bågarna, %s m, och %s byten över medellinjen.", en: "Nice! All three loops, %s m, and %s changes across the centre line." },
  "aterkoppling.serpentin.nasta": { sv: "Nästa gång: rid serpentinen i trav när skritten känns säker.", en: "Next time: ride the serpentine in trot when the walk feels safe." },
  "aterkoppling.serpentin.igen": { sv: "Börja i startringen och följ strecken i lugn skritt.", en: "Start in the start ring and follow the dashes in a calm walk." },
  "aterkoppling.tempo.klar": { sv: "Bra! %s m på %s s i jämn skritt, i snitt %s m/s och %s %% spridning i farten.", en: "Good! %s m in %s s of steady walk, on average %s m/s with %s %% spread in speed." },
  "aterkoppling.tempo.nasta": { sv: "Nästa gång: håll samma jämna fart en längre sträcka.", en: "Next time: keep the same steady speed for a longer stretch." },
  "aterkoppling.tempo.igen": { sv: "Skritta framåt i lugn fart utan att öka eller bromsa.", en: "Walk forward at a calm speed without speeding up or slowing down." },
  "aterkoppling.vag_mitt.klar": { sv: "Snyggt! Du red %s m av medellinjens %s m.", en: "Nice! You rode %s m of the centre line's %s m." },
  "aterkoppling.vag_mitt.nasta": { sv: "Nästa gång: prova diagonalen.", en: "Next time: try the diagonal." },
  "aterkoppling.vag_mitt.igen": { sv: "Rid in i startringen och håll dig på linjen mot slutringen.", en: "Ride into the start ring and stay on the line towards the end ring." },
  "aterkoppling.vag_diag.klar": { sv: "Snyggt! Du red %s m av diagonalens %s m.", en: "Nice! You rode %s m of the diagonal's %s m." },
  "aterkoppling.vag_diag.nasta": { sv: "Nästa gång: prova medellinjen i trav.", en: "Next time: try the centre line in trot." },
  "aterkoppling.vag_diag.igen": { sv: "Rid in i startringen och följ diagonalen över till andra sidan.", en: "Ride into the start ring and follow the diagonal across to the other side." },
  "aterkoppling.halvvolt.klar": { sv: "Fint! Spår, halvvolt och tillbaka till spåret – %s m ridet och %s skarvar.", en: "Nice! Track, half-circle and back to the track – %s m ridden and %s joins." },
  "aterkoppling.halvvolt.skuld": { sv: "(%s m som hästen flyttade sig under en halt räknades inte.)", en: "(%s m your horse moved during a halt did not count.)" },
  "aterkoppling.halvvolt.nasta": { sv: "Nästa gång: rid halvvolten i trav.", en: "Next time: ride the half-circle in trot." },
  "aterkoppling.halvvolt.igen": { sv: "Börja i startringen på spåret och följ bågen in mot mitten.", en: "Start in the start ring on the track and follow the curve towards the middle." },
  "aterkoppling.galopp.klar": { sv: "Bra! Galopp i den gröna ringen efter %s m trav, sedan %s m galopp. Galoppsidan bedömdes inte.", en: "Good! Canter in the green ring after %s m of trot, then %s m of canter. The lead was not judged." },
  "aterkoppling.galopp.nasta": { sv: "Nästa gång: fatta galopp från samma lugna trav, mitt i ringen.", en: "Next time: pick up canter from the same calm trot, in the middle of the ring." },
  "aterkoppling.galopp.igen": { sv: "Trava en bit först och be om galopp inne i den gröna ringen.", en: "Trot for a while first and ask for canter inside the green ring." },
  "aterkoppling.markbom.klar": { sv: "Snyggt! %s m rakt fram mot bommen, över den och %s m efteråt. Avståndet mellan hovarna och bommen mäts inte.", en: "Nice! %s m straight towards the pole, over it and %s m after. The distance between the hooves and the pole is not measured." },
  "aterkoppling.markbom.nasta": { sv: "Nästa gång: sikta mitt emellan märkena hela vägen.", en: "Next time: aim between the marks all the way." },
  "aterkoppling.markbom.igen": { sv: "Börja längre bak och skritta rakt mot bommen.", en: "Start further back and walk straight towards the pole." },
  "aterkoppling.leda.klar": { sv: "Snyggt ledd! %s m på %s s, hela vägen in på ridbanan.", en: "Nicely led! %s m in %s s, all the way onto the arena track." },
  "aterkoppling.leda.nasta": { sv: "Nästa steg: gör i ordning hästen och sitt upp.", en: "Next step: get your horse ready and mount." },
  "aterkoppling.leda.igen": { sv: "Ta din häst utanför ridbanan och led lugnt hela vägen in.", en: "Take your horse outside the arena track and lead calmly all the way in." },
  "aterkoppling.leda.annan": { sv: "Den övningen gjordes med en annan häst eller före ett byte av karaktär, så jag visar inte de siffrorna här. Led igen med den häst du har nu.", en: "That exercise was done with another horse or before a character change, so I will not show its numbers here. Lead again with the horse you have now." },
  "installning.knapp": { sv: "Text", en: "Text" },
  "installning.tips": { sv: "Välj hur mycket Ugneta skriver", en: "Choose how much Ugneta writes" },
  "installning.rubrik_kommentarer": { sv: "Kommentarer under ritten", en: "Comments while riding" },
  "installning.kommentarer.normal": { sv: "Normalt", en: "Normal" },
  "installning.kommentarer.farre": { sv: "Färre", en: "Fewer" },
  "installning.kommentarer.inga": { sv: "Inga", en: "None" },
  "installning.rubrik_detalj": { sv: "Text efter övningen", en: "Text after the exercise" },
  "installning.detalj.detaljerad": { sv: "Detaljerad", en: "Detailed" },
  "installning.detalj.kort": { sv: "Kort", en: "Concise" },
  "installning.klar": { sv: "Klar", en: "Done" },
  "aterkoppling.timeout_kort": { sv: "Tiden tog slut.", en: "Time ran out." },
  "aterkoppling.volt.kort": { sv: "Snyggt – volten är klar!", en: "Nice – the circle is done!" },
  "aterkoppling.halt.kort": { sv: "Bra – halt vid X!", en: "Good – halt at X!" },
  "aterkoppling.overgang.kort": { sv: "Fint – trav vid första ringen och skritt vid den andra!", en: "Nice – trot at the first ring and walk at the second!" },
  "aterkoppling.serpentin.kort": { sv: "Snyggt – alla tre bågarna!", en: "Nice – all three loops!" },
  "aterkoppling.tempo.kort": { sv: "Bra – jämn skritt hela sträckan!", en: "Good – a steady walk all the way!" },
  "aterkoppling.vag_mitt.kort": { sv: "Snyggt – medellinjen är riden!", en: "Nice – the centre line is ridden!" },
  "aterkoppling.vag_diag.kort": { sv: "Snyggt – diagonalen är riden!", en: "Nice – the diagonal is ridden!" },
  "aterkoppling.halvvolt.kort": { sv: "Fint – spår, halvvolt och tillbaka till spåret!", en: "Nice – track, half-circle and back to the track!" },
  "aterkoppling.galopp.kort": { sv: "Bra – galopp i den gröna ringen! Galoppsidan bedömdes inte.", en: "Good – canter in the green ring! The lead was not judged." },
  "aterkoppling.markbom.kort": { sv: "Snyggt – över bommen i skritt! Avståndet mellan hovarna och bommen mäts inte.", en: "Nice – over the pole in walk! The distance between the hooves and the pole is not measured." },
  "aterkoppling.leda.kort": { sv: "Snyggt ledd – hela vägen in på ridbanan!", en: "Nicely led – all the way onto the arena track!" },
  "lektionsminne.markering.sparad": { sv: " · klarad", en: " · done" },
  "lektionsminne.markering.vantar": { sv: " · klarad nu", en: " · done now" },
  "lektionsminne.forslag": { sv: "Förslag: %s", en: "Suggested: %s" },
  "lektionsminne.igen": { sv: "Öva igen: %s", en: "Practise again: %s" },
  "lektionsminne.okand": { sv: "Jag kan inte läsa din lektionshistorik just nu – alla övningar går att välja.", en: "I can't read your lesson history right now – every exercise is available." },
  "lektionsminne.vantar_info": { sv: "Det du klarat nu är inte sparat än.", en: "What you just completed isn't saved yet." },
  "skotselminne.rubrik": { sv: "Det du gjort själv:", en: "What you have done yourself:" },
  "skotselminne.halsa": { sv: "Hälsa lugnt", en: "Greet your horse calmly" },
  "skotselminne.visitera": { sv: "Visitera", en: "Check your horse over" },
  "skotselminne.rykta": { sv: "Rykta", en: "Groom" },
  "skotselminne.hovar": { sv: "Kratsa alla fyra hovar", en: "Pick out all four hooves" },
  "skotselminne.sparad": { sv: "gjort", en: "done" },
  "skotselminne.vantar": { sv: "gjort nu – inte sparat än", en: "done now – not saved yet" },
  "skotselminne.ej_klarad": { sv: "inte än", en: "not yet" },
  "skotselminne.okand": { sv: "Jag kan inte läsa din skötselhistorik just nu.", en: "I can't read your care history right now." },
  "ledminne.markering.sparad": { sv: " · klarad", en: " · done" },
  "ledminne.markering.vantar": { sv: " · klarad nu", en: " · done now" },
  "ledminne.sparad": { sv: "Du har lett hästen hela vägen förut.", en: "You have led your horse all the way before." },
  "ledminne.vantar": { sv: "Du har lett hästen hela vägen förut (inte sparat än).", en: "You have led your horse all the way before (not saved yet)." },
  "ledminne.okand": { sv: "Jag kan inte läsa din ledningshistorik just nu.", en: "I can't read your leading history right now." },
  "tempocoach.too_slow": { sv: "Håll framåt (W eller spaken) lite mer – det ökar farten inom skritten.", en: "Hold forward (W or the stick) a little more – it speeds your horse up within the walk." },
  "tempocoach.too_fast": { sv: "Släpp lite på framåt (W eller spaken) – då går hästen i lugnare skritt.", en: "Ease off forward (W or the stick) – your horse then walks at a calmer pace." },
  "tempocoach.steadier": { sv: "Håll framåt (W eller spaken) jämnt, utan ryck, så farten håller sig jämn.", en: "Keep forward (W or the stick) even, without jerks, so the speed stays even." },
  "tempocoach.jamnare": { sv: "Jämnare än förra försöket: spridningen var %s %%, nu %s %%.", en: "More even than your previous attempt: the spread was %s %%, now %s %%." },
  "tempocoach.forra": { sv: "Förra försöket: %s %% spridning, nu %s %%.", en: "Previous attempt: %s %% spread, now %s %%." },
  "tempocoach.jamnare_kort": { sv: "Jämnare än förra gången.", en: "More even than last time." },
  "aterkoppling.volt.narmare": { sv: "Närmare linjen än förra volten: i snitt %s m, nu %s m.", en: "Closer to the line than your previous circle: on average %s m, now %s m." },
  "aterkoppling.volt.forra": { sv: "Förra volten: i snitt %s m från linjen, nu %s m.", en: "Previous circle: on average %s m from the line, now %s m." },
  "aterkoppling.volt.narmare_kort": { sv: "Närmare linjen än förra gången.", en: "Closer to the line than last time." },
  "aterkoppling.halt.narmare": { sv: "Närmare X än förra haltet: %s m från X, nu %s m.", en: "Closer to X than your previous halt: %s m from X, now %s m." },
  "aterkoppling.halt.forra": { sv: "Förra haltet: %s m från X, nu %s m.", en: "Previous halt: %s m from X, now %s m." },
  "aterkoppling.halt.narmare_kort": { sv: "Närmare X än förra gången.", en: "Closer to X than last time." },
  "lektionsval.bojda": { sv: "Böjda vägar", en: "Curved paths" },
  "hornlektion.choose": { sv: "Genom hörnet", en: "Through the corner" },
  "hornlektion.start": { sv: "Starta hörnet", en: "Start the corner" },
  "hornlektion.finish": { sv: "Avsluta hörnet", en: "Finish the corner" },
  "hornlektion.intro": { sv: "Rid på spåret mot C, följ bågen genom hörnet och rid ut längs kortsidan. Följ de gröna strecken.", en: "Ride on the track towards C, follow the curve through the corner and ride out along the short side. Follow the green dashes." },
  "hornlektion.to_start": { sv: "Rid in i startringen på spåret.", en: "Ride into the start ring on the track." },
  "hornlektion.ride_in": { sv: "Fint! Följ spåret fram mot hörnet.", en: "Nice! Follow the track towards the corner." },
  "hornlektion.bend": { sv: "Nu hörnet – följ bågen.", en: "Now the corner – follow the curve." },
  "hornlektion.ride_out": { sv: "Bra! Rid ut längs kortsidan till slutringen.", en: "Good! Ride out along the short side to the end ring." },
  "hornlektion.off_route": { sv: "Ni kom utanför strecken. Rid till startringen och börja om.", en: "You left the dashes. Ride to the start ring and begin again." },
  "hornlektion.reverse": { sv: "Vägen rids åt pilarnas håll. Rid till startringen och börja om.", en: "The route goes the way of the arrows. Ride to the start ring and begin again." },
  "hornlektion.walk_or_trot": { sv: "Rid hörnet i skritt eller trav. Rid till startringen och börja om.", en: "Ride the corner in walk or trot. Ride to the start ring and begin again." },
  "hornlektion.unknown": { sv: "Jag tappade en bit av ritten. Rid till startringen så börjar vi om.", en: "I missed part of the ride. Ride to the start ring and we begin again." },
  "hornlektion.complete": { sv: "Hörnet klart! Du följde bågen hela vägen genom hörnet.", en: "Corner completed! You followed the curve all the way through the corner." },
  "hornlektion.timeout": { sv: "Vi hann inte genom hela hörnet. Ta en paus eller prova igen.", en: "We did not get through the whole corner. Take a break or try again." },
  "hornlektion.closed": { sv: "Hörnet är avslutat.", en: "The corner has ended." },
  "hornlektion.place": { sv: "Rid in på dressyrbanan innan du startar.", en: "Enter the dressage arena before you start." },
  "clearround.choose": { sv: "Clear round (träning)", en: "Clear round (training)" },
  "clearround.start": { sv: "Starta ritten", en: "Start the round" },
  "clearround.finish": { sv: "Avsluta clear round", en: "Finish clear round" },
  "clearround.retry": { sv: "Omstart", en: "Restart" },
  "clearround.intro": { sv: "Träningsbana i ridhuset: blått, rött, blått, rött. Förenklad bedömning – rivningar bedöms inte ännu. Anmäl dig för att börja.", en: "Training course in the indoor arena: blue, red, blue, red. Simplified judging – knockdowns are not judged yet. Enter to begin." },
  "clearround.to_start": { sv: "Startsignal! Rid över startlinjen framför det blå hindret inom 45 sekunder.", en: "Start signal! Ride over the start line in front of the blue fence within 45 seconds." },
  "clearround.hopp": { sv: "Hinder %s: %s, mot %s.", en: "Fence %s: %s, towards %s." },
  "clearround.farg_bla": { sv: "blått", en: "blue" },
  "clearround.farg_rod": { sv: "rött", en: "red" },
  "clearround.to_finish": { sv: "Bra! Rid över mållinjen efter det röda hindret.", en: "Good! Ride over the finish line after the red fence." },
  "clearround.closed": { sv: "Clear round-ritten är avslutad.", en: "The clear round has ended." },
  "clearround.place": { sv: "Rid in i ridhuset innan du startar.", en: "Ride into the indoor arena before you start." },
  "clearround.course_missing": { sv: "Banans hinder står inte på sin plats just nu.", en: "The course fences are not in place right now." },
  "clearround.anmal": { sv: "Anmäl dig", en: "Enter" },
  "clearround.ga_banan": { sv: "Gå banan", en: "Walk the course" },
  "clearround.startlista": { sv: "Anmäld: Clear round (UBRF-träning), %s m. Startlista: startnummer %s · %s anmäld.", en: "Entered: Clear round (UBRF training), %s m. Start list: start number %s · %s entered." },
  "clearround.banskiss": { sv: "Banskiss (förenkling – i verkligheten går man banan till fots): %s. Startlinjen före hinder 1, mållinjen efter hinder %s.", en: "Course plan (simplified – in reality you walk the course on foot): %s. Start line before fence 1, finish line after fence %s." },
  "clearround.banskiss_hinder": { sv: "%s %s mot %s", en: "%s %s towards %s" },
  "clearround.klader_val": { sv: "Kläder: %s", en: "Clothes: %s" },
  "clearround.klader_egna": { sv: "Egna kläder", en: "Own clothes" },
  "clearround.klader_laddar": { sv: "Tävlingskläderna laddas …", en: "Loading the competition clothes …" },
  "clearround.klader_pa": { sv: "Tävlingskläder: %s.", en: "Competition clothes: %s." },
  "clearround.klader_misslyckades": { sv: "Tävlingskläderna kunde inte laddas – du rider i dina egna kläder.", en: "The competition clothes could not be loaded – you ride in your own clothes." },
  "clearround.forra_avbruten": { sv: "Förra clear round-ritten avbröts mitt i banan – den räknas inte som genomförd.", en: "Your last clear round was interrupted mid-course – it does not count as completed." },
  "clearround.forra_avbruten_avsittning": { sv: "Förra clear round-ritten avbröts när ni satt av mitt i banan – den räknas inte som genomförd.", en: "Your last clear round was interrupted when you dismounted mid-course – it does not count as completed." },
  "aterkoppling.clearround.avbruten": { sv: "Ritten avbröts mitt i banan och räknas inte som genomförd.", en: "The round was interrupted mid-course and does not count as completed." },
  "halsning.clearround": { sv: "Dags för clear round: rid över startlinjen och ta hindren i ordning.", en: "Time for clear round: ride over the start line and take the fences in order." },
  "aterkoppling.clearround.inga_fel": { sv: "Inga observerade fel, tid %s s.", en: "No observed faults, time %s s." },
  "aterkoppling.clearround.fel": { sv: "%s olydnad(er), %s fel, tid %s s.", en: "%s disobedience(s), %s faults, time %s s." },
  "aterkoppling.clearround.fel_okand": { sv: "%s olydnader – felpoängen kan inte fastställas ännu. Tid %s s.", en: "%s disobediences – the faults cannot be established yet. Time %s s." },
  "aterkoppling.clearround.utesluten_fel_vag": { sv: "Utesluten: fel väg.", en: "Eliminated: wrong course." },
  "aterkoppling.clearround.utesluten_tid": { sv: "Utesluten: tillåten tid (180 s) överskriden.", en: "Eliminated: the allowed time (180 s) was exceeded." },
  "aterkoppling.clearround.utesluten_olydnader": { sv: "Utesluten: tredje olydnaden.", en: "Eliminated: third disobedience." },
  "aterkoppling.clearround.utesluten_okand": { sv: "Två olydnader – om ritten är utesluten går inte att fastställa ännu.", en: "Two disobediences – whether the round is eliminated cannot be established yet." },
  "aterkoppling.clearround.ej_startad": { sv: "Ni kom inte över startlinjen inom 45 sekunder efter startsignalen.", en: "You did not cross the start line within 45 seconds of the start signal." },
  "aterkoppling.clearround.ej_bedomd": { sv: "Ritten kunde inte bedömas – jag tappade en bit av den.", en: "The round could not be judged – I missed part of it." },
  "aterkoppling.clearround.omstart": { sv: "Du får en omstart direkt.", en: "You may restart straight away." },
  "aterkoppling.clearround.forenklad": { sv: "Förenklad bedömning: rivningar bedöms inte ännu – clear round-rosetten delas ut när de kan bedömas. Träningsbana, inte en standardklass.", en: "Simplified judging: knockdowns are not judged yet – the clear round rosette is given once they can be. Training course, not a standard class." },
  "aterkoppling.clearround.nasta": { sv: "Nästa gång: rid banan igen – blått, rött, blått, rött.", en: "Next time: ride the course again – blue, red, blue, red." },
  "aterkoppling.clearround.eftervard": { sv: "När ni är klara: sitt av. Sedan väljer du om stallet tar hand om hästen eller om du gör det själv.", en: "When you are done: dismount. Then you choose whether the stable looks after your horse or you do it yourself." },
  "aterkoppling.clearround.kort": { sv: "Ritten är bedömd (förenklat).", en: "The round is judged (simplified)." },
  "aterkoppling.clearround.igen": { sv: "Rid över startlinjen och ta hindren i ordning.", en: "Ride over the start line and take the fences in order." },
  "hornlektion.mindre_stod": { sv: "Rid med bara bågen och ringarna", en: "Ride with only the curve and rings" },
  "aterkoppling.hornet.klar": { sv: "Snyggt! %s m av vägen (%s m), genom hörnet i en följd.", en: "Nice! %s m of the route (%s m), through the corner in one go." },
  "aterkoppling.hornet.kort": { sv: "Snyggt – genom hela hörnet!", en: "Nice – all the way through the corner!" },
  "aterkoppling.hornet.nasta": { sv: "Nästa gång: rid samma hörn i trav.", en: "Next time: ride the same corner in trot." },
  "aterkoppling.hornet.igen": { sv: "Börja i startringen och följ strecken genom bågen.", en: "Start in the start ring and follow the dashes through the curve." },
  "halsning.hornet": { sv: "Nu rider vi genom hörnet: följ spåret in och bågen runt hörnet.", en: "Now through the corner: follow the track in and the curve around the corner." },
  "halsning.volt": { sv: "Nu rider vi volten: följ linjen runt mitten ett helt varv.", en: "Now for the circle: follow the line around the middle for one full circle." },
  "halsning.halt": { sv: "Nu övar vi halt vid X: stå still, skritta fram och stanna inne i ringen.", en: "Now for the halt at X: stand still, walk on and stop inside the ring." },
  "halsning.overgang": { sv: "Nu övar vi övergångar: trava vid första ringen och skritta vid den andra.", en: "Now for transitions: trot at the first ring and walk at the second." },
  "halsning.serpentin": { sv: "Nu rider vi serpentinen: följ strecken genom alla tre bågarna.", en: "Now for the serpentine: follow the dashes through all three loops." },
  "halsning.tempo": { sv: "Nu övar vi jämn skritt: håll samma lugna fart hela sträckan.", en: "Now for a steady walk: keep the same calm speed all the way." },
  "halsning.vag_mitt": { sv: "Nu rider vi medellinjen: håll dig på linjen från startringen till slutringen.", en: "Now for the centre line: stay on the line from the start ring to the end ring." },
  "halsning.vag_diag": { sv: "Nu rider vi diagonalen: följ linjen över till andra sidan.", en: "Now for the diagonal: follow the line across to the other side." },
  "halsning.halvvolt": { sv: "Nu rider vi halvvolt: följ bågen från spåret och tillbaka till spåret.", en: "Now for the half-circle: follow the curve off the track and back to it." },
  "halsning.galopp": { sv: "Nu övar vi galoppfattning: trava först och be om galopp inne i den gröna ringen.", en: "Now for the canter departure: trot first and ask for canter inside the green ring." },
  "halsning.markbom": { sv: "Nu rider vi över markbommen: skritta rakt mot bommen, mitt emellan märkena.", en: "Now over the ground pole: walk straight towards the pole, between the marks." },
  "lektionsminne.markering.forslag": { sv: " · förslag", en: " · suggested" },
  "lektionsminne.forslag_var": { sv: "Förslag: %s (under %s).", en: "Suggested: %s (under %s)." },
  "lektionsminne.forslag_rad": { sv: "Förslag: %s.", en: "Suggested: %s." },
  "lektionsminne.igen_var": { sv: "Öva igen: %s (under %s).", en: "Practise again: %s (under %s)." },
  "lektionsminne.igen_rad": { sv: "Öva igen: %s.", en: "Practise again: %s." },
  "ugneta.se_ritten": { sv: "Se ritten", en: "Watch the ride" },
  "ugneta.ga_vidare": { sv: "Gå vidare", en: "Move on" },
  /* Valet efter ett försök på webben (#424). Titeln och knapparna ovan
     delas med Roblox; de här raderna finns bara i webbens panel. */
  "forsokval.moment_klart": { sv: "Momentet är klart", en: "The exercise is done" },
  "forsokval.forsok_klart": { sv: "Försöket är klart", en: "The attempt is done" },
  "forsokval.ridit_klart": { sv: "Du har ridit klart %s.", en: "You have finished riding %s." },
  "forsokval.ridit_forsok": { sv: "Du har ridit ett försök på %s.", en: "You have ridden an attempt at %s." },
  "forsokval.momentet": { sv: "momentet", en: "the exercise" },
  "forsokval.se_och_jamfor": { sv: "Se ritten och jämför", en: "Watch the ride and compare" },
  "forsokval.ej_inspelad": { sv: "Den här ritten spelades inte in, så det finns inget att se om.", en: "This ride was not recorded, so there is nothing to watch again." },
  "ugneta.precis_sa": { sv: "Precis så", en: "Just like that" },
  "ugneta.jamnare_forsok": { sv: "Jämnare försök. Behåll samma känsla.",
    en: "A steadier attempt. Keep the same feel." },
  "ugneta.nasta_ovning": { sv: "Nästa övning", en: "Next exercise" },
  "ugneta.borja_fri_traning": { sv: "Börja fri träning – rundor på %d s", en: "Start free practice – %d s rounds" },
  "ugneta.runda_slut": { sv: "Runda %d – tiden (%d s) är slut", en: "Round %d – time (%d s) is up" },
  "ugneta.runda_slut_kort": { sv: "Runda %d – tiden är slut", en: "Round %d – time is up" },

  /* ATT LEDA HÄSTEN (#162 blockerare 2). Varje nej har en egen nyckel:
     ett samlat "gick inte" gör de negativa fallen omöjliga att skilja åt,
     och spelaren får veta VAD som var fel i stället för att gissa. */
  "led.borja": { sv: "Led hästen", en: "Lead the horse" },
  "led.slapp": { sv: "Släpp hästen", en: "Let go" },
  "led.leder": { sv: "Du leder %s", en: "You are leading %s" },
  /* HANDLINGEN BÄR HÄSTENS NAMN (#182 human-QA).
     "Led hästen" och "Rida nu" stod på samma punkt på riggen och målade
     över varandra; spelaren såg bara den ena. Att flytta isär dem är halva
     rättelsen — den andra halvan är att handlingen SÄGER vilken häst den
     gäller, så att den går att skilja från uppsittningen utan att läsa
     objektraden under. Namnet är ett egennamn och översätts aldrig. */
  "led.borja_namn": { sv: "Led %s", en: "Lead %s" },
  "led.slapp_namn": { sv: "Släpp %s", en: "Let go of %s" },
  /* Avslutet ska kvitteras lika tydligt som starten. Utan den här raden
     var enda skillnaden mellan "leder" och "leder inte" att en knapptext
     bytt ord — och det är precis vad human-QA inte kunde se. */
  "led.slutade": { sv: "Du slutade leda %s", en: "You stopped leading %s" },
  "led.ingen_hast": { sv: "Ingen häst att leda", en: "No horse to lead" },
  "led.borttagen": { sv: "Man leder inte hästen längre — välj «Rida nu».", en: "You no longer lead the horse — choose “Ride now”." },
  "led.fel_hast": { sv: "Det är inte din häst", en: "That is not your horse" },
  "led.ingen_karaktar": { sv: "Ingen karaktär", en: "No character" },
  "led.rider": { sv: "Du sitter upp — du rider, du leder inte",
    en: "You are mounted — you are riding, not leading" },
  "led.hast_saknar_kropp": { sv: "Hästen har ingen kropp att följa med",
    en: "The horse has no body to follow with" },
  "led.for_langt": { sv: "Gå fram till hästen först", en: "Walk up to the horse first" },
  "led.leder_redan": { sv: "Du leder redan", en: "You are already leading" },
  "led.leder_inte": { sv: "Du leder ingen häst", en: "You are not leading a horse" },
  /* #182 del 2: hasten bars redan av en ryttare. Skilt fran
     `led.rider`, som ar att SPELAREN sitter upp — tva olika fel som
     hade blivit omojliga att skilja at med samma text. */
  "led.rids": { sv: "Hästen rids just nu", en: "This horse is being ridden right now" },
  // Speglingen av `led.rids`: den vagen ar stangd at bada hall. En hast
  // som leds av nagon annan far ingen ryttare, for de tva systemen
  // strids annars om samma nätverksagarskap.
  "hast.leds_nu": { sv: "Hästen leds av någon annan just nu",
    en: "Someone else is leading this horse right now" },
  "led.upptagen": { sv: "Någon annan leder hästen", en: "Someone else is leading this horse" },
  "led.tappade_bort": { sv: "Hästen kom efter — gå tillbaka och ta hästen igen",
    en: "Your horse fell behind — go back and take your horse again" },
  "led.tappad": { sv: "Du tappade hästen", en: "You lost your horse" },
  "led.kvar_i_boxen": { sv: "Hästen står kvar i boxen", en: "Your horse is still in the stall" },
  "led.inte_framme": { sv: "Hästen är inte framme i ridhuset än",
    en: "Your horse is not in the arena yet" },
  /* Hon har kilat sig och vägsökningen har gett upp. Eget skäl: spelaren
     ska förstå att det är GEOMETRIN som stoppar, inte att hon vägrar. */
  "led.fastnat": { sv: "Hästen kommer inte fram där — prova en annan väg",
    en: "Your horse cannot get through there — try another way" },

  /* UTRUSTNINGEN. Skälen till fel sadel och fel träns är webbens egna ur
     `visaSadelkammare` — de FÖRKLARAR varför utrustningen hör till en
     bestämd häst, och det är själva lärandet. Ett "fel sadel" utan skäl
     hade gjort momentet till ett minnestest. */
  "tack.fel_sadel": {
    sv: "Fel sadel — den är formad efter en annan rygg. På fel häst trycker den på manken eller på njurarna",
    en: "Wrong saddle — it is shaped to another back. On the wrong horse it presses on the withers or the kidneys" },
  "tack.fel_trans": {
    sv: "Fel träns — det är inställt efter ett annat huvud. Bettet hamnar för högt eller för lågt och skaver i mungiporna",
    en: "Wrong bridle — it is fitted to another head. The bit sits too high or too low and chafes the corners of the mouth" },
  "tack.fel_hast": { sv: "Det är inte din häst", en: "That is not your horse" },
  "tack.redan_pa": { sv: "Den sitter redan på", en: "That is already on" },
  "tack.sadeln_forst": { sv: "Sadeln först", en: "The saddle first" },
  "tack.underlagget_forst": { sv: "Underlägget först — sadeln ligger på det",
    en: "The numnah first — the saddle goes on top of it" },
  /* ORDNINGEN AV kommer ur EFTERVARD härovan i `skotsel.js`: sadeln av
     innan tränset, annars står hon lös med sadeln kvar. Tränset är alltså
     kvar på henne när sadeln lyfts av, och det är inte påsättningens
     ordning baklänges. */
  "tack.sadeln_av_forst": { sv: "Sadeln av först — tränset håller hästen så länge",
    en: "Take the saddle off first — the bridle holds your horse meanwhile" },
  "tack.saknar_sadel": { sv: "Hästen är inte sadlad än", en: "Your horse is not saddled yet" },
  "tack.saknar_underlagg": { sv: "Underlägget ligger inte på", en: "The numnah is not on" },
  "tack.saknar_trans": { sv: "Hästen är inte tränsad än", en: "Your horse is not bridled yet" },
  "tack.for_langt": { sv: "Gå fram till hästen först", en: "Walk up to the horse first" },
  "tack.inget_pa": { sv: "Det sitter inget sådant på hästen", en: "Your horse has none of that on" },
  "tack.ingen_hast": { sv: "Ingen häst att utrusta", en: "No horse to tack up" },
  "tack.ingen_karaktar": { sv: "Du är inte i världen", en: "You are not in the world" },
  "tack.hast_saknar_kropp": { sv: "Hästen saknar kropp att utrusta",
    en: "The horse has no body to tack up" },
  "tack.ingen_rigg": { sv: "Hästen saknar fästpunkter för utrustning",
    en: "The horse has no attachment points for tack" },
  "tack.okand_utrustning": { sv: "Sådan utrustning finns inte", en: "There is no such equipment" },
  /* Ett bygge som inte gick fram ska SÄGA det, inte tyst lämna en häst
     som ser osadlad ut men räknas som sadlad. */
  // Delen kom pa hasten men kopian i handerna gick inte att slappa.
  // satPa svarade tidigare true anda, och spelaren stod kvar med
  // sadeln i handen pa en sadlad hast (#264, Tobias playtest).
  "tack.bars_kvar": {
    sv: "Den kom på plats, men du bär fortfarande en — försök igen",
    en: "It went on, but you are still carrying one — try again" },
  "tack.kunde_inte_byggas": { sv: "Utrustningen kom inte på plats — försök igen",
    en: "The tack did not go on — try again" },
  /* UTRUSTNINGEN PÅ BOXFRONTEN. De tre nycklarna lades vid blockerare 5
     direkt i den GENERERADE `roblox/game/UBRFSprak.luau` och aldrig här.
     Nästa export tog bort dem igen, och `integration.spec` föll på
     `Sprak.finns("tack.hamta_forst")` — vilket är precis vad den grinden
     finns för. Källan är den här filen; det generade följer den. */
  /* HUD:ENS EGNA KONTROLLER. Växlingen i interaktionspanelen skrevs
     först som en svensk literal i klientkoden, och den stod kvar på
     svenska i ett engelskt gränssnitt. Samma regel som all annan
     spelartext: nyckel i katalogen, inte en sträng i en modul. */
  /* "Visa alla %d val" ÄR BORTTAGEN (#185). Den var inbjudan till nio
     samtidiga alternativ i iordningställandet, och produktordern river ut
     just det mönstret: spelaren ska normalt se EN uppgift. Kontrollen
     finns kvar, men som ett diskret `?` — frågan, inte erbjudandet. */
  "hud.behover_du_hjalp": { sv: "Behöver du hjälp?", en: "Need help?" },
  "hud.visa_mindre": { sv: "Visa mindre", en: "Show less" },
  /* Kvittensen efter ett moment som gick igenom. Kort med flit: den ska
     hinna läsas innan nästa instruktion tar plats, inte läsas i stället
     för den. */
  "hud.bra": { sv: "Bra", en: "Good" },
  "tack.ta_utrustning": { sv: "Ta sadel och träns", en: "Take the saddle and bridle" },
  /* #235 FAS 1: sadeln hamtas for sig. Tranget far sin egen text i
     FAS 3 — tills dess hanger det kvar utan prompt, avsiktligt. */
  "tack.ta_sadeln": { sv: "Ta sadeln", en: "Take the saddle" },
  "tack.sadel_for": { sv: "%s sadel", en: "%s saddle" },
  /* #235 FAS 3: transet far sin egen hamtning och sin egen pasattning,
     samma state-machine som sadeln. */
  "tack.ta_transet": { sv: "Ta tränset", en: "Take the bridle" },
  "tack.trans_for": { sv: "%s träns", en: "%s bridle" },
  "tack.bar_inget_trans": { sv: "Du bär inget träns — hämta hästens på boxfronten först",
    en: "You are not carrying a bridle — fetch your horse's from the stall front first" },
  "tack.redan_tagen": { sv: "Någon annan bär den redan",
    en: "Someone else is already carrying it" },
  /* FAIL-CLOSED (#235 review). Servern far aldrig slappa igenom en
     hamtning den inte kunnat MATA. Saknas boxfronten finns ingen plats
     att mata avstandet fran, och da ar svaret nej — inte ja. */
  "tack.ingen_front": { sv: "Utrustningen går inte att nå just nu",
    en: "The equipment cannot be reached right now" },
  "tack.front_slapper_inte": { sv: "Sadeln sitter fast på boxfronten — försök igen",
    en: "The saddle is stuck on the stall front — try again" },
  /* EN SADEL I TAGET (#235 review 2). `satBuren` ar byggd for att BYTA
     ut en buren del mot en annan hasts — men da lag den forsta hastens
     agarpost kvar och hennes front forblev slackt. FAS 1 nekar i
     stallet, innan nagot andras. */
  "tack.bar_redan_annan": { sv: "Du bär redan en annan hästs sadel — lämna tillbaka den först",
    en: "You are already carrying another horse's saddle — put it back first" },
  "tack.rattelse_sadel": { sv: "Du bär %ss sadel – den passar inte %s. Häng tillbaka den på den hästens boxfront och hämta rätt sadel.", en: "You are carrying %s's saddle – it does not fit %s. Hang it back on that horse's box front and fetch the right saddle." },
  "tack.rattelse_trans": { sv: "Du bär %ss träns – det passar inte %s. Häng tillbaka det på den hästens boxfront och hämta rätt träns.", en: "You are carrying %s's bridle – it does not fit %s. Hang it back on that horse's box front and fetch the right bridle." },
  "tack.lamna_sadel": { sv: "Häng tillbaka %ss sadel", en: "Hang back %s's saddle" },
  "tack.lamna_trans": { sv: "Häng tillbaka %ss träns", en: "Hang back %s's bridle" },
  "tack.lamnade_sadel": { sv: "Bra! %ss sadel hänger på sin plats igen. Hämta nu rätt sadel.", en: "Good! %s's saddle is back in its place. Now fetch the right saddle." },
  "tack.lamnade_trans": { sv: "Bra! %ss träns hänger på sin plats igen. Hämta nu rätt träns.", en: "Good! %s's bridle is back in its place. Now fetch the right bridle." },
  "tack.bar_inget": { sv: "Du bär ingen sådan utrustning just nu.", en: "You are not carrying that equipment right now." },
  "tack.bar_inte_den": { sv: "Du bär något annat nu – titta på raden igen.", en: "You are carrying something else now – check the line again." },
  "tack.kan_inte_lamnas": { sv: "Den här utrustningen lade stallet fram åt dig; den hängs inte tillbaka härifrån.", en: "The stable set this equipment out for you; it is not hung back from here." },
  "tack.ga_till_fronten": { sv: "Gå till den hästens boxfront och häng tillbaka den där.", en: "Walk to that horse's box front and hang it back there." },
  "tack.front_upptagen": { sv: "Där hänger redan en – den här kan inte hängas dit.", en: "One already hangs there – this one cannot go there." },
  "tack.front_visar_inte": { sv: "Boxfronten gick inte att använda just nu. Försök igen.", en: "The box front could not be used right now. Try again." },
  "tack.kunde_inte_slappas": { sv: "Den gick inte att hänga tillbaka just nu. Du bär den fortfarande.", en: "It could not be hung back right now. You are still carrying it." },
  "tack.lamna_natverk": { sv: "Jag nådde inte stallet. Försök igen.", en: "I could not reach the stable. Try again." },
  "tack.inaktuell": { sv: "Det där gällde ett tidigare läge. Titta på raden igen.", en: "That was for an earlier moment. Check the line again." },
  "tack.utrustning_for": { sv: "%ss sadel och träns", en: "%s's saddle and bridle" },
  "tack.hamta_forst": { sv: "Sadel och träns hänger på boxfronten — hämta dem först",
    en: "Saddle and bridle hang on the stall front — fetch them first" },

  /* VAD SPELAREN BÄR MELLAN BOXFRONTEN OCH HÄSTEN (#182).

     Hämtningen var enbart en tabellskrivning på servern: ingenting på
     skärmen och ingenting i världen sa att spelaren gick omkring med en
     sadel. Raden är avsiktligt en STATUS och inte en kvittens — den ska
     stå kvar så länge utrustningen bärs, inte blinka förbi.

     Hästens namn är ett egennamn och översätts aldrig. Genitivet skrivs
     som `%ss` av samma skäl som i `tack.utrustning_for` ovan. */
  "tack.bar_par": { sv: "Du bär %ss sadel och träns",
    en: "You are carrying %s's saddle and bridle" },
  "tack.bar_sadel": { sv: "Du bär %ss sadel", en: "You are carrying %s's saddle" },
  "tack.bar_trans": { sv: "Du bär %ss träns", en: "You are carrying %s's bridle" },

  /* KVITTENSEN NÄR EN DEL FAKTISKT KOM PÅ HÄSTEN (#182).

     "Bra" sa varken vad som hände eller med vilken häst. Delens namn är
     en egen nyckel därför att SERVERN vet vilket utrustningssteg som ger
     vilken del — klienten ska inte räkna ut den kopplingen en gång till
     — medan språket är klientens. Servern skickar alltså nycklarna, inte
     färdig text. */
  "tack.del_underlagg": { sv: "Underlägget", en: "The numnah" },
  "tack.del_sadel": { sv: "Sadeln", en: "The saddle" },
  "tack.del_trans": { sv: "Tränset", en: "The bridle" },
  "tack.pa_plats": { sv: "%s sitter på %s", en: "%s is on %s" },
  /* #235 FAS 2. Nejen som bara FAS 2 kan ge: hon bar ingenting att
     sadla med, eller hon bar en sadel som hor till en annan hast an
     den hon star vid. Den andra ar avsiktligt mojlig att gora — att
     kunna ta fel sadel ar hela den pedagogiska poangen, och nejet ska
     da saga vad som ar fel, inte bara neka. */
  /* #235 FAS 2 hittade halet: nar sadeln flyttat fran fronten till
     hastens rygg star kroken tom — men hamtningen slapptes anda
     igenom och praglade en ANDRA sadel ur tomma luften. */
  /* #235 FAS 2 review: HASTENS EGET TILLSTAND. Att klienten slacker
     knappen ar presentation; servern maste aga regeln. En hast som
     leds star inte still att sadla, och en uppsutten har redan en
     ryttare pa ryggen. */
  "tack.leds_nu": { sv: "Hästen leds just nu — släpp taget först",
    en: "This horse is being led right now — let go first" },
  "tack.rids_nu": { sv: "Hästen är uppsutten — sitt av först",
    en: "This horse is being ridden — dismount first" },
  "tack.inte_pa_fronten": { sv: "Den hänger inte på boxfronten längre",
    en: "It is no longer hanging on the stall front" },
  "tack.bar_ingen_sadel": { sv: "Du bär ingen sadel — hämta hästens på boxfronten först",
    en: "You are not carrying a saddle — fetch your horse's from the stall front first" },

  /* LEKTIONSKORTETS ÖVNINGAR.

     Låg som svenska literaler i `src/larare.js` / `RidKanon.OVNINGAR` och
     renderades rakt av. Lokal Studio-QA på 9b5a570 mätte det: under en-US
     var kortets ram engelsk medan rubriken och båda punkterna var svenska
     — samma felklass som dörrarnas `ActionText` i 67e7716.

     Kanonen i `larare.js` är kvar som den är; den är övningens SANNING.
     Det här är dess spelarvända yta, och den hör hemma här. */
  "ugneta.ovning.halt_skritt.rubrik": { sv: "Halt → skritt", en: "Halt → walk" },
  "ugneta.ovning.halt_skritt.p1": { sv: "Titta dit du ska.", en: "Look where you are going." },
  "ugneta.ovning.halt_skritt.p2": { sv: "En tydlig skänkel — vänta på svaret.",
    en: "One clear leg aid — then wait for the answer." },
  "ugneta.ovning.skritt_trav.rubrik": { sv: "Skritt → trav", en: "Walk → trot" },
  "ugneta.ovning.skritt_trav.p1": { sv: "Behåll lugn kontakt.", en: "Keep a calm contact." },
  "ugneta.ovning.skritt_trav.p2": { sv: "Driv en gång tydligt fram i trav.",
    en: "Ask once, clearly, into trot." },
  "ugneta.ovning.storvolt.rubrik": { sv: "20 m volt", en: "20 m circle" },
  "ugneta.ovning.storvolt.p1": { sv: "Titta runt volten.", en: "Look around the circle." },
  "ugneta.ovning.storvolt.p2": { sv: "Inre skänkel — yttre tygel håller storleken.",
    en: "Inside leg — the outside rein keeps the size." },
  "ugneta.ovning.horn.rubrik": { sv: "Rid genom hörnet", en: "Ride through the corner" },
  "ugneta.ovning.horn.p1": { sv: "Behåll samma rytm.", en: "Keep the same rhythm." },
  "ugneta.ovning.horn.p2": { sv: "Balansera före hörnet — inte mitt i.",
    en: "Balance before the corner — not in the middle of it." },
  "ugneta.ovning.trav_skritt.rubrik": { sv: "Trav → skritt", en: "Trot → walk" },
  "ugneta.ovning.trav_skritt.p1": { sv: "Sitt ner och förbered.", en: "Sit down and prepare." },
  "ugneta.ovning.trav_skritt.p2": { sv: "Behåll skänkeln genom övergången.",
    en: "Keep the leg through the transition." },
  "ugneta.ovning.galoppfattning.rubrik": { sv: "Galoppfattning", en: "Striking off into canter" },
  "ugneta.ovning.galoppfattning.p1": { sv: "Balansera först.", en: "Balance first." },
  "ugneta.ovning.galoppfattning.p2": { sv: "Be tydligt — och låt hästen svara.",
    en: "Ask clearly — and let the horse answer." },

  /* Observationerna efter ett försök. Byggdes förut som svenska
     mallsträngar direkt i UgnetaController. */
  "ugneta.obs.battre": { sv: "Bättre %s den här gången.", en: "Better %s this time." },
  "ugneta.obs.kvar": { sv: "Fortsätt med %s.", en: "Keep working on %s." },
  "ugneta.obs.bra": { sv: "Bra %s.", en: "Good %s." },
  "ugneta.obs.jobba": { sv: "Jobba på %s.", en: "Work on %s." },
  // Teaching Loop: efterrittens summering. Tva eller tre punkter, sedan
  // tyst — kanon sager uttryckligen att det inte far bli en dashboard.
  "ugneta.efterritt.rubrik": { sv: "Efter ritten", en: "After the ride" },
  "ugneta.efterritt.stang": { sv: "Klar", en: "Done" },
  // Hastens dag, inte ryttarens fel. Webbens `lararSteg` sager
  // `Det dar kom fran ${n}.` nar hasten ar skygg eller i dalig dagsform;
  // ryttaren ska inte fa en rattelse for nagot hon inte gjorde.
  "ugneta.hastens_dag": { sv: "Det där kom från %s.", en: "That came from %s." },
  "ugneta.hasten": { sv: "hästen", en: "the horse" },

  /* ── KORTET SOM PAUSAR RITTEN (produktbeslut 13:29) ──────────────────
     Ridloopen fryser hästen medan ett lektionskort väntar — med flit: hon
     ska inte rida vidare bakom ett oläst kort. Men knappen sa bara
     "Börja", och den var dessutom HÅRDKODAD SVENSKA i logiken.

     För spelaren blev det en häst som inte rör sig utan att något säger
     varför, och för en engelsk spelare ett svenskt ord. Knappen säger nu
     vad som faktiskt händer när man trycker. */
  "ugneta.borja_lektionen": { sv: "Fortsätt för att börja lektionen",
    en: "Continue to start the lesson" },
  "ugneta.ej_bedomd.rubrik": { sv: "Försöket kunde inte bedömas",
    en: "The attempt could not be assessed" },
  "ugneta.ej_bedomd.punkt": {
    sv: "Det fanns inte tillräckligt mätt underlag den här gången.",
    en: "There was not enough measured data this time." },
  "ugneta.forsok": { sv: "Försök %d", en: "Attempt %d" },
  /* Dimensionsorden läraren pekar på. Ridtermer, men korta och entydiga —
     de hör till gränssnittet och inte till undervisningstexten, som står
     i översättningsskulden. */
  "ugneta.dim.linje": { sv: "linjen", en: "the line" },
  "ugneta.dim.rytm": { sv: "rytmen", en: "the rhythm" },
  "ugneta.dim.balans": { sv: "balansen", en: "the balance" },
  "ugneta.dim.timing": { sv: "timingen", en: "the timing" },
  "ugneta.dim.mjukhet": { sv: "mjukheten", en: "the softness" },
  "ugneta.dim.respons": { sv: "hästens svar", en: "the horse's response" },
  "ugneta.dim.tempo": { sv: "tempot", en: "the tempo" },

  /* ── Sparningen: status spelaren ska kunna förstå ──────────────────── */
  "spar.inget_datalager": { sv: "inget datalager", en: "no data store" },
  "spar.lasfel": { sv: "läsfel", en: "read error" },
  "spar.framtida_sparfil": { sv: "framtida sparfil i lagret",
    en: "a newer save file in the store" },
  "spar.sparas_inte": { sv: "Framstegen sparas inte den här sessionen: %s",
    en: "Progress is not being saved this session: %s" },
  "spar.forsoker_igen": { sv: "Kunde inte spara nu. Framstegen ligger kvar och försöks igen.",
    en: "Could not save just now. Your progress is kept and will be retried." },

  /* ── Nycklar som låg ENBART i den genererade UBRFSprak.luau (#178) ──
     De lades till på Roblox-sidan direkt i exportens utdata, aldrig här i
     källan. Exporten skriver om filen ur den här katalogen, så nästa
     generering hade RADERAT dem — och med dem pekknapparna som
     IPAD_RIDING_ACCEPTANCE_PASS behöver. Texterna är överförda ordagrant
     från den accepterade Roblox-filen; ingenting är nyskrivet här. */
  /* RIDE FIRST: knappen som låter stallet göra i ordning henne. */
  "interaktion.rida_nu": { sv: "Rida nu", en: "Ride now" },
  /* #235 FAS 2: SADEL `HELD -> EQUIPPED`. Hastens namn star i sjalva
     handlingen, samma beslut som `led.borja_namn` i #182 — fyra knappar
     pa samma hast far aldrig kalla henne olika saker. */
  "interaktion.sadla_namn": { sv: "Sadla %s", en: "Saddle %s" },
  /* #235 FAS 3. Kanon lagger transet SIST, sa knappen finns forst nar
     hon ar sadlad — och da ar sadelknappen borta. De tva delar darfor
     plats och tangent utan att nagonsin kunna vara uppe samtidigt. */
  "interaktion.transa_namn": { sv: "Tränsa %s", en: "Bridle %s" },
  "hjalp.blick": { sv: "Se dig omkring", en: "Look around" },
  /* DRIV och BROMS ersatter de fem namngivna gangartsknapparna
     (arkitekturbeslut 2026-09-17). Etiketterna ar VERSALER darfor att de
     star pa en ContextActionService-knapp som ar 86 px i kvadrat: ett ord
     i taget, last pa en armlangds avstand, mitt i en volt.

     "DRIV" ar ridtermen for framatdrivande hjalp och "BROMS" ar det ord en
     nyborjare faktiskt tanker. Att blanda ar med flit: knappen ska laras
     in av den som aldrig ridit och kannas ratt for den som gjort det. */
  "touch.driv": { sv: "DRIV", en: "GO" },
  "touch.broms": { sv: "BROMS", en: "SLOW" },
  "touch.hopp": { sv: "HOPP", en: "JUMP" },
  "touch.blickytan": { sv: "Dra på högra halvan", en: "Drag on the right half" },
  "stall.din_hast": { sv: "DIN HÄST", en: "YOUR HORSE" },
  "stall.idag_rider_du": { sv: "Idag rider du %s.", en: "Today you ride %s." },
  "led.stangd_boxdorr": { sv: "Boxdörren är stängd — öppna den först, så kan hästen gå ut", en: "The stall door is shut — open it first so your horse can walk out" },
  /* ── P3: webbens ridpanel och reglage (docs/P3-RIDING-PANEL-LESSON-MENU-CONTRACT.md § 3) ──
     Webben rider med de fyra hjälperna (src/riding/hjalper.js) — den
     deklarerade plattformsskillnaden — så kärnraderna 1–2 säger vad
     tangenten FAKTISKT gör: W ökar skänkeln, S tar bort den och tygeln
     (Mellanslag) ber om en lägre gångart (svar.js: tygel eller parad ned,
     en ny skänkelimpuls upp). Roblox läser nycklarna via exporten men
     använder dem inte — dess gångarter stegas med W/S. */
  "hjalp.webb.driv": { sv: "Ett steg upp i gångarterna", en: "One step up the gaits" },
  "hjalp.webb.bromsa": { sv: "Ett steg ned i gångarterna", en: "One step down the gaits" },
  "hjalp.avancerat": { sv: "Avancerat", en: "Advanced" },
  /* #273 S2 (T2): en handling per fas. Knappen, EN kort rad, kvittensen. */
  "handling.halsa": { sv: "Hälsa", en: "Say hello" },
  "handling.halsa_text": { sv: "Hästen ska se och höra dig innan du rör vid hästen.", en: "Let your horse see and hear you before any touch." },
  "handling.halsa_klar": { sv: "Nu vet hästen att du är där.", en: "Now your horse knows you are there." },
  "handling.kolla": { sv: "Kolla hästen", en: "Check your horse over" },
  "handling.kolla_text": { sv: "Se efter att hästen mår bra innan ni börjar.", en: "Make sure your horse is well before you start." },
  "handling.kolla_klar": { sv: "Allt ser bra ut.", en: "Everything looks fine." },
  "handling.rykta": { sv: "Rykta", en: "Groom" },
  "handling.rykta_text": { sv: "Borsta hästen ren innan sadeln läggs på.", en: "Brush your horse clean before the saddle goes on." },
  "handling.kratsa": { sv: "Kratsa hovarna", en: "Pick out the hooves" },
  "handling.kratsa_text": { sv: "Lyft och rensa alla fyra hovarna.", en: "Lift and clean all four hooves." },
  "handling.sadla": { sv: "Sadla", en: "Saddle up" },
  "handling.sadla_text": { sv: "Underlägg och sadel på, sedan gjorden.", en: "Numnah and saddle on, then the girth." },
  "handling.transa": { sv: "Tränsa", en: "Put the bridle on" },
  "handling.transa_text": { sv: "Tränset kommer sist.", en: "The bridle goes on last." },
  "handling.kunskap": { sv: "Så gör man", en: "How it is done" },
  /* #273 S3 (T1): eftervården är ett val. Stallet — passet räknas, ingen
     straffavgift. Själv — frivilligt, med en liten positiv effekt. */
  "spel.dagens_hast": { sv: "Du rider %s. Följ pilen till boxen.", en: "You are riding %s. Follow the arrow to the box." },
  "eftervard.val_text": { sv: "Bra ridet. Vill du ta hand om hästen själv, eller ska stallet göra det?", en: "Well ridden. Do you want to look after your horse yourself, or shall the stable do it?" },
  "eftervard.stallet_text": { sv: "Bra ridet. Stallet tar hand om hästen.", en: "Well ridden. The stable looks after your horse." },
  "pass.stallet_gor_det": { sv: "Stallet tar hand om hästen", en: "The stable looks after your horse" },
  "eftervard.stallet": { sv: "Stallet tar hand om hästen", en: "The stable looks after your horse" },
  "eftervard.stallet_resten": { sv: "Stallet tar hand om resten", en: "The stable does the rest" },
  "eftervard.sjalv": { sv: "Ta hand om hästen själv", en: "Look after my horse myself" },
  "eftervard.stallet_klar": { sv: "Stallet tar hand om hästen. Passet är klart.", en: "The stable looks after your horse. The session is done." },
  "eftervard.egen_klar": { sv: "Du tog hand om hästen själv. Det märker hästen.", en: "You looked after your horse yourself. Your horse notices." },
  "eftervard.sadla_av": { sv: "Ta av sadeln", en: "Take the saddle off" },
  "eftervard.sadla_av_text": { sv: "Lossa gjorden och lyft av sadeln.", en: "Loosen the girth and lift the saddle off." },
  "eftervard.transa_av": { sv: "Ta av tränset", en: "Take the bridle off" },
  "eftervard.transa_av_text": { sv: "Ta av tränset lugnt.", en: "Take the bridle off gently." },
  "eftervard.ta_hand": { sv: "Vatten och hö", en: "Water and hay" },
  "eftervard.ta_hand_text": { sv: "Känn över benen och ge hästen vatten och hö.", en: "Feel the legs over and give your horse water and hay." },
  "hjalp.webb.sits": { sv: "Sits lätt / djup", en: "Seat light / deep" },
  "hjalp.webb.lattridning": { sv: "Lättridning / nedsittning", en: "Rising / sitting trot" },
  "hjalp.webb.diagonal": { sv: "Byt diagonal", en: "Change diagonal" },
  "hjalp.webb.spo": { sv: "Spö", en: "Whip" },
  "hjalp.webb.vy": { sv: "Byt vy", en: "Change view" },
  "hjalp.webb.mellanslag": { sv: "Mellanslag", en: "Space" },
  "hjalp.webb.spak_fram": { sv: "Spaken fram", en: "Stick forward" },
  "hjalp.webb.spak_bak_tygel": { sv: "Spaken bak + TYGEL", en: "Stick back + REIN" },
  "hjalp.webb.m_skankel": { sv: "Skänkel", en: "Leg" },
  "hjalp.webb.m_tygel": { sv: "Tygel", en: "Rein" },
  "hjalp.webb.m_sits": { sv: "Sits", en: "Seat" },
  /* Webbens pekknappar (src/mobil.js). */
  "touch.webb.tygel": { sv: "TYGEL", en: "REIN" },
  "touch.webb.halvhalt": { sv: "HALVHALT", en: "HALF-HALT" },
  "touch.webb.latt_djup": { sv: "LÄTT / DJUP", en: "LIGHT / DEEP" },
  "touch.webb.latt": { sv: "LÄTT", en: "LIGHT" },
  "touch.webb.djup": { sv: "DJUP", en: "DEEP" },
  "touch.webb.lattr": { sv: "LÄTTR.", en: "RISING" },
  "touch.webb.diag": { sv: "DIAG", en: "DIAGONAL" },
  "touch.webb.vy": { sv: "VY", en: "VIEW" },
  "touch.webb.nasta": { sv: "NÄSTA", en: "NEXT" },
  "touch.webb.bok": { sv: "BOK", en: "BOOK" },
  "touch.webb.ljud": { sv: "LJUD", en: "SOUND" },
  "touch.webb.jogga": { sv: "JOGGA", en: "JOG" },
  "touch.webb.anvand": { sv: "ANVÄND", en: "USE" },
  /* Vyväxlaren (Kimi Q4). */
  "vy.karta": { sv: "Karta", en: "Map" },
  "vy.bakom_dig": { sv: "Bakom dig", en: "Behind you" },
  "vy.bana": { sv: "Bana", en: "Arena" },
  "vy.sidovy": { sv: "Sidovy", en: "Side view" },
  /* Kameravalet under ritten (#399): etiketten säger vilken vy som visas. */
  "vy.sadel": { sv: "Sadelvy", en: "Saddle view" },
  "vy.folj": { sv: "Följvy", en: "Follow view" },
  "hjalp.kameraknapp": { sv: "Knappen med vyns namn", en: "The button with the view's name" },
  "hjalp.kamera": { sv: "Byt kameravy (sadel, följ, sida)", en: "Change camera (saddle, follow, side)" },
  "hjalp.webb.mus_hoger": { sv: "Höger musknapp + dra", en: "Right mouse + drag" },
  /* Återspelningen (src/replayvy.js, src/riding/ridanalys.js) — P3 § 1.6. */
  "replay.din_ritt": { sv: "Din ritt", en: "Your ride" },
  "replay.se_igen": { sv: "Se ritten igen", en: "Watch the ride again" },
  "replay.canvas": { sv: "Din ridna väg, uppspelad", en: "Your ridden path, played back" },
  "replay.spela": { sv: "Spela", en: "Play" },
  "replay.pausa": { sv: "Pausa", en: "Pause" },
  "replay.halv_fart": { sv: "Halv fart", en: "Half speed" },
  "replay.normal_fart": { sv: "Normal fart", en: "Normal speed" },
  "replay.dolj_forra": { sv: "Dölj förra försöket", en: "Hide the previous attempt" },
  "replay.visa_forra": { sv: "Visa förra försöket", en: "Show the previous attempt" },
  "replay.spola": { sv: "Spola i uppspelningen", en: "Scrub through the playback" },
  "replay.matte": { sv: "Det här mätte vi", en: "What we measured" },
  "replay.streckad": { sv: "Streckad linje är ditt förra försök.", en: "The dashed line is your previous attempt." },
  "replay.mindre_rorelse": { sv: "Uppspelningen startar inte av sig själv eftersom du bett om mindre rörelse.",
    en: "The playback does not start by itself because you asked for reduced motion." },
  "replay.voltens_radie": { sv: "Voltens radie", en: "Circle radius" },
  "replay.ovningens_mal": { sv: "Övningens mål", en: "Exercise target" },
  "replay.spridning": { sv: "Formens spridning", en: "Spread of the shape" },
  "replay.stracka": { sv: "Ridd sträcka", en: "Distance ridden" },
  "replay.varv": { sv: "Varv", en: "Laps" },
  "replay.radie_forra": { sv: "Radie mot förra försöket", en: "Radius against the previous attempt" },
  "replay.ej_volt": { sv: "Den här ritten gick inte att mäta som en volt", en: "This ride could not be measured as a circle" },
  "replay.ingen_overgang": { sv: "Ingen gångartsändring finns i den här inspelningen", en: "There is no change of gait in this recording" },
  "replay.overgang": { sv: "Övergång", en: "Transition" },
  "replay.skedde_efter": { sv: "Skedde efter", en: "Happened after" },
  "replay.fart_fore_efter": { sv: "Fart före → efter", en: "Speed before → after" },
  "replay.byten_totalt": { sv: "Gångartsbyten totalt", en: "Gait changes in total" },
  "replay.skal.fa_punkter": { sv: "för få punkter", en: "too few points" },
  "replay.skal.rak": { sv: "ingen cirkel går att anpassa — vägen är rak", en: "no circle fits — the path is straight" },
  "replay.skal.ingen_andring": { sv: "ingen gångartsändring", en: "no change of gait" },
  /* Roblox-panelens statusrad (ReplayController, #467). Den ritar förra
     försöket som gula punkter; webben har en streckad linje (ovan). */
  "replay.forsta_forsoket": { sv: "Första försöket — inget tidigare att jämföra med.", en: "First attempt — nothing earlier to compare with." },
  "replay.forra_i_gult": { sv: "Förra försöket ligger bakom i gult.", en: "The previous attempt is behind, in yellow." },
  "replay.forra_i_gult_aldre": { sv: "Förra försöket ligger bakom i gult. Det reds på en äldre version av övningen.",
    en: "The previous attempt is behind, in yellow. It was ridden on an older version of the exercise." },
  "replay.ord_radie": { sv: "Din volt blev %s m i radie", en: "Your circle had a radius of %s m" },
  "replay.ord_storre": { sv: "— större än de %s m övningen ber om", en: "— larger than the %s m the exercise asks for" },
  "replay.ord_mindre": { sv: "— mindre än de %s m övningen ber om", en: "— smaller than the %s m the exercise asks for" },
  "replay.ord_nara": { sv: "— nära de %s m övningen ber om", en: "— close to the %s m the exercise asks for" },
  "replay.ord_form": { sv: "Formen höll sig inom %s m från cirkeln.", en: "The shape stayed within %s m of the circle." },
  /* Vägen till hästen efter hästkortet (#378). En funktion, hastAnvisning,
     läser var hästen faktiskt står; texten följer spelarens språk. */
  "anvisning.hasten": { sv: "hästen", en: "the horse" },
  "anvisning.box_vart": { sv: "Gå till %s i boxen", en: "Go to %s in the stall" },
  "anvisning.box_hur": { sv: "Följ namnskylten på boxdörren.", en: "Follow the name plate on the stall door." },
  "anvisning.box_kort": { sv: "Gå till %s i stallet", en: "Go to %s in the stable" },
  "anvisning.leds_vart": { sv: "Led %s till boxen", en: "Lead %s to the stall" },
  "anvisning.leds_hur": { sv: "In genom stalldörren och fram till boxen.", en: "In through the stable door and up to the stall." },
  "anvisning.leds_kort": { sv: "Led %s", en: "Lead %s" },
  "anvisning.hage_vart": { sv: "Hämta %s i hagen", en: "Fetch %s from the paddock" },
  "anvisning.hage_hur": { sv: "Grinden sitter på hagens västra sida, öster om stallet.", en: "The gate is on the west side of the paddock, east of the stable." },
  "anvisning.hage_kort": { sv: "Hämta %s i hagen", en: "Fetch %s from the paddock" },
  "anvisning.star_i_box": { sv: "%s står i sin box inne i stallet%s. %s", en: "%s is in the stall inside the stable%s. %s" },
  "anvisning.tacke_box": { sv: " — täcket hänger på boxdörren", en: " — the rug is hanging on the stall door" },
  "anvisning.gar_i_hagen": { sv: "%s går i hagen öster om stallet%s. Ta grimman och hämta %s.", en: "%s is out in the paddock east of the stable%s. Take the halter and fetch %s." },
  "anvisning.tacke_hage": { sv: " — med täcke i det här vädret", en: " — wearing a rug in this weather" },
  "anvisning.din_i_dag": { sv: "%s är din i dag. %s", en: "%s is yours today. %s" },
  /* Hästbytesmenyn hos ridläraren (src/sysslor.js) och promptraden till
     den (src/world.js), #383. Svenskan är den gamla texten. */
  "hastbyte.lbl": { sv: "Ridläraren · stallgången", en: "Riding instructor · stable aisle" },
  "hastbyte.titel": { sv: "Byt häst", en: "Change horse" },
  "hastbyte.har": { sv: "Du har %s i dag. Byter du gör stallet den nya hästen redo i stället.", en: "You have %s today. If you change, the stable gets the new horse ready instead." },
  "hastbyte.valj": { sv: "Välj hästen du ska rida i dag.", en: "Choose the horse you'll ride today." },
  "hastbyte.ponny": { sv: "ponny", en: "pony" },
  "hastbyte.hast": { sv: "häst", en: "horse" },
  "hastbyte.din": { sv: " · din i dag", en: " · yours today" },
  "hastbyte.behall": { sv: "Behåll %s", en: "Keep %s" },
  "hastbyte.prompt": { sv: "Byt häst hos ridläraren (du har %s)", en: "Change horse with the riding instructor (you have %s)" },
  "hastbyte.prata": { sv: "Prata med ridläraren", en: "Talk to the riding instructor" },

  /* ── Whiteboarden: dagens schema (#385) ────────────────────────────── */
  "schema.lbl": { sv: "Whiteboarden i servicedelen · dagens schema", en: "The whiteboard in the service area · today's schedule" },
  "schema.sol": { sv: "Sol", en: "Sun" },
  "schema.mulet": { sv: "Mulet", en: "Overcast" },
  "schema.regn": { sv: "Regn", en: "Rain" },
  "schema.tacke": { sv: " — hästarna går med täcke", en: " — the horses are wearing rugs" },
  "schema.din_hast": { sv: "Din häst i dag:", en: "Your horse today:" },
  "schema.galler": { sv: "Schemat gäller tills lektionen börjar — ridläraren bockar av resten.", en: "The schedule holds until the lesson starts — the riding instructor ticks off the rest." },
  "schema.rad_hast": { sv: "Din häst i dag — stallet gör hästen redo", en: "Your horse today — the stable gets the horse ready" },
  "schema.rad_rida": { sv: "Rida nu — hästen står i ridhuset", en: "Ride now — the horse is waiting in the indoor arena" },
  "schema.rad_lektion": { sv: "Lektion — sitt upp vid sargporten i ridhuset", en: "Lesson — mount at the arena gate in the indoor arena" },
  "schema.gar_ej": { sv: "Går ej i dag", en: "Not working today" },
  "schema.hovslagare": { sv: "skos om — hovslagaren är här", en: "being reshod — the farrier is here" },
  "schema.veterinar": { sv: "veterinärbesök — vaccination och tandkoll", en: "vet visit — vaccination and dental check" },
  "schema.skada": { sv: "vila — %s (%d pass kvar)", en: "resting — %s (sessions left: %d)" },
  "schema.tillbaka": { sv: "Tillbaka till stallet", en: "Back to the stable" },

  /* ── Huvudmenyn på webben. Svenskan är menyns gamla text ordagrant.
       Spelets namn «Ridskolan» är ett egennamn och översätts inte. ── */
  "meny.intro_forsta": { sv: "Styr, driv på och bromsa — mer behöver du inte för att rida. Ridläraren visar dig resten.", en: "Steer, ride forward and slow down — that's all you need to ride. The instructor will show you the rest." },
  "meny.intro": { sv: "Styr, driv på och bromsa. Hästen svarar på dig.", en: "Steer, ride forward and slow down. The horse responds to you." },
  "meny.rid_nu": { sv: "Rid nu", en: "Ride now" },
  "meny.till_stallet": { sv: "Till stallet", en: "To the stable" },
  "meny.utforska": { sv: "Gå runt på UBRF", en: "Walk around UBRF" },
  "meny.tavling": { sv: "Tävlingsdag", en: "Competition day" },
  "meny.bok": { sv: "Träningsboken", en: "The training book" },
  "meny.dagens": { sv: "Dagens lektion: %s", en: "Today's lesson: %s" },
  "meny.sadlat": { sv: " · ridläraren har sadlat åt dig idag", en: " · the instructor has saddled up for you today" },
  /* Profilrutan i menyn (src/ryttare.js profilHTML). Svenskan är rutans
     gamla text ordagrant; engelskan skriver talen så att 1 också blir rätt. */
  "profil.rad": { sv: " · %d pass · uppflyttning %d/%d · hästar du känner: %d", en: " · sessions: %d · moving up %d/%d · horses you know: %d" },
  "profil.forsta": { sv: "Första passet väntar.", en: "Your first session awaits." },
  "profil.senast_fel": { sv: "Senast: %s — %s fel", en: "Last ride: %s — faults: %s" },
  "profil.senast_utesluten": { sv: "Senast: %s — uteslutning", en: "Last ride: %s — eliminated" },
  "profil.snitt": { sv: ", snitt %s", en: ", average %s" },
  "profil.nollstall": { sv: "Nollställ ryttaren", en: "Reset rider" },
  "profil.saker": { sv: "Säker? Allt raderas", en: "Sure? Everything is erased" },
  /* Tävlingsvalet från menyn (src/tavling.js visaTavlingsval). Klassernas
     namn står under tavklass.* nedan. */
  "tavval.lbl": { sv: "Klubbtävling · anmälan i sekretariatet", en: "Club show · entries at the show office" },
  "tavval.rubrik": { sv: "Tävlingsdag på UBRF", en: "Competition day at UBRF" },
  "tavval.intro": { sv: "Du rider den häst ridläraren ger dig. Stallet gör hästen redo åt dig, precis som en vanlig dag. Domarna bedömer ritten.", en: "You ride the horse the instructor gives you. The stable gets it ready for you, just like on a normal day. The judges score the ride." },
  "tavval.hopp_rubrik": { sv: "Påskhoppet — bedömning A, i ridhuset", en: "The Easter jumping show — judging A, in the indoor arena" },
  "tavval.hopp_last": { sv: "Rids av hoppgruppen. Du rider i %s — vägen dit går genom lektionerna.", en: "Ridden by the jumping group. You ride in %s — the way there is through the lessons." },
  "tavval.dress_rubrik": { sv: "Dressyr LC — i ridhuset", en: "Dressage LC — in the indoor arena" },
  "tavval.dress_start": { sv: "Starta i Dressyr LC", en: "Enter Dressage LC" },
  "tavval.dress_last": { sv: "Öppen från grupp 3. Programmet kräver säkra fattningar.", en: "Open from group 3. The test requires clean canter departs." },
  "tavval.tillbaka": { sv: "Tillbaka", en: "Back" },
  /* Tävlingsklassernas namn (src/tavling.js TAVLINGSKLASSER, #412).
     Svenskan är klassens namn ordagrant. Det sparade resultatet i
     rosettväggen står som det sparades; tävlingsritten visar klassen med
     det här namnet (#416). */
  "tavklass.1": { sv: "Klass 1 · 0,60 m", en: "Class 1 · 0.60 m" },
  "tavklass.2": { sv: "Klass 2 · 0,75 m", en: "Class 2 · 0.75 m" },
  "tavklass.3": { sv: "Klass 3 · 0,85 m", en: "Class 3 · 0.85 m" },
  /* Sekretariatet: startordningen före ritten (src/tavling.js
     visaSekretariat, #414). Tävlingarnas egna namn (Påskhoppet, Dressyr LC)
     står som på resultatskärmen; ryttarnas och hästarnas namn översätts inte.
     Fel-plats-raden när man sitter upp utanför ridhuset hör till samma steg. */
  "tavsek.lbl": { sv: "Sekretariatet · %s", en: "Show office · %s" },
  "tavsek.dressyr": { sv: "Dressyr LC · ridhuset", en: "Dressyr LC · the indoor arena" },
  "tavsek.rubrik": { sv: "Startordning", en: "Start order" },
  "tavsek.nr": { sv: "Nr", en: "No." },
  "tavsek.ryttare": { sv: "Ryttare", en: "Rider" },
  "tavsek.hast": { sv: "Häst", en: "Horse" },
  "tavsek.hopp_text": { sv: "Publiken har satt sig på läktaren och sorlet lägger sig när klockan ringer. Banan får besiktigas till fots — sedan är framridningen din.", en: "The audience has taken their seats in the stands, and the murmur dies down when the bell rings. You may walk the course on foot — then the warm-up is yours." },
  "tavsek.dressyr_text": { sv: "Domaren sitter i kuren vid C. När klockan ringer har du en minut på dig att komma in på medellinjen.", en: "The judge sits in the box at C. When the bell rings, you have one minute to come in on the centre line." },
  "tavsek.till_start": { sv: "Framridning — till start", en: "Warm-up — to the start" },
  "tavsek.plats_hopp": { sv: "Tävlingsdag — Påskhoppet rids i ridhuset. Gå dit och sitt upp på %s.", en: "Competition day — Påskhoppet is ridden in the indoor arena. Go there and mount %s." },
  "tavsek.plats_dressyr": { sv: "Tävlingsdag — dressyren rids i ridhuset. Gå dit och sitt upp på %s.", en: "Competition day — the dressage test is ridden in the indoor arena. Go there and mount %s." },
  /* Tävlingsritten: momenten under framridningen, hoppbanan och
     dressyrprogrammet, och startbeskedet (src/tavling.js
     byggTavlingsprogram, src/game.js startaLektion, #416). Hoppbanans
     moment heter klassen (tavklass.*). Påskhoppet och Dressyr LC är
     UBRF:s egna namn. */
  "tavprog.skritt_namn": { sv: "Framridning i skritt", en: "Warm-up in walk" },
  "tavprog.skritt_text": { sv: "Skritta fram hästen på framridningen. Andas — det är samma ridning som hemma.", en: "Walk your horse on in the warm-up arena. Breathe — it's the same riding as at home." },
  "tavprog.framridning_namn": { sv: "Framridning i trav och galopp", en: "Warm-up in trot and canter" },
  "tavprog.framridning_text": { sv: "Trav och galopp på storvolt. Känn av dagsformen innan klockan ringer.", en: "Trot and canter on a large circle. Get a feel for today's form before the bell rings." },
  "tavprog.bana_text": { sv: "Din tur. Sex hinder på %d cm — rid vägen, inte hindret. Publiken sköter sig själv.", en: "Your turn. Six fences at %d cm — ride the line, not the fence. The audience will look after itself." },
  "tavprog.halsning_namn": { sv: "Halt och hälsning på medellinjen", en: "Halt and salute on the centre line" },
  "tavprog.halsning_text": { sv: "In vid A i skritt, halt vid X. Hälsa på domaren — ta god tid på dig.", en: "Enter at A in walk, halt at X. Salute the judge — take your time." },
  "tavprog.storvolt_namn": { sv: "Trav, stora volten", en: "Trot, large circle" },
  "tavprog.storvolt_text": { sv: "Arbetstrav på stora volten. Rund volt, jämn takt — det är det domaren tittar på.", en: "Working trot on the large circle. A round circle and an even rhythm — that's what the judge is watching." },
  "tavprog.serpentin_namn": { sv: "Serpentin genom banan", en: "Serpentine through the arena" },
  "tavprog.serpentin_text": { sv: "Serpentin, tre bågar. Byt böjning över medellinjen och behåll takten.", en: "Serpentine, three loops. Change the bend over the centre line and keep the rhythm." },
  "tavprog.friskritt_namn": { sv: "Fri skritt på lång tygel", en: "Free walk on a long rein" },
  "tavprog.friskritt_text": { sv: "Fri skritt över diagonalen. Ge tygeln — sträcker hästen sig framåt-nedåt är poängen din.", en: "Free walk across the diagonal. Give the rein — if your horse stretches forward and down, the marks are yours." },
  "tavprog.galoppfattning_namn": { sv: "Galoppfattning och storvolt", en: "Canter transition and large circle" },
  "tavprog.galoppfattning_text": { sv: "Fatta galopp i hörnet och rid storvolt. Ren fattning väger tyngst.", en: "Pick up canter in the corner and ride a large circle. A clean transition counts the most." },
  "tavprog.halsning2_namn": { sv: "Avslutande halt och hälsning", en: "Final halt and salute" },
  "tavprog.halsning2_text": { sv: "Åter på medellinjen, halt och hälsning. Programmet är slut — klappa om hästen.", en: "Back on the centre line, halt and salute. The test is over — give your horse a pat." },
  "tavprog.start_hopp": { sv: "Framridning. Sedan är det din tur i %s — publiken sitter på läktaren.", en: "Warm-up. Then it's your turn in %s — the audience is in the stands." },
  "tavprog.start_dressyr": { sv: "Domaren sitter i kuren vid C. In på medellinjen när klockan ringer.", en: "The judge sits in the box at C. Come in on the centre line when the bell rings." },
  /* Kontopanelen i menyn (src/synk.js, #410). Fel som servern själv
     skickar visas som de kommer. */
  "konto.pa_rubrik": { sv: "Molnet är på.", en: "Cloud saving is on." },
  "konto.pa_text": { sv: "Inloggad som %s. Framstegen följer med till mobilen och tillbaka.", en: "Logged in as %s. Your progress follows you to your phone and back." },
  "konto.hamta": { sv: "Hämta senaste", en: "Fetch latest" },
  "konto.logga_ut": { sv: "Logga ut", en: "Log out" },
  "konto.skapa_rubrik": { sv: "Skapa ett konto", en: "Create an account" },
  "konto.logga_in": { sv: "Logga in", en: "Log in" },
  "konto.frivilligt": { sv: "— frivilligt. Med konto följer framstegen med mellan datorn och mobilen. Utan konto sparas allt i den här webbläsaren, precis som förut.", en: "— optional. With an account your progress follows you between computer and phone. Without one, everything is saved in this browser, just as before." },
  "konto.ph_namn": { sv: "Ditt namn", en: "Your name" },
  "konto.ph_epost": { sv: "E-post", en: "Email" },
  "konto.ph_losen_ny": { sv: "Lösenord (minst 6 tecken)", en: "Password (at least 6 characters)" },
  "konto.ph_losen": { sv: "Lösenord", en: "Password" },
  "konto.skapa": { sv: "Skapa konto", en: "Create account" },
  "konto.har_konto": { sv: "Jag har redan ett konto", en: "I already have an account" },
  "konto.nytt_i_stallet": { sv: "Skapa ett nytt konto i stället", en: "Create a new account instead" },
  "konto.g_namn": { sv: "Skriv ditt namn först.", en: "Enter your name first." },
  "konto.g_epost": { sv: "Skriv din e-postadress.", en: "Enter your email address." },
  "konto.g_epost_form": { sv: "Det där ser inte ut som en e-postadress.", en: "That doesn't look like an email address." },
  "konto.g_losen": { sv: "Skriv ett lösenord.", en: "Enter a password." },
  "konto.g_losen_kort": { sv: "Lösenordet behöver vara minst sex tecken.", en: "The password needs to be at least six characters." },
  "konto.skapar": { sv: "Skapar ryttaren…", en: "Creating your rider…" },
  "konto.kunde_inte": { sv: "Kunde inte skapa kontot.", en: "Couldn't create the account." },
  "konto.bekrafta": { sv: "Kontot är skapat. Bekräfta e-posten och logga sedan in.", en: "The account is created. Confirm your email, then log in." },
  "konto.inloggad_som": { sv: "Inloggad som %s.", en: "Logged in as %s." },
  "konto.loggar_in": { sv: "Loggar in…", en: "Logging in…" },
  "konto.fel_inlogg": { sv: "Fel e-post eller lösenord.", en: "Wrong email or password." },
  "konto.ingen_kontakt": { sv: "Ingen kontakt med servern.", en: "No contact with the server." },
  "konto.utloggad": { sv: "Utloggad. Framstegen ligger kvar i den här webbläsaren.", en: "Logged out. Your progress stays in this browser." },
  "konto.sparat": { sv: "Sparat i molnet.", en: "Saved to the cloud." },
  "konto.kunde_inte_spara": { sv: "Kunde inte spara — framstegen ligger kvar lokalt.", en: "Couldn't save — your progress stays on this device." },
  "konto.enhet_nyast": { sv: "Den här enheten var nyast — molnet uppdaterat.", en: "This device was newest — the cloud is updated." },
  "konto.hamtat": { sv: "Hämtat från molnet.", en: "Fetched from the cloud." },
  "konto.ingen_kontakt_lokalt": { sv: "Ingen kontakt — spelar vidare lokalt.", en: "No contact — playing on locally." },

  /* ── Profilraden i menyn (#387) ────────────────────────────────────── */
  "jagpanel.inga": { sv: "inga egenskaper valda", en: "no traits chosen" },
  "jagpanel.kvar": { sv: " · %d kvar att välja", en: " · %d left to choose" },
  "jagpanel.andra": { sv: "Ändra ryttare", en: "Edit rider" },

  /* ── Gruppernas namn (#389). Svenskan är GRUPPNAMN i ryttare.js ordagrant;
       ridskolans grupper heter så på UBRF. ───────────────────────────── */
  "grupp.ledlektion": { sv: "Ledlektion", en: "Lead-rein lesson" },
  "grupp.knatte": { sv: "Knattegruppen", en: "Tots group" },
  "grupp.minior": { sv: "Miniorgruppen", en: "Minis group" },
  "grupp.grupp1": { sv: "Grupp 1", en: "Group 1" },
  "grupp.grupp2": { sv: "Grupp 2", en: "Group 2" },
  "grupp.grupp3": { sv: "Grupp 3", en: "Group 3" },
  "grupp.grupp4": { sv: "Grupp 4", en: "Group 4" },
  "grupp.grupp5": { sv: "Grupp 5", en: "Group 5" },
  "grupp.hoppgrupp": { sv: "Hoppgruppen", en: "Jumping group" },

  /* ── Lektionsraden under ridpasset (#391). Svenskan är den gamla texten. */
  "momentrad.moment": { sv: "Moment %d av %d · %s", en: "Exercise %d of %d · %s" },
  "momentrad.stor": { sv: " · stora banan", en: " · large arena" },
  "momentrad.utebana": { sv: " · uteridbanan", en: " · outdoor arena" },
  "momentrad.stig": { sv: " · skogsstigen", en: " · forest trail" },
  "momentrad.tema": { sv: " · tema: %s", en: " · theme: %s" },
  /* Hänvisningen efter momentets text, i lektioner och tävlingsritt (#416). */
  "momentrad.traningsbok": { sv: " · T öppnar övningen i träningsboken.", en: " · T opens the exercise in the training book." },
  /* Målraden under momentets stapel, i lektioner och tävlingsritt
     (src/framsteg.js momentMalText, #418). Talen kommer färdiga med
     språkets decimaltecken; tempodelen sätts in i raden eller utelämnas. */
  "momentmal.rad": { sv: "Håll inverkan över %s%s i %d s", en: "Keep your influence above %s%s for %d s" },
  "momentmal.tempo": { sv: " och tempot mellan %s och %s m/s", en: " and the tempo between %s and %s m/s" },
  /* Lektionens moment (#426). Svenskan är OVNINGAR:s namn och första
     utförandepunkt ordagrant (src/ovningar.js), och de fasta momentens
     gamla text. Lektionen bär svenskan — larare.js matchar på namnet —
     och momentVisning() översätter först när momentet visas. */
  "lekmoment.skritt.namn": { sv: "Skritt på lång tygel", en: "Walk on a long rein" },
  "lekmoment.skritt.text": { sv: "Skritta ett varv på fyrkanten och låt hästen titta sig omkring.", en: "Walk one lap of the track and let the horse look around." },
  "lekmoment.skritt_stig.namn": { sv: "Skritt ut på stigen", en: "Walk out on the trail" },
  "lekmoment.skritt_stig.text": { sv: "Skritta ut på skogsstigen på lång tygel. Låt hästen titta — här ute finns mer att titta på.", en: "Walk out on the forest trail on a long rein. Let the horse look — there is more to look at out here." },
  "lekmoment.skrittrunda.namn": { sv: "Skritta av på lång tygel", en: "Walk to cool down on a long rein" },
  "lekmoment.skrittrunda.text": { sv: "Ge tygeln och låt hästen sträcka sig framåt-nedåt. Lektionen slutar alltid i skritt.", en: "Give the rein and let the horse stretch forward and down. The lesson always ends in walk." },
  "lekmoment.bana.namn": { sv: "Banan", en: "The course" },
  "lekmoment.bana.text": { sv: "Nu hela banan — sex hinder, 60 cm. Rid vägen, inte hindret.", en: "Now the whole course — six fences, 60 cm. Ride the line, not the fence." },
  "lekmoment.langtygel.namn": { sv: "Skritt på lång tygel", en: "Walk on a long rein" },
  "lekmoment.langtygel.text": { sv: "Skritta på fyrkantspåret med tygeln så lång att nosen når framåt–nedåt.", en: "Walk on the track with the rein so long that the nose reaches forward and down." },
  "lekmoment.halt_skritt.namn": { sv: "Övergångar halt–skritt", en: "Transitions halt–walk" },
  "lekmoment.halt_skritt.text": { sv: "Gör halt vid en bestämd punkt — bestäm punkten INNAN.", en: "Halt at a chosen point — choose the point BEFORE." },
  "lekmoment.trav_skritt.namn": { sv: "Övergångar trav–skritt–trav", en: "Transitions trot–walk–trot" },
  "lekmoment.trav_skritt.text": { sv: "Rid trav–skritt vid varje halvt varv, sedan vid varje kortsida.", en: "Ride trot–walk at every half lap, then at every short side." },
  "lekmoment.storvolt.namn": { sv: "Stora volten, 20 m", en: "Large circle, 20 m" },
  "lekmoment.storvolt.text": { sv: "Rid en 20-metersvolt vid A eller C.", en: "Ride a 20-metre circle at A or C." },
  "lekmoment.serpentin.namn": { sv: "Serpentin, tre bågar", en: "Serpentine, three loops" },
  "lekmoment.serpentin.text": { sv: "Börja vid A, rid tre lika stora bågar till C.", en: "Start at A and ride three equal loops to C." },
  "lekmoment.framdelsvandning.namn": { sv: "Framdelsvändning", en: "Turn on the forehand" },
  "lekmoment.framdelsvandning.text": { sv: "Gör halt. Flytta bakdelen steg för steg runt framdelen.", en: "Halt. Move the hindquarters step by step around the forehand." },
  "lekmoment.skankelvikning.namn": { sv: "Skänkelvikning på diagonalen", en: "Leg-yield on the diagonal" },
  "lekmoment.skankelvikning.text": { sv: "Vänd upp på diagonalens linje i skritt.", en: "Turn onto the line of the diagonal in walk." },
  "lekmoment.stromsholm.namn": { sv: "Strömsholmsövningen", en: "The Strömsholm exercise" },
  "lekmoment.stromsholm.text": { sv: "Skänkelvik på diagonalen i skritt.", en: "Leg-yield on the diagonal in walk." },
  "lekmoment.oppna.namn": { sv: "Öppna längs långsidan", en: "Shoulder-in along the long side" },
  "lekmoment.oppna.text": { sv: "Kom ur hörnet med böjning som på en volt.", en: "Come out of the corner with the bend of a circle." },
  "lekmoment.kontrabojning.namn": { sv: "Kontraböjning på spåret", en: "Counter-bend on the track" },
  "lekmoment.kontrabojning.text": { sv: "På fyrkantspåret i skritt: ställ om hästen utåt, behåll vägen.", en: "On the track in walk: flex the horse to the outside and keep the line." },
  "lekmoment.galoppfattning.namn": { sv: "Galoppfattning i hörnet", en: "Canter strike-off in the corner" },
  "lekmoment.galoppfattning.text": { sv: "Rid in i hörnet i arbetstrav med inre böjning.", en: "Ride into the corner in working trot with inside bend." },
  "lekmoment.voltfattning.namn": { sv: "Galoppfattning på tiometersvolt", en: "Canter strike-off on a 10-metre circle" },
  "lekmoment.voltfattning.text": { sv: "Rid en tiometersvolt mitt på långsidan i trav.", en: "Ride a 10-metre circle in the middle of the long side in trot." },
  "lekmoment.galoppserpentin.namn": { sv: "Serpentin med galopp och trav", en: "Serpentine in canter and trot" },
  "lekmoment.galoppserpentin.text": { sv: "Serpentin tre bågar: galopp i första, trav över medellinjen, ny fattning i andra.", en: "Serpentine, three loops: canter in the first, trot over the centre line, new strike-off in the second." },
  "lekmoment.kontragalopp.namn": { sv: "Kontragalopp på stora vägar", en: "Counter-canter on large lines" },
  "lekmoment.kontragalopp.text": { sv: "Fatta vänster galopp, rid en flack bågvändning ut från spåret och tillbaka.", en: "Strike off into left canter, ride a shallow loop off the track and back." },
  "lekmoment.halvhalter.namn": { sv: "Omtag före hörnen", en: "Half-halts before the corners" },
  "lekmoment.halvhalter.text": { sv: "Tre steg före hörnet: sitt upp, slut hästen ett ögonblick, ge efter.", en: "Three strides before the corner: sit tall, close the horse for a moment, then give." },
  "lekmoment.ridvagar.namn": { sv: "Rid vägen — banan utan hinder", en: "Ride the line — the course without fences" },
  "lekmoment.ridvagar.text": { sv: "Gå banan till fots först. Bestäm varje vändpunkt.", en: "Walk the course on foot first. Decide every turning point." },
  /* Rittens mätare (#428): rutorna i hörnen under tävlingsritten och
     stegpassen, och utbildningsskalans namn. Svenskan är Skala.LABEL,
     index.html och game.js ordagrant. Gångartens namn läses ur
     «gangart.*» ovan. */
  "skala.takt": { sv: "Takt", en: "Rhythm" },
  "skala.losgjordhet": { sv: "Lösgjordhet", en: "Suppleness" },
  "skala.kontakt": { sv: "Kontakt", en: "Contact" },
  "skala.schvung": { sv: "Schvung", en: "Impulsion" },
  "skala.rakriktning": { sv: "Rakriktning", en: "Straightness" },
  "skala.samling": { sv: "Samling", en: "Collection" },
  "matare.utbildningsskalan": { sv: "Utbildningsskalan", en: "Training scale" },
  "matare.inverkan": { sv: "Inverkan", en: "Influence" },
  "matare.hjalper": { sv: "Hjälper", en: "Aids" },
  "matare.skankel": { sv: "Skänkel", en: "Leg" },
  "matare.tygel": { sv: "Tygel", en: "Rein" },
  "matare.sits": { sv: "Sits", en: "Seat" },
  "matare.styr": { sv: "Styr", en: "Steer" },
  "matare.gangart": { sv: "Gångart", en: "Gait" },
  "matare.lattridning": { sv: " · lättridning", en: " · rising trot" },
  "matare.nedsittning": { sv: " · nedsittning", en: " · sitting trot" },
  "matare.spand": { sv: "SPÄND", en: "TENSE" },
  "matare.fel_diagonal": { sv: "FEL DIAGONAL (Q)", en: "WRONG DIAGONAL (Q)" },
  "matare.spanning": { sv: "SPÄNNING", en: "TENSION" },
  "matare.hast_slappnar": { sv: "Hästen slappnar av", en: "The horse relaxes" },
  "matare.du_mjukare": { sv: "Du blir mjukare", en: "You get softer" },

  /* ── Skaparrutan: ryttaren du skapar (#393). Svenskan är den gamla texten;
       valens namn är JAGVAL i jag.js ordagrant, per rad och plats. ──── */
  "skapare.valkommen": { sv: "Välkommen till UBRF", en: "Welcome to UBRF" },
  "skapare.din": { sv: "Din ryttare", en: "Your rider" },
  "skapare.vem": { sv: "Vem är du?", en: "Who are you?" },
  "skapare.andra": { sv: "Ändra din ryttare", en: "Edit your rider" },
  "skapare.intro": { sv: "Utseendet är ditt och ändrar ingenting i ridningen. Egenskaperna är <b>tre av %d</b>, och var och en lutar spelet en aning — ingen av dem gör något moment onödigt. Sju kommer ur artikeln <i>7 egenskaper hos en skicklig ryttare</i>, den åttonde ur Ridhandboken.", en: "Your look is yours and changes nothing about the riding. You carry <b>three of %d</b> traits, and each one tilts the game slightly — none of them makes any exercise unnecessary. Seven come from the Swedish article <i>7 egenskaper hos en skicklig ryttare</i> (7 qualities of a skilled rider), the eighth from Ridhandboken (the Swedish riding handbook)." },
  "skapare.namn": { sv: "Ditt namn", en: "Your name" },
  "skapare.namnlos": { sv: "Namnlös ryttare", en: "Unnamed rider" },
  "skapare.utseende": { sv: "Utseende", en: "Appearance" },
  "skapare.egenskaper": { sv: "Egenskaper", en: "Traits" },
  "skapare.hy": { sv: "Hy", en: "Skin" },
  "skapare.har": { sv: "Hårfärg", en: "Hair colour" },
  "skapare.harstil": { sv: "Frisyr", en: "Hairstyle" },
  "skapare.kavaj": { sv: "Kavaj", en: "Jacket" },
  "skapare.byxa": { sv: "Ridbyxor", en: "Breeches" },
  "skapare.hjalm": { sv: "Hjälm", en: "Helmet" },
  "skapare.klubbband": { sv: "Hjälmens gröna band är klubbens och går inte att byta.", en: "The green band on the helmet is the club's colour and can't be changed." },
  "skapare.valj": { sv: "Välj <b>%d</b>. Du kan ändra dem när du vill — de är en lutning, inte ett låst öde.", en: "Choose <b>%d</b>. You can change them whenever you like — they tilt the game a little, they don't lock in your fate." },
  "skapare.klar": { sv: "Så här ser jag ut", en: "That's me" },
  "skapare.spara": { sv: "Spara", en: "Save" },
  "skapare.hoppa": { sv: "Rid direkt — jag fixar det sen", en: "Ride straight away — I'll sort it out later" },
  "skapare.avbryt": { sv: "Avbryt", en: "Cancel" },
  "skapare.konto": { sv: "Inget konto behövs för att spela — allt sparas i den här webbläsaren. Utseende och egenskaper går att ändra när som helst från menyn.", en: "You don't need an account to play — everything is saved in this browser. You can change your look and traits any time from the menu." },
  "skapare.full": { sv: "Du bär redan %d. Ta bort en först.", en: "You already carry %d. Remove one first." },
  "skapare.saknas": { sv: "Välj %d egenskaper innan du börjar.", en: "Choose %d traits before you start." },
  "skapval.hy0": { sv: "ljus", en: "light" },
  "skapval.hy1": { sv: "mellan", en: "medium" },
  "skapval.hy2": { sv: "oliv", en: "olive" },
  "skapval.hy3": { sv: "brun", en: "brown" },
  "skapval.hy4": { sv: "mörk", en: "dark" },
  "skapval.har0": { sv: "ljus", en: "blonde" },
  "skapval.har1": { sv: "ljusbrun", en: "light brown" },
  "skapval.har2": { sv: "brun", en: "brown" },
  "skapval.har3": { sv: "mörk", en: "dark" },
  "skapval.har4": { sv: "röd", en: "red" },
  "skapval.har5": { sv: "grå", en: "grey" },
  "skapval.harstil0": { sv: "hästsvans", en: "ponytail" },
  "skapval.harstil1": { sv: "fläta", en: "plait" },
  "skapval.harstil2": { sv: "kort", en: "short" },
  "skapval.harstil3": { sv: "uppsatt", en: "bun" },
  "skapval.kavaj0": { sv: "marinblå", en: "navy" },
  "skapval.kavaj1": { sv: "mörkgrön", en: "dark green" },
  "skapval.kavaj2": { sv: "vinröd", en: "burgundy" },
  "skapval.kavaj3": { sv: "grå", en: "grey" },
  "skapval.kavaj4": { sv: "svart", en: "black" },
  "skapval.kavaj5": { sv: "ljusblå", en: "light blue" },
  "skapval.byxa0": { sv: "beige", en: "beige" },
  "skapval.byxa1": { sv: "vit", en: "white" },
  "skapval.byxa2": { sv: "grå", en: "grey" },
  "skapval.byxa3": { sv: "mörkblå", en: "dark blue" },
  "skapval.byxa4": { sv: "svart", en: "black" },
  "skapval.hjalm0": { sv: "svart", en: "black" },
  "skapval.hjalm1": { sv: "marinblå", en: "navy" },
  "skapval.hjalm2": { sv: "mörkgrön", en: "dark green" },
  "skapval.hjalm3": { sv: "vinröd", en: "burgundy" },

  /* ── Ryttaregenskaperna (#395). Svenskan är EGENSKAP i jag.js ordagrant;
       källornas titlar översätts inte och ligger kvar där. ──────────── */
  "egenskap.balans_namn": { sv: "Balans och kärnstyrka", en: "Balance and core strength" },
  "egenskap.balans_kort": { sv: "Grunden i sadeln", en: "The foundation in the saddle" },
  "egenskap.balans_effekt": { sv: "Hästen glider mindre ifrån dig, och du hittar tillbaka snabbare efter ett ryck.", en: "The horse drifts away from you less, and you recover faster after a jolt." },
  "egenskap.balans_varfor": { sv: "Allt du gör i sadeln börjar i kärnan. Är du obalanserad känner hästen det omedelbart och kompenserar för dina viktförskjutningar — det påverkar hästens rörelser och kan göra ont över tid.", en: "Everything you do in the saddle starts in your core. If you are unbalanced the horse feels it at once and compensates for your shifts in weight — it affects the horse's movement and can hurt over time." },
  "egenskap.oberoende_namn": { sv: "Oberoende sits", en: "Independent seat" },
  "egenskap.oberoende_kort": { sv: "Hand, ben och sits var för sig", en: "Hands, legs and seat each on their own" },
  "egenskap.oberoende_effekt": { sv: "Hästen blir mindre spänd av dig. Du tynger inte hästen framåt.", en: "The horse gets less tense because of you. You don't weigh the horse down at the front." },
  "egenskap.oberoende_varfor": { sv: "En stark kärna ger en oberoende sits: händer, ben och sits kan arbeta separat utan att du tappar balansen. Utan den ger varje benrörelse också ett handutslag, och hästen får två besked när du menade ett.", en: "A strong core gives you an independent seat: hands, legs and seat can work separately without you losing your balance. Without it every leg aid also jerks your hand, and the horse gets two messages when you meant one." },
  "egenskap.timing_namn": { sv: "Timing", en: "Timing" },
  "egenskap.timing_kort": { sv: "Rätt ögonblick, inte rätt kraft", en: "The right moment, not the right force" },
  "egenskap.timing_effekt": { sv: "Halvhalten får ett bredare tidsfönster och gesten får vara mindre.", en: "The half-halt gets a wider window of time, and the gesture can be smaller." },
  "egenskap.timing_varfor": { sv: "Hästar lever i nuet. Ber du om en galoppövergång precis när yttre bakbenet är på väg att ta steget talar du deras språk; dålig timing skapar förvirring, för hästen står inte rätt för att göra det du ber om.", en: "Horses live in the moment. If you ask for a canter transition just as the outside hind leg is about to step, you are speaking their language; bad timing creates confusion, because the horse isn't positioned to do what you ask." },
  "egenskap.sjalvfortroende_namn": { sv: "Självförtroende", en: "Self-confidence" },
  "egenskap.sjalvfortroende_kort": { sv: "Utan vårdslöshet", en: "Without recklessness" },
  "egenskap.sjalvfortroende_effekt": { sv: "Hästens spänning sjunker undan fortare när något skrämt hästen.", en: "The horse's tension fades faster after a fright." },
  "egenskap.sjalvfortroende_varfor": { sv: "Självförtroende är inte oräddhet — det är att lita på sin förberedelse och känna sina gränser. Duktiga ryttare blir också nervösa; skillnaden är att de arbetar sig igenom nervositeten i stället för att bli paralyserade av den. Hästen känner skillnaden.", en: "Self-confidence is not fearlessness — it is trusting your preparation and knowing your limits. Good riders get nervous too; the difference is that they work through the nerves instead of freezing up. The horse feels the difference." },
  "egenskap.kansla_namn": { sv: "Känsla och lyhördhet", en: "Feel and sensitivity" },
  "egenskap.kansla_kort": { sv: "Ditt sjätte sinne", en: "Your sixth sense" },
  "egenskap.kansla_effekt": { sv: "Du ser hästens spänning hela tiden, inte bara när den redan är för hög.", en: "You see the horse's tension all the time, not just when it is already too high." },
  "egenskap.kansla_varfor": { sv: "Känsla är att märka vad som händer under dig — spänningen i ryggen, den lilla tvekan innan hästen skyggar. Det går inte att läsa sig till, men det går att träna: blunda i skritt och känn efter hur ryggen svänger och när varje bakben tar av.", en: "Feel is noticing what is happening underneath you — the tension in the back, the small hesitation before the horse shies. You can't learn it from a book, but you can train it: close your eyes at the walk and feel how the back swings and when each hind leg pushes off." },
  "egenskap.mjukhet_namn": { sv: "Mjukhet", en: "Softness" },
  "egenskap.mjukhet_kort": { sv: "En förbindelse, inte ett grepp", en: "A connection, not a grip" },
  "egenskap.mjukhet_effekt": { sv: "Du får ta mer tygel innan hästen tolkar det som hårdhet.", en: "You can take up more rein before the horse reads it as harshness." },
  "egenskap.mjukhet_varfor": { sv: "Hästar känner när en fluga landar på huden. Använder du kraft dämpar du hästens svarsförmåga med tiden; lätta, vältajmade hjälper som hästen knappt kan se skapar en villig partner.", en: "Horses feel a fly landing on their skin. If you use force you dull the horse's responsiveness over time; light, well-timed aids the horse can barely see make a willing partner." },
  "egenskap.larande_namn": { sv: "Kontinuerligt lärande", en: "Continuous learning" },
  "egenskap.larande_kort": { sv: "Du slutar aldrig ta lektioner", en: "You never stop taking lessons" },
  "egenskap.larande_effekt": { sv: "Färdigheterna växer omkring en tiondel snabbare — men bara av pass som räknas.", en: "Your skills grow about a tenth faster — but only from sessions that count." },
  "egenskap.larande_varfor": { sv: "De bästa ryttarna du känner tar fortfarande lektioner. Bra hästhantering är inget mål man når och sedan vilar på; varje ritt bär en lärdom om man är uppmärksam. Egenskapen ger dig ingenting gratis — den gör bara att det du faktiskt gör bra fastnar lite fortare.", en: "The best riders you know still take lessons. Good horsemanship is not a goal you reach and then rest on; every ride carries a lesson if you pay attention. The trait gives you nothing for free — it just makes what you actually do well stick a little faster." },
  "egenskap.pondus_namn": { sv: "Pondus", en: "Presence" },
  "egenskap.pondus_kort": { sv: "Hästen följer när du leder", en: "The horse follows when you lead" },
  "egenskap.pondus_effekt": { sv: "En skygg häst blir mindre skygg av dig. Märks mest på de nervösa.", en: "A spooky horse becomes less spooky with you. Most noticeable on the nervous ones." },
  "egenskap.pondus_varfor": { sv: "Rätt hantering är den viktigaste olycksförebyggande åtgärd som finns. Led i grimskaft med handen nära grimman, och låt hästen veta var du är.", en: "Correct handling is the most important accident prevention there is. Lead on a lead rope with your hand close to the headcollar, and let the horse know where you are." },

};

/* ÖVERSÄTTNINGSSKULD, redovisad.

   Listan såg annorlunda ut före PRODUKTBESLUTET i #162: skötselkanonens
   undervisningstext och hästarnas beskrivningar stod här som skuld, med
   skälet att en builder inte får maskinöversätta hästkunskapens
   terminologi. Beslutet är fattat — en spelare som inte läser svenska ska
   läsa engelska — och båda posterna är därför BORTA ur listan och
   översatta i sina källor (`skotsel.js`, `hastar.js`). Egennamn är
   oförändrade: hästarna heter vad de heter.

   `firstPlayable` är det fältet grinden faktiskt mäter. Ingen post får
   säga `true`: det som spelaren ser under en First Playable-genomgång är
   inte skuld längre, det är krav. Posterna nedan lever på ytor utanför
   den vägen. */
const SPRAK_BACKLOG = [
  { kalla: "src/*.js (webbens egna vyer)", firstPlayable: false,
    vad: "webbens menyer, lektionstext och hästkortets etiketter",
    skal: "webbens textmassa ligger i vyerna själva och är ännu inte flyttad till katalogen; den vägen är inte First Playable och tas som ett eget steg" },
  { kalla: "src/spel/hastar.js — fältet ras", firstPlayable: false,
    vad: "rasnamn (\"Svenskt varmblod\", \"Irländsk Sporthäst\")",
    skal: "visas ingenstans för spelaren i First Playable — bara i utvecklarutskrift — och är källdata ur ubrf.se; översätts när en yta faktiskt visar det" },
  { kalla: "src/spel/hastar.js — foderschemats notis", firstPlayable: false,
    vad: "foderradens notis (\"Övningsvärde i spelet — …\")",
    skal: "visas ingenstans för spelaren: webbens sysslo-vy togs bort med produktbeslutet 2026-10-04, och i Roblox går notisen bara till utvecklarutskrift; översätts när en yta faktiskt visar den" },
];

/* Språkvalet: svenska för svenska spelare, engelska annars. Regeln står
   här så att båda plattformarna svarar likadant på samma locale-sträng. */
function sprakFor(localeId) {
  const kod = String(localeId || "").toLowerCase();
  return kod.startsWith("sv") ? "sv" : "en";
}

/* Slår upp och formaterar. Saknas den engelska texten faller den tillbaka
   på svenska — synligt, för `sprakSaknade()` räknar dem. */
function sprakText(nyckel, sprak, ...args) {
  const post = SPRAK[nyckel];
  if (!post) return nyckel;
  let text = post[sprak] || post.sv;
  if (args.length) {
    let i = 0;
    text = text.replace(/%[sd]/g, () => String(args[i++]));
  }
  return text;
}

function sprakSaknade(sprak) {
  return Object.keys(SPRAK).filter(n => !SPRAK[n][sprak]);
}

if (typeof window !== "undefined") {
  window.SPRAK = SPRAK;
  window.SPRAK_BACKLOG = SPRAK_BACKLOG;
  window.sprakFor = sprakFor;
  window.sprakText = sprakText;
  window.sprakSaknade = sprakSaknade;
  /* Webbens eget språkval: spelarens webbläsarspråk, med samma regel. */
  window.SPRAKET = sprakFor(typeof navigator !== "undefined" ? navigator.language : "sv-SE");
  window.tSpr = (nyckel, ...args) => sprakText(nyckel, window.SPRAKET, ...args);
}
