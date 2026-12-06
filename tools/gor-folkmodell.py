"""Gör spelets personmodeller ur Tripo-GLB:er (2026-12-06).

Tobias 2026-12-06: ryttaren och alla personer ska vara mänskliga i
stället för klossar — en AI-modell som Jack, för alla personer, som
standard. Två modeller, båda riggade (mixamo-skelett) med Tripos färdiga
«idle» och «walk»:

  ryttare     hjälm, ridkavaj, ridbyxor, ridstövlar — du och andra elever
  instruktor  utan hjälm, fleecejacka, ridbyxor, stövlar — Ugneta och
              stallfolket

Källorna ligger oförändrade under assets/modeller/kalla/. Ut kommer, per
modell:

  assets/modeller/folk-<namn>.glb   geometri, skelett, animation och en
      egen hörnattribut `_REGION` (vilken klädsel hörnet hör till);
  assets/textures/folk-<namn>.jpg   bilden nerskalad till 512×512.

STORLEKEN: Tripos animationer är bakade i 30 rutor/s, också för kanaler
som aldrig ändras. Varje kanal samplas här om (gång 15, vila 10 rutor/s),
och en kanal som är konstant blir EN nyckel. Vikterna lagras som bytes
och UV som 16-bitars heltal, båda normaliserade (tillåtet i glTF).

REGIONERNA låter spelet färga om kläderna efter karaktärsskaparen
(kavaj, byxa, hjälm, hy, hår) utan att röra texturens skuggor och veck:
varje hörn får en region ur sitt dominanta ben, och där benet bär flera
plagg (höften, nacken, huvudet, händerna) avgörs regionen av texturens
färg i hörnets UV mot referensfärger ur entydiga hörn. Regionernas
medelfärg sparas i extras.ubrf.ref — spelet färgar med förhållandet
mål/ref.

Kör: <venv med Pillow>/python tools/gor-folkmodell.py
"""
import io
import json
import math
import struct
import sys
from pathlib import Path

from PIL import Image

ROT = Path(__file__).resolve().parent.parent
MODELLER = {
    "ryttare": {"kalla": "ryttare-tripo.glb", "har_hjalm": True,
                "uppgifter": "Tripo3D 2026-12-06: modell 60175820, rigg 56c491ef (mixamo), idle+walk bd255e41"},
    "instruktor": {"kalla": "instruktor-tripo.glb", "har_hjalm": False,
                   "uppgifter": "Tripo3D 2026-12-06: modell 6222042d, rigg f926eb8a (mixamo), idle+walk 723980ba"},
}
SIDA = 512
FPS = {"walk": 15, "idle": 10}       # rutor/s per animation
REG = {"annat": 0, "kavaj": 1, "byxa": 2, "stovel": 3, "hy": 4, "hjalm": 5, "har": 6}

KOMP = {5120: "b", 5121: "B", 5122: "h", 5123: "H", 5125: "I", 5126: "f"}
ANTAL = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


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
    ut = []
    for n in range(a["count"]):
        o = start + n * steg
        ut.append(struct.unpack_from("<" + f * k, binar, o))
    return ut


def mat_inv_affin(m):
    """Invers av en affin 4×4 i kolumnordning (glTF)."""
    a = [[m[c * 4 + r] for c in range(4)] for r in range(4)]
    R = [row[:3] for row in a[:3]]
    t = [a[0][3], a[1][3], a[2][3]]
    det = (R[0][0] * (R[1][1] * R[2][2] - R[1][2] * R[2][1])
           - R[0][1] * (R[1][0] * R[2][2] - R[1][2] * R[2][0])
           + R[0][2] * (R[1][0] * R[2][1] - R[1][1] * R[2][0]))
    inv = [[0] * 3 for _ in range(3)]
    for r in range(3):
        for c in range(3):
            m1 = [[R[i][j] for j in range(3) if j != r] for i in range(3) if i != c]
            inv[r][c] = ((-1) ** (r + c)) * (m1[0][0] * m1[1][1] - m1[0][1] * m1[1][0]) / det
    ti = [-sum(inv[r][c] * t[c] for c in range(3)) for r in range(3)]
    return [inv[0][0], inv[1][0], inv[2][0], 0, inv[0][1], inv[1][1], inv[2][1], 0,
            inv[0][2], inv[1][2], inv[2][2], 0, ti[0], ti[1], ti[2], 1]


