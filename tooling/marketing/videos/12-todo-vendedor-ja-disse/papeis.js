/**
 * @file Papéis desenhados do Reel 12: caderno, nota adesiva, guardanapo, recibo e envelope. Cada um
 * devolve o elemento externo (que se move) com a frase dentro.
 */
const PONTAS = 26;

/** Borda rasgada na base (ou reta), em porcentagem, para o `clip-path`. */
function rasgo(aleatorio, lados) {
  const base = Array.from({ length: PONTAS + 1 }, (_, i) => {
    const x = 100 - (i * 100) / PONTAS;
    const y = lados.includes('base') ? 97 + aleatorio() * 3 : 100;

    return `${x.toFixed(1)}% ${y.toFixed(1)}%`;
  });
  const topo = Array.from({ length: PONTAS + 1 }, (_, i) => {
    const x = (i * 100) / PONTAS;
    const y = lados.includes('topo') ? aleatorio() * 3 : 0;

    return `${x.toFixed(1)}% ${y.toFixed(1)}%`;
  });

  return `polygon(${[...topo, ...base].join(', ')})`;
}

const TIPOS = {
  caderno: {
    fundo:
      'linear-gradient(90deg, transparent 118px, #f2665c66 118px 122px, transparent 122px), repeating-linear-gradient(#fff 0 86px, #c9d6ee 86px 89px)',
    lados: ['topo'],
    recuo: 160,
  },
  adesivo: { fundo: 'linear-gradient(168deg, #ffe9a8 0 78%, #f7d987 100%)', lados: [], recuo: 70 },
  guardanapo: {
    fundo:
      'radial-gradient(circle at 6px 6px, #dfe5ef 2.5px, transparent 3px) 0 0 / 26px 26px, #fbfcfe',
    lados: [],
    recuo: 90,
  },
  recibo: {
    fundo: 'linear-gradient(#0f1b330d, transparent 30%), #f7f4ec',
    lados: ['topo', 'base'],
    recuo: 80,
  },
  envelope: {
    fundo:
      'linear-gradient(153deg, transparent 49.7%, #c5b79a 49.8% 50.2%, transparent 50.3%) 0 0 / 50% 46% no-repeat, linear-gradient(207deg, transparent 49.7%, #c5b79a 49.8% 50.2%, transparent 50.3%) 100% 0 / 50% 46% no-repeat, #e8dcc2',
    lados: [],
    recuo: 80,
  },
  escuro: { fundo: '#0f1b33', lados: [], recuo: 80, cor: '#fff' },
};

export function papel(pecas, pai, { tipo, texto, x, y, w, h, letra, semente = 1, alinhar }) {
  const { criar, frase, sorteio } = pecas;
  const modelo = TIPOS[tipo];
  const el = criar(pai, {
    classe: 'abs',
    left: x,
    top: y,
    width: w,
    height: h,
    filter: 'drop-shadow(0 26px 26px rgb(70 12 8 / 34%)) drop-shadow(0 3px 3px rgb(70 12 8 / 30%))',
  });
  const folha = criar(el, { classe: 'camada', clipPath: rasgo(sorteio(semente), modelo.lados) });

  folha.style.background = modelo.fundo;

  if (tipo === 'guardanapo') {
    criar(folha, {
      classe: 'abs',
      left: w - 300,
      top: h - 290,
      width: 330,
      height: 330,
      borderRadius: '50%',
      border: '17px solid #b98a5a38',
      boxShadow: 'inset 0 0 0 4px #b98a5a24',
    });
  }

  if (tipo === 'recibo') {
    [0, 1, 2].forEach((i) =>
      criar(folha, {
        classe: 'abs',
        left: 80,
        top: h - 150 + i * 30,
        width: w - 160 - i * 140,
        height: 8,
        background: '#0f1b3322',
      }),
    );
  }

  const escrita = frase(folha, texto, {
    left: modelo.recuo,
    top: 0,
    width: w - modelo.recuo - 60,
    fontSize: letra,
    color: modelo.cor ?? '#0f1b33',
    lineHeight: 1.04,
    textAlign: alinhar ?? 'left',
    '--destaque': modelo.cor ?? '#0f1b33',
  });

  escrita.el.style.top = `${h / 2}px`;
  escrita.el.style.transform = 'translateY(-54%)';

  return { el, folha, palavras: escrita.palavras };
}
