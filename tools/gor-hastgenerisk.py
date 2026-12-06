"""Gör spelets gemensamma hästmodell ur en Tripo-GLB (2026-12-06).

Tobias 2026-12-06: hästarna ska vara AI-modeller som standard, som
personerna. EN modell bär alla skolhästar: en atletisk varmblodshäst ur
Tripo3D (text till 3D med ~8 000 ytor, sedan fyrbent rigg; posten
`sport`). Ponnyerna har en egen (`ponny`). Den tidigare, tyngre
hästmodellen (`generisk`) togs bort 2026-12-06 (Tobias: den atletiska
ersätter den). Varje
häst får sin egen päls, man, bläs och sina strumpor genom hörnfärger —
samma sätt som personernas kläder (tools/gor-folkmodell.py).

Modellen har INGEN animation. Benen, halsen och svansen styrs i spelet
av den procedurella gångarten (src/scen3d.js, s3BenPunkter och
s3HuvudLokal), så att fotföljden i skritt, trav och galopp fortsatt är
GANGFAS-tabellens och inte en animations [antagande].

Ut kommer:

  assets/modeller/hast-{namn}.glb     geometri och skelett, plus en egen
      hörnattribut `_REGION` (päls, man, hov, bläs, strumpa per ben);
  assets/textures/hast-{namn}.jpg     en NEUTRAL bild: gråskala, och
      delad med sin egen suddade kopia så att bara den fina strukturen
      står kvar (hårens riktning, ögon, näsborrar). Den genererade
      hästens äppelmönster och mörka ben tas därmed bort — annars hade
      varje häst i stallet fått dem.

REGIONERNA, ur hörnets dominanta ben och läge i vilan (modellens rum:
Y upp, hästen vänd mot −Z, marken y = 0):
  hov       ett benhörn under HOV_Y;
  strumpaN  ett benhörn under STRUMPA_Y — N är spelets benindex
            (GANGBEN: 0 LF, 1 RF, 2 LH, 3 RH). Spelet lägger modellens
            +X på sin +Z-sida, där LF och LH står (BEN_FASTE);
  man       svansens ben, och halsens/huvudets hörn längs mittlinjen
            ovanför halsens överlinje (manen och pannluggen);
  blas      ansiktets framsida längs mittlinjen;
  pals      resten.
Gränserna är uppmätta i modellen och är [antagande] i förhållande till
en verklig häst.

Kör: <venv med Pillow>/python tools/gor-hastgenerisk.py [sport] [ponny]
"""
import io
import json
import struct
import sys
from pathlib import Path

from PIL import Image, ImageFilter, ImageOps

ROT = Path(__file__).resolve().parent.parent
# En post per modell. Gränserna är uppmätta i respektive modell (modellens
# rum: Y upp, vänd mot −Z, marken y = 0) och är [antagande] mot en verklig
# häst. `blas_z`/`blas_y`: ansiktets framsida; `man_z`: manens främre gräns.
MODELLER = {
    "ponny": {"kalla": "hast-ponny-tripo.glb", "d": 1, "hov_y": 0.034, "strumpa_y": 0.11,
              "blas_f": 0.41, "blas_y": 0.60, "man_f": 0.36, "man_x": 0.045,
              "ben": {"0_Right_Limb_": 0, "0_Left_Limb_": 1, "Spine_4": 2, "bone_6": 2, "bone_7": 2, "bone_8": 2, "1_Left_Limb_": 3},
              "svans": ["1_Right_Limb_0", "1_Right_Limb_1"], "hals": ["bone_23", "Head_0", "Head_1", "Head_2"],
              "huvud": ["Head_1", "Head_2"],
              "uppgifter": "Tripo3D 2026-12-06: modell c15abc7b (text till 3D, ~10k trianglar, ponny), fyrbent rigg d849d63b; ingen animation"},
    "sport": {"kalla": "hast-sport-tripo.glb", "d": 1, "hov_y": 0.034, "strumpa_y": 0.13,
              "blas_f": 0.40, "blas_y": 0.60, "man_f": 0.40, "man_x": 0.03,
              "ben": {"bone_9": 0, "bone_10": 0, "bone_11": 0, "0_Left_Limb_": 1, "0_Right_Limb_": 2, "1_Left_Limb_": 3},
              "svans": ["bone_20", "Tail_0", "1_Right_Limb_0"], "hals": ["Spine_2", "Head_0", "Head_1"],
              "huvud": ["Head_0", "Head_1"],
              "svans_form": {"dock_y": 0.46, "smal_x": 0.80, "spets_fran": 0.32, "spets_till": 0.06, "spets_min": 0.28},
              "uppgifter": "Tripo3D 2026-12-06: modell 63db882c (text till 3D, ~8k ytor, atletisk varmblodshäst), fyrbent rigg cabe5c8b (tredje försöket; de två första saknade ben); ingen animation"},
}
# `d` är modellens framåt längs Z; `*_f` mäts framåt (d·z). `ben` ger
# spelets benindex (GANGBEN) per bennamn eller namnprefix.
SIDA = 512
REGIONER = ["annat", "pals", "man", "hov", "blas", "strumpa0", "strumpa1", "strumpa2", "strumpa3"]
REG = {n: i for i, n in enumerate(REGIONER)}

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
    return [struct.unpack_from("<" + f * k, binar, start + n * steg) for n in range(a["count"])]


