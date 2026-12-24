/**
 * @file Reel "Já tentei CRM e não colou": conversa entre duas vozes em duas colunas de cor. Quem
 * fala empurra a divisa e toma a tela; cada resposta do Matiz traz uma tela do sistema.
 */
const CLIENTE = { voz: 'pm_santa', velocidade: 1.04 };
const MATIZ = { voz: 'pf_dora', velocidade: 1.03 };

export const config = {
  dur: 42,
  tomadas: ['e1-06-etapas', 'e1-06-regra', 'e1-05-inicio'],
  trilha: {
    estilo: 'bossa_eletronica',
    bpm: 74,
    semente: 6,
    volume: 0.6,
    secoes: [
      { ate: 5, energia: 0.35 },
      { ate: 26, energia: 0.65 },
      { ate: 30, energia: 0.35 },
      { ate: 42, energia: 0.7 },
    ],
  },
  narracao: [
    { id: 'c1', texto: 'Já tentei CRM. Não colou.', ...CLIENTE },
    { id: 'm1', texto: 'O que travou?', ...MATIZ },
    { id: 'c2', texto: 'As etapas não eram as nossas.', ...CLIENTE },
    { id: 'm2', texto: 'Aqui, você escreve as suas.', ...MATIZ },
    { id: 'c3', texto: 'Pedia campo demais. A equipe largou.', ...CLIENTE },
    { id: 'm3', texto: 'Peça menos. E só na etapa em que faz falta.', ...MATIZ },
    { id: 'c4', texto: 'De manhã, ninguém sabia por onde começar.', ...CLIENTE },
    { id: 'm4', texto: 'O Início mostra o que atrasou e quem está esfriando.', ...MATIZ },
    { id: 'c5', texto: 'E se travar de novo?', ...CLIENTE },
    { id: 'm5', texto: 'Primeiro, me conte o que travou aí.', ...MATIZ },
  ],
};

const CORPO = { c2: 150, c3: 128, c4: 116 };
const DIVISA = { cliente: 920, matiz: 130, meio: 540 };

