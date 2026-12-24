/**
 * @file Reel "Orçamento dentro do negócio": uma pilha de arquivos com nome de "final" desaba sobre a
 * mesa. A folha de cima vira a tela do Matiz, e o PDF sai dela como papel.
 */
export const config = {
  dur: 31,
  tomadas: ['e3-orcamento', 'e3-versao'],
  trilha: {
    estilo: 'baiao_digital',
    bpm: 104,
    semente: 13,
    volume: 0.7,
    secoes: [
      { ate: 3.4, energia: 0.45 },
      { ate: 6.2, energia: 0.2 },
      { ate: 18.6, energia: 0.6 },
      { ate: 25.2, energia: 0.7 },
      { ate: 31, energia: 0.9 },
    ],
  },
  narracao: [
    {
      id: 'abre',
      texto: 'Orçamento v2. Final. Final mesmo.',
      fala: 'Orçamento vê dois. Final. Final mesmo.',
    },
    { id: 'qual', texto: 'Qual deles o cliente recebeu?' },
    { id: 'entra', texto: 'No Matiz, o orçamento nasce dentro do negócio.' },
    { id: 'item', texto: 'Busque no catálogo, ajuste a quantidade, e o total se atualiza.' },
    { id: 'pdf', texto: 'Baixe o PDF com a sua marca e envie ao cliente.' },
    { id: 'muda', texto: 'Pediram mudança? O enviado fica como está.' },
    { id: 'nova', texto: 'Você cria uma nova versão, com número próprio.' },
    { id: 'fim', texto: 'E o final mesmo pode descansar.' },
  ].map((fala) => ({ voz: 'pm_santa', velocidade: 1.04, ...fala })),
};

const TINTA = '#0f1b33';
const MESA = '#12a594';
const NOMES = ['v1', 'v2', 'final', 'final mesmo', 'final 2 (usar)'];
const POSES = [
  { x: 150, y: 560, r: -4 },
  { x: 230, y: 610, r: 5 },
  { x: 110, y: 650, r: -7 },
  { x: 210, y: 700, r: 3 },
  { x: 160, y: 760, r: -2 },
];
const simples = (texto) =>
  texto
    .normalize('NFD')
    .replaceAll(/[^a-z0-9]/gi, '')
    .toLowerCase();

