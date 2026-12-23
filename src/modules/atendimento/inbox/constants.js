/**
 * @file Constantes da caixa de entrada do Atendimento (S1-E01): papéis, paginação, valores de
 * mensagem e conversa espelhados do back e os eventos do socket `/atendimento` (C12).
 */
import { ROLES } from '../../../lib/roles.js';

/** Quem abre o inbox e conecta no socket: a equipe. O BOT não tem login. */
export const PAPEIS_DO_INBOX = Object.freeze([ROLES.MASTER, ROLES.DONO, ROLES.OPERADOR]);

/** Módulo do CRM: o atalho "Abrir ficha" da conversa só aparece com ele contratado. */
export const MODULO_CRM = 'crm';

/**
 * Quem responde e marca como lida (`PAPEIS_DO_ENVIO` do back). O MASTER é a equipe da
 * plataforma: lê as conversas, mas não fala com o cliente da empresa.
 */
export const PAPEIS_DO_ENVIO = Object.freeze([ROLES.DONO, ROLES.OPERADOR]);

/**
 * Quem atribui e transfere (`PAPEIS_QUE_ATRIBUEM` do back). O MASTER só lê; o OPERADOR só pega
 * conversa sem dono e transfere as suas (o back confere de novo).
 */
export const PAPEIS_QUE_ATRIBUEM = Object.freeze([ROLES.DONO, ROLES.OPERADOR]);

/** Tamanho máximo da nota da transferência. */
export const NOTA_DA_TRANSFERENCIA_MAXIMO = 500;

/** `tipo` do item do histórico: `conversa_eventos.tipo` e o transbordo (`transbordos`, S1-D04). */
export const TIPOS_DE_EVENTO = Object.freeze({
  ATRIBUICAO: 'atribuicao',
  TRANSFERENCIA: 'transferencia',
  TRANSBORDO: 'transbordo',
  /** S3-C02: atribuída pelo roteamento automático (sem autor; a nota diz carteira ou fila). */
  ROTEAMENTO: 'roteamento',
  /** S3-C05: voltou para a fila por falta de resposta no prazo. */
  REENCAMINHAMENTO: 'reencaminhamento',
});

/** `transbordos.gatilho` (S1-D04): o que fez a conversa ir para a equipe. */
export const GATILHOS_DE_TRANSBORDO = Object.freeze({
  PEDIDO_DO_CLIENTE: 'pedido_do_cliente',
  REGRA: 'regra',
  PALAVRA_DE_RISCO: 'palavra_de_risco',
  ETAPA: 'etapa',
});

/** Itens por página (os padrões do back). */
export const PAGINACAO_DO_INBOX = Object.freeze({
  CONVERSAS: 20,
  MENSAGENS: 30,
});

/** `mensagens.direcao`. */
export const DIRECOES = Object.freeze({
  ENTRADA: 'entrada',
  SAIDA: 'saida',
});

/** `mensagens.tipo`. `interativo` são botões e listas; `outro`, o que o inbox ainda não trata. */
export const TIPOS_DA_MENSAGEM = Object.freeze({
  TEXTO: 'texto',
  IMAGEM: 'imagem',
  AUDIO: 'audio',
  VIDEO: 'video',
  DOCUMENTO: 'documento',
  TEMPLATE: 'template',
  INTERATIVO: 'interativo',
  OUTRO: 'outro',
});

/** `mensagens.status_entrega` (só nas de saída). `enviado` é o padrão do banco. */
export const STATUS_DE_ENTREGA = Object.freeze({
  ENVIADO: 'enviado',
  ENTREGUE: 'entregue',
  LIDO: 'lido',
  FALHOU: 'falhou',
});

/** `mensagens.envio_estado`: o caminho da mensagem até a Meta. */
export const ESTADOS_DO_ENVIO = Object.freeze({
  PENDENTE: 'pendente',
  ENVIANDO: 'enviando',
  ENVIADO: 'enviado',
  FALHOU: 'falhou',
});

/** Os tiques que a tela mostra, já resolvidos de `statusEntrega` + `envioEstado`. */
export const TIQUES = Object.freeze({
  PENDENTE: 'pendente',
  ENVIADO: 'enviado',
  ENTREGUE: 'entregue',
  LIDO: 'lido',
  FALHOU: 'falhou',
});

/** `autor.tipo` da mensagem. */
export const AUTORES = Object.freeze({
  CLIENTE: 'cliente',
  ATENDENTE: 'atendente',
  BOT: 'bot',
  SISTEMA: 'sistema',
});

/** `conversas.status`. */
export const STATUS_DA_CONVERSA = Object.freeze({
  ABERTA: 'aberta',
  PAUSADA: 'pausada',
  RESOLVIDA: 'resolvida',
});

/** Recorte da lista (`?escopo=`). */
export const ESCOPOS_DA_LISTA = Object.freeze({
  TODAS: 'todas',
  MINHAS: 'minhas',
  SEM_DONO: 'sem_dono',
});

/**
 * Filtros da lista com contagem (INB-03), na ordem dos chips. A chave vai na URL (`?filtro=`) e
 * no key da query; `lib/filtros.js` traduz cada uma para os parâmetros do back.
 */
export const FILTROS_DA_LISTA = Object.freeze({
  MINHAS: 'minhas',
  SEM_DONO: 'sem_dono',
  COM_BOT: 'com_bot',
  AGUARDANDO_HUMANO: 'aguardando_humano',
  AGUARDANDO_APROVACAO: 'aguardando_aprovacao',
  // S2-G05: marcações da equipe (`?situacao=`), sem contagem no back.
  PENDENTES: 'pendentes',
  ADIADAS: 'adiadas',
  ENCERRADAS: 'encerradas',
});

