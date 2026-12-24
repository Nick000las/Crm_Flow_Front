/**
 * @file Reel "Quem vê o quê": um jogo de achar a diferença entre a mesma ficha no perfil do dono e no
 * da vendedora. A faixa âmbar que separa as duas telas conduz o vídeo e abre espaço para a resposta.
 */
const VOZ = { voz: 'pm_santa', velocidade: 1 };

export const config = {
  dur: 27,
  tomadas: ['e5-28-marcos', 'e5-28-camila', 'e5-28-permissao'],
  trilha: {
    estilo: 'marimba_curiosa',
    semente: 28,
    volume: 0.55,
    secoes: [
      { ate: 7, energia: 0.4 },
      { ate: 11, energia: 0.6 },
      { ate: 27, energia: 0.8 },
    ],
  },
  narracao: [
    { id: 'jogo', texto: 'As duas telas são da mesma ficha. Ache a diferença.', ...VOZ },
    { id: 'campo', texto: 'Tem um campo aqui que a Camila não enxerga.', ...VOZ },
    { id: 'dono', texto: 'Quem decidiu foi o Marcos, campo por campo.', ...VOZ },
    { id: 'tres', texto: 'Editar. Só ver. Ou oculto.', ...VOZ },
    { id: 'voce', texto: 'E você, qual campo esconderia?', ...VOZ },
  ],
};

const TINTA = '#0f1b33';
const AMBAR = '#f5a623';
const NEVOA = '#f4f6fa';
const LETRA = "'Plus Jakarta Sans'";
const ZOOM = 2.3;
const LARGO = 1080 / ZOOM;
const FAIXA = { top: 785, height: 150 };

