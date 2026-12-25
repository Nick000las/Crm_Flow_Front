/* eslint-disable no-undef, no-unused-vars -- pedaços de um arquivo só, juntados por ui-montar.mjs */
/* ---------- 22 a 24: conversa e bot ---------- */
const TIQUE = { pendente: 'clock', enviado: 'check', entregue: 'check-check', lido: 'check-check' };

void [{ ic: 'clock' }, { ic: 'check' }, { ic: 'check-check' }];

/** Mensagem. de: cliente | equipe | bot. tique: pendente | enviado | entregue | lido. `fonte` mostra "Ver fonte". */
const bolha = (o = {}) => {
  const d = {
    de: 'cliente',
    texto: 'Oi! Sobre as 40 cadeiras do segundo andar, elas vêm montadas?',
    hora: '20:08',
    ...o,
  };
  const sai = d.de !== 'cliente';
  const t = d.tique || (sai ? 'lido' : '');

  return `<div class="ui ui-bolha ui-bolha--${sai ? 'sai' : 'entra'}${X(d)}" tw="flex flex-col gap-1"${A(d)}><div class="ui-bolha__caixa" tw="grid max-w-[min(512px,85%)] gap-1 rounded-xl border px-3 py-2">${sai ? `<p class="ui-bolha__autor" tw="text-2xs font-medium text-muted-foreground">${esc(d.autor || (d.de === 'bot' ? 'Lia' : 'Camila Rocha'))}</p>` : ''}<p class="ui-bolha__texto" tw="text-sm leading-relaxed whitespace-pre-wrap">${esc(d.texto)}</p><div class="ui-bolha__pe" tw="flex min-h-6.5 items-center justify-end gap-1 text-2xs text-muted-foreground tabular-nums">${d.fonte ? botao({ tipo: 'fantasma', tamanho: 'xs', icone: 'quote', texto: 'Ver fonte', classe: 'ui-bolha__fonte' }) : ''}<span class="ui-bolha__hora" tw="">${esc(d.hora)}</span>${t ? I(TIQUE[t], 14, `ui-bolha__tique ui-bolha__tique--${t}`) : ''}</div></div></div>`;
};
/** Linha de acontecimento no meio da conversa. ic: shuffle | hand | user-check. */
const acontecimento = (o = {}) => {
  const d = {
    ic: 'shuffle',
    texto: 'Atribuída automaticamente a Bianca Prado',
    detalhe: 'Responsável pelo cliente',
    hora: '20:08',
    ...o,
  };

  void [{ ic: 'bot-off' }, { ic: 'bot' }, { ic: 'hand' }, { ic: 'user-check' }];

  return `<div class="ui ui-acontecimento${X(d)}" tw="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground"${A(d)}>${I(d.ic, 14)}<span class="ui-acontecimento__texto" tw="">${esc(d.texto)}${d.detalhe ? `: <span class="ui-acontecimento__detalhe" tw="text-foreground">${esc(d.detalhe)}</span>` : ''}</span><span class="ui-acontecimento__hora" tw="text-2xs tabular-nums">${esc(d.hora)}</span></div>`;
};
const dia = (o = {}) =>
  `<div class="ui ui-dia${X(o)}" tw="flex justify-center py-1"${A(o)}><span class="ui-dia__nome" tw="meta-label rounded-full border border-border bg-background px-2.5 py-0.5 text-muted-foreground">${esc(o.texto || 'Hoje')}</span></div>`;
