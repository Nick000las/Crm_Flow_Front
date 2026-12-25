/* eslint-disable no-undef, no-unused-vars -- pedaços de um arquivo só, juntados por ui-montar.mjs */
/* ---------- 13: importação de planilha ---------- */
void [
  { ic: 'user-check' },
  { ic: 'user-x' },
  { ic: 'flame' },
  { ic: 'arrow-right' },
  { ic: 'shield-check' },
  { ic: 'layout-dashboard' },
];

/** Passos do assistente. atual: 1 Arquivo, 2 Mapear, 3 Revisar, 4 Processar. */
const passosImportacao = (o = {}) => {
  const d = { atual: 2, ...o };

  return `<div class="ui ui-passos${X(d)}" tw="flex items-center text-sm"${A({ largura: 780, ...d })}>${[
    'Arquivo',
    'Mapear',
    'Revisar',
    'Processar',
  ]
    .map((n, i) => {
      const e = i + 1 < d.atual ? 'feito' : i + 1 === d.atual ? 'atual' : 'depois';

      return `<span class="ui-passo ui-passo--${e}${i ? ' ui-passo--segue' : ''}" tw="flex items-center gap-2 text-muted-foreground">${i ? '<span class="ui-passo__traco" tw="mx-2 block h-px min-w-6 flex-1 bg-border"></span>' : ''}<span class="ui-passo__numero" tw="grid size-6 place-items-center rounded-full border border-border bg-card text-xs font-medium tabular-nums">${e === 'feito' ? I('check', 14) : i + 1}</span>${n}</span>`;
    })
    .join('')}</div>`;
};
const linhaTabela = (celulas, classe = '') =>
  `<div class="ui-tabela__linha${classe}" tw="flex items-center border-b border-border">${celulas}</div>`;
/** Associar colunas da planilha aos campos do CRM. colunas: {nome, campo, amostras:[3]}; campo vazio = "Não importar". */
const importarMapear = (o = {}) => {
  const d = {
    arquivo: 'clientes.xlsx',
    linhas: 48,
    destaque: -1,
    colunas: [
      { nome: 'Nome', campo: 'Nome', amostras: ['Aline Prates', 'Bruno Sales', 'Célia Ramos'] },
      {
        nome: 'Celular',
        campo: 'Telefone',
        amostras: ['(11) 90000-0141', '(11) 90000-0142', '(11) 90000-0143'],
      },
      {
        nome: 'Empresa',
        campo: 'Empresa',
        amostras: ['Mercado Prates', 'Sales Móveis', 'Ramos Festas'],
      },
      { nome: 'Fax', campo: '', amostras: ['não tem', '—', '—'] },
    ],
    ...o,
  };
  const c = (t, w, x = '') =>
    `<span class="ui-tabela__celula${x}" tw="min-w-0 shrink-0 px-3" style="width:${w}%">${t}</span>`;

  return `<div class="ui ui-mapear${X(d)}" tw="grid gap-6 text-sm"${A({ largura: 780, ...d })}><p class="ui-mapear__arquivo" tw="text-sm text-muted-foreground"><span class="ui-mapear__nome" tw="text-foreground">${esc(d.arquivo)}</span> · <span class="ui-mapear__linhas" tw="tabular-nums">${esc(d.linhas)}</span> linhas</p><div class="ui-tabela" tw="overflow-hidden rounded-xl border border-border bg-card text-sm shadow-xs"><div class="ui-tabela__titulos" tw="meta-label flex h-10 items-center border-b border-border bg-surface text-muted-foreground">${c('Coluna da planilha', 25.71)}${c('Campo do CRM', 37.14)}${c('Amostras', 37.14)}</div>${d.colunas
    .map((k, i) =>
      linhaTabela(
        c(`<span class="ui-mapear__coluna" tw="font-medium">${esc(k.nome)}</span>`, 25.71) +
          c(
            campo({
              tipo: 'select',
              valor: k.campo || 'Não importar',
              estado: d.destaque === i ? 'foco' : '',
              classe: 'ui-mapear__campo' + (k.campo ? '' : ' ui-mapear__campo--vazio'),
            }),
            37.14,
          ) +
          c(
            `<span class="ui-mapear__amostras" tw="grid text-xs text-muted-foreground">${junta(k.amostras, (a) => `<span class="ui-mapear__amostra" tw="truncate">${esc(a)}</span>`)}</span>`,
            37.14,
          ),
        ' ui-mapear__linha',
      ),
    )
    .join('')}</div></div>`;
};
/** Passo 3: quantas linhas valem e quais têm problema. erros: {linha, coluna, motivo}. */
const importarRevisar = (o = {}) => {
  const d = {
    validas: 46,
    total: 48,
    erros: [
      { linha: 17, coluna: 'Status', motivo: '"ligar" não é uma opção de "Etapa"' },
      { linha: 32, coluna: 'Status', motivo: '"ok" não é uma opção de "Etapa"' },
    ],
    ...o,
  };

  return `<div class="ui ui-revisar${X(d)}" tw="flex flex-col gap-6 text-sm"${A({ largura: 780, ...d })}><p class="ui-revisar__resumo" tw="text-lg"><span class="ui-revisar__validas" tw="tabular-nums">${esc(d.validas)}</span> válidas de <span class="ui-revisar__total" tw="tabular-nums">${esc(d.total)}</span> linhas</p>${
    d.erros.length
      ? `<div class="ui-revisar__erros" tw="grid gap-2"><div class="ui-revisar__topo" tw="flex items-center justify-between gap-2"><h2 class="ui-revisar__titulo" tw="text-sm font-semibold">Linhas com problema <span class="ui-revisar__quantas" tw="text-muted-foreground tabular-nums">(${d.erros.length})</span></h2>${botao({ tipo: 'contorno', tamanho: 'sm', icone: 'download', texto: 'Baixar relatório (CSV)' })}</div><div class="ui-tabela"><div class="ui-tabela__titulos"><span class="ui-revisar__linha" tw="w-[72px] shrink-0 px-3">Linha</span><span class="ui-revisar__coluna" tw="w-[37%] shrink-0 px-3">Coluna</span><span class="ui-revisar__motivo" tw="flex-1 px-3">Motivo</span></div>${junta(
          d.erros,
          (e) =>
            linhaTabela(
              `<span class="ui-revisar__linha">${esc(e.linha)}</span><span class="ui-revisar__coluna">${esc(e.coluna)}</span><span class="ui-revisar__motivo">${esc(e.motivo)}</span>`,
              ' ui-revisar__erro',
            ),
        )}</div></div><p class="ui-revisar__nota" tw="text-sm text-muted-foreground">Ao confirmar, só as linhas válidas são importadas.</p>`
      : ''
  }<div class="ui-revisar__acoes" tw="flex gap-2">${botao({ tipo: 'contorno', texto: 'Voltar ao mapeamento' })}${botao({ texto: 'Confirmar importação', classe: 'ui-revisar__confirmar' })}</div></div>`;
};
/** Passo 4: andamento e resultado. feitas === total encerra e mostra "Ver leads". */
const importarResultado = (o = {}) => {
  const d = { feitas: 48, total: 48, criadas: 44, atualizadas: 2, ignoradas: 0, erros: 2, ...o };
  const pc = Math.round((d.feitas / d.total) * 100);
  const fim = d.feitas >= d.total;

  return `<div class="ui ui-resultado${X(d)}" tw="flex flex-col gap-6 text-sm"${A({ largura: 780, ...d })}><p class="ui-resultado__texto" tw="text-sm">${fim ? 'Importação concluída.' : 'Importando… pode sair desta tela: o processamento continua e o link acompanha.'}</p><div class="ui-resultado__andamento" tw="grid gap-2"><div class="ui-resultado__trilho" tw="h-2 w-full overflow-hidden rounded-full bg-muted"><div class="ui-resultado__barra" tw="h-full rounded-full bg-primary" style="width:${pc}%"></div></div><p class="ui-resultado__linhas" tw="text-xs text-muted-foreground tabular-nums">${esc(d.feitas)} / ${esc(d.total)} linhas · ${pc}%</p></div><div class="ui-resultado__numeros" tw="grid grid-cols-4 gap-px overflow-hidden rounded-xl border border-border bg-border">${junta(
    [
      ['Criadas', d.criadas],
      ['Atualizadas', d.atualizadas],
      ['Ignoradas', d.ignoradas],
      ['Com erro', d.erros],
    ],
    ([r, v]) =>
      `<div class="ui-resultado__numero" tw="grid gap-1 bg-card p-3"><span class="ui-resultado__rotulo" tw="meta-label text-muted-foreground">${r}</span><span class="ui-resultado__valor" tw="text-xl font-semibold tabular-nums">${esc(v)}</span></div>`,
  )}</div><div class="ui-resultado__acoes" tw="flex gap-2">${fim ? botao({ texto: 'Ver leads', classe: 'ui-resultado__ver' }) : ''}${botao({ tipo: 'contorno', texto: 'Nova importação' })}</div></div>`;
};

