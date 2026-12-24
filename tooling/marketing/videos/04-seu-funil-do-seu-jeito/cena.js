/**
 * @file Reel "Seu funil, do seu jeito": um só movimento de câmera. Ela segue o cursor de texto, letra
 * por letra, recua até o editor do funil, acompanha a etapa, mergulha na cor nova e sai na ficha do cliente.
 */
const BPM = 106;
const TEMPO = 60 / BPM;
const COR = '#12a594';
const TINTA = '#0f1b33';
/** Altura da faixa das frases, sobre o cabeçalho do editor. */
const FAIXA = 440;
/** Onde começa a ficha do cliente, abaixo do título. */
const ALTURA_DA_FICHA = 700;
const NOME = 'Amostra na mão do cliente';

export const config = {
  dur: 22,
  tomadas: ['e1-04-editor', 'e1-04-ficha'],
  trilha: {
    estilo: 'marimba_curiosa',
    bpm: BPM,
    semente: 41,
    volume: 0.9,
    secoes: [
      { ate: TEMPO * 8, energia: 0.3 },
      { ate: TEMPO * 28, energia: 0.7 },
      { ate: TEMPO * 30, energia: 0.2 },
      { ate: 22, energia: 0.85 },
    ],
  },
};

export async function montar({ palco, tl, gsap, pecas, som, aoQuadro }) {
  const { criar, frase } = pecas;
  const geist = new FontFace(
    'Geist',
    'url(/oficina/videos/04-seu-funil-do-seu-jeito/geist.woff2)',
    {
      weight: '100 900',
    },
  );

  document.fonts.add(await geist.load());

  const entre = gsap.utils.clamp(0, 1);
  const seguir = { ligado: 1 };
  const alvo = {};

  // Primeiro a câmera, depois a tela: assim o quadro já nasce enquadrado
  aoQuadro(() => {
    if (!seguir.ligado) {
      return;
    }

    const { teclas, campo, medidas } = alvo;
    const { estado } = alvo.editor;
    const n = teclas.filter((quando) => quando <= estado.t + 0.001).length;
    const anterior = teclas[n - 1] ?? estado.t;
    const p = entre((estado.t - anterior) / 0.09);
    const x = medidas[Math.max(0, n - 1)] + (medidas[n] - medidas[Math.max(0, n - 1)]) * p;

    letras.textContent = NOME.slice(0, n);
    caret.style.left = `${campo.x + medidas[n] + 0.5}px`;
    estado.cx = campo.x + Math.max(20, x - 12);
  });

  const editor = pecas.tela(palco, 'e1-04-editor', {
    moldura: 'crua',
    largura: 1080,
    altura: 1920,
    x: 0,
    y: 0,
    foco: 'texto',
  });

  const campo = editor.marca('texto');
  const teclas = editor.dados.teclas.slice(0, NOME.length);

  // O nome em vetor, por cima da gravação, para continuar nítido em 15 vezes o tamanho
  const pincel = document.createElement('canvas').getContext('2d');
  const corpo = campo.h;

  pincel.font = `400 ${corpo}px Geist`;

  const medidas = Array.from(
    { length: NOME.length + 1 },
    (_, i) => pincel.measureText(NOME.slice(0, i)).width,
  );

  Object.assign(alvo, { editor, teclas, campo, medidas });

  const lente = criar(editor.filme, {
    classe: 'abs',
    left: 0,
    top: campo.y - 120,
    width: editor.dados.largura,
    height: 260,
    background: '#fff',
    zIndex: 3,
  });
  const letras = criar(lente, {
    classe: 'abs',
    left: campo.x,
    top: 120 - corpo * 0.75,
    height: corpo * 1.5,
    font: `400 ${corpo}px/1.5 Geist`,
    whiteSpace: 'pre',
    color: TINTA,
  });
  const caret = criar(lente, {
    classe: 'abs',
    top: 120 - corpo * 0.62,
    width: 1.1,
    height: corpo * 1.24,
    background: COR,
  });

  Object.assign(editor.estado, { t: 0, zoom: 14, cy: campo.y, cx: campo.x + 20 });

  // 1. Letra por letra
  const abre = frase(palco, 'Aqui, a etapa|se chama', {
    left: 80,
    top: 300,
    width: 920,
    fontSize: 118,
    janela: true,
    zIndex: 5,
  });

  const [primeira] = teclas;
  const escreve = 0.35;
  const fimDaEscrita = escreve + (teclas.at(-1) - primeira) / 0.95;

  editor.tocar(escreve, { de: primeira - 0.03, ate: teclas.at(-1) + 0.1, velocidade: 0.95 });

  // 2. A câmera recua: era uma etapa do funil
  const recua = fimDaEscrita + 0.35;

  tl.set(seguir, { ligado: 0 }, recua);
  editor.camera(recua, 1.3, 'texto', { folga: 1.15, ease: 'expo.inOut' });
  tl.to(lente, { autoAlpha: 0, duration: 0.35 }, recua + 0.75);
  som('sopro_longo', recua + 0.1, 0.5);
  tl.to(abre.palavras, { yPercent: -150, duration: 0.3, stagger: 0.02, ease: 'power3.in' }, recua);

  // A faixa da cor desce sobre o cabeçalho e guarda as frases: nenhuma cobre o editor
  const faixa = criar(palco, {
    classe: 'abs',
    left: 0,
    top: 0,
    width: 1080,
    height: FAIXA,
    background: COR,
    zIndex: 6,
  });

  tl.from(faixa, { y: -FAIXA - 10, duration: 0.6, ease: 'expo.out' }, recua + 0.85);

  const dizer = (texto, entra, sai) => {
    const { palavras } = frase(faixa, texto, {
      left: 70,
      top: 250,
      width: 980,
      fontSize: 128,
      janela: true,
    });

    tl.from(palavras, { yPercent: 115, duration: 0.4, stagger: 0.05, ease: 'expo.out' }, entra);
    tl.to(palavras, { yPercent: -150, duration: 0.2, stagger: 0.02, ease: 'power3.in' }, sai);
    som('pop', entra, 0.5);
  };

  /** Enquadra a partir de baixo da faixa: `topo` é a primeira linha visível da tela gravada. */
  const abaixo = (x, topo, w) => ({ x, y: topo - (FAIXA * w) / 1080, w, h: (w * 16) / 9 });
  const justo = { folga: 1, ease: 'power2.inOut' };
  const LISTA = abaixo(20, 296, 370);
  const nomeia = recua + 1.15;
  let t = editor.tocar(nomeia, { de: teclas.at(-1) + 0.1, ate: 'nomeada' });

  dizer('E pode.', recua + 1.05, t + 0.55);
  editor.camera(recua + 1.3, 0.9, LISTA, justo);

  // 3. A ordem
  t += 0.8;

  dizer('Mude a ordem.', t, t + editor.marca('ordenada').t - editor.marca('nomeada').t - 0.05);

  t = editor.tocar(t, { de: 'nomeada', ate: 'ordenada' });
  som('soltar', t - 0.5, 0.6);

  // 4. A cor
  const abrePainel = t + editor.marca('painelCor').t - editor.marca('ordenada').t;
  const trocada = t + editor.marca('trocada').t - editor.marca('ordenada').t;

  editor.camera(t, 0.55, abaixo(170, 296, 370), justo);
  editor.camera(abrePainel - 0.35, 0.6, abaixo(26, 484, 380), justo);
  editor.camera(trocada + 0.4, 0.6, abaixo(110, 590, 430), justo);

  const pintada = t + editor.marca('pintada').t - editor.marca('ordenada').t;

  dizer('Troque a cor.', t + 0.2, pintada + 0.2);
  t = editor.tocar(t, { de: 'ordenada', ate: 'pintada' });
  editor.camera(pintada - 0.95, 0.5, LISTA, justo);
  som('plim', t, 0.4);

  // 5. Mergulho na cor
  const bola = criar(palco, {
    classe: 'abs',
    left: -100,
    top: -100,
    width: 200,
    height: 200,
    borderRadius: '50%',
    background: COR,
    zIndex: 8,
  });
  const mergulho = { r: 0, p: 0 };
  let ancora = () => ({ x: 540, y: 960 });

  tl.set(bola, { autoAlpha: 0 }, 0);

  aoQuadro(() => {
    const { x, y } = ancora();

    bola.style.transform = `translate(${x + (540 - x) * mergulho.p}px, ${y + (960 - y) * mergulho.p}px) scale(${mergulho.r / 100})`;
  });

  const pontoDe = (tela, marca) => {
    const m = tela.marca(marca);
    const { cx, cy, zoom } = tela.estado;
    const meio = tela === editor ? 960 : (1920 + ALTURA_DA_FICHA) / 2;

    return {
      x: 540 + (m.x + m.w / 2 - cx) * zoom,
      y: meio + (m.y + m.h / 2 - cy) * zoom,
      r: (m.w / 2) * zoom,
    };
  };
  const quadro = pecas.tela(palco, 'e1-04-ficha', {
    moldura: 'crua',
    largura: 1080,
    altura: 1920 - ALTURA_DA_FICHA,
    x: 0,
    y: ALTURA_DA_FICHA,
    z: 2,
    foco: 'ponto',
    cursor: false,
  });
  const funda = t + 0.35;

  tl.set(quadro.el, { autoAlpha: 0 }, 0);
  tl.set(bola, { autoAlpha: 1 }, funda);
  tl.fromTo(mergulho, { r: 8, p: 0 }, { r: 1250, p: 1, duration: 0.65, ease: 'expo.in' }, funda);
  editor.camera(funda, 0.65, 'bolinha', { folga: 14, ease: 'expo.in' });
  som('subida', funda - 0.72, 0.4);
  som('impacto_macio', funda + 0.62, 0.5);

  const emerge = funda + 0.72;

  tl.set(quadro.el, { autoAlpha: 1 }, emerge);
  tl.set([editor.el, faixa], { autoAlpha: 0 }, emerge);
  tl.to(mergulho, { r: 10, p: 0, duration: 0.8, ease: 'expo.out' }, emerge);
  tl.set(bola, { autoAlpha: 0 }, emerge + 0.85);
  quadro.camera(emerge, 1.1, { x: 0, y: 6, w: 480, h: 542 }, { folga: 1, ease: 'expo.out' });
  quadro.tocar(emerge, {});

  const vale = frase(palco, 'Na ficha,|já vale.', {
    left: 80,
    top: 300,
    width: 920,
    fontSize: 150,
    janela: true,
    zIndex: 7,
  });

  tl.from(
    vale.palavras,
    { yPercent: 115, duration: 0.5, stagger: 0.06, ease: 'expo.out' },
    emerge + 0.7,
  );

  tl.to(vale.palavras, { autoAlpha: 0, duration: 0.1 }, emerge + 3.45);

  // 6. A cor volta e deixa as linhas em branco para quem assiste
  const fim = emerge + 3;

  ancora = () =>
    mergulho.p === 0 && mergulho.r < 1
      ? { x: 540, y: 960 }
      : pontoDe(tl.time() < emerge ? editor : quadro, tl.time() < emerge ? 'bolinha' : 'ponto');

  tl.set(bola, { autoAlpha: 1 }, fim);

  tl.fromTo(
    mergulho,
    { r: 10, p: 0 },
    { r: 1250, p: 1, duration: 0.6, ease: 'expo.in', immediateRender: false },
    fim,
  );

  som('sopro_longo', fim + 0.1, 0.5);

  const chamada = frase(palco, 'E as suas|etapas?', {
    left: 80,
    top: 300,
    width: 920,
    fontSize: 170,
    zIndex: 9,
    janela: true,
  });
  const apoio = frase(palco, 'Escreva aqui, na ordem.', {
    left: 84,
    top: 1240,
    width: 920,
    fontSize: 74,
    zIndex: 9,
    janela: true,
  });
  const tc = fim + 0.62;

  tl.from(chamada.palavras, { yPercent: 115, duration: 0.5, stagger: 0.07, ease: 'expo.out' }, tc);

  tl.from(
    apoio.palavras,
    { yPercent: 115, duration: 0.5, stagger: 0.05, ease: 'expo.out' },
    tc + 0.9,
  );

  [1, 2, 3].forEach((numero, i) => {
    const y = 760 + i * 150;
    const linha = criar(palco, {
      classe: 'abs',
      left: 84,
      top: y,
      width: 912,
      height: 110,
      borderBottom: `6px solid ${TINTA}`,
      zIndex: 9,
    });

    criar(linha, {
      classe: 'txt',
      html: String(numero),
      font: "600 78px 'Plus Jakarta Sans'",
      color: TINTA,
    });

    tl.from(
      linha,
      { clipPath: 'inset(0 100% 0 0)', duration: 0.5, ease: 'expo.out' },
      tc + 0.35 + i * TEMPO * 0.5,
    );

    som('batida_madeira', tc + 0.35 + i * TEMPO * 0.5, 0.35);
  });

  const marca = criar(palco, {
    classe: 'abs',
    left: 84,
    top: 1390,
    html: pecas.logotipo({ altura: 92, ponto: '#fff' }),
    zIndex: 9,
  });

  tl.from(marca, { autoAlpha: 0, y: 30, duration: 0.5, ease: 'power3.out' }, tc + 1.3);

  const espera = criar(palco, {
    classe: 'abs',
    left: 170,
    top: 768,
    width: 8,
    height: 84,
    background: TINTA,
    zIndex: 9,
  });

  tl.set(espera, { autoAlpha: 0 }, 0);

  for (let i = 0; i < 4; i += 1) {
    tl.set(espera, { autoAlpha: 1 }, tc + 0.9 + i * TEMPO * 2);
    tl.set(espera, { autoAlpha: 0 }, tc + 0.9 + (i * 2 + 1) * TEMPO);
  }

  return tc + 3.9;
}