def neutral_bild(bild, uv, idx):
    """Gråskala delad med sin suddade kopia: storskaliga fläckar och
    färgfält försvinner, fin struktur står kvar. Medelvärdet ~0,8.

    Suddningen räknas BARA inom UV-öarna (en mask ritad ur trianglarna):
    utfyllnaden mellan öarna är mörk, och tas den med blir varje söm en
    mörk linje på hästen. Kontrasten mjukas till 60 % och allt utanför
    öarna sätts till medelnivån."""
    from PIL import ImageDraw
    g = ImageOps.grayscale(bild).resize((SIDA, SIDA), Image.LANCZOS)
    mask = Image.new("L", (SIDA, SIDA), 0)
    d = ImageDraw.Draw(mask)
    for t in range(0, len(idx), 3):
        d.polygon([(uv[idx[t + k]][0] * SIDA, uv[idx[t + k]][1] * SIDA) for k in range(3)], fill=255)
    mask = mask.filter(ImageFilter.MaxFilter(3))
    gm = Image.composite(g, Image.new("L", (SIDA, SIDA), 0), mask)
    R = 14
    sg = gm.filter(ImageFilter.GaussianBlur(R)).load()
    sm = mask.filter(ImageFilter.GaussianBlur(R)).load()
    gp, mp = g.load(), mask.load()
    ut = Image.new("L", (SIDA, SIDA), 204)
    op = ut.load()
    for y in range(SIDA):
        for x in range(SIDA):
            if not mp[x, y]:
                continue
            medel = sg[x, y] * 255 / sm[x, y] if sm[x, y] else gp[x, y]
            k = gp[x, y] / max(medel, 12)
            op[x, y] = max(0, min(255, round(204 * (1 + 0.6 * (k - 1)))))
    return ut.convert("RGB")


def glans_bild(bild, uv, idx, nor, reg):
    """PÄLSENS GLANS (Tobias 2026-12-06: «snyggare päls och man»). En
    välskött häst glänser där ljuset faller uppifrån — rygg, kors, bog,
    halskam — och är mörkare under buken. Det bakas in som en ljushet per
    triangel ur dess normal i vilan (modellens Y upp): +28 % rakt uppåt,
    −15 % rakt nedåt, mjukt övertonat. Man, svans, hovar och bläs rörs
    inte. Spelet färgar bilden med pälsfärgen, så glansen blir pälsens
    egen ljusare ton. Talen är [antagande]."""
    from PIL import ImageDraw
    karta = Image.new("L", (SIDA, SIDA), 128)
    d = ImageDraw.Draw(karta)
    utan = {REG["man"], REG["hov"], REG["blas"]}
    for t in range(0, len(idx), 3):
        tri = [idx[t + k] for k in range(3)]
        if any(reg[v] in utan for v in tri):
            continue
        ny = sum(nor[v][1] for v in tri) / 3
        upp = max(0.0, min(1.0, (ny - 0.25) / 0.75)) ** 1.3
        ned = max(0.0, min(1.0, (-ny - 0.35) / 0.65))
        v = round(128 * (1 + 0.28 * upp - 0.15 * ned))
        d.polygon([(uv[k][0] * SIDA, uv[k][1] * SIDA) for k in tri], fill=v)
    karta = karta.filter(ImageFilter.GaussianBlur(5))
    kp, bp = karta.load(), bild.load()
    for y in range(SIDA):
        for x in range(SIDA):
            f = kp[x, y] / 128
            if f != 1:
                r, g, b_ = bp[x, y]
                bp[x, y] = (min(255, round(r * f)), min(255, round(g * f)), min(255, round(b_ * f)))
    return bild


