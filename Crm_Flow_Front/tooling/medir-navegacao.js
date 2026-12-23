/**
 * Mede o build de produção com CPU e rede limitadas: tamanho do que baixa na abertura e, por tela,
 * o tempo do clique até a primeira resposta na tela e até a tela pronta.
 *
 * Uso: `node tooling/medir-navegacao.js [--dist pasta] [--json arquivo] [--rodadas 3]`. Sem `--dist`,
 * gera o build numa pasta temporária. `CHROMIUM_PATH` aponta outro Chromium.
 *
 * Cada tela é medida em dois cenários, sempre com o service worker bloqueado (o pior caso):
 * - `frio`: o clique sai assim que o menu aparece, antes de qualquer carregamento em tempo ocioso;
 * - `ocioso`: a pessoa ficou uns segundos na tela inicial, o caso comum.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createSecureServer } from 'node:http2';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';
import { gzipSync } from 'node:zlib';

import { chromium } from '@playwright/test';

import { simularApiDasTelas } from '../e2e/helpers/api-das-telas.js';

const { values: opcoes } = parseArgs({
  options: {
    dist: { type: 'string' },
    json: { type: 'string' },
    rodadas: { type: 'string', default: '3' },
  },
});

const RAIZ = path.resolve(import.meta.dirname, '..');
const META_DA_RESPOSTA_MS = 100;
const CPU = 4;
// O "Fast 4G" do DevTools.
const REDE = {
  offline: false,
  latency: 165,
  downloadThroughput: (9 * 1024 * 1024 * 0.9) / 8,
  uploadThroughput: (1.5 * 1024 * 1024 * 0.9) / 8,
};
const LATENCIA_DA_API_MS = 150;
const OCIOSO_MS = 9000;
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};

/** `pronta`: o que só existe com a tela e os dados dela na página. */
const TELAS = [
  { nome: 'Leads', link: '/crm', pronta: 'text=Pessoa 1 da Silva' },
  { nome: 'Negócios', link: '/crm/negocios', pronta: 'text=Pessoa 1 da Silva' },
  { nome: 'Previsão de vendas', link: '/crm/forecast', pronta: '.recharts-bar-rectangle' },
  { nome: 'Formulários', link: '/crm/formularios', pronta: 'h1:has-text("Formulários")' },
  { nome: 'Config. do CRM', link: '/crm/configuracoes', pronta: 'h1:has-text("Configurações")' },
  {
    nome: 'Quadros',
    link: '/kanban',
    pronta: '#conteudo-principal:has(h1:text-is("Quadros")) >> text=Projeto Operação',
  },
  {
    nome: 'Abrir quadro (projeto)',
    antes: '/kanban',
    link: '/kanban?quadro=b1',
    pronta: 'text=Tarefa 1.1',
  },
  { nome: 'Conversas', link: '/atendimento/inbox', pronta: 'text=Cliente 1' },
  { nome: 'Resultados', link: '/atendimento/metricas', pronta: 'text=R$ 1.234,50' },
  {
    nome: 'Mensagens prontas',
    link: '/atendimento/respostas-rapidas',
    pronta: 'h1:has-text("Respostas")',
  },
  {
    nome: 'Config. do atendimento',
    link: '/atendimento/configuracoes',
    pronta: 'h1:has-text("Configurações")',
  },
  { nome: 'Agenda', link: '/agenda', pronta: 'text=Dra. Bia' },
  {
    nome: 'Ficha do lead',
    antes: '/crm',
    link: '/crm/leads/l1',
    pronta: '[role=dialog] [role=tab]',
  },
];

const mediana = (valores) => valores.toSorted((a, b) => a - b)[Math.floor(valores.length / 2)];

function obterDist() {
  if (opcoes.dist) {
    return { dist: path.resolve(opcoes.dist), limpar: () => {} };
  }

  const dist = mkdtempSync(path.join(os.tmpdir(), 'matiz-medicao-'));
  const build = spawnSync(
    process.execPath,
    [path.join(RAIZ, 'node_modules/vite/bin/vite.js'), 'build', '--outDir', dist, '--emptyOutDir'],
    { cwd: RAIZ, stdio: 'inherit', env: { ...process.env, VITE_API_URL: '/api' } },
  );

  if (build.status !== 0) {
    throw new Error('O build falhou.');
  }

  return { dist, limpar: () => rmSync(dist, { recursive: true, force: true }) };
}

