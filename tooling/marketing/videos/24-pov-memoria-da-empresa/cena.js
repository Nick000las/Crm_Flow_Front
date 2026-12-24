/**
 * @file Reel "POV: a memória da empresa é você". Cada combinado entra como uma linha, enrola em volta
 * do ponto (a cabeça de quem lembra de tudo) e a órbita lota até travar. Anotadas, as linhas se
 * desenrolam, viram o histórico de verdade e o ponto fica em paz.
 */
export const config = {
  dur: 24,
  tomadas: ['e4-memoria'],
  trilha: {
    estilo: 'tensao_leve',
    bpm: 100,
    semente: 24,
    volume: 0.8,
    secoes: [
      { ate: 3, energia: 0.25 },
      { ate: 7.2, energia: 0.5 },
      { ate: 12.6, energia: 0.95 },
      { ate: 14.4, energia: 0, corte: true },
      { ate: 20.4, energia: 0.4 },
      { ate: 24, energia: 0.2 },
    ],
  },
};

const CENTRO = { x: 540, y: 960 };
const LINHAS = [
  { texto: 'Edson só atende à tarde', entra: 3, enrola: 4.5, raio: 172 },
  { texto: 'Marina pediu 40 cadeiras', entra: 4.8, enrola: 6, raio: 250 },
  { texto: 'cobrar o César na quinta', entra: 6.15, enrola: 7.2, raio: 328 },
];

export const RESTO = [
  'a Aline prefere e-mail',
  'o frete do Igor é por nossa conta',
  'Patrícia volta em fevereiro',
  'quem indicou a Simone?',
  'mandar a versão 3, não a 2',
  'o Thiago mudou de cargo',
  'a entrega é pela rua de trás',
  'ligar para a Beatriz antes das 10h',
  'o Paulo já comprou bancada',
  'a Vanessa pediu amostra',
  'combinei 12 dias de prazo',
  'o Fábio decide com a sócia',
  'o Rodrigo quer nota separada',
  'a Mônica viaja dia 12',
  'não ligar no horário do almoço',
  'o César ficou de responder',
  'a Tatiane tem três filiais',
  'o Gustavo assina, a Lu aprova',
  'faltou o CNPJ da filial',
  'a amostra foi na cor errada',
  'o Douglas quer ver ao vivo',
  'a Carolina pede sempre em janeiro',
  'prometi retorno ao André',
  'a Juliana trocou de telefone',
  'o Leandro comprou em março',
  'a senha do portão é com o zelador',
  'a Larissa muda de sala em maio',
  'o Wagner só paga dia 20',
];

/** Linha de texto que vai de reta (k = 0) a anel fechado (k = 1) em volta do ponto. */
function medir(pincel, texto) {
  pincel.font = "600 100px 'Plus Jakarta Sans'";

  return [...texto].map((letra, i) => ({
    letra,
    meio: (pincel.measureText(texto.slice(0, i)).width + pincel.measureText(letra).width / 2) / 100,
  }));
}