def regioner(j, binar, inst):
    pr = j["meshes"][0]["primitives"][0]["attributes"]
    pos = accessor(j, binar, pr["POSITION"])
    nor = accessor(j, binar, pr["NORMAL"])
    led = accessor(j, binar, pr["JOINTS_0"])
    vikt = accessor(j, binar, pr["WEIGHTS_0"])
    skal = 255.0 if j["accessors"][pr["WEIGHTS_0"]]["componentType"] == 5121 else 1.0
    namn = [j["nodes"][i].get("name", "").replace("tripo::", "") for i in j["skins"][0]["joints"]]
    def benindex(n):
        for k, v in inst["ben"].items():
            if n == k or (k.endswith("_") and n.startswith(k)):
                return v
        return None
    ben = {i: benindex(n) for i, n in enumerate(namn) if benindex(n) is not None}
    svans = {i for i, n in enumerate(namn) if n in inst["svans"]}
    hals = {i for i, n in enumerate(namn) if n in inst["hals"]}
    huvud = {i for i, n in enumerate(namn) if n in inst["huvud"]}
    D = inst["d"]
    dom = [l[max(range(4), key=lambda k: w[k])] for l, w in zip(led, vikt)]
    # Halsens överlinje: högsta punkten per 1-cm-skiva längs Z.
    topp = {}
    for p, d in zip(pos, dom):
        if d in hals:
            s = round(p[2] * 100)
            topp[s] = max(topp.get(s, -1), p[1])
    reg = []
    for p, n, d in zip(pos, nor, dom):
        x, y, z = p
        f = D * z                      # hur långt fram, längs modellens framåt
        if d in ben:
            if y < inst["hov_y"]:
                r = "hov"
            elif y < inst["strumpa_y"]:
                r = "strumpa%d" % ben[d]
            else:
                r = "pals"
        elif d in svans:
            r = "man"
        elif d in hals and abs(x) < inst["man_x"] and y > topp.get(round(z * 100), 9) - 0.035 and f < inst["man_f"]:
            r = "man"
        elif d in huvud and abs(x) < 0.016 and f > inst["blas_f"] and (D * n[2] > 0.25 or n[1] > 0.35) and y > inst["blas_y"]:
            r = "blas"
        else:
            r = "pals"
        reg.append(REG[r])
    return reg


def svans_form(j, binar, inst, pos):
    """Svansen ur Tripo är en jämntjock korv med trubbig ände (Tobias
    2026-12-06: «fix the tail»). En hästsvans smalnar mot spetsen. Här
    formas bara HÅRDELEN om — hörn vars dominanta ben är svansens och som
    ligger under svansroten (dock_y): sidled smalnar den till smal_x, och
    från spets_fran ner till spets_till dras tvärsnittet mjukt in mot
    svansens mittlinje till spets_min av sin bredd. Längden, roten,
    skelettet och vikterna ändras inte; gångarten svänger svansen som
    förut. Talen är [antagande], avstämda i bild."""
    f = inst.get("svans_form")
    if not f:
        return pos
    pr = j["meshes"][0]["primitives"][0]["attributes"]
    led = accessor(j, binar, pr["JOINTS_0"])
    vikt = accessor(j, binar, pr["WEIGHTS_0"])
    namn = [j["nodes"][i].get("name", "").replace("tripo::", "") for i in j["skins"][0]["joints"]]
    svans = {i for i, n in enumerate(namn) if n in inst["svans"]}
    dom = [l[max(range(4), key=lambda k: w[k])] for l, w in zip(led, vikt)]
    har = [i for i, (p, d) in enumerate(zip(pos, dom)) if d in svans and p[1] < f["dock_y"]]
    # Mittlinjen: medelläget i x och z per 2-cm-skiva längs höjden.
    skivor = {}
    for i in har:
        k = int(pos[i][1] / 0.02)
        skivor.setdefault(k, []).append(pos[i])
    mitt = {k: (sum(p[0] for p in v) / len(v), sum(p[2] for p in v) / len(v)) for k, v in skivor.items()}
    ny = [list(p) for p in pos]
    for i in har:
        x, y, z = pos[i]
        mx, mz = mitt[int(y / 0.02)]
        t = min(1.0, max(0.0, (f["spets_fran"] - y) / (f["spets_fran"] - f["spets_till"])))
        t = t * t * (3 - 2 * t)                          # mjukt in, mjukt ut
        k = 1.0 - (1.0 - f["spets_min"]) * t
        ny[i][0] = mx + (x - mx) * k * f["smal_x"]
        ny[i][2] = mz + (z - mz) * k
    return [tuple(p) for p in ny]


