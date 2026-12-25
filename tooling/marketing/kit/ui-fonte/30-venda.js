/* eslint-disable no-undef, no-unused-vars -- pedaços de um arquivo só, juntados por ui-montar.mjs */
/* ---------- 9: orçamento ---------- */
const SITUACAO = {
  rascunho: ['Rascunho', 'neutro'],
  enviado: ['Enviado', 'info'],
  aceito: ['Aceito', 'sucesso'],
  recusado: ['Recusado', 'perigo'],
};
const ACOES_ORC = {
  rascunho: [
    ['pencil', 'Editar'],
    ['send', 'Marcar como enviado'],
    ['copy', 'Nova versão'],
    ['file-down', 'Baixar PDF'],
  ],
  enviado: [
    ['check', 'Marcar aceito'],
    ['x', 'Marcar recusado'],
    ['copy', 'Nova versão'],
    ['file-down', 'Baixar PDF'],
  ],
  aceito: [
    ['copy', 'Nova versão'],
    ['file-down', 'Baixar PDF'],
  ],
};

void [{ ic: 'pencil' }, { ic: 'send' }, { ic: 'copy' }, { ic: 'file-down' }, { ic: 'check' }];

/** Uma versão do orçamento. situacao: rascunho | enviado | aceito. itens: {nome, conta, valor}. */
const orcamento = (o = {}) => {
  const d = {
    numero: 2,
    situacao: 'enviado',
    total: 88400,
    validade: '26/02/2027',
    autor: 'Camila Rocha',
    desconto: 5229,
    observacao: 'Pagamento em 30 e 60 dias. Troca de tamanho sem custo por 15 dias.',
    acoes: true,
    itens: [
      { nome: 'Kit EPI completo', conta: '210 × R$ 249,00 − 10%', valor: 47061 },
      { nome: 'Uniforme completo, calça e camisa', conta: '210 × R$ 189,00', valor: 39690 },
      { nome: 'Entrega em dois turnos', conta: '1 × R$ 1.649,00', valor: 1649 },
    ],
    ...o,
  };
  const [rotulo, tom] = SITUACAO[d.situacao] || SITUACAO.rascunho;

  return `<div class="ui ui-orcamento ui-orcamento--${esc(d.situacao)}${X(d)}" tw="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 text-sm"${A({ largura: 527, ...d })}><div class="ui-orcamento__topo" tw="flex items-start justify-between gap-x-3"><div class="ui-orcamento__nome" tw="flex items-center gap-2 pt-0.5"><h4 class="ui-orcamento__titulo" tw="text-sm font-semibold">Orçamento ${esc(d.numero)}</h4>${selo({ tom, texto: rotulo, classe: 'ui-orcamento__situacao' })}</div><p class="ui-orcamento__total" tw="text-base font-semibold tabular-nums">${dinheiro(d.total)}</p></div><p class="ui-orcamento__meta" tw="text-xs text-muted-foreground">Válido até ${esc(d.validade)} · criado por ${esc(d.autor)}${d.desconto ? ` · desconto total ${dinheiro(d.desconto)}` : ''}</p><div class="ui-orcamento__itens" tw="grid gap-1 text-sm">${junta(
    d.itens,
    (i) =>
      `<div class="ui-orcamento__item" tw="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3"><span class="ui-orcamento__item-nome" tw="min-w-0">${esc(i.nome)} <span class="ui-orcamento__conta" tw="text-xs text-muted-foreground">· ${esc(i.conta)}</span></span><span class="ui-orcamento__item-valor" tw="tabular-nums">${dinheiro(i.valor)}</span></div>`,
  )}</div>${
    d.observacao
      ? `<p class="ui-orcamento__obs" tw="text-xs text-muted-foreground">${esc(d.observacao)}</p>`
      : ''
  }${
    d.acoes
      ? `<div class="ui-orcamento__acoes" tw="flex flex-wrap gap-2">${junta(ACOES_ORC[d.situacao], ([i, t]) => botao({ tipo: 'contorno', tamanho: 'sm', icone: i, texto: t }))}${botao({ tipo: 'fantasma', tamanho: 'sm', icone: 'rotate-ccw-clock', texto: 'Histórico' })}${d.situacao === 'rascunho' ? botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'ellipsis' }) : ''}</div>`
      : ''
  }</div>`;
};
/** Seção "Orçamentos" do negócio, com as versões da mais nova para a mais antiga. */
const orcamentos = (o = {}) => {
  const d = {
    versoes: [
      {},
      {
        numero: 1,
        total: 93629,
        desconto: 0,
        itens: [
          { nome: 'Kit EPI completo', conta: '210 × R$ 249,00', valor: 52290 },
          { nome: 'Uniforme completo, calça e camisa', conta: '210 × R$ 189,00', valor: 39690 },
          { nome: 'Entrega em dois turnos', conta: '1 × R$ 1.649,00', valor: 1649 },
        ],
      },
    ],
    ...o,
  };

  return `<section class="ui ui-orcamentos${X(d)}" tw="grid gap-3 text-sm"${A({ largura: 527, ...d })}><div class="ui-orcamentos__topo" tw="flex min-h-7 items-center justify-between gap-2"><h3 class="ui-orcamentos__titulo" tw="text-sm font-semibold">Orçamentos</h3>${botao({ tipo: 'contorno', tamanho: 'sm', icone: 'plus', texto: 'Novo orçamento', classe: 'ui-orcamentos__novo' })}</div>${junta(d.versoes, orcamento)}</section>`;
};
/** Aviso de teto. Não existe pedido de aprovação: o sistema só deixa salvar dentro do teto. */
const avisoTeto = (o = {}) => {
  const d = { teto: 10, itens: 'Cadeira ergonômica Aurora Pro', ...o };

  return `<div class="ui ui-teto${X(d)}" tw="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 px-3.5 py-3 text-sm text-warning"${A({ largura: 630, ...d })}>${I('triangle-alert', 16, 'ui-teto__icone')}<div class="ui-teto__textos" tw="min-w-0 flex-1"><p class="ui-teto__titulo" tw="font-medium">Desconto acima do teto</p><p class="ui-teto__motivo" tw="">O desconto passa do teto de ${esc(d.teto)}% definido pelo dono (${esc(d.itens)}).</p><p class="ui-teto__saida" tw="mt-1 text-xs">Reduza o desconto para poder salvar.</p></div></div>`;
};
const somaOrc = (d) => {
  const itens = d.itens.map((i) => ({
    desconto: 0,
    ...i,
    total: i.quantidade * i.preco * (1 - (i.desconto || 0) / 100),
  }));
  const bruto = itens.reduce((s, i) => s + i.quantidade * i.preco, 0);
  const total = itens.reduce((s, i) => s + i.total, 0) * (1 - (Number(d.desconto) || 0) / 100);

  return { itens, bruto, total };
};
const numeroBr = (n) => n.toFixed(2).replace('.', ',');
/** Editor "Novo orçamento". Acima do teto o aviso aparece sozinho. busca: texto; achados: [{nome, preco}]. */
const orcamentoEditor = (o = {}) => {
  const d = {
    itens: [{ nome: 'Cadeira ergonômica Aurora Pro', quantidade: 8, preco: 1189 }],
    desconto: '',
    teto: 10,
    validade: '26/02/2027',
    busca: '',
    achados: [],
    catalogo: true,
    observacoes: true,
    ...o,
  };
  const s = somaOrc(d);
  const acima = (Number(d.desconto) || 0) > d.teto;

  return `<div class="ui ui-orc-editor${acima ? ' ui-orc-editor--acima' : ''}${X(d)}" tw="relative flex flex-col overflow-hidden rounded-xl border border-border bg-popover text-sm text-popover-foreground shadow-lg"${A({ largura: 672, ...d })}><div class="ui-orc-editor__cabeca" tw="grid gap-1 border-b border-border px-5 py-4 pr-12"><h2 class="ui-orc-editor__titulo" tw="text-base leading-none font-medium">Novo orçamento</h2><p class="ui-orc-editor__sub" tw="text-sm text-muted-foreground">Escolha os itens e a validade.</p></div><div class="ui-orc-editor__corpo" tw="flex flex-col gap-5 px-5 py-4">${
    d.catalogo
      ? `<div class="ui-orc-editor__escolha" tw="grid gap-3"><div class="ui-orc-editor__catalogo" tw="grid gap-2 rounded-lg border border-border bg-surface/50 p-3">${campo({ rotulo: 'Buscar no catálogo', valor: d.busca, dica: 'Nome do produto ou serviço', cursor: d.foco === 'busca', estado: d.foco === 'busca' ? 'foco' : '', classe: 'ui-orc-editor__busca' })}${junta(d.achados, (a) => `<div class="ui-orc-editor__achado" tw="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-medium"><span class="ui-orc-editor__achado-nome" tw="">${esc(a.nome)}</span><span class="ui-orc-editor__achado-preco" tw="text-xs text-muted-foreground tabular-nums">${dinheiro(a.preco)}</span></div>`)}</div><div class="ui-orc-editor__avulso" tw="flex">${botao({ tipo: 'contorno', icone: 'plus', texto: 'Adicionar item avulso' })}</div></div>`
      : ''
  }${junta(
    s.itens,
    (i) =>
      `<div class="ui-orc-item" tw="flex flex-col gap-3 rounded-lg border border-border bg-card p-3"><div class="ui-orc-item__nome" tw="flex items-start gap-2">${campo({ rotulo: 'Nome do item', obrigatorio: true, valor: i.nome, ajuda: 'Item do catálogo.', classe: 'ui-orc-item__campo' })}${botao({ tipo: 'fantasma', tamanho: 'icone', icone: 'trash-2', classe: 'ui-orc-item__tirar' })}</div><div class="ui-orc-item__numeros" tw="grid grid-cols-4 gap-3">${campo(
        {
          rotulo: 'Quantidade',
          obrigatorio: true,
          valor: i.quantidade,
          cursor: d.foco === 'quantidade',
          estado: d.foco === 'quantidade' ? 'foco' : '',
          classe: 'ui-orc-item__quantidade',
        },
      )}${campo({ rotulo: 'Preço unitário (R$)', obrigatorio: true, valor: numeroBr(i.preco), classe: 'ui-orc-item__preco' })}${campo({ rotulo: 'Desconto (%)', valor: i.desconto || '', dica: '0', classe: 'ui-orc-item__desconto' })}<div class="ui-orc-item__total" tw="grid content-start gap-1.5"><span class="ui-orc-item__rotulo" tw="text-sm leading-none font-medium">Total do item</span><p class="ui-orc-item__valor" tw="flex h-9 items-center text-sm font-semibold tabular-nums">${dinheiro(i.total)}</p></div></div>${
        acima
          ? `<p class="ui-orc-item__aviso" tw="text-xs text-warning-foreground">Este desconto passa do teto de ${esc(d.teto)}%.</p>`
          : ''
      }</div>`,
  )}<div class="ui-orc-editor__dupla" tw="grid grid-cols-2 gap-3">${campo({
    rotulo: 'Desconto geral (%)',
    valor: d.desconto,
    dica: '0',
    cursor: d.foco === 'desconto',
    estado: d.foco === 'desconto' ? 'foco' : '',
    classe: 'ui-orc-editor__desconto',
  })}${campo({ rotulo: 'Válido até', obrigatorio: true, tipo: 'data', valor: d.validade, classe: 'ui-orc-editor__validade' })}</div>${
    d.observacoes
      ? campo({
          rotulo: 'Observações',
          tipo: 'area',
          valor: typeof d.observacoes === 'string' ? d.observacoes : '',
          ajuda: `${typeof d.observacoes === 'string' ? d.observacoes.length : 0}/500 caracteres`,
        })
      : ''
  }<p class="ui-orc-editor__teto" tw="text-sm text-muted-foreground">Teto de desconto definido pelo dono: <strong class="ui-orc-editor__teto-valor" tw="font-semibold text-foreground">${esc(d.teto)}%</strong>.</p>${
    acima
      ? avisoTeto({ teto: d.teto, itens: d.itens.map((i) => i.nome).join(', '), largura: '100%' })
      : ''
  }</div><div class="ui-orc-editor__rodape" tw="grid grid-cols-[1fr_auto] items-end gap-3 border-t border-border bg-surface px-5 py-3"><div class="ui-orc-editor__contas" tw="grid gap-0.5 text-sm"><p class="ui-orc-editor__conta" tw="flex justify-between gap-4 text-muted-foreground"><span class="ui-orc-editor__legenda" tw="">Subtotal</span><span class="ui-orc-editor__subtotal" tw="tabular-nums">${dinheiro(s.bruto)}</span></p>${
    s.bruto - s.total > 0.004
      ? `<p class="ui-orc-editor__conta"><span class="ui-orc-editor__legenda">Descontos</span><span class="ui-orc-editor__descontos" tw="tabular-nums">− ${dinheiro(s.bruto - s.total)}</span></p>`
      : ''
  }<p class="ui-orc-editor__final" tw="flex justify-between gap-4 text-base font-semibold"><span class="ui-orc-editor__legenda">Total (prévia)</span><span class="ui-orc-editor__total" tw="tabular-nums">${dinheiro(s.total)}</span></p></div><div class="ui-orc-editor__acoes" tw="flex gap-2">${botao({ tipo: 'contorno', texto: 'Cancelar' })}${botao({ texto: 'Criar orçamento', classe: 'ui-orc-editor__criar' })}</div></div>${botao(
    { tipo: 'fantasma', tamanho: 'icone-sm', icone: 'x', classe: 'ui-dialogo__fechar' },
  )}</div>`;
};