/** Certificado só desta medição: o navegador não fala HTTP/2 sem TLS. */
function criarCertificado() {
  const pasta = mkdtempSync(path.join(os.tmpdir(), 'matiz-certificado-'));
  const [chave, certificado] = ['chave.pem', 'certificado.pem'].map((nome) =>
    path.join(pasta, nome),
  );
  const comando =
    'req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -days 1 -subj /CN=127.0.0.1';
  const { status } = spawnSync('openssl', [
    ...comando.split(' '),
    '-keyout',
    chave,
    '-out',
    certificado,
  ]);

  if (status !== 0) {
    throw new Error('Não deu para criar o certificado: o openssl está instalado?');
  }

  const lidos = { key: readFileSync(chave), cert: readFileSync(certificado) };

  rmSync(pasta, { recursive: true, force: true });

  return lidos;
}

/** Como o Caddy de produção: HTTP/2, gzip, cache longo nos assets e fallback da SPA. */
async function servir(dist) {
  const cache = new Map();
  const server = createSecureServer({ ...criarCertificado(), allowHTTP1: true }, (req, res) => {
    const { pathname } = new URL(req.url, 'https://localhost');
    const pedido = path.join(dist, path.normalize(pathname));
    const existe = pathname !== '/' && pedido.startsWith(dist) && existsSync(pedido);

    if (!existe && path.extname(pathname)) {
      res.writeHead(404).end();

      return;
    }

    const arquivo = existe ? pedido : path.join(dist, 'index.html');
    const extensao = path.extname(arquivo);
    const comprime = !['.png', '.woff2'].includes(extensao);

    if (!cache.has(arquivo)) {
      const conteudo = readFileSync(arquivo);

      cache.set(arquivo, comprime ? gzipSync(conteudo) : conteudo);
    }

    res.writeHead(200, {
      'Content-Type': TIPOS[extensao] ?? 'application/octet-stream',
      'Cache-Control': pathname.startsWith('/assets/')
        ? 'public, max-age=31536000, immutable'
        : 'no-cache',
      ...(comprime && { 'Content-Encoding': 'gzip' }),
    });

    res.end(cache.get(arquivo));
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

  return { server, origem: `https://127.0.0.1:${server.address().port}` };
}

/**
 * Roda na página. A resposta é o primeiro quadro pintado em que o alvo está marcado ou o conteúdo
 * mudou; o tempo parte do evento de clique, então inclui a espera pela thread principal.
 */
function instalarCronometro() {
  const estado = { clique: null, resposta: null, longas: 0 };
  const retrato = () => {
    const conteudo = document.querySelector('#conteudo-principal');

    return [
      [...document.querySelectorAll('nav [aria-current="page"]')].map((a) => a.textContent).join(),
      conteudo?.querySelector('h1')?.textContent,
      // O rótulo do esqueleto da tela; os blocos sem rótulo são dados chegando na tela de antes.
      [...(conteudo?.querySelectorAll('[aria-busy="true"]') ?? [])]
        .map((e) => e.textContent)
        .join(),
      document.querySelectorAll('[role="dialog"], [data-navegando]').length,
    ].join('|');
  };

  window.__medida = estado;

  new PerformanceObserver((entradas) => {
    for (const { startTime, duration } of entradas.getEntries()) {
      if (estado.clique !== null && startTime + duration > estado.clique) {
        estado.longas = Math.max(estado.longas, duration);
      }
    }
  }).observe({ type: 'longtask' });

  document.addEventListener(
    'click',
    (evento) => {
      const antes = retrato();

      Object.assign(estado, { clique: evento.timeStamp, resposta: null, longas: 0 });

      const observar = () => {
        if (retrato() === antes) {
          requestAnimationFrame(observar);

          return;
        }

        // O quadro deste rAF ainda vai ser pintado: a mensagem seguinte já vem depois dele.
        const canal = new MessageChannel();

        canal.port1.onmessage = () => {
          estado.resposta = performance.now() - estado.clique;
        };

        canal.port2.postMessage(null);
      };

      requestAnimationFrame(observar);
    },
    { capture: true },
  );
}

async function novaPagina(browser, origem) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    serviceWorkers: 'block',
    ignoreHTTPSErrors: true,
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const baixados = { js: 0, total: 0, arquivos: 0 };
  const tipos = new Map();

  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', REDE);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });

  cdp.on('Network.responseReceived', ({ requestId, response }) =>
    tipos.set(requestId, response.url),
  );

  cdp.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => {
    const url = tipos.get(requestId) ?? '';

    if (url.startsWith(origem) && !url.includes('/api/')) {
      baixados.total += encodedDataLength;
      baixados.arquivos += 1;
      baixados.js += url.endsWith('.js') ? encodedDataLength : 0;
    }
  });

  await page.addInitScript(instalarCronometro);
  await simularApiDasTelas(page, { latenciaMs: LATENCIA_DA_API_MS });

  return { context, page, baixados };
}

