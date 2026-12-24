/**
 * @file Reel "O bot pede licença": a resposta do bot é digitada em letra enorme e para. O recorte se
 * abre e mostra que ela está na tela real, esperando alguém tocar em Aprovar.
 */
const VOZ = { voz: 'pf_dora', velocidade: 1 };
const falada = (id, texto) => ({ id, texto, ...VOZ });

export const config = {
  dur: 34,
  tomadas: ['e6-31-aprovar'],
  trilha: {
    estilo: 'tensao_leve',
    bpm: 92,
    semente: 31,
    volume: 0.6,
    secoes: [
      { ate: 2.7, energia: 0.55 },
      { ate: 5, energia: 0.12 },
      { ate: 20, energia: 0.5 },
      { ate: 34, energia: 0.8 },
    ],
  },
  narracao: [
    falada('escreveu', 'O bot escreveu.'),
    falada('ninguem', 'Ninguém enviou ainda.'),
    falada('marina', 'A Marina perguntou se dá para receber o pedido em duas etapas.'),
    falada('parou', 'O bot leu a conversa e deixou a resposta pronta. E parou.'),
    falada('opcoes', 'Você pode aprovar, editar ou assumir a conversa.'),
    falada('sai', 'Aprovou? Só agora a mensagem sai.'),
    falada('escreve', 'O bot escreve.'),
    falada('decide', 'Quem decide é a sua equipe.'),
  ],
};

const TINTA = '#0f1b33';
const AZUL = '#2d5bff';
const CEU = '#7f9cff';
const RASCUNHO =
  'Dá, sim. A gente divide a entrega e cada etapa leva 5 dias úteis a partir da confirmação. Qual a melhor data para receber as 20 primeiras?';
const caixa = (x, y, w, h) => ({ x, y, w, h });

/** Texto que se digita sozinho, com o cursor azul piscando no fim. */
function digitado({ pecas, aoQuadro, som }, pai, texto, { em, porSegundo, volume, ...estilo }) {
  const el = pecas.criar(pai, { classe: 'abs titulo', ...estilo });
  const escrito = document.createElement('span');
  // Âncora sem largura: um cursor em bloco deixaria a palavra quebrar no meio enquanto é digitada.
  const ancora = document.createElement('span');
  const cursor = document.createElement('i');
  const resto = document.createElement('span');

  ancora.style.position = 'relative';
  ancora.append(cursor);

  Object.assign(cursor.style, {
    ...{ position: 'absolute', left: '0.01em', top: '0.2em', width: '0.09em', height: '0.9em' },
    ...{ background: AZUL, borderRadius: '0.05em' },
  });

  resto.style.visibility = 'hidden';
  el.append(escrito, ancora, resto);

  const fim = em + texto.length / porSegundo;

  aoQuadro((t) => {
    const n = Math.max(0, Math.min(texto.length, Math.floor((t - em) * porSegundo)));

    escrito.textContent = texto.slice(0, n);
    resto.textContent = texto.slice(n);
    cursor.style.opacity = t < fim || (t - fim) % 0.9 < 0.5 ? 1 : 0;
  });

  for (let t = Math.max(0, em); t < fim; t += 0.085) {
    som('tecla', t, volume);
  }

  return { el, cursor, fim };
}

