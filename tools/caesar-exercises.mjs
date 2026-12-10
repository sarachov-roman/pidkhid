// Ріже аркуші з ChatGPT (2 колонки × 3 ряди) на картинки вправ і підключає їх у застосунок.
// node tools/caesar-exercises.mjs [тека з аркушами sheet-1.png … sheet-4.png]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const inbox = process.argv[2] ?? path.join(os.homedir(), 'Documents/caesar-studio/exercise-art/inbox');
const SHEETS = {
  1: ['bench', 'incline', 'incline-db', 'crossover', 'pec-deck', 'dips'],
  2: ['lat-pulldown', 'pullup', 'bb-row', 'db-row', 'cable-row', 'deadlift'],
  3: ['ohp', 'lateral', 'rear-delt', 'ez-curl', 'hammer', 'rope-pushdown'],
  4: ['squat', 'leg-press', 'rdl', 'leg-ext', 'leg-curl', 'calf-raise'],
};
const out = path.join(root, 'assets/ex-caesar');
fs.mkdirSync(out, { recursive: true });
for (const [n, ids] of Object.entries(SHEETS)) {
  const file = fs.readdirSync(inbox).find((f) => new RegExp(`^sheet-${n}\\.(png|jpe?g|webp)$`, 'i').test(f));
  if (!file) continue;
  ids.forEach((id, i) => {
    const x = i % 2, y = Math.floor(i / 2);
    // 1.5 % з кожного краю відрізаємо, щоб не лишались лінії між клітинками
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(inbox, file), '-vf',
      `crop=iw/2*0.97:ih/3*0.97:iw/2*${x}+iw/2*0.015:ih/3*${y}+ih/3*0.015,scale=480:480:force_original_aspect_ratio=increase,crop=480:480`,
      '-frames:v', '1', '-update', '1', '-q:v', '3', path.join(out, `${id}.jpg`)]);
  });
  console.log(`аркуш ${n}: ${ids.length} картинок`);
}
// спільний список картинок пише import-caesar.py; порожній архів лише перечитує теку
const empty = path.join(os.tmpdir(), 'caesar-empty.zip');
fs.writeFileSync(empty, Buffer.from('504b0506000000000000000000000000000000000000', 'hex'));
console.log(execFileSync('python3', ['-I', path.join(root, 'tools/import-caesar.py'), empty]).toString());
