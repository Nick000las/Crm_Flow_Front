/* eslint-disable no-undef, no-unused-vars -- pedaços de um arquivo só, juntados por ui-montar.mjs */
/* ---------- 1 a 3: cartão, etapa e quadro ---------- */
const linhaMiuda = (t) =>
  t
    ? `<p class="ui-cartao__contato" tw="min-w-0 truncate text-xs text-muted-foreground">${esc(t)}</p>`
    : '';
/** estado: repouso | sobre | arrastando | origem (buraco que fica na etapa) | destaque. */
const cartao = (o = {}) => {
  const d = {
    nome: 'Helena Martins',
    descricao: 'Cadeiras ergonômicas para a recepção',
    email: 'helena@exemplo.com.br',
    telefone: '(11) 90000-0101',
    valor: 8900,
    responsavel: 'Camila Rocha',
    ...o,
  };

  return `<div class="ui ui-cartao${d.estado ? ' ui-cartao--' + d.estado : ''}${X(d)}" tw="relative grid w-[288px] min-w-0 gap-2.5 rounded-xl border border-border bg-card p-3.5 text-sm text-card-foreground shadow-xs"${A(d)}><div class="ui-cartao__cabeca" tw="flex items-start justify-between gap-1"><p class="ui-cartao__nome" tw="min-w-0 flex-1 text-sm leading-snug font-semibold text-foreground">${esc(d.nome)}</p><span class="ui-cartao__acoes" tw="flex gap-1">${botao(
    { tipo: 'fantasma', tamanho: 'icone-sm', icone: 'grip-vertical', classe: 'ui-cartao__alca' },
  )}${botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'arrow-right-left', classe: 'ui-cartao__mover' })}</span></div>${
    d.descricao
      ? `<p class="ui-cartao__descricao" tw="text-muted-foreground">${esc(d.descricao)}</p>`
      : ''
  }${linhaMiuda(d.email)}${linhaMiuda(d.telefone)}${
    d.valor !== undefined || d.responsavel
      ? `<div class="ui-cartao__dados" tw="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-1 rounded-lg bg-muted/35 px-2.5 py-2 text-xs">${
          d.valor !== undefined && d.valor !== null
            ? `<span class="ui-cartao__dado" tw="text-muted-foreground">Valor</span><span class="ui-cartao__valor" tw="truncate text-right font-medium text-foreground tabular-nums">${dinheiro(d.valor)}</span>`
            : ''
        }${
          d.responsavel
            ? `<span class="ui-cartao__dado">Responsável</span><span class="ui-cartao__responsavel" tw="truncate text-right font-medium text-foreground tabular-nums">${esc(d.responsavel)}</span>`
            : ''
        }</div>`
      : ''
  }${
    d.esfriando
      ? `<div class="ui-cartao__selos" tw="flex flex-wrap gap-1">${selo({ tom: 'leve', icone: 'snowflake', texto: `Esfriando há ${d.esfriando} ${d.esfriando === 1 ? 'dia' : 'dias'}`, classe: 'ui-cartao__esfriando' })}</div>`
      : ''
  }</div>`;
};
const EXEMPLO = {
  leonardo: {
    nome: 'Leonardo Assis',
    descricao: 'Carrinho e jogo de ferramentas',
    email: 'leonardo@exemplo.com.br',
    telefone: '(11) 90000-0190',
    valor: 7900,
    responsavel: '',
  },
  helena: {},
  marina: {
    nome: 'Marina Couto',
    descricao: '40 cadeiras para o segundo andar',
    email: 'marina@exemplo.com.br',
    telefone: '(11) 90000-0113',
    valor: 47600,
    responsavel: 'Bianca Prado',
  },
  marcelo: {
    nome: 'Marcelo Antunes',
    descricao: 'Elevador para o quarto box',
    email: 'marcelo@exemplo.com.br',
    telefone: '(11) 90000-0130',
    valor: 58700,
    responsavel: 'Rafael Nunes',
  },
  daniela: {
    nome: 'Daniela Furtado',
    descricao: 'Contrato mensal de papelaria',
    email: 'daniela@exemplo.com.br',
    telefone: '(11) 90000-0135',
    valor: 14400,
    responsavel: 'Bianca Prado',
  },
  ricardo: {
    nome: 'Ricardo Amaral',
    descricao: 'Uniformes e EPIs do centro de distribuição',
    email: 'ricardo@exemplo.com.br',
    telefone: '(11) 90000-0114',
    valor: 88400,
    responsavel: 'Camila Rocha',
  },
};
/** estado: repouso | destino (recebendo o cartão). Sem `cartoes`, mostra a etapa vazia. `altura` em px corta a lista. */
const coluna = (o = {}) => {
  const d = {
    nome: 'Qualificação',
    contagem: 11,
    soma: 451000,
    cartoes: [EXEMPLO.marina, EXEMPLO.marcelo],
    adicionar: true,
    ...o,
  };
  const c = d.cartoes || [];

  return `<section class="ui ui-coluna${d.estado ? ' ui-coluna--' + d.estado : ''}${X(d)}" tw="flex w-[320px] shrink-0 flex-col rounded-xl border border-border bg-surface p-3.5"${A({ ...d, estilo: (d.altura ? `height:${d.altura}px;` : '') + (d.estilo || '') })}><header class="ui-coluna__cabeca" tw="mb-3 shrink-0 border-b border-border/60 pb-3"><div class="ui-coluna__linha" tw="flex items-center justify-between gap-2"><h2 class="ui-coluna__nome" tw="min-w-0 truncate text-sm font-semibold tracking-tight text-foreground">${esc(d.nome)}</h2><span class="ui-coluna__contagem" tw="inline-flex shrink-0 items-center rounded-full bg-muted px-2 py-0.5 text-2xs font-medium text-muted-foreground tabular-nums">${esc(d.contagem ?? c.length)}</span></div>${
    d.soma
      ? `<p class="ui-coluna__soma" tw="mt-2.5 mb-px flex w-fit items-center rounded-md border border-border/70 bg-card/70 px-2 py-0.5 text-xs font-medium text-foreground/85 tabular-nums">${dinheiro(d.soma)}</p>`
      : ''
  }</header><div class="ui-coluna__lista" tw="flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden pr-0.5 pb-3">${
    c.length
      ? junta(c, (x) => cartao({ largura: '100%', ...x }))
      : `<div class="ui-coluna__vazia" tw="flex flex-1 items-center justify-center rounded-lg border border-dashed border-border/50 px-3 py-8 text-center text-xs text-muted-foreground">${d.estado === 'destino' ? 'Solte o negócio aqui' : 'Nenhum negócio nesta etapa.'}</div>`
  }</div>${
    d.adicionar
      ? botao({
          tipo: 'contorno',
          tamanho: 'sm',
          icone: 'plus',
          px: 16,
          texto: 'Adicionar',
          classe: 'ui-coluna__adicionar',
        })
      : ''
  }</section>`;
};
const quadro = (o = {}) => {
  const d = {
    altura: 728,
    colunas: [
      {
        nome: 'Novo contato',
        contagem: 10,
        soma: 136050,
        cartoes: [EXEMPLO.leonardo, EXEMPLO.helena],
      },
      {
        nome: 'Qualificação',
        contagem: 11,
        soma: 451000,
        cartoes: [EXEMPLO.marina, EXEMPLO.marcelo],
      },
      {
        nome: 'Proposta enviada',
        contagem: 9,
        soma: 327900,
        cartoes: [EXEMPLO.daniela, EXEMPLO.ricardo],
      },
    ],
    ...o,
  };

  return `<div class="ui ui-quadro${X(d)}" tw="flex w-fit gap-4"${A(d)}>${junta(d.colunas, (c) => coluna({ altura: d.altura, ...c }))}</div>`;
};
/** Faixas que aparecem durante o arraste. sobre: ganhou | perdeu. */
const faixas = (o = {}) => {
  const f = (t, r, i) =>
    `<div class="ui-faixas__faixa ui-faixas__${t}${o.sobre === t ? ` ui-faixas__${t}--sobre` : ''}" tw="flex min-h-14 flex-1 items-center justify-center gap-2 rounded-xl border-2 border-dashed text-sm font-semibold">${I(i, 18)}${r}</div>`;

  return `<div class="ui ui-faixas${X(o)}" tw="flex w-[768px] gap-3 rounded-2xl border border-border bg-card/95 p-2.5 shadow-xl"${A(o)}>${f('ganhou', 'Ganhou', 'check')}${f('perdeu', 'Perdeu', 'x')}</div>`;
};