export function montar({ palco, tl, pecas, som, falar, falas, vozes }) {
  const { criar, frase, traco } = pecas;
  const palavraEm = (id, trecho) => {
    const fala = falas.find((f) => f.id === id);
    const achada = vozes[id].palavras.find((p) => p.texto.toLowerCase().startsWith(trecho));

    return fala.t + (achada?.ini ?? 0);
  };

  criar(palco, {
    tag: 'style',
    html: '#palco .titulo, #palco .txt { word-spacing: 0.08em }',
  });

  // As duas metades do jogo: em cima o dono, embaixo a vendedora
  const jogo = criar(palco, { classe: 'camada' });
  const metade = ({ topo, altura, fundo, cor, nome, papel, tomada, visor }) => {
    const m = criar(jogo, {
      classe: 'abs',
      left: 0,
      top: topo,
      width: 1080,
      height: altura,
      background: fundo,
      overflow: 'hidden',
    });
    const base = topo ? 0 : 215;

    criar(m, {
      classe: 'abs txt',
      html: `${nome}<span style="font-weight:500;opacity:.72">, ${papel}</span>`,
      left: 60,
      top: base + 14,
      font: `600 50px/1.2 ${LETRA}`,
      letterSpacing: '-0.02em',
      color: cor,
    });

    const t = pecas.tela(m, tomada, {
      moldura: 'solta',
      largura: 1080,
      altura: visor * ZOOM,
      x: 0,
      y: base + 92,
      foco: { x: 6, y: 105, w: LARGO, h: visor },
      cursor: false,
    });

    t.el.style.borderRadius = '0';
    t.el.style.boxShadow = 'none';
    t.visor.style.borderRadius = '0';
    tl.set(t.estado, { zoom: ZOOM, cx: 6 + LARGO / 2, cy: 105 + visor / 2 }, 0);

    return m;
  };

  metade({
    topo: 0,
    altura: FAIXA.top,
    fundo: NEVOA,
    cor: TINTA,
    nome: 'Marcos',
    papel: 'dono',
    tomada: 'e5-28-marcos',
    visor: 208,
  });

  const embaixo = metade({
    topo: FAIXA.top + FAIXA.height,
    altura: 1920 - FAIXA.top - FAIXA.height,
    fundo: TINTA,
    cor: '#ffffff',
    nome: 'Camila',
    papel: 'vendedora',
    tomada: 'e5-28-camila',
    visor: 162,
  });

  // A faixa âmbar fica entre elas e troca de frase
  const faixa = criar(palco, {
    classe: 'abs',
    left: 0,
    ...FAIXA,
    width: 1080,
    background: AMBAR,
    zIndex: 5,
    overflow: 'hidden',
  });

  tl.from(faixa, { top: 725, height: 270, duration: 0.55, ease: 'expo.out' }, 0);

  const naFaixa = (texto, inicio, fim, fontSize = 92) => {
    const f = frase(faixa, texto, {
      left: 60,
      top: 75 - fontSize * 0.6,
      width: 1000,
      whiteSpace: 'nowrap',
      fontSize,
      color: TINTA,
      janela: true,
    });

    if (inicio) {
      tl.from(
        f.palavras,
        { yPercent: 150, duration: 0.4, stagger: 0.05, ease: 'expo.out' },
        inicio,
      );
    }

    tl.to(f.palavras, { yPercent: -150, duration: 0.22, ease: 'power3.in' }, fim - 0.22);
  };

  const fJogo = falar('jogo', 0.35);
  const inicioCampo = fJogo + 1.5;
  const fCampo = falar('campo', inicioCampo);
  const tDiferenca = palavraEm('jogo', 'ache');
  const tDono = fCampo + 0.9;

  naFaixa('A mesma ficha', 0, tDiferenca);
  naFaixa('Ache a diferença', tDiferenca, inicioCampo);
  naFaixa('A Camila não vê um campo', inicioCampo + 0.05, tDono - 0.1, 72);
  som('plim', tDiferenca, 0.4);

  // Tempo para procurar: três batidas de relógio
  [0.15, 0.65, 1.15].forEach((d) => som('relogio', fJogo + d, 0.5));

  // A resposta: o campo circulado em cima e o lugar vazio embaixo
  const naTela = (x, y) => [(x - 6) * ZOOM, 215 + 92 + (y - 105) * ZOOM];
  const [cx, cy] = naTela(82, 279);
  const volta = traco(
    palco,
    `M ${cx + 40} ${cy - 62} C ${cx - 90} ${cy - 84}, ${cx - 168} ${cy - 40}, ${cx - 158} ${cy + 8} C ${cx - 148} ${cy + 66}, ${cx + 150} ${cy + 74}, ${cx + 160} ${cy + 4} C ${cx + 166} ${cy - 46}, ${cx + 60} ${cy - 76}, ${cx - 60} ${cy - 60}`,
    { cor: AMBAR, espessura: 11, z: 6 },
  );
  const vazio = criar(embaixo, {
    classe: 'abs',
    left: 60,
    top: 92 + 162 * ZOOM + 22,
    width: 330,
    height: 92,
    borderRadius: 20,
    border: `6px dashed ${AMBAR}`,
  });
  const tVolta = palavraEm('campo', 'campo');
  const tVazio = palavraEm('campo', 'camila');

  tl.to(volta, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.inOut' }, tVolta);
  som('marcador', tVolta, 0.7);

  tl.fromTo(
    vazio,
    { clipPath: 'inset(0 100% 0 0)' },
    { clipPath: 'inset(0 0% 0 0)', duration: 0.5, ease: 'power2.inOut' },
    tVazio,
  );

  som('marcador', tVazio, 0.6);

  // A faixa cresce, cobre o jogo e desce para mostrar onde o dono escolhe
  const PISO = 1130;

  tl.to(faixa, { top: 0, height: 1920, duration: 0.5, ease: 'expo.in' }, tDono - 0.5);
  som('sopro_longo', tDono - 0.45, 0.5);
  tl.set([jogo, volta.ownerSVGElement], { autoAlpha: 0 }, tDono);
  tl.to(faixa, { top: PISO, height: 1920 - PISO, duration: 0.6, ease: 'expo.out' }, tDono);

  const escolha = pecas.tela(palco, 'e5-28-permissao', {
    moldura: 'solta',
    largura: 1080,
    altura: 1920,
    x: 0,
    y: 0,
    z: 2,
  });

  escolha.el.style.borderRadius = '0';
  escolha.visor.style.borderRadius = '0';

  tl.set(escolha.el, { autoAlpha: 0 }, 0);
  tl.set(escolha.el, { autoAlpha: 1 }, tDono);

  // Alvo da câmera no meio da área livre, acima da faixa
  const mira = (x, y, zoom) => ({ zoom, cx: x + 540 / zoom, cy: y + (960 - 660) / zoom });

  tl.set(escolha.estado, mira(8, 384, 3), tDono - 0.05);

  const fDono = falar('dono', tDono + 0.25);
  const quem = frase(faixa, 'O Marcos decide|campo por campo', {
    left: 60,
    top: 60,
    width: 1000,
    whiteSpace: 'nowrap',
    fontSize: 104,
    color: TINTA,
    janela: true,
  });

  tl.from(
    quem.palavras,
    { yPercent: 150, duration: 0.45, stagger: 0.06, ease: 'expo.out' },
    tDono + 0.25,
  );

  const escolheu = escolha.tocar(tDono + 0.5, { de: 0.5, ate: 3.65, velocidade: 1.05 });
  const tSalvar = escolheu + 0.05;

  // Corte seco: a lista já rolou até o botão Salvar
  tl.set(escolha.estado, mira(4, 728, 2.45), tSalvar);
  tl.to(escolha.estado, { ...mira(4, 740, 2.53), duration: 1.4, ease: 'none' }, tSalvar);

  const salvou = escolha.tocar(tSalvar, { de: 3.65, ate: 5.2, velocidade: 1.05 });

  som('sucesso', salvou - 0.1, 0.45);

  // Três jeitos de ver o mesmo dado, um por faixa
  const tTres = Math.max(fDono, salvou) + 0.55;

  falar('tres', tTres);

  const TRES = [
    { chave: 'editar', nome: 'Editar', fundo: '#ffffff', cor: TINTA, topo: 0, altura: 700 },
    { chave: 'só', nome: 'Só ver', fundo: AMBAR, cor: TINTA, topo: 700, altura: 430 },
    { chave: 'oculto', nome: 'Oculto', fundo: TINTA, cor: '#ffffff', topo: 1130, altura: 790 },
  ];

  TRES.forEach(({ chave, nome, fundo, cor, topo, altura }, i) => {
    const instante = palavraEm('tres', chave) - 0.06;
    const tira = criar(palco, {
      classe: 'abs',
      left: 0,
      top: topo,
      width: 1080,
      height: altura,
      background: fundo,
      zIndex: 7 + i,
      overflow: 'hidden',
    });
    const base = i ? 40 : 330;

    criar(tira, {
      classe: 'abs txt',
      html: nome,
      left: 60,
      top: base,
      font: `600 160px/1.1 ${LETRA}`,
      letterSpacing: '-0.04em',
      color: cor,
    });

    // Oculto é oculto: some o valor e some também o nome do campo
    criar(tira, {
      classe: 'abs txt',
      html: i === 2 ? '' : 'Probabilidade',
      left: 64,
      top: base + 214,
      font: '500 48px/1.2 Inter',
      color: cor,
    });

    const valor = criar(tira, {
      classe: 'abs txt',
      html: i === 2 ? '' : `60%${i ? '' : '<i class="cursor-28"></i>'}`,
      left: [400, 420, 60][i],
      top: base + 190,
      width: i === 2 ? 670 : 330,
      height: 104,
      padding: '0 30px',
      borderRadius: 20,
      border: ['5px solid #2d5bff', '5px solid transparent', `6px dashed ${AMBAR}`][i],
      font: '600 64px/92px Inter',
      color: cor,
    });

    tl.from(tira, { xPercent: i % 2 ? -100 : 100, duration: 0.38, ease: 'expo.out' }, instante);
    som('batida_madeira', instante + 0.06, 0.7);

    if (!i) {
      const cursor = valor.querySelector('i');

      Object.assign(cursor.style, {
        display: 'inline-block',
        width: '5px',
        height: '62px',
        marginLeft: '8px',
        verticalAlign: '-9px',
        background: '#2d5bff',
      });

      tl.to(
        cursor,
        { opacity: 0, duration: 0.01, repeat: 7, yoyo: true, repeatDelay: 0.4 },
        instante + 0.4,
      );
    }
  });

  // A pergunta volta para quem assiste
  const tVoce = palavraEm('tres', 'oculto') + 2;
  const fim = criar(palco, {
    classe: 'camada',
    background: AMBAR,
    zIndex: 20,
  });

  tl.set(fim, { autoAlpha: 0 }, 0);
  tl.set(fim, { autoAlpha: 1 }, tVoce);

  tl.fromTo(
    fim,
    { clipPath: 'inset(36.5% 0% 41.2% 0%)' },
    { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.5, ease: 'expo.inOut' },
    tVoce,
  );

  som('sopro_curto', tVoce, 0.5);

  const pergunta = frase(fim, 'Qual campo|você|esconderia?', {
    left: 60,
    top: 520,
    width: 1000,
    fontSize: 156,
    lineHeight: 1.04,
    color: TINTA,
    janela: true,
  });

  tl.from(
    pergunta.palavras,
    { yPercent: 150, duration: 0.5, stagger: 0.09, ease: 'expo.out' },
    tVoce + 0.4,
  );

  return falar('voce', tVoce + 0.4) + 2.1;
}
