/* eslint-disable no-undef, no-unused-vars -- pedaços de um arquivo só, juntados por ui-montar.mjs */
void [
  { ic: 'plus' },
  { ic: 'pencil' },
  { ic: 'trash-2' },
  { ic: 'lock' },
  { ic: 'link-2' },
  { ic: 'external-link' },
  { ic: 'triangle-alert' },
  { ic: 'arrow-right-left' },
  { ic: 'x' },
];

const cancelar = () => botao({ tipo: 'contorno', texto: 'Cancelar' });
const foco = (d, nome) => (d.foco === nome ? { estado: 'foco', cursor: true } : {});

/* ---------- roteiro 11: Novo funil ---------- */
const [AZUL, INDIGO, ROXO, AMBAR, VERDE, VERMELHO] = [
  '#3b82f6',
  '#6366f1',
  '#8b5cf6',
  '#f59e0b',
  '#22c55e',
  '#ef4444',
];
const MODELOS = [
  {
    nome: 'Vendas simples',
    tipo: 'Vendas',
    efeito: 'Ganhar aqui conta como venda: a pessoa vira Cliente e entra na previsão.',
    etapas: [
      ['Novo', AZUL],
      ['Em contato', INDIGO],
      ['Qualificado', ROXO],
      ['Proposta', AMBAR],
      ['Negociação', AMBAR],
      ['Ganho', VERDE],
      ['Perdido', VERMELHO],
    ],
  },
  {
    nome: 'Clínica com agendamento',
    tipo: 'Vendas',
    efeito:
      'Ganhar aqui conta como venda: quem fecha o tratamento vira Cliente e entra na previsão.',
    etapas: [
      ['Novo contato', AZUL],
      ['Qualificado', INDIGO],
      ['Consulta agendada', ROXO],
      ['Compareceu', AMBAR],
      ['Fechou tratamento', VERDE],
      ['Perdido', VERMELHO],
    ],
  },
  {
    nome: 'Serviço com orçamento',
    tipo: 'Vendas',
    efeito: 'Ganhar aqui conta como venda: o orçamento fechado vira Cliente e entra na previsão.',
    etapas: [
      ['Novo', AZUL],
      ['Orçamento enviado', ROXO],
      ['Negociação', AMBAR],
      ['Fechado', VERDE],
      ['Perdido', VERMELHO],
    ],
  },
  {
    nome: 'Pós-venda',
    tipo: 'Atendimento',
    efeito:
      'Não conta como venda nem entra na previsão: acompanha o que acontece depois da venda ganha.',
    etapas: [
      ['Aguardando início', AZUL],
      ['Em atendimento', AMBAR],
      ['Concluído', VERDE],
      ['Cancelado', VERMELHO],
    ],
  },
  {
    nome: 'Em branco',
    tipo: 'Vendas',
    efeito:
      'Começa só com Novo, Ganho e Perdido para você criar as suas etapas. Ganhar aqui conta como venda.',
    etapas: [
      ['Novo', AZUL],
      ['Ganho', VERDE],
      ['Perdido', VERMELHO],
    ],
  },
];
/** Cartão de um modelo de funil. etapas: [nome, cor]. */
const modeloFunil = (o = {}) => {
  const d = { ...MODELOS[2], ...o };

  return `<div class="ui ui-modelo${d.escolhido ? ' ui-modelo--escolhido' : ''}${X(d)}" tw="grid gap-1.5 rounded-lg border border-border bg-card p-3 text-sm"${A(d)}><div class="ui-modelo__topo" tw="flex items-center justify-between gap-2"><span class="ui-modelo__nome" tw="text-sm font-medium">${esc(d.nome)}</span><span class="ui-modelo__tipo" tw="text-xs text-muted-foreground">${esc(d.tipo)}</span></div><p class="ui-modelo__efeito" tw="text-sm text-muted-foreground">${esc(d.efeito)}</p><div class="ui-modelo__etapas" tw="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">${junta(d.etapas, ([n, c]) => `<span class="ui-modelo__etapa" tw="inline-flex items-center gap-1"><span class="ui-modelo__cor" tw="size-2 rounded-full border border-border" style="background:${esc(c)}"></span>${esc(n)}</span>`)}</div></div>`;
};
/** Diálogo "Novo funil". escolhido: índice do modelo (-1 = nenhum). */
const novoFunil = (o = {}) => {
  const d = { modelos: MODELOS, escolhido: 2, usados: 2, limite: 5, ...o };
  const nome = d.nome ?? d.modelos[d.escolhido]?.nome ?? '';

  return dialogo({
    titulo: 'Novo funil',
    subtitulo: 'Escolha um modelo. Ele já traz as etapas, que você ajusta depois.',
    id: d.id,
    classe: 'ui-novo-funil ' + (d.classe || ''),
    largura: d.largura || 512,
    estilo: d.estilo,
    conteudo:
      `<p class="ui-novo-funil__nota" tw="text-sm text-muted-foreground">Crie outro funil só se a forma de vender for diferente. Para outro tipo de cliente, use uma lista ou uma etiqueta.</p><div class="ui-novo-funil__modelos" tw="flex flex-col gap-2"><div class="ui-novo-funil__linha" tw="flex items-baseline justify-between gap-2"><span class="ui-novo-funil__rotulo" tw="text-sm font-medium">Modelo</span><span class="ui-novo-funil__usados" tw="text-xs text-muted-foreground">${esc(d.usados)} de ${esc(d.limite)} funis</span></div><div class="ui-novo-funil__lista" tw="grid gap-2">${d.modelos.map((m, i) => modeloFunil({ ...m, escolhido: i === d.escolhido })).join('')}</div></div>` +
      campo({
        rotulo: 'Nome do funil',
        obrigatorio: true,
        valor: nome,
        ...foco(d, 'nome'),
        classe: 'ui-novo-funil__nome',
      }),
    rodape: cancelar() + botao({ texto: 'Criar funil', classe: 'ui-novo-funil__criar' }),
  });
};

