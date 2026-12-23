/**
 * @file `pnpm test:e2e:real`: testes de ponta a ponta com o back de verdade. Sobe Postgres e Redis
 * descartáveis (Docker), a API e os workers a partir de uma cópia do back sem `.env`, uma Meta
 * falsa e o build do front; semeia, roda o Playwright e derruba tudo o que subiu.
 *
 * O que vier depois do comando vai ao Playwright (`pnpm test:e2e:real login`). `E2E_BACK_DIR`
 * aponta outra pasta do back. Detalhes: `docs/e2e-real.md`.
 */
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { constants, existsSync, mkdirSync, openSync, readFileSync, rmSync } from 'node:fs';
import { cp, mkdtemp } from 'node:fs/promises';
import { createServer } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { setTimeout as esperar } from 'node:timers/promises';

import { cadastrarEmpresa, EMPRESAS, SEGREDO_DO_WEBHOOK } from './infra/empresas.js';
import { criarCertificado, subirMetaFalsa } from './infra/meta-falsa.js';

const RAIZ = path.resolve(import.meta.dirname, '..');
const BACK = path.resolve(process.env.E2E_BACK_DIR ?? path.join(RAIZ, '../../Crm_Flow_Back'));
const LOGS = path.join(RAIZ, 'test-results/e2e-real-logs');
// As mesmas imagens do CI e da produção do back.
const IMAGENS = { postgres: 'pgvector/pgvector:0.8.2-pg18', redis: 'redis:7-alpine' };
const WORKERS = ['crm', 'atendimento', 'agenda'];
const FORA_DA_COPIA = new Set(['.git', '.github', '.agents', 'docs', 'deploy', 'coverage']);
const PRAZO_MS = 90_000;
const PRAZO_DO_ENCERRAMENTO_MS = 10_000;

/** O que desfazer, na ordem inversa. @type {(() => unknown)[]} */
const desfazer = [];
/** @type {Promise<void> | null} */
let encerrando = null;

function executar(comando, argumentos, opcoes = {}) {
  const { status, stdout, stderr, error } = spawnSync(comando, argumentos, {
    encoding: 'utf8',
    ...opcoes,
  });

  if (error || status !== 0) {
    throw new Error(
      `${comando} ${argumentos[0]} falhou: ${error?.message ?? ''}${stdout ?? ''}${stderr ?? ''}`,
    );
  }

  return stdout?.trim();
}

async function ate(descricao, conferir) {
  const fim = Date.now() + PRAZO_MS;

  while (!(await conferir())) {
    if (Date.now() > fim) {
      throw new Error(`Tempo esgotado: ${descricao}. Logs em ${LOGS}`);
    }

    await esperar(250);
  }
}

function portaLivre() {
  return new Promise((resolver, rejeitar) => {
    const servidor = createServer();

    servidor.once('error', rejeitar).listen(0, '127.0.0.1', () => {
      const { port } = servidor.address();

      servidor.close(() => resolver(port));
    });
  });
}

/** Contêiner sem volume, em porta livre só desta máquina. */
function subirConteiner(porta, argumentos) {
  const id = executar('docker', ['run', '-d', '--rm', '-p', `127.0.0.1::${porta}`, ...argumentos]);

  desfazer.push(() => executar('docker', ['rm', '-f', '-v', id]));

  return {
    id,
    porta: executar('docker', ['port', id, String(porta)])
      .split(':')
      .at(-1),
  };
}

async function subirBancos() {
  const postgres = subirConteiner(5432, [
    ...['--tmpfs', '/var/lib/postgresql', '-e', 'TZ=UTC'],
    // O dono é o `neondb_owner`: as migrations 0004 e 0006 dão os GRANTs em nome dele.
    ...['-e', 'POSTGRES_USER=neondb_owner', '-e', 'POSTGRES_PASSWORD=descartavel'],
    ...['-e', 'POSTGRES_DB=flow_e2e', IMAGENS.postgres],
  ]);
  const redis = subirConteiner(6379, [IMAGENS.redis]);
  const pronto = (id, ...comando) => spawnSync('docker', ['exec', id, ...comando]).status === 0;

  // Por TCP: a inicialização da imagem usa um servidor temporário só no socket local.
  await ate('Postgres', () => pronto(postgres.id, 'pg_isready', '-h', '127.0.0.1'));
  await ate('Redis', () => pronto(redis.id, 'redis-cli', 'ping'));

  const banco = (acesso) => `postgresql://${acesso}@127.0.0.1:${postgres.porta}/flow_e2e`;

  return {
    DATABASE_URL: banco('neondb_owner:descartavel'),
    // Papel criado pela migration 0004: a RLS vale como em produção.
    TENANT_DATABASE_URL: banco('app_tenant:ci_local_dev_only_change_me'),
    REDIS_URL: `redis://127.0.0.1:${redis.porta}`,
  };
}