export function montar({ palco, tl, pecas, som, falar, falas, vozes, aoQuadro }) {
  const { criar, frase } = pecas;

  palco.style.background = MESA;

  const quando = (id, palavra) => {
    const dita = vozes[id].palavras.find((p) => simples(p.texto) === simples(palavra));

    if (!dita) {
      throw new Error(`"${palavra}" não está em ${id}`);
    }

    return falas.find((f) => f.id === id).t + dita.ini;
  };

  let t = falar('abre', 0.35);

  t = falar('qual', t + 0.75);

  const vira = t + 0.35;

  t = falar('entra', vira + 0.35);
  t = falar('item', t + 0.5);
  t = falar('pdf', t + 0.9);
  t = falar('muda', t + 0.9);
  t = falar('nova', t + 0.4);

  const encerra = t + 0.8;

  t = falar('fim', encerra + 0.3);

  const dur = Math.ceil((t + 2.9) * 30) / 30;

  // ---- 1. A pilha
  const folha = (nome, z, pai = palco) => {
    const el = criar(pai, {
      classe: 'abs',
      left: 0,
      top: 0,
      width: 740,
      height: 940,
      borderRadius: 14,
      background: '#fff',
      boxShadow: '0 30px 60px -26px rgb(15 27 51 / 60%)',
      zIndex: z,
      overflow: 'hidden',
    });

    criar(el, {
      classe: 'abs txt',
      html: 'Orçamento',
      left: 52,
      top: 34,
      font: "600 50px/1 'Plus Jakarta Sans'",
      letterSpacing: '-0.03em',
      color: '#5c6a85',
    });

    criar(el, {
      classe: 'abs txt',
      html: nome,
      left: 48,
      top: 88,
      font: "700 112px/1 'Plus Jakarta Sans'",
      letterSpacing: '-0.05em',
      color: TINTA,
      whiteSpace: 'nowrap',
    });

    // Tabela de proposta, só na silhueta
    for (let i = 0; i < 7; i += 1) {
      criar(el, {
        classe: 'abs',
        left: 52,
        top: 330 + i * 72,
        width: i === 6 ? 300 : 440 - (i % 3) * 60,
        height: 16,
        borderRadius: 8,
        background: '#dfe5f0',
      });

      criar(el, {
        classe: 'abs',
        right: 52,
        top: 330 + i * 72,
        width: 120,
        height: 16,
        borderRadius: 8,
        background: i === 6 ? TINTA : '#dfe5f0',
      });
    }

    return el;
  };
  const folhas = NOMES.map((nome, i) => folha(nome, i + 1));
  const quedas = [
    0,
    quando('abre', 'v2') - 0.22,
    quando('abre', 'final') - 0.22,
    quando('abre', 'mesmo') - 0.5,
    falas[0].t + vozes.abre.dur + 0.1,
  ];

  folhas.forEach((el, i) => {
    const { x, y, r } = POSES[i];

    if (i) {
      tl.set(el, { autoAlpha: 0 }, 0);
      tl.set(el, { autoAlpha: 1 }, quedas[i]);
    }

    tl.fromTo(
      el,
      { x: x + (i % 2 ? 260 : -200), y: i ? -1000 : 180, rotation: r * 5 },
      { x, y, rotation: r, duration: i ? 0.32 : 0.4, ease: 'power3.out', immediateRender: i === 0 },
      quedas[i],
    );

    som('papel', quedas[i] + 0.12, 0.6);
    som('impacto_macio', quedas[i] + 0.26, 0.3 + i * 0.06);

    // O peso de cada folha afunda as de baixo.
    if (i) {
      tl.to(
        folhas.slice(0, i),
        { y: '+=16', duration: 0.09, yoyo: true, repeat: 1, ease: 'power2.out' },
        quedas[i] + 0.26,
      );
    }
  });

  // "Qual deles?": a pilha se abre em leque
  const leque = quando('qual', 'qual') - 0.15;

  folhas.forEach((el, i) => {
    tl.to(
      el,
      {
        x: 60 + i * 52,
        y: 500 + i * 198,
        rotation: (i - 2) * 1.6,
        duration: 0.55,
        ease: 'expo.out',
      },
      leque + i * 0.02,
    );
  });

  som('virada_pagina', leque, 0.5);

  // ---- A frase falada: embaixo quando há tela, em cima na abertura
  const blocos = [
    ['qual', 270, 'Qual deles', 'o cliente recebeu?'],
    ['entra', 1296, 'No Matiz, o orçamento', 'nasce dentro do negócio.'],
    ['item', 1296, 'Busque no catálogo,', 'ajuste a quantidade,'],
    ['item', 1296, 'e o total', 'se atualiza.'],
    ['pdf', 1296, 'Baixe o PDF com a sua', 'marca e envie ao cliente.'],
    ['muda', 1296, 'Pediram mudança?', 'O enviado fica como está.'],
    ['nova', 1296, 'Você cria uma nova', 'versão, com número próprio.'],
  ];
  const usadas = {};
  const falados = blocos.map(([id, top, ...linhas]) => {
    const el = criar(palco, {
      classe: 'abs txt',
      left: 80,
      top,
      zIndex: 30,
      font: `700 ${top < 900 ? 98 : 70}px/1.12 'Plus Jakarta Sans'`,
      letterSpacing: '-0.04em',
      whiteSpace: 'nowrap',
      color: '#fff',
    });
    const inicio = falas.find((f) => f.id === id).t;
    const palavras = linhas.flatMap((linha, i) => {
      if (i) {
        el.append(document.createElement('br'));
      }

      return linha.split(' ').map((texto) => {
        const s = document.createElement('span');
        const dita = vozes[id].palavras[(usadas[id] = (usadas[id] ?? -1) + 1)];

        s.textContent = texto;
        el.append(s, ' ');

        return { s, t: inicio + dita.ini };
      });
    });

    return { el, palavras, t: palavras[0].t };
  });

  aoQuadro((agora) => {
    falados.forEach(({ el, palavras, t: de }, i) => {
      const ate = Math.min((falados[i + 1]?.t ?? Infinity) - 0.08, encerra, i ? Infinity : vira);

      el.style.visibility = agora >= de - 0.1 && agora < ate ? 'visible' : 'hidden';
      palavras.forEach(({ s, t: dita }) => (s.style.color = agora >= dita - 0.04 ? TINTA : '#fff'));
    });
  });

  // ---- 2. A folha de cima vira a tela
  const caixa = { x: 60, y: 236, l: 960, a: 1000 };

  folhas.slice(0, 4).forEach((el, i) => {
    tl.to(
      el,
      {
        x: i % 2 ? 1400 : -1300,
        y: '+=200',
        rotation: i % 2 ? 40 : -40,
        duration: 0.5,
        ease: 'power3.in',
      },
      vira + i * 0.03,
    );
  });

  tl.to(
    folhas[4],
    {
      x: caixa.x,
      y: caixa.y,
      width: caixa.l,
      height: caixa.a,
      rotation: 0,
      borderRadius: 26,
      duration: 0.6,
      ease: 'expo.inOut',
    },
    vira,
  );

  tl.set(folhas.slice(0, 4), { autoAlpha: 0 }, vira + 0.65);

  som('sopro_longo', vira, 0.5);

  const criarTela = (nome, foco, em) => {
    const tela = pecas.tela(palco, nome, {
      moldura: 'solta',
      largura: caixa.l,
      altura: caixa.a,
      x: caixa.x,
      y: caixa.y,
      z: 10,
      foco,
    });

    tl.set(tela.el, { autoAlpha: 0 }, 0);
    tl.to(tela.el, { autoAlpha: 1, duration: 0.18 }, em);

    return tela;
  };
  const monta = criarTela('e3-orcamento', 'secao', vira + 0.45);
  const trecho = (tela, de, ate, em, fim) =>
    tela.tocar(em, {
      de,
      ate,
      velocidade: Math.max(0.4, (tela.marca(ate).t - tela.marca(de).t) / (fim - em)),
    });
  const m = {
    busca: quando('item', 'busque') - 0.1,
    quantidade: quando('item', 'ajuste') - 0.05,
    total: quando('item', 'total') - 0.35,
    pdf: quando('pdf', 'baixe'),
  };

  trecho(monta, 'inicio', 'abriu', vira + 0.5, m.busca);
  monta.camera(quando('entra', 'nasce'), 0.7, 'catalogo', { folga: 1.12 });
  trecho(monta, 'abriu', 'adicionou', m.busca, m.quantidade);
  monta.camera(m.busca + 0.05, 0.6, 'catalogo', { folga: 1.12 });
  trecho(monta, 'adicionou', 'ajustou', m.quantidade, m.total);
  monta.camera(m.quantidade - 0.1, 0.55, 'item', { folga: 1.08 });
  monta.camera(m.total, 0.5, 'total', { folga: 1.5 });
  trecho(monta, 'ajustou', 'criou', m.total + 0.7, m.pdf - 0.35);
  monta.camera(m.pdf - 0.75, 0.6, 'cartao', { folga: 1.06 });
  trecho(monta, 'criou', 'baixou', m.pdf - 0.35, m.pdf + 0.75);

  // ---- 3. O PDF sai da tela como papel
  const sai = m.pdf + 0.8;
  const papel = criar(palco, {
    classe: 'abs',
    left: 70,
    top: 236,
    width: 940,
    height: 1000,
    borderRadius: 10,
    background: '#fff url(/cache/fotos/e3-pdf.png) top/100% auto no-repeat',
    boxShadow: '0 50px 90px -30px rgb(15 27 51 / 70%)',
    zIndex: 15,
  });

  tl.set(papel, { autoAlpha: 0 }, 0);
  tl.set(papel, { autoAlpha: 1 }, sai);

  tl.fromTo(
    papel,
    { y: 700, scale: 0.4, rotation: 10 },
    { y: 0, scale: 1, rotation: -2, duration: 0.55, ease: 'back.out(1.2)', immediateRender: false },
    sai,
  );

  som('papel', sai + 0.05, 0.7);

  const volta = quando('muda', 'pediram') - 0.35;

  tl.to(papel, { y: -500, x: 1100, rotation: 24, duration: 0.45, ease: 'power3.in' }, volta);
  tl.set(papel, { autoAlpha: 0 }, volta + 0.46);
  som('mensagem_enviada', volta + 0.05, 0.5);

  // ---- 4. Nova versão
  const versao = criarTela('e3-versao', 'enviado', volta + 0.05);
  const clica = quando('nova', 'cria');

  versao.camera(volta, 0.01, 'enviado', { folga: 1.08 });
  trecho(versao, 'inicio', 'clicou', quando('muda', 'enviado'), clica);
  trecho(versao, 'clicou', 'fim', clica, encerra + 0.2);
  versao.camera(clica + 0.15, 0.7, 'versoes', { folga: 1.04 });

  // ---- 5. Os "finais" descansam na pasta
  const final = criar(palco, { classe: 'camada', background: TINTA, zIndex: 20 });

  tl.fromTo(
    final,
    { clipPath: 'circle(0% at 50% 40%)' },
    { clipPath: 'circle(120% at 50% 40%)', duration: 0.6, ease: 'expo.inOut' },
    encerra - 0.1,
  );

  const descanso = frase(final, 'O final mesmo|pode *descansar.*', {
    left: 80,
    top: 330,
    width: 920,
    fontSize: 122,
    color: '#fff',
    janela: true,
    textWrap: 'nowrap',
    '--destaque': '#4fd1c1',
  });

  tl.from(
    descanso.palavras,
    { yPercent: 115, duration: 0.5, stagger: 0.06, ease: 'expo.out' },
    encerra + 0.3,
  );

  // A pasta engole as cinco folhas, uma por tempo
  const fundoDaPasta = { classe: 'abs', left: 60, width: 960, borderRadius: 40 };

  criar(final, { ...fundoDaPasta, top: 860, height: 1200, background: '#0c7a6e' });

  // O "final mesmo" entra por último e fica com o nome de fora.
  [0, 1, 2, 4, 3].forEach((qual, i) => {
    const nome = NOMES[qual];
    const velha = folha(nome, i + 1, final);

    tl.fromTo(
      velha,
      { x: 170, y: -1100, rotation: (i % 2 ? 1 : -1) * 14 },
      {
        x: [200, 110, 215, 120, 165][i],
        y: 640 + i * 16,
        rotation: [6, -6, 3.5, -3, -1][i],
        duration: 0.42,
        ease: 'power3.in',
      },
      encerra + 0.5 + i * 0.16,
    );

    tl.to(
      velha,
      { y: 795 + i * 18, duration: 0.6, ease: 'back.inOut(1.3)' },
      quando('fim', 'descansar') - 0.1,
    );

    som('papel', encerra + 0.86 + i * 0.16, 0.45);
  });

  const bolso = criar(final, {
    ...fundoDaPasta,
    top: 1090,
    height: 1000,
    background: MESA,
    zIndex: 9,
  });

  tl.fromTo(
    bolso,
    { rotationX: 0, y: 0 },
    { y: -14, duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.out' },
    quando('fim', 'descansar') + 0.4,
  );

  som('soltar', quando('fim', 'descansar') + 0.4, 0.6);

  const mande = frase(bolso, 'Mande para quem|salva como “final 2”.', {
    left: 56,
    top: 90,
    width: 860,
    fontSize: 78,
    fontWeight: 700,
    color: TINTA,
    janela: true,
    textWrap: 'nowrap',
  });

  tl.from(
    mande.palavras,
    { yPercent: 115, duration: 0.45, stagger: 0.05, ease: 'expo.out' },
    quando('fim', 'descansar') + 0.45,
  );

  const marcaFinal = criar(bolso, {
    classe: 'abs',
    left: 58,
    top: 316,
    html: pecas.logotipo({ altura: 84 }),
  });

  tl.from(
    marcaFinal,
    { autoAlpha: 0, y: 24, duration: 0.4, ease: 'power3.out' },
    quando('fim', 'descansar') + 0.9,
  );

  return dur;
}