/* ---------- 14 e 18: páginas públicas (390 px) ---------- */
const publica = (d, classe, dentro) =>
  `<div class="ui ui-publica ${classe}${X(d)}" tw="grid content-start gap-6 rounded-xl border border-border bg-card p-5 text-sm shadow-sm"${A({ largura: 358, ...d })}>${dentro}</div>`;
const publicaFim = (d, classe, ic, titulo, dentro) =>
  publica(
    d,
    classe,
    `<div class="ui-publica__fim" tw="grid justify-items-center gap-3 py-8 text-center">${I(ic, 24, 'ui-publica__icone')}<h1 class="ui-publica__titulo-fim" tw="text-lg font-semibold">${titulo}</h1>${dentro}</div>`,
  );

void [{ ic: 'circle-check' }, { ic: 'calendar-check' }];

/** Formulário respondido pelo cliente, com o nome dele. campos: {rotulo, valor, obrigatorio, tipo}. */
const formularioPublico = (o = {}) => {
  const d = {
    nome: 'Thiago',
    titulo: 'Qualificação de cliente',
    prazo: '13/03/2027',
    texto: 'Leva dois minutos e ajuda a preparar um orçamento do tamanho certo para você.',
    preenchidos: 3,
    obrigatorios: 5,
    secoes: [
      {
        titulo: 'Sobre você',
        campos: [
          { rotulo: 'Nome', valor: 'Thiago Moura', obrigatorio: true },
          { rotulo: 'Cargo', valor: 'Engenheiro' },
          { rotulo: 'E-mail', valor: 'thiago@exemplo.com.br' },
        ],
      },
      {
        titulo: 'Sobre a empresa',
        campos: [
          { rotulo: 'Empresa', valor: 'Moura Engenharia', obrigatorio: true },
          { rotulo: 'Segmento', valor: 'Construção', obrigatorio: true, tipo: 'select' },
          { rotulo: 'Número de funcionários', valor: '85' },
        ],
      },
    ],
    opcoes: null,
    enviar: true,
    ...o,
  };

  if (d.enviado) {
    return publicaFim(
      d,
      'ui-formulario ui-formulario--enviado',
      'circle-check',
      'Respostas enviadas',
      '<p class="ui-publica__texto-fim" tw="max-w-sm text-sm text-muted-foreground">Obrigado. Recebemos suas respostas, e este link não abre mais.</p>',
    );
  }

  return publica(
    d,
    'ui-formulario',
    `<div class="ui-publica__cabeca" tw="grid gap-1"><p class="ui-publica__quem" tw="text-sm text-muted-foreground">Olá, <span class="ui-publica__nome" tw="">${esc(d.nome)}</span></p><h1 class="ui-publica__titulo" tw="text-xl font-semibold">${esc(d.titulo)}</h1><p class="ui-publica__prazo" tw="text-xs text-muted-foreground tabular-nums">Responda até ${esc(d.prazo)}</p></div><p class="ui-publica__texto" tw="text-sm">${esc(d.texto)}</p><p class="ui-formulario__contagem" tw="text-xs text-muted-foreground tabular-nums">Campos obrigatórios preenchidos: <span class="ui-formulario__feitos" tw="">${esc(d.preenchidos)}</span> de ${esc(d.obrigatorios)}</p>${junta(
      d.secoes,
      (s) =>
        `<div class="ui-publica__secao" tw="grid gap-4"><p class="ui-publica__legenda" tw="mb-1 text-base font-semibold">${esc(s.titulo)}</p>${junta(s.campos, campo)}${s.opcoes ? `<div class="ui-formulario__opcoes" tw="grid gap-2"><p class="ui-formulario__pergunta" tw="mb-1.5 text-sm font-medium">${esc(s.pergunta)}<span class="ui-campo__obrigatorio">*</span></p>${junta(s.opcoes, (k) => `<span class="ui-formulario__opcao" tw="flex items-center gap-2 text-sm">${caixa({ marcada: k.marcada })}${esc(k.texto)}</span>`)}</div>` : ''}</div>`,
    )}${d.enviar ? botao({ texto: 'Enviar respostas', classe: 'ui-publica__enviar' }) : ''}`,
  );
};
/** Página pública de agendamento. etapa: servico | horario | escolhido | confirmado. */
const agendaPublica = (o = {}) => {
  const d = {
    empresa: 'Aurora Distribuidora',
    etapa: 'horario',
    servicos: [
      ['Demonstração de produto', '45 min'],
      ['Reunião comercial', '1 h'],
      ['Visita técnica', '1 h 30 min'],
    ],
    servico: 2,
    semana: '11/02 a 17/02',
    dias: ['Segunda, 15/02', 'Terça, 16/02', 'Quarta, 17/02'],
    dia: 0,
    diaTitulo: 'Segunda-feira, 15/02',
    horas: [
      ['08:00', 'Rafael Nunes'],
      ['13:00', 'Rafael Nunes'],
      ['14:30', 'Rafael Nunes'],
      ['16:00', 'Camila Rocha'],
      ['16:00', 'Rafael Nunes'],
    ],
    hora: 1,
    dados: true,
    nome: '',
    telefone: '',
    aceite: false,
    ...o,
  };
  const [h, q] = d.horas[d.hora] || ['', ''];

  if (d.etapa === 'confirmado') {
    return publicaFim(
      d,
      'ui-agendar ui-agendar--confirmado',
      'calendar-check',
      'Horário agendado!',
      `<p class="ui-agendar__anote" tw="text-sm font-medium">Anote: ${esc(d.servicos[d.servico][0])}, ${esc(d.diaTitulo.toLowerCase())}, ${esc(h)}, com ${esc(q)}.</p>${botao({ tipo: 'contorno', icone: 'calendar-plus', texto: 'Adicionar ao calendário' })}<p class="ui-publica__texto-fim">Se já conversamos pelo WhatsApp, a confirmação chega por lá. Para mudar ou cancelar, fale com a gente.</p>`,
    );
  }

  const op = (c, a, b, on) =>
    `<span class="ui-opcao ui-opcao--${c}${on ? ' ui-opcao--escolhida' : ''}" tw="flex min-h-11 items-center rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-foreground shadow-xs"><span class="ui-opcao__textos" tw="grid"><span class="ui-opcao__nome" tw="font-medium tabular-nums">${esc(a)}</span>${b ? `<span class="ui-opcao__detalhe" tw="text-xs opacity-80">${esc(b)}</span>` : ''}</span></span>`;
  const horario =
    d.etapa === 'servico'
      ? '<p class="ui-agendar__espera" tw="text-sm text-muted-foreground">Escolha o serviço</p>'
      : `<div class="ui-agendar__bloco ui-agendar__horario" tw="grid gap-2"><p class="ui-publica__legenda">Dia e horário</p>${
          d.etapa === 'escolhido'
            ? `<div class="ui-agendar__escolhido" tw="flex items-center justify-between gap-3 rounded-lg border border-primary bg-primary/5 px-3 py-2"><p class="ui-agendar__resumo" tw="min-w-0 text-sm"><span class="ui-agendar__quando" tw="block font-medium">${esc(d.diaTitulo)} às ${esc(h)}</span><span class="ui-agendar__com" tw="block text-muted-foreground">com ${esc(q)}</span></p>${botao({ tipo: 'contorno', tamanho: 'sm', texto: 'Trocar' })}</div>`
            : `<div class="ui-agendar__semana" tw="mb-1 flex items-center justify-between gap-2">${botao({ tipo: 'contorno', tamanho: 'icone', icone: 'chevron-left', estado: d.semanaAnterior ? '' : 'desligado' })}<span class="ui-agendar__periodo" tw="text-sm text-muted-foreground">${esc(d.semana)}</span>${botao({ tipo: 'contorno', tamanho: 'icone', icone: 'chevron-right' })}</div><div class="ui-agendar__dias" tw="grid grid-cols-2 gap-2">${d.dias.map((x, i) => op('dia', x, '', i === d.dia)).join('')}</div><p class="ui-agendar__dia" tw="mt-1 text-sm font-medium">${esc(d.diaTitulo)}</p><div class="ui-agendar__horas" tw="grid grid-cols-2 gap-2">${d.horas.map(([x, y], i) => op('hora', x, 'com ' + y, d.marcada && i === d.hora)).join('')}</div>`
        }</div>`;

  return publica(
    d,
    'ui-agendar',
    `<div class="ui-publica__cabeca"><p class="ui-publica__quem">${esc(d.empresa)}</p><h1 class="ui-publica__titulo">Agendar horário</h1></div><div class="ui-agendar__bloco ui-agendar__servicos"><p class="ui-publica__legenda">Serviço</p>${d.servicos.map(([x, y], i) => op('servico', x, y, d.etapa !== 'servico' && i === d.servico)).join('')}</div>${horario}${
      d.dados
        ? `<div class="ui-agendar__dados" tw="grid gap-4"><p class="ui-publica__legenda ui-agendar__risco">Seus dados</p>${campo({ rotulo: 'Nome', obrigatorio: true, valor: d.nome, classe: 'ui-agendar__nome' })}${campo({ rotulo: 'WhatsApp com DDD', obrigatorio: true, valor: d.telefone, ajuda: 'Se já conversamos pelo WhatsApp, a confirmação e o lembrete chegam por lá.', classe: 'ui-agendar__telefone' })}</div>${d.privacidade ? `<p class="ui-agendar__privacidade" tw="rounded-lg border border-border bg-surface px-3 py-2 text-sm">Usamos seu nome e telefone só para marcar este horário e falar com você sobre ele pelo WhatsApp (confirmação, lembrete e, se o serviço pedir, uma ficha). Você pode pedir para parar de receber mensagens ou para apagar seus dados quando quiser.</p>` : ''}<div class="ui-agendar__aceite" tw="flex items-start gap-2 text-sm">${caixa({ marcada: d.aceite })}Li e aceito o aviso de privacidade</div>${botao({ texto: 'Agendar', classe: 'ui-publica__enviar' })}`
        : ''
    }`,
  );
};

