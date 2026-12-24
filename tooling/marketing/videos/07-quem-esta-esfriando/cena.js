/**
 * @file Reel "Quem está esfriando": o quadro inteiro anda e um cartão fica. O âmbar que escorre dele
 * é a temperatura do negócio; no fim, a ligação devolve o calor.
 */
const VOZ = { voz: 'pm_alex', velocidade: 1 };

export const config = {
  dur: 28,
  tomadas: ['e2-etapa', 'e2-esfriando'],
  trilha: {
    estilo: 'tensao_leve',
    bpm: 92,
    semente: 7,
    volume: 0.6,
    secoes: [
      { ate: 2.6, energia: 0.5 },
      { ate: 4.9, energia: 0.2 },
      { ate: 9, energia: 0.5 },
      { ate: 23, energia: 0.75 },
      { ate: 28, energia: 0.4 },
    ],
  },
  narracao: [
    { id: 'parado', texto: 'Este negócio está parado há catorze dias.', ...VOZ },
    { id: 'avisou', texto: 'Ele não avisou ninguém.', ...VOZ },
    { id: 'esfria', texto: 'Enquanto o resto anda, quem parou vai esfriando.', ...VOZ },
    { id: 'prazo', texto: 'No Matiz, cada etapa tem o seu prazo. Quem define é você.', ...VOZ },
    { id: 'filtro', texto: 'Passou do prazo? É só filtrar: esfriando.', ...VOZ },
    { id: 'achou', texto: 'Olha ele aqui. Sete dias além do limite.', ...VOZ },
    { id: 'ligue', texto: 'Ainda dá tempo de ligar.', ...VOZ },
  ],
};

const AMBAR = '#f5a623';
const DIAS = 14;
const PASSO = 0.165;
const LINHAS = [600, 790, 1210, 1400];

/** Anda em degraus: para em cada etapa e pula para a próxima. */
const degrau = (t) => {
  const n = Math.max(0, t / PASSO);
  const parte = n % 1;

  return Math.floor(n) + 1 - (1 - parte) ** 4;
};

function desenharCartao(pecas, pai, { x, y, w, h, titulo, detalhe }) {
  const cartao = pecas.criar(pai, {
    ...{ classe: 'abs', left: x, top: y, width: w, height: h, borderRadius: 30 },
    ...{ background: '#22304d', overflow: 'hidden' },
  });

  if (titulo) {
    const escrever = (onde, cor) =>
      [
        [titulo, 44, 52, 600],
        [detalhe, 122, 42, 500],
      ].forEach(([html, topo, corpo, peso]) =>
        pecas.criar(onde, {
          ...{ classe: 'abs', html, left: 44, top: topo, width: w - 88, whiteSpace: 'nowrap' },
          ...{ font: `${peso} ${corpo}px 'Plus Jakarta Sans'`, letterSpacing: '-0.02em' },
          ...{ color: cor },
        }),
      );

    escrever(cartao, '#fff');

    // A letra escura mora na camada quente: onde o âmbar baixa, aparece a branca de trás.
    const calor = pecas.criar(cartao, { classe: 'camada' });

    calor.style.background = `linear-gradient(#ffc45e, ${AMBAR} 60%)`;
    escrever(calor, '#0f1b33');

    return { cartao, calor };
  }

  for (const [topo, largura] of [
    [38, 0.62],
    [88, 0.4],
  ]) {
    pecas.criar(cartao, {
      ...{ classe: 'abs', left: 34, top: topo, width: (w - 68) * largura, height: 26 },
      ...{ borderRadius: 13, background: '#4a5c80' },
    });
  }

  return { cartao };
}

