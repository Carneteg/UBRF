#!/usr/bin/env python3
"""Ritar stallgångens fem material som egna, sömlösa rutor (ART_STYLE steg 2).

Rutorna är HELT ritade av den här koden: ingen pixel kommer ur ett foto, och
verktyget öppnar inga bilder. Fotona har bara använts för att se HUR ytan är
uppbyggd (I-formad marksten i förskjutna rader, stående brädor, vågplåt,
limträ). Färgen är kortets uppmätta värde (IDENTITET i src/site.js).

Alla rutor är kvadratiska, för Roblox har ETT mått per ruta (StudsPerTile).
Samma filer används därför på webben och i Roblox. `meter` ska vara samma tal
som i V3D_FOTO (src/varld3d.js) och i roblox/src/server/Ytmaterial.luau.
Mått och slitage är [antagande].

Kör (en Python med Pillow och numpy):
    python3 tools/gor-egna-material.py            skriver assets/textures/
    python3 tools/gor-egna-material.py --ut DIR   skriver till en annan mapp
"""
import argparse
import pathlib

import numpy as np
from PIL import Image

ROT = pathlib.Path(__file__).resolve().parent.parent
N = 512

MATERIAL = {
    # I-sten (behaton) 200 × 165 mm: 6 rader i bredd, 5 stenar på längden.
    "stall-marksten.jpg": {"kort": "#867D6C", "meter": 1.0},
    # Sex stående brädor à 12 cm.
    "stall-boxpanel.jpg": {"kort": "#454A4F", "meter": 0.72},
    "stall-galv.jpg": {"kort": "#9A9B93", "meter": 0.48},
    # Tolv vågor à 25 cm, längs med rutans höjd.
    "stall-takplat.jpg": {"kort": "#70716E", "meter": 3.0},
    "stall-limtra.jpg": {"kort": "#AD8A70", "meter": 1.6},
}

V, U = np.meshgrid((np.arange(N) + .5) / N, (np.arange(N) + .5) / N, indexing="ij")


def falt(rng, nu, nv, u=U, v=V):
    """Mjukt brus med nu × nv rutor som går runt i kanterna. Värden 0–1."""
    g = rng.random((nv, nu))
    x, y = (u % 1) * nu, (v % 1) * nv
    i, j = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - i, y - j
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    i, j, i1, j1 = i % nu, j % nv, (i + 1) % nu, (j + 1) % nv
    return ((g[j, i] * (1 - fx) + g[j, i1] * fx) * (1 - fy)
            + (g[j1, i] * (1 - fx) + g[j1, i1] * fx) * fy)