/* ---------- 14 e 17: lista de leads e troca em lote ---------- */
const COR_ETAPA = { 'Novo contato': '#3b82f6', Qualificação: '#6366f1' };
/** Linha da lista de leads. `nova` pinta o fundo de seleção para o lead que acabou de chegar. */
const linhaLead = (o = {}) => {
  const d = {
    nome: 'Helena Martins',
    email: 'helena@exemplo.com.br',
    telefone: '(11) 90000-0101',
    origem: 'WhatsApp',
    etapa: 'Novo contato',
    valor: 8900,
    responsavel: 'Camila Rocha',
    ...o,
  };

  return `<div class="ui ui-lead${d.marcado ? ' ui-lead--marcado' : ''}${X(d)}" tw="flex h-11 items-center border-b border-border bg-card text-sm"${A({ largura: 1000, ...d })}><span class="ui-lead__caixa" tw="w-10 shrink-0 px-3">${caixa({ marcada: d.marcado })}</span><span class="ui-lead__nome" tw="w-[190px] shrink-0 truncate px-3 font-medium">${esc(d.nome)}</span><span class="ui-lead__email" tw="w-[200px] shrink-0 truncate px-3">${esc(d.email)}</span><span class="ui-lead__telefone" tw="w-[150px] shrink-0 px-3 tabular-nums">${esc(d.telefone)}</span><span class="ui-lead__origem" tw="w-[140px] shrink-0 px-3">${selo({ tom: 'tipo', texto: d.origem })}</span><span class="ui-lead__etapa" tw="w-[130px] shrink-0 px-3"><span class="ui ui-selo ui-selo--tipo"><span class="ui-lead__cor" tw="size-1.5 shrink-0 rounded-[2px]" style="background:${esc(d.cor || COR_ETAPA[d.etapa] || '#3b82f6')}"></span>${esc(d.etapa)}</span></span><span class="ui-lead__responsavel" tw="min-w-0 flex-1 truncate px-3">${d.responsavel ? esc(d.responsavel) : '<span class="ui-lead__sem" tw="text-muted-foreground">—</span>'}</span></div>`;
};
const LEADS = [
  {
    nome: 'Leonardo Assis',
    email: 'leonardo@exemplo.com.br',
    telefone: '(11) 90000-0190',
    origem: 'Instagram',
    responsavel: '',
  },
  {},
  {
    nome: 'Edson Barreto',
    email: 'edson@exemplo.com.br',
    telefone: '(11) 90000-0106',
    origem: 'Indicação',
    responsavel: 'Bianca Prado',
  },
  {
    nome: 'Thiago Moura',
    email: 'thiago@exemplo.com.br',
    telefone: '(11) 90000-0108',
    origem: 'Indicação',
    etapa: 'Qualificação',
  },
];
const listaLeads = (o = {}) => {
  const d = { leads: LEADS, ...o };
  const t = (c, n) => `<span class="ui-lead__${c}">${n}</span>`;

  return `<div class="ui ui-lista-leads${X(d)}" tw="overflow-hidden rounded-xl border border-border bg-card shadow-xs"${A({ largura: 1000, ...d })}><div class="ui-lista-leads__titulos" tw="meta-label flex h-10 items-center border-b border-border bg-surface text-muted-foreground">${t('caixa', caixa({ marcada: d.leads.every((l) => l.marcado) }))}${t('nome', 'Nome')}${t('email', 'E-mail')}${t('telefone', 'Telefone')}${t('origem', 'Origem do lead')}${t('etapa', 'Etapa')}${t('responsavel', 'Responsável')}</div>${junta(d.leads, (l) => linhaLead({ largura: '100%', ...l }))}</div>`;
};
/** Faixa que aparece ao marcar leads. */
const barraSelecao = (o = {}) => {
  const d = { quantos: 50, ...o };

  return `<div class="ui ui-selecao${X(d)}" tw="flex items-center gap-2.5 rounded-xl border border-primary/30 bg-popover px-4 py-2.5 text-sm"${A({ largura: 1000, ...d })}>${selo({ tom: 'neutro', texto: `${d.quantos} selecionados`, classe: 'ui-selecao__quantos' })}<span class="ui-selecao__nota" tw="flex-1 text-xs text-muted-foreground">${d.quantos === 2 ? '' : 'Mesclar exige exatamente 2 leads.'}</span>${botao({ tamanho: 'sm', icone: 'pencil-line', texto: 'Editar em massa', classe: 'ui-selecao__editar' })}${botao({ tipo: 'contorno', tamanho: 'sm', icone: 'combine', texto: 'Mesclar', estado: d.quantos === 2 ? '' : 'desligado' })}${botao({ tipo: 'contorno', tamanho: 'sm', texto: 'Limpar seleção' })}</div>`;
};
/** Diálogo "Editar em massa". responsavel: nome escolhido; lista: true abre as opções. */
const editarEmMassa = (o = {}) => {
  const d = {
    quantos: 50,
    alterar: 'responsável',
    responsavel: '',
    lista: false,
    opcoes: ['Sem responsável', 'Bianca Prado', 'Camila Rocha', 'Marcos Teixeira', 'Rafael Nunes'],
    ativa: -1,
    ...o,
  };

  return dialogo({
    titulo: 'Editar em massa',
    subtitulo: `Marque o que muda nos ${d.quantos} leads selecionados. O resto fica como está.`,
    id: d.id,
    classe: 'ui-massa ' + (d.classe || ''),
    estilo: 'width:512px;' + (d.estilo || ''),
    conteudo: `<div class="ui-massa__campos" tw="rounded-xl border border-border">${junta(
      ['etapa', 'origem do lead', 'responsável', 'etiquetas'],
      (n) => {
        const on = n === d.alterar;

        return `<div class="ui-massa__campo${on ? ' ui-massa__campo--ligado' : ''}" tw="relative flex flex-col gap-2 border-b border-border px-3 py-3"><span class="ui-massa__rotulo" tw="flex items-center gap-2 text-sm font-medium">${caixa({ marcada: on })}Alterar ${n}</span>${on ? campo({ tipo: 'select', valor: d.responsavel, dica: 'Selecione', classe: 'ui-massa__valor' }) + (d.lista ? `<span class="ui-massa__opcoes" tw="absolute top-full right-3 left-3 z-10 -mt-2 grid rounded-lg bg-popover p-1 text-sm shadow-md ring-1 ring-foreground/10">${d.opcoes.map((k, i) => `<span class="ui-massa__opcao${i === d.ativa ? ' ui-massa__opcao--ativa' : ''}" tw="rounded-md py-1 pr-8 pl-1.5">${esc(k)}</span>`).join('')}</span>` : '') : ''}</div>`;
      },
    )}</div>`,
    rodape:
      botao({ tipo: 'contorno', texto: 'Cancelar' }) +
      botao({ texto: `Aplicar a ${d.quantos} leads`, classe: 'ui-massa__aplicar' }),
  });
};

