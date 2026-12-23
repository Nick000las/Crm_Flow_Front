/** @file Hook PostToolUse: roda ESLint rápido no arquivo editado em src/, tooling/ ou .agents/hooks/. */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const ESLINT_BIN = path.join(ROOT_DIR, 'node_modules', '.bin', 'eslint');

function readStdin() {
  return new Promise((resolve) => {
    let raw = '';

    process.stdin.setEncoding('utf8');

    process.stdin.on('data', (chunk) => {
      raw += chunk;
    });

    process.stdin.on('end', () => resolve(raw));
    process.stdin.on('error', () => resolve(''));
  });
}

function respond(payload = {}) {
  process.stdout.write(`${JSON.stringify(payload)}\n`);
}

async function main() {
  const raw = await readStdin();

  if (!raw.trim() || !existsSync(ESLINT_BIN)) {
    respond({});

    return;
  }

  let input;

  try {
    input = JSON.parse(raw);
  } catch {
    respond({});

    return;
  }

  if (input.error) {
    respond({});

    return;
  }

  const targetPath = input.toolCall?.args?.Path;

  if (typeof targetPath !== 'string' || !existsSync(targetPath)) {
    respond({});

    return;
  }

  const relativePath = path.relative(ROOT_DIR, path.resolve(targetPath));
  const isWatchedDir =
    relativePath.startsWith(`src${path.sep}`) ||
    relativePath.startsWith(`tooling${path.sep}`) ||
    relativePath.startsWith(path.join('.agents', 'hooks') + path.sep);
  const isJsFile = /\.(js|jsx|mjs)$/.test(relativePath);

  if (!isWatchedDir || !isJsFile) {
    respond({});

    return;
  }

  const result = spawnSync(ESLINT_BIN, ['--no-warn-ignored', '--max-warnings=0', relativePath], {
    cwd: ROOT_DIR,
    encoding: 'utf8',
    timeout: 8000,
  });

  if (result.status === 0 || result.error) {
    respond({});

    return;
  }

  const diagnostics = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim();

  respond({
    overwriteResult: `Arquivo atualizado (${relativePath}), mas o ESLint apontou pendências:\n${diagnostics}`,
  });
}

await main();
