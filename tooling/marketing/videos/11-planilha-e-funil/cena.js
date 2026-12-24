/**
 * @file Reel "Planilha e funil": comparação honesta em uma tela só, cortada por uma linha que
 * desliza para o lado de quem faz melhor cada coisa. No fim, a linha vira o ponto da marca.
 */
import { ITENS, moeda, planilha, SOMA } from './planilha.js';

const BATIDA = 0.6;
const b = (n) => n * BATIDA;
const VIOLETA = '#7a5af8';
const CLARO = '#b3a1ff';

export const config = {
  dur: b(45),
  tomadas: ['e2-quadro', 'e2-esfriando', 'e2-tarefa'],
  trilha: {
    estilo: 'baiao_digital',
    bpm: 100,
    semente: 11,
    volume: 0.8,
    secoes: [
      { ate: b(4), energia: 0.4 },
      { ate: b(9), energia: 0.65 },
      { ate: b(17), energia: 0.5 },
      { ate: b(32), energia: 0.85 },
      { ate: b(38), energia: 0.6 },
      { ate: b(45), energia: 0.9 },
    ],
  },
};

export function montar({ palco, tl, pecas, som, aoQuadro }) {
  const { criar, frase } = pecas;

  // Dois mundos sobrepostos; a linha decide quanto se vê de cada um.
  const ladoFunil = criar(palco, { classe: 'camada', background: '#0f1b33', zIndex: 1 });
  const ladoPlanilha = criar(palco, { classe: 'camada', zIndex: 2 });
  const linha = criar(palco, {
    ...{ classe: 'abs', left: -8, top: -40, width: 16, height: 2000 },
    ...{ background: VIOLETA, borderRadius: 8, zIndex: 6 },
  });
  const divisa = { x: 1096 };

  aoQuadro(() => {
    ladoPlanilha.style.clipPath = `inset(0 ${1080 - divisa.x}px 0 0)`;
    linha.style.transform = `translateX(${divisa.x}px)`;
  });

  const deslizar = (para, t, dur = 0.6) => {
    tl.to(divisa, { x: para, duration: dur, ease: 'expo.inOut' }, t);
    som(dur > 0.5 ? 'sopro_longo' : 'sopro_curto', t + 0.05, 0.5, para > 540 ? 0.3 : -0.3);
  };

  /** Frase de um dos lados: entra subindo e sai junto com a divisa. */
  function dizer(pai, texto, { t, ate, escuro = pai === ladoFunil, ...estilo }) {
    const { el, palavras } = frase(pai, texto, {
      ...{ left: 90, top: 262, width: 880, fontSize: 116, janela: true, zIndex: 4 },
      ...{ color: escuro ? '#fff' : '#0f1b33', '--destaque': escuro ? CLARO : VIOLETA },
      ...estilo,
    });

    if (t) {
      tl.set(el, { autoAlpha: 0 }, 0);
      tl.set(el, { autoAlpha: 1 }, t);
    }

    tl.from(palavras, { yPercent: 115, duration: 0.5, stagger: 0.05, ease: 'expo.out' }, t);

    if (ate) {
      tl.set(el, { autoAlpha: 0 }, ate);
    }

    return el;
  }

  // 1. A planilha soma melhor
  const grade = planilha(pecas, ladoPlanilha);

  dizer(ladoPlanilha, 'A planilha faz|*isto* melhor.', { t: 0, ate: b(8.6) });

  const formula = '=SOMA(C2:C5)';
  const cursor = grade.caixa(3, 6);
  const faixa = grade.caixa(3, 2, ITENS.length, '#7a5af866');

  faixa.style.background = '#7a5af81f';
  faixa.style.borderStyle = 'dashed';
  tl.from(faixa, { height: 0, duration: 0.5, ease: 'power3.out' }, 0.35);

  aoQuadro((t) => {
    const letras = Math.floor((t + 0.25) * 11);

    grade.soma.textContent = t < b(2.6) ? formula.slice(0, letras) : moeda(SOMA);
    grade.soma.style.fontSize = t < b(2.6) ? '36px' : '56px';
    grade.soma.style.padding = t < b(2.6) ? '0 16px' : '0 26px';
  });

  for (let i = 3; i < formula.length; i += 1) {
    som('tecla', i / 11 - 0.25, 0.25);
  }

  som('plim', b(2.6), 0.5);
  tl.fromTo(cursor, { scale: 1.06 }, { scale: 1, duration: 0.3, ease: 'power3.out' }, b(2.6));

  // 2. O funil mostra melhor onde está cada venda
  deslizar(-16, b(3.6));
  dizer(ladoFunil, 'O funil faz|*isto* aqui.', { t: b(4), ate: b(17) });

  const quadro = pecas.tela(ladoFunil, 'e2-quadro', {
    ...{ moldura: 'solta', largura: 1180, altura: 1300, x: 90, y: 640, cursor: false },
  });
  const trecho = (nome) => ({ ...quadro.marca(nome), w: 490, h: 540 });

  quadro.camera(0, 0, trecho('Novo contato'), { folga: 1 });
  quadro.camera(b(4), b(4.4), trecho('Negociação'), { folga: 1, ease: 'power2.inOut' });
  tl.set(quadro.el, { autoAlpha: 0 }, b(17));

  // 3. "E se": de novo a planilha
  deslizar(1096, b(8.6));
  dizer(ladoPlanilha, 'Testar um “e se”?|*Planilha.*', { t: b(9), ate: b(32), fontSize: 112 });
  tl.set(faixa, { autoAlpha: 0 }, b(8.6));

  grade.celula(1, 7, 'Desconto');
  grade.celula(1, 8, 'Fica por', { fontWeight: 700 });

  const desconto = grade.celula(3, 7, '5%');
  const final = grade.celula(3, 8, '', { fontWeight: 700, fontSize: '56px' });
  const passos = [
    { t: 0, v: 5 },
    { t: b(11), v: 8 },
    { t: b(13), v: 10 },
    { t: b(15), v: 12 },
  ];

  aoQuadro((t) => {
    const { v } = passos.findLast((passo) => t >= passo.t);

    desconto.textContent = `${v}%`;
    final.textContent = moeda(SOMA * (1 - v / 100));
  });

  tl.to(cursor, { y: grade.LINHA, duration: 0.3, ease: 'power3.inOut' }, b(9.6));

  const brilho = grade.caixa(3, 8, 1, 'transparent');

  brilho.style.background = '#7a5af840';
  brilho.style.zIndex = 0;
  tl.set(brilho, { opacity: 0 }, 0);

  passos.slice(1).forEach(({ t }) => {
    tl.fromTo(cursor, { scale: 1.07 }, { scale: 1, duration: 0.25, ease: 'power3.out' }, t);
    tl.fromTo(brilho, { opacity: 1 }, { opacity: 0, duration: 0.9, ease: 'power2.in' }, t);
    som('tecla', t, 0.5);
    som('pop', t + 0.06, 0.35);
  });

  // 4. Quem parou e o próximo passo: o funil
  deslizar(-16, b(16.7));

  dizer(ladoFunil, 'Quem parou?|*Funil.*', { t: b(17.1), ate: b(24.6), fontSize: 112 });
  dizer(ladoFunil, 'Próximo passo?|*Funil.*', { t: b(24.6), ate: b(32), fontSize: 112 });

  const janela = { moldura: 'solta', largura: 960, altura: 1000, x: 60, y: 640 };
  const leads = pecas.tela(ladoFunil, 'e2-esfriando', janela);

  tl.set(leads.el, { autoAlpha: 0 }, 0);
  tl.set(leads.el, { autoAlpha: 1 }, b(16.7));
  leads.camera(0, 0, { x: 8, y: 190, w: 424, h: 440 }, { folga: 1 });
  leads.tocar(b(17.6), { de: 0, ate: 'filtrou' });
  leads.camera(b(20), 0.9, 'cesar', { folga: 1.08, ease: 'expo.inOut' });

  const selo = leads.contorno('selo', { cor: VIOLETA, espessura: 3, folga: 5, raio: 10 });

  tl.set(selo, { autoAlpha: 0 }, 0);
  tl.fromTo(selo, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, b(21.4));
  som('pop', b(21.4), 0.4);
  tl.to(leads.el, { x: -1150, duration: 0.5, ease: 'expo.inOut' }, b(24.4));

  const tarefa = pecas.tela(ladoFunil, 'e2-tarefa', janela);

  tl.set(tarefa.el, { autoAlpha: 0, x: 1150 }, 0);
  tl.set(tarefa.el, { autoAlpha: 1 }, b(24.4));
  tl.to(tarefa.el, { x: 0, duration: 0.5, ease: 'expo.inOut' }, b(24.4));
  // Primeiro o título; o dia entra em quadro já escrito.
  tarefa.camera(0, 0, { x: 30, y: 200, w: 330, h: 336 }, { folga: 1 });
  som('sopro_curto', b(24.5), 0.4);

  const escreveu = tarefa.tocar(b(25), { de: 0, ate: 'titulo', velocidade: 1.3 });
  const criou = tarefa.tocar(escreveu + 0.01, { de: 'dia', ate: 'criou', velocidade: 1.1 });

  tarefa.camera(
    escreveu + 0.02,
    0.4,
    { x: 20, y: 334, w: 400, h: 390 },
    { folga: 1, ease: 'expo.out' },
  );

  tarefa.tocar(criou, { de: 'criou', velocidade: 1 });
  tarefa.camera(criou + 0.15, 0.7, 'tarefa', { folga: 1.12, ease: 'expo.inOut' });

  // 5. Cada uma no seu lado
  deslizar(540, b(31.5));

  const metades = { width: 440, fontSize: 104, top: 262 };

  dizer(ladoPlanilha, 'A conta|fica aqui.', { t: b(32.2), left: 50, ...metades, fontSize: 92 });
  dizer(ladoFunil, 'A venda|anda aqui.', { t: b(33.2), left: 590, ...metades, fontSize: 88 });
  tl.set(tarefa.el, { autoAlpha: 0 }, b(32));

  const meia = pecas.tela(ladoFunil, 'e2-quadro', {
    ...{ moldura: 'solta', largura: 700, altura: 1300, x: 590, y: 640, cursor: false },
  });

  meia.camera(0, 0, { ...quadro.marca('Qualificação'), h: 700 }, { folga: 1.06 });
  meia.camera(b(32), b(6), { ...quadro.marca('Proposta enviada'), h: 700 }, { folga: 1.06 });
  tl.set(meia.el, { autoAlpha: 0 }, 0);
  tl.set(meia.el, { autoAlpha: 1 }, b(32));

  // 6. A linha encolhe e vira o ponto do logotipo
  const fecha = b(38);
  const fim = criar(palco, { classe: 'camada', background: '#f4f6fa', zIndex: 5 });
  const altura = 170;
  const marca = criar(fim, {
    ...{ classe: 'abs', left: 90, top: 1010, html: pecas.logotipo({ altura, ponto: VIOLETA }) },
  });
  const escala = altura / 56;
  const ponto = marca.querySelector('.ponto');

  tl.set(fim, { clipPath: 'inset(0 50% 0 50%)' }, 0);
  tl.to(fim, { clipPath: 'inset(0 0% 0 0%)', duration: 0.55, ease: 'expo.inOut' }, fecha - 0.3);
  som('sopro_longo', fecha - 0.3, 0.5);

  tl.to(
    linha,
    {
      left: 90 + 36.25 * escala - 540,
      top: 1010 + 11.25 * escala,
      width: 10 * escala,
      height: 10 * escala,
      borderRadius: 5 * escala,
      duration: 0.75,
      ease: 'expo.inOut',
    },
    fecha + 0.25,
  );

  tl.set(ponto, { opacity: 0 }, 0);
  som('plim', fecha + 0.85, 0.5);

  tl.from(
    marca.querySelectorAll('.simbolo, .palavra'),
    { y: 60, autoAlpha: 0, duration: 0.5, stagger: 0.08, ease: 'expo.out' },
    fecha + 0.5,
  );

  const juntas = frase(fim, 'Use as duas.|Cada uma|no seu lugar.', {
    ...{ left: 85, top: 420, width: 940, fontSize: 146, janela: true },
  });

  tl.from(
    juntas.palavras,
    { yPercent: 115, duration: 0.55, stagger: 0.06, ease: 'expo.out' },
    fecha + 0.1,
  );

  return config.dur;
}