/* ---------- 15: CNPJ ---------- */
/** Campo CNPJ do novo lead. estado: '' | consultando | achou. sugestoes: {campo, texto}. */
const cnpj = (o = {}) => {
  const d = {
    valor: '99.345.678/0001-73',
    estado: '',
    cursor: false,
    sugestoes: [
      { campo: 'Empresa', texto: 'Prates Materiais Ltda.' },
      { campo: 'Cidade', texto: 'Santo André' },
      { campo: 'UF', texto: 'SP' },
    ],
    ...o,
  };

  return `<div class="ui ui-cnpj${X(d)}" tw="grid gap-2 text-sm"${A({ largura: 474, ...d })}>${campo({ rotulo: 'CNPJ', valor: d.valor, dica: '00.000.000/0000-00', cursor: d.cursor, estado: d.cursor ? 'foco' : '', classe: 'ui-cnpj__campo' })}<div class="ui-cnpj__busca" tw="flex">${botao({ tipo: 'contorno', tamanho: 'sm', icone: d.estado === 'consultando' ? 'loader-circle' : 'search', texto: d.estado === 'consultando' ? 'Consultando a Receita…' : 'Buscar dados na Receita', estado: d.valor && d.valor.length === 18 ? '' : 'desligado', classe: 'ui-cnpj__buscar' })}</div>${
    d.estado === 'achou'
      ? `<div class="ui-cnpj__sugestoes" tw="rounded-xl border border-border">${junta(d.sugestoes, (s) => `<div class="ui-cnpj__sugestao" tw="flex items-start gap-2 border-b border-border px-2.5 py-2">${caixa({ marcada: true, classe: 'ui-cnpj__caixa' })}<span class="ui-cnpj__dado" tw="grid gap-0.5 text-sm"><span class="ui-cnpj__rotulo" tw="text-xs text-muted-foreground">${esc(s.campo)}</span><span class="ui-cnpj__texto" tw="">${esc(s.texto)}</span></span></div>`)}</div><div class="ui-cnpj__acoes" tw="flex gap-2">${botao({ tamanho: 'sm', texto: 'Aplicar ao formulário', classe: 'ui-cnpj__aplicar' })}${botao({ tipo: 'contorno', tamanho: 'sm', texto: 'Fechar' })}</div>`
      : ''
  }</div>`;
};

