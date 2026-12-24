/**
 * @file Reel "Quando o cliente some": o palco é o campo de escrever mensagem. A primeira versão, a que
 * todo mundo manda, é apagada; a boa fica parada o bastante para ler. Cada balão enviado vira o fundo
 * da próxima cena, e o "digitando" do fim emenda no começo.
 */
const B = 0.75; // uma batida a 80 bpm
const ABRE = 8 * B;
const BLOCO = 10 * B;
const FIM = ABRE + BLOCO * 3;

export const config = {
  dur: FIM + 7 * B,
  trilha: {
    estilo: 'lofi_manha',
    bpm: 80,
    semente: 17,
    volume: 0.8,
    secoes: [
      { ate: 4 * B, energia: 0.45 },
      { ate: 6 * B, energia: 0.1 },
      { ate: ABRE + BLOCO, energia: 0.6 },
      { ate: FIM, energia: 0.75 },
      { ate: FIM + 7 * B, energia: 0.5 },
    ],
  },
};

const TINTA = '#0f1b33';
const NEVOA = '#f4f6fa';
const AZUL = '#2d5bff';

export const MENSAGENS = [
  {
    titulo: 'Retome do ponto|em que parou',
    curto: 'Do ponto em que parou',
    ruim: 'Oi, sumido!',
    boa: 'Oi, [nome]. Conseguiu ver o prazo com seu sócio? Se ajudar, eu explico para ele.',
    motivo: 'Lembra o combinado, sem cobrar.',
    fundo: NEVOA,
    letra: TINTA,
    balao: TINTA,
    tituloY: 270,
    campoY: 536,
  },
  {
    titulo: 'Leve algo|que ajude',
    curto: 'Com algo que ajude',
    ruim: 'Alguma novidade?',
    boa: 'Oi, [nome]. Separei a proposta em duas partes. A primeira já resolve [problema]. Quer ver?',
    fundo: TINTA,
    letra: '#ffffff',
    balao: AZUL,
    motivo: 'Dá um motivo para responder.',
    tituloY: 1230,
    campoY: 392,
  },
  {
    titulo: 'Dê uma|saída fácil',
    curto: 'Com uma saída fácil',
    ruim: 'Última chance!!',
    boa: 'Oi, [nome]. Imagino que agora não dê. Prefere que eu volte a falar em [mês]?',
    fundo: AZUL,
    letra: '#ffffff',
    balao: TINTA,
    motivo: '“Não” também é resposta.',
    tituloY: 270,
    campoY: 536,
  },
];

/** Marca os trechos a preencher, como [nome]. */
const comLacunas = (texto, cor) =>
  texto.replaceAll(
    /\[(.+?)\]/g,
    `<span style="background:${cor};border-radius:.28em;padding:0 .13em">$1</span>`,
  );

