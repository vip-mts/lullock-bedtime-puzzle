// Lullock — the hand-in program (Node 22, standard library only).
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library and no
// network request). This program copies game/ and screenshots/ from beside this
// file to /output and writes /output/dossier.json, the summary the judge reads,
// with the vendored make.fun library.
//
// Run it locally first:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate's own caps: only text_max_bytes shapes the dossier's bytes; the
// rest refuse an entry the gate would refuse (too many or too large files).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

/** Every reason buildDossier would refuse this entry, one line each. */
function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');

  // game/: plain files only, within the count, size and path caps.
  const gameDir = join(dir, 'game');
  const countFiles = (path: string): { entries: number; bytes: number; indexBytes: number; hasIndex: boolean } => {
    let entries = 0;
    let bytes = 0;
    let indexBytes = -1;
    const walk = (p: string, rel: string) => {
      for (const e of readdirSync(p, { withFileTypes: true })) {
        const child = join(p, e.name);
        const childRel = rel === '' ? e.name : `${rel}/${e.name}`;
        entries += 1;
        if (Buffer.byteLength(childRel) > caps.game_path_max_bytes) {
          found.push(`dossier cap: game/${childRel} is a path of ${n(Buffer.byteLength(childRel))} bytes (max ${n(caps.game_path_max_bytes)})`);
        }
        if (e.isDirectory()) walk(child, childRel);
        else if (e.isFile()) {
          const size = lstatSync(child).size;
          bytes += size;
          if (childRel === 'index.html') indexBytes = size;
        } else {
          found.push(`dossier: game/${childRel} is a symbolic link or special file (game/ holds plain files and directories only)`);
        }
      }
    };
    if (!existsSync(gameDir)) {
      found.push('dossier: game/ is missing or not a directory (it is a directory of static files, its index.html at its root)');
      return { entries: 0, bytes: 0, indexBytes: -1, hasIndex: false };
    }
    walk(gameDir, '');
    return { entries, bytes, indexBytes, hasIndex: indexBytes >= 0 };
  };
  const game = countFiles(gameDir);
  if (game.entries > caps.game_max_files) {
    found.push(`dossier cap: game/ has ${n(game.entries)} files and directories (max ${n(caps.game_max_files)})`);
  }
  if (game.bytes > caps.game_max_bytes) {
    found.push(`dossier cap: game/'s files come to ${n(game.bytes)} bytes (max ${n(caps.game_max_bytes)})`);
  }
  if (!game.hasIndex) found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
  else if (game.indexBytes > INDEX_HTML_MAX_BYTES) {
    found.push(`dossier cap: game/index.html is ${n(game.indexBytes)} bytes (max ${n(INDEX_HTML_MAX_BYTES)})`);
  }

  // screenshots/: 3 to 4 images, each a PNG or JPEG under the byte cap.
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${n(maxShots)}): ${shots.join(', ')}`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const path = join(shotsDir, name);
      const bytes = lstatSync(path).size;
      if (bytes > maxShotBytes) found.push(`dossier cap: screenshots/${name} is ${n(bytes)} bytes (max ${n(maxShotBytes)})`);
      const head = readFileSync(path).subarray(0, 8);
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }

  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