void [{ ic: 'loader-circle' }, { ic: 'search' }];

/* ---------- 16: distribuição de leads ---------- */
const regra = (o = {}) => {
  const d = {
    ordem: 1,
    nome: 'Oficinas e indústrias',
    condicao: 'Segmento é um de Oficina mecânica, Indústria, Construção, Logística',
    destino: 'Rafael Nunes',
    ligada: true,
    ...o,
  };

  return `<div class="ui ui-regra${X(d)}" tw="flex items-center gap-3 border-b border-border px-3 py-2 text-sm"${A({ largura: 862, ...d })}><span class="ui-regra__alca" tw="flex size-7 items-center justify-center text-muted-foreground">${I('grip-vertical', 16)}</span><span class="ui-regra__ordem" tw="w-6 text-xs text-muted-foreground tabular-nums">${esc(d.ordem)}.</span><div class="ui-regra__textos" tw="grid min-w-0 flex-1 gap-0.5"><p class="ui-regra__nome" tw="text-sm font-medium">${esc(d.nome)}</p><p class="ui-regra__condicao" tw="text-sm text-muted-foreground">${esc(d.condicao)} <span class="ui-regra__seta" tw="">→</span> <span class="ui-regra__destino" tw="text-foreground">${esc(d.destino)}</span></p></div><span class="ui-regra__ligada" tw="flex items-center gap-2 text-sm">${chave({ ligada: d.ligada })}${d.ligada ? 'Ligada' : 'Desligada'}</span><span class="ui-regra__acoes" tw="flex">${junta(['arrow-up', 'arrow-down', 'pencil', 'trash-2'], (i) => botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: i, estado: i === 'arrow-up' && d.ordem === 1 ? 'desligado' : '' }))}</span></div>`;
};

void [{ ic: 'arrow-up' }, { ic: 'arrow-down' }];

const distribuicao = (o = {}) => {
  const d = {
    ligada: true,
    padrao: 'Rodízio geral (todos os usuários ativos)',
    regras: [
      {},
      {
        ordem: 2,
        nome: 'Escritórios, clínicas e escolas',
        condicao: 'Segmento é um de Escritório, Saúde, Educação, Varejo, Hotelaria, Serviços',
        destino: 'Grupo Equipe de escritórios',
      },
    ],
    ...o,
  };

  return `<div class="ui ui-distribuicao${X(d)}" tw="grid gap-5 text-sm"${A({ largura: 862, ...d })}><div class="ui-distribuicao__geral" tw="grid max-w-2xl gap-4"><span class="ui-distribuicao__chave" tw="flex items-center gap-2 text-sm">${chave({ ligada: d.ligada })}Distribuir leads novos automaticamente</span>${campo({ rotulo: 'Se nenhuma regra se aplicar', tipo: 'select', valor: d.padrao, classe: 'ui-distribuicao__padrao' })}</div><div class="ui-distribuicao__regras" tw="grid gap-2"><div class="ui-distribuicao__topo" tw="flex items-end justify-between gap-3"><div class="ui-distribuicao__titulos" tw="grid gap-0.5"><h3 class="ui-distribuicao__titulo" tw="text-sm font-semibold">Regras</h3><p class="ui-distribuicao__sub" tw="text-xs text-muted-foreground tabular-nums">Avaliadas de cima para baixo: a primeira que se aplicar define o responsável. ${d.regras.length}/50</p></div>${botao({ tipo: 'contorno', tamanho: 'sm', icone: 'plus', texto: 'Nova regra' })}</div><div class="ui-distribuicao__lista" tw="overflow-hidden rounded-lg border border-border">${junta(d.regras, (r) => regra({ largura: '100%', ...r }))}</div></div></div>`;
};

