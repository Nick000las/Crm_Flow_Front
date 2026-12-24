/**
 * @file Reel "Planilha entra": as 14 colunas de uma planilha ocupam a tela como tiras. As que ninguém
 * usa caem na palavra em que são citadas; as seis que sobram deitam, viram linhas e se ligam aos
 * campos na importação de verdade.
 */
export const config = {
  dur: 33,
  tomadas: ['e4-mapear', 'e4-revisar', 'e4-importados'],
  trilha: {
    estilo: 'pop_solar',
    bpm: 112,
    semente: 19,
    volume: 0.6,
    secoes: [
      { ate: 3, energia: 0.35 },
      { ate: 8, energia: 0.55 },
      { ate: 26, energia: 0.75 },
      { ate: 33, energia: 0.9 },
    ],
  },
  narracao: [
    { id: 'tinha', texto: 'Minha planilha tinha 14 colunas.', voz: 'pf_dora', velocidade: 1.04 },
    {
      id: 'lixo',
      texto:
        'Telefone dois. Fax. Obs. Obs dois. Status. Status novo. Cor. E uma chamada: não usar.',
      voz: 'pf_dora',
      velocidade: 1.05,
    },
    { id: 'seis', texto: 'Fiquei com seis.', voz: 'pf_dora', velocidade: 0.98 },
    {
      id: 'liga',
      texto:
        'No Matiz, você envia a planilha e diz o que é cada coluna. O que não serve fica de fora.',
      voz: 'pf_dora',
      velocidade: 1.04,
    },
    {
      id: 'confere',
      texto: 'Antes de importar, ele mostra o que está errado, linha por linha.',
      voz: 'pf_dora',
      velocidade: 1.04,
    },
    { id: 'entra', texto: 'Você confirma, e a base entra.', voz: 'pf_dora', velocidade: 1.02 },
    {
      id: 'fim',
      texto: 'E a sua? Quantas colunas você usa de verdade?',
      voz: 'pf_dora',
      velocidade: 1,
    },
  ],
};

/** `fala`: posição da palavra que derruba a coluna. */
export const COLUNAS = [
  { nome: 'Nome' },
  { nome: 'Telefone 2', fala: 0 },
  { nome: 'Empresa' },
  { nome: 'Fax', fala: 2 },
  { nome: 'Obs', fala: 3 },
  { nome: 'Telefone' },
  { nome: 'Status', fala: 6 },
  { nome: 'E-mail' },
  { nome: 'Obs 2', fala: 4 },
  { nome: 'Cidade' },
  { nome: 'Status novo', fala: 7 },
  { nome: 'Cor', fala: 9 },
  { nome: 'Origem' },
  { nome: 'NÃO USAR', fala: 13 },
];

const VERDE = '#3fae5a';
const TINTA = '#0f1b33';
const PASSO = 1080 / COLUNAS.length;