/* ---------- roteiro 14: grupo e regra de distribuição ---------- */
/** Diálogo "Novo grupo". membros: [nome, marcado]. */
const novoGrupo = (o = {}) => {
  const d = {
    nome: 'Equipe comercial',
    membros: [
      ['Bianca Prado', true],
      ['Camila Rocha', true],
      ['Marcos Teixeira', false],
      ['Rafael Nunes', true],
    ],
    ...o,
  };

  return dialogo({
    titulo: 'Novo grupo',
    subtitulo: 'Um grupo pode ser o destino de uma regra de distribuição.',
    id: d.id,
    classe: 'ui-grupo ' + (d.classe || ''),
    largura: d.largura || 512,
    estilo: d.estilo,
    conteudo:
      campo({
        rotulo: 'Nome',
        obrigatorio: true,
        valor: d.nome,
        dica: 'Ex.: Vendas SP',
        ...foco(d, 'nome'),
        classe: 'ui-grupo__nome',
      }) +
      `<div class="ui-grupo__bloco" tw=""><p class="ui-grupo__legenda" tw="mb-1.5 text-sm font-medium">Membros</p><div class="ui-grupo__membros" tw="grid grid-cols-2 gap-2 rounded-xl border border-border p-2">${junta(d.membros, ([n, on]) => `<span class="ui-grupo__membro" tw="flex items-center gap-2 text-sm">${caixa({ marcada: on })}${esc(n)}</span>`)}</div></div><p class="ui-grupo__nota" tw="-mt-2 text-xs text-muted-foreground">Os leads do grupo vão para os membros ativos em rodízio. Sem membro ativo, a regra é pulada e vale a próxima.</p>`,
    rodape: cancelar() + botao({ texto: 'Criar grupo', classe: 'ui-grupo__criar' }),
  });
};
/** Seção "Grupos" da distribuição. itens: { nome, membros: [nomes] }. */
const grupos = (o = {}) => {
  const d = {
    itens: [
      { nome: 'Equipe comercial', membros: ['Camila Rocha', 'Rafael Nunes', 'Bianca Prado'] },
    ],
    ...o,
  };

  return `<div class="ui ui-grupos${X(d)}" tw="grid gap-2 border-t border-border pt-5 text-sm"${A({ largura: 862, ...d })}><div class="ui-grupos__topo" tw="flex items-end justify-between gap-3"><div class="ui-grupos__titulos" tw="grid gap-0.5"><h3 class="ui-grupos__titulo" tw="text-sm font-semibold">Grupos</h3><p class="ui-grupos__sub" tw="text-xs text-muted-foreground">Usuários que recebem leads em rodízio.</p></div>${botao({ tipo: 'contorno', tamanho: 'sm', icone: 'plus', texto: 'Novo grupo', classe: 'ui-grupos__novo' })}</div><div class="ui-grupos__lista" tw="overflow-hidden rounded-xl border border-border bg-card">${junta(d.itens, (g) => `<div class="ui-grupos__item" tw="flex items-center gap-3 border-b border-border px-3 py-2"><div class="ui-grupos__textos" tw="min-w-0 flex-1"><p class="ui-grupos__nome" tw="text-sm font-medium">${esc(g.nome)}</p><p class="ui-grupos__membros" tw="text-sm text-muted-foreground">${esc((g.membros || []).join(', '))}</p></div><span class="ui-grupos__acoes" tw="flex">${botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'pencil' })}${botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'trash-2' })}</span></div>`)}</div></div>`;
};
/** Diálogo "Nova regra" da distribuição. condicoes: { campo, operador, valor }. */
const novaRegraDistribuicao = (o = {}) => {
  const d = {
    nome: 'Contatos de evento',
    condicoes: [{ campo: 'Origem do lead', operador: 'é', valor: 'Evento' }],
    destino: 'Grupo: Equipe comercial',
    ligada: true,
    ...o,
  };
  const sel = (rotulo, valor, c, mais) =>
    campo({ rotulo, tipo: 'select', valor, classe: 'ui-regra-nova__' + c, ...mais });

  return dialogo({
    titulo: 'Nova regra',
    subtitulo: 'Quem recebe os leads novos que atendem às condições.',
    id: d.id,
    classe: 'ui-regra-nova ' + (d.classe || ''),
    largura: d.largura || 576,
    estilo: d.estilo,
    conteudo:
      campo({
        rotulo: 'Nome da regra',
        obrigatorio: true,
        valor: d.nome,
        dica: 'Ex.: Leads do site',
        ...foco(d, 'nome'),
        classe: 'ui-regra-nova__nome',
      }) +
      `<div class="ui-regra-nova__quando" tw="flex flex-col gap-3"><p class="ui-regra-nova__legenda" tw="-mb-2 text-sm font-medium">Quando o lead</p><p class="ui-regra-nova__ajuda" tw="-mt-1 text-xs text-muted-foreground">Todas as condições precisam valer. Sem condição, a regra vale para todos os leads.</p>${d.condicoes.map((c, i) => `<div class="ui-regra-nova__condicao" tw="grid gap-3 rounded-xl border border-border p-3"><div class="ui-regra-nova__topo" tw="flex items-center justify-between gap-2"><p class="ui-regra-nova__numero" tw="meta-label text-muted-foreground">Condição ${i + 1}</p>${botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'trash-2' })}</div><div class="ui-regra-nova__campos" tw="">${sel('Campo', c.campo, 'campo', { obrigatorio: true, dica: 'Selecione' })}${c.campo ? `<div class="ui-regra-nova__par" tw="grid grid-cols-2 gap-3 pt-3">${sel('Operador', c.operador ?? 'é', 'operador')}${sel('Valor', c.valor, 'valor', { dica: 'Selecione' })}</div>` : ''}</div></div>`).join('')}<div class="ui-regra-nova__mais" tw="">${botao({ tipo: 'contorno', tamanho: 'sm', icone: 'plus', texto: 'Adicionar condição' })}</div></div>` +
      sel('Vai para', d.destino, 'destino', {
        obrigatorio: true,
        dica: 'Escolha um usuário ou grupo',
      }) +
      `<span class="ui-regra-nova__ligada" tw="flex items-center gap-2 text-sm">${chave({ ligada: d.ligada })}Regra ligada</span>`,
    rodape: cancelar() + botao({ texto: 'Salvar regra', classe: 'ui-regra-nova__salvar' }),
  });
};