export function montar({ palco, tl, gsap, pecas, som, aoQuadro }) {
  const { criar, frase } = pecas;

  palco.style.background = NEVOA;

  /** Três pontos de "digitando", que respiram com o tempo. */
  const digitando = (pai, estilo) => {
    const balao = criar(pai, {
      classe: 'abs',
      width: 230,
      height: 128,
      borderRadius: '64px 64px 64px 18px',
      background: '#fff',
      ...estilo,
    });
    const pontos = [0, 1, 2].map((i) =>
      criar(balao, {
        classe: 'abs',
        left: 52 + i * 48,
        top: 49,
        width: 30,
        height: 30,
        borderRadius: '50%',
        background: '#8794ad',
      }),
    );

    aoQuadro((t) =>
      pontos.forEach((ponto, i) => {
        const onda = Math.max(0, Math.sin((t / B) * Math.PI * 2 - i * 0.9));

        ponto.style.transform = `translateY(${-18 * onda}px)`;
        ponto.style.background = onda > 0.4 ? TINTA : '#8794ad';
      }),
    );

    return balao;
  };

  // 1. A promessa de retorno e o silêncio
  const abre = criar(palco, { classe: 'camada' });
  const promessa = criar(abre, {
    classe: 'abs txt',
    html: 'Vou ver com<br>meu sócio e<br>te retorno.',
    left: 80,
    top: 420,
    width: 820,
    padding: '58px 64px 66px',
    borderRadius: '84px 84px 84px 22px',
    background: '#fff',
    color: TINTA,
    font: "600 122px/1.1 'Plus Jakarta Sans'",
    letterSpacing: '-0.035em',
    transformOrigin: '0 100%',
  });
  const espera = digitando(abre, { left: 80, top: 1000, transformOrigin: '0 100%' });

  tl.fromTo(
    promessa,
    { scale: 0.72, y: 60 },
    { scale: 1, y: 0, duration: 0.45, ease: 'back.out(1.5)' },
    0,
  );

  tl.set(espera, { scale: 0 }, 0);
  tl.to(espera, { scale: 1, duration: 0.3, ease: 'back.out(1.8)' }, 1.6 * B);
  tl.to(espera, { scale: 0, duration: 0.18, ease: 'power3.in' }, 3.75 * B);
  som('pop', 0.02, 0.5);
  som('pop', 1.6 * B, 0.35);

  // Os dias passam no lugar da resposta.
  const dias = criar(abre, {
    classe: 'abs',
    left: 66,
    top: 760,
    width: 900,
    font: "700 560px/1 'Plus Jakarta Sans'",
    letterSpacing: '-0.07em',
    color: AZUL,
    fontVariantNumeric: 'tabular-nums',
  });
  const legendaDias = criar(abre, {
    classe: 'abs txt titulo',
    left: 86,
    top: 1310,
    fontSize: 88,
    html: 'dias sem resposta',
  });

  tl.to(
    promessa,
    { scale: 0.46, y: -350, duration: 0.55, ease: 'expo.inOut', transformOrigin: '0 100%' },
    3.75 * B,
  );

  tl.set([dias, legendaDias], { autoAlpha: 0 }, 0);
  tl.set([dias, legendaDias], { autoAlpha: 1 }, 4 * B);
  tl.from(legendaDias, { x: -60, duration: 0.4, ease: 'expo.out' }, 4 * B);

  const VIRADAS = [0, 0.32, 0.62, 0.9, 1.16, 1.4, 1.62, 1.82, 2].map((v) => (4 + v) * B);

  aoQuadro((t) => {
    const passou = VIRADAS.filter((v) => t >= v - 0.001).length;
    const desde = passou ? t - VIRADAS[passou - 1] : 1;

    dias.textContent = Math.max(1, passou);
    legendaDias.textContent = passou > 1 ? 'dias sem resposta' : 'dia sem resposta';
    dias.style.transform = `translateY(${-46 * Math.max(0, 1 - desde / 0.12)}px)`;
  });

  VIRADAS.forEach((v, i) => som('batida_madeira', v, 0.3 + i * 0.03));

  // 2. Três mensagens: a apressada sai, a boa fica
  const cenas = MENSAGENS.map((m, i) => {
    const inicio = ABRE + i * BLOCO;
    const cena = criar(palco, { classe: 'camada', color: m.letra });

    // O balão da cena anterior cresce e vira este fundo.
    const origem = i ? MENSAGENS[i - 1].campoY + 370 : 1100;
    const fundo = criar(cena, { classe: 'camada', background: m.fundo });

    tl.set(cena, { autoAlpha: 0 }, 0);
    tl.set(cena, { autoAlpha: 1 }, inicio - 0.3);

    if (i) {
      tl.fromTo(
        fundo,
        { clipPath: `inset(${origem - 370}px 140px ${1920 - origem - 370}px 80px round 60px)` },
        { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: 0.5, ease: 'expo.inOut' },
        inicio - 0.3,
      );

      som('sopro_longo', inicio - 0.3, 0.45);
    }

    const numero = criar(cena, {
      classe: 'abs txt',
      html: String(i + 1),
      left: 80,
      top: m.tituloY + 6,
      width: 150,
      height: 176,
      borderRadius: 48,
      background: m.letra,
      color: m.fundo,
      font: "700 120px/168px 'Plus Jakarta Sans'",
      textAlign: 'center',
    });
    const titulo = frase(cena, m.titulo, {
      left: 268,
      top: m.tituloY,
      width: 680,
      fontSize: 88,
      janela: true,
      textWrap: 'nowrap',
    });

    tl.fromTo(
      numero,
      { scale: 0, rotation: -30 },
      { scale: 1, rotation: 0, duration: 0.45, ease: 'back.out(1.6)' },
      inicio,
    );

    tl.from(
      titulo.palavras,
      { yPercent: 115, duration: 0.5, stagger: 0.05, ease: 'expo.out' },
      inicio + 0.06,
    );

    // O campo de mensagem
    const campo = criar(cena, {
      classe: 'abs',
      left: 80,
      top: m.campoY,
      width: 860,
      height: 740,
      borderRadius: 64,
      background: '#fff',
      color: TINTA,
      boxShadow: i ? 'none' : '0 50px 90px -50px rgb(15 27 51 / 35%)',
    });

    if (i) {
      tl.set(campo, { autoAlpha: 0 }, 0);

      tl.fromTo(
        campo,
        { scale: 0.86, autoAlpha: 0 },
        { scale: 1, autoAlpha: 1, duration: 0.3, ease: 'back.out(1.4)' },
        inicio + 0.02,
      );
    }

    const enviar = criar(campo, {
      classe: 'abs',
      right: 36,
      bottom: 36,
      width: 116,
      height: 116,
      borderRadius: '50%',
      background: AZUL,
      display: 'grid',
      placeItems: 'center',
      html: '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V4M5 11l7-7 7 7"/></svg>',
    });
    const estiloDoTexto = {
      classe: 'abs txt',
      left: 60,
      top: 56,
      width: 750,
      font: "500 77px/1.26 'Inter'",
      letterSpacing: '-0.025em',
    };
    const ruim = criar(campo, {
      ...estiloDoTexto,
      html: m.ruim,
      font: "700 112px/1.1 'Plus Jakarta Sans'",
      letterSpacing: '-0.04em',
      whiteSpace: 'nowrap',
      top: 70,
    });

    // Cabe em uma linha dentro do cartão, seja qual for a frase.
    ruim.style.fontSize = `${Math.min(112, (112 * 716) / ruim.scrollWidth)}px`;

    const boa = criar(campo, { ...estiloDoTexto, html: comLacunas(m.boa, '#d6e0ff') });
    const cursor = criar(campo, {
      classe: 'abs',
      width: 6,
      height: 88,
      borderRadius: 3,
      background: AZUL,
      left: 0,
      top: 0,
    });
    const letrasRuins = pecas.letras(ruim);
    const palavrasBoas = [];

    // Separa a boa em palavras, sem perder as lacunas coloridas.
    for (const no of [...boa.childNodes]) {
      if (no.nodeType === 1) {
        palavrasBoas.push(no);
        continue;
      }

      const partes = no.textContent.split(/(\s+)/).filter(Boolean);
      const nos = partes.map((parte) => {
        if (!parte.trim()) {
          return document.createTextNode(' ');
        }

        const s = document.createElement('span');

        s.textContent = parte;
        palavrasBoas.push(s);

        return s;
      });

      no.replaceWith(...nos);
    }

    const ponta = (el) => ({
      x: 60 + el.offsetLeft + el.offsetWidth + 6,
      y: el.parentElement.offsetTop + el.offsetTop + (el.offsetHeight - 88) / 2,
    });
    const paradas = [{ t: 0, x: 60, y: 60 }];
    const escreve = inicio + 0.1;
    const apaga = inicio + 2 * B;
    const volta = apaga + 0.42;

    letrasRuins.forEach((letra, k) => {
      const entra = escreve + (k / letrasRuins.length) * 0.55;
      const sai = apaga + ((letrasRuins.length - k) / letrasRuins.length) * 0.3;

      tl.set(letra, { autoAlpha: 0 }, 0);
      tl.set(letra, { autoAlpha: 1 }, entra);
      tl.set(letra, { autoAlpha: 0 }, sai);
      paradas.push({ t: entra, ...ponta(letra) });

      paradas.push({
        t: sai,
        ...(k ? ponta(letrasRuins[k - 1]) : { x: 60, y: 60 }),
      });

      if (k % 2 === 0) {
        som('tecla', entra, 0.25);
      }

      if (k % 3 === 0) {
        som('tecla', sai, 0.32);
      }
    });

    tl.to(ruim, { x: 12, duration: 0.05, yoyo: true, repeat: 3, ease: 'sine.inOut' }, apaga - 0.26);

    palavrasBoas.forEach((p, k) => {
      const entra = volta + k * 0.075;

      tl.set(p, { autoAlpha: 0 }, 0);
      tl.set(p, { autoAlpha: 1 }, entra);
      paradas.push({ t: entra, ...ponta(p) });

      som('tecla', entra, 0.22);
    });

    paradas.sort((a, b) => a.t - b.t);

    const acabou = volta + palavrasBoas.length * 0.075;

    aoQuadro((t) => {
      const onde = paradas.findLast((p) => t >= p.t - 0.001) ?? paradas[0];
      const pisca = t > acabou + 0.3 && Math.floor((t - acabou) / (B / 2)) % 2 === 1;

      cursor.style.transform = `translate(${onde.x}px, ${onde.y}px)`;
      cursor.style.opacity = pisca ? 0 : 1;
    });

    // Enquanto a mensagem fica para leitura: o que preencher e por que funciona.
    const lacunas = boa.querySelectorAll('[style*="background"]');

    lacunas.forEach((lacuna, k) => {
      lacuna.style.display = 'inline-block';
      lacuna.style.lineHeight = '1.14';

      tl.to(
        lacuna,
        {
          background: AZUL,
          color: '#fff',
          duration: 0.16,
          yoyo: true,
          repeat: 3,
          repeatDelay: 0.2,
        },
        inicio + (5 + k) * B,
      );
    });

    const motivo = frase(cena, m.motivo, {
      left: 80,
      top: i === 1 ? 250 : 1330,
      width: 860,
      fontSize: 57,
      classe: 'titulo',
      janela: true,
      textWrap: 'nowrap',
    });

    tl.from(
      motivo.palavras,
      { yPercent: 115, duration: 0.45, stagger: 0.05, ease: 'expo.out' },
      inicio + 5 * B,
    );

    som('sopro_curto', inicio + 5 * B, 0.3);

    // Envio: o botão afunda e o campo vira balão.
    const manda = inicio + BLOCO - 0.62;

    tl.fromTo(enviar, { background: '#c3ccdc' }, { background: AZUL, duration: 0.2 }, volta);

    tl.to(
      enviar,
      { scale: 0.82, duration: 0.1, yoyo: true, repeat: 1, ease: 'power2.inOut' },
      manda,
    );

    tl.to(campo, { background: m.balao, color: '#fff', duration: 0.16 }, manda + 0.18);
    tl.to([cursor, enviar], { autoAlpha: 0, duration: 0.1 }, manda + 0.2);

    tl.to(lacunas, { background: 'rgb(255 255 255 / 22%)', duration: 0.12 }, manda + 0.18);

    som('toque', manda, 0.5);
    som('soltar', manda + 0.18, 0.5);

    return { cena, campo };
  });

  // A abertura sai de cena com a primeira mensagem empurrando.
  tl.to(abre, { yPercent: -100, duration: 0.5, ease: 'expo.inOut' }, ABRE - 0.3);
  tl.from(cenas[0].cena, { yPercent: 100, duration: 0.5, ease: 'expo.inOut' }, ABRE - 0.3);
  tl.set(abre, { autoAlpha: 0 }, ABRE + 0.4);
  som('sopro_curto', ABRE - 0.25, 0.5);

  // 3. As três juntas, para salvar
  const final = criar(palco, { classe: 'camada', background: NEVOA });

  tl.set(final, { autoAlpha: 0 }, 0);
  tl.set(final, { autoAlpha: 1 }, FIM - 0.3);

  tl.fromTo(
    final,
    { clipPath: 'inset(536px 140px 644px 80px round 60px)' },
    { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: 0.5, ease: 'expo.inOut' },
    FIM - 0.3,
  );

  som('sopro_longo', FIM - 0.3, 0.45);

  const chamada = frase(final, 'Salve para quando|o cliente *sumir.*', {
    left: 80,
    top: 236,
    width: 860,
    fontSize: 92,
    janela: true,
  });

  tl.from(
    chamada.palavras,
    { yPercent: 115, duration: 0.5, stagger: 0.05, ease: 'expo.out' },
    FIM + 0.05,
  );

  MENSAGENS.forEach((m, i) => {
    const grupo = criar(final, {
      classe: 'abs',
      left: 80,
      top: 484 + i * 300,
      width: 860,
      transformOrigin: '100% 100%',
    });

    criar(grupo, {
      classe: 'txt',
      html: `<b style="color:${AZUL};font-weight:700">${i + 1}</b>&ensp;${m.curto}`,
      font: "600 38px/1.2 'Plus Jakarta Sans'",
      letterSpacing: '-0.02em',
      marginBottom: 12,
    });

    criar(grupo, {
      classe: 'txt',
      html: comLacunas(m.boa, 'rgb(125 155 255 / 38%)'),
      padding: '26px 36px 30px',
      borderRadius: '44px 44px 14px 44px',
      background: TINTA,
      color: '#fff',
      font: "500 43px/1.28 'Inter'",
      letterSpacing: '-0.02em',
      textWrap: 'balance',
    });

    tl.fromTo(
      grupo,
      { scale: 0.7, autoAlpha: 0, y: 50 },
      { scale: 1, autoAlpha: 1, y: 0, duration: 0.42, ease: 'back.out(1.3)' },
      FIM + (i + 1) * (B / 2),
    );

    som('pop', FIM + (i + 1) * (B / 2), 0.4);
  });

  // E alguém volta a digitar: o fim emenda no começo.
  const volta = digitando(final, { left: 80, top: 1392, transformOrigin: '0 100%' });

  tl.set(volta, { scale: 0 }, 0);
  tl.to(volta, { scale: 0.86, duration: 0.3, ease: 'back.out(1.8)' }, FIM + 5 * B);
  som('pop', FIM + 5 * B, 0.4);
  gsap.set(final, { zIndex: 5 });

  return config.dur;
}
