/** @file Hook PreToolUse opcional: exige confirmação explícita (force_ask) para comandos destrutivos. */
import process from 'node:process';

const DESTRUCTIVE_PATTERNS = [
  /\bgit\s+reset\s+--hard\b/i,
  /\bgit\s+push\b[^\n]*\s(--force|-f)\b/i,
  /\bgit\s+clean\b[^\n]*-[a-z]*f/i,
  /\brm\s+-[a-z]*r[a-z]*f\b/i,
  /\brm\s+-[a-z]*f[a-z]*r\b/i,
];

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

async function main() {
  const raw = await readStdin();
  let commandLine = '';

  try {
    const input = JSON.parse(raw);

    commandLine = String(input.toolCall?.args?.CommandLine ?? '');
  } catch {
    commandLine = '';
  }

  const matched = DESTRUCTIVE_PATTERNS.some((pattern) => pattern.test(commandLine));

  if (matched) {
    process.stdout.write(
      `${JSON.stringify({
        decision: 'force_ask',
        reason:
          'Comando potencialmente destrutivo detectado; confirme explicitamente antes de executar.',
      })}\n`,
    );

    return;
  }

  process.stdout.write(`${JSON.stringify({ decision: 'ask' })}\n`);
}

await main();
