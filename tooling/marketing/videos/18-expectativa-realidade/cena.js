/**
 * @file Reel "Expectativa e realidade": a mesma reunião de vendas em quatro cortes secos. A
 * expectativa é letra fina e arrumada; a realidade é letra pesada, e a palavra desaba um pouco mais a
 * cada rodada.
 */
const B = 0.59; // uma batida a 102 bpm
const RODADAS = [
  [4, 3],
  [4, 4],
  [3, 4],
  [4, 4],
];
const FIM = 30 * B;

export const config = {
  dur: FIM + 8 * B,
  tomadas: ['e3-reuniao'],
  trilha: {
    estilo: 'samba_leve',
    bpm: 60 / B,
    semente: 18,
    volume: 0.85,
    secoes: [
      { ate: 4 * B, energia: 0.35 },
      { ate: 7 * B, energia: 0.9 },
      { ate: 11 * B, energia: 0.35 },
      { ate: 15 * B, energia: 0.9 },
      { ate: 18 * B, energia: 0.35 },
      { ate: 22 * B, energia: 0.9 },
      { ate: 26 * B, energia: 0.35 },
      { ate: 28 * B, energia: 0, corte: true },
      { ate: FIM + 8 * B, energia: 0.95 },
    ],
  },
};

const TINTA = '#0f1b33';
const NEVOA = '#f4f6fa';
const CORAL = '#f2665c';
const FINA = "300 150px/1 'Plus Jakarta Sans'";
const PESADA = "800 176px/1 'Plus Jakarta Sans'";

