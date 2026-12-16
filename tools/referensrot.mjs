/* Var referensmedia ligger (flyttplanen steg 3). Samma regler som
   tools/referensrot.py: foton och filmer under references/ läses från
   UBRF_REFERENSER om den är satt, annars från references/ i repot.
   Textfiler läses alltid ur repot. Satt men saknad rot avbryter (fail closed). */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MEDIA = new Set([".jpg", ".jpeg", ".png", ".mov", ".mp4"]);

export function mediaRot() {
  const v = process.env.UBRF_REFERENSER;
  if (!v) return path.join(ROT, "references");
  const p = path.isAbsolute(v) ? v : path.join(ROT, v);
  if (!fs.existsSync(p) || !fs.statSync(p).isDirectory()) {
    console.error(`REFERENSROT SAKNAS: UBRF_REFERENSER=${v} är ingen katalog. Referensmedia hämtas inte från den publika kopian när roten är satt.`);
    process.exit(2);
  }
  return p;
}

export function arMedia(s) {
  return s.startsWith("references/") && MEDIA.has(path.extname(s).toLowerCase());
}

export function referensfil(s) {
  return arMedia(s) ? path.join(mediaRot(), s.slice("references/".length)) : path.join(ROT, s);
}
