/**
 * @file Query keys da caixa de entrada, sob o prefixo `atendimentoKeys.inbox()`: invalidar o
 * prefixo relê lista, conversas e mensagens de uma vez (volta do tempo real).
 */
import { atendimentoKeys } from '../query-keys.js';

export const inboxKeys = {
  all: () => atendimentoKeys.inbox(),
  /** Todas as listas, de qualquer filtro. */
  listas: () => [...atendimentoKeys.inbox(), 'conversas'],
  /** A lista de um filtro (chave de `FILTROS_DA_LISTA`, ou `null` sem chip). */
  lista: (filtro, etiquetas = null, busca = null, fila = null) => [
    ...atendimentoKeys.inbox(),
    'conversas',
    filtro ?? 'ativas',
    ...(etiquetas ? [{ etiquetas }] : []),
    ...(busca ? [{ busca }] : []),
    ...(fila ? [{ fila }] : []),
  ],
  /** O catálogo de etiquetas de conversa (INB-20): só as ativas ou também as desativadas. */
  etiquetas: (incluirDesativadas = false) => [
    ...atendimentoKeys.inbox(),
    'etiquetas',
    incluirDesativadas ? 'todas' : 'ativas',
  ],
  /** Prefixo das duas listas do catálogo. */
  etiquetasTodas: () => [...atendimentoKeys.inbox(), 'etiquetas'],
  /** As contagens dos filtros (INB-03). Não casa com `listas()`: são queries separadas. */
  contagens: () => [...atendimentoKeys.inbox(), 'contagens'],
  /** Tudo de uma conversa: cabeçalho, mensagens e rascunho do bot. */
  conversa: (conversaId) => [...atendimentoKeys.inbox(), 'conversa', conversaId],
  cabecalho: (conversaId) => [...atendimentoKeys.inbox(), 'conversa', conversaId, 'cabecalho'],
  mensagens: (conversaId) => [...atendimentoKeys.inbox(), 'conversa', conversaId, 'mensagens'],
  historico: (conversaId) => [...atendimentoKeys.inbox(), 'conversa', conversaId, 'historico'],
  /** O bloqueio do contato da conversa (S2-G08): estado e auditoria. */
  bloqueio: (conversaId) => [...atendimentoKeys.inbox(), 'conversa', conversaId, 'bloqueio'],
  /** O bot na conversa (S1-D07): calado por quê, devolver e pausar. */
  bot: (conversaId) => [...atendimentoKeys.inbox(), 'conversa', conversaId, 'bot'],
  /** As respostas rápidas da empresa (S2-G03, INB-05): só as ativas ou também as desativadas. */
  respostasRapidas: (incluirDesativadas = false) => [
    ...atendimentoKeys.inbox(),
    'respostas-rapidas',
    incluirDesativadas ? 'todas' : 'ativas',
  ],
  /** Prefixo das duas listas de respostas rápidas. */
  respostasRapidasTodas: () => [...atendimentoKeys.inbox(), 'respostas-rapidas'],
  /** As notas internas da conversa (S2-G03, INB-06): sob a conversa, o aviso `conversa` as relê. */
  notas: (conversaId) => [...atendimentoKeys.inbox(), 'conversa', conversaId, 'notas'],
  /** Colegas que podem ser mencionados na conversa (S2-G03, INB-07). */
  colegasParaMencao: (conversaId) => [
    ...atendimentoKeys.inbox(),
    'conversa',
    conversaId,
    'colegas-para-mencao',
  ],
  /** Usuários que podem receber uma conversa (seletor da transferência). */
  destinos: () => [...atendimentoKeys.inbox(), 'destinos'],
  /** URL assinada da mídia de uma mensagem (expira; renovada pelo hook). */
  midia: (conversaId, mensagemId) => [
    ...atendimentoKeys.inbox(),
    'conversa',
    conversaId,
    'midia',
    mensagemId,
  ],
  /** O rascunho pendente do bot (S1-D01-front). */
  rascunho: (conversaId) => [...atendimentoKeys.inbox(), 'conversa', conversaId, 'rascunho'],
  /** As sugestões de ação do bot na conversa (S2-A15). */
  sugestoes: (conversaId) => [...atendimentoKeys.inbox(), 'conversa', conversaId, 'sugestoes'],
  /** Os envios de anamnese da conversa (S2-E02): enviada, preenchida ou expirada. */
  formularios: (conversaId) => [...atendimentoKeys.inbox(), 'conversa', conversaId, 'formularios'],
  /** Formulários ativos do CRM que a conversa pode enviar (S2-E02). */
  formulariosAtivos: () => [...atendimentoKeys.inbox(), 'formularios-ativos'],
  /** A fonte de uma resposta do bot (S2-C04). */
  fonteDaMensagem: (conversaId, mensagemId) => [
    ...atendimentoKeys.inbox(),
    'conversa',
    conversaId,
    'mensagens',
    mensagemId,
    'fonte',
  ],
  /** Candidatas ao vínculo manual (S1-E06), por conversa e texto da busca. */
  pessoasParaVinculo: (conversaId, busca) => [
    ...atendimentoKeys.inbox(),
    'pessoas-para-vinculo',
    conversaId,
    busca,
  ],
};