export function montar({ palco, tl, pecas, som, falar, falas, aoQuadro }) {
  const { criar, frase, sorteio } = pecas;
  const sorte = sorteio(7);

  palco.style.background = '#0f1b33';

  // 1. Catorze dias em dois segundos e meio: tudo anda, um fica
  const fimParado = falar('parado', 0.1);
  const fimDias = DIAS * PASSO;
  const quadro = criar(palco, { classe: 'camada', transformOrigin: '540px 1080px' });
  const fila = LINHAS.map((y, i) => {
    const el = criar(quadro, { classe: 'abs', left: 0, top: 0 });

    for (let n = -14; n < 4; n += 1) {
      if (sorte() > 0.18) {
        desenharCartao(pecas, el, { x: n * 400 + 30 + (i % 2) * 180, y, w: 360, h: 150 });
      }
    }

    return el;
  });

  aoQuadro((t) => {
    fila.forEach((el, i) => {
      const andou = t < fimDias ? degrau(t + i * 0.04) : DIAS + (t - fimDias) * 0.12;

      el.style.transform = `translateX(${andou * 400}px)`;
    });
  });

  const parado = desenharCartao(pecas, quadro, {
    ...{ x: 130, y: 970, w: 820, h: 210 },
    ...{ titulo: 'Bancada industrial sob medida', detalhe: 'César Pinheiro · R$ 18.900' },
  });

  parado.cartao.style.boxShadow = '0 40px 90px -20px #000a';

  const abre = frase(palco, 'Este negócio está|parado há *14* *dias.*', {
    ...{ left: 80, top: 262, width: 940, fontSize: 108, color: '#fff', '--destaque': AMBAR },
  });
  const numero = abre.palavras.find((p) => p.textContent === '14');

  Object.assign(numero.style, {
    fontVariantNumeric: 'tabular-nums',
    minWidth: '1.2em',
    textAlign: 'right',
  });

  const dias = abre.palavras.at(-1);

  aoQuadro((t) => {
    const dia = Math.min(DIAS, Math.floor(t / PASSO) + 1);

    numero.textContent = dia;
    dias.textContent = dia === 1 ? 'dia.' : 'dias.';
  });

  for (let dia = 0; dia < DIAS; dia += 1) {
    som('tecla', dia * PASSO, 0.35);
  }

  tl.fromTo(
    parado.calor,
    { clipPath: 'inset(0% 0 0 0)' },
    { clipPath: 'inset(91% 0 0 0)', duration: fimDias + 0.6, ease: 'none' },
    0,
  );

  const entrar = ({ el, palavras }, t) => {
    tl.set(el, { autoAlpha: 0 }, 0);
    tl.set(el, { autoAlpha: 1 }, t);
    tl.from(palavras, { yPercent: 115, duration: 0.5, stagger: 0.07, ease: 'expo.out' }, t);
  };
  const sair = ({ el, palavras }, t) => {
    tl.to(palavras, { yPercent: -150, duration: 0.25, stagger: 0.02, ease: 'power3.in' }, t);
    tl.set(el, { autoAlpha: 0 }, t + 0.4);
  };

  // 2. Silêncio
  const fimAvisou = falar('avisou', fimParado + 0.35);

  tl.to(abre.el, { y: -40, autoAlpha: 0, duration: 0.25, ease: 'power2.in' }, fimParado + 0.1);
  tl.to(fila, { opacity: 0.25, duration: 0.6 }, fimParado + 0.2);

  tl.to(
    quadro,
    { scale: 1.12, duration: fimAvisou - fimParado + 1.2, ease: 'power2.out' },
    fimParado,
  );

  const calado = frase(palco, 'Ele não avisou|ninguém.', {
    ...{ left: 80, top: 262, width: 940, fontSize: 124, color: '#fff', janela: true },
  });

  entrar(calado, fimParado + 0.35);

  // 3. Quem parou vai esfriando: a câmera entra no cartão
  const fimEsfria = falar('esfria', fimAvisou + 0.45);
  const resta = frase(palco, 'Quem parou|vai *esfriando.*', {
    ...{ left: 80, top: 262, width: 940, fontSize: 124, color: '#fff', janela: true },
    '--destaque': AMBAR,
  });

  sair(calado, fimAvisou + 0.35);
  entrar(resta, fimAvisou + 1.5);
  tl.to(fila, { opacity: 0.8, duration: 0.4 }, fimAvisou + 0.4);

  tl.to(
    parado.calor,
    { clipPath: 'inset(97% 0 0 0)', duration: fimEsfria - fimAvisou, ease: 'none' },
    fimAvisou + 0.4,
  );

  // 4. O prazo de cada etapa
  const entra = fimEsfria + 0.1;
  const fimPrazo = falar('prazo', entra + 0.35);

  sair(resta, entra);
  tl.to(quadro, { y: -2000, duration: 0.7, ease: 'expo.inOut' }, entra);
  som('sopro_longo', entra + 0.1, 0.5);

  const opcoes = { moldura: 'solta', largura: 960, altura: 790, x: 60, y: 570, z: 3 };
  const etapas = pecas.tela(palco, 'e2-etapa', opcoes);
  const linha = (i) => etapas.marca(`linha-${i}`);
  const lista = { x: 60, y: linha(0).y, w: 275, h: linha(4).y + linha(4).h - linha(0).y };

  etapas.camera(0, 0, lista, { folga: 1.02 });
  tl.set(etapas.el, { autoAlpha: 0, y: 1500 }, 0);
  tl.set(etapas.el, { autoAlpha: 1 }, entra);
  tl.to(etapas.el, { y: 0, duration: 0.8, ease: 'expo.inOut' }, entra);

  const prazos = frase(palco, 'Cada etapa,|um prazo.', {
    ...{ left: 80, top: 262, width: 940, fontSize: 124, color: '#fff', janela: true },
  });

  entrar(prazos, entra + 0.4);

  for (let i = 0; i < 5; i += 1) {
    const aro = etapas.contorno(`prazo-${i}`, { cor: AMBAR, espessura: 2.5, folga: 4, raio: 8 });
    const t = entra + 1.1 + i * 0.16;

    tl.set(aro, { autoAlpha: 0 }, 0);
    tl.fromTo(aro, { autoAlpha: 0, scale: 1.1 }, { autoAlpha: 1, scale: 1, duration: 0.18 }, t);
    som('pop', t, 0.35);
    tl.to(aro, { autoAlpha: 0, duration: 0.15 }, fimPrazo - 1.25);
  }

  const abreEtapa = fimPrazo - 1.2;

  tl.set(etapas.estado, { t: etapas.marca('aberto').t }, abreEtapa);
  etapas.tocar(abreEtapa + 0.02, { de: 'aberto', velocidade: 1.1 });
  etapas.camera(abreEtapa, 0.5, 'dias', { folga: 3.1, ease: 'expo.out' });

  // 5. O filtro acha
  const troca = fimPrazo + 0.35;
  const fimFiltro = falar('filtro', troca + 0.15);
  const leads = pecas.tela(palco, 'e2-esfriando', { ...opcoes, z: 4 });

  sair(prazos, troca - 0.1);
  leads.camera(0, 0, 'filtro', { folga: 3 });
  tl.set(leads.el, { autoAlpha: 0, x: 1100 }, 0);
  tl.set(leads.el, { autoAlpha: 1 }, troca);
  tl.to(leads.el, { x: 0, duration: 0.55, ease: 'expo.inOut' }, troca);
  tl.to(etapas.el, { x: -1100, duration: 0.55, ease: 'expo.inOut' }, troca);
  som('sopro_curto', troca + 0.1, 0.5);

  const filtrar = frase(palco, 'Passou do prazo?|*Esfriando.*', {
    ...{ left: 80, top: 262, width: 940, fontSize: 112, color: '#fff', janela: true },
    '--destaque': AMBAR,
  });

  entrar(filtrar, troca + 0.2);

  const clicou = leads.tocar(troca + 0.7, { de: 0, ate: 'filtrou' });

  leads.camera(clicou - 0.9, 0.9, { x: 8, y: 270, w: 424, h: 400 }, { folga: 1 });

  // 6. Olha ele aqui
  const achar = Math.max(fimFiltro + 0.25, clicou);
  const fimAchou = falar('achou', achar);

  sair(filtrar, achar - 0.1);

  const cesar = leads.marca('cesar');

  leads.camera(achar - 0.1, 0.8, { ...cesar, x: 14, w: 282 }, { folga: 1, ease: 'expo.inOut' });

  const foco = leads.holofote({ ...cesar }, { folga: 2, raio: 10, forca: 0.55 });

  tl.set(foco, { autoAlpha: 0 }, 0);
  tl.fromTo(foco, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35 }, achar + 0.4);

  const aro = leads.contorno('selo', { cor: AMBAR, espessura: 3, folga: 5, raio: 10 });

  tl.set(aro, { autoAlpha: 0 }, 0);
  tl.fromTo(aro, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, achar + 1.1);
  som('plim', achar + 1.1, 0.35);

  const conta = frase(palco, '14 dias parado.|O prazo era *7.*', {
    ...{ left: 80, top: 262, width: 940, fontSize: 112, color: '#fff', janela: true },
    '--destaque': AMBAR,
  });

  entrar(conta, achar + 0.1);

  // 7. O calor volta
  const volta = fimAchou + 0.4;
  const quente = criar(palco, {
    ...{ classe: 'camada', zIndex: 8, clipPath: 'inset(100% 0 0 0)' },
    background: `linear-gradient(#ffc45e, ${AMBAR} 60%)`,
  });

  tl.to(quente, { clipPath: 'inset(0% 0 0 0)', duration: 0.7, ease: 'expo.inOut' }, volta - 0.2);
  som('subida', volta - 0.5, 0.35);
  falar('ligue', volta + 0.35);

  const fim = frase(quente, 'Ainda|dá tempo|de ligar.', {
    ...{ left: 80, top: 520, width: 940, fontSize: 210, color: '#0f1b33', janela: true },
    letterSpacing: '-0.045em',
  });

  tl.from(
    fim.palavras,
    { yPercent: 115, duration: 0.55, stagger: 0.09, ease: 'expo.out' },
    volta + 0.3,
  );

  const marca = criar(quente, {
    ...{ classe: 'abs', left: 90, top: 1330, html: pecas.palavra({ altura: 96 }) },
  });

  tl.from(marca, { autoAlpha: 0, y: 30, duration: 0.5, ease: 'power3.out' }, volta + 1.2);

  // As três primeiras e a última falas já são o título: a legenda cobre só as do meio.
  const comTitulo = falas.splice(0, 3);
  const ultima = falas.pop();
  const legenda = pecas.legenda(palco, { top: 1392, classe: 'clara', porBloco: 6 });

  legenda.style.fontSize = '46px';
  falas.unshift(...comTitulo);
  falas.push(ultima);

  return volta + 3.2;
}
