# references/

**Foton och filmer ligger inte här längre.** Sedan flyttplanens steg 4
(`docs/FLYTTPLAN-REFERENSER.md`, ägarbeslut i #316) finns alla jpg, png, mov och
mp4 bara i det privata repot `Carneteg/ubrf-referenser`, med samma sökvägar som
under den här katalogen. Här finns textdelen: byggnadskort, `SITEPLAN.md`,
manifest, licenser och `CHECKSUMS.sha256`, som är facit för varje mediafil.
`JAMFORELSEBILDER.sha256` listar tio jämförelsebilder med foton som av samma
skäl bara ligger i det privata repot, under `audits/` och `docs/`.

Så läser du bilderna lokalt: klona det privata repot och sätt
`UBRF_REFERENSER=<klon>/references`. CI hämtar det med en läsnyckel.

Lägg aldrig tillbaka foton eller filmer här, och kopiera dem inte till någon
annan katalog i det här repot. `tools/kolla-referenser.py` fäller sådana PR:er.
Ny referensmedia läggs i det privata repot, och raden i `CHECKSUMS.sha256` här.

## Proveniens: återställt material 2026-09-24

Två poster återfördes när `G8` visade att `references/CHECKSUMS.sha256` aldrig
verifierats i CI — manifestet kom i en gren som inte mergades, och grindens
`if [ -f ]`-sköld dolde att det saknades.

**`buildings/stall/stall-entre-07.jpg` … `-14.jpg` — orienteringsrättelse.**
Källcommit `9cdf350`, *«F02: råfilmerna som källa — åtta referensbilder låg upp
och ner»*. Filerna som låg här var byte för byte versionerna **före** den
rättelsen, alltså upp och ner. De rättvända blobbarna stämmer mot manifestet.
Storleksskillnaden mot de gamla filerna kommer av rotationen och omkodningen —
den säger ingenting om vilken fil som är kanon.

**`plans/ridhus-entreplan-rektifierad.jpg` — historisk diagnostik, inte facit.**
Källcommit `8b11453`. Rektifieringsförsöket **misslyckades**: entrén är beskuren
och residualen ligger över tröskeln. Bilden bevaras som evidens för att försöket
gjordes och hur det gick — **inte** som verifierad geometri, skala eller nya
rummått. Den får inte användas för att mäta rum eller flytta något i modellen.
