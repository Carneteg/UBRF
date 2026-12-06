"""Gör spelets inredningsmodeller ur Tripo-GLB:er (2026-12-06).

Tobias 2026-12-06: Tripo ska göra stallets och ridhusets inredning så lik
fotona som möjligt; inredning och fasadskal, inte hela byggnader; bara
webben. Varje föremål här hör till en post i src/inredning.js, som redan
bär föremålets källfoto, läge och mått. Spelet skalar in modellen i den
postens låda (src/varld3d.js, V3D_INRED) — modellen bestämmer formen,
datan bestämmer var och hur stort.

Källorna ligger oförändrade under assets/modeller/kalla/inred-*-tripo.glb.
Ut kommer, per föremål:

  assets/modeller/inred-<namn>.glb   geometri utan bild: positioner som
      16-bitars heltal (modellen ryms i ±0,5), normaler som 8-bitars, UV
      som 16-bitars, index som de är;
  assets/textures/inred-<namn>.jpg   bilden nerskalad (texturröret).

Kör: <venv med Pillow>/python tools/gor-inredning.py [namn ...]
"""
import io
import json
import struct
import sys
from pathlib import Path

from PIL import Image

ROT = Path(__file__).resolve().parent.parent
# namn → (sida på bilden, hur föremålet gjordes)
FORMAL = {
    "soffa": (128, "Tripo3D 2026-12-06: text till 3D (3ea56cab), svart tvåsitssoffa i skinn med låga fyrkantiga armstöd och metallben som i stall-inne-01 (bild till 3D ur fotot tog med bråte från bilden)"),
    "traponny": (256, "Tripo3D 2026-12-06: text till 3D (4006e43b), rosa träponny med sadel och träns som i stall-inne-01 (fotot har en person och används därför inte som bildkälla)"),
    "skap-grona": (256, "Tripo3D 2026-12-06: bild till 3D (17a53599) ur ridhus-klubb-20, de gröna skåpen"),
    "hinderstod": (256, "Tripo3D 2026-12-06: text till 3D (4fafdc2a), vita hinderstöd som i ridhus-inne-21"),
    "bommar": (256, "Tripo3D 2026-12-06: text till 3D (fcec9223), bommar i regnbågsfärger som i ridhus-inne-21"),
    "bord-svart": (128, "Tripo3D 2026-12-06: text till 3D (aa70dc6c), lågt svart bord som i stall-inne-01"),
    "bord-teori": (128, "Tripo3D 2026-12-06: text till 3D (78858a87), ljust björkbord som i stall-inne-04"),
    "stol-teori": (128, "Tripo3D 2026-12-06: text till 3D (65b0ac69, högst 400 ytor), vit böjträstol som i stall-inne-04"),
    "vastar": (256, "Tripo3D 2026-12-06: text till 3D (443b4e61, högst 1 000 ytor; första försöket 83ebd215 misslyckades hos Tripo), säkerhetsvästar på träpinnar som i stall-inne-03"),
    "stol-laktare": (128, "Tripo3D 2026-12-06: text till 3D (01033e96, högst 400 ytor), orange plaststol på metallram som i ridhus-inne-40"),
    "bank": (128, "Tripo3D 2026-12-06: text till 3D (9b60bc38, högst 300 ytor), låg bänk i ljust trä som i ridhus-klubb-01 och -14"),
    "stol-klubb": (128, "Tripo3D 2026-12-06: text till 3D (6fb4fc69, högst 600 ytor), vit trästol med röd-vit bladklädsel som i ridhus-klubb-01"),
    "laktarbank": (128, "#5E4E38", "Tripo3D 2026-12-06: text till 3D (8ab1a2ff, högst 300 ytor, detaljerad textur; första försöket 669ac118 gav en fläckig textur), ett steg i läktarens bänkrader: furuplank med röd kantlist som i ridhus-inne-04 och -14"),
    "tunna": (128, "Tripo3D 2026-12-06: text till 3D (b1e4072d), grå returtunna med rött lock som i ridhus-inne-43"),
}
KOMP = {5120: "b", 5121: "B", 5122: "h", 5123: "H", 5125: "I", 5126: "f"}
ANTAL = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


def las_glb(rå):
    n = struct.unpack("<I", rå[12:16])[0]
    j = json.loads(rå[20:20 + n])
    p = 20 + n
    bn = struct.unpack("<I", rå[p:p + 4])[0]
    return j, rå[p + 8:p + 8 + bn]


def skriv_glb(j, binar):
    js = json.dumps(j, separators=(",", ":")).encode("utf-8")
    js += b" " * (-len(js) % 4)
    binar += b"\0" * (-len(binar) % 4)
    total = 12 + 8 + len(js) + 8 + len(binar)
    return (struct.pack("<III", 0x46546C67, 2, total)
            + struct.pack("<II", len(js), 0x4E4F534A) + js
            + struct.pack("<II", len(binar), 0x004E4942) + binar)


def accessor(j, binar, i):
    a = j["accessors"][i]
    bv = j["bufferViews"][a["bufferView"]]
    k = ANTAL[a["type"]]
    f = KOMP[a["componentType"]]
    el = struct.calcsize(f)
    steg = bv.get("byteStride") or k * el
    start = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    return [struct.unpack_from("<" + f * k, binar, start + n * steg) for n in range(a["count"])]


