import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const target = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(target, { recursive: true });
for (const name of ['game', 'screenshots']) {
  cpSync(join(import.meta.dirname, name), join(target, name), {
    recursive: true,
  });
}
const dossier = buildDossier(target, caps);
if (dossier.length > 1572864) {
  throw new Error('Dossier exceeds the 1.5 MiB cap');
}
writeFileSync(join(target, 'dossier.json'), dossier);
console.log(`dossier.json written (${dossier.length} bytes)`);