/* ---------- 19: painel do negócio, para ler antes da ligação ---------- */
const contato = (o = {}) => {
  const d = {
    negocio: 'Contrato anual de suprimentos',
    nome: 'Gustavo Leal',
    valor: 126000,
    etapa: 'Negociação',
    funil: 'Vendas',
    responsavel: 'Camila Rocha',
    probabilidade: '75%',
    tarefa: { titulo: 'Fechar a condição de pagamento', data: '11/02/2027', atrasada: true },
    telefone: '(11) 90000-0120',
    email: 'gustavo@exemplo.com.br',
    interacao: '11/02/2027',
    agendamentos: [
      {
        quando: 'ter, 16/02 às 10:00',
        selo: 'Confirmado',
        tom: 'sucesso',
        texto: 'Reunião comercial com Camila Rocha · pela equipe',
      },
    ],
    historico: [],
    ...o,
  };
  const dado = (r, v) =>
    `<div class="ui-contato__dado" tw="grid content-start gap-0.5"><span class="ui-contato__rotulo" tw="text-xs text-muted-foreground">${r}</span><span class="ui-contato__info" tw="text-sm font-medium text-foreground">${esc(v)}</span></div>`;
  const linha = (r, v) =>
    `<div class="ui-contato__linha" tw="grid grid-cols-[120px_minmax(0,1fr)] gap-2 text-sm"><span class="ui-contato__chave" tw="text-muted-foreground">${r}</span><span class="ui-contato__texto" tw="flex min-w-0 items-center gap-3">${v}</span></div>`;
  const secao = (n, t, b, c) =>
    `<div class="ui-contato__secao ui-contato__secao--${n}" tw="grid gap-3 border-t border-border/70 pt-5"><div class="ui-contato__topo" tw="flex min-h-8 items-center justify-between gap-2"><h3 class="ui-contato__subtitulo" tw="text-sm font-semibold">${t}</h3>${b}</div>${c}</div>`;

  return `<div class="ui ui-contato${X(d)}" tw="relative flex flex-col bg-background text-sm text-foreground shadow-lg ring-1 ring-border/60"${A({ largura: 576, ...d })}><div class="ui-contato__cabeca" tw="flex flex-col gap-1 border-b border-border px-6 py-5 pr-14"><h2 class="ui-contato__titulo" tw="text-lg leading-snug font-semibold tracking-tight">${esc(d.negocio)}</h2><p class="ui-contato__nome" tw="text-sm text-muted-foreground">${esc(d.nome)}</p></div>${botao({ tipo: 'fantasma', tamanho: 'icone-sm', icone: 'x', classe: 'ui-contato__fechar' })}<div class="ui-contato__corpo" tw="grid content-start gap-5 px-6 py-5"><div class="ui-contato__resumo" tw="grid gap-4 rounded-xl border border-border bg-surface/60 p-4"><div class="ui-contato__alto" tw="flex items-end justify-between gap-6"><div class="ui-contato__quanto" tw="grid gap-0.5"><span class="ui-contato__rotulo">Valor</span><span class="ui-contato__valor" tw="text-3xl leading-tight font-semibold tracking-tight tabular-nums">${dinheiro(d.valor)}</span></div><div class="ui-contato__onde" tw="grid justify-items-start gap-1.5"><span class="ui-contato__rotulo">Etapa</span>${selo({ tom: 'etapa', texto: d.etapa, classe: 'ui-contato__etapa' })}</div></div><div class="ui-contato__dados" tw="grid grid-cols-3 gap-x-4 border-t border-border/60 pt-3">${dado('Funil', d.funil)}${dado('Responsável', d.responsavel)}${dado('Probabilidade', d.probabilidade)}</div></div><div class="ui-contato__acoes" tw="flex gap-1.5">${botao({ tipo: 'ganhou', icone: 'check', texto: 'Ganhou' })}${botao({ tipo: 'perdeu', icone: 'x', texto: 'Perdeu' })}${botao({ tipo: 'contorno', icone: 'pencil', texto: 'Editar negócio' })}${botao({ tipo: 'contorno', icone: 'arrow-right-left', texto: 'Mover para…' })}${botao({ tipo: 'fantasma', tamanho: 'icone', icone: 'ellipsis' })}</div>${
    d.tarefa
      ? secao(
          'tarefa',
          'Próxima tarefa',
          botao({ tipo: 'contorno', tamanho: 'sm', icone: 'plus', texto: 'Criar tarefa' }),
          `<p class="ui-contato__tarefa" tw="flex items-start gap-2.5 rounded-lg border border-border bg-card px-3 py-2.5 text-sm">${I('calendar-clock', 16, 'ui-contato__relogio')}<span class="ui-contato__proxima" tw="min-w-0"><span class="ui-contato__tarefa-nome" tw="font-medium">${esc(d.tarefa.titulo)}</span><span class="ui-contato__prazo${d.tarefa.atrasada ? ' ui-contato__prazo--atrasado' : ''}" tw="block text-xs text-muted-foreground tabular-nums">${esc(d.tarefa.data)}${d.tarefa.atrasada ? ' · atrasada' : ''}</span></span></p>`,
        )
      : ''
  }${secao(
    'lead',
    'Lead',
    botao({ tipo: 'contorno', tamanho: 'sm', icone: 'pencil', texto: 'Editar lead' }),
    `<div class="ui-contato__linhas" tw="grid gap-2">${linha('Nome', esc(d.nome))}${linha('Telefone', `${esc(d.telefone)}<span class="ui-contato__ligar" tw="inline-flex gap-1.5">${botao({ tipo: 'contorno', tamanho: 'xs', icone: 'message-circle', texto: 'WhatsApp' })}${botao({ tipo: 'contorno', tamanho: 'xs', icone: 'phone', texto: 'Ligar', classe: 'ui-contato__telefone' })}</span>`)}${linha('E-mail', esc(d.email))}${linha('Última interação', esc(d.interacao))}</div>`,
  )}${
    d.agendamentos.length
      ? secao(
          'agenda',
          'Agendamentos',
          '',
          junta(
            d.agendamentos,
            (g) =>
              `<div class="ui-contato__agendamento" tw="surface-subtle grid gap-1.5 p-3"><div class="ui-contato__quando" tw="flex items-start justify-between gap-2 text-sm font-medium tabular-nums">${esc(g.quando)}${selo({ tom: g.tom || 'contorno', texto: g.selo })}</div><p class="ui-contato__sobre" tw="text-xs text-muted-foreground">${esc(g.texto)}</p></div>`,
          ),
        )
      : ''
  }${
    d.historico.length
      ? secao(
          'historico',
          'Histórico recente',
          '<span class="ui-contato__rotulo">Deste negócio</span>',
          `<div class="ui-contato__mudancas" tw="grid gap-1.5">${junta(d.historico, (h) => `<div class="ui-contato__mudanca" tw="flex items-baseline justify-between gap-3 text-sm">${esc(h.texto)}<span class="ui-contato__rotulo">${esc(h.data)}</span></div>`)}</div>`,
        )
      : ''
  }</div></div>`;
};