def gor(namn, sida, *rest):
    # Valfri målfärg före beskrivningen: texturens medelfärg skalas till den.
    # Bänkraderna: Tripos textur var mättat gul; målet är datans färg rr.farg
    # (#C9B58C, src/site.js) gånger träytans mörkning, ungefär så ljust som
    # den gamla bänken ritades [antagande — fotot -04 är för mörkt att mäta].
    mal_farg = rest[0] if len(rest) == 2 else None
    uppgift = rest[-1]
    kalla = ROT / f"assets/modeller/kalla/inred-{namn}-tripo.glb"
    j, binar = las_glb(kalla.read_bytes())
    if len(j["meshes"]) != 1 or len(j["meshes"][0]["primitives"]) != 1:
        sys.exit(f"{namn}: väntade en mesh med en primitiv")
    if any(k in n for n in j["nodes"] for k in ("matrix", "rotation", "scale", "translation")):
        sys.exit(f"{namn}: noden har en transform — läsaren bakar inte in den")
    pr = j["meshes"][0]["primitives"][0]
    # Färgbilden ur materialet (en PBR-export har fler bilder än färgen).
    mat = j["materials"][pr["material"]] if "material" in pr else {}
    tex = mat.get("pbrMetallicRoughness", {}).get("baseColorTexture")
    bild_i = j["textures"][tex["index"]]["source"] if tex else 0
    bv = j["bufferViews"][j["images"][bild_i]["bufferView"]]
    o = bv.get("byteOffset", 0)
    bild = Image.open(io.BytesIO(binar[o:o + bv["byteLength"]])).convert("RGB")
    ut_tex = ROT / f"assets/textures/inred-{namn}.jpg"
    bild = bild.resize((sida, sida), Image.LANCZOS)
    if mal_farg:
        medel = bild.resize((1, 1), Image.BOX).getpixel((0, 0))
        mal = [int(mal_farg[i:i + 2], 16) for i in (1, 3, 5)]
        kanaler = [k.point(lambda v, f=mal[i] / max(1, medel[i]): min(255, round(v * f)))
                   for i, k in enumerate(bild.split())]
        bild = Image.merge("RGB", kanaler)
    bild.save(ut_tex, quality=82, optimize=True)

    ny = bytearray()
    vyer, acc = [], []

    def lagg(data, typ, komp, antal_el, extra=None, mal=None):
        ny.extend(b"\0" * (-len(ny) % 4))
        vyer.append({"buffer": 0, "byteOffset": len(ny), "byteLength": len(data), **({"target": mal} if mal else {})})
        ny.extend(data)
        a = {"bufferView": len(vyer) - 1, "componentType": komp, "count": antal_el, "type": typ}
        if extra:
            a.update(extra)
        acc.append(a)
        return len(acc) - 1

    def heltal(i, typ, komp, fmt, skala):
        v = accessor(j, binar, i)
        lag = -skala if fmt in "bh" else 0
        data = struct.pack("<" + fmt * (len(v) * ANTAL[typ]),
                           *[max(lag, min(skala, round(q * skala))) for r in v for q in r])
        return lagg(data, typ, komp, len(v), {"normalized": True}, 34962)

    pos = accessor(j, binar, pr["attributes"]["POSITION"])
    if max(abs(q) for r in pos for q in r) > 1.0:
        sys.exit(f"{namn}: positioner utanför ±1 — kan inte lagras som normaliserade heltal")
    attr = {"POSITION": heltal(pr["attributes"]["POSITION"], "VEC3", 5122, "h", 32767),
            "NORMAL": heltal(pr["attributes"]["NORMAL"], "VEC3", 5120, "b", 127),
            "TEXCOORD_0": heltal(pr["attributes"]["TEXCOORD_0"], "VEC2", 5123, "H", 65535)}
    idx = [r[0] for r in accessor(j, binar, pr["indices"])]
    if max(idx) > 65535:
        sys.exit(f"{namn}: för många hörn för 16-bitars index")
    index = lagg(struct.pack("<%dH" % len(idx), *idx), "SCALAR", 5123, len(idx), None, 34963)
    j2 = {"asset": {"version": "2.0", "generator": "UBRF tools/gor-inredning.py"},
          "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0}],
          "meshes": [{"primitives": [{"attributes": attr, "indices": index}]}],
          "accessors": acc, "bufferViews": vyer, "buffers": [{"byteLength": len(ny)}],
          "extras": {"ubrf": {"textur": ut_tex.name, "kalla": uppgift}}}
    ut_glb = ROT / f"assets/modeller/inred-{namn}.glb"
    ut_glb.write_bytes(skriv_glb(j2, bytes(ny)))
    print(f"  {ut_glb.relative_to(ROT)}: {ut_glb.stat().st_size} byte · {len(pos)} hörn · {len(idx) // 3} trianglar"
          f" · bild {ut_tex.stat().st_size} byte")


if __name__ == "__main__":
    for namn in (sys.argv[1:] or list(FORMAL)):
        if not (ROT / f"assets/modeller/kalla/inred-{namn}-tripo.glb").exists():
            print(f"  {namn}: källan saknas, hoppar över")
            continue
        gor(namn, *FORMAL[namn])
