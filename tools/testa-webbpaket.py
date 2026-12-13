"""Motprov i isolerad katalog. Hämtar inga verkliga spelardata."""
from pathlib import Path
import base64
import csv
import hashlib
import json
import re
import runpy
import shutil
import tempfile

ROT = Path(__file__).resolve().parents[1]
bygg = runpy.run_path(str(ROT / "tools/bygg-webb.py"))["bygg"]


def krav_pa_stopp(rot, ut, skal):
    try:
        bygg(rot, ut)
    except ValueError as exc:
        assert skal in str(exc), exc
        return
    raise AssertionError("Borde ha stoppats: " + skal)


with tempfile.TemporaryDirectory() as tmp:
    rot = Path(tmp)
    (rot / "tools").mkdir()
    for fil in ("tools/build.py", "tools/webb-material.sha256", "index.html"):
        shutil.copyfile(ROT / fil, rot / fil)
    shutil.copytree(ROT / "src", rot / "src")
    shutil.copytree(ROT / "assets", rot / "assets", ignore=shutil.ignore_patterns("kalla"))
    marker = b"UTANFOR_SPELET"
    (rot / "assets/okand.png").write_bytes(marker)
    (rot / "references").mkdir()
    (rot / "references/film.mov").write_bytes(marker)
    ut = rot / "webb"
    bygg(rot, ut)
    sida = ut / "index.html"
    assert list(ut.iterdir()) == [sida]
    html = sida.read_text(encoding="utf-8")
    assert marker.decode() not in html and base64.b64encode(marker).decode() not in html
    med = {}
    for typ, grupp in (("TEXTUR", "textures"), ("MODELL", "modeller")):
        data = json.loads(re.search(r"window\." + typ + r"_DATA=(.*?);</script>", html)[1])
        for fil, post in data.items():
            raw = base64.b64decode(post["uri"].split(",")[1] if typ == "TEXTUR" else post, validate=True)
            med["assets/" + grupp + "/" + fil] = hashlib.sha256(raw).hexdigest()
    assert med == {fil: sha for sha, fil in
                   (rad.split() for rad in (rot / "tools/webb-material.sha256").read_text().splitlines())}
    with (rot / "assets/textures/KALLOR.tsv").open() as kallor:
        for post in csv.DictReader(kallor, delimiter="\t"):
            if post["rattighet"] == "ubrf-foto":
                raw = (rot / "assets/textures" / post["fil"]).read_bytes()
                assert base64.b64encode(raw).decode() not in html
    extra = ut / "bild.jpg"
    extra.write_bytes(marker)
    krav_pa_stopp(rot, ut, "Oväntat innehåll")
    assert extra.read_bytes() == marker
    (rot / "assets/textures/hast-sport.jpg").write_bytes(marker)
    krav_pa_stopp(rot, rot / "annan", "Ändrat spelmaterial")
    assert not (rot / "annan").exists()
    print("OK · endast index.html, alla inbakade filer matchar listan, motprov stoppade")