/* ---------- 10: motivo da perda ---------- */
const motivoPerda = (o = {}) => {
  const d = {
    nome: 'Helena Martins',
    escolhido: -1,
    motivos: [
      'Preço acima do orçamento',
      'Fechou com o concorrente',
      'Parou de responder',
      'Adiou a compra',
      'Não temos o produto',
      'Outro',
    ],
    ...o,
  };

  return dialogo({
    titulo: 'Por que perdeu?',
    subtitulo: `"${d.nome}" vai para Perdido. Escolha o motivo e confirme.`,
    classe: 'ui-motivo ' + (d.classe || ''),
    id: d.id,
    estilo: d.estilo,
    conteudo: `<div class="ui-motivo__lista" tw="grid gap-1.5"><p class="ui-motivo__legenda" tw="mb-1.5 text-sm font-medium">Motivo da perda</p>${d.motivos.map((m, i) => `<div class="ui-motivo__opcao${i === d.escolhido ? ' ui-motivo__opcao--escolhida' : ''}" tw="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2.5 text-sm leading-none">${radio({ marcado: i === d.escolhido })}${esc(m)}</div>`).join('')}</div>`,
    rodape:
      botao({ tipo: 'contorno', texto: 'Cancelar' }) +
      botao({ texto: 'Confirmar', classe: 'ui-motivo__confirmar' }),
  });
};