async function medirAbertura(browser, origem) {
  const { context, page, baixados } = await novaPagina(browser, origem);
  const inicio = performance.now();

  await page.goto(`${origem}/dashboard`, { waitUntil: 'commit' });
  await page.locator('text=Projeto Operação').first().waitFor();

  const medida = { prontaMs: performance.now() - inicio, ...baixados };

  await context.close();

  return medida;
}

async function medirTela(browser, origem, tela, { ocioso }) {
  const { context, page } = await novaPagina(browser, origem);

  try {
    await page.goto(`${origem}${tela.antes ?? '/dashboard'}`, { waitUntil: 'commit' });

    const link = page.locator(`a[href="${tela.link}"]:visible`).first();

    await link.waitFor();

    if (ocioso) {
      await page.waitForTimeout(OCIOSO_MS);
    }

    // `dispatchEvent` pularia o mouse; `click` passa por cima do link como uma pessoa rápida.
    await link.click();
    await page.locator(tela.pronta).first().waitFor({ timeout: 30000 });

    const prontaMs = await page.evaluate(() => performance.now() - window.__medida.clique);

    await page.waitForFunction(() => window.__medida.resposta !== null);

    const medida = await page.evaluate(() => ({
      respostaMs: window.__medida.resposta,
      tarefaLongaMs: window.__medida.longas,
    }));

    return { prontaMs, ...medida };
  } finally {
    await context.close();
  }
}

async function repetir(rodadas, medir) {
  const medidas = [];

  for (let i = 0; i < rodadas; i += 1) {
    medidas.push(await medir());
  }

  return Object.fromEntries(
    Object.keys(medidas[0]).map((chave) => [
      chave,
      Math.round(mediana(medidas.map((medida) => medida[chave]))),
    ]),
  );
}

const { dist, limpar } = obterDist();
const { server, origem } = await servir(dist);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const rodadas = Number(opcoes.rodadas);

try {
  const abertura = await repetir(rodadas, () => medirAbertura(browser, origem));
  const telas = [];

  console.log(
    `Abertura: ${abertura.prontaMs} ms, ${Math.round(abertura.js / 1024)} kB de JS (gzip), ` +
      `${Math.round(abertura.total / 1024)} kB no total, ${abertura.arquivos} arquivos`,
  );

  for (const tela of TELAS) {
    const frio = await repetir(rodadas, () => medirTela(browser, origem, tela, { ocioso: false }));
    const ocioso = await repetir(rodadas, () => medirTela(browser, origem, tela, { ocioso: true }));

    telas.push({ tela: tela.nome, frio, ocioso });

    console.log(
      `${tela.nome.padEnd(24)} frio: ${frio.respostaMs}/${frio.prontaMs} ms  ` +
        `ocioso: ${ocioso.respostaMs}/${ocioso.prontaMs} ms (resposta/pronta)`,
    );
  }

  const lentas = telas.filter(
    ({ frio, ocioso }) => Math.max(frio.respostaMs, ocioso.respostaMs) > META_DA_RESPOSTA_MS,
  );

  console.log(
    lentas.length
      ? `Acima da meta de ${META_DA_RESPOSTA_MS} ms: ${lentas.map(({ tela }) => tela).join(', ')}`
      : `Toda tela respondeu em até ${META_DA_RESPOSTA_MS} ms.`,
  );

  if (opcoes.json) {
    writeFileSync(opcoes.json, `${JSON.stringify({ abertura, telas }, null, 2)}\n`);
  }
} finally {
  await browser.close();
  server.close();
  limpar();
}
