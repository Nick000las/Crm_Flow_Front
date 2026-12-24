/**
 * @file Reel "Nove mensagens para uma reunião": a conversa enche a tela mensagem por mensagem, com a
 * contagem do que apareceu de verdade em cena. Depois a tela se divide: em cima, as nove; embaixo, um
 * link e a página real de agendamento.
 */
const BATIDA = 60 / 102;

export const config = {
  dur: 43 * BATIDA,
  tomadas: ['e5-26-link'],
  trilha: {
    estilo: 'funk_minimal',
    bpm: 102,
    semente: 26,
    volume: 0.8,
    secoes: [
      { ate: 8 * BATIDA, energia: 0.35 },
      { ate: 16 * BATIDA, energia: 0.65 },
      { ate: 18 * BATIDA, energia: 0, corte: true },
      { ate: 43 * BATIDA, energia: 0.85 },
    ],
  },
};

const TINTA = '#0f1b33';
const AZUL = '#2d5bff';
const LETRA = "'Plus Jakarta Sans'";
const CONVERSA = [
  { n: 0, dia: 'segunda', de: 'nos', texto: 'Oi, Sandra! Que dia fica bom para a reunião?' },
  { n: 2.5, de: 'ela', texto: 'Terça consigo' },
  { n: 4.5, de: 'nos', texto: 'De manhã ou de tarde?' },
  { n: 6, dia: 'terça', de: 'ela', texto: 'De tarde' },
  { n: 7.5, de: 'nos', texto: 'Às 14h?' },
  { n: 9, de: 'ela', texto: '14h não consigo' },
  { n: 10.5, dia: 'quarta', de: 'nos', texto: 'E às 16h?' },
  { n: 12, de: 'ela', texto: 'Pode ser. Esta terça ou a outra?' },
  { n: 14, de: 'nos', texto: 'A outra!' },
];