def regioner(j, binar, bild, har_hjalm):
    """En region per hörn (se modulens rubrik) och regionernas medelfärg."""
    pr = j["meshes"][0]["primitives"][0]["attributes"]
    pos = accessor(j, binar, pr["POSITION"])
    uv = accessor(j, binar, pr["TEXCOORD_0"])
    led = accessor(j, binar, pr["JOINTS_0"])
    vikt = accessor(j, binar, pr["WEIGHTS_0"])
    skin = j["skins"][0]
    namn = [j["nodes"][i].get("name", "").replace("mixamorig:", "") for i in skin["joints"]]
    ibm = accessor(j, binar, skin["inverseBindMatrices"])
    huvud = namn.index("Head")
    huvudY = mat_inv_affin(ibm[huvud])[13]
    B, H = bild.size
    px = bild.load()

    def farg(v):
        u, w = uv[v]
        return px[min(B - 1, max(0, int(u * B))), min(H - 1, max(0, int(w * H)))]

    def dominant(v):
        k = max(range(4), key=lambda i: vikt[v][i])
        return namn[led[v][k]]

    # 1. Entydiga hörn ger referensfärgerna.
    def grupp(n):
        if n.startswith("Spine") or "Shoulder" in n or n.endswith("Arm") or n.endswith("ForeArm"):
            return "kavaj"
        if n.endswith("UpLeg"):
            return "byxa"
        if n.endswith("Foot") or n.endswith("ToeBase") or (n.endswith("Leg") and not n.endswith("UpLeg")):
            return "stovel"
        return None
    samlat = {}
    reg = [0] * len(pos)
    for v in range(len(pos)):
        g = grupp(dominant(v))
        if g:
            reg[v] = REG[g]
            samlat.setdefault(g, []).append(farg(v))
    # Ansiktet: huvudhörn under ögonhöjd, framåt (+X). Huvudets topp: över.
    for v in range(len(pos)):
        if dominant(v) == "Head":
            x, y, z = pos[v]
            if y < huvudY + 0.07 and x > 0.03:
                samlat.setdefault("hy", []).append(farg(v))
            elif y > huvudY + 0.10:
                samlat.setdefault("hjalm" if har_hjalm else "har", []).append(farg(v))
    med = {k: tuple(sum(c[i] for c in v) / len(v) for i in range(3)) for k, v in samlat.items() if v}

    # 2. De tvetydiga benen: närmaste referensfärg bland rimliga plagg.
    kandidater = {"Hips": ["kavaj", "byxa"], "Neck": ["kavaj", "hy"],
                  "Head": ["hy", "hjalm" if har_hjalm else "har"],
                  "LeftHand": ["hy", "kavaj"], "RightHand": ["hy", "kavaj"]}
    for v in range(len(pos)):
        d = dominant(v)
        if d in kandidater:
            c = farg(v)
            bast = min((k for k in kandidater[d] if k in med),
                       key=lambda k: sum((c[i] - med[k][i]) ** 2 for i in range(3)), default=None)
            reg[v] = REG[bast] if bast else 0
    # 3. Medelfärgen per region, ur alla hörn som till slut hamnade där.
    summa = {}
    for v in range(len(pos)):
        if reg[v]:
            summa.setdefault(reg[v], []).append(farg(v))
    namn_av = {i: k for k, i in REG.items()}
    ref = {namn_av[r]: "#%02X%02X%02X" % tuple(round(sum(c[i] for c in v) / len(v)) for i in range(3))
           for r, v in summa.items()}
    antal = {namn_av[r]: len(v) for r, v in summa.items()}
    return reg, ref, antal


def omsampla(j, binar):
    fps_for = lambda namn: FPS.get(namn, 15)
    """Animationerna i FPS rutor/s; konstanta kanaler blir en nyckel.
    Returnerar nya (accessors, bufferViews, ny binär) för animationerna."""
    ut = []
    for an in j["animations"]:
        fps = fps_for(an["name"])
        nya_s = []
        for c in an["channels"]:
            s = an["samplers"][c["sampler"]]
            t = [v[0] for v in accessor(j, binar, s["input"])]
            v = accessor(j, binar, s["output"])
            d = len(v[0])
            langd = t[-1] - t[0]
            if all(max(abs(a - b) for a, b in zip(v[0], x)) < 1e-4 for x in v):
                tider, varden = [t[0]], [v[0]]
            else:
                n = max(2, int(round(langd * fps)) + 1)
                tider, varden = [], []
                k = 0
                for i in range(n):
                    tt = t[0] + langd * i / (n - 1)
                    while k < len(t) - 2 and t[k + 1] < tt:
                        k += 1
                    a = 0 if t[k + 1] == t[k] else min(1, max(0, (tt - t[k]) / (t[k + 1] - t[k])))
                    x, y = v[k], v[k + 1]
                    if d == 4 and sum(p * q for p, q in zip(x, y)) < 0:
                        y = tuple(-q for q in y)
                    r = [p * (1 - a) + q * a for p, q in zip(x, y)]
                    if d == 4:
                        l = math.sqrt(sum(q * q for q in r)) or 1
                        r = [q / l for q in r]
                    tider.append(tt)
                    varden.append(r)
            nya_s.append((c["target"], tider, varden))
        ut.append((an["name"], nya_s))
    return ut


