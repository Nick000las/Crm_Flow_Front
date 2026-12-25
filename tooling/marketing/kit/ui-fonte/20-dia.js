/* eslint-disable no-undef, no-unused-vars -- pedaços de um arquivo só, juntados por ui-montar.mjs */
/* ---------- 6: tarefas ---------- */
/** estado: aberta | atrasada | feita. tipo: Ligação, Tarefa, Reunião, E-mail, WhatsApp… */
const tarefa = (o = {}) => {
  const d = {
    tipo: 'Ligação',
    titulo: 'Confirmar a grade de tamanhos dos uniformes',
    quando: '11/02/2027',
    quem: 'Camila Rocha',
    estado: 'aberta',
    acoes: true,
    ...o,
  };
  const feita = d.estado === 'feita';
  const q = { aberta: '', atrasada: 'Atrasada · ', feita: 'Concluída em ' }[d.estado] || '';

  return `<div class="ui ui-tarefa ui-tarefa--${d.estado}${X(d)}" tw="flex gap-3 py-3 text-sm"${A(d)}>${caixa({ marcada: feita, classe: 'ui-tarefa__caixa' })}<div class="ui-tarefa__textos" tw="grid min-w-0 flex-1 gap-1"><div class="ui-tarefa__linha" tw="flex flex-wrap items-center gap-2">${selo({ tom: 'tipo', texto: d.tipo, classe: 'ui-tarefa__tipo' })}<p class="ui-tarefa__titulo" tw="relative min-w-0 text-sm font-medium">${esc(d.titulo)}<span class="ui-tarefa__risco" tw="absolute top-1/2 left-0 h-px w-full origin-left scale-x-0 bg-muted-foreground"></span></p></div>${
    d.notas ? `<p class="ui-tarefa__notas" tw="text-sm">${esc(d.notas)}</p>` : ''
  }<p class="ui-tarefa__quando" tw="flex gap-x-2 text-xs text-muted-foreground"><span class="ui-tarefa__data" tw="tabular-nums">${q}${esc(d.quando)}</span>${d.quem ? `<span class="ui-tarefa__quem" tw="">· ${esc(d.quem)}</span>` : ''}</p></div>${
    d.acoes
      ? `<span class="ui-tarefa__acoes" tw="flex shrink-0 items-start">${botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'pencil' })}${botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'trash-2' })}</span>`
      : ''
  }</div>`;
};
/** Lista de tarefas com o título da seção ("Em aberto"). */
const tarefas = (o = {}) => {
  const d = {
    titulo: 'Em aberto',
    itens: [
      { estado: 'atrasada' },
      { tipo: 'Reunião', titulo: 'Fechar a condição de pagamento', quando: '16/02/2027' },
    ],
    ...o,
  };

  return `<div class="ui ui-tarefas${X(d)}" tw="grid gap-2"${A({ largura: 608, ...d })}><h3 class="ui-tarefas__titulo" tw="eyebrow px-0.5 text-muted-foreground">${esc(d.titulo)}</h3><div class="ui-tarefas__lista" tw="surface-subtle px-3.5">${junta(d.itens, tarefa)}</div></div>`;
};
const novaTarefa = (o = {}) => {
  const d = { tipo: 'Tarefa', titulo: '', notas: '', quando: '', ...o };

  return dialogo({
    titulo: 'Criar tarefa',
    subtitulo: 'O próximo passo com este lead.',
    classe: 'ui-nova-tarefa ' + (d.classe || ''),
    id: d.id,
    estilo: d.estilo,
    conteudo:
      campo({
        rotulo: 'Tipo',
        obrigatorio: true,
        tipo: 'select',
        valor: d.tipo,
        classe: 'ui-nova-tarefa__tipo',
      }) +
      campo({
        rotulo: 'Título',
        obrigatorio: true,
        valor: d.titulo,
        dica: 'Ex.: Ligar para apresentar a proposta',
        cursor: d.foco === 'titulo',
        estado: d.foco === 'titulo' ? 'foco' : '',
        classe: 'ui-nova-tarefa__titulo',
      }) +
      campo({ rotulo: 'Notas', tipo: 'area', valor: d.notas, classe: 'ui-nova-tarefa__notas' }) +
      `<div class="ui-nova-tarefa__quando" tw="grid gap-2">${campo({ rotulo: 'Agendada para', tipo: 'data', valor: d.quando || 'dd/mm/aaaa, --:--', classe: 'ui-nova-tarefa__data' })}<div class="ui-nova-tarefa__atalhos" tw="flex gap-1.5">${junta(['Hoje', 'Amanhã', 'Em 3 dias'], (t) => botao({ tipo: 'contorno', tamanho: 'xs', texto: t }))}</div></div>`,
    rodape:
      botao({ tipo: 'contorno', texto: 'Cancelar' }) +
      botao({ texto: 'Criar tarefa', classe: 'ui-nova-tarefa__criar' }),
  });
};