/* ---------- roteiro 16: regra de campo e o que falta preencher ---------- */
/** Lista de Configurações › Regras de campo. */
const regrasDeCampo = (o = {}) => {
  const d = {
    itens: [
      {
        campo: 'Motivo da perda',
        sistema: true,
        texto: 'Para marcar o negócio como perdido, exigir Motivo da perda',
      },
      {
        campo: 'Quantidade de peças',
        texto: 'Para entrar em Proposta enviada, exigir Quantidade de peças',
      },
    ],
    ...o,
  };

  return `<div class="ui ui-regras-campo${X(d)}" tw="flex flex-col gap-4 text-sm"${A({ largura: 922, ...d })}><div class="ui-regras-campo__topo" tw="flex items-start justify-between gap-3"><p class="ui-regras-campo__sub" tw="max-w-2xl text-sm text-muted-foreground">O que precisa estar preenchido para o negócio avançar, e os campos que dependem de outro.</p>${botao({ icone: 'plus', texto: 'Nova regra', classe: 'ui-regras-campo__nova' })}</div>${
    d.itens.length
      ? `<div class="ui-regras-campo__lista" tw="overflow-hidden rounded-xl border border-border bg-card">${junta(d.itens, (r) => `<div class="ui-regras-campo__item" tw="flex items-center gap-3 border-b border-border px-3 py-2"><div class="ui-regras-campo__textos" tw="grid min-w-0 flex-1 gap-0.5"><p class="ui-regras-campo__campo" tw="flex items-center gap-2 text-sm font-medium">${esc(r.campo)}${r.sistema ? selo({ tom: 'contorno', texto: 'Sistema' }) : ''}</p><p class="ui-regras-campo__texto" tw="text-sm text-muted-foreground">${esc(r.texto)}</p></div><span class="ui-regras-campo__ligada" tw="flex items-center gap-2 text-sm">${chave({ ligada: r.ligada !== false })}${r.ligada === false ? 'Desligada' : 'Ligada'}</span>${r.sistema ? '' : `<span class="ui-regras-campo__acoes" tw="flex">${botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'pencil' })}${botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'trash-2' })}</span>`}</div>`)}</div>`
      : ''
  }</div>`;
};
/** Diálogo "Nova regra" de campo. aba: 'etapa' | 'campo'. marcadas: nomes das etapas ou Aberto/Ganho/Perdido. */
const novaRegraCampo = (o = {}) => {
  const d = {
    aba: 'etapa',
    etapas: ['Novo contato', 'Qualificação', 'Proposta enviada', 'Negociação', 'Fechamento'],
    marcadas: ['Proposta enviada'],
    campo: 'Quantidade de peças',
    quando: '',
    entao: '',
    obriga: true,
    mostra: false,
    ...o,
  };
  const op = (t, on) =>
    `<span class="ui-regra-campo__opcao" tw="flex items-center gap-2 text-sm">${caixa({ marcada: on })}${esc(t)}</span>`;
  const caixas = (l) =>
    `<div class="ui-regra-campo__caixas" tw="grid grid-cols-2 gap-2">${junta(l, (n) => op(n, d.marcadas.includes(n)))}</div>`;
  const leg = (t) =>
    `<p class="ui-regra-campo__legenda" tw="mb-1.5 text-sm font-medium">${t}<span class="ui-campo__obrigatorio">*</span></p>`;
  const sel = (rotulo, valor, c) =>
    campo({
      rotulo,
      obrigatorio: true,
      tipo: 'select',
      valor,
      dica: 'Selecione',
      classe: 'ui-regra-campo__' + c,
    });
  const p = d.marcadas.map((n) =>
    ['Aberto', 'Ganho', 'Perdido'].includes(n) ? `qualquer etapa de ${n.toLowerCase()}` : n,
  );
  const ou = p.length > 1 ? `${p.slice(0, -1).join(', ')} ou ${p.at(-1)}` : p[0];
  const frase =
    d.frase ??
    (d.aba === 'etapa' && ou && d.campo
      ? d.marcadas.length === 1 && ['Ganho', 'Perdido'].includes(d.marcadas[0])
        ? `Para marcar o negócio como ${d.marcadas[0].toLowerCase()}, exigir ${d.campo}.`
        : `Para entrar em ${ou}, exigir ${d.campo}.`
      : '');

  return dialogo({
    titulo: 'Nova regra',
    subtitulo: 'Quando um campo fica obrigatório ou aparece no formulário do lead.',
    id: d.id,
    classe: 'ui-regra-campo ' + (d.classe || ''),
    largura: d.largura || 512,
    estilo: d.estilo,
    conteudo: `${abas({ itens: ['Por etapa', 'Depende de outro campo'], ativa: d.aba === 'etapa' ? 0 : 1, classe: 'ui-regra-campo__abas' })}${
      d.aba === 'etapa'
        ? `<div class="ui-regra-campo__bloco" tw="">${leg('Para entrar em')}<div class="ui-regra-campo__etapas" tw="grid gap-3">${caixas(d.etapas)}<p class="ui-regra-campo__ou" tw="text-xs text-muted-foreground">Ou em qualquer etapa de:</p>${caixas(['Aberto', 'Ganho', 'Perdido'])}</div></div>${sel('Exigir o campo', d.campo, 'campo')}`
        : `${sel('Quando o campo', d.quando, 'quando')}${sel('Então o campo', d.entao, 'entao')}<div class="ui-regra-campo__bloco">${leg('O que acontece com ele')}<div class="ui-regra-campo__efeitos" tw="grid gap-2">${op('Fica obrigatório', d.obriga)}${op('Só aparece quando a condição vale', d.mostra)}</div></div>`
    }${
      frase
        ? `<p class="ui-regra-campo__frase" tw="rounded-lg border border-border bg-surface px-3 py-2 text-sm">${esc(frase)}</p>`
        : ''
    }`,
    rodape: cancelar() + botao({ texto: 'Criar regra', classe: 'ui-regra-campo__criar' }),
  });
};
/** Diálogo que abre ao mover um cartão sem o dado exigido. campos: dados de UI.campo. */
const faltaPreencher = (o = {}) => {
  const d = {
    nome: 'Marina Couto',
    destino: 'Proposta enviada',
    campos: [{ rotulo: 'Quantidade de peças' }],
    ...o,
  };

  return dialogo({
    titulo: 'Falta preencher para mover',
    subtitulo: `Para ir a ${d.destino}, ${d.nome} precisa destes dados.`,
    id: d.id,
    classe: 'ui-falta ' + (d.classe || ''),
    largura: d.largura,
    estilo: d.estilo,
    conteudo: junta(d.campos, (c) =>
      campo({ obrigatorio: true, ...c, classe: 'ui-falta__campo ' + (c.classe || '') }),
    ),
    rodape: cancelar() + botao({ texto: 'Salvar e mover', classe: 'ui-falta__salvar' }),
  });
};