/* ---------- 4 e 5: etapas do funil e cor ---------- */
const ETAPAS = [
  { nome: 'Novo contato', cor: '#3b82f6', chance: 10, dias: 3, negocios: 10 },
  { nome: 'Qualificação', cor: '#6366f1', chance: 40, dias: 5, negocios: 11 },
  { nome: 'Proposta enviada', cor: '#8b5cf6', chance: 60, dias: 7, negocios: 9 },
  { nome: 'Negociação', cor: '#f59e0b', chance: 75, dias: 7, negocios: 6 },
  { nome: 'Fechamento', cor: '#f97316', chance: 90, dias: 5, negocios: 4 },
];
/** estado: renomeando | arrastando. `aberta` mostra o painel com nome, cor, chance e prazo. */
const etapa = (o = {}) => {
  const d = { posicao: 1, ...ETAPAS[0], ...o };

  return `<div class="ui ui-etapa${d.estado ? ' ui-etapa--' + d.estado : ''}${X(d)}" tw="border-b border-border bg-card text-sm"${A(d)}><div class="ui-etapa__linha" tw="flex min-h-14 items-center gap-2 px-3 py-2">${
    d.fixa
      ? ''
      : `<span class="ui-etapa__alca" tw="flex size-7 items-center justify-center text-muted-foreground">${I('grip-vertical', 16)}</span><span class="ui-etapa__posicao" tw="w-5 shrink-0 text-center text-xs text-muted-foreground tabular-nums">${esc(d.posicao)}</span>`
  }<span class="ui-etapa__cor" tw="size-2.5 shrink-0 rounded-full" style="background-color:${esc(d.cor)}"></span><div class="ui-etapa__textos" tw="grid min-w-0 flex-1 gap-0.5">${
    d.estado === 'renomeando'
      ? campo({
          valor: d.nome,
          cursor: d.cursor !== false,
          estado: 'foco',
          tamanho: 'sm',
          classe: 'ui-etapa__renomear',
        })
      : `<p class="ui-etapa__nome" tw="min-w-0 truncate text-sm font-medium">${esc(d.nome)}</p>`
  }<p class="ui-etapa__regra" tw="text-xs text-muted-foreground tabular-nums">${
    d.fixa
      ? `Fixa no fim · ${d.chance}%`
      : `<span class="ui-etapa__chance" tw="">${d.chance}%</span> · <span class="ui-etapa__prazo" tw="">Esfria após ${d.dias} ${d.dias === 1 ? 'dia' : 'dias'}</span>`
  }</p></div><span class="ui-etapa__negocios" tw="shrink-0 text-xs text-muted-foreground tabular-nums">${d.negocios} negócios</span><span class="ui-etapa__acoes" tw="flex shrink-0 items-center">${botao(
    { tipo: 'fantasma', tamanho: 'icone-sm', icone: 'pencil', classe: 'ui-etapa__editar' },
  )}${d.fixa ? '' : botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'ellipsis' })}</span></div>${d.aberta ? etapaPainel(d) : ''}</div>`;
};
/** Cor da etapa: quadrado do seletor, código e "Sem cor". */
const corDaEtapa = (o = {}) => {
  const d = { cor: '#8b5cf6', ...o };

  return `<div class="ui ui-cor${d.estado ? ' ui-cor--' + d.estado : ''}${X(d)}" tw="flex flex-col gap-1.5"${A(d)}><span class="ui-campo__rotulo">Cor</span><div class="ui-cor__linha" tw="flex items-center gap-2"><span class="ui-cor__amostra" tw="flex size-9 shrink-0 rounded-lg border border-border bg-card p-0.5 shadow-xs"><span class="ui-cor__tinta" tw="m-[4px_2px] flex-1 border border-[#767676]" style="background-color:${esc(d.cor)}"></span></span>${campo(
    { valor: String(d.cor).toUpperCase(), classe: 'ui-cor__codigo' },
  )}${botao({ tipo: 'fantasma', texto: 'Sem cor' })}</div></div>`;
};
const etapaPainel = (o = {}) => {
  const d = { ...ETAPAS[2], ...o };

  return `<div class="ui ui-etapa-painel" tw="flex flex-col gap-4 border-t border-border bg-surface p-4 text-sm">${campo({ rotulo: 'Nome da etapa', obrigatorio: true, valor: d.nome })}${corDaEtapa({ cor: d.cor })}${campo(
    {
      rotulo: 'Probabilidade (%)',
      valor: d.chance,
      ajuda: 'Usada na previsão de vendas quando o negócio não tem probabilidade própria.',
      classe: 'ui-etapa-painel__curto',
    },
  )}${campo({
    rotulo: 'Esfria após (dias)',
    valor: d.dias,
    ajuda: 'Esfria após: dias sem interação até o lead esfriar. Vazio = não esfria.',
    classe: 'ui-etapa-painel__curto',
  })}<div class="ui-etapa-painel__acoes" tw="flex justify-end gap-2">${botao({
    tipo: 'contorno',
    texto: 'Fechar edição',
  })}${botao({ texto: 'Salvar etapa', classe: 'ui-etapa-painel__salvar' })}</div></div>`;
};
const aba = (t, ativa) =>
  `<span class="ui-abas__aba${ativa ? ' ui-abas__aba--ativa' : ''}" tw="relative inline-flex items-center justify-center border border-transparent px-3 py-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground">${esc(t)}</span>`;
