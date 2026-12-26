import { cpSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const target = process.env.MAKEFUN_OUTPUT_DIR || '/output';
mkdirSync(target, { recursive: true });
for (const folder of ['game', 'screenshots']) {
  cpSync(join(import.meta.dirname, folder), join(target, folder), { recursive: true });
}
const images = readdirSync(join(target, 'screenshots'));
if (images.length !== 4 || images.some(name => !/^[1-4]-[a-z]+\.png$/.test(name))) {
  throw Error('Expected the four BotArena PNG captures');
}
const dossier = buildDossier(target, {
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 }
});
if (dossier.byteLength > 1572864) throw Error('Dossier exceeds 1.5 MiB');
writeFileSync(join(target, 'dossier.json'), dossier);
