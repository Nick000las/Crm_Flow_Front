/**
 * @file Reel "O cliente agenda sozinho": quem assiste vira o cliente. A página real ocupa a tela toda,
 * sem moldura, e o que o cliente pensa aparece antes de cada toque. No fim, o outro lado do balcão.
 */
const BATIDA = 60 / 72;

export const config = {
  dur: 28,
  tomadas: ['e5-25-cliente', 'e5-25-agenda'],
  trilha: {
    estilo: 'bossa_eletronica',
    bpm: 72,
    semente: 25,
    volume: 0.85,
    secoes: [
      { ate: 3 * BATIDA, energia: 0.35 },
      { ate: 16, energia: 0.7 },
      { ate: 19, energia: 0.85 },
      { ate: 28, energia: 0.6 },
    ],
  },
};

const TINTA = '#0f1b33';
const TURQUESA = '#12a594';
const LETRA = "'Plus Jakarta Sans'";

export function montar({ palco, tl, pecas, som }) {
  const { criar, frase } = pecas;

  criar(palco, {
    tag: 'style',
    html: '#palco .titulo, #palco .txt { word-spacing: 0.08em }',
  });

  palco.style.background = TURQUESA;

  const cheia = (nome, z) => {
    const t = pecas.tela(palco, nome, {
      moldura: 'solta',
      largura: 1080,
      altura: 1920,
      x: 0,
      y: 0,
      z,
    });

    t.el.style.borderRadius = '0';
    t.el.style.boxShadow = 'none';
    t.visor.style.borderRadius = '0';

    // A página continua branca além da gravação, para a câmera centralizar qualquer botão
    criar(t.filme, {
      classe: 'abs',
      left: 0,
      top: 0,
      width: 390,
      height: 844,
      boxShadow: '0 0 0 900px #fff',
    });

    return t;
  };
  /** Põe a altura `y` da página na altura `naTela` do vídeo. */
  const mira = (y, naTela, zoom = 2.77) => ({
    zoom,
    cx: 195,
    cy: y + (960 - naTela) / zoom,
  });
  const abrirEm = (el, x, y, inicio, dur = 0.7) => {
    tl.set(el, { autoAlpha: 0 }, 0);
    tl.set(el, { autoAlpha: 1 }, inicio);

    tl.fromTo(
      el,
      { clipPath: `circle(0px at ${x}px ${y}px)` },
      { clipPath: `circle(2200px at ${x}px ${y}px)`, duration: dur, ease: 'power3.in' },
      inicio,
    );
  };

  // 1. O convite, com o dedo já na tela
  const convite = frase(palco, 'Agora você|é o seu|cliente', {
    left: 72,
    top: 330,
    width: 1000,
    fontSize: 168,
    lineHeight: 1.04,
    whiteSpace: 'nowrap',
    color: TINTA,
    janela: true,
  });
  const dedo = criar(palco, {
    classe: 'abs',
    left: 460,
    top: 1160,
    width: 160,
    height: 160,
    borderRadius: 80,
    background: 'rgb(255 255 255 / 40%)',
    border: '7px solid #fff',
  });
  const tAbre = 2.7 * BATIDA;

  tl.from(
    convite.palavras.slice(2),
    { yPercent: 150, duration: 0.5, stagger: 0.13, ease: 'expo.out' },
    0.3,
  );

  tl.fromTo(
    dedo,
    { scale: 1.5, opacity: 0 },
    { scale: 1, opacity: 1, duration: 0.4, ease: 'power2.out' },
    tAbre - 0.65,
  );

  tl.to(dedo, { scale: 0.8, duration: 0.12 }, tAbre - 0.1);
  som('toque', tAbre, 0.7);

  // 2. A página pública, inteira na tela
  const pagina = cheia('e5-25-cliente', 2);

  abrirEm(pagina.el, 540, 1240, tAbre);
  som('sopro_longo', tAbre + 0.05, 0.45);
  tl.set(pagina.estado, { t: 0.03, ...mira(200, 760) }, 0);

  /** O pensamento do cliente: uma etiqueta grande que nasce no alto e vai embora com o toque. */
  const pensa = (texto, inicio, fim, { top = 236, fontSize = 104 } = {}) => {
    const balao = criar(palco, {
      classe: 'abs txt',
      html: texto.replace('|', '<br>'),
      left: 60,
      top,
      padding: '30px 50px 40px',
      borderRadius: '56px 56px 56px 12px',
      background: TURQUESA,
      color: TINTA,
      font: `600 ${fontSize}px/1.08 ${LETRA}`,
      letterSpacing: '-0.035em',
      whiteSpace: 'nowrap',
      transformOrigin: '0 100%',
      boxShadow: '0 40px 80px -40px rgb(15 27 51 / 55%)',
      zIndex: 5,
    });

    tl.from(balao, { scale: 0, duration: 0.4, ease: 'back.out(1.4)' }, inicio);
    tl.to(balao, { scale: 0, duration: 0.22, ease: 'power3.in' }, fim - 0.22);
    som('bolha', inicio, 0.45);
  };
  const camera = (t, alvo, dur = 0.7) =>
    tl.to(pagina.estado, { ...alvo, duration: dur, ease: 'expo.inOut' }, t);
  const aviso = criar(palco, {
    classe: 'abs txt',
    html: 'Demonstração em ambiente de teste',
    left: 0,
    top: 1404,
    width: 1080,
    height: 516,
    padding: '30px 60px',
    font: '500 38px/1.2 Inter',
    background: TURQUESA,
    color: TINTA,
    zIndex: 4,
  });

  // Embaixo passa a legenda do Instagram: a cor da marca entra no lugar do resto da página
  tl.fromTo(aviso, { y: 520 }, { y: 0, duration: 0.6, ease: 'expo.out' }, tAbre + 0.6);

  // Serviço
  const p1 = tAbre + 1;

  camera(p1 - 0.1, mira(250, 860, 3));
  pensa('Quero uma|visita técnica', p1, p1 + 1.9);

  const servico = pagina.tocar(p1 + 1.3, { de: 0.03, ate: 'diaPronto' });

  // Dia
  const p2 = servico + 0.1;

  camera(servico - 0.55, mira(470, 860, 3));
  pensa('Terça é bom', p2, p2 + 1.6);

  const dia = pagina.tocar(p2 + 0.75, { de: 'diaPronto', ate: 'horaPronta' });

  // Horário
  const p3 = dia - 0.3;

  camera(dia - 0.9, mira(425, 860, 3), 0.8);
  pensa('Às 13h,|com a Camila', p3, p3 + 2);

  const hora = pagina.tocar(p3 + 1.15, { de: 'horaPronta', ate: 'dados' });

  // Dados: digitação acelerada
  const p4 = hora - 0.4;

  camera(hora - 0.6, mira(395, 860, 3));
  pensa('Nome e|WhatsApp', p4, p4 + 1.9);

  const digitou = pagina.tocar(hora, { de: 'dados', ate: 'agendar', velocidade: 1.75 });

  camera(digitou - 0.55, mira(755, 900, 3), 0.6);

  const marcou = pagina.tocar(digitou, { de: 'agendar', ate: 'pronto' });

  tl.set(pagina.estado, mira(180, 860, 3), marcou - 0.52);

  // Pronto
  const p5 = marcou - 0.15;

  som('sucesso', p5, 0.6);
  pensa('Marcado!', p5, p5 + 1.7, { fontSize: 128 });

  const p6 = p5 + 1.65;

  pensa('E já no meu|calendário', p6, p6 + 2);

  const guardou = pagina.tocar(p6 + 0.5, { de: 10.3, ate: 11.6 });

  // 3. O outro lado do balcão
  const tLado = guardou + 0.25;
  const agenda = cheia('e5-25-agenda', 8);

  abrirEm(agenda.el, 300, 640, tLado, 0.6);
  som('sopro_longo', tLado, 0.45);
  tl.set(agenda.estado, { t: 1, ...mira(560, 960, 2.77) }, 0);

  tl.to(
    agenda.estado,
    { ...mira(644, 860, 2.85), cx: 190, duration: 1, ease: 'expo.inOut' },
    tLado + 0.7,
  );

  // Só a visita marcada fica acesa; o resto da agenda vira fundo para a frase
  const luz = agenda.holofote({ x: 25, y: 615, w: 329, h: 59 }, { folga: 0, raio: 8, forca: 1 });

  tl.from(luz, { opacity: 0, duration: 0.5 }, tLado + 1.05);

  const lado = frase(palco, 'Do seu lado,', {
    left: 72,
    top: 400,
    width: 940,
    fontSize: 132,
    color: '#fff',
    janela: true,
    zIndex: 9,
  });
  const parou = frase(palco, 'você nem parou|para marcar.', {
    left: 72,
    top: 1060,
    width: 960,
    fontSize: 118,
    whiteSpace: 'nowrap',
    color: '#fff',
    janela: true,
    zIndex: 9,
  });

  tl.from(
    lado.palavras,
    { yPercent: 150, duration: 0.5, stagger: 0.07, ease: 'expo.out' },
    tLado + 1.35,
  );

  tl.from(
    parou.palavras,
    { yPercent: 150, duration: 0.5, stagger: 0.07, ease: 'expo.out' },
    tLado + 2.1,
  );

  som('plim', tLado + 1.35, 0.35);

  // 4. Para quem mandar
  const tFim = tLado + 5;
  const fim = criar(palco, { classe: 'camada', background: TURQUESA, zIndex: 12 });

  abrirEm(fim, 540, 860, tFim, 0.55);
  som('sopro_curto', tFim, 0.45);

  const mande = frase(fim, 'Mande para|quem marca|visita por|mensagem', {
    left: 72,
    top: 420,
    width: 980,
    fontSize: 150,
    lineHeight: 1.05,
    color: TINTA,
    janela: true,
  });

  tl.from(
    mande.palavras,
    { yPercent: 150, duration: 0.5, stagger: 0.06, ease: 'expo.out' },
    tFim + 0.4,
  );

  return tFim + 3.6;
}
