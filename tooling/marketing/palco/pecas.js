/**
 * @file Peças do palco: texto em palavras, tela real com câmera, cursor, destaques, legenda, fundos e
 * marca. São ingredientes, não modelos: cada vídeo monta a própria linguagem com elas.
 */
import { gsap } from 'gsap';

import { logotipo, palavra, simbolo } from './marca.js';

const FPS = 30;

/** Cria um elemento posicionado. `estilo` aceita números em px. */
export function criar(pai, { classe = '', html = '', tag = 'div', ...estilo } = {}) {
  const el = document.createElement(tag);

  el.className = classe;
  el.innerHTML = html;

  for (const [chave, valor] of Object.entries(estilo)) {
    const semUnidade = ['opacity', 'zIndex', 'fontWeight', 'lineHeight', 'flex', 'scale'];
    const texto = typeof valor === 'number' && !semUnidade.includes(chave) ? `${valor}px` : valor;

    if (chave.startsWith('--')) {
      el.style.setProperty(chave, valor);
    } else {
      el.style[chave] = texto;
    }
  }

  pai.append(el);

  return el;
}

/** Sorteio com semente: o mesmo vídeo sai igual em todo processo. */
export function sorteio(semente = 1) {
  let a = semente * 2654435761;

  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;

    let t = Math.imul(a ^ (a >>> 15), 1 | a);

    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Texto quebrado em palavras animáveis. `*palavra*` vira destaque; `|` quebra a linha.
 * Devolve `{ el, palavras }`. Com `janela: true`, cada palavra ganha máscara para subir de dentro.
 */
export function frase(pai, texto, { janela = false, classe = 'titulo', ...estilo } = {}) {
  const el = criar(pai, { classe: `abs frase ${classe}`, ...estilo });
  const palavras = [];
  let forte = false;

  texto.split('|').forEach((linha, i) => {
    if (i) {
      el.append(document.createElement('br'));
    }

    linha
      .trim()
      .split(/\s+/)
      .forEach((bruta, j) => {
        if (j) {
          el.append(' ');
        }

        const abre = bruta.startsWith('*');
        const fecha = /\*[.,!?:;…]*$/.test(bruta) && bruta.length > 1;

        if (abre) {
          forte = true;
        }

        const p = document.createElement(forte ? 'b' : 'span');

        p.className = 'p';
        p.textContent = bruta.replaceAll('*', '');

        if (fecha) {
          forte = false;
        }

        if (janela) {
          const caixa = criar(el, { classe: 'janela', tag: 'span' });

          caixa.append(p);
        } else {
          el.append(p);
        }

        palavras.push(p);
      });
  });

  return { el, palavras };
}

/** Quebra um texto em letras (para digitar, espalhar, embaralhar). */
export function letras(el) {
  const texto = el.textContent;

  el.textContent = '';

  return [...texto].map((letra) => {
    const s = document.createElement('span');

    s.textContent = letra;
    s.style.cssText = 'display:inline-block;white-space:pre';
    el.append(s);

    return s;
  });
}

const CURSOR = `<svg width="44" height="50" viewBox="0 0 22 25"><path d="M2 1.5v18.2l4.9-4.3 3 7 3.4-1.5-3-6.8h6.6z" fill="#0f1b33" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>`;

/**
 * Tela real gravada por `motor/tomada.js`, com moldura e câmera.
 *  - `tocar(em, { de, ate, velocidade, sons })` roda um trecho; fora dele, a tela fica parada.
 *  - `camera(em, dur, foco, { folga, ease })` aproxima de uma marca (nome), de uma caixa {x,y,w,h}
 *    ou de `'tudo'`. O corte ocupa o visor sem deformar.
 *  - `ponto(foco)` devolve a posição no visor de uma marca (para prender balão, seta e contorno).
 */
export function criarTela(
  ctx,
  pai,
  nome,
  { moldura = 'celular', largura, altura, x, y, z, foco, cursor = true },
) {
  const dados = ctx.tomadas[nome];

  if (!dados) {
    throw new Error(`Tomada "${nome}" não está em config.tomadas`);
  }

  const borda = moldura === 'celular' ? 14 : 0;
  const el = criar(pai, { classe: `abs moldura-${moldura}`, left: x, top: y, zIndex: z ?? 1 });

  if (moldura === 'janela') {
    criar(el, { classe: 'barra-janela', html: '<i></i><i></i><i></i>' });
  }

  const visorL = largura - borda * 2;
  const visorA = altura ?? Math.round((visorL * dados.altura) / dados.largura);
  const visor = criar(el, { classe: 'visor', width: visorL, height: visorA });
  const filme = criar(visor, { classe: 'filme', width: dados.largura, height: dados.altura });
  const tela = criar(filme, { tag: 'canvas' });
  const pintura = tela.getContext('2d', { alpha: false });
  const seta = criar(visor, { classe: 'cursor', html: dados.toque ? '' : CURSOR });

  if (dados.toque) {
    Object.assign(seta.style, { width: '74px', height: '74px', borderRadius: '50%' });

    Object.assign(seta.style, {
      background: 'rgb(45 91 255 / 32%)',
      border: '3px solid #2d5bffb0',
    });
  }

  const cheio = Math.max(visorL / dados.largura, visorA / dados.altura);
  const caixa = (alvo) => {
    if (alvo === 'tudo' || !alvo) {
      return { x: 0, y: 0, w: dados.largura, h: dados.altura };
    }

    if (typeof alvo !== 'string') {
      return alvo;
    }

    if (!dados.marcas[alvo]) {
      throw new Error(`Tomada "${nome}" sem a marca "${alvo}"`);
    }

    return dados.marcas[alvo];
  };
  const enquadrar = (alvo, folga = 1.25) => {
    const c = caixa(alvo);
    const zoom =
      alvo === 'tudo' || !alvo
        ? cheio
        : Math.max(cheio, Math.min(visorL / (c.w * folga), visorA / (c.h * folga)));
    const meiaL = visorL / zoom / 2;
    const meiaA = visorA / zoom / 2;

    return {
      zoom,
      cx: gsap.utils.clamp(meiaL, dados.largura - meiaL, c.x + c.w / 2),
      cy: gsap.utils.clamp(meiaA, dados.altura - meiaA, c.y + c.h / 2),
    };
  };
  const estado = { t: 0, vivo: 1, ...enquadrar(foco) };
  const ultimo = dados.quadros.length - 1;
  let pintado = null;
  const imagens = new Map();
  const carregar = (id) => {
    if (!imagens.has(id)) {
      if (imagens.size > 45) {
        const [velho] = imagens.keys();

        imagens.get(velho).then((bitmap) => bitmap.close());
        imagens.delete(velho);
      }

      imagens.set(
        id,
        fetch(`/cache/tomadas/${nome}/${id}.jpg`)
          .then((resposta) => resposta.blob())
          .then((dadosDaImagem) => createImageBitmap(dadosDaImagem)),
      );
    }

    return imagens.get(id);
  };

  ctx.aoQuadro(async () => {
    if (!el.isConnected || getComputedStyle(el).visibility === 'hidden') {
      return;
    }

    const i = gsap.utils.clamp(0, ultimo, Math.round(estado.t * FPS));
    const id = dados.quadros[i];

    if (id !== pintado) {
      const imagem = await carregar(id);

      if (tela.width !== imagem.width) {
        Object.assign(tela, { width: imagem.width, height: imagem.height });
      }

      pintura.drawImage(imagem, 0, 0);
      pintado = id;
    }

    const px = visorL / 2 - estado.cx * estado.zoom;
    const py = visorA / 2 - estado.cy * estado.zoom;

    filme.style.transform = `translate(${px}px, ${py}px) scale(${estado.zoom})`;

    const [cx, cy, apertado] = dados.cursor[i];
    const sx = cx * estado.zoom + px;
    const sy = cy * estado.zoom + py;

    if (dados.toque) {
      seta.style.opacity = cursor && apertado ? estado.vivo : 0;
      seta.style.transform = `translate(${sx - 37}px, ${sy - 37}px) scale(${apertado ? 0.85 : 1})`;
    } else {
      seta.style.opacity = cursor ? estado.vivo : 0;
      seta.style.transform = `translate(${sx - 4}px, ${sy - 3}px) scale(${apertado ? 0.84 : 1})`;
    }
  });

  const objeto = {
    el,
    visor,
    filme,
    estado,
    dados,
    largura: visorL,
    altura: visorA,
    dur: ultimo / FPS,
    marca: caixa,
    tocar(em, { de = 0, ate = ultimo / FPS, velocidade = 1, sons = true } = {}) {
      const inicio = typeof de === 'string' ? caixa(de).t : de;
      const fim = typeof ate === 'string' ? caixa(ate).t : ate;
      const dur = Math.max(0.01, (fim - inicio) / velocidade);

      ctx.tl.fromTo(
        estado,
        { t: inicio },
        { t: fim, duration: dur, ease: 'none', immediateRender: false },
        em,
      );

      if (sons) {
        const dentro = (t) => t >= inicio && t <= fim;
        const quando = (t) => em + (t - inicio) / velocidade;

        for (const t of dados.cliques.filter(dentro)) {
          ctx.som(dados.toque ? 'toque' : 'clique', quando(t), 0.5);
        }

        for (const t of dados.teclas.filter(dentro)) {
          ctx.som('tecla', quando(t), 0.22);
        }
      }

      return em + dur;
    },
    camera(em, dur, alvo, { folga, ease = 'power3.inOut' } = {}) {
      ctx.tl.to(estado, { ...enquadrar(alvo, folga), duration: Math.max(dur, 0.001), ease }, em);

      return em + dur;
    },
    /** Contorno que abraça uma marca e acompanha a câmera. */
    contorno(alvo, { cor = '#2d5bff', folga = 8, raio = 14, espessura = 4 } = {}) {
      const c = caixa(alvo);

      return criar(filme, {
        classe: 'abs',
        left: c.x - folga,
        top: c.y - folga,
        width: c.w + folga * 2,
        height: c.h + folga * 2,
        borderRadius: raio,
        border: `${espessura}px solid ${cor}`,
        zIndex: 3,
      });
    },
    /** Escurece tudo menos a marca. */
    holofote(alvo, { folga = 10, raio = 16, forca = 0.62 } = {}) {
      const c = caixa(alvo);

      return criar(filme, {
        classe: 'abs',
        left: c.x - folga,
        top: c.y - folga,
        width: c.w + folga * 2,
        height: c.h + folga * 2,
        borderRadius: raio,
        boxShadow: `0 0 0 3000px rgb(15 27 51 / ${forca * 100}%)`,
        zIndex: 2,
      });
    },
  };

  return objeto;
}

/** Legenda da narração, em blocos curtos. Chame depois de `falar`. */
export function legenda(ctx, pai, { top = 1270, classe = '', porBloco = 5, cor } = {}) {
  const el = criar(pai, { classe: `legenda ${classe}`, top });
  const blocos = [];

  for (const fala of ctx.falas) {
    const palavras = ctx.vozes[fala.id].palavras.map((p) => ({
      ...p,
      t: fala.t + p.ini,
      f: fala.t + p.fim,
    }));
    let atual = [];

    palavras.forEach((p, i) => {
      atual.push(p);

      const sobra = palavras.length - i - 1;
      const pausa = /[.,!?:;…]$/.test(p.texto) && atual.length >= 2;

      if ((atual.length >= porBloco && sobra !== 1) || pausa || sobra === 0) {
        blocos.push(atual);
        atual = [];
      }
    });
  }

  const caixas = blocos.map((bloco, i) => {
    const caixa = criar(el, { tag: 'span', position: i ? 'absolute' : 'relative' });

    Object.assign(caixa.style, {
      position: 'absolute',
      left: '50%',
      transform: 'translateX(-50%)',
    });

    caixa.style.width = 'max-content';

    const partes = bloco.map((p, j) => {
      if (j) {
        caixa.append(' ');
      }

      const s = document.createElement('span');

      s.textContent = p.texto;
      caixa.append(s);

      return s;
    });

    return { caixa, partes, bloco };
  });

  ctx.aoQuadro((t) => {
    caixas.forEach(({ caixa, partes, bloco }, i) => {
      const seguinte = blocos[i + 1]?.[0].t ?? Infinity;
      const fim = Math.min(bloco.at(-1).f + 0.35, seguinte);
      const viva = t >= bloco[0].t - 0.04 && t < fim;

      caixa.style.visibility = viva ? 'visible' : 'hidden';

      if (viva && cor) {
        partes.forEach((s, j) => (s.style.color = t >= bloco[j].t - 0.03 ? cor : ''));
      }
    });
  });

  return el;
}

/** Traço desenhado à mão entre pontos, animável por `strokeDashoffset` (de 1 a 0). */
export function traco(pai, d, { cor = '#2d5bff', espessura = 10, z = 10, ponta = 'round' } = {}) {
  const svg = criar(pai, { classe: 'abs', left: 0, top: 0, zIndex: z });

  svg.innerHTML = `<svg width="1080" height="1920" viewBox="0 0 1080 1920" fill="none" style="overflow:visible"><path d="${d}" pathLength="1" stroke="${cor}" stroke-width="${espessura}" stroke-linecap="${ponta}" stroke-linejoin="round" stroke-dasharray="1 1" stroke-dashoffset="1"/></svg>`;

  return svg.querySelector('path');
}

/** Número que conta, no formato do Brasil. */
export function contador(ctx, el, { em, dur, de = 0, ate, formato = {} }) {
  const valor = { v: de };
  const escrever = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0, ...formato });

  ctx.tl.to(valor, { v: ate, duration: dur, ease: 'power2.out' }, em);
  ctx.aoQuadro(() => (el.textContent = escrever.format(valor.v)));
}

export { logotipo, palavra, simbolo };