export function montar({ palco, tl, pecas, som, falar, falas, vozes }) {
  const { criar, frase, sorteio } = pecas;
  const sorte = sorteio(19);

  palco.style.background = '#fff';

  const fimTinha = falar('tinha', 0.3);
  const emLixo = fimTinha + 0.35;
  const fimLixo = falar('lixo', emLixo);
  const emSeis = fimLixo + 0.55;
  const fimSeis = falar('seis', emSeis);
  const emLiga = fimSeis + 0.7;
  const fimLiga = falar('liga', emLiga);
  const emConfere = fimLiga + 0.55;
  const fimConfere = falar('confere', emConfere);
  const emEntra = fimConfere + 0.5;
  const fimEntra = falar('entra', emEntra);
  const emFim = fimEntra + 2.6;
  const fimFala = falar('fim', emFim);
  const dur = Math.ceil((fimFala + 1.6) * 30) / 30;
  const palavra = (id, i) =>
    falas.find((fala) => fala.id === id).t +
    vozes[id].palavras[Math.min(i, vozes[id].palavras.length - 1)].ini;

  // 1. Quatorze tiras lado a lado
  const folha = criar(palco, { classe: 'camada', overflow: 'hidden', zIndex: 1 });
  const tiras = COLUNAS.map(({ nome, fala }, i) => {
    const el = criar(folha, {
      classe: 'abs',
      left: i * PASSO,
      top: 0,
      width: PASSO,
      height: 1920,
      background: '#fff',
      borderRight: '2px solid #cfd7e6',
      overflow: 'hidden',
      transformOrigin: '50% 0%',
    });

    criar(el, {
      classe: 'abs',
      left: 0,
      top: 620,
      width: 600,
      height: 1300,
      background: 'repeating-linear-gradient(to bottom, #cfd7e6 0 2px, transparent 2px 74px)',
    });

    for (let linha = 0; linha < 17; linha += 1) {
      if (sorte() > (fala === undefined ? 0.06 : 0.66)) {
        criar(el, {
          classe: 'abs celula',
          left: 14,
          top: 620 + linha * 74 + 28,
          width: 24 + sorte() * 30,
          height: 18,
          borderRadius: 9,
          background: '#aab6cb',
        });
      }
    }

    criar(el, {
      classe: 'abs',
      left: 0,
      top: 0,
      width: 600,
      height: 622,
      background: fala === undefined ? '#e7f5ea' : '#eef1f7',
    });

    criar(el, {
      classe: 'abs nome',
      html: nome,
      left: PASSO / 2,
      top: 600,
      whiteSpace: 'nowrap',
      transformOrigin: '0 0',
      transform: 'rotate(-90deg) translateY(-50%)',
      font: "600 58px/1 'Plus Jakarta Sans'",
      letterSpacing: '-0.03em',
      color: TINTA,
    });

    return el;
  });

  tl.fromTo(
    tiras,
    { yPercent: (i) => (i % 2 ? 26 : -26) },
    { yPercent: 0, duration: 0.7, stagger: 0.025, ease: 'expo.out' },
    0,
  );

  som('papel', 0.05, 0.5);

  const placa = (conteudo, entra, sai, corpo = 126) => {
    const el = criar(palco, {
      classe: 'abs',
      left: 0,
      top: 960,
      width: 1080,
      height: 420,
      background: TINTA,
      zIndex: 5,
    });
    const { palavras } = frase(el, conteudo, {
      left: 70,
      top: corpo > 140 ? 108 : 66,
      width: 960,
      fontSize: corpo,
      color: '#fff',
      janela: true,
      '--destaque': '#7fd393',
    });

    tl.fromTo(
      el,
      { clipPath: 'inset(0 0 100% 0)' },
      { clipPath: 'inset(0 0 0% 0)', duration: 0.4, ease: 'expo.out' },
      entra,
    );

    tl.from(
      palavras,
      { yPercent: 115, duration: 0.5, stagger: 0.06, ease: 'expo.out' },
      entra + 0.05,
    );

    tl.to(el, { clipPath: 'inset(100% 0 0% 0)', duration: 0.35, ease: 'expo.in' }, sai);
  };

  placa('Minha planilha|tinha *14 colunas.*', 0, emLixo - 0.3);

  // 2. Cada nome dito derruba a coluna
  COLUNAS.forEach(({ fala }, i) => {
    if (fala === undefined) {
      return;
    }

    const t = palavra('lixo', fala);

    tl.set(tiras[i], { zIndex: 3 }, t);
    tl.to(tiras[i], { background: '#ffe3e0', duration: 0.08 }, t);

    tl.to(
      tiras[i],
      { rotation: (sorte() - 0.5) * 16, duration: 0.3, ease: 'power2.out' },
      t + 0.12,
    );

    tl.to(tiras[i], { y: 2300, duration: 0.6, ease: 'power3.in' }, t + 0.25);
    tl.set(tiras[i], { autoAlpha: 0 }, t + 0.9);
    som('papel', t + 0.15, 0.4, (i / 7 - 1) * 0.6);
  });

  // 3. As seis que ficam ocupam o espaço e deitam em linhas
  const ficam = tiras.filter((_, i) => COLUNAS[i].fala === undefined);

  ficam.forEach((tira, i) => {
    tl.to(tira, { left: i * 180, width: 180, duration: 0.6, ease: 'expo.inOut' }, emSeis - 0.35);

    const nome = tira.querySelector('.nome');

    tl.to(nome, { left: 90, fontSize: 92, duration: 0.6, ease: 'expo.inOut' }, emSeis - 0.35);
  });

  som('sopro_curto', emSeis - 0.3, 0.45);
  placa('Fiquei com *6.*', emSeis - 0.05, emLiga - 0.45, 150);

  // 4. A tela real: cada coluna, um campo
  const mesa = criar(palco, { classe: 'camada', background: '#f4f6fa', zIndex: 4 });

  tl.fromTo(
    mesa,
    { clipPath: 'inset(0 100% 0 0)' },
    { clipPath: 'inset(0 0% 0 0)', duration: 0.7, ease: 'expo.inOut' },
    emLiga - 0.5,
  );

  som('sopro_longo', emLiga - 0.45, 0.4);

  const mapear = pecas.tela(mesa, 'e4-mapear', {
    moldura: 'solta',
    largura: 1080,
    altura: 1240,
    x: 0,
    y: 0,
    foco: 'topo',
  });

  mapear.tocar(emLiga + 0.2, { de: 'inicio', ate: 'fim', velocidade: 1.15 });

  const revisar = pecas.tela(mesa, 'e4-revisar', {
    moldura: 'solta',
    largura: 1080,
    altura: 1240,
    x: 0,
    y: 0,
    z: 2,
    foco: 'resumo',
  });

  tl.fromTo(revisar.el, { x: 1100 }, { x: 0, duration: 0.6, ease: 'expo.inOut' }, emConfere - 0.3);

  som('sopro_curto', emConfere - 0.2, 0.4);
  revisar.camera(emConfere + 1.3, 1, 'erros', { folga: 1.1 });

  const importados = pecas.tela(mesa, 'e4-importados', {
    moldura: 'solta',
    largura: 1080,
    altura: 1240,
    x: 0,
    y: 0,
    z: 3,
    foco: 'inicio',
  });

  tl.fromTo(importados.el, { y: 1960 }, { y: 0, duration: 0.7, ease: 'expo.inOut' }, emEntra + 0.3);

  const fimImporta = importados.tocar(emEntra + 0.9, { de: 'inicio', ate: 'fim', velocidade: 1.2 });

  som('sucesso', fimImporta - 0.85, 0.45);

  // 5. A pergunta volta para quem assiste
  const pergunta = criar(palco, { classe: 'camada', background: VERDE, zIndex: 8 });

  tl.fromTo(
    pergunta,
    { clipPath: 'inset(100% 0 0 0)' },
    { clipPath: 'inset(0% 0 0 0)', duration: 0.6, ease: 'expo.inOut' },
    emFim - 0.4,
  );

  const final = frase(pergunta, 'Quantas colunas|você usa|de verdade?', {
    left: 80,
    top: 420,
    width: 940,
    fontSize: 118,
    janela: true,
  });

  tl.from(
    final.palavras,
    { yPercent: 115, duration: 0.6, stagger: 0.08, ease: 'expo.out' },
    emFim + 0.1,
  );

  const convite = criar(pergunta, {
    classe: 'abs txt',
    html: 'Conte nos comentários.',
    left: 80,
    top: 880,
    font: "600 60px/1.3 'Plus Jakarta Sans'",
    letterSpacing: '-0.02em',
  });

  tl.from(convite, { autoAlpha: 0, x: -40, duration: 0.5, ease: 'power3.out' }, fimFala - 0.5);

  // Legenda em faixa, na base da tela real
  const legendas = {
    lixo: 'Telefone dois.|Fax.|Obs.|Obs dois.|Status.|Status novo.|Cor.|E uma chamada:|“não usar”.',
    liga: 'No Matiz, você envia|a planilha e diz|o que é cada coluna.|O que não serve|fica de fora.',
    confere: 'Antes de importar,|ele mostra o que está errado,|linha por linha.',
    entra: 'Você confirma,|e a base entra.',
  };

  for (const { id, t } of falas) {
    const { palavras } = vozes[id];
    let conta = 0;

    for (const bloco of (legendas[id] ?? '').split('|').filter(Boolean)) {
      const quantas = bloco.split(' ').length;
      const seguinte = palavras[conta + quantas];
      const el = criar(palco, {
        classe: 'abs txt',
        html: bloco,
        left: 70,
        top: 1318,
        zIndex: 7,
        padding: '18px 30px 20px',
        borderRadius: 18,
        background: TINTA,
        color: '#fff',
        font: "600 60px/1.2 'Plus Jakarta Sans'",
        letterSpacing: '-0.02em',
      });

      tl.set(el, { autoAlpha: 0 }, 0);
      tl.set(el, { autoAlpha: 1 }, t + palavras[conta].ini - 0.03);
      conta += quantas;

      tl.set(
        el,
        { autoAlpha: 0 },
        seguinte ? t + seguinte.ini - 0.03 : t + palavras[conta - 1].fim + 0.3,
      );
    }
  }

  return dur;
}
