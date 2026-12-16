"""Var referensmedia ligger (flyttplanen steg 3, docs/FLYTTPLAN-REFERENSER.md).

Foton och filmer (jpg, jpeg, png, mov, mp4) under references/ läses från en
rot som kan pekas om med miljövariabeln UBRF_REFERENSER. Utan variabeln är
roten references/ i repot, alltså samma beteende som förut. Textfilerna
(KORT.md, SITEPLAN.md, manifest, CHECKSUMS, licenser) läses alltid ur repot.

Fail closed: är UBRF_REFERENSER satt men pekar på något som inte är en
katalog, avbryts verktyget med tydligt fel. Det faller aldrig tillbaka på
den publika kopian i repot.
"""
import os
import sys
from pathlib import Path

ROT = Path(__file__).resolve().parent.parent
MEDIA = {".jpg", ".jpeg", ".png", ".mov", ".mp4"}
VARIABEL = "UBRF_REFERENSER"


def media_rot():
    v = os.environ.get(VARIABEL)
    if not v:
        return ROT / "references"
    p = Path(v)
    if not p.is_absolute():
        p = ROT / p
    if not p.is_dir():
        sys.exit("REFERENSROT SAKNAS: %s=%s är ingen katalog. Referensmedia hämtas "
                 "inte från den publika kopian när roten är satt." % (VARIABEL, v))
    return p


def ar_media(sokvag):
    s = str(sokvag)
    return s.startswith("references/") and Path(s).suffix.lower() in MEDIA


def referensfil(sokvag):
    """Repo-sökväg (t.ex. references/buildings/stall/x.jpg) till fil på disk."""
    s = str(sokvag)
    if ar_media(s):
        return media_rot() / s[len("references/"):]
    return ROT / s