export function montar({ palco, tl, pecas, som }) {
  const { criar, frase } = pecas;
  const em = (batida) => batida * BATIDA;

  criar(palco, { tag: 'style', html: '#palco .titulo, #palco .txt { word-spacing: 0.08em }' });

  // Lado de cima: a conversa
  const escuro = criar(palco, { classe: 'camada', background: TINTA, overflow: 'hidden' });
  const contagem = criar(escuro, { classe: 'abs', left: 0, top: 0, width: 1080, height: 1920 });
  const numeros = CONVERSA.map((_, i) =>
    criar(contagem, {
      classe: 'abs',
      html: String(i + 1),
      right: 60,
      top: 130,
      font: `700 1400px/1 ${LETRA}`,
      letterSpacing: '-0.06em',
      color: '#1e2f54',
    }),
  );

  numeros.forEach((el, i) => {
    tl.set(el, { autoAlpha: i ? 0 : 1 }, 0);

    if (i) {
      tl.set(el, { autoAlpha: 1 }, em(CONVERSA[i].n));
      tl.set(numeros[i - 1], { autoAlpha: 0 }, em(CONVERSA[i].n));

      tl.fromTo(
        el,
        { scale: 1.06 },
        { scale: 1, duration: 0.35, ease: 'expo.out', immediateRender: false },
        em(CONVERSA[i].n),
      );
    }
  });

  const abre = frase(escuro, 'Para marcar|uma reunião:', {
    left: 72,
    top: 240,
    width: 900,
    fontSize: 104,
    color: '#fff',
    janela: true,
    zIndex: 5,
  });

  const janela = criar(escuro, {
    classe: 'abs',
    left: 0,
    top: 500,
    width: 1080,
    height: 1000,
    overflow: 'hidden',
    maskImage: 'linear-gradient(transparent, #000 90px)',
  });
  const fila = criar(janela, { classe: 'abs', left: 0, top: 0, width: 1080 });
  const BASE = 960;
  const RESPIRO = 24;
  const baloes = [];
  let y = 0;

  CONVERSA.forEach((mensagem, i) => {
    const nosso = mensagem.de === 'nos';
    const instante = em(mensagem.n);

    if (mensagem.dia) {
      const dia = criar(fila, {
        classe: 'abs txt',
        html: mensagem.dia,
        left: 72,
        top: y + 6,
        font: '500 40px Inter',
        color: '#93a2bf',
      });

      tl.from(dia, { opacity: 0, duration: 0.25 }, instante);
      y += 74;
    }

    const balao = criar(fila, {
      classe: 'abs txt',
      html: mensagem.texto,
      top: y,
      [nosso ? 'right' : 'left']: nosso ? 140 : 72,
      maxWidth: 740,
      padding: '26px 38px 30px',
      borderRadius: nosso ? '44px 44px 12px 44px' : '44px 44px 44px 12px',
      background: nosso ? '#ffffff' : '#34466b',
      color: nosso ? TINTA : '#ffffff',
      font: '500 58px/1.22 Inter',
      letterSpacing: '-0.02em',
      transformOrigin: nosso ? '100% 100%' : '0% 100%',
    });

    y += balao.offsetHeight + RESPIRO;
    baloes.push(balao);

    if (i) {
      tl.from(balao, { scale: 0, duration: 0.34, ease: 'back.out(1.5)' }, instante);
    }

    tl[i ? 'to' : 'set'](
      fila,
      { y: BASE - y, ...(i && { duration: 0.34, ease: 'expo.out' }) },
      i ? instante : 0,
    );

    som(nosso ? 'mensagem_enviada' : 'mensagem_recebida', instante, 0.45, nosso ? 0.25 : -0.25);
  });

  // A contagem toma a frente e vira o título da metade de cima
  const tNove = em(16);
  const tDivide = em(18);
  const nove = numeros[8];

  tl.to(nove, { color: '#ffffff', duration: 0.2, ease: 'power2.out' }, tNove);
  tl.to(janela, { opacity: 0, duration: 0.15 }, tNove);
  tl.to(abre.palavras, { yPercent: -150, duration: 0.25, ease: 'power3.in' }, tNove - 0.15);
  som('impacto_macio', tNove, 0.8);

  // A tela se divide: em cima fica a conversa inteira, embaixo entra o link
  const CORTE = 560;
  const mensagens = frase(escuro, 'mensagens', {
    left: 290,
    top: 262,
    width: 660,
    fontSize: 104,
    color: '#fff',
    janela: true,
  });

  tl.to(
    nove,
    {
      x: 0,
      y: 0,
      left: 72,
      right: 'auto',
      top: 196,
      fontSize: 290,
      duration: 0.7,
      ease: 'expo.inOut',
    },
    tDivide - 0.2,
  );

  tl.from(mensagens.palavras, { yPercent: 150, duration: 0.5, ease: 'expo.out' }, tDivide + 0.35);

  const aviso = criar(escuro, {
    classe: 'abs txt',
    html: 'Demonstração em ambiente de teste',
    left: 76,
    top: 484,
    font: '500 36px Inter',
    color: '#93a2bf',
  });

  tl.from(aviso, { opacity: 0, duration: 0.3 }, em(22.5));

  const claro = criar(palco, {
    classe: 'abs',
    left: 0,
    top: CORTE,
    width: 1080,
    height: 1920 - CORTE,
    overflow: 'hidden',
    background: '#f4f6fa',
  });

  tl.fromTo(claro, { y: 1920 - CORTE }, { y: 0, duration: 0.7, ease: 'expo.inOut' }, tDivide - 0.2);

  som('sopro_longo', tDivide, 0.5);

  const convite = criar(claro, {
    classe: 'abs',
    left: 72,
    top: 220,
    width: 900,
    padding: '46px 48px 48px',
    borderRadius: '56px 56px 56px 14px',
    background: '#ffffff',
    boxShadow: '0 30px 70px -35px rgb(15 27 51 / 45%)',
    transformOrigin: '0 100%',
  });

  criar(convite, {
    classe: 'txt',
    html: 'Oi, Sandra! Escolha o melhor horário para a reunião:',
    font: '500 62px/1.24 Inter',
    letterSpacing: '-0.02em',
  });

  const botao = criar(convite, {
    classe: 'txt',
    html: 'Agendar horário',
    marginTop: 40,
    padding: '34px 0 38px',
    borderRadius: 30,
    textAlign: 'center',
    background: AZUL,
    color: '#fff',
    font: `600 64px/1.1 ${LETRA}`,
    letterSpacing: '-0.02em',
  });
  const tConvite = em(19);

  tl.from(convite, { scale: 0, duration: 0.45, ease: 'back.out(1.4)' }, tConvite);
  som('mensagem_enviada', tConvite, 0.5);

  // O toque no link abre a página de verdade
  const tToque = em(22);
  const dedo = criar(claro, {
    classe: 'abs',
    left: 480,
    top: 560,
    width: 120,
    height: 120,
    borderRadius: 60,
    background: 'rgb(255 255 255 / 45%)',
    border: '5px solid #fff',
  });

  tl.fromTo(
    dedo,
    { scale: 1.8, opacity: 0 },
    { scale: 1, opacity: 1, duration: 0.25, ease: 'power2.out' },
    tToque - 0.25,
  );

  tl.to(dedo, { scale: 1.5, opacity: 0, duration: 0.25 }, tToque + 0.05);
  tl.to(botao, { scale: 0.96, duration: 0.09, yoyo: true, repeat: 1 }, tToque - 0.03);
  som('toque', tToque, 0.6);

  // O que importa fica no alto do painel: embaixo passa a legenda do Instagram.
  const foco = (y) => ({ x: 22, y: y + 25, w: 346, h: 436 });
  const pagina = pecas.tela(claro, 'e5-26-link', {
    moldura: 'solta',
    largura: 1080,
    altura: 1920 - CORTE,
    x: 0,
    y: 0,
    z: 4,
    foco: foco(100),
  });

  pagina.el.style.borderRadius = '0';
  pagina.visor.style.borderRadius = '0';

  tl.fromTo(
    pagina.el,
    { clipPath: 'inset(40% 14% 38% 14% round 30px)', autoAlpha: 0 },
    {
      clipPath: 'inset(0% 0% 0% 0% round 0px)',
      autoAlpha: 1,
      duration: 0.5,
      ease: 'expo.inOut',
    },
    tToque + 0.12,
  );

  pagina.camera(tToque, 0.01, foco(100), { folga: 1 });

  const abre2 = tToque + 0.55;
  const escolheu = pagina.tocar(abre2, { de: 0.1, ate: 'dados', velocidade: 1.12 });
  const em26 = (t) => abre2 + (t - 0.1) / 1.12;

  pagina.camera(em26(0.85), 0.55, foco(310), { folga: 1 });
  pagina.camera(em26(2.25), 0.55, foco(353), { folga: 1 });
  pagina.camera(em26(3.65), 0.5, foco(165), { folga: 1 });

  const digitou = pagina.tocar(escolheu, { de: 'dados', ate: 7.45, velocidade: 2.4 });

  pagina.camera(digitou - 0.5, 0.45, foco(353), { folga: 1 });

  const marcou = pagina.tocar(digitou, { de: 7.45, ate: 'pronto', velocidade: 1.1 });

  pagina.camera(marcou - 0.62, 0.01, { x: 15, y: 40, w: 360, h: 453 }, { folga: 1 });
  pagina.tocar(marcou, { de: 'pronto' });
  som('sucesso', marcou - 0.4, 0.5);

  // Fim: um número em cada metade e a pergunta para quem assiste
  const tFim = em(36.5);
  const final = criar(claro, {
    classe: 'camada',
    background: '#f4f6fa',
    zIndex: 10,
  });

  tl.fromTo(
    final,
    { yPercent: 100 },
    { yPercent: 0, duration: 0.55, ease: 'expo.inOut' },
    tFim - 0.3,
  );

  som('sopro_curto', tFim, 0.4);

  const um = criar(final, {
    classe: 'abs',
    html: '1',
    left: 72,
    top: 40,
    font: `700 290px/1 ${LETRA}`,
    letterSpacing: '-0.06em',
    color: AZUL,
  });
  const link = frase(final, 'link', {
    left: 230,
    top: 106,
    width: 700,
    fontSize: 104,
    janela: true,
  });
  const pergunta = frase(final, 'Quantas foram|na sua última|reunião?', {
    left: 72,
    top: 470,
    width: 930,
    fontSize: 126,
    janela: true,
  });

  tl.from(
    um,
    { scale: 0.4, opacity: 0, transformOrigin: '0 80%', duration: 0.4, ease: 'back.out(1.6)' },
    tFim + 0.15,
  );

  tl.from(link.palavras, { yPercent: 150, duration: 0.5, ease: 'expo.out' }, tFim + 0.3);

  tl.from(
    pergunta.palavras,
    { yPercent: 150, duration: 0.55, stagger: 0.05, ease: 'expo.out' },
    em(38.5),
  );

  som('impacto_macio', tFim + 0.2, 0.5);

  return config.dur;
}
