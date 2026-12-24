/**
 * @file Reel "Quem pega o lead novo": uma bolinha para na bifurcação sem saber para onde ir. Com a
 * regra escrita, o desvio gira sozinho e cada lead cai na canaleta de alguém. Depois, a tela real.
 */
export const config = {
  dur: 22.2,
  tomadas: ['e4-regra', 'e4-novo-lead'],
  trilha: {
    estilo: 'marimba_curiosa',
    bpm: 100,
    semente: 22,
    volume: 0.8,
    secoes: [
      { ate: 3, energia: 0.25 },
      { ate: 9, energia: 0.7 },
      { ate: 18.6, energia: 0.85 },
      { ate: 22.2, energia: 0.6 },
    ],
  },
};

export const RAIAS = [
  { x: 220, nome: 'Camila', angulo: 58 },
  { x: 540, nome: 'Rafael', angulo: 0 },
  { x: 860, nome: 'Bianca', angulo: -58 },
];

const CHAO = 1394;
const RAIO = 35;
const TINTA = '#0f1b33';
const VIOLETA = '#7a5af8';

export const trajeto = (x) =>
  `M1180 580 L700 580 C590 580 540 630 540 730 L540 780 C540 900 ${x} 880 ${x} 1020 L${x} ${CHAO}`;