/* ---------- 11: previsão de vendas ---------- */
const previsaoNumeros = (o = {}) => {
  const d = { realizado: 792860, provavel: 707290, tudo: 1197950, vendidos: 27, abertos: 33, ...o };
  const n = (c, r, v, t) =>
    `<div class="ui-previsao__numero ui-previsao__${c}" tw="grid content-start gap-1 p-5"><span class="ui-previsao__rotulo" tw="flex items-center gap-2 text-sm font-medium text-muted-foreground"><span class="ui-previsao__marca" tw="size-2.5 bg-success"></span>${r}</span><span class="ui-previsao__valor" tw="text-3xl font-semibold tracking-tight tabular-nums">${dinheiro(v)}</span><span class="ui-previsao__detalhe" tw="text-xs text-muted-foreground tabular-nums">${t}</span></div>`;

  return `<div class="ui ui-previsao${d.empilhado ? ' ui-previsao--empilhado' : ''}${X(d)}" tw="grid auto-cols-fr grid-flow-col overflow-hidden rounded-xl border border-border bg-card shadow-xs"${A({ largura: d.empilhado ? 380 : 1126, ...d })}>${n('realizado', 'Realizado', d.realizado, `${d.vendidos} negócios no período`)}${n('provavel', 'Valor provável', d.provavel, `${d.abertos} negócios em aberto, pela chance de cada um`)}${n('tudo', 'Se tudo fechar', d.tudo, 'Valor cheio dos negócios em aberto')}</div>`;
};
const passoDoEixo = (max) => {
  const b = max / 4;
  const p = 10 ** Math.floor(Math.log10(b));

  return Math.ceil(b / p / 0.5) * 0.5 * p;
};
const eixo = (v) =>
  v >= 1e6
    ? `R$ ${String(+(v / 1e6).toFixed(1)).replace('.', ',')} mi`
    : v
      ? `R$ ${Math.round(v / 1000)} mil`
      : 'R$ 0';