export function montar({ palco, tl, gsap, pecas, som, aoQuadro }) {
  const { criar, frase, sorteio } = pecas;
  const sorte = sorteio(24);
  const tela = criar(palco, { tag: 'canvas', classe: 'abs', left: 0, top: 0 });

  Object.assign(tela, { width: 1080, height: 1920 });

  const pincel = tela.getContext('2d');
  const linhas = [];
  const nova = (texto, dados) => {
    const letras = medir(pincel, texto);
    const largura = pincel.measureText(texto).width / 100;
    const linha = {
      letras,
      largura,
      corpo: 46,
      curva: 0,
      giro: 0,
      some: 1,
      y: 0,
      fase: 0,
      longe: 0,
      ...dados,
    };

    linhas.push(linha);

    return linha;
  };
  const mundo = { volta: 0, treme: 0, recuo: 0 };

  // Órbita: três combinados legíveis e depois a enxurrada
  LINHAS.forEach(({ texto, entra, enrola, raio }) => {
    const linha = nova(texto, { raio, corpo: 72, some: 0, y: 60, sentido: raio === 250 ? -1 : 1 });

    tl.to(linha, { some: 1, duration: 0.2 }, entra);
    tl.to(linha, { y: 0, duration: 0.55, ease: 'expo.out' }, entra);
    tl.to(linha, { corpo: 46, curva: 1, duration: 0.75, ease: 'power3.inOut' }, enrola);
    som('sopro_curto', entra, 0.4);
    som('arrastar', enrola, 0.3);
  });

  const aneis = Array.from({ length: 12 }, (_, i) => 328 + i * 74);
  let proxima = 0;
  let instante = 7.5;

  aneis.forEach((raio, i) => {
    const volta = 2 * Math.PI * raio;
    const quantas = i === 0 ? 1 : Math.max(2, Math.floor(volta / 700));

    for (let j = 0; j < quantas; j += 1) {
      const fase = i === 0 ? Math.PI : (j / quantas) * Math.PI * 2 + i * 0.7;
      const linha = nova(RESTO[proxima % RESTO.length], {
        raio,
        fase,
        curva: 1,
        some: 0,
        longe: 420,
        sentido: i % 2 ? -1 : 1,
      });

      proxima += 1;
      tl.to(linha, { some: 1, duration: 0.15 }, instante);
      tl.to(linha, { longe: 0, duration: 0.6, ease: 'expo.out' }, instante);

      if (j === 0) {
        som('pop', instante, 0.25 + i * 0.02, i % 2 ? -0.4 : 0.4);
      }

      instante += i < 3 ? 0.15 : 0.6 / quantas / 2;
    }
  });

  // A órbita acelera e trava de repente
  tl.to(mundo, { volta: 0.9, duration: 3.6, ease: 'sine.in' }, 4.5);
  tl.to(mundo, { volta: 3.3, duration: 4.5, ease: 'power1.in' }, 8.1);
  tl.to(mundo, { treme: 1, duration: 2.4, ease: 'power2.in' }, 10.2);
  tl.set(mundo, { treme: 0 }, 12.6);

  aoQuadro((t) => {
    pincel.clearRect(0, 0, 1080, 1920);
    pincel.textAlign = 'center';
    pincel.textBaseline = 'middle';

    for (const linha of linhas) {
      if (linha.some <= 0.01) {
        continue;
      }

      const { corpo, curva, raio, sentido } = linha;
      const longe = raio + linha.longe + mundo.recuo;
      const tremor = mundo.treme * 5;
      const cx = CENTRO.x + Math.sin(t * 61 + raio) * tremor;
      const cy = CENTRO.y + Math.cos(t * 53 + raio) * tremor;
      const base = linha.fase + mundo.volta * sentido * curva * (460 / (raio + 200));

      pincel.font = `600 ${corpo}px 'Plus Jakarta Sans'`;
      pincel.globalAlpha = linha.some;
      pincel.fillStyle = linha.cor ?? '#0f1b33';

      for (const { letra, meio } of linha.letras) {
        const u = (meio - linha.largura / 2) * corpo;
        let x = u;
        let y = -longe;
        let angulo = 0;

        if (curva > 0.001) {
          const r = longe / curva;

          angulo = u / r;
          x = Math.sin(angulo) * r;
          y = -longe + r - Math.cos(angulo) * r;
        }

        const c = Math.cos(base);
        const s = Math.sin(base);
        const px = cx + x * c - y * s;
        const py = cy + x * s + y * c + linha.y;

        if (px < -60 || px > 1140 || py < -60 || py > 1980) {
          continue;
        }

        const giro = angulo + base;

        pincel.setTransform(
          Math.cos(giro),
          Math.sin(giro),
          -Math.sin(giro),
          Math.cos(giro),
          px,
          py,
        );

        pincel.fillText(letra, 0, 0);
      }

      pincel.setTransform(1, 0, 0, 1, 0, 0);
    }

    pincel.globalAlpha = 1;
  });

  // O ponto: a cabeça de quem lembra de tudo
  const ponto = criar(palco, {
    classe: 'abs',
    left: CENTRO.x - 75,
    top: CENTRO.y - 75,
    width: 150,
    height: 150,
    borderRadius: 75,
    background: '#f2665c',
    zIndex: 5,
  });
  const piscar = (t, vezes = 1) =>
    tl.to(
      ponto,
      { scaleY: 0.08, duration: 0.07, yoyo: true, repeat: vezes * 2 - 1, ease: 'power2.inOut' },
      t,
    );

  tl.set(ponto, { scale: 1.5 }, 0);
  piscar(0.9);
  piscar(2.1, 2);
  tl.to(ponto, { scale: 1, duration: 0.6, ease: 'expo.inOut' }, 2.7);
  piscar(5.4);
  tl.to(ponto, { scale: 0.62, duration: 4.4, ease: 'none' }, 8.1);

  tl.to(ponto, { y: -10, duration: 0.06, repeat: 39, yoyo: true, ease: 'sine.inOut' }, 10.2);

  tl.set(ponto, { y: 0 }, 12.6);

  const abre = frase(palco, 'POV: a memória|da empresa|é *você.*', {
    left: 80,
    top: 262,
    width: 940,
    fontSize: 118,
    janela: true,
    zIndex: 4,
    '--destaque': '#0f1b33',
  });

  tl.from(
    abre.palavras.slice(1),
    { yPercent: 115, duration: 0.5, stagger: 0.09, ease: 'expo.out' },
    0,
  );

  tl.to(abre.palavras, { yPercent: -150, duration: 0.35, stagger: 0.03, ease: 'power3.in' }, 2.55);

  // A pergunta que trava tudo
  const pergunta = criar(palco, {
    classe: 'abs',
    left: 0,
    top: 300,
    width: 1080,
    height: 400,
    background: '#0f1b33',
    zIndex: 6,
  });
  const duvida = frase(pergunta, 'Quanto era mesmo|o desconto|da Renata?', {
    left: 80,
    top: 42,
    width: 940,
    fontSize: 94,
    color: '#fff',
    janela: true,
  });

  tl.fromTo(
    pergunta,
    { clipPath: 'inset(0 100% 0 0)' },
    { clipPath: 'inset(0 0% 0 0)', duration: 0.35, ease: 'expo.out' },
    10.2,
  );

  tl.from(
    duvida.palavras,
    { yPercent: 115, duration: 0.45, stagger: 0.05, ease: 'expo.out' },
    10.3,
  );

  som('impacto_macio', 10.2, 0.6);
  som('subida', 11.1, 0.35);

  const chute = frase(palco, 'Cinco por cento?|Oito?', {
    left: 80,
    top: 1200,
    width: 920,
    fontSize: 104,
    textAlign: 'center',
    zIndex: 6,
  });
  const veu = criar(palco, { classe: 'camada', background: '#f4f6fa', zIndex: 3 });

  tl.set([veu, ...chute.palavras], { autoAlpha: 0 }, 0);
  tl.to(veu, { autoAlpha: 0.86, duration: 0.12 }, 12.6);
  tl.to(ponto, { scale: 1, duration: 0.3, ease: 'expo.out' }, 12.6);
  piscar(12.95, 2);
  tl.set(chute.palavras.slice(0, 3), { autoAlpha: 1 }, 13.05);
  tl.set(chute.palavras.slice(3), { autoAlpha: 1 }, 13.8);
  som('toque', 13.05, 0.4);
  som('toque', 13.8, 0.4);

  // As linhas se desenrolam em fila
  tl.set([chute.el, pergunta], { autoAlpha: 0 }, 14.4);
  tl.to(veu, { autoAlpha: 0, duration: 0.15 }, 14.4);

  const fila = linhas.slice(0, 12);

  linhas
    .slice(12)
    .forEach((linha) =>
      tl.to(linha, { some: 0, longe: 500 + sorte() * 300, duration: 0.5, ease: 'power2.in' }, 14.4),
    );

  fila.forEach((linha, i) => {
    const alvo = 640 + i * 88;
    const volta = Math.round(linha.fase / (Math.PI * 2)) * Math.PI * 2;

    tl.to(
      linha,
      {
        curva: 0,
        fase: volta,
        corpo: 56,
        longe: 0,
        y: alvo - CENTRO.y + linha.raio,
        duration: 0.9,
        ease: 'expo.inOut',
      },
      14.4 + i * 0.03,
    );
  });

  som('sopro_longo', 14.45, 0.55);
  fila.slice(0, 6).forEach((_, i) => som('soltar', 15.1 + i * 0.06, 0.25));

  tl.to(ponto, { x: -375, y: -590, scale: 0.42, duration: 0.8, ease: 'expo.inOut' }, 14.4);

  const anote = frase(palco, 'Anote uma vez.|A ficha lembra.', {
    left: 230,
    top: 285,
    width: 790,
    fontSize: 92,
    janela: true,
    zIndex: 4,
  });

  tl.from(anote.palavras, { yPercent: 115, duration: 0.55, stagger: 0.06, ease: 'expo.out' }, 15.1);

  // Histórico real, no lugar da fila
  const ficha = pecas.tela(palco, 'e4-memoria', {
    moldura: 'solta',
    largura: 960,
    altura: 1040,
    x: 60,
    y: 560,
    z: 4,
    foco: 'historico',
    cursor: false,
  });

  tl.fromTo(
    ficha.el,
    { clipPath: 'inset(0 0 100% 0)' },
    { clipPath: 'inset(0 0 0% 0)', duration: 0.7, ease: 'expo.inOut' },
    15.9,
  );

  tl.to(fila, { some: 0, duration: 0.25, stagger: 0.03 }, 15.95);
  ficha.camera(17, 1.1, 'perto', { folga: 1 });

  const marcaTexto = ficha.contorno('desconto', {
    cor: '#f2665c',
    folga: 5,
    raio: 8,
    espessura: 2.5,
  });

  tl.fromTo(marcaTexto, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 18);
  som('sopro_curto', 15.9, 0.4);
  som('plim', 18, 0.45);

  // Em paz
  tl.to(ficha.el, { y: 1500, duration: 0.6, ease: 'expo.in' }, 19.8);
  tl.to(anote.palavras, { yPercent: -150, duration: 0.35, stagger: 0.03, ease: 'power3.in' }, 19.8);
  tl.to(ponto, { x: 0, y: 0, scale: 1.5, duration: 0.9, ease: 'expo.inOut' }, 20.1);

  const fim = frase(palco, 'Pode esquecer.', {
    left: 60,
    top: 520,
    width: 960,
    fontSize: 128,
    textAlign: 'center',
    janela: true,
  });

  tl.from(fim.palavras, { yPercent: 115, duration: 0.7, stagger: 0.12, ease: 'expo.out' }, 20.7);
  tl.to(ponto, { scaleY: 0.12, duration: 0.5, ease: 'power2.inOut' }, 21.9);
  som('plim', 20.95, 0.35);

  const assina = criar(palco, {
    classe: 'abs',
    left: 0,
    width: 1080,
    top: 1290,
    textAlign: 'center',
    html: pecas.logotipo({ altura: 92, ponto: '#f2665c' }),
  });

  tl.from(assina, { autoAlpha: 0, y: 30, duration: 0.6, ease: 'power3.out' }, 21.9);
  gsap.set(tela, { zIndex: 1 });

  return config.dur;
}
