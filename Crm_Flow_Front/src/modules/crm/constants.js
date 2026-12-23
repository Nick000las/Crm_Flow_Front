/**
 * @file Página do histórico do lead (o back aceita até 200).
 */
import { ROLES } from '../../lib/roles.js';

/**
 * Espelho de `Back/src/modules/nucleo/crm/constants.js`. Mudou lá, muda aqui
 * junto — o back continua sendo quem valida; isto só guia a interface.
 */

/** Papéis que configuram o CRM (campos, visibilidade) e fazem import/export. */
export const PAPEIS_GESTAO = Object.freeze([ROLES.DONO, ROLES.MASTER]);

/**
 * Feature flags do CRM (rollout gradual, não cobrança). Ligadas por tenant
 * pelo MASTER; chegam em `/auth/me` → `featuresAtivas`. Desligada = a
 * interface de antes. Use com `feature` no registry ou `temFeature`.
 */
export const CRM_FEATURES = Object.freeze({
  LISTAS: 'crm.listas',
  LAYOUT: 'crm.layout',
  ARQUIVO: 'crm.arquivo',
  ATIVIDADES: 'crm.atividades',
  DUPLICIDADE: 'crm.duplicidade',
  REGRAS: 'crm.regras',
  INATIVIDADE: 'crm.inatividade',
  MASSA: 'crm.massa',
  CNPJ: 'crm.cnpj',
  DISTRIBUICAO: 'crm.distribuicao',
  PERMISSOES: 'crm.permissoes',
  SCORE: 'crm.score',
  LGPD: 'crm.lgpd',
  TIMELINE: 'crm.timeline',
  FORMULARIOS: 'crm.formularios',
  FORECAST: 'crm.forecast',
  ASSISTENTE: 'crm.assistente',
  CATALOGO: 'crm.catalogo',
  EMAIL: 'crm.email',
});

/** Listas do tenant (Configurações › Listas); `:tipo` das rotas e `campo.lista`. */
export const TIPOS_LISTA = Object.freeze({
  STATUS: 'status',
  FONTE_LEAD: 'fonte_lead',
  MOTIVO_PERDA: 'motivo_perda',
  TIPO_ATIVIDADE: 'tipo_atividade',
  TAG: 'tag',
});

export const ROTULOS_LISTA = Object.freeze({
  [TIPOS_LISTA.STATUS]: 'Status',
  [TIPOS_LISTA.FONTE_LEAD]: 'Origem',
  [TIPOS_LISTA.MOTIVO_PERDA]: 'Motivos de perda',
  [TIPOS_LISTA.TIPO_ATIVIDADE]: 'Tipos de atividade',
  [TIPOS_LISTA.TAG]: 'Tags',
});

/** Só em status (obrigatória lá, proibida no resto). Relatórios e regras usam a categoria, não o nome. */
export const CATEGORIAS_STATUS = Object.freeze({
  ABERTO: 'aberto',
  GANHO: 'ganho',
  PERDIDO: 'perdido',
});

export const ROTULOS_CATEGORIA = Object.freeze({
  [CATEGORIAS_STATUS.ABERTO]: 'Aberto',
  [CATEGORIAS_STATUS.GANHO]: 'Ganho',
  [CATEGORIAS_STATUS.PERDIDO]: 'Perdido',
});

/** Pipelines (M2.5): espelho de `constants/pipelines.js` do back. */
export const LIMITE_PIPELINES = 5;

export const TIPOS_PIPELINE = Object.freeze({ VENDAS: 'sales', ATENDIMENTO: 'service' });

export const ROTULOS_TIPO_PIPELINE = Object.freeze({
  [TIPOS_PIPELINE.VENDAS]: 'Vendas',
  [TIPOS_PIPELINE.ATENDIMENTO]: 'Atendimento',
});

/** Quem assume o card de atendimento criado pela venda. */
export const REGRAS_DONO_ATENDIMENTO = Object.freeze({
  PESSOA: 'person_owner',
  USUARIO: 'specific_user',
  NINGUEM: 'none',
});

export const ROTULOS_REGRA_DONO = Object.freeze({
  [REGRAS_DONO_ATENDIMENTO.PESSOA]: 'O responsável pela pessoa',
  [REGRAS_DONO_ATENDIMENTO.USUARIO]: 'Um usuário específico',
  [REGRAS_DONO_ATENDIMENTO.NINGUEM]: 'Ninguém',
});

