"""Gör spelets hästmodell ur en Tripo-GLB (2026-12-06, webben bakom ?realism=1).

Källan är en riggad och animerad modell från Tripo3D (text till 3D, sedan
fyrbent rigg och färdig skrittanimation). Den sparas oförändrad under
assets/modeller/kalla/ så att det här steget går att göra om. Ut kommer:

  assets/modeller/hast-jack.glb   samma GLB utan den inbäddade bilden
                                  (geometri, skelett, animation);
  assets/textures/hast-jack.jpg   bilden nerskalad till 512×512 och
                                  bakad in genom texturröret (Batch 1.3).

Bilden skickas genom texturröret i stället för att ligga kvar i GLB:n:
då gäller samma tak, källkontroll och reserv som för alla andra texturer.

Inget i modellen är verifierat mot Jack. Färgen (svart, inga kända tecken)
är Tobias besked 2026-12-06; resten av kroppen är modellens [antagande].

Kör: <venv med Pillow>/python tools/gor-hastmodell.py
"""
import io
import json
import struct
import sys
from pathlib import Path

from PIL import Image

ROT = Path(__file__).resolve().parent.parent
KALLA = ROT / "assets/modeller/kalla/jack-skritt-tripo.glb"
UT_GLB = ROT / "assets/modeller/hast-jack.glb"
UT_TEX = ROT / "assets/textures/hast-jack.jpg"
SIDA = 512


def las_glb(rå):
    magi, ver, _ = struct.unpack("<III", rå[:12])
    if magi != 0x46546C67 or ver != 2:
        sys.exit("inte en GLB version 2")
    n, typ = struct.unpack("<II", rå[12:20])
    j = json.loads(rå[20:20 + n])
    p = 20 + n
    bn, btyp = struct.unpack("<II", rå[p:p + 8])
    return j, rå[p + 8:p + 8 + bn]


def skriv_glb(j, binar):
    js = json.dumps(j, separators=(",", ":")).encode("utf-8")
    js += b" " * (-len(js) % 4)
    binar += b"\0" * (-len(binar) % 4)
    total = 12 + 8 + len(js) + 8 + len(binar)
    return (struct.pack("<III", 0x46546C67, 2, total)
            + struct.pack("<II", len(js), 0x4E4F534A) + js
            + struct.pack("<II", len(binar), 0x004E4942) + binar)


def main():
    j, binar = las_glb(KALLA.read_bytes())
    # 1. Bilden ut ur GLB:n, nerskalad.
    bild_bv = j["images"][0]["bufferView"]
    bv = j["bufferViews"][bild_bv]
    o = bv.get("byteOffset", 0)
    bild = Image.open(io.BytesIO(binar[o:o + bv["byteLength"]])).convert("RGB")
    bild.resize((SIDA, SIDA), Image.LANCZOS).save(UT_TEX, quality=85, optimize=True)
    # 2. GLB:n utan bild: bufferten byggs om utan bildens bufferView, och
    #    alla andra vyer flyttas till sina nya lägen.
    ny = bytearray()
    flytt = {}
    vyer = []
    for i, v in enumerate(j["bufferViews"]):
        if i == bild_bv:
            continue
        ny += b"\0" * (-len(ny) % 4)
        s = v.get("byteOffset", 0)
        v2 = dict(v, byteOffset=len(ny))
        ny += binar[s:s + v["byteLength"]]
        flytt[i] = len(vyer)
        vyer.append(v2)
    j["bufferViews"] = vyer
    for a in j["accessors"]:
        a["bufferView"] = flytt[a["bufferView"]]
    for k in ("images", "textures", "samplers"):
        j.pop(k, None)
    for m in j.get("materials", []):
        m.get("pbrMetallicRoughness", {}).pop("baseColorTexture", None)
    j["buffers"] = [{"byteLength": len(ny)}]
    j.setdefault("extras", {})["ubrf"] = {
        "textur": UT_TEX.name,
        "kalla": "Tripo3D, uppgifter c73901c2 (modell), 95afbfe9 (rigg), d2e1d972 (skritt)",
    }
    UT_GLB.write_bytes(skriv_glb(j, bytes(ny)))
    print(f"  {UT_GLB.relative_to(ROT)}: {UT_GLB.stat().st_size} byte")
    print(f"  {UT_TEX.relative_to(ROT)}: {UT_TEX.stat().st_size} byte, {SIDA}×{SIDA}")


if __name__ == "__main__":
    main()