const grade = (L, topo, base, teto) =>
  [0, 1, 2, 3, 4]
    .map((i) => {
      const y = base - ((base - topo) * i) / 4;

      return `<line class="ui-grafico__guia" tw="" x1="78" x2="${L - 8}" y1="${y}" y2="${y}"/><text class="ui-grafico__eixo" tw="" x="70" y="${y}" dy="0.355em" text-anchor="end">${eixo((teto * i) / 4)}</text>`;
    })
    .join('');
const legenda = (itens) =>
  `<div class="ui-grafico__legenda" tw="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">${junta(itens, ([t, c]) => `<span class="ui-grafico__chave" tw="flex items-center gap-1.5"><span class="ui-grafico__cor ui-grafico__cor--${c}" tw="size-2.5"></span>${t}</span>`)}</div>`;
/** Barras empilhadas por mês. meses: {mes, realizado, provavel, tudo, atual}; `tudo` é o traço. */
const previsaoGrafico = (o = {}) => {
  const d = {
    largura: 1126,
    altura: 288,
    legenda: true,
    meses: [
      { mes: 'nov/26', realizado: 180330 },
      { mes: 'dez/26', realizado: 188170 },
      { mes: 'jan/27', realizado: 200910 },
      { mes: 'fev/27', realizado: 223450, provavel: 190423, tudo: 437150, atual: true },
      { mes: 'mar/27', provavel: 367725, tudo: 610350 },
      { mes: 'abr/27', provavel: 82280, tudo: 242900 },
      { mes: 'mar/27', provavel: 66860, tudo: 131000 },
    ],
    ...o,
  };
  const L = d.largura;
  const topo = 12;
  const base = d.altura - 30;
  const teto =
    d.teto ||
    passoDoEixo(
      Math.max(
        ...d.meses.map((m) => Math.max(m.tudo || 0, (m.realizado || 0) + (m.provavel || 0))),
      ),
    ) * 4;
  const faixa = (L - 86) / d.meses.length;
  const bl = Math.min(36, faixa * 0.8);
  const y = (v) => base - (v / teto) * (base - topo);
  const corpo = d.meses.map((m, i) => {
    const cx = 78 + faixa * (i + 0.5);
    const r = m.realizado || 0;
    const p = m.provavel || 0;
    const t = m.tudo || r + p;

    return `${m.atual ? `<rect class="ui-grafico__atual" tw="" x="${78 + faixa * i}" y="${topo}" width="${faixa}" height="${base - topo}"/>` : ''}<g class="ui-grafico__mes" tw="" data-mes="${esc(m.mes)}">${r ? `<rect class="ui-grafico__barra ui-grafico__barra--realizado" tw="" x="${cx - bl / 2}" y="${y(r)}" width="${bl}" height="${base - y(r)}"/>` : ''}${p ? `<rect class="ui-grafico__barra ui-grafico__barra--provavel" x="${cx - bl / 2}" y="${y(r + p)}" width="${bl}" height="${y(r) - y(r + p)}"/>` : ''}<line class="ui-grafico__traco" tw="" x1="${cx - 9}" x2="${cx + 9}" y1="${y(t)}" y2="${y(t)}"/></g><text class="ui-grafico__eixo" x="${cx}" y="${base + 8}" dy="0.71em" text-anchor="middle">${esc(m.mes)}</text>`;
  });
  const fundo = corpo
    .map((c) => (c.match(/^<rect class="ui-grafico__atual"[^>]*>/) || [''])[0])
    .join('');

  return `<div class="ui ui-grafico ui-grafico--previsao${X(d)}" tw="grid gap-3"${A(d)}><svg class="ui-grafico__tela" tw="" width="${L}" height="${d.altura}" viewBox="0 0 ${L} ${d.altura}">${fundo}${grade(L, topo, base, teto)}${corpo.map((c) => c.replace(/^<rect class="ui-grafico__atual"[^>]*>/, '')).join('')}</svg>${
    d.legenda
      ? legenda([
          ['Realizado', 'realizado'],
          ['Valor provável', 'provavel'],
          ['Se tudo fechar', 'tudo'],
          ['Mês atual', 'atual'],
        ])
      : ''
  }</div>`;
};
/** Acerto da previsão: porcentagem grande e a leitura em texto. */
const acerto = (o = {}) => {
  const d = {
    porcento: 96,
    situacao: 'Dentro do esperado',
    faixa: 'Entre 80% e 120% do previsto.',
    texto:
      'Em novembro, na primeira semana, a previsão era de R$ 209.281,25; realizou R$ 200.910,00 (96%).',
    ...o,
  };

  return `<section class="ui ui-acerto${X(d)}" tw="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-6 gap-y-3 rounded-xl border border-border bg-card p-5 shadow-xs"${A({ largura: 1126, ...d })}><p class="ui-acerto__numero" tw="text-5xl font-semibold tracking-tight tabular-nums">${esc(d.porcento)}%</p><div class="ui-acerto__textos" tw="grid gap-1.5 text-sm"><p class="ui-acerto__situacao" tw="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">${selo({ tom: d.tom || 'sucesso', texto: d.situacao })}${esc(d.faixa)}</p><p class="ui-acerto__leitura" tw="text-foreground">${esc(d.texto)}</p><p class="ui-acerto__nota" tw="text-xs text-muted-foreground">O acerto da previsão é o realizado dividido pelo previsto. O previsto é a previsão salva na primeira segunda-feira do mês e não muda depois.</p></div></section>`;
};
/** Previsto x realizado. meses: {mes, previsto, realizado}. A porcentagem é calculada. */
const acertoGrafico = (o = {}) => {
  const d = {
    largura: 1126,
    altura: 320,
    legenda: true,
    meses: [
      { mes: 'ago/26' },
      { mes: 'set/26', previsto: 218845, realizado: 155380 },
      { mes: 'out/26', previsto: 127305, realizado: 150220 },
      { mes: 'nov/26', previsto: 214680, realizado: 180330 },
      { mes: 'dez/26', previsto: 172630, realizado: 188170 },
      { mes: 'jan/27', previsto: 209281, realizado: 200910 },
    ],
    ...o,
  };
  const L = d.largura;
  const topo = 36;
  const base = d.altura - 30;
  const teto =
    d.teto ||
    passoDoEixo(Math.max(...d.meses.map((m) => Math.max(m.previsto || 0, m.realizado || 0)))) * 4;
  const faixa = (L - 86) / d.meses.length;
  const bl = Math.min(28, faixa * 0.38);
  const y = (v) => base - (v / teto) * (base - topo);
  const corpo = junta(d.meses, (m) => {
    const i = d.meses.indexOf(m);
    const cx = 78 + faixa * (i + 0.5);
    const tem = m.previsto && m.realizado;
    const pc = tem ? Math.round((m.realizado / m.previsto) * 100) : 0;
    const b = (v, x, c) =>
      `<rect class="ui-grafico__barra ui-grafico__barra--${c}" x="${x}" y="${y(v)}" width="${bl}" height="${base - y(v)}"/>`;

    return `<g class="ui-grafico__mes" data-mes="${esc(m.mes)}">${tem ? `${b(m.previsto, cx - bl - 0.55, 'provavel')}${b(m.realizado, cx + 1.45, 'realizado')}<text class="ui-grafico__porcento${pc < 80 || pc > 120 ? ' ui-grafico__porcento--fora' : ''}" tw="" x="${cx}" y="${y(Math.max(m.previsto, m.realizado)) - 6}" text-anchor="middle">${pc}%</text>` : `<text class="ui-grafico__sem" tw="" x="${cx}" y="${base - 16}" text-anchor="middle">Sem dados<tspan x="${cx}" dy="10">ainda</tspan></text>`}</g><text class="ui-grafico__eixo" x="${cx}" y="${base + 8}" dy="0.71em" text-anchor="middle">${esc(m.mes)}</text>`;
  });

  return `<div class="ui ui-grafico ui-grafico--acerto${X(d)}"${A(d)}><svg class="ui-grafico__tela" width="${L}" height="${d.altura}" viewBox="0 0 ${L} ${d.altura}">${grade(L, topo, base, teto)}${corpo}</svg>${
    d.legenda
      ? legenda([
          ['Previsto', 'provavel'],
          ['Realizado', 'realizado'],
        ])
      : ''
  }</div>`;
};