/* ---------- 20: permissões por campo ---------- */
/** campos: {nome, operador, assistente}. Valores do produto: Editar | Ver | Oculto. */
const permissoes = (o = {}) => {
  const d = {
    campos: [
      { nome: 'Nome', operador: 'Editar', assistente: 'Oculto' },
      { nome: 'Segmento', extra: 'personalizado', operador: 'Editar', assistente: 'Oculto' },
      { nome: 'Telefone', operador: 'Editar', assistente: 'Oculto' },
    ],
    destaque: '',
    ...o,
  };
  const c = (t, w) => `<span class="ui-tabela__celula" style="width:${w}%">${t}</span>`;
  const s = (k, papel) =>
    campo({
      tipo: 'select',
      valor: k[papel],
      estado: d.destaque === `${k.nome}:${papel}` ? 'foco' : '',
      classe: `ui-permissoes__valor ui-permissoes__valor--${papel}${k.nome === 'Nome' && papel === 'operador' ? ' ui-permissoes__valor--fixo' : ''}`,
    });

  return `<div class="ui ui-tabela ui-permissoes${X(d)}"${A({ largura: 862, ...d })}><div class="ui-tabela__titulos">${c('Campo', 37.84)}${c('Operador', 31.08)}${c('Assistente', 31.08)}</div>${junta(d.campos, (k) => linhaTabela(c(`<span class="ui-permissoes__campo" tw="flex items-center gap-2 text-sm">${esc(k.nome)}${k.extra ? `<span class="ui-permissoes__extra" tw="text-2xs text-muted-foreground">${esc(k.extra)}</span>` : ''}</span>`, 37.84) + c(s(k, 'operador'), 31.08) + c(s(k, 'assistente'), 31.08), ' ui-permissoes__linha'))}</div>`;
};

/* ---------- 24: o que o bot pode fazer ---------- */
/** acoes: {nome, nivel}. Níveis: Faz sozinho | Pede minha aprovação | Passa para a equipe | Nunca faz. */
const autonomia = (o = {}) => {
  const d = {
    titulo: 'Agenda',
    acoes: [
      { nome: 'Consultar horários livres', nivel: 'Faz sozinho' },
      { nome: 'Reservar horário', nivel: 'Pede minha aprovação' },
    ],
    destaque: -1,
    ...o,
  };

  return `<div class="ui ui-autonomia${X(d)}" tw="grid gap-3 text-sm"${A({ largura: 894, ...d })}>${d.titulo ? `<h3 class="ui-autonomia__titulo" tw="text-sm font-semibold">${esc(d.titulo)}</h3>` : ''}<div class="ui-autonomia__lista" tw="overflow-hidden rounded-xl border border-border bg-card shadow-xs">${d.acoes.map((a, i) => `<div class="ui-autonomia__linha" tw="grid grid-cols-[minmax(0,1fr)_240px] items-center gap-2 border-b border-border px-5 py-3.5"><span class="ui-autonomia__acao" tw="flex items-center gap-1 text-sm font-medium">${esc(a.nome)}${botao({ tipo: 'fantasma', tamanho: 'icone-xs', icone: 'circle-question-mark', px: 13 })}</span>${campo({ tipo: 'select', valor: a.nivel, estado: d.destaque === i ? 'foco' : '', classe: 'ui-autonomia__nivel' })}</div>`).join('')}</div></div>`;
};