/* ---------- 7: Início ---------- */
const PAINEIS = {
  atrasados: {
    titulo: 'Negócios atrasados',
    ic: 'calendar-clock',
    link: 'Ver todos',
    linhas: [
      { nome: 'Daniela Furtado', detalhe: 'Venceu há 9 dias · Proposta enviada', valor: 14400 },
      { nome: 'Leandro Vidal', detalhe: 'Venceu há 3 dias · Negociação', valor: 67800 },
      { nome: 'André Vasques', detalhe: 'Venceu há 2 dias · Fechamento', valor: 19800 },
    ],
  },
  esfriando: {
    titulo: 'Leads esfriando',
    ic: 'snowflake',
    link: 'Ver todos',
    linhas: [
      { nome: 'César Pinheiro', detalhe: 'Esfriando há 7 dias' },
      { nome: 'Carolina Duarte', detalhe: 'Esfriando há 5 dias' },
    ],
  },
  agenda: {
    titulo: 'Agenda de hoje',
    ic: 'calendar-days',
    link: 'Ver agenda',
    linhas: [
      { hora: '14:00', nome: 'Fernanda Rios', detalhe: 'Reunião comercial · Camila Rocha' },
      { hora: '15:30', nome: 'César Pinheiro', detalhe: 'Visita técnica · Rafael Nunes' },
    ],
  },
  conversas: {
    titulo: 'Conversas para atender',
    ic: 'inbox',
    link: 'Ver conversas',
    vazio: 'Nenhuma conversa esperando a equipe.',
  },
  funil: {
    titulo: 'Funil Vendas',
    ic: 'funnel',
    link: 'Abrir funil',
    barras: [
      ['Novo contato', 10],
      ['Qualificação', 11],
      ['Proposta enviada', 9],
      ['Negociação', 6],
      ['Fechamento', 4],
    ],
  },
};
/** Painel do Início. tipo: atrasados | esfriando | agenda | conversas | funil. */
const painel = (o = {}) => {
  const d = { ...PAINEIS[o.tipo || 'atrasados'], ...o };
  const max = d.barras ? Math.max(...d.barras.map((b) => b[1])) : 0;

  return `<section class="ui ui-painel ui-painel--${o.tipo || 'atrasados'}${X(d)}" tw="min-w-0 overflow-hidden rounded-xl border border-border bg-card text-sm text-card-foreground shadow-xs"${A({ largura: 384, ...d })}><div class="ui-painel__cabeca" tw="flex min-h-12 items-center justify-between gap-3 py-1.5 pr-2 pl-4"><h2 class="ui-painel__titulo" tw="flex min-w-0 items-center gap-2 text-sm font-semibold">${I(d.ic, 16, 'ui-painel__icone')}${esc(d.titulo)}</h2>${botao(
    { tipo: 'fantasma', tamanho: 'sm', texto: d.link, iconeFim: 'arrow-right' },
  )}</div>${
    d.barras
      ? `<div class="ui-painel__barras" tw="border-t border-border py-2">${junta(d.barras, ([n, q]) => `<div class="ui-painel__etapa" tw="flex min-h-9 items-center gap-3 px-4 py-1"><span class="ui-painel__etapa-nome" tw="block w-2/5 min-w-0 truncate text-sm">${esc(n)}</span><span class="ui-painel__trilho" tw="h-2 flex-1 overflow-hidden rounded-full bg-muted"><span class="ui-painel__barra" tw="block h-full origin-left rounded-full bg-primary" style="width:${Math.round((q / max) * 100)}%"></span></span><span class="ui-painel__quanto" tw="w-8 shrink-0 text-right text-sm font-medium tabular-nums">${q}</span></div>`)}</div>`
      : d.linhas
        ? junta(
            d.linhas,
            (l) =>
              `<div class="ui-painel__linha" tw="flex min-h-14 items-center gap-3 border-t border-border px-4 py-2">${l.hora ? `<span class="ui-painel__hora" tw="w-12 shrink-0 text-sm font-medium tabular-nums">${esc(l.hora)}</span>` : ''}<span class="ui-painel__textos" tw="grid min-w-0 flex-1 gap-0.5"><span class="ui-painel__nome" tw="block truncate text-sm font-medium">${esc(l.nome)}</span><span class="ui-painel__detalhe" tw="block truncate text-xs text-muted-foreground">${esc(l.detalhe)}</span></span>${l.valor !== undefined ? `<span class="ui-painel__valor" tw="shrink-0 text-sm font-medium tabular-nums">${dinheiro(l.valor)}</span>` : ''}</div>`,
          )
        : `<p class="ui-painel__vazio" tw="border-t border-border px-4 py-3.5 text-sm text-muted-foreground">${esc(d.vazio)}</p>`
  }</section>`;
};
/** Faixa com os números do dia. */
const indicadores = (o = {}) => {
  const d = {
    itens: [
      { titulo: 'Esperando a equipe', numero: 0, detalhe: '0 conversas suas', ic: 'inbox' },
      {
        titulo: 'Negócios atrasados',
        numero: 3,
        detalhe: 'Data prevista já passou',
        ic: 'calendar-clock',
        alerta: true,
      },
      {
        titulo: 'Leads esfriando',
        numero: 2,
        detalhe: 'Sem contato há dias',
        ic: 'snowflake',
        alerta: true,
      },
      { titulo: 'Agenda de hoje', numero: 0, detalhe: '', ic: 'calendar-days' },
    ],
    ...o,
  };

  return `<div class="ui ui-indicadores${X(d)}" tw="grid auto-cols-fr grid-flow-col gap-px overflow-hidden rounded-xl border border-border bg-border text-sm shadow-xs"${A({ largura: d.itens.length * 285, ...d })}>${junta(d.itens, (i) => `<div class="ui-indicador" tw="flex min-w-0 items-start justify-between gap-3 bg-card p-4"><span class="ui-indicador__textos" tw="grid min-w-0 gap-1"><span class="ui-indicador__titulo" tw="text-xs font-medium text-muted-foreground">${esc(i.titulo)}</span><span class="ui-indicador__numero" tw="text-2xl font-semibold tracking-tight tabular-nums">${esc(i.numero)}</span><span class="ui-indicador__detalhe" tw="min-h-4 text-xs text-muted-foreground">${esc(i.detalhe)}</span></span><span class="ui-indicador__icone${i.alerta ? ' ui-indicador__icone--alerta' : ''}" tw="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">${I(i.ic, 16)}</span></div>`)}</div>`;
};

