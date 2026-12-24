/**
 * @file Reel "Formulário com nome": a tela é uma só, partida por uma faixa que fala. Em cima, o
 * celular do cliente; embaixo, a ficha na empresa. A faixa sobe quando a resposta passa de um lado
 * para o outro.
 */
export const config = {
  dur: 27.3,
  tomadas: ['e4-responde', 'e4-recebe'],
  trilha: {
    estilo: 'ambiente_calmo',
    bpm: 66,
    semente: 20,
    volume: 1,
    secoes: [
      { ate: 3.6, energia: 0.35 },
      { ate: 13, energia: 0.6 },
      { ate: 22, energia: 0.8 },
      { ate: 27.3, energia: 0.6 },
    ],
  },
};

const TURQUESA = '#12a594';
const TINTA = '#0f1b33';
const FAIXA = 348;

export function montar({ palco, tl, gsap, pecas, som, aoQuadro }) {
  const { criar, frase } = pecas;
  const divisa = { y: 1960 };

  palco.style.background = '#fff';

  // Embaixo: a ficha, na empresa. Em cima: o celular do cliente.
  const baixo = criar(palco, { classe: 'abs', left: 0, top: 0, width: 1080, height: 1920 });
  const empresa = pecas.tela(baixo, 'e4-recebe', {
    moldura: 'crua',
    largura: 1080,
    altura: 1500,
    x: 0,
    y: 0,
    foco: { x: 0, y: 0, w: 480, h: 667 },
  });
  const cima = criar(palco, {
    classe: 'abs',
    left: 0,
    top: 0,
    width: 1080,
    height: 1920,
    background: TURQUESA,
    zIndex: 2,
  });
  const cliente = pecas.tela(cima, 'e4-responde', {
    moldura: 'crua',
    largura: 1080,
    altura: 1720,
    x: 0,
    y: 190,
    foco: { x: 0, y: 0, w: 390, h: 621 },
  });
  const faixa = criar(palco, {
    classe: 'abs',
    left: 0,
    top: 0,
    width: 1080,
    height: FAIXA,
    background: TINTA,
    zIndex: 4,
  });

  aoQuadro(() => {
    const y = divisa.y;

    cima.style.clipPath = `inset(0 0 ${Math.max(0, 1920 - y - 4)}px 0)`;
    faixa.style.transform = `translateY(${y}px)`;
    baixo.style.transform = `translateY(${Math.min(1920, y + FAIXA)}px)`;
  });

  const levar = (y, t, dur = 1, ease = 'expo.inOut') =>
    tl.to(divisa, { y, duration: dur, ease }, t);

  const escreve = (conteudo, entra, sai) => {
    const { palavras } = frase(faixa, conteudo, {
      left: 70,
      top: 40,
      width: 950,
      fontSize: 92,
      color: '#fff',
      janela: true,
      '--destaque': '#5fd6c6',
    });

    tl.from(palavras, { yPercent: 115, duration: 0.6, stagger: 0.06, ease: 'expo.out' }, entra);

    if (sai) {
      tl.to(palavras, { yPercent: -150, duration: 0.35, stagger: 0.025, ease: 'power3.in' }, sai);
    }
  };

  // 1. O link é de uma pessoa
  gsap.set(divisa, { y: 1130 });
  escreve('Este link é|só da *Vanessa.*', 0, 3.3);
  tl.from(cliente.el, { y: 900, duration: 0.9, ease: 'expo.out' }, 0);
  som('sopro_curto', 0, 0.5);

  // 2. Ela responde
  levar(1090, 3.5);
  escreve('Ela responde no|celular, sem senha.', 3.9, 11.7);
  cliente.tocar(3.9, { de: 'inicio', ate: 'enviado', velocidade: 0.95 });

  // A janela é baixa: a câmera acompanha o que ela preenche e volta ao topo quando envia.
  cliente.camera(7.2, 0.8, { x: 0, y: 223, w: 390, h: 621 }, { folga: 1 });
  cliente.camera(9.9, 0.4, { x: 0, y: 0, w: 390, h: 621 }, { folga: 1 });

  // 3. A resposta passa para o outro lado
  levar(196, 12.6, 1.1);
  som('mensagem_enviada', 12.5, 0.5);
  som('sopro_longo', 12.7, 0.35);
  escreve('A resposta cai|na ficha dela.', 13, 21.2);
  empresa.tocar(13.8, { de: 'inicio', ate: 'fim' });
  empresa.camera(15.5, 0.7, 'inicio', { folga: 1 });

  // 4. Os dois lados juntos
  levar(640, 21.6, 1.2);
  empresa.camera(21.6, 1.2, { x: 0, y: 233, w: 480, h: 667 }, { folga: 1 });
  som('sopro_curto', 21.7, 0.4);
  escreve('Você pergunta|*uma vez só.*', 22);

  criar(faixa, {
    classe: 'abs txt',
    html: 'Demonstração em ambiente de teste',
    left: 72,
    top: 270,
    color: '#5fd6c6',
    font: '500 34px/1.3 Inter',
  });

  return config.dur;
}
