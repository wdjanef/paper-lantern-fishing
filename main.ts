// Paper Lantern Night Fishing — harness entry (Node 22, stdlib only).
// Copies the static game and screenshots into the output directory and
// builds the judging dossier with the kit's caps. The dossier bytes are
// written verbatim: JSON.stringify on a Uint8Array would expand every
// byte into a decimal number and blow the size cap several times over.
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DossierError,
  type DossierCaps,
} from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(root, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(root, "screenshots"))) {
  cpSync(join(root, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// Scorer gate caps for this competition: dossier at most 1,572,864
// bytes in total, text capped at 163840, at most 4 screenshots of at
// most 262144 bytes each.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  if (dossier.byteLength >= 1572864) {
    console.error("Dossier too large:", dossier.byteLength, ">= 1572864");
    process.exit(1);
  }
  writeFileSync(join(out, "dossier.json"), dossier);
  console.log("Paper Lantern Night Fishing dossier built:", dossier.byteLength,
    "bytes, cap 1572864 (kit DOSSIER_MAX_BYTES", DOSSIER_MAX_BYTES + ")");
} catch (err) {
  if (err instanceof DossierError) {
    console.error("Dossier refused:", err.message);
    process.exit(1);
  }
  throw err;
}