/* ---------- 8: histórico ---------- */
const evento = (o = {}) =>
  `<div class="ui ui-evento${X(o)}" tw="grid gap-0.5 rounded-lg border border-border bg-surface/60 px-3 py-2.5"${A(o)}><p class="ui-evento__topo" tw="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">${selo({ texto: o.tipo || 'Atividades', classe: 'ui-evento__tipo' })}<span class="ui-evento__data" tw="">${esc(o.data)}</span></p><p class="ui-evento__texto" tw="text-sm text-foreground">${esc(o.texto)}</p></div>`;
/** Linha do tempo da pessoa. Tipos reais: Conversas, Atividades, Agendamentos, Orçamentos, Formulários. */
const historico = (o = {}) => {
  const d = {
    cabeca: true,
    itens: [
      {
        tipo: 'Agendamentos',
        data: '15/02/2027, 14:30',
        texto: 'Agendamento de Reunião comercial (aguardando confirmação)',
      },
      { tipo: 'Atividades', data: '10/02/2027, 15:35', texto: 'Retorno do Ricardo' },
      { tipo: 'Orçamentos', data: '05/02/2027, 10:40', texto: 'Orçamento nº 2 (enviado)' },
    ],
    ...o,
  };

  return `<section class="ui ui-historico${X(d)}" tw="grid gap-4 text-sm"${A({ largura: 608, ...d })}>${d.cabeca ? `<div class="ui-historico__cabeca" tw="grid gap-0.5"><h3 class="ui-historico__titulo" tw="text-sm font-semibold text-foreground">Linha do tempo da pessoa</h3><p class="ui-historico__sub" tw="text-xs text-muted-foreground">Conversas, atividades, agendamentos, orçamentos e formulários, do mais recente ao mais antigo.</p></div>` : ''}<div class="ui-historico__lista" tw="grid gap-2">${junta(d.itens, evento)}</div></section>`;
};
/** Aba "Alterações": quem mudou o quê. mudancas: [campo, antes, depois]. */
const alteracoes = (o = {}) => {
  const d = {
    itens: [
      {
        titulo: 'Camila Rocha alterou',
        data: '10/02/2027',
        mudancas: [['Etapa', 'Qualificação', 'Proposta enviada']],
      },
      {
        titulo: 'Camila Rocha alterou',
        data: '01/02/2027',
        mudancas: [['Etapa', 'Novo contato', 'Qualificação']],
      },
      {
        titulo: 'Camila Rocha alterou',
        data: '24/01/2027',
        mudancas: [['Data prevista de fechamento', '', '01/03/2027']],
      },
      { titulo: 'Criado por Camila Rocha', data: '15/01/2027' },
    ],
    ...o,
  };

  return `<div class="ui ui-alteracoes${X(d)}" tw="relative pl-1 text-sm"${A({ largura: 608, ...d })}><span class="ui-alteracoes__fio" tw="absolute top-0 bottom-0 left-1 w-px origin-top bg-border"></span>${junta(d.itens, (i) => `<div class="ui-alteracao" tw="relative grid gap-1 pt-0.5 pb-5 pl-5"><span class="ui-alteracao__ponto" tw="absolute top-2 left-[-3px] size-2 rounded-full bg-primary/80 ring-2 ring-background"></span><p class="ui-alteracao__titulo" tw="text-sm font-medium">${esc(i.titulo)}</p><p class="ui-alteracao__data" tw="text-xs text-muted-foreground tabular-nums">${esc(i.data)}</p>${junta(i.mudancas, ([c, a, b]) => `<p class="ui-alteracao__mudanca" tw="text-sm"><span class="ui-alteracao__campo" tw="text-muted-foreground">${esc(c)}:</span> <span class="ui-alteracao__antes${a ? '' : ' ui-alteracao__antes--vazio'}" tw="">${esc(a || 'vazio')}</span> → <span class="ui-alteracao__depois" tw="">${esc(b)}</span></p>`)}</div>`)}</div>`;
};
