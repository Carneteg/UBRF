# Ridskolan — UBRF

Ett ridspel på Upplands-Bro Ryttarförening, Husbyvägen 1A i Bro. Välj ”Rida nu” vid boxen så gör stallet i ordning hästen. Sitt upp vid sargporten i ridhuset. Första ritten har en direktstart.

**Både webb och Roblox är aktiva spelplattformar.** Roblox är primär. Gemensamma ändringar genomförs och verifieras på båda i samma leverans. Tobias bekräftade den 13 december 2026 att webbpausen upphörde den 28 september. [Produktbesluten](docs/PRODUCT-CANON.md) beskriver undantagen. Webben stöder dator och surfplatta.

Se [Roblox](roblox/README.md), [aktuellt arbete](docs/ACTIVE-GATE.md) och [planen med Star Stable som kvalitetsreferens](docs/PLAN-STRIDEWAY-KLASS.md).

### Rid på stora banan

Efter första direktstarten kan du välja **Rida nu** vid boxen. När hästen är redo i ridhuset, välj **Sitt upp på stora banan**. På webben finns valet under **Fler handlingar**. I Roblox finns en egen rad bredvid vanlig uppsittning. Håll inne B, tryck på raden eller använd styrkorset åt höger.

Fatta galopp och rid rakt längs någon av de båda långsidorna. När Ugneta visar **Driv för fyrsprång**, släpp och tryck framåt igen eller ge en ny **DRIV**. Spelet sänker farten före hörnet. Du styr svängen själv.

### Prova Min bana i delbygget

Gör halt i ridhuset under fri ridning. Öppna **Min bana**, tryck på bokstäver i önskad ordning och välj **Rid banan**. Prova A → K → M → C → A. Följ nästa bokstav ända till skylten vid sargen. Pilen visar vägen när skylten inte syns. Tryck på **Rid mot A** eller motsvarande mål i panelen för att dölja eller visa hjälpen. Du styr hela tiden själv. Du kan också ställa ut hinder, markbommar och koner och välja sits och galoppsida.

På din egen bokstavsväg ser du häst, gångart och nästa mål. Tryck på **?** för att visa Ugnetas tips, språk och reglage. Om du har lagt ut hinder visar webben hinder och fel på en rad. Öppna **?** för hela protokollet.

Välj **Karta** under ritten för att se var du är. Den turkosa pricken följer hästen och det korta strecket visar riktningen. Rid mot den gula bokstaven. Den vita ringen visar nästa mål. Du kan stänga kartan och pilen var för sig. Om du väljer **Rid igen** vid första bokstaven behöver du rida bort från den och tillbaka.

**Bara hinder**. Lägg ut ett kryss och ett rakt hinder utan att välja bokstäver. Välj **Rid banan** och **Karta**. Rid i den gula pilens riktning mot hinder 1. På webben sköter hästen avsprånget. I Roblox hoppar du med mellanslag, A på handkontrollen eller hoppknappen. När du har tagit sista hindret börjar ordningen om. Om du även väljer bokstäver följer målvisaren bokstäverna.

Webben sparar banan lokalt. Roblox-koden visar egna hinder som privata övningsmarkeringar under ritten. Roblox Studio är `NOT_TESTED`. Jacks egen modell används på webben. Roblox försöker visa den för ryttaren och för spelare i närheten om enheten och spelet stöder det. Annars behålls den tidigare hästen. [Vad som har provats och vad som återstår](docs/JACK-RIDVAG-KONTRAKT.md).

## Köra webbspelet lokalt

Bygg först för att få med hästmodeller och material.

```sh
python3 tools/bygg-webb.py
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist/webb
```

Öppna [spelet](http://127.0.0.1:4173/). Webbpaketet innehåller bara `dist/webb/index.html`. Sand, sarg, stallgång och fasader får egenritade material. Referensfoton och filmer stannar utanför. Skåpen och planscherna använder spelets tidigare ritade reservversioner.

`python3 tools/build.py` är det separata utvecklingsbygget för befintliga materialprov. Det kan innehålla fotoutsnitt. Publicera aldrig den filen, hela `dist` eller hela repot. Nya bilder och modeller behöver granskas mot källförteckningen och integritetsreglerna innan deras filavtryck läggs till i `tools/webb-material.sha256`. Kontrollera med `python3 tools/testa-webbpaket.py`.

## Din ryttare

Första gången frågar spelet vem du är: utseende (namn, hy, hår, frisyr,
kavaj, ridbyxor, hjälm) och **tre egenskaper av åtta** — Balans och
kärnstyrka, Oberoende sits, Timing, Självförtroende, Känsla och
lyhördhet, Mjukhet, Kontinuerligt lärande och Pondus. Sju är hämtade ur
artikeln *7 egenskaper hos en skicklig ryttare*, den åttonde ur
Ridhandboken. Var och en lutar ridmodellen någon tiondel; ingen av dem
låter dig hoppa över att lära dig något. Allt bor i `src/jag.js`.

## Tangenter på webben

Gå med WASD. Håll inne R vid den tilldelade hästens box för ”Rida nu” och E vid sargporten för att sitta upp. W och S går ett steg upp respektive ned i gångarterna. Styr med A och D. H visar fler hjälper.

## Anläggningen

[Situationsplanen](references/SITEPLAN.md), [byggnadskorten](references/buildings/) och [källpolicyn](docs/ASSET-SOURCE-OF-TRUTH.md) styr hur verkliga UBRF återges. Båda versionerna använder geometrin i `src/site.js` och inredningen i `src/inredning.js`. Se [Drive-status](docs/DRIVE-MIGRATION-STATUS.md) för gränsen mellan referensmaterial och spelinnehåll.

## Träningsboken

`src/ovningar.js`: 16 övningar och 11 kunskapskapitel, strukturerade efter
Markus Ridhandbok (markusholst.com/ridhandboken) — fem grundkommandon,
hästens form, övergångarna, skolorna, galopparbetet. Texterna är spelets
egna sammanfattningar med källhänvisning per kapitel. Varje övning bär
vikter mot utbildningsskalan så att lektionens bedömningsmodell kan användas
rakt av. Ingen databas behövs — spelet är en fil och banken är data.

## Kodstruktur

| Fil | Innehåll |
|---|---|
| `src/model.js` | Ridmodellen (utbildningsskalan, gångarter, avsprång, domare) |
| `src/spel/hastar.js` | Gemensamma hästdata |
| `src/data.js` | Lektionen och banan |
| `src/site.js` | Anläggningens geometri + stallets interiör |
| `src/ovningar.js` | Träningsboken: övningsbank + hästkunskap |
| `src/render.js` | Ridhusets 2D/3D-rendering (lektionen) |
| `src/world.js` | Gå-läget: fysik, interaktion, gårdens och stallets rendering |
| `src/game.js` | Input, speltillstånd, lektionslogik, HUD, huvudloop |
| `src/scenes.js` | Meny, tilldelning, skötsel, resultat |
| `tools/build.py` | Bygger `dist/ridskolan.html` (en fil) |