/**
 * Layout do lead (flag `crm.layout`): espelho de `constants/layout.js` do
 * back. Referência fixa = dado do lead que não é campo configurável; `coluna`
 * é a propriedade do lead lido.
 */
export const REFERENCIAS_FIXAS = Object.freeze({
  'lead.valor': { chave: 'valor', label: 'Valor', tipo: 'monetario', coluna: 'valor' },
  'lead.responsavel': {
    chave: 'usuarioResponsavelId',
    label: 'Responsável',
    tipo: 'usuario',
    coluna: 'usuario_responsavel_id',
  },
  'lead.estagio': {
    chave: 'funilEstagio',
    label: 'Estágio do funil',
    tipo: 'texto',
    coluna: 'estagio_nome',
  },
  'lead.criadoEm': { chave: 'createdAt', label: 'Criado em', tipo: 'data', coluna: 'created_at' },
});

export const LIMITES_LAYOUT = Object.freeze({
  SUBTITULO: 2,
  DESTAQUES: 4,
  SECOES: 12,
  NOME_SECAO: 60,
});

/** Campos do sistema que podem ser identificador; personalizado pode, se for texto. */
export const CHAVES_IDENTIFICADOR = Object.freeze(['nome', 'empresa', 'cnpj', 'cpf', 'email']);

/** Telas que consomem os campos; `visibilidade[contexto]` de cada campo. */
export const CONTEXTO = Object.freeze({
  CRIACAO: 'create_form',
  FICHA: 'detail',
  TABELA: 'table',
  FILTRO: 'filter',
});

export const ROTULOS_CONTEXTO = Object.freeze({
  [CONTEXTO.CRIACAO]: 'Criação',
  [CONTEXTO.FICHA]: 'Ficha',
  [CONTEXTO.TABELA]: 'Tabela',
  [CONTEXTO.FILTRO]: 'Filtros',
});

export const CAMADA = Object.freeze({ CAMADA_1: 1, CAMADA_2: 2, CAMADA_3: 3 });

export const TIPOS_CAMPO = Object.freeze({
  TEXTO: 'texto',
  NUMERO: 'numero',
  DATA: 'data',
  BOOLEANO: 'booleano',
  SELECAO: 'selecao',
  SELECAO_MULTIPLA: 'selecao_multipla',
  TEXTO_LONGO: 'texto_longo',
  MONETARIO: 'monetario',
  TELEFONE: 'telefone',
  EMAIL: 'email',
  URL: 'url',
  // M11: documentos (sem máscara no back), hora, usuário, período e endereço.
  CPF: 'cpf',
  CNPJ: 'cnpj',
  CEP: 'cep',
  HORA: 'hora',
  USUARIO: 'usuario',
  INTERVALO_DATAS: 'intervalo_datas',
  ENDERECO: 'endereco',
});

/** Partes do tipo `endereco`, na ordem do back (`PARTES_ENDERECO`). */
export const PARTES_ENDERECO = Object.freeze([
  'cep',
  'logradouro',
  'numero',
  'complemento',
  'bairro',
  'cidade',
  'uf',
]);

export const ROTULOS_PARTE_ENDERECO = Object.freeze({
  cep: 'CEP',
  logradouro: 'Logradouro',
  numero: 'Número',
  complemento: 'Complemento',
  bairro: 'Bairro',
  cidade: 'Cidade',
  uf: 'UF',
});

export const LIMITE_TEXTO_LONGO = 10_000;

export const TIPOS_COM_OPCOES = Object.freeze([TIPOS_CAMPO.SELECAO, TIPOS_CAMPO.SELECAO_MULTIPLA]);