def mjuk(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def marksten(rng):
    kol, rad = 6, 5
    x, y = U * kol, V * rad
    # Fogen mellan två kolumner går i sicksack: stenen är bred i ändarna och
    # smal i midjan, och grannkolumnen ligger en halv sten förskjuten.
    def utslag(yy):
        d = np.abs((yy % 1) - .5)              # 0 i midjan, 0,5 i änden
        return .085 * (2 * mjuk(.19, .31, d) - 1)
    k = np.floor(x)
    # Fogen vid heltalet i följer kolumnen till vänster om den (i − 1).
    def fog(i):
        return i + utslag(y + .5 * ((i - 1) % 2))
    k = np.where(x < fog(k), k - 1, k)
    k = np.where(x >= fog(k + 1), k + 1, k)
    lok = y + .5 * (k % 2)
    r = np.floor(lok)
    dx = np.minimum(x - fog(k), fog(k + 1) - x) / kol
    dy = np.minimum(lok - r, 1 - (lok - r)) / rad
    d = np.minimum(dx, dy)                     # avstånd till fogen, i meter
    kk, rr = (k % kol).astype(int), (r % rad).astype(int)
    ton = rng.normal(0, 1, (rad, kol))[rr, kk]
    varme = rng.normal(0, 1, (rad, kol))[rr, kk]
    l = 7 * ton + 13 * (falt(rng, 170, 170) - .5) + 9 * (falt(rng, 60, 60) - .5)
    l += 12 * (falt(rng, 9, 9) - .5)
    # Fasad kant: ljus mot övre fogen, mörk mot den nedre.
    kant = 1 - mjuk(.002, .010, d)
    l += kant * np.where(lok - r < .5, 7, -11)
    l -= 44 * (1 - mjuk(.0012, .0034, d))
    # Enstaka ljusa spånkorn. Få, så att rutan inte syns upprepas.
    korn = falt(rng, 120, 120)
    l += 20 * mjuk(.985, .999, korn)
    return l, .9 * varme


def boxpanel(rng):
    x = U * 6
    b = np.floor(x).astype(int) % 6
    ton = rng.normal(0, 1, 6)[b]
    skift = rng.random(6)[b]
    fiber = falt(rng, 150, 5, U, V + skift) - .5
    l = 3.2 * ton + 8 * fiber + 5 * (falt(rng, 24, 3, U, V + skift) - .5)
    l += 5 * (falt(rng, 5, 5) - .5) + 3 * (falt(rng, 200, 200) - .5)
    d = np.minimum(x % 1, 1 - x % 1) * .12
    l += 9 * (1 - mjuk(.0015, .006, d)) * np.where(x % 1 < .5, 1, -.7)
    l -= 34 * (1 - mjuk(.0009, .0024, d))
    return l, .8 * ton


def galv(rng):
    # Zinkens blommönster: oregelbundna flak med var sin ton.
    n = 170
    p = rng.random((n, 2))
    t = rng.normal(0, 1, n)
    bast, val = np.full((N, N), 9.), np.zeros((N, N))
    u = U + .018 * (falt(rng, 22, 22) - .5)
    v = V + .018 * (falt(rng, 22, 22) - .5)
    for (px, py), ton in zip(p, t):
        dx, dy = np.abs(u - px), np.abs(v - py)
        dx, dy = np.minimum(dx, 1 - dx), np.minimum(dy, 1 - dy)
        dist = dx * dx + dy * dy
        nar = dist < bast
        bast, val = np.where(nar, dist, bast), np.where(nar, ton, val)
    l = 2.1 * val + 9 * (falt(rng, 6, 6) - .5) + 5 * (falt(rng, 130, 130) - .5)
    return l, 1.6 * (falt(rng, 4, 4) - .5)


def takplat(rng):
    # Vågorna löper längs med stallet, tvärs över takstolarna: på
    # stall-inne-05 och IMG_0153. Rutans höjd ligger längs stallet.
    f = (U * 12) % 1
    # Trapetsprofil sedd underifrån: ljus ovansida, skugga i rännan.
    topp = mjuk(.05, .14, f) * (1 - mjuk(.46, .55, f))
    l = 30 * topp - 15
    l += 15 * np.exp(-((f - .13) / .035) ** 2) - 20 * np.exp(-((f - .56) / .05) ** 2)
    l += 7 * (falt(rng, 24, 3) - .5) + 4 * (falt(rng, 160, 160) - .5)
    # Skarven mellan två plåtar, en gång per ruta.
    l -= 13 * (1 - mjuk(.0006, .0018, np.minimum(V, 1 - V)))
    return l, np.zeros((N, N))


def limtra(rng):
    lam = 36
    r = np.floor(V * lam).astype(int) % lam
    ton = rng.normal(0, 1, lam)[r]
    varme = rng.normal(0, 1, lam)[r]
    skift = rng.random(lam)[r]
    vag = V + .004 * (falt(rng, 5, 9) - .5)
    ador = falt(rng, 4, 200, U + skift, vag) - .5
    l = 3.2 * ton + 10 * ador + 6 * (falt(rng, 10, 90, U + skift, vag) - .5)
    l += 4 * (falt(rng, 220, 220) - .5)
    f = (V * lam) % 1
    l -= 9 * (1 - mjuk(.03, .10, np.minimum(f, 1 - f)))
    return l, 1.1 * varme


RITARE = {"stall-marksten.jpg": marksten, "stall-boxpanel.jpg": boxpanel, "stall-galv.jpg": galv,
          "stall-takplat.jpg": takplat, "stall-limtra.jpg": limtra}


def rita(fil):
    rng = np.random.default_rng(sum(map(ord, fil)))
    l, varm = RITARE[fil](rng)
    l, varm = l - l.mean(), varm - varm.mean()
    kort = [int(MATERIAL[fil]["kort"][i:i + 2], 16) for i in (1, 3, 5)]
    # Skala med kortets färg, så att skuggor och ljus behåller nyansen.
    grund = max(sum(kort) / 3, 60)
    bild = np.stack([k * (1 + l / grund) + v for k, v in zip(kort, (varm, 0 * varm, -varm))], -1)
    bild += np.array(kort) - bild.mean((0, 1))
    return Image.fromarray(np.clip(np.rint(bild), 0, 255).astype(np.uint8))


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--ut", type=pathlib.Path, default=ROT / "assets" / "textures")
    ut = a.parse_args().ut
    ut.mkdir(parents=True, exist_ok=True)
    for fil, m in MATERIAL.items():
        rita(fil).save(ut / fil, quality=84, optimize=True, subsampling=0)
        print(f"{fil}: {(ut / fil).stat().st_size / 1000:.0f} kB, {m['meter']} m per ruta, kort {m['kort']}")
