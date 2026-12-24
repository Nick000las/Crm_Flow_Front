/**
 * @file Exporta um Reel: desenha o palco quadro a quadro, mistura o som e gera o MP4 1080×1920.
 *
 * Uso: node motor/renderizar.js <pasta-do-video> [--rascunho] [--som] [--folha] [--quadros 1.2,4,9.5]
 *      [--conferir] [--areas] [--processos 4]
 *  --rascunho  MP4 rápido no cache (15 fps); não mexe na entrega.
 *  --som       refaz só o áudio do MP4 já exportado.
 *  --folha     só a folha de contato (24 quadros), para revisar o ritmo de uma olhada.
 *  --quadros   só os instantes pedidos, em tamanho real.
 *  --conferir  procura texto cortado, fora da área segura ou pequeno demais.
 *  --areas     desenha por cima as áreas que o Instagram cobre.
 */
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

import { chromium } from '@playwright/test';

import { CACHE, entrarNaFila, ENTREGA, FFMPEG, OFICINA, pasta, PYTHON, rodar } from './ambiente.js';
import { abrirServidor } from './servidor.js';

const { values: opcoes, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    rascunho: { type: 'boolean' },
    som: { type: 'boolean' },
    folha: { type: 'boolean' },
    conferir: { type: 'boolean' },
    areas: { type: 'boolean' },
    quadros: { type: 'string' },
    processos: { type: 'string', default: '4' },
  },
});
const nome = positionals[0];

if (!nome || !existsSync(path.join(OFICINA, 'videos', nome, 'cena.js'))) {
  console.error('Informe a pasta do vídeo, por exemplo: node motor/renderizar.js 01-abertura');
  process.exit(1);
}

/** Gera (ou reaproveita) a narração: cada fala é guardada pelo conteúdo. */
async function prepararVoz(falas) {
  if (!falas?.length) {
    return {};
  }

  const destino = pasta(CACHE, 'voz');
  const pronuncia = path.join(OFICINA, 'som', 'pronuncia.json');
  const sal = existsSync(pronuncia) ? readFileSync(pronuncia, 'utf8') : '';
  const linhas = falas.map((fala) => {
    const conteudo = JSON.stringify([fala.texto, fala.fala, fala.voz, fala.velocidade, sal]);

    return { ...fala, id: createHash('sha1').update(conteudo).digest('hex').slice(0, 16) };
  });
  const faltam = linhas.filter((linha) => !existsSync(path.join(destino, `${linha.id}.json`)));

  if (faltam.length) {
    const pedido = path.join(destino, `pedido-${nome}.json`);

    writeFileSync(pedido, JSON.stringify(faltam));
    await rodar(PYTHON, [path.join(OFICINA, 'som', 'voz.py'), pedido, destino]);
  }

  return Object.fromEntries(
    falas.map((fala, i) => {
      const dados = JSON.parse(readFileSync(path.join(destino, `${linhas[i].id}.json`), 'utf8'));

      return [fala.id, { ...dados, arquivo: path.join(destino, `${linhas[i].id}.wav`) }];
    }),
  );
}

const AAC = ['-c:a', 'aac', '-b:a', '160k', '-ar', '48000'];
const PICO_MAXIMO = -1;

/** Pico real (dBTP) da mistura já em AAC: a compressão do MP4 pode passar do teto do WAV. */
async function picoNoVideo(mistura) {
  const provado = path.join(trabalho, 'som-prova.m4a');

  await rodar(FFMPEG, ['-y', '-loglevel', 'error', '-i', mistura, ...AAC, provado]);

  const medida = ['-hide_banner', '-nostats', '-i', provado, '-af', 'ebur128=peak=true'];
  const { erro } = await rodar(FFMPEG, [...medida, '-f', 'null', '-']);

  return Number([...erro.matchAll(/Peak:\s+(\S+) dBFS/g)].at(-1)[1]);
}

/** Mistura trilha, efeitos e narração em um WAV com a duração exata do vídeo. */
async function misturar(segundos, sons, falas) {
  const projeto = path.join(trabalho, 'som.json');
  const mistura = path.join(trabalho, 'som.wav');

  const pedido = {
    dur: segundos,
    trilha: config.trilha ?? null,
    efeitos: sons,
    voz: falas.map((fala) => ({ t: fala.t, vol: fala.vol, arquivo: vozes[fala.id].arquivo })),
  };

  for (let teto = -1.3, tentativa = 1; ; tentativa += 1) {
    writeFileSync(projeto, JSON.stringify({ ...pedido, teto }));
    await rodar(PYTHON, [path.join(OFICINA, 'som', 'mixar.py'), projeto, mistura]);

    const excesso = (await picoNoVideo(mistura)) - PICO_MAXIMO;

    if (excesso <= 0) {
      return mistura;
    }

    if (tentativa === 5) {
      console.warn(`aviso: o som passa ${excesso.toFixed(1)} dB do pico de ${PICO_MAXIMO} dBTP`);

      return mistura;
    }

    teto -= excesso + 0.1;
  }
}