/** Operadores aceitos em `filtros[].operador` de `POST /crm/leads/search`. */
export const OPERADORES_POR_TIPO = Object.freeze({
  texto: ['igual', 'contem', 'e_um_dos', 'vazio', 'nao_vazio'],
  numero: ['igual', 'entre', 'vazio', 'nao_vazio'],
  data: ['igual', 'entre', 'vazio', 'nao_vazio'],
  booleano: ['igual', 'vazio', 'nao_vazio'],
  selecao: ['igual', 'e_um_dos', 'vazio', 'nao_vazio'],
  selecao_multipla: ['contem', 'e_um_dos', 'vazio', 'nao_vazio'],
  texto_longo: ['contem', 'vazio', 'nao_vazio'],
  monetario: ['igual', 'entre', 'vazio', 'nao_vazio'],
  telefone: ['igual', 'contem', 'vazio', 'nao_vazio'],
  email: ['igual', 'contem', 'e_um_dos', 'vazio', 'nao_vazio'],
  url: ['igual', 'contem', 'vazio', 'nao_vazio'],
  cpf: ['igual', 'contem', 'vazio', 'nao_vazio'],
  cnpj: ['igual', 'contem', 'vazio', 'nao_vazio'],
  cep: ['igual', 'contem', 'vazio', 'nao_vazio'],
  endereco: ['contem', 'vazio', 'nao_vazio'],
  usuario: ['igual', 'e_um_dos', 'vazio', 'nao_vazio'],
  // `entre` no período = os dois períodos se sobrepõem.
  intervalo_datas: ['entre', 'vazio', 'nao_vazio'],
  hora: ['igual', 'entre', 'vazio', 'nao_vazio'],
});

export const BUSCA_LEADS = Object.freeze({
  TAMANHO_PADRAO: 50,
  TAMANHO_MAXIMO: 200,
  MAX_FILTROS: 20,
});

/** Opções do seletor de tamanho de página (todas ≤ `TAMANHO_MAXIMO`). */
export const TAMANHOS_PAGINA = Object.freeze([25, 50, 100, 200]);

/** Espera entre a última tecla na busca e a nova consulta. */
export const BUSCA_DEBOUNCE_MS = 300;

export const ESTRATEGIAS_DUPLICATA = Object.freeze(['pular', 'atualizar', 'criar']);

/** Duplicata = mesmo e-mail ou mesmo telefone (só dígitos) de um lead existente. */
export const ROTULOS_ESTRATEGIA = Object.freeze({
  pular: {
    rotulo: 'Pular',
    descricao: 'O lead que já existe fica como está; a linha da planilha é ignorada.',
  },
  atualizar: {
    rotulo: 'Atualizar',
    descricao: 'O lead que já existe recebe os dados da planilha.',
  },
  criar: {
    rotulo: 'Criar mesmo assim',
    descricao: 'Cria um lead novo para cada linha, mesmo que fique duplicado.',
  },
});

export const IMPORT_JOB_STATUS = Object.freeze({
  PENDENTE: 'pendente',
  PROCESSANDO: 'processando',
  CONCLUIDO: 'concluido',
  FALHOU: 'falhou',
});

export const IMPORTACAO = Object.freeze({
  MAX_LINHAS: 5_000,
  TAMANHO_MAXIMO_ARQUIVO_BYTES: 10 * 1024 * 1024,
});

export const EXPORTACAO = Object.freeze({
  MAX_LINHAS: 10_000,
  NOME_ARQUIVO: 'leads.xlsx',
});

/** Formatos do export; `csv` só com `crm.massa` (sem a flag, o back dá 403). */
export const FORMATOS_EXPORTACAO = Object.freeze({ XLSX: 'xlsx', CSV: 'csv' });

/** Edição em massa (`crm.massa`): espelho do limite do back. */
export const BULK = Object.freeze({ MAX_IDS: 200 });

/** Permissão por campo (`crm.permissoes`). Sem `acesso` no campo = `edit`. */
export const ACESSOS_CAMPO = Object.freeze({ EDITAR: 'edit', VER: 'view', OCULTO: 'hidden' });

export const ROTULOS_ACESSO = Object.freeze({ edit: 'Editar', view: 'Só ver', hidden: 'Oculto' });

/**
 * Colunas de Permissões por campo (`papeis` da resposta): OPERADOR com
 * `crm.permissoes`, BOT (o Assistente) com `crm.assistente`.
 */
export const PAPEIS_PERMISSAO = Object.freeze({ OPERADOR: ROLES.OPERADOR, BOT: ROLES.BOT });

/** Sem linha gravada: o OPERADOR edita tudo; o Assistente não vê nada. */
export const ACESSO_PADRAO_DO_PAPEL = Object.freeze({
  [ROLES.OPERADOR]: ACESSOS_CAMPO.EDITAR,
  [ROLES.BOT]: ACESSOS_CAMPO.OCULTO,
});