export function montar({ palco, tl, pecas, som, aoQuadro }) {
  const { criar, frase } = pecas;

  palco.style.background = NEVOA;

  let batida = 0;
  const lados = RODADAS.flatMap(([sonho, vida]) =>
    [sonho, vida].map((quantas, i) => {
      const de = batida * B;

      batida += quantas;

      const el = criar(palco, {
        classe: 'camada',
        background: i ? TINTA : NEVOA,
        color: i ? '#fff' : TINTA,
        overflow: 'hidden',
      });

      tl.set(el, { autoAlpha: de ? 0 : 1 }, 0);

      if (de) {
        tl.set(el, { autoAlpha: 1 }, de);
      }

      tl.set(el, { autoAlpha: 0 }, batida * B);
      som(i ? 'impacto_macio' : 'clique', de, i ? 0.75 : 0.4);

      return { el, de, ate: batida * B };
    }),
  );
  const [s1, r1, s2, r2, s3, r3, s4, r4] = lados;

  // A palavra que nomeia cada lado
  for (const { el } of [s1, s2, s3, s4]) {
    criar(el, {
      classe: 'abs txt',
      html: 'Expectativa',
      left: 84,
      top: 226,
      font: FINA,
      letterSpacing: '-0.045em',
    });
  }

  /** A cada rodada, mais letras de "Realidade" perdem o prumo. */
  const desabar = ({ el, de }, quedas) => {
    const palavra = criar(el, {
      classe: 'abs txt',
      html: 'Realidade',
      left: 74,
      top: 212,
      font: PESADA,
      letterSpacing: '-0.05em',
      whiteSpace: 'nowrap',
    });

    pecas.letras(palavra).forEach((letra, i) => {
      const queda = quedas[i];

      if (queda) {
        tl.to(
          letra,
          {
            y: queda[0],
            rotation: queda[1],
            x: queda[2] ?? 0,
            duration: 0.42,
            ease: 'bounce.out',
          },
          de + 0.12 + (i % 4) * 0.05,
        );
      }
    });
  };

  desabar(r1, { 8: [26, 14] });
  desabar(r2, { 3: [18, -10], 6: [30, 12], 8: [64, 38] });

  desabar(r3, {
    1: [22, 9],
    3: [44, -16],
    5: [20, 10],
    6: [58, 24],
    7: [32, -14],
    8: [96, 62],
  });

  const dizer = (el, texto, estilo) =>
    frase(el, texto, {
      left: 84,
      width: 880,
      color: 'inherit',
      textWrap: 'nowrap',
      ...estilo,
    });

  // 1. A hora
  const relogio = (el, espessura) => {
    const caixa = criar(el, { classe: 'abs', left: 170, top: 520, width: 640, height: 640 });
    const marcas = Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI) / 6;
      const ponto = (r) => `${50 + Math.sin(a) * r} ${50 - Math.cos(a) * r}`;

      return `<path d="M${ponto(38)}L${ponto(i % 3 ? 41 : 43)}"/>`;
    }).join('');

    caixa.innerHTML = `<svg width="640" height="640" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="${espessura}" style="overflow:visible"><circle cx="50" cy="50" r="48"/>${marcas}<path class="hora" d="M50 50V28"/><path class="minuto" d="M50 50V15"/></svg>`;

    return (hora, minuto) => {
      caixa
        .querySelector('.hora')
        .setAttribute('transform', `rotate(${(hora + minuto / 60) * 30} 50 50)`);

      caixa.querySelector('.minuto').setAttribute('transform', `rotate(${minuto * 6} 50 50)`);
    };
  };
  const certo = relogio(s1.el, 1);
  const atrasado = relogio(r1.el, 4.4);

  dizer(s1.el, 'A reunião de vendas|começa às 9h.', { top: 1220, fontSize: 98, fontWeight: 300 });
  dizer(r1.el, '“Alguém tem|o cabo?”', { top: 1200, fontSize: 132, fontWeight: 800 });

  aoQuadro((t) => {
    // Chega às 9h em ponto e, depois do corte, dispara até 9h22.
    const chega = Math.min(1, t / (3 * B));

    certo(8, 56 + 4 * (1 - (1 - chega) ** 3));

    const p = Math.min(1, Math.max(0, (t - r1.de) / 0.5));

    atrasado(9, 22 * (1 - (1 - p) ** 4));
  });

  for (let i = 0; i < 3; i += 1) {
    som('batida_madeira', i * B, 0.4);
  }

  // 2. O número
  const numero = criar(s2.el, {
    classe: 'abs txt',
    html: 'R$ 184 mil',
    left: 80,
    top: 720,
    font: "300 194px/1 'Plus Jakarta Sans'",
    letterSpacing: '-0.055em',
    whiteSpace: 'nowrap',
  });
  const risco = criar(s2.el, {
    classe: 'abs',
    left: 90,
    top: 948,
    width: 840,
    height: 5,
    background: TINTA,
    transformOrigin: '0 0',
  });

  tl.from(numero, { y: 40, duration: 0.4, ease: 'expo.out' }, s2.de);
  tl.from(risco, { scaleX: 0, duration: 2 * B, ease: 'power3.inOut' }, s2.de);

  dizer(s2.el, 'Um número|para o mês.', { top: 1010, fontSize: 104, fontWeight: 300 });

  [
    { texto: '184?', left: 70, top: 520, tamanho: 330, giro: -4 },
    { texto: '162!', left: 330, top: 800, tamanho: 330, giro: 5 },
    { texto: 'Depende.', left: 70, top: 1140, tamanho: 212, giro: -3 },
  ].forEach(({ texto, tamanho, giro, ...onde }, i) => {
    const fala = criar(r2.el, {
      classe: 'abs txt',
      html: texto,
      ...onde,
      font: `800 ${tamanho}px/1 'Plus Jakarta Sans'`,
      letterSpacing: '-0.06em',
      whiteSpace: 'nowrap',
      color: i === 2 ? CORAL : '#fff',
      rotate: `${giro}deg`,
    });

    if (i) {
      tl.set(fala, { autoAlpha: 0 }, 0);
      tl.set(fala, { autoAlpha: 1 }, r2.de + i * B);
    }

    tl.fromTo(
      fala,
      { scale: 1.35 },
      { scale: 1, duration: 0.18, ease: 'power4.out', immediateRender: false },
      r2.de + i * B,
    );

    if (i) {
      som('impacto_macio', r2.de + i * B, 0.55);
    }
  });

  // 3. O tempo de cada negócio
  dizer(s3.el, 'Dois minutos|por negócio.', { top: 1210, fontSize: 104, fontWeight: 300 });

  const linhas = (el, cor, espessura) =>
    Array.from({ length: 6 }, (_, i) =>
      criar(el, {
        classe: 'abs',
        left: 90,
        top: 500 + i * 108,
        width: 850,
        height: 76,
        borderRadius: 24,
        border: `${espessura}px solid ${cor}`,
        overflow: 'hidden',
      }),
    );
  const iguais = linhas(s3.el, TINTA, 4);

  iguais.forEach((linha, i) => {
    const miolo = criar(linha, {
      classe: 'abs',
      left: 0,
      top: 0,
      width: 850,
      height: 76,
      background: TINTA,
      transformOrigin: '0 0',
    });

    tl.fromTo(
      miolo,
      { scaleX: 0 },
      { scaleX: 1, duration: B * 0.42, ease: 'power2.inOut' },
      s3.de + i * B * 0.42,
    );

    som('batida_madeira', s3.de + i * B * 0.42, 0.3);
  });

  const tortas = linhas(r3.el, '#ffffff', 10);
  const guloso = tortas[2];

  tortas.forEach((linha, i) => {
    if (linha === guloso) {
      return;
    }

    const topo = i < 2 ? 470 + i * 24 : 1440 + (i - 3) * 22;

    tl.to(
      linha,
      {
        top: topo,
        height: 14,
        borderRadius: 7,
        background: '#fff',
        duration: 0.5,
        ease: 'expo.out',
      },
      r3.de + 0.04,
    );
  });

  tl.to(
    guloso,
    {
      top: 530,
      height: 880,
      borderRadius: 60,
      background: CORAL,
      borderColor: CORAL,
      duration: 0.5,
      ease: 'back.out(1.5)',
    },
    r3.de + 0.04,
  );

  const quarenta = criar(guloso, {
    classe: 'abs txt',
    html: '40',
    left: 40,
    top: 60,
    font: "800 520px/0.84 'Plus Jakarta Sans'",
    letterSpacing: '-0.07em',
    color: TINTA,
  });

  tl.from(quarenta, { y: 260, duration: 0.45, ease: 'expo.out' }, r3.de + 0.08);

  dizer(guloso, 'minutos no que|já perdemos.', {
    left: 50,
    top: 580,
    width: 760,
    fontSize: 98,
    fontWeight: 800,
    color: TINTA,
  });

  // 4. A saída
  dizer(s4.el, 'Todos saem|com uma tarefa.', { top: 1210, fontSize: 104, fontWeight: 300 });

  ['Camila', 'Rafael', 'Marcos'].forEach((nome, i) => {
    const linha = criar(s4.el, {
      classe: 'abs txt',
      left: 90,
      top: 520 + i * 200,
      width: 850,
      height: 150,
      font: "300 92px/150px 'Plus Jakarta Sans'",
      letterSpacing: '-0.04em',
      paddingLeft: 176,
      html: `${nome}<svg style="position:absolute;left:0;top:15px" width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="11"/><path d="M7 12.4l3.4 3.4L17 9" pathLength="1" stroke-dasharray="1 1"/></svg><span style="position:absolute;right:0">${['terça', 'quarta', 'sexta'][i]}</span>`,
    });

    tl.fromTo(
      linha.querySelector('path'),
      { strokeDashoffset: 1 },
      { strokeDashoffset: 0, duration: 0.25, ease: 'power2.out' },
      s4.de + (i + 0.5) * B,
    );

    som('batida_madeira', s4.de + (i + 0.5) * B, 0.35);
  });

  // A piada: a palavra que nomeia o lado já caiu; a frase ocupa a tela inteira.
  const tombada = criar(r4.el, {
    classe: 'abs txt',
    html: 'Realidade',
    left: 74,
    top: 212,
    font: PESADA,
    letterSpacing: '-0.05em',
    transformOrigin: '0% 100%',
  });

  tl.to(tombada, { rotation: 9, duration: 0.5, ease: 'bounce.out' }, r4.de + 0.1);

  const outra = dizer(r4.el, '“Vamos|marcar|*outra|reunião”*', {
    top: 640,
    fontSize: 214,
    fontWeight: 800,
    lineHeight: 0.98,
    letterSpacing: '-0.055em',
    '--destaque': CORAL,
  });

  tl.set(outra.palavras.slice(1), { autoAlpha: 0 }, 0);

  outra.palavras.slice(1).forEach((p, i) => {
    tl.set(p, { autoAlpha: 1 }, r4.de + (i + 1) * (B / 2));
    som('tecla', r4.de + (i + 1) * (B / 2), 0.4);
  });

  // 5. A tela de verdade
  const final = criar(palco, { classe: 'camada', background: NEVOA });

  tl.set(final, { autoAlpha: 0 }, 0);
  tl.set(final, { autoAlpha: 1 }, FIM);
  som('impacto_macio', FIM, 0.6);

  const convite = frase(final, 'Ou comece com|o *funil na tela.*', {
    left: 80,
    top: 236,
    width: 900,
    fontSize: 112,
    janela: true,
  });

  tl.from(
    convite.palavras,
    { yPercent: 115, duration: 0.45, stagger: 0.05, ease: 'expo.out' },
    FIM,
  );

  const tela = pecas.tela(final, 'e3-reuniao', {
    moldura: 'solta',
    largura: 1180,
    altura: 780,
    x: 80,
    y: 520,
    foco: 'quadro',
  });

  tl.from(tela.el, { x: 900, duration: 0.7, ease: 'expo.out' }, FIM + 0.05);
  tela.tocar(FIM + 0.5, { de: 'inicio', velocidade: 1 });

  const mande = frase(final, 'Mande para quem|marca essa reunião.', {
    left: 80,
    top: 1340,
    width: 860,
    fontSize: 68,
    janela: true,
  });

  tl.from(
    mande.palavras,
    { yPercent: 115, duration: 0.45, stagger: 0.05, ease: 'expo.out' },
    FIM + 3 * B,
  );

  return config.dur;
}
