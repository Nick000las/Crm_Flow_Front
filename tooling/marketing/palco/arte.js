/**
 * @file Palco das artes paradas: monta uma lâmina por vez, com as mesmas peças dos vídeos.
 */
import * as pecas from './pecas.js';

const palco = document.querySelector('#palco');
const { laminas } = await import(`/oficina/${new URLSearchParams(location.search).get('modulo')}`);
const fontes = ['600', '700'].map((peso) => `${peso} 40px "Plus Jakarta Sans"`);
const textos = ['400', '500', '600', '700'].map((peso) => `${peso} 40px Inter`);

await Promise.all([...fontes, ...textos].map((fonte) => document.fonts.load(fonte, 'Ação')));

palco.style.height = `${innerHeight}px`;

/** Foto do sistema (de `tomada.foto`), recortada numa janela: `recorte` em px da imagem original. */
function foto(pai, nome, { largura, altura, recorte, moldura = 'solta', ...posicao }) {
  const el = pecas.criar(pai, { classe: `abs moldura-${moldura}`, ...posicao });
  const visor = pecas.criar(el, { classe: 'visor', width: largura, height: altura });
  const img = pecas.criar(visor, { tag: 'img', position: 'absolute' });

  img.src = `/cache/fotos/${nome}.png`;

  img.addEventListener('load', () => {
    const { x = 0, y = 0, w = img.naturalWidth } = recorte ?? {};
    const escala = largura / w;

    img.style.width = `${img.naturalWidth * escala}px`;
    img.style.left = `${-x * escala}px`;
    img.style.top = `${-y * escala}px`;
  });

  return el;
}

/** Textos cortados, fora da margem ou miúdos demais para o celular. */
function conferir() {
  const avisos = [];

  for (const el of palco.querySelectorAll('.frase, .titulo, .txt')) {
    const r = el.getBoundingClientRect();
    const texto = el.textContent.trim().slice(0, 44);

    if (!texto) {
      continue;
    }

    if (r.left < 40 || r.right > 1040 || r.top < 40 || r.bottom > innerHeight - 40) {
      avisos.push(`fora da margem: "${texto}"`);
    }

    if (el.scrollWidth > el.clientWidth + 2) {
      avisos.push(`texto cortado: "${texto}"`);
    }

    if (Number.parseFloat(getComputedStyle(el).fontSize) < 28) {
      avisos.push(`miúdo: "${texto}"`);
    }
  }

  return avisos;
}

globalThis.__lamina = async (i) => {
  palco.replaceChildren();
  palco.removeAttribute('style');
  palco.style.height = `${innerHeight}px`;
  await laminas[i]({ palco, indice: i, total: laminas.length, pecas: { ...pecas, foto } });

  const imagens = [...palco.querySelectorAll('img')];

  await Promise.all(
    imagens.map((img) => img.decode().catch(() => console.error(`Imagem ausente: ${img.src}`))),
  );

  await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));

  return conferir();
};

globalThis.__laminas = laminas.length;