export const MENSAGEM_SEM_PERMISSAO = 'Sem permissão para editar';
export const MENSAGEM_SEM_ACESSO_PIPELINE = 'Sem acesso ao pipeline desta oportunidade';

/** Campo do sistema Valor (M3): pode não vir para o papel, e aí some da lista toda. */
export const CHAVE_VALOR = 'valor';

/** Pontuação de leads (`crm.score`): espelho dos limites do back. */
export const SCORE = Object.freeze({
  MAX_REGRAS: 100,
  MAX_CONDICOES: 10,
  MAX_FAIXAS: 10,
  PONTOS_MAX: 1000,
});

/** O campo nativo calculado pela pontuação. */
export const CHAVE_SCORE = 'leadScore';

export const MENSAGEM_CALCULADO = 'Calculado pelas regras de pontuação';

/**
 * Chaves da base legal e dos opt-outs (estes só no payload, sim/não; o back carimba a data).
 * O de marketing é da LGPD (`crm.lgpd`); o de e-mail (Negócio M6.2) vale sempre e é o que os
 * lembretes de tarefa respeitam. `OPT_OUT_EMAIL_EM` é a chave do campo em `/fields`.
 */
export const CAMPOS_LGPD = Object.freeze({
  BASE_LEGAL: 'baseLegal',
  OPT_OUT: 'optOutMarketing',
  OPT_OUT_EMAIL: 'optOutEmail',
  OPT_OUT_EMAIL_EM: 'optOutEmailEm',
});

/** Campo `somenteLeitura` de `/fields` (datas e origem carimbadas pelo back). */
export const MENSAGEM_SOMENTE_LEITURA = 'Preenchido pelo sistema';

/** Distribuição automática (`crm.distribuicao`): espelho dos limites do back. */
export const DISTRIBUICAO = Object.freeze({ MAX_REGRAS: 50, MAX_CONDICOES: 10 });

/** O que acontece quando nenhuma regra de distribuição casa. */
export const ROTULOS_FALLBACK = Object.freeze({
  rodizio_geral: 'Rodízio geral (todos os usuários ativos)',
  sem_responsavel: 'Deixar sem responsável',
});

export const TIPOS_DESTINO = Object.freeze({ USUARIO: 'usuario', GRUPO: 'grupo' });

/** De onde veio o responsável (`detalhes.distribuicao.origem` no evento `criado`). */
export const ORIGEM_DISTRIBUICAO = Object.freeze({
  REGRA: 'regra',
  RODIZIO_GERAL: 'rodizio_geral',
  SEM_RESPONSAVEL: 'sem_responsavel',
});

/** Confirmações breves (`role="status"`) — sem toast, por decisão do README. */
export const AVISOS_LEAD = Object.freeze({
  CRIADO: 'Lead criado.',
  SALVO: 'Alterações salvas.',
  EXCLUIDO: 'Lead excluído.',
  NA_LIXEIRA: 'Lead enviado para a lixeira.',
  ARQUIVADO: 'Lead arquivado.',
  DESARQUIVADO: 'Lead desarquivado.',
  ANONIMIZADO: 'Lead anonimizado.',
  RESTAURADO: 'Lead restaurado.',
  RESTAURADO_ARQUIVADO: 'Lead restaurado em Arquivados.',
  MESCLADO: 'Leads mesclados.',
});

/** Filtro fixo da busca (`crm.arquivo`): não é filtro de campo nem vira chip. */
export const SITUACOES_LEAD = Object.freeze({
  ATIVOS: 'ativos',
  ARQUIVADOS: 'arquivados',
  LIXEIRA: 'lixeira',
});

export const ROTULOS_SITUACAO = Object.freeze({
  [SITUACOES_LEAD.ATIVOS]: 'Ativos',
  [SITUACOES_LEAD.ARQUIVADOS]: 'Arquivados',
  [SITUACOES_LEAD.LIXEIRA]: 'Lixeira',
});

/**
 * Lead esfriando (`crm.inatividade`): espelho de `DIAS_ESFRIAR` do back.
 * `DIAS_PADRAO` é só a sugestão ao ligar um status sem dias.
 */
export const INATIVIDADE = Object.freeze({ DIAS_MIN: 1, DIAS_MAX: 365, DIAS_PADRAO: 7 });

/** Prazo para restaurar um lead excluído (o back purga depois). */
export const DIAS_NA_LIXEIRA = 30;