const abas = (o = {}) =>
  `<div class="ui ui-abas${X(o)}" tw="inline-flex w-fit items-center gap-1 border-b border-border"${A(o)}>${(o.itens || []).map((t, i) => aba(t, i === (o.ativa || 0))).join('')}</div>`;
/** Editor das etapas. `soLista: true` devolve só a lista (cartão isolado). */
const editorEtapas = (o = {}) => {
  const d = {
    funil: 'Vendas',
    etapas: ETAPAS,
    fixas: [
      { nome: 'Ganho', cor: '#16a34a', chance: 100, negocios: 39 },
      { nome: 'Perdido', cor: '#dc2626', chance: 0, negocios: 12 },
    ],
    ...o,
  };
  const lista = `<div class="ui-editor-etapas__lista" tw="overflow-hidden rounded-xl border border-border bg-card shadow-none">${d.etapas.map((e, i) => etapa({ posicao: i + 1, ...e })).join('')}</div>`;

  if (d.soLista) {
    return `<div class="ui ui-editor-etapas ui-editor-etapas--lista${X(d)}"${A({ largura: 622, ...d })}>${lista}</div>`;
  }

  return `<div class="ui ui-editor-etapas${X(d)}" tw="relative flex flex-col gap-4 bg-background px-6 py-5 text-sm text-foreground"${A({ largura: 671, ...d })}><div class="ui-editor-etapas__cabeca" tw="flex flex-col gap-1"><div class="ui-editor-etapas__linha" tw="flex items-center gap-2"><h2 class="ui-editor-etapas__titulo" tw="text-lg leading-snug font-semibold tracking-tight">Funil ${esc(d.funil)}</h2>${botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'ellipsis' })}</div><p class="ui-editor-etapas__sub" tw="text-sm text-muted-foreground">Etapas, automações e acesso do funil.</p></div>${abas(
    { itens: ['Etapas', 'Automações', 'Acesso'] },
  )}<p class="ui-editor-etapas__dica" tw="text-xs text-muted-foreground">Cada alteração é salva na hora. Arraste pelo puxador para reordenar; Ganho e Perdido ficam sempre no fim.</p>${d.entrada ? `<div class="ui-editor-etapas__entrada" tw="grid gap-2 text-sm"><span class="ui-editor-etapas__chave" tw="flex items-center gap-2">${chave({ ligada: d.entrada === 'ligada' })}Etapa Entrada</span><p class="ui-editor-etapas__dica">Negócios do assistente, do WhatsApp e de integrações chegam numa primeira etapa de triagem. O time aceita (vai para a próxima etapa) ou descarta (arquiva) cada um.</p></div>` : ''}<div class="ui-editor-etapas__secao" tw="grid gap-2"><div class="ui-editor-etapas__topo" tw="flex min-h-8 items-center justify-between gap-3"><h3 class="ui-legenda" tw="meta-label text-muted-foreground">Etapas</h3>${botao(
    {
      tipo: 'contorno',
      tamanho: 'sm',
      icone: 'plus',
      texto: 'Adicionar etapa',
      classe: 'ui-editor-etapas__adicionar',
    },
  )}</div>${lista}</div><div class="ui-editor-etapas__secao"><h3 class="ui-legenda">Fim do funil (fixas)</h3><div class="ui-editor-etapas__fixas" tw="overflow-hidden rounded-xl border border-border bg-card">${junta(d.fixas, (e) => etapa({ ...e, fixa: true }))}</div></div>${botao(
    { tipo: 'fantasma', tamanho: 'icone-sm', icone: 'x', classe: 'ui-editor-etapas__fechar' },
  )}</div>`;
};
