/**
 * @file Constantes da caixa de entrada do Atendimento (S1-E01): papéis, paginação, valores de
 * mensagem e conversa espelhados do back e os eventos do socket `/atendimento` (C12).
 */
import { ROLES } from '../../../lib/roles.js';

/** Quem abre o inbox e conecta no socket: a equipe. O BOT não tem login. */
export const PAPEIS_DO_INBOX = Object.freeze([ROLES.MASTER, ROLES.DONO, ROLES.OPERADOR]);

/**
 * Quem responde e marca como lida (`PAPEIS_DO_ENVIO` do back). O MASTER é a equipe da
 * plataforma: lê as conversas, mas não fala com o cliente da empresa.
 */
export const PAPEIS_DO_ENVIO = Object.freeze([ROLES.DONO, ROLES.OPERADOR]);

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

/** Recorte da lista (`?escopo=`). Os filtros com contagem chegam no S1-E02. */
export const ESCOPOS_DA_LISTA = Object.freeze({
  TODAS: 'todas',
  MINHAS: 'minhas',
  SEM_DONO: 'sem_dono',
});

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
