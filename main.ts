// Hand-in entrypoint for CRESTLINE GP (Node 22 standard library + vendored makefun-game.ts).
// Copies game/ and screenshots/ into MAKEFUN_OUTPUT_DIR (or /output) and builds dossier.json.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readSync, openSync, closeSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPG_SIG = [0xff, 0xd8, 0xff];

const ENTRY_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function matchesMagic(bytes: Uint8Array, sig: readonly number[]): boolean {
  return bytes.length >= sig.length && sig.every((val, idx) => bytes[idx] === val);
}

function readHeaderBytes(filePath: string): Uint8Array | null {
  const buf = new Uint8Array(8);
  let fd: number | null = null;
  try {
    fd = openSync(filePath, 'r');
    const count = readSync(fd, buf, 0, 8, 0);
    return buf.subarray(0, count);
  } catch {
    return null;
  } finally {
    if (fd !== null) {
      try {
        closeSync(fd);
      } catch {
        // Ignore close failure after read.
      }
    }
  }
}

function collectDossierViolations(outputRoot: string, caps: DossierCaps): string[] {
  const issues: string[] = [];
  const gameRoot = join(outputRoot, 'game');
  const maxEntries = caps.game_max_files ?? Infinity;
  const maxBytes = caps.game_max_bytes ?? Infinity;
  const maxPathBytes = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;

  let gameIsDir = false;
  try {
    gameIsDir = lstatSync(gameRoot).isDirectory();
  } catch {
    gameIsDir = false;
  }

  if (!gameIsDir) {
    issues.push('game/ directory is missing or invalid');
  } else {
    let entryCount = 0;
    let totalBytes = 0;
    let indexFound = false;

    const scanDir = (absDir: string, relDir: string) => {
      let entries;
      try {
        entries = readdirSync(absDir, { withFileTypes: true });
      } catch {
        issues.push(`cannot read directory game/${relDir}`);
        return;
      }
      for (const entry of entries) {
        if (entry.name.startsWith('.')) continue;
        entryCount += 1;
        const absPath = join(absDir, entry.name);
        const relPath = relDir ? `${relDir}/${entry.name}` : entry.name;
        if (Buffer.byteLength(relPath, 'utf8') > maxPathBytes) {
          issues.push(`path exceeds ${maxPathBytes} bytes: game/${relPath}`);
        }
        let stat;
        try {
          stat = lstatSync(absPath);
        } catch {
          issues.push(`unreadable entry: game/${relPath}`);
          continue;
        }
        if (stat.isSymbolicLink()) {
          issues.push(`symlink disallowed: game/${relPath}`);
        } else if (stat.isDirectory()) {
          scanDir(absPath, relPath);
        } else if (stat.isFile()) {
          totalBytes += stat.size;
          if (relPath === 'index.html') {
            indexFound = true;
            if (stat.size > INDEX_HTML_MAX_BYTES) {
              issues.push(`game/index.html exceeds ${INDEX_HTML_MAX_BYTES} bytes`);
            }
          }
        } else {
          issues.push(`unsupported file type: game/${relPath}`);
        }
      }
    };

    scanDir(gameRoot, '');
    if (!indexFound) issues.push('game/index.html is missing');
    if (entryCount > maxEntries) issues.push(`game/ has ${entryCount} entries (limit ${maxEntries})`);
    if (totalBytes > maxBytes) issues.push(`game/ uses ${totalBytes} bytes (limit ${maxBytes})`);
  }

  const shotsRoot = join(outputRoot, 'screenshots');
  try {
    const shotNames = readdirSync(shotsRoot).filter((n) => !n.startsWith('.'));
    if (shotNames.length === 0) issues.push('screenshots/ contains no images');
    if (shotNames.length > caps.screenshots.max) {
      issues.push(`screenshots/ has ${shotNames.length} images (limit ${caps.screenshots.max})`);
    }
    for (const shotName of shotNames) {
      const fullShot = join(shotsRoot, shotName);
      const stat = lstatSync(fullShot);
      if (!stat.isFile()) {
        issues.push(`screenshots/${shotName} is not a regular file`);
        continue;
      }
      if (stat.size > caps.screenshots.max_bytes) {
        issues.push(`screenshots/${shotName} is ${stat.size} bytes (limit ${caps.screenshots.max_bytes})`);
      }
      const head = readHeaderBytes(fullShot);
      if (!head || (!matchesMagic(head, PNG_SIG) && !matchesMagic(head, JPG_SIG))) {
        issues.push(`screenshots/${shotName} is neither PNG nor JPEG`);
      }
    }
  } catch {
    issues.push('screenshots/ directory is missing or unreadable');
  }

  return issues;
}

function handInEntry(): void {
  const repoRoot = fileURLToPath(new URL('.', import.meta.url));
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });

  const destShots = join(outputDir, 'screenshots');
  mkdirSync(destShots, { recursive: true });
  const srcShots = join(repoRoot, 'screenshots');
  if (existsSync(srcShots)) {
    cpSync(srcShots, destShots, { recursive: true });
  }

  try {
    const dossierBytes = buildDossier(outputDir, ENTRY_CAPS);
    writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    const violations = collectDossierViolations(outputDir, ENTRY_CAPS);
    console.error(`main.ts dossier check failed: ${err.message}`);
    for (const issue of violations) {
      console.error(`  - ${issue}`);
    }
    process.exitCode = 1;
  }
}

handInEntry();