const RESPOSTAS = [
  {
    atalho: 'entrega',
    titulo: 'Confirmar a entrega',
    texto: 'Sua entrega está confirmada. Alguém pode receber no local entre 8h e 12h?',
  },
  {
    atalho: 'obrigado',
    titulo: 'Encerramento',
    texto: 'Obrigado pela compra, {{primeiro_nome}}! Qualquer coisa, é só responder esta mensagem.',
  },
  {
    atalho: 'ola',
    titulo: 'Boas-vindas',
    texto:
      'Oi, {{primeiro_nome}}! Aqui é {{atendente}}, da Aurora Distribuidora. Como posso ajudar?',
  },
  {
    atalho: 'orcamento',
    titulo: 'Orçamento enviado',
    texto:
      '{{primeiro_nome}}, acabei de enviar o orçamento. Ele vale por 10 dias. Posso reservar os itens para você?',
  },
];
/** Menu aberto pela "/" no campo. */
const respostasRapidas = (o = {}) => {
  const d = { itens: RESPOSTAS, ativo: 0, ...o };

  return `<div class="ui ui-respostas${X(d)}" tw="overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-md"${A({ largura: 584, ...d })}><div class="ui-respostas__lista" tw="grid py-1">${d.itens.map((r, i) => `<div class="ui-resposta${i === d.ativo ? ' ui-resposta--ativa' : ''}" tw="grid gap-0.5 px-3 py-1.5 text-sm"><span class="ui-resposta__topo" tw="flex min-w-0 items-center gap-2">${I('zap', 14, 'ui-resposta__icone')}<span class="ui-resposta__atalho" tw="font-medium">/${esc(r.atalho)}</span><span class="ui-resposta__titulo" tw="truncate text-muted-foreground">${esc(r.titulo)}</span></span><span class="ui-resposta__texto" tw="block truncate pl-5.5 text-xs text-muted-foreground">${esc(r.texto)}</span></div>`).join('')}</div></div>`;
};
/** Campo de resposta. texto + cursor. `simples` esconde a linha do assistente e a dica. */
const compositor = (o = {}) => {
  const d = { texto: '', ate: 'amanhã, 20:09', ...o };

  return `<div class="ui ui-compositor${d.foco ? ' ui-compositor--foco' : ''}${X(d)}" tw="grid gap-1.5 text-sm"${A({ largura: 584, ...d })}><div class="ui-compositor__linha" tw="flex items-end gap-2">${
    d.simples
      ? ''
      : junta(['paperclip', 'mic', 'folder-open'], (i) =>
          botao({ tipo: 'fantasma', tamanho: 'icone', icone: i }),
        ) +
        botao({
          tipo: 'fantasma',
          tamanho: 'sm',
          icone: 'sticky-note',
          texto: 'Nota interna',
          classe: 'ui-compositor__nota',
        })
  }<span class="ui-compositor__campo" tw="block min-h-10 min-w-0 flex-1 rounded-lg border border-border bg-card px-3 py-2 text-sm whitespace-pre-wrap text-foreground shadow-xs"><span class="ui-compositor__texto" tw="">${esc(d.texto)}</span>${d.foco ? barra() : ''}${d.texto ? '' : '<span class="ui-compositor__dica" tw="text-muted-foreground">Escreva uma resposta…</span>'}</span>${botao({ icone: 'send-horizontal', texto: 'Enviar', estado: d.texto ? '' : 'desligado', classe: 'ui-compositor__enviar' })}</div>${
    d.simples
      ? ''
      : `<div class="ui-compositor__ajuda" tw="flex items-center gap-1.5">${botao({ tipo: 'contorno', tamanho: 'xs', icone: 'sparkles', texto: 'Sugerir resposta', estado: d.texto ? 'desligado' : '' })}${botao({ tipo: 'contorno', tamanho: 'xs', icone: 'wand-sparkles', texto: 'Melhorar texto', estado: d.texto ? '' : 'desligado' })}${botao({ tipo: 'contorno', tamanho: 'xs', icone: 'book-open-text', texto: 'Consultar a base' })}</div><p class="ui-compositor__prazo" tw="text-2xs text-muted-foreground">Resposta livre até ${esc(d.ate)}. Ctrl + Enter envia. Anexe, arraste ou cole uma imagem, áudio ou PDF. Digite / para usar uma resposta rápida.</p>`
  }</div>`;
};

void [{ ic: 'paperclip' }, { ic: 'mic' }, { ic: 'folder-open' }];

