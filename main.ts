// Hand-in program for "Mochi over the Sunspill Isles", the mail
// flight game entered in make.fun's best-flight-game bounty.
// It copies game/ and screenshots/ from beside this file into the
// output directory and writes dossier.json there with the kit's
// vendored library, the exact layout the sealed gate expects.
// Node 22, standard library only, no network, same bytes every run.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The flight itself lives in game/js (islands world, flight model,
// missions, input, sky and terrain painter, aircraft painter, HUD
// and instruments, screens, sound); this file only hands it in.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const GAME_NAME = 'Mochi over the Sunspill Isles';
// Sortie build: rings, mail drops and the runway 36 landing, with
// chase and cockpit views over the painted archipelago.
const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The entry is only the game, its four screenshots, and the dossier.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(GAME_NAME + ': dossier written to ' + out);
} catch (err) {
  console.error(GAME_NAME + ': hand-in refused: ' + (err as Error).message);
  process.exitCode = 1;
}