/* ---------- 12: busca rápida ---------- */
/** Busca do Ctrl K. Acha páginas, módulos e ações (não busca pessoas). grupos: {titulo, itens:{nome, modulo, ic}}. */
const busca = (o = {}) => {
  const d = {
    texto: 'prev',
    cursor: true,
    ativo: 0,
    grupos: [
      {
        titulo: 'Navegação',
        itens: [{ nome: 'Previsão de vendas', modulo: 'CRM', ic: 'trending-up' }],
      },
    ],
    ...o,
  };

  void [
    { ic: 'plus' },
    { ic: 'square-kanban' },
    { ic: 'upload' },
    { ic: 'clock' },
    { ic: 'activity' },
    { ic: 'users-round' },
    { ic: 'briefcase-business' },
    { ic: 'calendar-days' },
  ];

  let n = -1;

  return `<div class="ui ui-busca${X(d)}" tw="flex flex-col overflow-hidden rounded-xl border border-border bg-popover text-sm text-popover-foreground shadow-lg"${A({ largura: 576, ...d })}><div class="ui-busca__campo" tw="flex items-center gap-3 border-b border-border bg-card/60 px-4 py-3.5">${I('search', 16, 'ui-busca__lupa')}<span class="ui-busca__texto" tw="flex h-6 min-w-0 flex-1 items-center text-sm font-medium whitespace-pre text-foreground">${d.texto ? `<span class="ui-busca__valor" tw="">${esc(d.texto)}</span>` : ''}${d.cursor ? barra() : ''}${d.texto ? '' : '<span class="ui-busca__dica" tw="text-muted-foreground">Ir para página, módulo ou ação…</span>'}</span>${d.texto ? `<span class="ui-busca__limpar" tw="inline-flex size-6 items-center justify-center text-muted-foreground">${I('x', 14)}</span>` : ''}${tecla({ texto: 'Esc' })}</div><div class="ui-busca__lista" tw="grid gap-3 p-2">${junta(
    d.grupos,
    (g) =>
      `<div class="ui-busca__grupo" tw="grid gap-0.5"><p class="ui-busca__titulo" tw="eyebrow px-2.5 pt-1 pb-1 text-muted-foreground/80">${esc(g.titulo)}</p>${junta(
        g.itens,
        (i) => {
          n += 1;

          const at = n === d.ativo;

          return `<div class="ui-busca__item${at ? ' ui-busca__item--ativo' : ''}" tw="relative flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-sm"><span class="ui-busca__achado" tw="flex min-w-0 flex-1 items-center gap-3"><span class="ui-busca__icone" tw="inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-border/70 bg-surface text-muted-foreground">${I(i.ic || 'arrow-right', 14)}</span><span class="ui-busca__nomes" tw="flex min-w-0 items-baseline gap-2"><span class="ui-busca__nome" tw="truncate font-medium text-foreground">${esc(i.nome)}</span><span class="ui-busca__modulo" tw="shrink-0 rounded-md bg-muted/70 px-1.5 py-0.5 text-2xs font-medium text-muted-foreground">${esc(i.modulo)}</span></span></span>${at ? I('corner-down-left', 14, 'ui-busca__enter') : ''}</div>`;
        },
      )}</div>`,
  )}</div><div class="ui-busca__rodape" tw="flex items-center justify-between gap-3 border-t border-border bg-surface/80 px-4 py-2.5 text-2xs text-muted-foreground"><span class="ui-busca__teclas" tw="flex items-center gap-3"><span class="ui-busca__tecla" tw="inline-flex items-center gap-1">${tecla({ texto: '↑' })}${tecla({ texto: '↓' })}navegar</span><span class="ui-busca__tecla">${tecla({ texto: '↵' })}abrir</span></span><span class="ui-busca__tecla ui-busca__tecla--fim">${tecla({ texto: '?' })}atalhos</span></div></div>`;
};