/* ---------- 21: quadro da equipe ---------- */
/** Cartão da equipe. prioridade: baixa | media | alta | urgente; prazoEstado: scheduled | today | overdue | done. */
const cartaoEquipe = (o = {}) => {
  const d = {
    titulo: 'Rios Coworking: 60 estações de trabalho',
    descricao:
      'Entrega em duas viagens, pela doca lateral. A montagem começa no mesmo dia, no segundo andar.',
    dias: 2,
    prioridade: 'alta',
    etiquetas: [
      { texto: 'Mobiliário', cor: 'azul' },
      { texto: 'Montagem', cor: 'roxo' },
    ],
    prazo: '16/02/2027',
    prazoEstado: 'scheduled',
    feitos: 2,
    itens: 4,
    comentarios: 2,
    responsavel: 'Camila Rocha',
    ...o,
  };
  const P = { baixa: 'Baixa', media: 'Média', alta: 'Alta', urgente: 'Urgente' };

  return `<div class="ui ui-cartao-equipe${d.estado ? ' ui-cartao-equipe--' + esc(d.estado) : ''}${X(d)}" tw="relative rounded-xl border border-border bg-card p-3.5 text-sm shadow-xs"${A({ largura: 283, ...d })}><p class="ui-cartao-equipe__tempo" tw="mb-2 text-2xs text-muted-foreground">${esc(d.dias)} ${d.dias === 1 ? 'dia' : 'dias'} nesta coluna</p><div class="ui-cartao-equipe__etiquetas" tw="mb-2 flex flex-wrap items-center gap-1">${d.prioridade ? `<span class="ui-ficha ui-ficha--${esc(d.prioridade)}">${P[d.prioridade]}</span>` : ''}${junta(d.etiquetas, (e) => `<span class="ui-ficha ui-ficha--${esc(e.cor || 'cinza')}">${esc(e.texto)}</span>`)}</div><p class="ui-cartao-equipe__titulo" tw="text-sm leading-snug font-semibold text-foreground">${esc(d.titulo)}</p>${d.descricao ? `<p class="ui-cartao-equipe__descricao" tw="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">${esc(d.descricao)}</p>` : ''}<div class="ui-cartao-equipe__pe" tw="mt-3 flex items-center justify-between gap-2"><div class="ui-cartao-equipe__fatos" tw="flex min-w-0 flex-wrap items-center gap-1.5">${d.prazo ? `<span class="ui-ficha ui-ficha--${esc(d.prazoEstado)} ui-cartao-equipe__prazo">${I('calendar-days', 12)}${esc(d.prazo)}</span>` : ''}${d.itens ? `<span class="ui-ficha ui-cartao-equipe__checklist">${I('square-check-big', 12)}${esc(d.feitos)}/${esc(d.itens)}</span>` : ''}${d.comentarios ? `<span class="ui-cartao-equipe__comentarios" tw="inline-flex items-center gap-1 px-1 text-xs text-muted-foreground tabular-nums">${I('message-square', 14)}${esc(d.comentarios)}</span>` : ''}</div><div class="ui-cartao-equipe__quem" tw="flex shrink-0 items-center gap-0.5">${botao({ tipo: 'fantasma', tamanho: 'icone-xs', icone: 'ellipsis', px: 16, classe: 'ui-cartao-equipe__mais' })}${avatar({ tom: 'azul', nome: d.responsavel })}</div></div></div>`;
};
/** Coluna da equipe. limite mostra "2/3". `sobre: true` = recebendo um cartão. */
const colunaEquipe = (o = {}) => {
  const d = {
    nome: 'Pedido confirmado',
    cartoes: [
      {},
      {
        titulo: 'Moreira Imóveis: mesas das 3 filiais',
        descricao: 'Uma filial por dia, começando por Santo André.',
        dias: 1,
        prioridade: 'media',
        etiquetas: [{ texto: 'Mobiliário', cor: 'azul' }],
        prazo: '17/02/2027',
        feitos: 1,
        itens: 2,
        comentarios: 0,
        responsavel: 'Bianca Prado',
      },
    ],
    ...o,
  };

  return `<div class="ui ui-coluna-equipe${d.sobre ? ' ui-coluna-equipe--sobre' : ''}${X(d)}" tw="flex flex-col rounded-xl border border-border bg-surface p-[13.6px] text-sm"${A({ largura: 312, ...d })}><div class="ui-coluna-equipe__topo" tw="mb-[14.4px] flex h-7 items-center justify-between gap-1.5"><h2 class="ui-coluna-equipe__nome" tw="flex min-w-0 flex-1 items-center gap-2 text-[12.48px] font-semibold tracking-tight"><span class="ui-coluna-equipe__texto" tw="ml-[6.4px] truncate">${esc(d.nome)}</span><span class="ui-coluna-equipe__quantos" tw="ml-[6.4px] rounded-full bg-muted px-2 py-0.5 text-[12.48px] leading-4 font-medium text-muted-foreground tabular-nums">${d.cartoes.length}${d.limite ? `/${esc(d.limite)}` : ''}</span></h2><span class="ui-coluna-equipe__acoes" tw="flex gap-0.5">${junta(['arrow-left', 'arrow-right', 'pencil', 'trash-2'], (i) => botao({ tipo: 'fantasma', tamanho: 'icone-xs', icone: i, px: 14 }))}</span></div><div class="ui-coluna-equipe__cartoes" tw="flex flex-col gap-2.5 pb-3">${junta(d.cartoes, (c) => cartaoEquipe({ largura: '100%', ...c }))}</div><span class="ui-coluna-equipe__novo" tw="flex h-8 items-center justify-center gap-1.5 rounded-lg border border-dashed border-border/90 bg-card/60 text-[13px] font-medium text-muted-foreground shadow-xs">${I('plus', 16)}Adicionar card</span></div>`;
};

void [{ ic: 'arrow-left' }];

/** Checklist aberta no card. itens: {texto, feito}. */
const checklist = (o = {}) => {
  const d = {
    itens: [
      { texto: 'Carregar o caminhão', feito: true },
      { texto: 'Avisar o cliente da saída', feito: true },
      { texto: 'Colher a assinatura' },
    ],
    ...o,
  };
  const n = d.itens.filter((i) => i.feito).length;
  const pc = Math.round((n / (d.itens.length || 1)) * 100);

  return `<div class="ui ui-checklist${X(d)}" tw="grid gap-2 text-sm"${A({ largura: 640, ...d })}><div class="ui-checklist__topo" tw="flex items-center justify-between"><h3 class="ui-checklist__titulo" tw="eyebrow flex items-center gap-1.5 text-muted-foreground">${I('square-check-big', 14)}Checklist</h3><span class="ui-checklist__conta" tw="text-xs text-muted-foreground tabular-nums">${n}/${d.itens.length} · ${pc}%</span></div><div class="ui-checklist__trilho" tw="h-1.5 w-full overflow-hidden rounded-full bg-muted"><div class="ui-checklist__barra" tw="h-full rounded-full bg-primary" style="width:${pc}%"></div></div>${junta(
    d.itens,
    (i) =>
      `<div class="ui-checklist__item${i.feito ? ' ui-checklist__item--feito' : ''}" tw="flex items-center gap-2.5 rounded-lg border border-border/70 bg-card/60 px-2.5 py-1.5">${caixa({ marcada: i.feito })}<span class="ui-checklist__texto" tw="flex h-9 flex-1 items-center rounded-lg border border-border bg-card px-3 text-sm shadow-xs">${esc(i.texto)}</span>${botao({ tipo: 'fantasma', tamanho: 'icone-xs', icone: 'x', px: 14, classe: 'ui-checklist__tirar' })}</div>`,
  )}</div>`;
};