export function montar({ palco, tl, pecas, som, aoQuadro }) {
  const { criar, frase } = pecas;
  const mundo = criar(palco, { classe: 'camada', transformOrigin: '540px 580px' });

  // Trilhos
  const trilhos = criar(mundo, { classe: 'abs', left: 0, top: 0 });

  trilhos.innerHTML = `<svg width="1080" height="1920" fill="none" style="overflow:visible">
    ${RAIAS.map(({ x }) => `<path d="${trajeto(x)}" stroke="#ccd4e4" stroke-width="96" stroke-linecap="round"/>`).join('')}
    ${RAIAS.map(({ x }) => `<path class="guia" d="${trajeto(x)}" stroke="#fff" stroke-width="84" stroke-linecap="round"/>`).join('')}
  </svg>`;

  const guias = [...trilhos.querySelectorAll('.guia')];
  const total = guias.map((guia) => guia.getTotalLength());
  const FORQUILHA = 480 + 235 + 32;

  // Ponteiro: aponta para a raia da vez
  const desvio = criar(mundo, {
    classe: 'abs',
    left: 540 - 9,
    top: 822,
    width: 18,
    height: 96,
    borderRadius: 9,
    background: TINTA,
    transformOrigin: '50% 9px',
    zIndex: 2,
  });

  const nomes = RAIAS.map(({ x, nome }) =>
    criar(mundo, {
      classe: 'abs txt',
      html: nome,
      left: x - 160,
      top: 1438,
      width: 320,
      textAlign: 'center',
      font: "600 54px/1.02 'Plus Jakarta Sans'",
      letterSpacing: '-0.03em',
    }),
  );
  const bolas = [];
  const novaBola = (raia, lugar) => {
    const el = criar(mundo, {
      classe: 'abs',
      left: -RAIO,
      top: -RAIO,
      width: RAIO * 2,
      height: RAIO * 2,
      borderRadius: RAIO,
      background: VIOLETA,
      zIndex: 3,
    });
    const bola = { el, raia, p: 0, dx: 0, fim: total[raia] - RAIO * 2 * lugar };

    bolas.push(bola);

    return bola;
  };

  aoQuadro(() => {
    for (const { el, raia, p, dx } of bolas) {
      const { x, y } = guias[raia].getPointAtLength(p);

      el.style.transform = `translate(${x + dx}px, ${y}px)`;
    }
  });

  const apontar = (raia, t) => {
    tl.to(desvio, { rotation: RAIAS[raia].angulo, duration: 0.2, ease: 'back.out(2)' }, t);
  };
  const pulo = (raia, t) =>
    tl.fromTo(
      nomes[raia],
      { y: 0 },
      { y: 12, duration: 0.08, yoyo: true, repeat: 1, ease: 'sine.out', immediateRender: false },
      t,
    );

  // 1. A dúvida: a bola para na bifurcação
  tl.set(mundo, { scale: 1.75, y: 70 }, 0);

  const primeira = novaBola(0, 0);

  primeira.p = 345;
  tl.to(primeira, { p: FORQUILHA - 24, duration: 0.75, ease: 'power2.in' }, 0);
  tl.to(primeira, { p: FORQUILHA - 44, duration: 0.12, yoyo: true, repeat: 1 }, 0.75);
  som('impacto_macio', 0.75, 0.55);

  [-7, 7, -6, 6, 0].forEach((dx, i) => {
    tl.to(primeira, { dx, duration: 0.26, ease: 'sine.inOut' }, 1.2 + i * 0.3);

    tl.to(
      desvio,
      { rotation: Math.sign(dx) * -58, duration: 0.26, ease: 'sine.inOut' },
      1.2 + i * 0.3,
    );

    som('toque', 1.2 + i * 0.3, 0.25, dx > 0 ? 0.4 : -0.4);
  });

  const pergunta = frase(palco, 'Quem ficou com|esse *lead novo?*', {
    left: 80,
    top: 262,
    width: 940,
    fontSize: 112,
    janela: true,
    zIndex: 6,
    '--destaque': VIOLETA,
  });

  tl.from(
    pergunta.palavras.slice(1),
    { yPercent: 115, duration: 0.5, stagger: 0.08, ease: 'expo.out' },
    0,
  );

  // 2. O desvio decide
  tl.to(
    pergunta.palavras,
    { yPercent: -150, duration: 0.3, stagger: 0.025, ease: 'power3.in' },
    2.7,
  );

  apontar(0, 3);
  som('clique', 3, 0.6);
  tl.to(primeira, { p: primeira.fim, duration: 0.85, ease: 'power2.in' }, 3.15);
  som('soltar', 4, 0.6);
  pulo(0, 4);
  tl.to(mundo, { scale: 1, y: 0, duration: 1, ease: 'expo.inOut' }, 3.1);

  const resposta = frase(palco, 'Ninguém precisou|decidir.', {
    left: 80,
    top: 262,
    width: 940,
    fontSize: 104,
    janela: true,
    zIndex: 6,
  });

  tl.from(
    resposta.palavras,
    { yPercent: 115, duration: 0.5, stagger: 0.07, ease: 'expo.out' },
    3.3,
  );

  // Rodízio: uma para cada, cada queda na batida
  const quedas = [4.8, 5.4, 6, 6.6, 7.2, 7.5, 7.8, 8.1, 8.4, 8.7];

  quedas.forEach((cai, i) => {
    const raia = (i + 1) % 3;
    const bola = novaBola(raia, Math.floor((i + 1) / 3));

    tl.to(bola, { p: FORQUILHA, duration: 0.6, ease: 'none' }, cai - 1.1);
    apontar(raia, cai - 0.62);
    tl.to(bola, { p: bola.fim, duration: 0.5, ease: 'power1.in' }, cai - 0.5);
    som('soltar', cai, 0.42, (raia - 1) * 0.5);
    pulo(raia, cai);
  });

  tl.to(
    resposta.palavras,
    { yPercent: -150, duration: 0.3, stagger: 0.025, ease: 'power3.in' },
    5.9,
  );

  const vez = frase(palco, 'Cada lead cai com|quem está *na vez.*', {
    left: 80,
    top: 262,
    width: 940,
    fontSize: 104,
    janela: true,
    zIndex: 6,
    '--destaque': VIOLETA,
  });

  tl.from(vez.palavras, { yPercent: 115, duration: 0.5, stagger: 0.07, ease: 'expo.out' }, 6.3);

  // 3. A tela de verdade: a última bola cresce e vira o fundo
  const cheia = criar(palco, {
    classe: 'camada',
    background: VIOLETA,
    zIndex: 10,
    clipPath: 'circle(0px at 540px 1100px)',
  });

  tl.to(cheia, { clipPath: 'circle(1500px at 540px 1100px)', duration: 0.6, ease: 'expo.in' }, 8.7);
  som('sopro_longo', 8.65, 0.5);

  const texto = (conteudo, entra, sai) => {
    const { el, palavras } = frase(cheia, conteudo, {
      left: 80,
      top: 262,
      width: 940,
      fontSize: 100,
      color: '#fff',
      janela: true,
      zIndex: 3,
    });

    tl.from(palavras, { yPercent: 115, duration: 0.5, stagger: 0.06, ease: 'expo.out' }, entra);

    if (sai) {
      tl.to(palavras, { yPercent: -150, duration: 0.3, stagger: 0.02, ease: 'power3.in' }, sai);
    }

    return el;
  };

  texto('Você escreve|a regra uma vez.', 9.3, 12.9);

  const regra = pecas.tela(cheia, 'e4-regra', {
    moldura: 'solta',
    largura: 1000,
    altura: 860,
    x: 80,
    y: 590,
    foco: 'regra',
  });

  tl.from(regra.el, { x: 1080, duration: 0.7, ease: 'expo.out' }, 9.2);
  regra.tocar(9.9, { de: 'inicio', ate: 'ligada', velocidade: 1 });

  texto('O próximo já nasce|com responsável.', 13.4, 18);

  const lead = pecas.tela(cheia, 'e4-novo-lead', {
    moldura: 'solta',
    largura: 1000,
    altura: 860,
    x: 80,
    y: 590,
    foco: 'comeco',
  });

  tl.to(regra.el, { x: -1080, duration: 0.5, ease: 'expo.in' }, 12.9);
  tl.fromTo(lead.el, { x: 1080 }, { x: 0, duration: 0.6, ease: 'expo.out' }, 13.35);
  som('sopro_curto', 13.2, 0.4);
  lead.tocar(13.8, { de: 'inicio', ate: 'fim', velocidade: 1.1 });

  // A tela troca de página: a câmera corta junto, em vez de passear pela página nova.
  const noFilme = (marca) => 13.8 + (lead.marca(marca).t - lead.marca('inicio').t) / 1.1;

  lead.camera(13.85, 0.5, 'criar', { folga: 1 });
  lead.camera(noFilme('lista') - 0.04, 0, 'lista', { folga: 1 });
  lead.camera(noFilme('nasceu') - 0.3, 0.3, 'ficha', { folga: 1 });

  // 4. De volta aos trilhos: a próxima já sabe o caminho
  tl.to(cheia, { clipPath: 'circle(0px at 540px 780px)', duration: 0.6, ease: 'expo.inOut' }, 18.3);
  som('sopro_curto', 18.35, 0.4);
  tl.set(vez.el, { autoAlpha: 0 }, 10);

  const ultima = novaBola(2, 3);

  tl.to(ultima, { p: FORQUILHA, duration: 0.9, ease: 'none' }, 18.75);
  apontar(2, 19.5);
  tl.to(ultima, { p: ultima.fim, duration: 0.5, ease: 'power1.in' }, 19.65);
  som('soltar', 20.15, 0.55);
  som('plim', 20.2, 0.4);
  pulo(2, 20.15);

  const fim = frase(palco, 'E você nem viu|passar.', {
    left: 80,
    top: 262,
    width: 940,
    fontSize: 112,
    janela: true,
    zIndex: 6,
  });

  tl.from(fim.palavras, { yPercent: 115, duration: 0.55, stagger: 0.07, ease: 'expo.out' }, 19);

  return config.dur;
}