/** Parâmetro da URL com o filtro escolhido. Sem ele, nenhum chip marcado: as conversas ativas. */
export const PARAMETRO_DO_FILTRO = 'filtro';

/** `conversas.status` que o filtro mostra por padrão: as não resolvidas (as encerradas têm chip). */
export const STATUS_ATIVAS = Object.freeze([STATUS_DA_CONVERSA.ABERTA, STATUS_DA_CONVERSA.PAUSADA]);

/** Código do 422 de texto livre fora da janela de 24 h (S1-A08). */
export const ERRO_JANELA_FECHADA = 'JANELA_FECHADA';

/** Parâmetro da URL com a conversa aberta (link direto e botão voltar do celular). */
export const PARAMETRO_DA_CONVERSA = 'conversa';

/** Socket `/atendimento` (C12): só servidor → cliente na Sprint 1. */
export const SOCKET_DO_ATENDIMENTO = Object.freeze({
  NAMESPACE: '/atendimento',
  EVENTO_CONVERSA: 'atendimento:conversa',
  EVENTO_ACESSO_REVOGADO: 'atendimento:acesso-revogado',
  EVENTO_SESSAO_EXPIRADA: 'atendimento:session-expired',
});

/** Tipos do aviso `atendimento:conversa` (lista fechada do C12). */
export const TIPOS_DE_AVISO = Object.freeze({
  MENSAGEM: 'mensagem',
  STATUS: 'status',
  RASCUNHO: 'rascunho',
  TRANSBORDO: 'transbordo',
  ATRIBUICAO: 'atribuicao',
  CONVERSA: 'conversa',
  AVISO: 'aviso',
});

/** Quantos ids de aviso a tela lembra para descartar o repetido. */
export const AVISOS_LEMBRADOS = 200;

/** Espera antes de reconectar quando o tempo real do back está fora. */
export const ESPERA_PARA_RECONECTAR_MS = 3000;

/** Distância (px) do fim da conversa em que uma mensagem nova ainda rola a tela sozinha. */
export const PERTO_DO_FIM_PX = 120;

/**
 * Quem vincula a conversa a uma pessoa do CRM (S1-E06). Igual ao back (S1-E05): só DONO e
 * OPERADOR. O MASTER é a equipe da plataforma e só lê; o back recusa o vínculo dele.
 */
export const PAPEIS_DO_VINCULO = Object.freeze([ROLES.DONO, ROLES.OPERADOR]);

/** Busca de pessoa para vínculo: o mínimo de caracteres é o do CRM (`BUSCA_MIN_LENGTH`). */
export const BUSCA_DE_PESSOA = Object.freeze({
  MINIMO_DE_CARACTERES: 2,
  ESPERA_MS: 300,
});

/*
 * Etiquetas de conversa (S2-A07, INB-20). Não são as tags da pessoa do CRM: a etiqueta organiza
 * o inbox e vale só para a conversa em que foi posta.
 */

/** Parâmetros da URL do filtro por etiqueta: `?etiquetas=id,id&etiquetasModo=e|ou`. */
export const PARAMETRO_DAS_ETIQUETAS = 'etiquetas';
export const PARAMETRO_DO_MODO_DAS_ETIQUETAS = 'etiquetasModo';

/** Como várias etiquetas combinam: a conversa tem todas (`e`) ou ao menos uma (`ou`, padrão). */
export const MODOS_DO_FILTRO_DE_ETIQUETAS = Object.freeze({ E: 'e', OU: 'ou' });

/** Limites do back (migrations 0125 e 0126). */
export const LIMITES_DAS_ETIQUETAS = Object.freeze({
  POR_TENANT: 50,
  POR_CONVERSA: 10,
  NOME_MAXIMO: 30,
});

/** Quem etiqueta e tira etiqueta da conversa (o MASTER só lê). */
export const PAPEIS_QUE_ETIQUETAM = Object.freeze([ROLES.DONO, ROLES.OPERADOR]);

/** Quem gerencia o catálogo (criar, renomear, cor, desativar): só o DONO. */
export const PAPEIS_QUE_GERENCIAM_ETIQUETAS = Object.freeze([ROLES.DONO]);

/** Chaves da paleta fixa do back (`etiquetas.cor`), na ordem do seletor. */
export const PALETA_DE_ETIQUETAS = Object.freeze([
  'cinza',
  'vermelho',
  'laranja',
  'amarelo',
  'verde',
  'azul',
  'roxo',
  'rosa',
]);

export const COR_PADRAO_DA_ETIQUETA = 'cinza';

/*
 * Busca nas conversas (S2-G04, INB-16).
 */

/** Parâmetro da URL com o texto da busca (`?busca=`). */
export const PARAMETRO_DA_BUSCA = 'busca';

/** S3-C06: `?fila=<id>` mostra só as conversas da fila (soma-se aos outros filtros). */
export const PARAMETRO_DA_FILA = 'fila';

/** Limites do back (`BUSCA_DO_INBOX`) e a espera entre a última tecla e a consulta. */
export const BUSCA_DA_LISTA = Object.freeze({ MINIMO: 2, MAXIMO: 80, ESPERA_MS: 350 });

/** De onde veio o acerto (`conversa.busca.origem`). */
export const ORIGENS_DA_BUSCA = Object.freeze({
  MENSAGEM: 'mensagem',
  CONTATO: 'contato',
  TELEFONE: 'telefone',
  PESSOA: 'pessoa',
});
