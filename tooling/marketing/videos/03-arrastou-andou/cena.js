/**
 * @file Reel "Arrastou, andou": a câmera gruda no cartão e é o quadro que passa por trás. Um arraste
 * por compasso, uma palavra por batida, e a última cor emenda o fim no começo.
 */
const DUR = 11;
/** Vinte batidas cravadas em 11 s: cinco compassos, e o vídeo repete sem tropeço. */
const TEMPO = DUR / 20;
const TOMADAS = ['e1-03-a', 'e1-03-b', 'e1-03-c', 'e1-03-d'];
const PALAVRAS = [
  ['Ligou.', 'Ouviu.', 'Arrastou.', 'Andou.'],
  ['Visitou.', 'Mediu.', 'Arrastou.', 'Andou.'],
  ['Propôs.', 'Ajustou.', 'Arrastou.', 'Andou.'],
  ['Insistiu.', 'Fechou.', 'Arrastou.', 'Ganhou.'],
];
const VERDE = '#3fae5a';
const ALTURA_DO_CARTAO = 1070;
/** O sistema não deixa o cartão arrastado sair da janela: ele para aqui, em pixels da tomada. */
const LIMITE = 671;

export const config = {
  dur: DUR,
  tomadas: TOMADAS,
  trilha: {
    estilo: 'percussao_corporal',
    bpm: 60 / TEMPO,
    semente: 3,
    volume: 0.95,
    secoes: [
      { ate: TEMPO * 8, energia: 0.65 },
      { ate: TEMPO * 16, energia: 0.85 },
      { ate: DUR, energia: 0.7 },
    ],
  },
};

