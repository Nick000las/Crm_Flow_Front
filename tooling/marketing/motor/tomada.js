/**
 * @file Grava a interface REAL do sistema quadro a quadro. O relógio da página fica na nossa mão:
 * cada quadro avança 1/30 s de JavaScript e de animação, então o resultado é liso mesmo que a
 * captura demore. O cursor não é gravado: a posição vai no `tomada.json` e o palco desenha.
 *
 * Só aponte para o ambiente de demonstração, com dados fictícios.
 */
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { existsSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import { chromium } from '@playwright/test';

import { CACHE, pasta } from './ambiente.js';

const FPS = 30;
const APARELHOS = {
  celular: { width: 390, height: 844, dpr: 2.75, toque: true },
  computador: { width: 1280, height: 800, dpr: 2, toque: false },
  largo: { width: 1440, height: 900, dpr: 1.75, toque: false },
  estreito: { width: 820, height: 1060, dpr: 2, toque: false },
};
const suave = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);

/**
 * @param {{ nome: string, url: string, aparelho?: keyof typeof APARELHOS, sessao?: string,
 *   tema?: 'light' | 'dark', tamanho?: object, preparar?: (page: any) => Promise<void> }} pedido
 *   `sessao`: arquivo storageState do Playwright, com o login do ambiente de demonstração.
 */