export function montar(ctx) {
  const { palco, tl, pecas, som, aoQuadro, vozes } = ctx;
  const { criar, frase } = pecas;
  const divisa = { x: 1080 };
  const claro = criar(palco, { classe: 'camada', background: '#f4f6fa' });
  const escuro = criar(palco, { classe: 'camada', background: '#0f1b33', zIndex: 3 });
  const fio = criar(palco, {
    classe: 'abs',
    left: -8,
    top: 0,
    width: 16,
    height: 1920,
    background: '#2d5bff',
    zIndex: 4,
  });

  aoQuadro(() => {
    escuro.style.clipPath = `inset(0 ${1080 - divisa.x}px 0 0)`;
    fio.style.transform = `translateX(${divisa.x}px)`;
  });

  const empurrar = (t, lado) => {
    tl.to(divisa, { x: DIVISA[lado], duration: 0.6, ease: 'expo.inOut' }, t);
    som('sopro_curto', t + 0.12, 0.4);
  };

  /** Cada palavra entra quando é dita. */
  const dizer = (pai, id, t, texto, opcoes) => {
    const fim = ctx.falar(id, t);
    const dita = frase(pai, texto, { janela: true, ...opcoes });

    dita.palavras.forEach((p, i) => {
      const quando = t + (vozes[id].palavras[i]?.ini ?? 0) - 0.1;

      tl.from(p, { yPercent: 115, duration: 0.4, ease: 'expo.out' }, quando);
    });

    return { fim, sair: (em) => tl.set(dita.el, { autoAlpha: 0 }, em) };
  };
  const cliente = {
    left: 80,
    top: 280,
    width: 820,
    fontSize: 142,
    color: '#fff',
    '--destaque': '#7d9bff',
  };
  const matiz = { left: 200, top: 250, width: 820, fontSize: 92 };

  // 1. A objeção inteira, de cara
  tl.to(divisa, { x: DIVISA.cliente, duration: 1, ease: 'expo.out' }, 0);
  som('impacto_macio', 0.05, 0.4);

  const c1 = dizer(escuro, 'c1', 0.1, 'Já tentei|CRM.|*Não|colou.*', {
    ...cliente,
    fontSize: 200,
    top: 400,
  });
  let t = c1.fim + 0.2;

  empurrar(t, 'matiz');

  const m1 = dizer(claro, 'm1', t + 0.3, 'O que|travou?', { ...matiz, top: 700, fontSize: 190 });

  t = m1.fim + 0.3;
  c1.sair(t - 0.1);

  /** Uma caixa do lado escuro. */
  const caixa = (estilo) => criar(escuro, { classe: 'abs', borderRadius: 30, ...estilo });
  const ilustrar = {
    // Etapas genéricas, que não são de ninguém
    c2: (em) =>
      ['Etapa 1', 'Etapa 2', 'Etapa 3'].map((nome, i) => {
        const el = caixa({
          classe: 'abs txt',
          html: nome,
          left: 80 + i * 60,
          top: 900 + i * 190,
          width: 640,
          height: 160,
          padding: '0 48px',
          display: 'flex',
          alignItems: 'center',
          border: '5px dashed #7486a8',
          color: '#a9b8d6',
          font: "500 64px 'Inter'",
        });

        tl.from(el, { x: -900, duration: 0.5, ease: 'expo.out' }, em + 0.5 + i * 0.13);
        som('pop', em + 0.55 + i * 0.13, 0.25);

        return el;
      }),
    // O formulário que não acaba
    c3: (em, fim) => {
      const lista = criar(escuro, { classe: 'abs', left: 80, top: 960, width: 760 });

      for (let i = 0; i < 22; i += 1) {
        criar(lista, {
          width: 190 + ((i * 83) % 230),
          height: 26,
          borderRadius: 13,
          background: '#7486a8',
          marginTop: 38,
        });

        criar(lista, {
          width: 760,
          height: 96,
          marginTop: 20,
          borderRadius: 24,
          border: '5px solid #3b4a63',
        });
      }

      const janela = criar(escuro, {
        classe: 'abs',
        left: 0,
        top: 920,
        width: 920,
        height: 1000,
        overflow: 'hidden',
      });

      janela.append(lista);
      lista.style.top = '40px';
      tl.from(janela, { autoAlpha: 0, duration: 0.2 }, em + 0.3);

      tl.fromTo(
        lista,
        { y: 500 },
        { y: -2300, duration: fim - em + 0.4, ease: 'power2.in' },
        em + 0.3,
      );

      return [janela];
    },
    // Uma lista em que tudo parece igual
    c4: (em, fim) => {
      const linhas = [0, 1, 2, 3, 4].map((i) => {
        const el = caixa({
          left: 80,
          top: 900 + i * 150,
          width: 760,
          height: 120,
          borderRadius: 26,
          background: '#1b2a49',
        });

        criar(el, {
          classe: 'abs',
          left: 36,
          top: 47,
          width: 420 - ((i * 97) % 190),
          height: 26,
          borderRadius: 13,
          background: '#7486a8',
        });

        tl.from(el, { y: 1100, duration: 0.5, ease: 'expo.out' }, em + 0.2 + i * 0.06);

        return el;
      });
      const mira = caixa({
        left: 68,
        top: 888,
        width: 784,
        height: 144,
        borderRadius: 34,
        border: '7px solid #7d9bff',
      });

      tl.from(mira, { autoAlpha: 0, duration: 0.1 }, em + 0.6);

      [3, 1, 4, 0, 2].forEach((linha, i) => {
        const quando = em + 0.75 + (i * (fim - em - 0.9)) / 5;

        tl.to(mira, { y: linha * 150, duration: 0.22, ease: 'power3.inOut' }, quando);
        som('tecla', quando + 0.1, 0.3);
      });

      return [...linhas, mira];
    },
  };
  /** Tela do sistema sob a resposta, sangrando pela direita e por baixo. */
  const tela = (nome, foco, em) => {
    const peca = pecas.tela(claro, nome, {
      moldura: 'crua',
      largura: 880,
      altura: 1300,
      x: 200,
      y: 620,
      foco,
    });

    Object.assign(peca.visor.style, {
      borderRadius: '44px 0 0 0',
      boxShadow: '0 0 0 3px #dfe4ee, 0 30px 90px rgb(15 27 51 / 18%)',
    });

    tl.set(peca.el, { autoAlpha: 0 }, 0);
    tl.set(peca.el, { autoAlpha: 1 }, em);
    tl.from(peca.el, { y: 1320, duration: 0.7, ease: 'expo.out' }, em);
    som('arrastar', em + 0.1, 0.3);

    return Object.assign(peca, { sair: (quando) => tl.set(peca.el, { autoAlpha: 0 }, quando) });
  };
  const janela = (x, y, w) => ({ x, y, w, h: (w * 1300) / 880 });
  const perto = { folga: 1, ease: 'power2.inOut' };
  const mostrar = {
    m2: (em) => {
      const peca = tela('e1-06-etapas', janela(20, 300, 360), em);

      peca.camera(em + 0.5, 1.4, janela(40, 344, 312), perto);
      peca.tocar(em + 0.8, { de: 0, velocidade: 1 });

      return peca;
    },
    m3: (em) => {
      const peca = tela('e1-06-regra', janela(20, 240, 330), em);

      peca.tocar(em + 0.6, { de: 0, velocidade: 1 });
      peca.camera(em + 2.1, 0.9, janela(24, 320, 360), perto);

      return peca;
    },
    m4: (em) => {
      const peca = tela('e1-05-inicio', janela(6, 58, 372), em);

      // Só os dois painéis da fala: o resto da tela some no fundo
      criar(peca.el, {
        classe: 'abs',
        left: 0,
        top: 1010,
        width: 880,
        height: 300,
        background: 'linear-gradient(rgb(244 246 250 / 0%), #f4f6fa 28%)',
      });

      peca.camera(em + 0.8, 3.4, janela(8, 74, 364), { folga: 1, ease: 'none' });

      return peca;
    },
  };
  const rodadas = [
    ['c2', 'As etapas|não eram|as nossas.', 'm2', 'Aqui, você|escreve *as suas.*'],
    [
      'c3',
      'Pedia campo|demais.|A equipe|largou.',
      'm3',
      'Peça menos. E só na etapa|em que faz falta.',
    ],
    [
      'c4',
      'De manhã,|ninguém|sabia por onde|começar.',
      'm4',
      'O Início mostra o que|atrasou e quem está|esfriando.',
    ],
  ];
  let ultima = m1;

  for (const [idC, textoC, idM, textoM] of rodadas) {
    empurrar(t, 'cliente');
    ultima.sair(t + 0.6);

    const c = dizer(escuro, idC, t + 0.35, textoC, { ...cliente, fontSize: CORPO[idC] });

    const enfeite = ilustrar[idC](t + 0.35, c.fim);

    tl.set(enfeite, { autoAlpha: 0 }, c.fim + 0.8);
    t = c.fim + 0.2;
    empurrar(t, 'matiz');

    const m = dizer(claro, idM, t + 0.35, textoM, { ...matiz, fontSize: idM === 'm2' ? 92 : 76 });

    const tela = mostrar[idM](t + 0.35);

    c.sair(t + 0.6);
    t = Math.max(m.fim + 1.1, t + 4.4);
    ultima = { sair: (em) => [m, tela].forEach((peca) => peca.sair(em)) };
  }

  empurrar(t, 'cliente');
  ultima.sair(t + 0.6);

  const c5 = dizer(escuro, 'c5', t + 0.35, 'E se|travar|*de novo?*', { ...cliente, fontSize: 162 });

  t = c5.fim + 0.25;

  // Fim: a coluna clara toma tudo e espera a resposta de quem assiste
  tl.to(divisa, { x: -20, duration: 0.7, ease: 'expo.inOut' }, t);
  som('sopro_longo', t, 0.4);

  const m5 = dizer(claro, 'm5', t + 0.4, 'Primeiro,|me conte|o que travou aí.', {
    ...matiz,
    left: 80,
    top: 430,
    width: 940,
    fontSize: 118,
  });

  // O campo da resposta, com o cursor à espera
  const campo = criar(claro, {
    classe: 'abs',
    left: 80,
    top: 960,
    width: 860,
    height: 190,
    borderRadius: 40,
    background: '#fff',
    border: '7px solid #2d5bff',
  });
  const traco = criar(campo, {
    classe: 'abs',
    left: 52,
    top: 42,
    width: 8,
    height: 92,
    background: '#2d5bff',
  });

  tl.from(campo, { x: 1100, duration: 0.6, ease: 'expo.out' }, m5.fim - 0.25);
  som('pop', m5.fim, 0.4);

  for (let i = 0; i < 4; i += 1) {
    tl.set(traco, { autoAlpha: 0 }, m5.fim + 0.7 + i * 0.7);
    tl.set(traco, { autoAlpha: 1 }, m5.fim + 1.05 + i * 0.7);
  }

  const marca = criar(claro, {
    classe: 'abs',
    left: 80,
    top: 1270,
    html: pecas.logotipo({ altura: 92 }),
  });

  tl.from(marca, { autoAlpha: 0, y: 30, duration: 0.5, ease: 'power3.out' }, m5.fim + 0.2);

  return m5.fim + 2.4;
}