export function montar({ palco, tl, gsap, pecas, som, aoQuadro }) {
  const { criar } = pecas;
  const cenas = [];
  const entre = gsap.utils.clamp(0, 1);

  /** Uma tomada, desenhada duas vezes: o quadro ao fundo e, por cima da palavra, só o cartão. */
  function rodada(indice, inicio, dur, soPrimeiroQuadro = false) {
    const grupo = criar(palco, { classe: 'camada', overflow: 'hidden', background: '#f4f6fa' });

    if (inicio > 0) {
      tl.set(grupo, { autoAlpha: 0 }, 0);
      tl.set(grupo, { autoAlpha: 1 }, inicio);
    }

    if (inicio + dur < DUR) {
      // Fica por baixo enquanto a cena seguinte entra
      tl.set(grupo, { autoAlpha: 0 }, inicio + dur + 0.35);
    }

    const estados = [];
    const opcoes = { moldura: 'crua', largura: 1080, altura: 1920, x: 0, y: 0 };
    const fonte = {};

    // Registrado antes das telas: a câmera do instante já está certa quando elas se desenham
    aoQuadro((t) => {
      if (t < inicio || t > inicio + dur + 0.4) {
        return;
      }

      const { origem, solto, aviso } = fonte.dados.marcas;
      const [pega, larga] = fonte.dados.cliques;
      const p = entre((t - inicio) / dur);
      // O cartão é pego logo no início e solto na quarta batida
      const de = pega - 0.12;
      // Dois quadros antes de soltar: no seguinte, o cartão já sumiu da mão
      const ate = larga - 2 / 30;
      const corrido = soPrimeiroQuadro
        ? de
        : gsap.utils.interpolate(de, ate, entre((t - inicio) / (TEMPO * 3)));
      // Na quarta batida o cartão já está assentado na coluna nova
      const passou = t - inicio - TEMPO * 3;
      const depois = passou > -0.001 ? passou + 0.3 + 2 / 30 : 0;
      const tempo = soPrimeiroQuadro ? de : corrido + depois;
      const quadro = Math.min(fonte.dados.quadros.length - 1, Math.round(tempo * 30));
      const [px, py] = fonte.dados.cursor[Math.round(pega * 30) + 1];
      const [x, y] = fonte.dados.cursor[quadro];
      const noAr = tempo > pega && tempo < larga;
      const caixa =
        tempo >= larga
          ? (aviso ?? solto)
          : {
              ...origem,
              x: origem.x + (noAr ? x - px : 0),
              y: Math.min(LIMITE, origem.y + (noAr ? y - py : 0)),
            };
      const zoom = (900 / origem.w) * (1 + 0.035 * Math.sin(Math.PI * p));
      const { altura } = fonte.dados;
      const meiaTela = 960 / zoom;
      const cx = caixa.x + caixa.w / 2;
      const meioDaCaixa = caixa.y + caixa.h / 2;
      // Perto da borda da tela gravada a câmera para, e é o cartão que anda no quadro
      const cy = gsap.utils.clamp(
        meiaTela,
        altura - meiaTela,
        meioDaCaixa + (960 - ALTURA_DO_CARTAO) / zoom,
      );

      for (const estado of estados) {
        Object.assign(estado, { t: tempo, zoom, cx, cy });
      }

      const meiaL = (caixa.w / 2) * zoom;
      const meiaA = (caixa.h / 2) * zoom;
      const centro = 960 + (meioDaCaixa - cy) * zoom;

      frente.el.style.clipPath = `inset(${centro - meiaA}px ${540 - meiaL}px ${1920 - centro - meiaA}px round 34px)`;
      sombra.style.width = `${meiaL * 2}px`;
      sombra.style.height = `${meiaA * 2}px`;
      sombra.style.left = `${540 - meiaL}px`;
      sombra.style.top = `${centro - meiaA}px`;
      sombra.style.opacity = noAr ? 1 : 0.35;
    });

    const fundo = pecas.tela(grupo, TOMADAS[indice], { ...opcoes, z: 1, cursor: false });

    fonte.dados = fundo.dados;
    criar(grupo, { classe: 'camada', background: 'rgb(244 246 250 / 55%)', zIndex: 2 });

    // Faixa limpa para a palavra: o cabeçalho da coluna não se embola com ela
    criar(grupo, {
      classe: 'abs',
      left: 0,
      top: 330,
      width: 1080,
      height: 500,
      background:
        'linear-gradient(rgb(244 246 250 / 0%), #f4f6fa 20%, #f4f6fa 84%, rgb(244 246 250 / 0%))',
      zIndex: 2,
    });

    const palavras = criar(grupo, { classe: 'camada', zIndex: 3 });
    const sombra = criar(grupo, {
      classe: 'abs',
      borderRadius: 34,
      boxShadow: '0 60px 90px -10px rgb(15 27 51 / 50%)',
      zIndex: 4,
    });
    const frente = pecas.tela(grupo, TOMADAS[indice], { ...opcoes, z: 5 });

    estados.push(fundo.estado, frente.estado);

    return { palavras };
  }

  function dizer(pai, texto, em, cor = '#0f1b33') {
    const el = criar(pai, {
      classe: 'abs titulo txt',
      html: texto,
      left: 0,
      width: 1080,
      top: 470,
      textAlign: 'center',
      fontSize: texto.length > 7 ? 224 : 250,
      fontWeight: 700,
      letterSpacing: '-0.055em',
      whiteSpace: 'nowrap',
      color: cor,
    });

    if (em > 0) {
      tl.set(el, { autoAlpha: 0 }, 0);
      tl.set(el, { autoAlpha: 1 }, em);
    }

    tl.fromTo(el, { y: 110 }, { y: 0, duration: 0.2, ease: 'power4.out' }, em);
    tl.set(el, { autoAlpha: 0 }, em + TEMPO);

    return el;
  }

  PALAVRAS.forEach((palavras, i) => {
    const inicio = i * 4 * TEMPO;
    const { palavras: camada } = rodada(i, inicio, 4 * TEMPO);

    palavras.forEach((texto, j) => dizer(camada, texto, inicio + j * TEMPO));
    som('arrastar', inicio + TEMPO * 0.6, 0.5);

    som(
      i === 3 ? 'sucesso' : 'soltar',
      inicio + TEMPO * 3 - (i === 3 ? 0.18 : 0),
      i === 3 ? 0.7 : 0.9,
    );

    cenas.push(camada);
  });

  // A cor da faixa Ganhou sobe, segura a palavra e se abre sobre o primeiro quadro
  const inicioDaCor = TEMPO * 16;
  const volta = rodada(0, inicioDaCor + TEMPO, TEMPO * 3 + 0.2, true);

  volta.palavras.remove();

  const cor = criar(palco, { classe: 'camada', background: VERDE, zIndex: 20 });
  const vao = { sobe: 0, abre: 0 };

  // A abertura atravessa a emenda: termina nos primeiros quadros do vídeo
  const ABRE = DUR - 0.36;
  const DURACAO = 0.5;
  const curva = gsap.parseEase('power3.inOut');

  tl.to(vao, { sobe: 1, duration: 0.3, ease: 'expo.out' }, inicioDaCor - 0.02);

  aoQuadro((t) => {
    const agora = t < 1 ? t + DUR : t;
    const abre = curva(entre((agora - ABRE) / DURACAO));

    if (t < 1 || abre > 0) {
      cor.style.clipPath = `inset(0 0 ${abre * 100}% 0)`;
      cor.style.visibility = abre >= 1 ? 'hidden' : 'visible';
    } else {
      cor.style.clipPath = `inset(${(1 - vao.sobe) * 100}% 0 0 0)`;
      cor.style.visibility = vao.sobe > 0 ? 'visible' : 'hidden';
    }
  });

  ['Fechou', 'essa?', 'Tem', 'outra.'].forEach((texto, i) => {
    const el = dizer(cor, texto, inicioDaCor + i * TEMPO, '#0f1b33');

    el.style.top = '760px';
    el.style.fontSize = '272px';
  });

  som('sopro_curto', inicioDaCor - 0.1, 0.5);
  som('sopro_curto', ABRE, 0.5);

  return DUR;
}