/** Cópia do back sem `.env`: nem o dotenv nem o Prisma acham as credenciais da máquina. */
async function copiarBack(destino) {
  await cp(BACK, destino, {
    recursive: true,
    verbatimSymlinks: true,
    mode: constants.COPYFILE_FICLONE,
    filter: (origem) => {
      const relativo = path.relative(BACK, origem);

      return !FORA_DA_COPIA.has(relativo) && !/^\.env(\..*)?$/.test(path.basename(origem));
    },
  });

  await cp(
    path.join(import.meta.dirname, 'infra/semear-empresas.js'),
    path.join(destino, 'semear-empresas.js'),
  );
}

/** Processo de longa duração com log em arquivo; cair no meio derruba a execução. */
function iniciar(nome, argumentos, opcoes) {
  const log = openSync(path.join(LOGS, `${nome}.log`), 'w');
  const processo = spawn(process.execPath, argumentos, {
    ...opcoes,
    stdio: ['ignore', log, log],
  });

  processo.once('exit', (codigo) => {
    if (!encerrando) {
      console.error(`\n${nome} caiu (código ${codigo}). Log: ${path.join(LOGS, `${nome}.log`)}`);
      void encerrar().finally(() => process.exit(1));
    }
  });

  desfazer.push(async () => {
    if (processo.exitCode !== null || processo.signalCode !== null) {
      return;
    }

    const fim = new Promise((resolver) => {
      processo.once('exit', resolver);
    });

    processo.kill('SIGTERM');
    await Promise.race([fim, esperar(PRAZO_DO_ENCERRAMENTO_MS, null, { ref: false })]);
    processo.kill('SIGKILL');
  });
}

const responde = (url) =>
  fetch(url)
    .then((resposta) => resposta.ok)
    .catch(() => false);

/** Uma vez só: quem chamar de novo (sinal, processo que caiu) espera a mesma limpeza. */
function encerrar() {
  encerrando ??= (async () => {
    for (const passo of desfazer.reverse()) {
      try {
        await passo();
      } catch (erro) {
        console.error(`Falha ao encerrar: ${erro.message}`);
      }
    }
  })();

  return encerrando;
}

/** O back tentou falar com fora: algum serviço ficou sem dublê. */
function conferirRede() {
  const tentativas = ['api', ...WORKERS.map((nome) => `worker-${nome}`)].flatMap((nome) =>
    [
      ...readFileSync(path.join(LOGS, `${nome}.log`), 'utf8').matchAll(
        /^REDE BLOQUEADA NO TESTE: .*$/gm,
      ),
    ].map(([linha]) => `${nome}: ${linha}`),
  );

  if (tentativas.length > 0) {
    throw new Error([...new Set(tentativas)].join('\n'));
  }
}

