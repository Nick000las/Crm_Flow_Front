/**
 * @file Fábrica única das query keys do CRM. Invalidar por prefixo (`crmKeys.leads()`) alcança
 * todas as páginas/filtros de uma vez.
 */
/**
 * Fábrica única das query keys do CRM. Invalidar por prefixo
 * (`crmKeys.leads()`) alcança todas as páginas/filtros de uma vez.
 */
export const crmKeys = {
  all: () => ['crm'],
  campos: () => ['crm', 'campos'],
  leads: () => ['crm', 'leads'],
  leadsSearch: (params) => ['crm', 'leads', params],
  lead: (id) => ['crm', 'lead', id],
  // Dentro do prefixo `leads()`: o que muda a lista muda o quadro, sem listar
  // o quadro em cada mutação do CRM.
  // Prefixo de todos os quadros (o selo de alerta muda em todos ao marcar visto).
  quadros: () => ['crm', 'leads', 'quadro'],
  quadro: (ref) => [...crmKeys.quadros(), ref],
  quadroColunas: (ref) => ['crm', 'leads', 'quadro', ref, 'colunas'],
  quadroCardsTodos: (ref) => [...crmKeys.quadro(ref), 'cards'],
  // Sem `consulta`/`filtros`, o prefixo da coluna: alcança todas as consultas dela.
  quadroCards: (ref, colunaRef, consulta) => [
    ...crmKeys.quadroCardsTodos(ref),
    colunaRef,
    ...(consulta ? [consulta] : []),
  ],
  quadroResumo: (ref, colunaRef, filtros) => [
    ...crmKeys.quadro(ref),
    'resumo',
    colunaRef,
    ...(filtros ? [filtros] : []),
  ],
  // Lista de Negócios (S2-012), também dentro do prefixo `leads()`.
  negociosTodos: () => ['crm', 'leads', 'negocios'],
  negocios: (consulta) => [...crmKeys.negociosTodos(), ...(consulta ? [consulta] : [])],
  // Painel do negócio (S2-013), dentro do prefixo `leads()`: mudar a oportunidade o recarrega.
  painelDoNegocio: (id) => ['crm', 'leads', 'painel', id],
  // Resumo da pessoa para o painel da conversa (S2-E03), dentro do prefixo `leads()`: qualquer
  // mudança de oportunidade ou orçamento no CRM o recarrega.
  resumoParaConversa: (leadId) => ['crm', 'leads', 'resumo-conversa', leadId],
  // Pontuação da conversa (S2-E06): por pessoa e em lote (colunas de lista). O prefixo
  // `pontuacoes()` alcança as duas leituras; o back recalcula em segundo plano ao salvar a regra.
  pontuacoes: () => ['crm', 'pontuacao-da-conversa'],
  pontuacaoDaPessoa: (leadId) => [...crmKeys.pontuacoes(), 'pessoa', leadId],
  pontuacoesEmLote: (leadIds) => [...crmKeys.pontuacoes(), 'lote', leadIds],
  // Forecast (FC2), também dentro do prefixo `leads()`: toda mutação do CRM que
  // invalida `leads()` (oportunidade, status, arquivo…) já recarrega o forecast.
  forecastTudo: () => ['crm', 'leads', 'forecast'],
  forecast: (params) => [...crmKeys.forecastTudo(), params],
  forecastLista: (params) => [...crmKeys.forecastTudo(), 'lista', params],
  // Assertividade (FC3): dentro do prefixo para recarregar junto com o resto do
  // forecast, embora os snapshots não mudem (o realizado de agora muda).
  forecastAssertividade: (params) => [...crmKeys.forecastTudo(), 'assertividade', params],
  // Fora do prefixo `lead(id)`: recarregar o lead não recarrega as abas.
  atividades: (leadId) => ['crm', 'atividades', leadId],
  historico: (leadId) => ['crm', 'historico', leadId],
  projetos: (leadId) => ['crm', 'projetos', leadId],
  oportunidades: (leadId) => ['crm', 'oportunidades', leadId],
  // Prefixo das oportunidades de todos os leads (ação em massa do forecast).
  oportunidadesTodas: () => ['crm', 'oportunidades'],
  linksDeFormulario: (leadId) => ['crm', 'formularios-da-pessoa', leadId],
  // Dentro do prefixo dos links: recarregar os links recarrega as respostas.
  respostasDeFormulario: (leadId) => ['crm', 'formularios-da-pessoa', leadId, 'respostas'],
  respostaDeFormulario: (leadId, id) => ['crm', 'formularios-da-pessoa', leadId, 'respostas', id],
  // Sem `todos`, o prefixo: alcança os não vistos (topo) e todos (aba).
  alertasDeFormulario: (leadId, todos) => [
    'crm',
    'formularios-da-pessoa',
    leadId,
    'alertas',
    ...(todos === undefined ? [] : [{ todos }]),
  ],
  formulariosDisponiveis: () => ['crm', 'formularios-disponiveis'],
  oportunidadesNaLixeira: (leadId) => ['crm', 'oportunidades', leadId, 'lixeira'],
  // Prefixo do histórico de todos os leads (edição em massa).
  historicos: () => ['crm', 'historico'],
  // Lista fixa do filtro (M16): fora do prefixo `historicos()`.
  historicoCategorias: () => ['crm', 'historico-categorias'],
  views: () => ['crm', 'views'],
  usuarios: () => ['crm', 'usuarios'],
  // Automações (S2-F01): gatilhos de etapa por funil e o histórico das execuções.
  automacoes: () => ['crm', 'automacoes'],
  gatilhosDoFunil: (pipelineId) => [...crmKeys.automacoes(), 'gatilhos', pipelineId],
  execucoesDeAutomacao: (filtro) => [...crmKeys.automacoes(), 'execucoes', filtro],
  camposConfigurados: () => ['crm', 'configuracoes', 'campos'],
  listas: () => ['crm', 'configuracoes', 'listas'],
  pipelines: () => ['crm', 'configuracoes', 'pipelines'],
  modelosDeFunil: () => ['crm', 'configuracoes', 'pipelines', 'modelos'],
  catalogo: () => ['crm', 'catalogo'],
  // Logo da marca do orçamento (VEN-05): Configurações › Marca do orçamento.
  marca: () => ['crm', 'configuracoes', 'marca'],
  // Busca de itens ativos do catálogo (orçamento, S2-D02): dentro do prefixo do catálogo.
  catalogoBusca: (busca) => ['crm', 'catalogo', 'busca', busca],
  // Orçamentos do negócio (S2-D02); sem `orcamentoId`, o prefixo da lista.
  orcamentos: (oportunidadeId) => ['crm', 'orcamentos', oportunidadeId],
  orcamentoHistorico: (oportunidadeId, orcamentoId) => [
    'crm',
    'orcamentos',
    oportunidadeId,
    orcamentoId,
    'historico',
  ],
  layout: () => ['crm', 'layout'],
  duplicidade: () => ['crm', 'configuracoes', 'duplicidade'],
  regras: () => ['crm', 'configuracoes', 'regras'],
  // B3: por pipeline; sem id = o padrão (como antes). `inatividades()` é o prefixo.
  inatividades: () => ['crm', 'configuracoes', 'inatividade'],
  inatividade: (pipelineId = null) => [
    'crm',
    'configuracoes',
    'inatividade',
    pipelineId ?? 'padrao',
  ],
  configCnpj: () => ['crm', 'configuracoes', 'cnpj'],
  distribuicao: () => ['crm', 'configuracoes', 'distribuicao'],
  permissoes: () => ['crm', 'configuracoes', 'permissoes'],
  assistenteAcoes: () => ['crm', 'configuracoes', 'assistente', 'acoes'],
  assistenteDestinos: () => ['crm', 'configuracoes', 'assistente', 'destinos'],
  assistenteEtapaDoAceite: () => ['crm', 'configuracoes', 'assistente', 'etapa-do-aceite'],
  configScore: () => ['crm', 'configuracoes', 'score'],
  lgpd: () => ['crm', 'configuracoes', 'lgpd'],
  // B8: anonimizar pode deixar pendência em outro módulo.
  anonimizacoesPendentes: () => ['crm', 'anonimizacoes', 'pendentes'],
  formularios: () => ['crm', 'configuracoes', 'formularios'],
  formulario: (id) => ['crm', 'configuracoes', 'formularios', id],
  formularioVersao: (id, versaoId) => [
    'crm',
    'configuracoes',
    'formularios',
    id,
    'versao',
    versaoId,
  ],
  // Fora do prefixo `formularios()`: mudar um campo recarrega só os elegíveis.
  formulariosElegiveis: () => ['crm', 'configuracoes', 'formularios-elegiveis'],
  // Prefixo de todos os leads abertos (`lead(id)`).
  leadsAbertos: () => ['crm', 'lead'],
  importJob: (jobId) => ['crm', 'import', jobId],
};