async function abrirPalco(navegador, url, vozes) {
  const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1920 } });
  const erros = [];

  pagina.on('pageerror', (erro) => erros.push(erro.stack ?? erro.message));

  pagina.on('console', (linha) => {
    if (linha.type() === 'error') {
      erros.push(linha.text());
    }
  });

  await pagina.addInitScript((dados) => (globalThis.__vozes = dados), vozes);

  const areas = opcoes.areas ? '&areas=1' : '';

  await pagina.goto(`${url}/oficina/palco/palco.html?video=${nome}${areas}`);

  await pagina
    .waitForFunction(() => globalThis.__pronto === true, null, { timeout: 60_000 })
    .catch(() => erros.push('O palco não ficou pronto em 60 s'));

  if (erros.length) {
    throw new Error(erros.join('\n'));
  }

  const cdp = await pagina.context().newCDPSession(pagina);
  const desenhar = async (instante, qualidade = 94) => {
    await pagina.evaluate((t) => globalThis.__quadro(t), instante);

    const { data } = await cdp.send('Page.captureScreenshot', {
      format: 'jpeg',
      quality: qualidade,
      optimizeForSpeed: true,
    });

    return Buffer.from(data, 'base64');
  };

  return { pagina, desenhar, erros };
}

const inicio = Date.now();
const { config } = await import(pathToFileURL(path.join(OFICINA, 'videos', nome, 'cena.js')).href);
const curto = opcoes.folha || opcoes.quadros || opcoes.conferir;
const liberar = await entrarNaFila(curto ? 6 : 2, curto ? 'olhada' : 'exportar');
const vozes = await prepararVoz(config.narracao);
const servidor = await abrirServidor();
const navegador = await chromium.launch({ args: ['--font-render-hinting=none'] });
const trabalho = pasta(CACHE, 'render', nome);

try {
  const primeiro = await abrirPalco(navegador, servidor.url, vozes);
  const { dur, sons, falas } = await primeiro.pagina.evaluate(() => globalThis.__projeto());

  if (opcoes.conferir) {
    const achados = await primeiro.pagina.evaluate(() => globalThis.__conferir());

    console.log(achados.length ? achados.join('\n') : 'Nenhum texto cortado ou fora da área.');
  } else if (opcoes.quadros) {
    for (const instante of opcoes.quadros.split(',').map(Number)) {
      const arquivo = path.join(trabalho, `quadro-${instante}.jpg`);

      writeFileSync(arquivo, await primeiro.desenhar(instante));
      console.log(arquivo);
    }
  } else if (opcoes.folha) {
    const quadros = pasta(trabalho, 'folha');

    for (let i = 0; i < 24; i += 1) {
      const imagem = await primeiro.desenhar((dur * (i + 0.5)) / 24, 80);

      writeFileSync(path.join(quadros, `${String(i).padStart(2, '0')}.jpg`), imagem);
    }

    const folha = path.join(trabalho, 'folha.jpg');

    await rodar(FFMPEG, [
      ...['-y', '-loglevel', 'error', '-framerate', '1', '-i', path.join(quadros, '%02d.jpg')],
      ...['-vf', 'scale=270:-1,tile=8x3:padding=6:color=0x888888', '-frames:v', '1', folha],
    ]);

    console.log(`${folha}  (${dur.toFixed(1)} s, da esquerda para a direita)`);
  } else if (opcoes.som) {
    const saida = path.join(ENTREGA, 'reels', `${nome}.mp4`);
    const provisorio = path.join(trabalho, 'som-novo.mp4');
    const mistura = await misturar(Math.round(dur * 30) / 30, sons, falas);

    await rodar(FFMPEG, [
      ...['-y', '-loglevel', 'error', '-i', saida, '-i', mistura, '-map', '0:v', '-map', '1:a'],
      ...['-c:v', 'copy', ...AAC, '-movflags', '+faststart', provisorio],
    ]);

    copyFileSync(provisorio, saida);
    console.log(`${saida}  som refeito`);
  } else {
    const fps = opcoes.rascunho ? 15 : 30;
    const total = Math.round(dur * fps);
    const quadros = path.join(trabalho, 'quadros');

    rmSync(quadros, { recursive: true, force: true });
    pasta(quadros);

    const processos = Math.max(1, Number(opcoes.processos));
    const palcos = [primeiro];

    while (palcos.length < processos) {
      palcos.push(await abrirPalco(navegador, servidor.url, vozes));
    }

    let proximo = 0;

    await Promise.all(
      palcos.map(async (palco) => {
        while (proximo < total) {
          const lote = proximo;

          proximo += 30;

          for (let i = lote; i < Math.min(lote + 30, total); i += 1) {
            const imagem = await palco.desenhar(i / fps);

            writeFileSync(path.join(quadros, `${String(i).padStart(5, '0')}.jpg`), imagem);
          }
        }
      }),
    );

    const erros = palcos.flatMap((palco) => palco.erros);

    if (erros.length) {
      throw new Error(erros.join('\n'));
    }

    const mistura = await misturar(total / fps, sons, falas);
    const saida = opcoes.rascunho
      ? path.join(trabalho, 'rascunho.mp4')
      : path.join(pasta(ENTREGA, 'reels'), `${nome}.mp4`);

    await rodar(FFMPEG, [
      ...['-y', '-loglevel', 'error', '-framerate', String(fps)],
      ...['-i', path.join(quadros, '%05d.jpg'), '-i', mistura],
      ...['-vf', 'scale=1080:1920:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p'],
      ...['-c:v', 'libx264', '-preset', opcoes.rascunho ? 'veryfast' : 'slow', '-crf', '20'],
      ...['-profile:v', 'high', '-level', '4.1', '-g', '60', '-maxrate', '8M', '-bufsize', '16M'],
      ...['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'],
      ...[...AAC, '-movflags', '+faststart', saida],
    ]);

    rmSync(quadros, { recursive: true, force: true });

    console.log(
      `${saida}  ${dur.toFixed(1)} s, pronto em ${Math.round((Date.now() - inicio) / 1000)} s`,
    );
  }
} finally {
  await navegador.close();
  servidor.fechar();
  liberar();
}