def gor(namn, inst):
    rå = (ROT / "assets/modeller/kalla" / inst["kalla"]).read_bytes()
    j, binar = las_glb(rå)
    bild_bv = j["images"][0]["bufferView"]
    bv = j["bufferViews"][bild_bv]
    o = bv.get("byteOffset", 0)
    bild = Image.open(io.BytesIO(binar[o:o + bv["byteLength"]])).convert("RGB")
    ut_tex = ROT / f"assets/textures/folk-{namn}.jpg"
    bild.resize((SIDA, SIDA), Image.LANCZOS).save(ut_tex, quality=85, optimize=True)

    reg, ref, antal = regioner(j, binar, bild, inst["har_hjalm"])
    anim = omsampla(j, binar)

    # Bygg en ny buffert: geometrin och skinnet som de är, plus _REGION,
    # plus de omsamplade animationerna.
    pr = j["meshes"][0]["primitives"][0]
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

    def kopiera(i):
        a = j["accessors"][i]
        v = j["bufferViews"][a["bufferView"]]
        s = v.get("byteOffset", 0) + a.get("byteOffset", 0)
        el = struct.calcsize(KOMP[a["componentType"]]) * ANTAL[a["type"]]
        if v.get("byteStride") and v["byteStride"] != el:
            sys.exit("GLB med stride stöds inte här")
        data = binar[s:s + el * a["count"]]
        extra = {k: a[k] for k in ("min", "max", "normalized") if k in a}
        return lagg(data, a["type"], a["componentType"], a["count"], extra, v.get("target"))

    def kvantisera(i, typ, komp, fmt, skala):
        """Normaliserade heltal i stället för flyttal (glTF tillåter det för
        vikter och UV). Läsaren i src/modell.js delar tillbaka."""
        v = accessor(j, binar, i)
        k = ANTAL[typ]
        data = struct.pack("<" + fmt * (len(v) * k), *[max(0, min(skala, round(q * skala))) for r in v for q in r])
        return lagg(data, typ, komp, len(v), {"normalized": True}, 34962)

    attr = {}
    for k, i in pr["attributes"].items():
        if k == "WEIGHTS_0":
            attr[k] = kvantisera(i, "VEC4", 5121, "B", 255)
        elif k == "TEXCOORD_0":
            attr[k] = kvantisera(i, "VEC2", 5123, "H", 65535)
        else:
            attr[k] = kopiera(i)
    attr["_REGION"] = lagg(bytes(reg), "SCALAR", 5121, len(reg))
    index = kopiera(pr["indices"])
    ibm = kopiera(j["skins"][0]["inverseBindMatrices"])
    nya_anim = []
    for an_namn, kan in anim:
        samplers, channels = [], []
        for target, tider, varden in kan:
            ti = lagg(struct.pack("<%df" % len(tider), *tider), "SCALAR", 5126, len(tider),
                      {"min": [tider[0]], "max": [tider[-1]]})
            d = len(varden[0])
            vo = lagg(struct.pack("<%df" % (len(varden) * d), *[q for r in varden for q in r]),
                      {3: "VEC3", 4: "VEC4"}[d], 5126, len(varden))
            samplers.append({"input": ti, "output": vo, "interpolation": "LINEAR"})
            channels.append({"sampler": len(samplers) - 1, "target": target})
        nya_anim.append({"name": an_namn, "samplers": samplers, "channels": channels})
    j2 = {"asset": {"version": "2.0", "generator": "UBRF tools/gor-folkmodell.py"},
          "scene": 0, "scenes": j["scenes"], "nodes": j["nodes"],
          "meshes": [{"primitives": [{"attributes": attr, "indices": index}]}],
          "skins": [dict(j["skins"][0], inverseBindMatrices=ibm)],
          "animations": nya_anim, "accessors": acc, "bufferViews": vyer,
          "buffers": [{"byteLength": len(ny)}],
          "extras": {"ubrf": {"textur": ut_tex.name, "ref": ref, "kalla": inst["uppgifter"]}}}
    for n in j2["nodes"]:
        if "mesh" in n:
            n["mesh"] = 0
    ut_glb = ROT / f"assets/modeller/folk-{namn}.glb"
    ut_glb.write_bytes(skriv_glb(j2, bytes(ny)))
    print(f"  {ut_glb.relative_to(ROT)}: {ut_glb.stat().st_size} byte · regioner {antal} · ref {ref}")
    print(f"  {ut_tex.relative_to(ROT)}: {ut_tex.stat().st_size} byte")


if __name__ == "__main__":
    for namn, inst in MODELLER.items():
        gor(namn, inst)
