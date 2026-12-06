/* TELEFONER STÖDS INTE (Tobias, 2026-12-06).

   «I en mobil är spelet ospelbart men stöd bara dator och ipad och
   liknande enheter i den storleken.» Beslut samma dag: helt spärrat på
   telefon, och bara i webbspelet — Roblox mobilapp lämnas som den är
   (ett uttryckligt plattformsundantag).

   En TELEFON är här en pekskärm vars kortaste sida är under
   TELEFON_GRANS CSS-pixlar. Gränsen 600 är [antagande]: telefoner ligger
   kring 320–440, den minsta iPaden (mini) på 744. Skärmens mått används,
   inte fönstrets — att vrida telefonen eller krympa ett fönster på en
   dator ändrar ingenting. Utan pekskärm spärras aldrig något, så ett
   litet fönster på en dator fungerar som förut.

   På en telefon visas ett helsidesmeddelande och spelets loop startar
   aldrig (src/game.js läser UBRF_TELEFON). Inget kringgående finns.

   Prov: tools/telefonsparrtest.mjs. */
"use strict";

const TELEFON_GRANS = 600;

function arTelefon(){
  const pek = (typeof matchMedia === "function" && matchMedia("(pointer:coarse)").matches)
    || (navigator.maxTouchPoints || 0) > 0 || "ontouchstart" in window;
  const kort = Math.min(screen.width || 0, screen.height || 0) || Math.min(innerWidth, innerHeight);
  return pek && kort > 0 && kort < TELEFON_GRANS;
}

const UBRF_TELEFON = arTelefon();

if (UBRF_TELEFON) {
  const visa = () => {
    const d = document.createElement("div");
    d.id = "telefonSparr";
    d.setAttribute("role", "alert");
    d.innerHTML =
      '<div class="ts-kort">' +
        '<div class="ts-ikon" aria-hidden="true">🐴</div>' +
        '<h1>Ridskolan spelas på dator eller surfplatta</h1>' +
        '<p>Telefonens skärm är för liten för spelet. Öppna sidan på en dator eller en iPad.</p>' +
        '<p class="ts-en" lang="en">The riding school is played on a computer or a tablet. ' +
        'Please open this page on a computer or an iPad.</p>' +
      '</div>';
    const s = document.createElement("style");
    s.textContent =
      "#telefonSparr{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;" +
      "justify-content:center;padding:24px;background:#1F2A22;color:#F3EFE6;" +
      "font:16px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif;text-align:center}" +
      "#telefonSparr .ts-kort{max-width:420px}" +
      "#telefonSparr .ts-ikon{font-size:44px;margin-bottom:8px}" +
      "#telefonSparr h1{font-size:22px;line-height:1.3;margin:0 0 12px}" +
      "#telefonSparr p{margin:0 0 12px}" +
      "#telefonSparr .ts-en{opacity:.75;font-size:14px}" +
      "body.telefon>*:not(#telefonSparr){display:none!important}";
    document.head.appendChild(s);
    document.body.classList.add("telefon");
    document.body.appendChild(d);
  };
  if (document.body) visa(); else document.addEventListener("DOMContentLoaded", visa, { once: true });
}