/** Espelho dos limites do back (`LIMITES_ATIVIDADE`). */
export const LIMITES_ATIVIDADE = Object.freeze({ TITULO: 200, NOTAS: 5000 });

/** Página do histórico do lead (o back aceita até 200). */
export const TAMANHO_HISTORICO = 50;

export const TIPOS_EVENTO = Object.freeze({
  CRIADO: 'criado',
  ATUALIZADO: 'atualizado',
  ARQUIVADO: 'arquivado',
  DESARQUIVADO: 'desarquivado',
  EXCLUIDO: 'excluido',
  RESTAURADO: 'restaurado',
  MESCLADO: 'mesclado',
  // M11b: dados da Receita aplicados pelo enriquecimento automático (autor nulo).
  ENRIQUECIDO: 'enriquecido',
  ANONIMIZADO: 'anonimizado',
  // M2.5: ciclo da oportunidade na timeline da pessoa.
  OPORTUNIDADE_CRIADA: 'oportunidade_criada',
  OPORTUNIDADE_ARQUIVADA: 'oportunidade_arquivada',
  OPORTUNIDADE_DESARQUIVADA: 'oportunidade_desarquivada',
  OPORTUNIDADE_EXCLUIDA: 'oportunidade_excluida',
  OPORTUNIDADE_RESTAURADA: 'oportunidade_restaurada',
  // FM4: a pessoa respondeu um formulário (autor nulo).
  FORMULARIO_RESPONDIDO: 'formulario_respondido',
  // Negócio M6.4: `detalhes.emailId`, sem o assunto (nem todo papel vê e-mail).
  EMAIL_RECEBIDO: 'email_recebido',
  EMAIL_ENVIADO: 'email_enviado',
});

/** `detalhes.origem` do `atualizado` gravado pela resposta de um formulário. */
export const ORIGEM_FORMULARIO = 'formulario';

/** Regras de duplicidade (`crm.duplicidade`): por campo, avisar ou bloquear. */
export const ACOES_DUPLICIDADE = Object.freeze({ AVISAR: 'warn', BLOQUEAR: 'block' });

export const ROTULOS_ACAO_DUPLICIDADE = Object.freeze({
  [ACOES_DUPLICIDADE.AVISAR]: 'Avisar',
  [ACOES_DUPLICIDADE.BLOQUEAR]: 'Bloquear',
});

/** 409 ao salvar lead: os candidatos vêm em `error.details.duplicados`. */
export const CODIGOS_DUPLICIDADE = Object.freeze({
  AVISO: 'DUPLICATE_WARNING',
  BLOQUEIO: 'DUPLICATE_BLOCKED',
});

/** Regras de campo (`crm.regras`). */
export const TIPOS_REGRA = Object.freeze({
  POR_STATUS: 'required_from_status',
  CONDICIONAL: 'conditional',
});

export const ROTULOS_TIPO_REGRA = Object.freeze({
  [TIPOS_REGRA.POR_STATUS]: 'Obrigatório por status',
  [TIPOS_REGRA.CONDICIONAL]: 'Condicional',
});

/** Campos que as regras checam — `chave` no form (`/fields`) e no corpo da checagem. */
export const CAMPOS_DUPLICIDADE = Object.freeze(['email', 'telefone', 'cnpj', 'cpf']);

export const ROTULOS_TIPO = Object.freeze({
  [TIPOS_CAMPO.TEXTO]: 'Texto',
  [TIPOS_CAMPO.NUMERO]: 'Número',
  [TIPOS_CAMPO.DATA]: 'Data',
  [TIPOS_CAMPO.BOOLEANO]: 'Sim/Não',
  [TIPOS_CAMPO.SELECAO]: 'Seleção',
  [TIPOS_CAMPO.SELECAO_MULTIPLA]: 'Seleção múltipla',
  [TIPOS_CAMPO.TEXTO_LONGO]: 'Texto longo',
  [TIPOS_CAMPO.MONETARIO]: 'Monetário (R$)',
  [TIPOS_CAMPO.TELEFONE]: 'Telefone',
  [TIPOS_CAMPO.EMAIL]: 'E-mail',
  [TIPOS_CAMPO.URL]: 'URL',
  [TIPOS_CAMPO.CPF]: 'CPF',
  [TIPOS_CAMPO.CNPJ]: 'CNPJ',
  [TIPOS_CAMPO.CEP]: 'CEP',
  [TIPOS_CAMPO.HORA]: 'Hora',
  [TIPOS_CAMPO.USUARIO]: 'Usuário',
  [TIPOS_CAMPO.INTERVALO_DATAS]: 'Período (de/até)',
  [TIPOS_CAMPO.ENDERECO]: 'Endereço',
});