async function main() {
  if (!existsSync(path.join(BACK, 'node_modules/.bin/prisma'))) {
    throw new Error(
      `Back sem dependências em ${BACK} (rode \`pnpm install\` ou use E2E_BACK_DIR).`,
    );
  }

  executar('docker', ['info']);
  rmSync(LOGS, { recursive: true, force: true });
  mkdirSync(LOGS, { recursive: true });

  const temporaria = await mkdtemp(path.join(os.tmpdir(), 'flow-e2e-real-'));

  desfazer.push(() => rmSync(temporaria, { recursive: true, force: true }));

  const back = path.join(temporaria, 'back');

  console.log('Subindo o banco e o Redis descartáveis e copiando o back…');

  const [bancos] = await Promise.all([subirBancos(), copiarBack(back)]);
  const [portaDaApi, portaDoApp] = [await portaLivre(), await portaLivre()];
  const urlDaApi = `http://127.0.0.1:${portaDaApi}`;
  const urlDoApp = `http://127.0.0.1:${portaDoApp}`;
  const { chave, certificado } = criarCertificado(temporaria);
  const meta = await subirMetaFalsa({
    chave,
    certificado,
    canais: EMPRESAS.map(({ canal }) => canal),
  });

  desfazer.push(meta.fechar);

  const segredo = () => randomBytes(32).toString('base64');
  // Ambiente montado do zero: nada do terminal (nem chave de IA) chega ao back.
  const minimo = { PATH: process.env.PATH, HOME: process.env.HOME, TZ: 'UTC' };
  const ambiente = {
    ...minimo,
    ...bancos,
    NODE_ENV: 'production',
    HOST: '127.0.0.1',
    PORT: String(portaDaApi),
    CORS_ORIGIN: urlDoApp,
    FRONTEND_URL: urlDoApp,
    JWT_SECRET: segredo(),
    JWT_REFRESH_SECRET: segredo(),
    FORMS_TOKEN_KEY: segredo(),
    CANAL_TOKEN_KEY: segredo(),
    KANBAN_EMAIL_ENABLED: 'false',
    WHATSAPP_APP_SECRET: SEGREDO_DO_WEBHOOK,
    WHATSAPP_VERIFY_TOKEN: 'verificacao-de-teste',
    WHATSAPP_GRAPH_URL: meta.url,
    NODE_EXTRA_CA_CERTS: certificado,
  };
  const doBack = { cwd: back, env: ambiente };
  const comBloqueio = ['--import', path.join(import.meta.dirname, 'infra/bloqueio-de-rede.js')];
  const prisma = path.join(back, 'node_modules/prisma/build/index.js');

  console.log('Aplicando as migrations…');
  executar(process.execPath, [prisma, 'generate'], doBack);
  executar(process.execPath, [prisma, 'migrate', 'deploy'], doBack);

  executar(process.execPath, [...comBloqueio, 'semear-empresas.js'], {
    ...doBack,
    input: JSON.stringify(EMPRESAS),
  });

  console.log('Subindo a API e os workers e gerando o build do front…');
  iniciar('api', [...comBloqueio, 'src/api/server.js'], doBack);

  for (const nome of WORKERS) {
    iniciar(`worker-${nome}`, [...comBloqueio, `src/workers/${nome}.worker.js`], doBack);
  }

  await ate('API', () => responde(`${urlDaApi}/health`));

  const [alfa, beta] = await Promise.all(EMPRESAS.map((item) => cadastrarEmpresa(urlDaApi, item)));
  const vite = path.join(RAIZ, 'node_modules/vite/bin/vite.js');
  const dist = path.join(temporaria, 'dist');
  const doVite = ['--config', 'e2e-real/vite.config.js', '--outDir', dist];
  const doFront = {
    cwd: RAIZ,
    env: { ...minimo, VITE_API_URL: '/api', E2E_API_URL: urlDaApi },
  };

  executar(process.execPath, [vite, 'build', ...doVite, '--emptyOutDir'], doFront);

  iniciar(
    'app',
    [
      ...[vite, 'preview', ...doVite, '--host', '127.0.0.1'],
      ...['--port', String(portaDoApp), '--strictPort'],
    ],
    doFront,
  );

  await ate('front', () => responde(urlDoApp));

  const playwright = spawn(
    process.execPath,
    [
      path.join(RAIZ, 'node_modules/@playwright/test/cli.js'),
      ...['test', '--config', 'e2e-real/playwright.config.js', ...process.argv.slice(2)],
    ],
    {
      cwd: RAIZ,
      stdio: 'inherit',
      env: {
        ...process.env,
        E2E_APP_URL: urlDoApp,
        E2E_API_URL: urlDaApi,
        E2E_META_URL: meta.url,
        E2E_LINK_ALFA: alfa,
        E2E_LINK_BETA: beta,
        NODE_EXTRA_CA_CERTS: certificado,
      },
    },
  );

  desfazer.push(() => playwright.kill('SIGTERM'));

  const codigo = await new Promise((resolver) => {
    playwright.once('exit', resolver);
  });

  conferirRede();

  return codigo ?? 1;
}

for (const sinal of ['SIGINT', 'SIGTERM']) {
  process.once(sinal, () => void encerrar().finally(() => process.exit(130)));
}

let codigoDeSaida = 1;

try {
  codigoDeSaida = await main();
} catch (erro) {
  console.error(erro.message);
} finally {
  await encerrar();
}

process.exit(codigoDeSaida);
