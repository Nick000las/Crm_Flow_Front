/* eslint-disable no-undef, no-unused-vars -- pedaços de um arquivo só, juntados por ui-montar.mjs */
const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const junta = (lista, f) => (lista ?? []).map(f).join('');
/** Número vira "R$ 8.900,00"; texto passa como veio. */
const dinheiro = (v) => {
  if (typeof v !== 'number') {
    return esc(v);
  }

  const [i, d] = Math.abs(v).toFixed(2).split('.');

  return `${v < 0 ? '−' : ''}R$\u00a0${i.replace(/\B(?=(\d{3})+$)/g, '.')},${d}`;
};
const iniciais = (nome) => {
  const p = String(nome || '?')
    .trim()
    .split(/\s+/);

  return (p[0][0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
};
/** Extras de todo componente: `classe`, `id`, `largura`, `estilo`. */
const X = (o) => (o.classe ? ' ' + esc(o.classe) : '');
const A = (o) => {
  const e =
    (o.largura ? `width:${typeof o.largura === 'number' ? o.largura + 'px' : o.largura};` : '') +
    (o.estilo || '');

  return (o.id ? ` id="${esc(o.id)}"` : '') + (e ? ` style="${esc(e)}"` : '');
};
const I = (nome, px = 16, classe = '') =>
  `<svg class="ui-icone${classe ? ' ' + classe : ''}" width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONES[nome] || ''}</svg>`;

const icone = (o = {}) => `<span class="ui${X(o)}"${A(o)}>${I(o.nome, o.tamanho || 16)}</span>`;

/** Botão. tipo: primario | contorno | secundario | fantasma | ganhou | perdeu; tamanho: xs | sm | md | icone | icone-sm | icone-xs. */
const botao = (o = {}) => {
  const t = o.tamanho || 'md';
  const p = o.px || { xs: 12, sm: 14, 'icone-xs': 12 }[t] || 16;

  return `<span class="ui ui-botao ui-botao--${o.tipo || 'primario'} ui-botao--${t}${o.estado ? ' ui-botao--' + o.estado : ''}${X(o)}"${A(o)}>${o.icone ? I(o.icone, p) : ''}${
    o.texto ? `<span class="ui-botao__texto" tw="">${esc(o.texto)}</span>` : ''
  }${o.iconeFim ? I(o.iconeFim, p) : ''}${o.tecla ? tecla({ texto: o.tecla }) : ''}</span>`;
};
const tecla = (o = {}) =>
  `<span class="ui ui-tecla${X(o)}" tw="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-border bg-surface px-1.5 text-2xs font-medium text-muted-foreground shadow-2xs"${A(o)}>${esc(o.texto)}</span>`;
/** Selo. tom: neutro | info | sucesso | aviso | perigo | contorno | primario | leve (contorno miúdo do cartão). */
const selo = (o = {}) =>
  `<span class="ui ui-selo ui-selo--${o.tom || 'neutro'}${X(o)}"${A(o)}>${o.icone ? I(o.icone, 12) : ''}${esc(o.texto)}</span>`;
/** Etiqueta de conversa. cor: azul | vermelho | verde | roxo | laranja. */
const etiqueta = (o = {}) =>
  `<span class="ui ui-etiqueta ui-etiqueta--${o.cor || 'azul'}${o.pequena ? ' ui-etiqueta--pequena' : ''}${X(o)}"${A(o)}>${esc(o.texto)}</span>`;
/** Avatar. tom: neutro (conversas) | azul (cartão da equipe) | menu (barra lateral). */
const avatar = (o = {}) =>
  `<span class="ui ui-avatar ui-avatar--${o.tom || 'neutro'}${X(o)}"${A(o)}>${esc(o.iniciais || iniciais(o.nome))}</span>`;
const caixa = (o = {}) =>
  `<span class="ui ui-caixa${o.marcada ? ' ui-caixa--marcada' : ''}${X(o)}" tw="relative flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-input text-primary-foreground"${A(o)}>${I('check', 14, 'ui-caixa__visto')}</span>`;
const radio = (o = {}) =>
  `<span class="ui ui-radio${o.marcado ? ' ui-radio--marcado' : ''}${X(o)}" tw="relative flex size-4 shrink-0 items-center justify-center rounded-full bg-card"${A(o)}><span class="ui-radio__ponto" tw="size-2.5 rounded-full bg-primary opacity-0"></span></span>`;
const chave = (o = {}) =>
  `<span class="ui ui-chave${o.ligada ? ' ui-chave--ligada' : ''}${X(o)}" tw="relative inline-flex h-[18.4px] w-[32px] shrink-0 items-center rounded-full border border-transparent bg-input"${A(o)}><span class="ui-chave__bola" tw="block size-4 rounded-full bg-background"></span></span>`;
const barra = () =>
  `<span class="ui-cursor-texto" tw="inline-block h-[1.2em] w-px shrink-0 bg-foreground align-middle"></span>`;
const MIUDO = { data: 'data', select: 'chevron-down' };
/**
 * Campo com rótulo. estado: repouso | foco | erro. `cursor: true` mostra a barra de digitação.
 * tipo: texto | select | data | area; tamanho: md | sm.
 */
const campo = (o = {}) => {
  const vazio = o.valor === undefined || o.valor === '' || o.valor === null;
  const cx = `<span class="ui-campo__caixa ui-campo__caixa--${o.tipo || 'texto'} ui-campo__caixa--${o.tamanho || 'md'}" tw="flex w-full min-w-0 items-center gap-2 rounded-lg border border-border bg-card text-sm text-foreground shadow-xs">${
    o.icone ? I(o.icone, 16, 'ui-campo__icone') : ''
  }<span class="ui-campo__texto" tw="flex min-w-0 flex-1 items-center overflow-hidden whitespace-pre">${
    vazio && !o.cursor ? '' : `<span class="ui-campo__valor" tw="">${esc(o.valor)}</span>`
  }${o.cursor ? barra() : ''}${
    vazio && o.dica
      ? `<span class="ui-campo__dica" tw="text-muted-foreground">${esc(o.dica)}</span>`
      : ''
  }</span>${o.tipo === 'select' ? I('chevron-down', 16, 'ui-campo__seta') : ''}${
    MIUDO[o.tipo] === 'data'
      ? `<svg class="ui-campo__calendario" width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><path d="M2.5 1.2h1.1V0h1.2v1.2h4.4V0h1.2v1.2h1.1c.6 0 1 .5 1 1v9.3c0 .6-.4 1-1 1h-9c-.6 0-1-.4-1-1V2.200c0-.5.4-1 1-1zm0 3.300v7h9v-7h-9z"/></svg>`
      : ''
  }</span>`;

  return `<span class="ui ui-campo${o.estado ? ' ui-campo--' + o.estado : ''}${X(o)}" tw="relative flex min-w-0 flex-col gap-1.5"${A(o)}>${
    o.rotulo
      ? `<span class="ui-campo__rotulo" tw="flex items-center text-sm leading-none font-medium">${esc(o.rotulo)}${o.obrigatorio ? '<span class="ui-campo__obrigatorio" tw="ml-1 text-destructive">*</span>' : ''}</span>`
      : ''
  }${cx}${
    o.ajuda
      ? `<span class="ui-campo__ajuda" tw="text-xs text-muted-foreground">${esc(o.ajuda)}</span>`
      : ''
  }</span>`;
};
/** Aviso flutuante do sistema. */
const aviso = (o = {}) =>
  `<div class="ui ui-aviso${X(o)}" tw="flex w-fit max-w-md items-start gap-2.5 rounded-xl border border-border bg-popover px-4 py-3 text-xs font-medium text-popover-foreground shadow-lg"${A(o)}>${I(
    'info',
    16,
    'ui-aviso__icone',
  )}<p class="ui-aviso__texto" tw="min-w-0 leading-relaxed">${esc(o.texto ?? 'Rascunho aprovado e enviado.')}</p>${botao(
    { tipo: 'fantasma', tamanho: 'icone-xs', icone: 'x', px: 14, classe: 'ui-aviso__fechar' },
  )}</div>`;
/** Cursor grande. tipo: seta | mao. A ponta fica no canto de cima, à esquerda (seta) e no dedo (mão). */
const cursor = (o = {}) => {
  const t = o.tamanho || 48;

  return o.tipo === 'mao'
    ? `<svg class="ui ui-cursor ui-cursor--mao${X(o)}" width="${t}" height="${t}" viewBox="0 0 32 32"${A(o)}><path d="M12.200 4.400c-1.500 0-2.700 1.200-2.700 2.700v10.300l-1.600-1.700c-1.100-1.200-2.900-1.200-4-.2-1 1-1.100 2.600-.2 3.700l5.900 7.300c1.500 1.900 3.800 2.900 6.200 2.900h3.400c4.600 0 8.300-3.700 8.300-8.300v-5.400c0-1.500-1.200-2.700-2.700-2.700-.5 0-1 .1-1.400.4-.4-1-1.400-1.700-2.500-1.700-.6 0-1.100.2-1.600.5-.5-.8-1.400-1.400-2.400-1.400-.7 0-1.400.3-1.900.7V7.100c-.1-1.500-1.300-2.700-2.800-2.700z" fill="#fff" stroke="#0f1b33" stroke-width="1.800" stroke-linejoin="round"/><path d="M14.900 11.500v5.500M19.300 12.300V17M23.400 13.700V17" fill="none" stroke="#0f1b33" stroke-width="1.600" stroke-linecap="round"/></svg>`
    : `<svg class="ui ui-cursor ui-cursor--seta${X(o)}" width="${t}" height="${t}" viewBox="0 0 32 32"${A(o)}><path d="M4 2.500v22.700c0 .9 1.100 1.300 1.700.7l5.300-5.400 3.700 8.400c.2.500.8.700 1.300.5l3.200-1.400c.5-.2.700-.8.5-1.300l-3.700-8.300h7.600c.9 0 1.300-1.100.7-1.700L5.700 1.800C5.100 1.200 4 1.600 4 2.500z" fill="#0f1b33" stroke="#fff" stroke-width="1.800" stroke-linejoin="round"/></svg>`;
};
/** Moldura de diálogo do sistema. `rodape` e `conteudo` são HTML. */
const dialogo = (o = {}) =>
  `<div class="ui ui-dialogo${X(o)}" tw="relative flex w-[448px] flex-col gap-4 rounded-xl border border-border bg-popover p-5 text-sm text-popover-foreground shadow-lg"${A(o)}><div class="ui-dialogo__cabeca" tw="flex flex-col gap-2"><h2 class="ui-dialogo__titulo" tw="text-base leading-none font-medium">${esc(o.titulo)}</h2>${
    o.subtitulo
      ? `<p class="ui-dialogo__subtitulo" tw="text-sm text-muted-foreground">${esc(o.subtitulo)}</p>`
      : ''
  }</div><div class="ui-dialogo__corpo" tw="flex flex-col gap-4">${o.conteudo || ''}</div>${
    o.rodape
      ? `<div class="ui-dialogo__rodape" tw="-mx-5 -mb-5 flex justify-end gap-2 rounded-b-xl border-t bg-surface px-5 py-3.5">${o.rodape}</div>`
      : ''
  }${botao({
    tipo: 'fantasma',
    tamanho: 'icone-sm',
    icone: 'x',
    classe: 'ui-dialogo__fechar',
  })}</div>`;
/** Moldura simples de janela para isolar um pedaço de tela. Não é do produto. */
const janela = (o = {}) =>
  `<div class="ui ui-janela${X(o)}" tw="overflow-hidden rounded-2xl border border-border bg-background shadow-lg"${A(o)}><div class="ui-janela__barra" tw="flex h-9 items-center gap-2 border-b border-border bg-surface px-4"><span class="ui-janela__ponto" tw="size-2.5 rounded-full bg-border-strong"></span><span class="ui-janela__ponto"></span><span class="ui-janela__ponto"></span></div><div class="ui-janela__corpo" tw="p-5">${o.conteudo || ''}</div></div>`;
/** Moldura simples de celular: tela de 390 px. Não é do produto. */
const celular = (o = {}) =>
  `<div class="ui ui-celular${X(o)}" tw="relative w-[414px] rounded-[56px] bg-[#0f1b33] p-3"${A(o)}><div class="ui-celular__tela" tw="relative overflow-hidden rounded-[44px] bg-background" style="height:${o.altura || 780}px"><div class="ui-celular__conteudo" tw="pt-12">${o.conteudo || ''}</div></div><span class="ui-celular__camera" tw="absolute top-6 left-1/2 h-6 w-24 -translate-x-1/2 rounded-full bg-[#0f1b33]"></span></div>`;