/** Forecast (`crm.forecast`): limites e tamanhos de página, espelho do back. */
export const FORECAST = Object.freeze({
  MAX_MESES: 24,
  MAX_IDS: 200,
  TAMANHO_PADRAO: 50,
  TAMANHOS: Object.freeze([25, 50, 100]),
});

/** Chaves de `blocos` na resposta de `GET /crm/forecast`. */
export const BLOCOS_FORECAST = Object.freeze({
  ATRASADAS: 'atrasadas',
  ANTES_DO_PERIODO: 'antesDoPeriodo',
  SEM_PREVISAO: 'semPrevisao',
  ALEM_DO_HORIZONTE: 'alemDoHorizonte',
  SEM_VALOR: 'semValor',
});

/** Valor de `?bloco=` em `GET /crm/forecast/oportunidades`, por bloco. */
export const BLOCO_NA_ROTA = Object.freeze({
  atrasadas: 'atrasadas',
  antesDoPeriodo: 'antes_do_periodo',
  semPrevisao: 'sem_previsao',
  alemDoHorizonte: 'alem_do_horizonte',
  semValor: 'sem_valor',
});

/** Valor de `?tipo=` em `GET /crm/forecast/oportunidades` (com `mes`). */
export const TIPOS_MES = Object.freeze({ REALIZADO: 'realizado', ABERTO: 'aberto' });

/** Valor de `?agrupar=` em `GET /crm/forecast`. */
export const AGRUPAR_FORECAST = Object.freeze({
  TOTAL: 'total',
  RESPONSAVEL: 'responsavel',
  STATUS: 'status',
});

/** `ignoradas[].motivo` de `POST /crm/forecast/data-prevista`. */
export const MOTIVOS_IGNORADA = Object.freeze({
  NAO_ENCONTRADA: 'NAO_ENCONTRADA',
  NAO_ABERTA: 'NAO_ABERTA',
  RESOURCE_CONFLICT: 'RESOURCE_CONFLICT',
});

/** Abas da página Forecast: Previsão (todos) e Assertividade (gestão, `crm.forecast`). */
export const ABAS_FORECAST = Object.freeze({
  PREVISAO: 'previsao',
  ASSERTIVIDADE: 'assertividade',
});

/**
 * Faixas de assertividade (realizado / previsto). Abaixo de 80% = forecast
 * otimista (previu mais do que vendeu); acima de 120% = pessimista (vendeu
 * mais do que previu); entre os dois, inclusive, = boa. Configurável aqui.
 */
export const FAIXAS_ASSERTIVIDADE = Object.freeze({ OTIMISTA_ABAIXO: 0.8, PESSIMISTA_ACIMA: 1.2 });

/** Assertividade (FC3): período máximo de meses consultado na tela, espelho do back. */
export const ASSERTIVIDADE = Object.freeze({ MAX_MESES: 24 });

/** Ciclo de vida do lead (FC4): calculado pelo back a cada leitura, a partir das oportunidades que o usuário vê. */
export const CICLOS_DE_VIDA = Object.freeze({
  LEAD: 'lead',
  OPORTUNIDADE: 'oportunidade',
  CLIENTE: 'cliente',
});

/** Chave do campo "Data de conversão" (FC4): sem ela, `cliente_desde` e `ultima_compra` não vêm. */
export const CHAVE_DATA_CONVERSAO = 'dataConversao';

/** Fuso de exibição quando o do tenant não vem ou não vale (FC4; também usado pela assertividade). */
export const FUSO_PADRAO = 'America/Sao_Paulo';

/** Rótulos compartilhados de responsável ausente ou removido. */
export const ROTULO_USUARIO_REMOVIDO = 'Usuário removido';
export const ROTULO_SEM_RESPONSAVEL = 'Sem responsável';
export const MENSAGEM_SOMENTE_ADMIN = 'Somente administradores podem alterar.';
export const ERRO_SALVAR_ORDEM = 'Não foi possível salvar a ordem. A lista voltou ao que era.';