/* ---------- roteiro 13: link de agendamento ---------- */
/** Um link criado. */
const linkCriado = (o = {}) => {
  const d = {
    nome: 'Toda a empresa',
    ativo: true,
    url: 'https://exemplo.com.br/agendar/aurora',
    ...o,
  };

  return `<div class="ui ui-link${X(d)}" tw="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-border bg-card p-3 text-sm"${A(d)}><div class="ui-link__textos" tw="grid min-w-0 flex-1 gap-2"><div class="ui-link__linha" tw="flex items-center gap-2"><p class="ui-link__nome" tw="font-medium">${esc(d.nome)}</p>${selo({ tom: d.ativo ? 'sucesso' : 'neutro', texto: d.ativo ? 'Ativo' : 'Pausado', classe: 'ui-link__situacao' })}</div>${campo({ valor: d.url, classe: 'ui-link__url' })}</div><div class="ui-link__acoes" tw="flex items-center justify-end gap-1.5">${botao({ tipo: 'contorno', tamanho: 'sm', texto: 'Copiar link', classe: 'ui-link__copiar', estado: d.copiar })}${botao({ tipo: 'fantasma', tamanho: 'sm', icone: 'external-link', texto: 'Abrir' })}${botao({ tipo: 'contorno', tamanho: 'sm', texto: d.ativo ? 'Pausar' : 'Reativar' })}${botao({ tipo: 'excluir', tamanho: 'sm', texto: 'Excluir link' })}</div></div>`;
};
/** Aba "Link de agendamento". links: dados de linkCriado; para: 'Toda a empresa' | 'Uma unidade' | 'Um profissional'. */
const linkAgendamento = (o = {}) => {
  const d = {
    abas: true,
    textos: true,
    links: [{}],
    para: 'Toda a empresa',
    quem: '',
    criar: '',
    ...o,
  };

  return `<div class="ui ui-link-agenda${X(d)}" tw="grid gap-4 text-sm"${A({ largura: 1126, ...d })}>${d.abas ? abas({ itens: ['Equipe e salas', 'Serviços', 'Expediente', 'Bloqueios', 'Regras', 'Link de agendamento'], ativa: 5, largura: '100%' }) : ''}${
    d.textos
      ? `<div class="ui-link-agenda__cabeca" tw=""><h2 class="ui-link-agenda__titulo" tw="text-base font-semibold tracking-tight">Link de agendamento</h2><p class="ui-link-agenda__sub" tw="mt-0.5 text-sm text-muted-foreground">Um endereço público para o cliente escolher o serviço, o dia e o horário livre e agendar sozinho. Só funciona depois que você cria o link; dá para pausar e reativar no mesmo endereço, ou excluir de vez.</p></div><ul class="ui-link-agenda__pontos" tw="grid list-disc gap-1 pl-5 text-sm text-muted-foreground">${junta(['O cliente vê só os serviços e os horários livres, nunca a agenda ocupada nem outros clientes.', 'O agendamento entra na agenda já confirmado, com a confirmação, o lembrete e a ficha que você configurou.', 'Agendar pelo link não move o negócio no funil.'], (t) => `<li class="ui-link-agenda__ponto" tw="list-disc">${t}</li>`)}</ul>`
      : ''
  }<div class="ui-link-agenda__conteudo" tw="grid gap-3">${
    d.links.length
      ? `<div class="ui-link-agenda__lista" tw="grid gap-2">${junta(d.links, linkCriado)}</div>`
      : ''
  }<div class="ui-link-agenda__novo" tw="grid gap-3 rounded-lg border border-dashed border-border p-3"><div class="ui-link-agenda__campos" tw="grid grid-cols-2 items-start gap-3">${campo({ rotulo: 'Para quem', tipo: 'select', valor: d.para, classe: 'ui-link-agenda__para' })}${d.para === 'Toda a empresa' ? '' : campo({ rotulo: 'Unidade ou profissional', tipo: 'select', valor: d.quem || 'Escolha…', classe: 'ui-link-agenda__quem' })}</div><div class="ui-link-agenda__acao" tw="flex">${botao({ icone: 'link-2', texto: 'Criar link', classe: 'ui-link-agenda__criar', estado: d.criar })}</div></div></div></div>`;
};

