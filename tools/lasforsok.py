"""Nya forsok pa LASANDE anrop mot Roblox (#499).

Roblox svarar ibland 503 en enda gang. Det ar inget besked om spelet, men
det fallde runtime-grinden. En lasning ar ofarlig att gora om, sa den far
ett begransat antal forsok. Bestar felet ar grinden lika rod som forut.

SKRIVANDE ANROP GAR ALDRIG HIT. En publicering eller ett startat prov kan
ha gatt igenom trots felsvaret, och ett andra forsok gor det tva ganger.
"""
import http.client
import time
import urllib.error

#[[ Vila i sekunder fore forsok 2, 3 och 4. ]]
VILOR = (2, 5, 10)
#[[ 0 ar natverksfel i `anrop`. 401, 403 och 404 ar riktiga besked. ]]
TILLFALLIGA = frozenset((0, 429, 500, 502, 503, 504))


def _las(las, tillfalligt, sov):
    for vila in VILOR:
        svar, fel = None, None
        try:
            svar = las()
        except (OSError, http.client.HTTPException) as e:
            fel = e
        orsak = tillfalligt(svar, fel)
        if orsak is None:
            if fel is not None:
                raise fel
            return svar
        print("  lasningen gav %s, nytt forsok om %d s" % (orsak, vila))
        (sov or time.sleep)(vila)
    return las()


def med_status(las, sov=None):
    """`las` ger (status, text). Sista svaret lamnas ut som det ar."""
    def tillfalligt(svar, fel):
        if fel is not None:
            return None
        return "HTTP %s" % svar[0] if svar[0] in TILLFALLIGA else None
    return _las(las, tillfalligt, sov)


def med_undantag(las, sov=None):
    """`las` kastar vid fel, som urlopen. Sista felet kastas vidare."""
    def tillfalligt(_svar, fel):
        if fel is None:
            return None
        if isinstance(fel, urllib.error.HTTPError):
            return "HTTP %s" % fel.code if fel.code in TILLFALLIGA else None
        return "natverksfel (%s)" % type(fel).__name__
    return _las(las, tillfalligt, sov)