export function montar(ctx) {
  const { palco, tl, pecas, som, falar, vozes, falas } = ctx;
  const { criar, frase } = pecas;

  palco.style.background = TINTA;

  const entrar = ({ el, palavras }, t) => {
    tl.set(el, { autoAlpha: 0 }, 0);
    tl.set(el, { autoAlpha: 1 }, t);
    tl.from(palavras, { yPercent: 125, duration: 0.45, stagger: 0.06, ease: 'expo.out' }, t);
  };
  const sair = ({ palavras }, t) =>
    tl.to(palavras, { yPercent: -150, duration: 0.25, stagger: 0.02, ease: 'power3.in' }, t);
  const titulo = (pai, texto, extra) =>
    frase(pai, texto, {
      ...{ left: 90, top: 232, width: 900, fontSize: 116, lineHeight: 1, color: '#fff' },
      ...{ janela: true, '--destaque': CEU, ...extra },
    });

  // 1. O bot escreve, bem na nossa cara
  const abre = titulo(palco, 'O bot escreveu.');
  const rascunho = digitado(ctx, palco, RASCUNHO, {
    ...{ em: -0.25, porSegundo: 48, volume: 0.3 },
    ...{ left: 90, top: 560, width: 900, fontSize: 84, lineHeight: 1.16, color: '#dfe6f5' },
  });

  falar('escreveu', 0.15);

  // 2. Silêncio. Só o cursor pisca
  const parou = rascunho.fim + 0.2;
  const ninguem = titulo(palco, 'Ninguém *enviou*|ainda.');
  const fimNinguem = falar('ninguem', parou + 0.35);

  sair(abre, parou);
  entrar(ninguem, parou + 0.25);
  tl.to(rascunho.el, { opacity: 0.45, duration: 0.5 }, parou);

  // 3. O recorte se abre: era a tela real o tempo todo
  const troca = fimNinguem + 0.75;
  const tela = pecas.tela(palco, 'e6-31-aprovar', {
    ...{ moldura: 'solta', largura: 960, altura: 1010, x: 60, y: 310, z: 3 },
  });
  const recorte = { topo: 345, base: 345, lado: 0 };

  ctx.aoQuadro(() => {
    tela.el.style.clipPath = `inset(${recorte.topo}px ${recorte.lado}px ${recorte.base}px ${recorte.lado}px round 26px)`;
  });

  tela.camera(0, 0, caixa(16, 700, 428, 310), { folga: 1 });
  tl.set(tela.estado, { vivo: 0 }, 0);
  tl.set(tela.el, { autoAlpha: 0 }, 0);
  tl.set(tela.el, { autoAlpha: 1 }, troca);
  tl.from(tela.el, { scale: 1.35, duration: 0.6, ease: 'expo.out' }, troca);
  tl.to(rascunho.el, { autoAlpha: 0, scale: 0.5, duration: 0.3, ease: 'power3.in' }, troca - 0.2);
  sair(ninguem, troca - 0.2);
  som('sopro_curto', troca - 0.1, 0.45);

  const TUDO = caixa(12, 604, 436, 440);
  const PERGUNTA = caixa(14, 604, 372, 390);
  const abreTela = troca + 0.55;

  tl.to(recorte, { topo: -80, base: -160, lado: -90, duration: 0.8, ease: 'expo.inOut' }, abreTela);
  tela.camera(abreTela, 0.8, PERGUNTA, { folga: 1 });

  const aviso = criar(palco, {
    ...{ classe: 'abs txt', html: 'Demonstração em ambiente de teste' },
    ...{ left: 90, top: 236, width: 900, textAlign: 'center', color: '#b9c4db' },
    font: "500 36px 'Inter'",
  });

  tl.set(aviso, { autoAlpha: 0 }, 0);
  tl.fromTo(aviso, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, abreTela + 0.4);

  /** Contorno que acende num trecho da fala e apaga no fim. */
  const acender = (marca, de, ate, folga = 12) => {
    const aro = tela.contorno(marca, { cor: AZUL, espessura: 3, folga, raio: 14 });

    tl.set(aro, { autoAlpha: 0 }, 0);
    tl.fromTo(aro, { autoAlpha: 0, scale: 1.05 }, { autoAlpha: 1, scale: 1, duration: 0.25 }, de);
    tl.to(aro, { autoAlpha: 0, duration: 0.2 }, ate);
    som('pop', de, 0.3);
  };

  const emMarina = abreTela + 0.35;
  const fimMarina = falar('marina', emMarina);
  const emParou = fimMarina + 0.35;
  const fimParou = falar('parou', emParou);

  tela.camera(emParou - 0.3, 0.9, TUDO, { folga: 1 });
  acender('pergunta', emMarina + 0.45, fimMarina);
  acender('rascunho', emParou + 0.3, fimParou - 0.75, 8);
  acender('selo', fimParou - 0.55, fimParou + 0.35, 5);

  // 4. As três saídas, no tempo da voz
  const emOpcoes = fimParou + 0.45;
  const fimOpcoes = falar('opcoes', emOpcoes);
  const naPalavra = (id, em, inicio) =>
    em + vozes[id].palavras.find(({ texto }) => texto.toLowerCase().startsWith(inicio)).ini;
  const toques = ['aprovar', 'editar', 'assumir'].map((nome) => [
    nome,
    naPalavra('opcoes', emOpcoes, nome),
  ]);

  tela.camera(emOpcoes - 0.1, 0.7, caixa(26, 780, 330, 330), { folga: 1 });

  tl.to(tela.estado, { vivo: 1, duration: 0.2 }, emOpcoes - 0.1);

  toques.forEach(([nome, t], i) => {
    const chega = tela.marca(`sobre-${nome}`).t;
    const dura = i ? 0.36 : 0.62;

    tela.tocar(t - dura + 0.1, { de: chega - dura, ate: chega });
    acender(nome, t, toques[i + 1]?.[1] ?? fimOpcoes + 0.1, 5);
  });

  // 5. O toque em Aprovar
  const emSai = fimOpcoes + 0.75;
  const clique = tela.marca('clicou').t;

  tela.tocar(emSai - 0.72, { de: tela.marca('volta').t - 0.5, ate: tela.marca('volta').t });

  const solta = tela.tocar(emSai - 0.1, { de: clique - 0.3, ate: clique + 1.4 }) - 1.4;
  const fimSai = falar('sai', emSai);

  tela.camera(solta + 0.35, 0.8, caixa(60, 690, 390, 390), { folga: 1 });
  som('mensagem_enviada', solta + 0.75, 0.6);

  const enviada = tela.contorno(caixa(85, 813, 340, 135), {
    ...{ cor: AZUL, espessura: 3, folga: 5, raio: 16 },
  });

  tl.set(enviada, { autoAlpha: 0 }, 0);
  tl.fromTo(enviada, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, solta + 1.25);

  // 6. Volta à página escura e à mesma digitação
  const fecha = fimSai + 0.8;

  tl.to(tela.el, { y: -1900, duration: 0.6, ease: 'expo.in' }, fecha - 0.45);
  tl.to(aviso, { autoAlpha: 0, duration: 0.2 }, fecha - 0.4);
  som('sopro_longo', fecha - 0.35, 0.45);

  const ultima = digitado(ctx, palco, 'O bot escreve.', {
    ...{ em: fecha + 0.1, porSegundo: 18, volume: 0.35 },
    ...{ left: 90, top: 470, width: 900, fontSize: 116, color: '#8fa0c2', whiteSpace: 'nowrap' },
  });

  tl.set(ultima.el, { autoAlpha: 0 }, 0);
  tl.set(ultima.el, { autoAlpha: 1 }, fecha + 0.1);

  const fimEscreve = falar('escreve', fecha + 0.15);
  const emDecide = Math.max(fimEscreve, ultima.fim) + 0.4;
  const decide = titulo(palco, 'Quem decide|é a sua|*equipe.*', { top: 630, fontSize: 142 });

  tl.set(ultima.cursor, { display: 'none' }, emDecide);
  entrar(decide, emDecide);
  som('impacto_macio', emDecide, 0.45);

  const fimDecide = falar('decide', emDecide);
  const convite = titulo(palco, 'Quer ver? Mande uma mensagem.', {
    ...{ top: 1130, fontSize: 56, color: '#dfe6f5' },
  });

  entrar(convite, fimDecide + 0.1);

  const marca = criar(palco, {
    ...{ classe: 'abs', left: 90, top: 1250, html: pecas.palavra({ altura: 92, cor: '#fff' }) },
  });

  tl.from(marca, { autoAlpha: 0, y: 30, duration: 0.45, ease: 'power3.out' }, fimDecide + 0.35);

  // Início e fim já são título: a legenda cobre só o meio.
  const inicio = falas.splice(0, 2);
  const final = falas.splice(-2);
  const legenda = pecas.legenda(palco, { top: 1370, classe: 'clara', porBloco: 6 });

  legenda.style.fontSize = '48px';
  falas.unshift(...inicio);
  falas.push(...final);

  return fimDecide + 2.6;
}