/* ---------- roteiro 19: pendências da previsão ---------- */
const BLOCOS = [
  {
    nome: 'Atrasados',
    numero: 3,
    soma: 102000,
    provavel: 77310,
    ajuda: 'Negócios abertos com data prevista antes de hoje.',
    alerta: true,
  },
  {
    nome: 'Sem previsão',
    numero: 2,
    soma: 81800,
    provavel: 27530,
    ajuda: 'Negócios abertos sem data prevista.',
    alerta: true,
  },
  {
    nome: 'Depois deste período',
    numero: 2,
    soma: 81700,
    provavel: 23110,
    ajuda: 'Negócios abertos com data prevista depois do último mês do período.',
  },
  {
    nome: 'Sem valor',
    numero: 0,
    ajuda: 'Negócios abertos sem valor, em qualquer data. Também aparecem no bloco da data.',
  },
];
/** Um bloco. nome escolhe os textos do produto; numero 0 apaga o bloco; aberto: true é o bloco clicado. */
const pendencia = (o = {}) => {
  const d = { ...(BLOCOS.find((b) => b.nome === (o.nome || 'Atrasados')) || {}), ...o };
  const m =
    d.numero === 0
      ? ' ui-pendencia--zero'
      : d.aberto
        ? ' ui-pendencia--aberta'
        : d.alerta
          ? ' ui-pendencia--alerta'
          : '';

  return `<div class="ui ui-pendencia${m}${X(d)}" tw="grid content-start gap-2 rounded-xl border border-border bg-card p-4 text-sm shadow-xs"${A(d)}><span class="ui-pendencia__nome" tw="flex items-center gap-1.5 text-sm font-medium">${d.alerta && d.numero !== 0 ? I('triangle-alert', 14, 'ui-pendencia__alerta') : ''}${esc(d.nome)}</span><span class="ui-pendencia__numero" tw="text-2xl font-semibold tracking-tight tabular-nums">${esc(d.numero)}</span>${
    d.numero !== 0 && d.soma !== undefined
      ? `<span class="ui-pendencia__soma" tw="text-xs text-muted-foreground tabular-nums">Soma ${dinheiro(d.soma)}</span>`
      : ''
  }${d.numero !== 0 && d.provavel !== undefined ? `<span class="ui-pendencia__provavel" tw="text-xs text-muted-foreground tabular-nums">Valor provável ${dinheiro(d.provavel)}</span>` : ''}<span class="ui-pendencia__ajuda" tw="mt-auto pt-1 text-2xs leading-snug text-muted-foreground/85">${esc(d.ajuda)}</span></div>`;
};
/** Os quatro blocos. aberto: nome do bloco clicado; colunas: 4 no computador, 1 ou 2 no vertical. */
const pendencias = (o = {}) => {
  const d = { blocos: BLOCOS, aberto: '', colunas: 4, ...o };

  return `<div class="ui ui-pendencias${X(d)}" tw="grid gap-3"${A({ largura: d.colunas === 4 ? 1126 : d.colunas * 272 + (d.colunas - 1) * 12, ...d, estilo: `grid-template-columns:repeat(${d.colunas},minmax(0,1fr));${d.estilo || ''}` })}>${junta(d.blocos, (b) => pendencia({ ...b, aberto: b.nome === d.aberto }))}</div>`;
};
const ATRASADOS = [
  {
    nome: 'Daniela Furtado',
    etapa: 'Proposta enviada',
    valor: 14400,
    chance: 60,
    data: '02/02/2027',
    responsavel: 'Bianca Prado',
  },
  {
    nome: 'Leandro Vidal',
    etapa: 'Negociação',
    valor: 67800,
    chance: 75,
    data: '08/02/2027',
    responsavel: 'Rafael Nunes',
  },
  {
    nome: 'André Vasques',
    etapa: 'Fechamento',
    valor: 19800,
    chance: 90,
    data: '09/02/2027',
    responsavel: 'Rafael Nunes',
  },
];
/** Lista que abre embaixo dos blocos. O botão só aparece com algum negócio marcado. */
const pendenciasLista = (o = {}) => {
  const d = { titulo: 'Atrasados', linhas: ATRASADOS, marcados: true, ...o };
  const ls = d.linhas.map((l) => ({ ...l, marcado: l.marcado ?? d.marcados }));
  const n = ls.filter((l) => l.marcado).length;
  const c = (k, v) => `<span class="ui-atrasado__${k}">${v}</span>`;

  void `<i class="ui-atrasado__caixa" tw="shrink-0 px-3"></i><i class="ui-atrasado__nome" tw="min-w-0 truncate px-3"></i><i class="ui-atrasado__etapa" tw="min-w-0 truncate px-3"></i><i class="ui-atrasado__valor" tw="min-w-0 truncate px-3 text-right tabular-nums"></i><i class="ui-atrasado__chance" tw="min-w-0 truncate px-3 text-right tabular-nums"></i><i class="ui-atrasado__provavel" tw="min-w-0 truncate px-3 text-right tabular-nums"></i><i class="ui-atrasado__data" tw="min-w-0 truncate px-3 text-right tabular-nums"></i><i class="ui-atrasado__responsavel" tw="min-w-0 truncate px-3"></i>`;

  return `<section class="ui ui-atrasados${X(d)}" tw="grid gap-3 rounded-xl border border-border bg-card p-4 text-sm shadow-xs"${A({ largura: 1126, ...d })}><header class="ui-atrasados__cabeca" tw="flex min-h-9 items-center justify-between gap-2"><h2 class="ui-atrasados__titulo" tw="text-base font-semibold">${esc(d.titulo)}</h2><div class="ui-atrasados__acoes" tw="flex items-center gap-2">${n ? `<span class="ui-atrasados__quantos" tw="text-xs text-muted-foreground tabular-nums">${n} de 200</span>${botao({ texto: 'Atualizar data prevista', classe: 'ui-atrasados__atualizar' })}` : ''}${botao({ tipo: 'fantasma', tamanho: 'icone', icone: 'x' })}</div></header><div class="ui-atrasados__tabela" tw="overflow-hidden rounded-xl border border-border bg-card shadow-xs"><div class="ui-atrasados__titulos" tw="meta-label grid h-10 items-center border-b border-border bg-surface text-secondary-foreground">${c('caixa', caixa({ marcada: n > 0 && n === ls.length }))}${c('nome', 'Lead')}${c('etapa', 'Etapa')}${c('valor', 'Valor')}${c('chance', 'Probabilidade')}${c('provavel', 'Valor provável')}${c('data', 'Data prevista')}${c('responsavel', 'Responsável')}</div>${junta(
    ls,
    (l) =>
      `<div class="ui-atrasado${l.marcado ? ' ui-atrasado--marcado' : ''}" tw="grid h-11 items-center border-b border-border">${c('caixa', caixa({ marcada: l.marcado }))}${c('nome', `<span class="ui-atrasado__lead" tw="">${esc(l.nome)}</span>`)}${c('etapa', esc(l.etapa))}${c('valor', dinheiro(l.valor))}${c('chance', esc(l.chance) + '%')}${c('provavel', dinheiro(l.provavel ?? Math.round(l.valor * l.chance) / 100))}${c('data', esc(l.data))}${c('responsavel', esc(l.responsavel))}</div>`,
  )}</div></section>`;
};
/** Diálogo "Atualizar data prevista". */
const atualizarData = (o = {}) => {
  const d = { quantos: 3, data: '', ...o };

  return dialogo({
    titulo: 'Atualizar data prevista',
    id: d.id,
    classe: 'ui-atualizar-data ' + (d.classe || ''),
    largura: d.largura,
    estilo: d.estilo,
    conteudo:
      `<p class="ui-atualizar-data__texto" tw="text-sm text-muted-foreground">Mesma data prevista ${d.quantos === 1 ? 'no negócio selecionado' : `em ${esc(d.quantos)} oportunidades`}.</p>` +
      campo({
        rotulo: 'Data prevista',
        obrigatorio: true,
        tipo: 'data',
        valor: d.data || 'dd/mm/aaaa',
        estado: d.foco ? 'foco' : '',
        classe: 'ui-atualizar-data__data',
      }),
    rodape:
      cancelar() + botao({ texto: 'Atualizar data prevista', classe: 'ui-atualizar-data__salvar' }),
  });
};