/** Rascunho do bot esperando a equipe. estado: '' | editando. */
const rascunhoBot = (o = {}) => {
  const d = {
    texto:
      'Dá, sim. A gente divide a entrega e cada etapa leva 5 dias úteis a partir da confirmação. Qual a melhor data para receber as 20 primeiras?',
    teclas: true,
    ...o,
  };
  const k = (t) => (d.teclas ? t : '');

  return `<div class="ui ui-rascunho${X(d)}" tw="surface-subtle flex flex-col gap-2 p-3 text-sm"${A({ largura: 584, ...d })}><div class="ui-rascunho__topo" tw="flex items-center justify-between gap-2"><h3 class="ui-rascunho__titulo" tw="flex items-center gap-1.5 text-sm font-semibold">${I('bot', 16, 'ui-rascunho__icone')}Rascunho do bot</h3>${selo({ tom: 'contorno', texto: 'Aguardando aprovação', classe: 'ui-rascunho__selo' })}</div><p class="ui-rascunho__texto" tw="text-sm leading-relaxed whitespace-pre-wrap text-foreground">${esc(d.texto)}</p><div class="ui-rascunho__acoes" tw="flex items-center gap-2">${botao(
    {
      tamanho: 'sm',
      icone: 'check',
      texto: 'Aprovar',
      tecla: k('A'),
      classe: 'ui-rascunho__aprovar',
    },
  )}${botao({ tipo: 'contorno', tamanho: 'sm', icone: 'pencil', texto: 'Editar', tecla: k('E'), classe: 'ui-rascunho__editar' })}${botao({ tipo: 'fantasma', tamanho: 'sm', icone: 'hand', texto: 'Assumir', tecla: k('U'), classe: 'ui-rascunho__assumir' })}</div><p class="ui-rascunho__nota" tw="text-2xs text-muted-foreground">Revise antes de enviar. Não há prazo: a resposta espera até alguém decidir.</p></div>`;
};
/** Ação sugerida pelo bot (mover etapa…): Aprovar ou Rejeitar. */
const sugestaoBot = (o = {}) => {
  const d = { texto: 'Mover o negócio para a etapa "Fechamento"', ...o };

  return `<div class="ui ui-sugestao${X(d)}" tw="grid gap-2 text-sm"${A({ largura: 584, ...d })}><div class="ui-sugestao__cabeca" tw="grid gap-0.5"><h3 class="ui-sugestao__titulo" tw="text-sm font-semibold">O bot sugeriu uma ação</h3><p class="ui-sugestao__sub" tw="text-xs text-muted-foreground">Nada acontece até você aprovar. Se rejeitar, diga o motivo: isso ajuda a acertar.</p></div><div class="ui-sugestao__linha" tw="flex items-center justify-between gap-2"><p class="ui-sugestao__texto" tw="min-w-0 flex-1 text-sm font-medium">${esc(d.texto)}</p>${botao({ tamanho: 'sm', icone: 'check', texto: 'Aprovar', classe: 'ui-sugestao__aprovar' })}${botao({ tipo: 'contorno', tamanho: 'sm', icone: 'x', texto: 'Rejeitar', classe: 'ui-sugestao__rejeitar' })}</div></div>`;
};
/** Conversa inteira. itens: {dia}, {acontecimento:{}}, {nota:{}}, ou dados de bolha. rodape: 'compositor' | 'rascunho' | 'respostas' | ''. */
const conversa = (o = {}) => {
  const d = {
    nome: 'Marina Couto',
    telefone: '+55 (11) 90000-0113',
    canal: 'WhatsApp da Aurora',
    responsavel: 'Bianca Prado',
    etiquetas: [{ texto: 'Orçamento', cor: 'azul' }],
    bot: 'ativo',
    rodape: 'rascunho',
    compositor: {},
    itens: [
      { dia: 'Hoje' },
      { acontecimento: {} },
      {},
      {
        de: 'bot',
        fonte: true,
        texto: 'Vêm, sim: a montagem no local já está inclusa na Cadeira ergonômica Aurora Pro.',
      },
      {
        texto: 'Boa. E dá para receber em duas etapas? 20 agora e 20 no mês que vem',
        hora: '20:09',
      },
    ],
    ...o,
  };
  const calado = d.bot === 'calado';

  return `<section class="ui ui-conversa${X(d)}" tw="flex flex-col overflow-hidden rounded-xl border border-border bg-card text-sm"${A({ largura: 608, ...d })}><header class="ui-conversa__cabeca" tw="flex items-center gap-2 border-b border-border px-3 py-2.5"><div class="ui-conversa__quem" tw="grid min-w-0 flex-1 gap-0.5"><h2 class="ui-conversa__nome" tw="truncate text-sm font-semibold">${esc(d.nome)}</h2><p class="ui-conversa__meta" tw="truncate text-xs text-muted-foreground">${esc(d.telefone)} · ${esc(d.canal)} · Responsável: ${esc(d.responsavel)}</p></div>${botao({ tipo: 'contorno', tamanho: 'sm', icone: 'arrow-right-left', texto: 'Transferir', classe: 'ui-conversa__transferir' })}${botao({ tipo: 'contorno', tamanho: 'sm', texto: 'Aberta', iconeFim: 'chevron-down' })}</header>${
    d.etiquetas?.length
      ? `<div class="ui-conversa__etiquetas" tw="flex items-center gap-1.5 border-b border-border px-3 py-2">${I('tags', 14, 'ui-conversa__icone')}${junta(d.etiquetas, etiqueta)}</div>`
      : ''
  }${
    d.bot
      ? `<div class="ui-conversa__bot" tw="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-border px-3 py-1.5">${I(calado ? 'bot-off' : 'bot', 16, calado ? 'ui-conversa__calado' : 'ui-conversa__ativo')}<p class="ui-conversa__bot-texto" tw="min-w-0 flex-1 truncate text-xs text-muted-foreground">${calado ? 'Bot calado: uma pessoa respondeu nesta conversa' : 'Bot ativo: redige rascunhos para a equipe aprovar'}</p>${calado ? botao({ tipo: 'contorno', tamanho: 'xs', icone: 'undo-2', texto: 'Devolver ao bot' }) : ''}${botao({ tipo: 'fantasma', tamanho: 'xs', icone: 'pause', texto: 'Pausar bot', iconeFim: 'chevron-down' })}<p class="ui-conversa__responde" tw="w-full truncate text-xs text-muted-foreground">${calado ? 'Quem responde: a equipe · uma pessoa da equipe já respondeu nesta conversa' : 'Quem responde: o bot · ele escreve e a equipe aprova antes de sair'}</p></div>`
      : ''
  }<div class="ui-conversa__mensagens" tw="grid flex-1 content-end gap-2 overflow-hidden bg-background/60 px-4 pt-2 pb-4">${junta(
    d.itens,
    (i) =>
      i.dia
        ? dia({ texto: i.dia })
        : i.acontecimento
          ? acontecimento(i.acontecimento)
          : i.nota
            ? notaDaConversa(i.nota)
            : bolha(i),
  )}</div>${
    d.rodape === 'rascunho'
      ? `<div class="ui-conversa__aprovar" tw="border-t border-border px-3 py-3">${rascunhoBot({ largura: '100%', ...(d.rascunho || {}) })}</div>`
      : ''
  }${
    d.rodape
      ? `<div class="ui-conversa__responder" tw="grid gap-2 border-t border-border px-3 py-3">${d.rodape === 'respostas' ? respostasRapidas({ largura: '100%', ...(d.respostas || {}) }) : ''}${compositor({ largura: '100%', ...d.compositor })}</div>`
      : ''
  }</section>`;
};
/** Conversa na lista do atendimento. */
const conversaNaLista = (o = {}) => {
  const d = {
    nome: 'Helena Martins',
    hora: '20:07',
    previa: 'Perfeito, fico no aguardo',
    situacao: 'Esperando a equipe',
    tomSituacao: 'aviso',
    etiquetas: [
      { texto: 'Orçamento', cor: 'azul' },
      { texto: 'Prioridade', cor: 'vermelho' },
    ],
    etapa: 'Novo contato',
    valor: 8900,
    naoLida: true,
    ...o,
  };

  return `<div class="ui ui-linha-conversa${d.naoLida ? ' ui-linha-conversa--nova' : ''}${d.ativa ? ' ui-linha-conversa--ativa' : ''}${X(d)}" tw="flex gap-3 rounded-lg px-2.5 py-2"${A({ largura: 303, ...d })}>${avatar({ nome: d.nome, classe: 'ui-linha-conversa__avatar' })}<div class="ui-linha-conversa__textos" tw="grid min-w-0 flex-1 gap-0.5"><span class="ui-linha-conversa__topo" tw="flex items-baseline justify-between gap-2"><span class="ui-linha-conversa__nome" tw="truncate text-sm font-medium text-foreground">${esc(d.nome)}</span><span class="ui-linha-conversa__hora" tw="flex shrink-0 items-center gap-1.5 text-2xs text-muted-foreground tabular-nums">${esc(d.hora)}${d.naoLida ? '<span class="ui-linha-conversa__ponto" tw="size-2 rounded-full bg-primary"></span>' : ''}</span></span><span class="ui-linha-conversa__previa" tw="truncate text-xs text-muted-foreground">${esc(d.previa)}</span>${
    d.situacao
      ? `<span class="ui-linha-conversa__selos" tw="flex gap-1 pt-0.5">${selo({ tom: d.tomSituacao, texto: d.situacao, classe: 'ui-linha-conversa__situacao' })}</span>`
      : ''
  }<span class="ui-linha-conversa__etiquetas" tw="flex gap-1 pt-1">${junta(d.etiquetas, (e) => etiqueta({ ...e, pequena: true }))}</span>${
    d.etapa
      ? `<span class="ui-linha-conversa__etapa" tw="flex items-center gap-2 pt-1">${`<span class="ui ui-selo ui-selo--contorno">Etapa: ${esc(d.etapa)}${I('chevron-down', 12)}</span>`}<span class="ui-linha-conversa__valor" tw="text-2xs font-medium text-muted-foreground tabular-nums">${dinheiro(d.valor)}</span></span>`
      : ''
  }</div></div>`;
};