export async function abrirTomada({ nome, url, aparelho = 'celular', sessao, tema, ...resto }) {
  const tela = { ...APARELHOS[aparelho], ...resto.tamanho };
  // O Chromium reduzido só fala inglês: os campos de data apareceriam como "dd/mm/yyyy".
  const navegador = await chromium.launch({
    channel: 'chromium',
    args: ['--font-render-hinting=none', '--lang=pt-BR'],
    env: { ...process.env, LANGUAGE: 'pt_BR' },
  });
  const contexto = await navegador.newContext({
    viewport: { width: tela.width, height: tela.height },
    deviceScaleFactor: tela.dpr,
    hasTouch: tela.toque,
    isMobile: tela.toque,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    colorScheme: tema ?? 'light',
    storageState: sessao,
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const page = await contexto.newPage();

  await page.clock.install({ time: new Date() });
  await resto.preparar?.(page);
  await page.goto(url);

  const cdp = await contexto.newCDPSession(page);

  const destino = path.join(CACHE, 'tomadas', nome);

  rmSync(destino, { recursive: true, force: true });
  pasta(destino);

  const dados = {
    nome,
    fps: FPS,
    largura: tela.width,
    altura: tela.height,
    toque: tela.toque,
    quadros: [],
    cursor: [],
    cliques: [],
    teclas: [],
    marcas: {},
  };
  const cursor = { x: tela.width * 0.6, y: tela.height * 0.75, apertado: false };
  let gravando = false;

  /** Avança as animações do navegador (CSS e WAAPI), que o relógio falso não alcança. */
  const avancarAnimacoes = (ms) =>
    page.evaluate((passo) => {
      for (const animacao of document.getAnimations()) {
        const fim = animacao.effect?.getComputedTiming().endTime ?? 0;

        if (!animacao.__presa) {
          animacao.__presa = true;
          animacao.pause();
          // O Motion marca o início pelo relógio falso, e o tempo pode nascer negativo.
          animacao.currentTime = Math.max(0, Number(animacao.currentTime ?? 0));
          continue;
        }

        const agora = Math.max(0, Number(animacao.currentTime ?? 0)) + passo;

        if (Number.isFinite(fim) && agora >= fim) {
          animacao.finish();
        } else {
          animacao.currentTime = agora;
        }
      }
    }, ms);

  async function quadro() {
    await page.clock.runFor(Math.round(1000 / FPS));
    await avancarAnimacoes(1000 / FPS);

    // Sem `clip`, o Chromium devolve a tela em 1x e ela borra quando a câmera chega perto. O
    // recorte é contado do topo do documento, por isso soma a rolagem.
    const [x, y] = await page.evaluate(() => [window.scrollX, window.scrollY]);
    const { data } = await cdp.send('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 93,
      optimizeForSpeed: true,
      clip: { x, y, width: tela.width, height: tela.height, scale: tela.dpr },
    });
    const imagem = Buffer.from(data, 'base64');
    // Quadro repetido aponta para a mesma imagem: a tela parada não ocupa disco.
    const id = createHash('sha1').update(imagem).digest('hex').slice(0, 14);
    const arquivo = path.join(destino, `${id}.jpg`);

    if (!existsSync(arquivo)) {
      writeFileSync(arquivo, imagem);
    }

    dados.quadros.push(id);
    dados.cursor.push([Math.round(cursor.x), Math.round(cursor.y), cursor.apertado ? 1 : 0]);
  }

  const agora = () => dados.quadros.length / FPS;
  const caixaDe = async (alvo) => {
    if (typeof alvo.x === 'number') {
      return { width: 0, height: 0, ...alvo };
    }

    const caixa = await alvo.first().boundingBox();

    if (!caixa) {
      throw new Error(`Tomada ${nome}: alvo sem caixa em ${agora().toFixed(1)} s`);
    }

    return caixa;
  };

  const t = {
    page,
    agora,
    /** Espera a tela assentar fora da gravação (carregamento não entra no filme). */
    async assentar(ms = 1200) {
      // Filmando, só dá tempo de a resposta do servidor chegar; as animações seguem em cena.
      if (gravando) {
        await page.clock.runFor(50);
        await new Promise((ok) => setTimeout(ok, Math.min(ms, 400)));

        return;
      }

      for (let volta = 0; volta < 3; volta += 1) {
        await page.waitForLoadState('networkidle').catch(() => {});

        await new Promise((ok) => setTimeout(ok, ms / 6));
        // O relógio é nosso: sem empurrá-lo, a entrada das telas fica pela metade.
        await page.clock.runFor(ms / 3 + 400);

        await page.evaluate(() => {
          for (const animacao of document.getAnimations()) {
            if (Number.isFinite(animacao.effect?.getComputedTiming().endTime)) {
              animacao.finish();
            }
          }
        });
      }

      await new Promise((ok) => setTimeout(ok, 120));
    },
    /** Congela o relógio e começa a filmar. */
    async gravar() {
      await t.assentar();

      // O relógio da página corre à frente do nosso depois de `assentar`.
      const naPagina = await page.evaluate(() => Date.now());

      await page.clock.pauseAt(new Date(naPagina + 1000));
      gravando = true;
      await quadro();
    },
    async esperar(segundos) {
      for (let i = 0; i < Math.round(segundos * FPS); i += 1) {
        await quadro();
      }
    },
    /** Filma até a condição valer; para resposta do servidor que muda a tela. */
    async ate(localizador, limite = 6) {
      for (let i = 0; i < limite * FPS; i += 1) {
        if (await localizador.first().isVisible()) {
          return;
        }

        await quadro();
        await new Promise((ok) => setTimeout(ok, 15));
      }

      throw new Error(`Tomada ${nome}: esperou ${limite} s por um elemento que não apareceu`);
    },
    /** Leva o cursor até o alvo em curva leve, como uma mão. */
    async mover(alvo, segundos = 0.7, desvio = { x: 0, y: 0 }) {
      const caixa = await caixaDe(alvo);
      const de = { x: cursor.x, y: cursor.y };
      const para = {
        x: caixa.x + caixa.width / 2 + desvio.x,
        y: caixa.y + caixa.height / 2 + desvio.y,
      };
      const arco = Math.min(40, Math.hypot(para.x - de.x, para.y - de.y) * 0.08);
      const passos = Math.max(1, Math.round(segundos * FPS));

      for (let i = 1; i <= passos; i += 1) {
        const p = suave(i / passos);

        cursor.x = de.x + (para.x - de.x) * p;
        cursor.y = de.y + (para.y - de.y) * p - Math.sin(Math.PI * p) * arco;

        if (!tela.toque || cursor.apertado) {
          await page.mouse.move(cursor.x, cursor.y);
        }

        await quadro();
      }
    },
    /** Move, aperta e solta. `antes`: respiro entre chegar e clicar. */
    async clicar(alvo, { segundos = 0.7, antes = 0.12, desvio } = {}) {
      await t.mover(alvo, segundos, desvio);
      await t.esperar(antes);
      dados.cliques.push(agora());
      cursor.apertado = true;
      await quadro();

      if (tela.toque) {
        await page.touchscreen.tap(cursor.x, cursor.y);
      } else {
        await page.mouse.click(cursor.x, cursor.y);
      }

      await quadro();
      await quadro();
      cursor.apertado = false;
      await quadro();
    },
    /** Digita no campo com foco, em ritmo humano. */
    async digitar(texto, letrasPorSegundo = 14) {
      let sobra = 0;

      for (const letra of texto) {
        await page.keyboard.insertText(letra);
        dados.teclas.push(agora());
        sobra += FPS / letrasPorSegundo;

        while (sobra >= 1) {
          await quadro();
          sobra -= 1;
        }
      }
    },
    async tecla(combinacao) {
      dados.teclas.push(agora());
      await page.keyboard.press(combinacao);
      await quadro();
    },
    /** Arrasta com o mouse, com o cartão acompanhando. */
    async arrastar(de, para, { segundos = 1.1, desvio, pausa = 0.25 } = {}) {
      await t.mover(de, 0.6);
      dados.cliques.push(agora());
      cursor.apertado = true;
      await page.mouse.down();
      await t.esperar(0.15);
      await t.mover(para, segundos, desvio);
      await t.esperar(pausa);
      await page.mouse.up();
      cursor.apertado = false;
      dados.cliques.push(agora());
      await quadro();
    },
    /** Rola um elemento (ou a página) com desaceleração. */
    async rolar(distancia, segundos = 1, alvo) {
      const rolavel = alvo
        ? await alvo.first().elementHandle()
        : await page.evaluateHandle(() => document.scrollingElement);
      const { x, y } = await rolavel.evaluate((el) => ({ x: el.scrollLeft, y: el.scrollTop }));
      const { dx = 0, dy = 0 } = typeof distancia === 'number' ? { dy: distancia } : distancia;
      const passos = Math.round(segundos * FPS);

      for (let i = 1; i <= passos; i += 1) {
        const p = suave(i / passos);

        await rolavel.evaluate(
          (el, onde) => el.scrollTo({ left: onde.x, top: onde.y, behavior: 'instant' }),
          { x: x + dx * p, y: y + dy * p },
        );

        await quadro();
      }
    },
    /** Guarda o instante e a caixa de um elemento, para a câmera e os destaques do palco. */
    async marca(rotulo, alvo) {
      const caixa = alvo
        ? await caixaDe(alvo)
        : { x: 0, y: 0, width: tela.width, height: tela.height };

      dados.marcas[rotulo] = {
        t: agora(),
        x: Math.round(caixa.x),
        y: Math.round(caixa.y),
        w: Math.round(caixa.width),
        h: Math.round(caixa.height),
      };
    },
    /** Foto parada, para arte e carrossel. */
    async foto(arquivo, alvo) {
      const caminho = path.join(pasta(CACHE, 'fotos'), `${arquivo}.png`);

      await (alvo ? alvo.first() : page).screenshot({ path: caminho });

      return caminho;
    },
    async fim() {
      if (dados.quadros.length) {
        writeFileSync(path.join(destino, 'tomada.json'), JSON.stringify(dados));

        const unicos = new Set(dados.quadros).size;

        console.log(`${nome}: ${agora().toFixed(1)} s, ${unicos} imagens`);
      }

      await navegador.close();

      return dados;
    },
  };

  return t;
}
