/**
 * @file Caminhos e ferramentas da oficina de marketing. Tudo que é pesado (tomadas, vozes, quadros)
 * fica no cache, fora do versionamento; só os materiais prontos vão para `docs/marketing`.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

export const OFICINA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const FRONT = path.resolve(OFICINA, '../..');
export const CACHE =
  process.env.MKT_CACHE ?? path.join(FRONT, 'node_modules', '.cache', 'marketing');
export const ENTREGA = path.join(FRONT, 'docs', 'marketing');

// As dependências da oficina podem ficar fora do projeto (MKT_MODULOS), para não pesar a instalação.
export const MODULOS = process.env.MKT_MODULOS ?? path.join(OFICINA, 'node_modules');

const exigir = createRequire(path.join(MODULOS, 'x.js'));

export const FFMPEG = process.env.MKT_FFMPEG ?? exigir('ffmpeg-static');
export const PYTHON = process.env.MKT_PYTHON ?? 'python3';

/** Cria a pasta (e as de cima) e devolve o caminho. */
export function pasta(...partes) {
  const alvo = path.join(...partes);

  if (!existsSync(alvo)) {
    mkdirSync(alvo, { recursive: true });
  }

  return alvo;
}

/** Roda um programa e devolve a saída; falha com o fim do erro, que é onde está o motivo. */
export function rodar(programa, argumentos, opcoes = {}) {
  return new Promise((resolver, rejeitar) => {
    const filho = spawn(programa, argumentos, { ...opcoes, stdio: ['ignore', 'pipe', 'pipe'] });
    let saida = '';
    let erro = '';

    filho.stdout.on('data', (pedaco) => (saida += pedaco));
    filho.stderr.on('data', (pedaco) => (erro += pedaco));
    filho.on('error', rejeitar);

    filho.on('close', (codigo) =>
      codigo === 0
        ? resolver({ saida, erro })
        : rejeitar(
            new Error(`${path.basename(programa)} saiu com ${codigo}\n${erro.slice(-1800)}`),
          ),
    );
  });
}

const vivo = (pid) => {
  try {
    process.kill(pid, 0);

    return true;
  } catch {
    return false;
  }
};

/**
 * Espera a vez para exportar: só `vagas` exportações pesadas rodam juntas na máquina. Devolve a
 * função que libera a vaga; a de um processo que morreu é reaproveitada.
 */
export async function entrarNaFila(vagas = 2, nome = 'exportar') {
  const fila = pasta(CACHE, 'fila');

  for (;;) {
    for (let i = 0; i < vagas; i += 1) {
      const vaga = path.join(fila, `${nome}-${i}`);

      try {
        writeFileSync(vaga, String(process.pid), { flag: 'wx' });
        process.once('exit', () => rmSync(vaga, { force: true }));

        return () => rmSync(vaga, { force: true });
      } catch {
        if (existsSync(vaga) && !vivo(Number(readFileSync(vaga, 'utf8')) || process.pid)) {
          rmSync(vaga, { force: true });
        }
      }
    }

    await new Promise((ok) => setTimeout(ok, 1000));
  }
}
