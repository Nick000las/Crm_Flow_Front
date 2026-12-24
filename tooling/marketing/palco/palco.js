/**
 * @file Palco dos Reels: monta a cena do vídeo e desenha qualquer instante sob demanda. Nada aqui
 * depende do relógio: `__quadro(t)` sempre dá a mesma imagem, então vários processos dividem o filme.
 */
import { gsap } from 'gsap';

import * as pecas from './pecas.js';

const parametros = new URLSearchParams(location.search);
const video = parametros.get('video');
const palco = document.querySelector('#palco');

const { config, montar } = await import(`/oficina/videos/${video}/cena.js`);
const pesos = ['600 40px "Plus Jakarta Sans"', '700 40px "Plus Jakarta Sans"'];
const textos = ['400 40px Inter', '500 40px Inter', '600 40px Inter', '700 40px Inter'];

await Promise.all([...pesos, ...textos].map((fonte) => document.fonts.load(fonte, 'Ação')));

const tomadas = Object.fromEntries(
  await Promise.all(
    (config.tomadas ?? []).map(async (nome) => {
      const resposta = await fetch(`/cache/tomadas/${nome}/tomada.json`);

      if (!resposta.ok) {
        throw new Error(`Falta gravar a tomada "${nome}"`);
      }

      return [nome, await resposta.json()];
    }),
  ),
);

gsap.ticker.lagSmoothing(0);

const tl = gsap.timeline({ paused: true });
const ouvintes = [];
const sons = [];
const falas = [];
const vozes = globalThis.__vozes ?? {};
const ctx = {
  palco,
  tl,
  gsap,
  tomadas,
  vozes,
  falas,
  aoQuadro: (funcao) => ouvintes.push(funcao),
  /** Efeito sonoro no instante `t`. */
  som: (nome, t, vol = 0.6, pan = 0) => sons.push({ nome, t: Math.max(0, t), vol, pan }),
  /** Coloca uma fala da narração e devolve quando ela termina. */
  falar(id, t, vol = 1) {
    if (!vozes[id]) {
      throw new Error(`Fala "${id}" não está em config.narracao`);
    }

    falas.push({ id, t, vol });

    return t + vozes[id].dur;
  },
};

ctx.pecas = {
  ...pecas,
  tela: (pai, nome, opcoes) => pecas.criarTela(ctx, pai, nome, opcoes),
  legenda: (pai, opcoes) => pecas.legenda(ctx, pai, opcoes),
  contador: (el, opcoes) => pecas.contador(ctx, el, opcoes),
};

const dur = (await montar(ctx)) ?? config.dur;

// Passa uma vez por tudo em ordem, para cada animação guardar o valor inicial certo.
tl.progress(1).progress(0);

if (parametros.has('areas')) {
  for (const caixa of [
    { left: 0, top: 0, width: 1080, height: 220 },
    { left: 0, top: 1500, width: 1080, height: 420 },
    { left: 960, top: 900, width: 120, height: 640 },
  ]) {
    pecas.criar(palco, { classe: 'area', ...caixa });
  }
}

const quadro = async (t) => {
  tl.seek(Math.min(t, Math.max(tl.duration(), dur)), false);

  for (const ouvinte of ouvintes) {
    await ouvinte(t);
  }

  await new Promise((ok) => requestAnimationFrame(() => ok()));
};

globalThis.__quadro = quadro;
globalThis.__projeto = () => ({ dur, sons, falas });

/** Procura texto cortado, sob a interface do Instagram ou pequeno demais para o celular. */
globalThis.__conferir = async () => {
  const achados = new Map();

  for (let t = 0.2; t < dur; t += 0.4) {
    await quadro(t);

    for (const el of palco.querySelectorAll('.frase, .titulo, .legenda > span, .txt')) {
      const r = el.getBoundingClientRect();
      const texto = el.textContent.trim().slice(0, 44);

      if (
        !texto ||
        !r.width ||
        r.bottom < 40 ||
        r.top > 1900 ||
        Number.parseFloat(getComputedStyle(el).fontSize) < 4 ||
        !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
      ) {
        continue;
      }

      const erros = [];

      if (r.left < 40 || r.right > 1040) {
        erros.push('passa da lateral');
      }

      if (r.top < 200) {
        erros.push('sob o topo do Instagram');
      }

      if (r.bottom > 1500) {
        erros.push('sob a legenda do Instagram');
      }

      if (Number.parseFloat(getComputedStyle(el).fontSize) < 32) {
        erros.push('letra menor que 32px');
      }

      for (const erro of erros) {
        const chave = `${erro}: "${texto}"`;

        achados.set(chave, [...(achados.get(chave) ?? []), t.toFixed(1)]);
      }
    }
  }

  return [...achados].map(([chave, tempos]) => `${chave}  em ${tempos[0]}–${tempos.at(-1)} s`);
};

globalThis.__pronto = true;
