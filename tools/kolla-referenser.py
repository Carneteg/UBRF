#!/usr/bin/env python3
"""Grind: referensbiblioteket och Drive-manifestet säger samma sak som filerna.

`references/CHECKSUMS.sha256` har länge hänvisat till det här verktyget i sin
rubrik utan att det fanns. Följden var att åtta bilder under
`references/omnejd/` aldrig kom med i listan — `sha256sum -c` kontrollerar
bara de rader som står där, inte att alla filer har en rad.

Kontrollerar:

  1. CHECKSUMS.sha256 täcker VARJE mediafil under references/ och ingen fil
     som inte finns, och varje kontrollsumma stämmer.
  2. Drive-manifestet (references/DRIVE-MANIFEST-*.tsv, det senaste):
       · varje IN_REPO-rad pekar på en fil som finns, med rätt sha256,
       · en DRIVE-ONLY-rad pekar inte på någon repo-fil,
       · inget foto med person, registreringsskylt eller läsbara personnamn
         har fått ett NYTT derivat (Batch 0.13; klubbens samtycke från
         2026-11-28 täcker inte personerna i bild, så regeln står kvar),
       · ingen film är migrerad av den här batchen,
       · varje bildfil i en drive-<datum>-mapp har en manifestrad.
  3. De nya derivaten bär ingen EXIF eller XMP (plats, tid, telefonmodell).
  4. Det publika repot bär ingen referensmedia (flyttplanen steg 4): ingen
     mediafil under references/ och ingen exakt kopia av en listad bild
     någon annanstans i repot.
  5. De jämförelsebilder som innehåller foton (steg 4b,
     references/JAMFORELSEBILDER.sha256) finns i det privata repot med rätt
     kontrollsumma, och ingen kopia av dem finns i det publika repot.

Fotona och filmerna ligger i det privata repot Carneteg/ubrf-referenser.
Peka ut en klon med UBRF_REFERENSER=<klon>/references. Utan variabeln faller
grinden: kontrollsummorna kan inte prövas mot den publika kopian, den finns inte.

Kör:  python3 tools/kolla-referenser.py
      python3 tools/kolla-referenser.py --skriv     (skriv om CHECKSUMS.sha256)

`--manifest FIL`, `--checksums FIL` och `--jamforelser FIL` pekar ut andra
filer att läsa; de finns för att grinden ska gå att falsifiera mot en manipulerad kopia utan att röra
de riktiga filerna.
"""
import hashlib
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from referensrot import media_rot, referensfil  # noqa: E402

ROT = Path(__file__).resolve().parent.parent
REF = ROT / "references"      # textfilerna: CHECKSUMS, manifest
MEDIAROT = media_rot()        # fotona och filmerna (UBRF_REFERENSER)
MEDIA = {".jpg", ".jpeg", ".png", ".mov", ".mp4"}
RUBRIK = """# sha256 for allt referensmedia i references/.
# Sokvagarna ar relativa den har katalogen, sa listan gar att kora
# med:  cd references && sha256sum -c CHECKSUMS.sha256
# Skriv om den med:  python3 tools/kolla-referenser.py --skriv
"""


def sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as fh:
        for b in iter(lambda: fh.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def mediafiler():
    return sorted(p.relative_to(MEDIAROT).as_posix() for p in MEDIAROT.rglob("*")
                  if p.is_file() and p.suffix.lower() in MEDIA)


BILD = MEDIA | {".webp", ".gif", ".heic", ".tif", ".tiff"}


def las_summor(fil):
    """Raderna i en sha256sum-lista: {sökväg: summa}."""
    ut = {}
    for rad in fil.read_text(encoding="utf-8").splitlines():
        if not rad.strip() or rad.startswith("#"):
            continue
        summa, _, namn = rad.partition("  ")
        ut[namn.strip()] = summa.strip()
    return ut


def jamforelsebilder(fil, privat_rot):
    """Flyttplanen steg 4b: varje listad jämförelsebild finns i det privata
    repot med rätt summa. Saknad eller tom lista fälls, den hoppas inte över."""
    if not fil.is_file():
        return {}, ["listan över flyttade jämförelsebilder saknas: %s" % fil]
    listad = las_summor(fil)
    if not listad:
        return {}, ["listan över flyttade jämförelsebilder är tom: %s" % fil]
    fel = []
    for namn, summa in sorted(listad.items()):
        p = privat_rot / namn
        if not p.is_file():
            fel.append("jämförelsebilden finns inte i det privata repot: %s" % namn)
        elif sha(p) != summa:
            fel.append("fel kontrollsumma i det privata repot: %s" % namn)
    print("  jämförelsebilder: %d rader, %d fel" % (len(listad), len(fel)))
    return listad, fel


def publik_referensmedia(listad, rot=ROT):
    """Flyttplanen steg 4: foton och filmer från UBRF ligger bara i det privata
    repot. Fäller (1) varje mediafil under references/ i det publika repot och
    (2) varje fil någonstans i repot, oavsett namn och filändelse, vars sha256
    står i CHECKSUMS.sha256, alltså en exakt kopia under annat namn. Räknar spårade och nya filer som
    inte är ignorerade (references-privat/ är ignorerad). Kan git inte lista
    filerna fälls grinden, den hoppar aldrig över."""
    import subprocess
    try:
        ut = subprocess.run(["git", "-C", str(rot), "ls-files", "-z", "-co",
                             "--exclude-standard"], capture_output=True, check=True).stdout
    except (OSError, subprocess.CalledProcessError) as e:
        return ["kan inte lista repots filer med git (%s); grinden faller stängt" % e]
    summor = set(listad.values())
    fel = []
    for namn in sorted(n for n in ut.decode("utf-8").split("\0") if n):
        if namn.startswith("references/") and Path(namn).suffix.lower() in BILD:
            fel.append("referensmedia i det publika repot: %s (hör hemma i det privata repot)" % namn)
            continue
        fil = rot / namn
        if fil.is_file() and sha(fil) in summor:
            fel.append("exakt kopia av en referensbild i det publika repot: %s" % namn)
    print("  publika repot: %s" % ("ingen referensmedia" if not fel else "%d fynd" % len(fel)))
    return fel


def arg(namn, forval):
    if namn in sys.argv:
        return Path(sys.argv[sys.argv.index(namn) + 1])
    return forval


def main():
    checks = arg("--checksums", REF / "CHECKSUMS.sha256")
    utan_rot = not os.environ.get("UBRF_REFERENSER")
    if "--skriv" in sys.argv:
        if utan_rot:
            print("UBRF_REFERENSER är inte satt; --skriv skulle skriva en tom lista. Avbryter.")
            return 1
        rader = ["%s  %s" % (sha(MEDIAROT / f), f) for f in mediafiler()]
        if not rader:
            print("ingen referensmedia under %s; --skriv skulle skriva en tom lista. "
                  "CHECKSUMS.sha256 lämnas orörd." % MEDIAROT)
            return 1
        checks.write_text(RUBRIK + "\n".join(rader) + "\n", encoding="utf-8")
        print("skrev %s: %d filer" % (checks.relative_to(ROT), len(rader)))
        return 0

    fel = []
    if utan_rot:
        fel.append("UBRF_REFERENSER är inte satt. Referensmedia finns bara i det privata "
                   "repot; sätt UBRF_REFERENSER=<klon av ubrf-referenser>/references")

    # ── 1. CHECKSUMS.sha256 ────────────────────────────────────────
    listad = las_summor(checks)
    finns = set(mediafiler())
    for f in sorted(finns - set(listad)):
        fel.append("CHECKSUMS saknar rad för %s" % f)
    for f in sorted(set(listad) - finns):
        fel.append("CHECKSUMS listar en fil som inte finns: %s" % f)
    for f in sorted(finns & set(listad)):
        if sha(MEDIAROT / f) != listad[f]:
            fel.append("fel kontrollsumma: %s" % f)
    print("  CHECKSUMS: %d filer på disk, %d rader" % (len(finns), len(listad)))

    # ── 2. Drive-manifestet ────────────────────────────────────────
    kandidater = sorted(REF.glob("DRIVE-MANIFEST-*.tsv"))
    manifest = arg("--manifest", kandidater[-1] if kandidater else None)
    if manifest is None:
        fel.append("inget references/DRIVE-MANIFEST-*.tsv")
    else:
        rader = manifest.read_text(encoding="utf-8").splitlines()
        kol = rader[0].split("\t")
        poster = [dict(zip(kol, r.split("\t"))) for r in rader[1:] if r.strip()]
        foto = [p for p in poster if p["slag"] == "foto"]
        film = [p for p in poster if p["slag"] == "film"]
        i_manifest = set()
        nya = 0
        for p in poster:
            namn = p["drive_sokvag"]
            if p["status"] == "IN_REPO":
                fil = referensfil(p["repo_sokvag"])
                i_manifest.add(p["repo_sokvag"])
                if not p["repo_sokvag"] or not fil.is_file():
                    fel.append("%s: IN_REPO men filen finns inte (%s)" % (namn, p["repo_sokvag"]))
                elif sha(fil) != p["repo_sha256"]:
                    fel.append("%s: repo-filens sha256 stämmer inte med manifestet" % namn)
            elif p["status"] == "DRIVE-ONLY":
                if p["repo_sokvag"]:
                    fel.append("%s: DRIVE-ONLY men pekar på %s" % (namn, p["repo_sokvag"]))
            else:
                fel.append("%s: okänd status %r" % (namn, p["status"]))
            ny = "kvalitet 85" in p["derivat"]
            nya += ny
            if ny and "ja" in (p["personer"], p["skyltar"], p["lasbara_namn"]):
                fel.append("%s: nytt derivat fast person/skylt/läsbara namn är markerat" % namn)
            if ny and p["slag"] != "foto":
                fel.append("%s: nytt derivat av något som inte är ett foto" % namn)
            if ny:
                fil = referensfil(p["repo_sokvag"])
                data = fil.read_bytes() if fil.is_file() else b""
                if b"Exif\x00\x00" in data[:65536] or b"http://ns.adobe.com/xap/" in data[:65536]:
                    fel.append("%s: derivatet bär EXIF eller XMP" % namn)
        for f in sorted(finns):
            if "/drive-" in "/" + f and ("references/" + f) not in i_manifest:
                fel.append("%s ligger i en drive-mapp utan manifestrad" % f)
        print("  manifest %s: %d foton, %d filmer, %d nya derivat"
              % (manifest.name, len(foto), len(film), nya))

    # ── 4. Det publika repot bär ingen referensmedia (flyttplanen steg 4) ──
    # ── 5. Jämförelsebilderna med foton (steg 4b) ligger i det privata repot ──
    jamf = {}
    if not utan_rot:
        jamf, jamf_fel = jamforelsebilder(
            arg("--jamforelser", REF / "JAMFORELSEBILDER.sha256"), MEDIAROT.parent)
        fel.extend(jamf_fel)
    fel.extend(publik_referensmedia({**listad, **jamf}))

    for f in fel:
        print("  FEL  " + f)
    if fel:
        print("KOLLA-REFERENSER: %d FEL" % len(fel))
        return 1
    print("OK   referenserna, kontrollsummorna och Drive-manifestet stämmer med filerna")
    return 0


if __name__ == "__main__":
    sys.exit(main())