def gor(namn, inst):
    UT_GLB = ROT / f"assets/modeller/hast-{namn}.glb"
    UT_TEX = ROT / f"assets/textures/hast-{namn}.jpg"
    j, binar = las_glb((ROT / "assets/modeller/kalla" / inst["kalla"]).read_bytes())
    bild_bv = j["images"][0]["bufferView"]
    bv = j["bufferViews"][bild_bv]
    o = bv.get("byteOffset", 0)
    bild = Image.open(io.BytesIO(binar[o:o + bv["byteLength"]])).convert("RGB")
    pr0 = j["meshes"][0]["primitives"][0]
    uv = accessor(j, binar, pr0["attributes"]["TEXCOORD_0"])
    if j["accessors"][pr0["attributes"]["TEXCOORD_0"]]["componentType"] != 5126:
        sys.exit("väntade UV som flyttal i källan")
    idx = [i[0] for i in accessor(j, binar, pr0["indices"])]
    reg = regioner(j, binar, inst)
    nor = accessor(j, binar, pr0["attributes"]["NORMAL"])
    glans_bild(neutral_bild(bild, uv, idx), uv, idx, nor, reg).save(UT_TEX, quality=82, optimize=True)
    antal = {n: reg.count(i) for n, i in REG.items()}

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
        extra = {k: a[k] for k in ("min", "max", "normalized") if k in a}
        return lagg(binar[s:s + el * a["count"]], a["type"], a["componentType"], a["count"], extra, v.get("target"))

    def kvantisera(i, typ, komp, fmt, skala):
        v = accessor(j, binar, i)
        if j["accessors"][i]["componentType"] != 5126:
            return kopiera(i)
        k = ANTAL[typ]
        lag = -skala if fmt in "bh" else 0
        data = struct.pack("<" + fmt * (len(v) * k), *[max(lag, min(skala, round(q * skala))) for r in v for q in r])
        return lagg(data, typ, komp, len(v), {"normalized": True}, 34962)

    attr = {}
    for k, i in pr["attributes"].items():
        if k == "WEIGHTS_0":
            attr[k] = kvantisera(i, "VEC4", 5121, "B", 255)
        elif k == "TEXCOORD_0":
            attr[k] = kvantisera(i, "VEC2", 5123, "H", 65535)
        elif k == "POSITION":
            # Modellen ryms i [-1, 1] (största |koordinat| 0,88): 16 bitar
            # ger 0,03 mm i modellen, under en tiondels millimeter i spelet.
            pos = svans_form(j, binar, inst, accessor(j, binar, i))
            data = struct.pack("<" + "h" * (len(pos) * 3), *[max(-32767, min(32767, round(q * 32767))) for r in pos for q in r])
            attr[k] = lagg(data, "VEC3", 5122, len(pos), {"normalized": True}, 34962)
        elif k == "NORMAL":
            attr[k] = kvantisera(i, "VEC3", 5120, "b", 127)
        else:
            attr[k] = kopiera(i)
    attr["_REGION"] = lagg(bytes(reg), "SCALAR", 5121, len(reg))
    index = kopiera(pr["indices"])
    ibm = kopiera(j["skins"][0]["inverseBindMatrices"])
    # Referensfärgen är bildens medelnivå (204): spelet färgar med mål/ref.
    ref = {n: "#CCCCCC" for n in REGIONER if n != "annat"}
    j2 = {"asset": {"version": "2.0", "generator": "UBRF tools/gor-hastgenerisk.py"},
          "scene": 0, "scenes": j["scenes"], "nodes": j["nodes"],
          "meshes": [{"primitives": [{"attributes": attr, "indices": index}]}],
          "skins": [dict(j["skins"][0], inverseBindMatrices=ibm)],
          "accessors": acc, "bufferViews": vyer, "buffers": [{"byteLength": len(ny)}],
          "extras": {"ubrf": {"textur": UT_TEX.name, "ref": ref, "regioner": REGIONER, "kalla": inst["uppgifter"]}}}
    UT_GLB.write_bytes(skriv_glb(j2, bytes(ny)))
    print(f"  {UT_GLB.relative_to(ROT)}: {UT_GLB.stat().st_size} byte · regioner {antal}")
    print(f"  {UT_TEX.relative_to(ROT)}: {UT_TEX.stat().st_size} byte")


if __name__ == "__main__":
    val = sys.argv[1:] or list(MODELLER)
    for namn in val:
        gor(namn, MODELLER[namn])
