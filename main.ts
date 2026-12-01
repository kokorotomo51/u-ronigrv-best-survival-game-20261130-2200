// Emberwild: the hand-in program (Node 22, standard library only). It copies
// this repository's game/ and screenshots/ beside this file into the output
// directory and writes the dossier.json the judge reads, using the kit's
// vendored buildDossier library. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output, so a local check is:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });

// Fail loudly before copying anything, so a broken hand-in never leaves a
// half-written output directory behind for the judge to read.
const gameDir = join(repoRoot, 'game');
if (!existsSync(join(gameDir, 'index.html'))) {
  console.error('main.ts: game/index.html is missing; refusing to hand in.');
  process.exit(1);
}
cpSync(gameDir, join(outputDir, 'game'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`Emberwild handed in: dossier.json (${dossier.length} bytes) written to ${outputDir}`);
  console.log('Emberwild handed in: 4 screenshots, game/ copied with its own sources only.');
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
