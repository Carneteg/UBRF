"""Bygg en enda webbsida utan råmaterial eller texturer hämtade från UBRF-foton."""
import csv
import hashlib
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROT = Path(__file__).resolve().parents[1]
MAL = ROT / "dist" / "webb"


def bygg_netlify(rot):
    # Netlify kan lägga netlify.toml i målmappen före byggstart (#342).
    # Bevara filen utanför webbpaketet. Flytta aldrig länkar eller en mapp
    # med okänt innehåll. Samma strikta kontroll i bygg() gäller sedan.
    mal = rot / "dist" / "webb"
    if mal.parent.is_symlink() or mal.is_symlink():
        raise ValueError(f"Oväntat innehåll i {mal}. Ingen fil ändrad.")
    konfig = mal / "netlify.toml"
    if konfig.is_file() and not konfig.is_symlink():
        if any(p.name not in ("index.html", "netlify.toml") or p.is_symlink()
               or not p.is_file() for p in mal.iterdir()):
            raise ValueError(f"Oväntat innehåll i {mal}. Ingen fil ändrad.")
        reserv = Path(tempfile.mkdtemp(prefix="netlify-", dir=mal.parent))
        konfig.rename(reserv / konfig.name)
    bygg(rot, mal)


def bygg(rot, mal):
    if mal.is_symlink() or (mal.exists() and any(
            p.name != "index.html" or p.is_symlink() or not p.is_file() for p in mal.iterdir())):
        raise ValueError(f"Oväntat innehåll i {mal}. Ingen fil ändrad.")
    with tempfile.TemporaryDirectory() as tmp:
        bas = Path(tmp)
        # En ren rot även vid ombygge. Kopiera aldrig references, assets i
        # sin helhet, modellernas källfiler eller en tidigare byggkatalog.
        # I utvecklingsbygget används den plana färgreserven när ett foto
        # saknas. Bara webbversionen beställer de egna ritade materialen.
        mall = (rot / "index.html").read_text(encoding="utf-8")
        motor = '<script src="src/gl.js"></script>'
        if mall.count(motor) != 1:
            raise ValueError("Saknar entydig plats för spelmaterialen")
        ritare = '<script src="src/ytmaterial.js"></script>\n'
        (bas / "index.html").write_text(mall.replace(motor, ritare + motor), encoding="utf-8")
        shutil.copytree(rot / "src", bas / "src")
        tillatet = {}
        for rad in (rot / "tools/webb-material.sha256").read_text().splitlines():
            summa, fil = rad.split()
            tillatet[fil] = summa
        for grupp in ("textures", "modeller"):
            mapp = Path("assets", grupp)
            (bas / mapp).mkdir(parents=True)
            with (rot / mapp / "KALLOR.tsv").open(encoding="utf-8") as f:
                rader = list(csv.reader(f, delimiter="\t"))
            with (bas / mapp / "KALLOR.tsv").open("w", encoding="utf-8") as f:
                ut = csv.writer(f, delimiter="\t", lineterminator="\n")
                ut.writerow(rader[0])
                for rad in rader[1:]:
                    if not rad or rad[0].startswith("#"):
                        continue
                    namn = rad[0]
                    fil = mapp / namn
                    if fil.as_posix() not in tillatet:
                        continue
                    if namn != Path(namn).name or rad[2] not in ("tripo-genererad", "egen-syntetisk"):
                        raise ValueError(f"Otillåten källa för {namn}")
                    data = (rot / fil).read_bytes()
                    if hashlib.sha256(data).hexdigest() != tillatet.pop(fil.as_posix()):
                        raise ValueError(f"Ändrat spelmaterial kräver granskning: {namn}")
                    (bas / fil).write_bytes(data)
                    ut.writerow(rad)
        if tillatet:
            raise ValueError(f"Saknar källa för {list(tillatet)}")
        sida = bas / "spel.html"
        subprocess.run([sys.executable, str(rot / "tools/build.py"), "--rot", str(bas),
                        "--ut", str(sida)], check=True)
        mal.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(sida, mal / "index.html")


if __name__ == "__main__":
    if os.environ.get("NETLIFY") == "true":
        bygg_netlify(ROT)
    else:
        bygg(ROT, MAL)