/* ---------- roteiro 20: nota interna e transferência ---------- */
/** Diálogo "Nota interna". colegas: nomes na lista do @; avisa: nomes já mencionados. */
const notaInterna = (o = {}) => {
  const d = { texto: '', colegas: [], ativa: 0, avisa: [], ...o };

  return dialogo({
    titulo: 'Nota interna',
    subtitulo:
      'Só a equipe vê esta nota. Ela não é enviada ao cliente. Digite @ para avisar um colega.',
    id: d.id,
    classe: 'ui-nota ' + (d.classe || ''),
    largura: d.largura || 512,
    estilo: d.estilo,
    conteudo:
      `<div class="ui-nota__campo" tw="grid gap-1.5">` +
      campo({
        rotulo: 'Nota',
        tipo: 'area',
        valor: d.texto,
        dica: 'Escreva para a equipe… use @ para mencionar um colega',
        estado: d.foco ? 'foco' : '',
        cursor: !!d.foco,
        classe: 'ui-nota__texto',
      }) +
      (d.colegas.length
        ? `<div class="ui-nota__colegas" tw="overflow-hidden rounded-lg border border-border bg-popover py-1 shadow-sm">${d.colegas.map((n, i) => `<span class="ui-nota__colega${i === d.ativa ? ' ui-nota__colega--ativo' : ''}" tw="block px-3 py-1.5 text-sm">@${esc(n)}</span>`).join('')}</div>`
        : '') +
      `<div class="ui-nota__pe" tw="text-xs text-muted-foreground"><span class="ui-nota__avisa" tw="">${d.avisa.length ? `Avisa: ${esc(d.avisa.join(', '))}` : 'O colega mencionado recebe um aviso no sino e abre esta conversa.'}</span> <span class="ui-nota__conta" tw="tabular-nums">${d.texto.length}/2000</span></div></div>`,
    rodape:
      cancelar() +
      botao({
        texto: 'Salvar nota',
        classe: 'ui-nota__salvar',
        estado: d.texto ? '' : 'desligado',
      }),
  });
};
/** A nota já salva, no meio da conversa. `minha: true` mostra "Editar". */
const notaDaConversa = (o = {}) => {
  const d = {
    texto: 'Cliente pediu desconto de 5%. @Bianca Prado confere para mim?',
    quem: 'Camila Rocha',
    hora: '20:33',
    minha: false,
    ...o,
  };

  return `<div class="ui ui-nota-salva${X(d)}" tw="ml-auto grid w-full max-w-[85%] gap-1 rounded-xl border border-warning/40 bg-warning/10 px-3 py-2 text-sm"${A(d)}><p class="ui-nota-salva__topo" tw="flex items-center gap-1.5 text-2xs text-muted-foreground">${I('lock', 12)}<span class="ui-nota-salva__nome" tw="font-medium text-foreground">Nota interna</span><span class="ui-nota-salva__quem-ve" tw="">· só a equipe vê</span></p><p class="ui-nota-salva__texto" tw="whitespace-pre-wrap text-foreground">${esc(d.texto)}</p><div class="ui-nota-salva__pe" tw="flex flex-wrap items-center gap-x-2 text-2xs text-muted-foreground"><p class="ui-nota-salva__autor" tw="">${esc(d.quem)} · <span class="ui-nota-salva__hora" tw="tabular-nums">${esc(d.hora)}</span></p>${d.minha ? botao({ tipo: 'fantasma', tamanho: 'xs', texto: 'Editar' }) : ''}</div></div>`;
};
/** Diálogo "Transferir conversa". para: 'Bianca Prado · 4 de 15' ou, fora do ar, 'Bianca Prado · ausente · 4 de 15'. */
const transferirConversa = (o = {}) => {
  const d = { para: '', nota: '', ...o };

  return dialogo({
    titulo: 'Transferir conversa',
    subtitulo: 'A conversa passa para a pessoa escolhida. Quem recebe vê a nota.',
    id: d.id,
    classe: 'ui-transferir ' + (d.classe || ''),
    largura: d.largura,
    estilo: d.estilo,
    conteudo:
      campo({
        rotulo: 'Transferir para',
        tipo: 'select',
        valor: d.para || 'Escolha uma pessoa',
        classe: 'ui-transferir__para',
      }) +
      `<div class="ui-transferir__bloco" tw="grid gap-1.5">${campo({ rotulo: 'Nota (opcional)', tipo: 'area', valor: d.nota, dica: 'Ex.: cliente quer proposta anual', estado: d.foco ? 'foco' : '', cursor: !!d.foco, classe: 'ui-transferir__nota' })}<span class="ui-transferir__conta" tw="text-right text-2xs text-muted-foreground tabular-nums">${d.nota.length}/500</span></div>`,
    rodape:
      cancelar() +
      botao({
        texto: 'Transferir conversa',
        classe: 'ui-transferir__enviar',
        estado: d.para ? '' : 'desligado',
      }),
  });
};
