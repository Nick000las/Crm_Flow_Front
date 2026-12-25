/**
 * @file Regras puras das notificações do sino: aparência por `modulo/tipo`, resolução de
 * destino e formatação de contadores.
 */
import { ROTA_ACESSOS_DO_SUPORTE } from '../../../lib/impersonacao.js';
import { destinoAssinaturas, TIPOS_DO_ASAAS } from '../../assinaturas/lib/notificacoes.js';
import {
  destinoAtendimento,
  TIPO_DADOS_PARA_REVISAR,
  TIPO_LEAD_QUENTE,
  TIPO_USO_IA_80,
  TIPO_USO_IA_100,
} from '../../atendimento/lib/notificacoes.js';
import {
  destinoCrm,
  TIPO_CRM_ATENDIMENTO_CRIADO,
  TIPO_CRM_EMAIL_RECEBIDO,
  TIPO_CRM_EMAIL_TRIAGEM,
  TIPO_CRM_LEMBRETE_FALHOU,
  TIPO_CRM_OPORTUNIDADE_ATRIBUIDA,
  TIPO_CRM_OPORTUNIDADE_MOVIDA,
  TIPO_CRM_ORIGEM_REABERTA,
} from '../../crm/lib/notificacoes.js';
import { ANCORA_PENDENCIAS } from '../../crm/lib/pendencias-anonimizacao.js';
import { caminhoDaSecao } from '../../crm/lib/secoes-configuracoes.js';
import {
  destinoKanban,
  TIPO_KANBAN_CARD_ATRIBUIDO,
  TIPO_KANBAN_CARD_BLOQUEADO,
  TIPO_KANBAN_CARD_MOVIDO,
  TIPO_KANBAN_COMENTARIO,
  TIPO_KANBAN_MENCAO,
  TIPO_KANBAN_PRAZO_HOJE,
  TIPO_KANBAN_PROXIMA_ACAO,
} from '../../kanban/lib/notificacoes.js';
import {
  MODULO_CORE,
  TIPO_ANONIMIZACAO_PENDENTE,
  TIPO_EVENTO_FALHO,
  TIPO_IMPERSONACAO_PEDIDA,
  TIPO_PAGAMENTO_DESFEITO_COM_BAIXA,
  TIPO_TRANSFERENCIA_COM_FALHA,
  TIPO_TRANSFERENCIA_RECEBIDA,
} from './notificacoes-textos.js';

/**
 * Notificações in-app (sino do shell). São do core: qualquer módulo gera, e
 * cada um diz para onde a sua leva (`DESTINO_POR_MODULO`).
 *
 * @typedef {{
 *   id: string,
 *   modulo: string,
 *   tipo: string,
 *   titulo: string,
 *   corpo: string | null,
 *   dados: Record<string, unknown> | null,
 *   lida_em: string | null,
 *   created_at: string,
 * }} Notificacao
 * @typedef {{ itens: Notificacao[], total: number, naoLidas: number, pagina: number, tamanho: number }} PaginaNotificacoes
 */

/** Itens por página no sino. */
export const TAMANHO_NOTIFICACOES = 10;

/** Acima disso o contador vira "9+": o número exato está na lista. */
const MAX_CONTADOR = 9;

/** Recarga periódica do contador — não há push. */
export const INTERVALO_NOTIFICACOES_MS = 60_000;

/** Alertas da equipe (M8.3): `alerta.<tipo>`, com `dados.rota` e `dados.prioridade`. */
const MODULO_ALERTAS = 'alertas';
const PREFIXO_ALERTA = 'alerta.';

const ROTA_LANCAMENTOS = '/financeiro/lancamentos';

/** @type {Readonly<Record<string, (dados: Notificacao['dados'], tipo: string) => string | null>>} */
const DESTINO_POR_MODULO = Object.freeze({
  crm: destinoCrm,
  atendimento: destinoAtendimento,
  kanban: destinoKanban,
  core: destinoCore,
  financeiro: destinoFinanceiro,
  assinaturas: destinoAssinaturas,
});

/**
 * Core: a anonimização pendente (B8) leva ao cartão de pendências em
 * Privacidade (LGPD). O `evento_falho` nunca chega aqui (não navega).
 *
 * @param {Notificacao['dados']} _dados
 * @param {string} tipo
 */
function destinoCore(_dados, tipo) {
  if (tipo === TIPO_IMPERSONACAO_PEDIDA) {
    return ROTA_ACESSOS_DO_SUPORTE;
  }

  return tipo === TIPO_ANONIMIZACAO_PENDENTE
    ? `${caminhoDaSecao('privacidade')}#${ANCORA_PENDENCIAS}`
    : null;
}

/**
 * Financeiro: o pagamento desfeito que deixou uma baixa à mão (M9.6) abre o lançamento; o aviso antigo,
 * sem `dados.lancamentoId`, abre a lista.
 *
 * @param {Notificacao['dados']} dados
 * @param {string} tipo
 */
function destinoFinanceiro(dados, tipo) {
  if (tipo !== TIPO_PAGAMENTO_DESFEITO_COM_BAIXA) {
    return null;
  }

  const lancamentoId = dados?.lancamentoId;

  return typeof lancamentoId === 'string' && lancamentoId
    ? `${ROTA_LANCAMENTOS}?lancamento=${encodeURIComponent(lancamentoId)}`
    : ROTA_LANCAMENTOS;
}

/**
 * @typedef {(
 *   | 'aviso'
 *   | 'uso'
 *   | 'limite'
 *   | 'pendencia'
 *   | 'atribuicao'
 *   | 'movimento'
 *   | 'bloqueio'
 *   | 'comentario'
 *   | 'mencao'
 *   | 'lembrete'
 *   | 'atendimento'
 *   | 'lead'
 *   | 'revisao'
 *   | 'email'
 *   | 'alerta'
 *   | 'alertaUrgente'
 * )} AparenciaDaNotificacao
 */

/** Ícone por `modulo/tipo`; o que não está aqui tem a aparência comum. */
const APARENCIA_POR_TIPO = Object.freeze({
  [`${MODULO_CORE}/${TIPO_EVENTO_FALHO}`]: 'aviso',
  [`${MODULO_CORE}/${TIPO_ANONIMIZACAO_PENDENTE}`]: 'pendencia',
  [`${MODULO_CORE}/${TIPO_IMPERSONACAO_PEDIDA}`]: 'pendencia',
  [`${MODULO_CORE}/${TIPO_TRANSFERENCIA_RECEBIDA}`]: 'atribuicao',
  [`${MODULO_CORE}/${TIPO_TRANSFERENCIA_COM_FALHA}`]: 'aviso',
  [`atendimento/${TIPO_USO_IA_80}`]: 'uso',
  [`atendimento/${TIPO_USO_IA_100}`]: 'limite',
  [`atendimento/${TIPO_LEAD_QUENTE}`]: 'lead',
  [`atendimento/${TIPO_DADOS_PARA_REVISAR}`]: 'revisao',
  [`kanban/${TIPO_KANBAN_CARD_ATRIBUIDO}`]: 'atribuicao',
  [`kanban/${TIPO_KANBAN_CARD_MOVIDO}`]: 'movimento',
  [`kanban/${TIPO_KANBAN_CARD_BLOQUEADO}`]: 'bloqueio',
  [`kanban/${TIPO_KANBAN_COMENTARIO}`]: 'comentario',
  [`kanban/${TIPO_KANBAN_MENCAO}`]: 'mencao',
  [`kanban/${TIPO_KANBAN_PRAZO_HOJE}`]: 'lembrete',
  [`kanban/${TIPO_KANBAN_PROXIMA_ACAO}`]: 'lembrete',
  [`crm/${TIPO_CRM_ATENDIMENTO_CRIADO}`]: 'atendimento',
  [`crm/${TIPO_CRM_ORIGEM_REABERTA}`]: 'aviso',
  [`crm/${TIPO_CRM_OPORTUNIDADE_ATRIBUIDA}`]: 'atribuicao',
  [`crm/${TIPO_CRM_OPORTUNIDADE_MOVIDA}`]: 'movimento',
  [`crm/${TIPO_CRM_LEMBRETE_FALHOU}`]: 'aviso',
  [`crm/${TIPO_CRM_EMAIL_RECEBIDO}`]: 'email',
  [`crm/${TIPO_CRM_EMAIL_TRIAGEM}`]: 'revisao',
  [`financeiro/${TIPO_PAGAMENTO_DESFEITO_COM_BAIXA}`]: 'aviso',
  ...Object.fromEntries(TIPOS_DO_ASAAS.map((tipo) => [`assinaturas/${tipo}`, 'aviso'])),
});

/**
 * Ícone do item no sino (B1, B7, B8), ou `null` (aparência comum). Só o
 * ícone muda: título e corpo são sempre os do back.
 *
 * O alerta da equipe não tem ícone por tipo (o back cria tipos novos): só a prioridade muda.
 *
 * @param {Pick<Notificacao, 'modulo' | 'tipo'> & { dados?: Notificacao['dados'] }} notificacao
 * @returns {AparenciaDaNotificacao | null}
 */
export function aparenciaDaNotificacao({ modulo, tipo, dados }) {
  if (modulo === MODULO_ALERTAS && tipo.startsWith(PREFIXO_ALERTA)) {
    return dados?.prioridade === 'urgente' ? 'alertaUrgente' : 'alerta';
  }

  return Object.hasOwn(APARENCIA_POR_TIPO, `${modulo}/${tipo}`)
    ? APARENCIA_POR_TIPO[`${modulo}/${tipo}`]
    : null;
}

/** O evento falho do core nunca navega (B1). @param {Pick<Notificacao, 'modulo' | 'tipo'>} n */
function ehEventoFalho({ modulo, tipo }) {
  return modulo === MODULO_CORE && tipo === TIPO_EVENTO_FALHO;
}

/**
 * Caminho interno para onde a notificação leva, ou `null` (só marca como
 * lida). Módulo sem regra própria usa `dados.rota` quando é caminho interno —
 * nunca uma URL externa.
 *
 * O aviso de evento falho nunca navega: o contrato não manda depender de `dados`.
 *
 * @param {Pick<Notificacao, 'modulo' | 'tipo' | 'dados'>} notificacao
 */
export function destinoDaNotificacao({ modulo, tipo, dados }) {
  if (ehEventoFalho({ modulo, tipo })) {
    return null;
  }

  const doModulo = DESTINO_POR_MODULO[modulo]?.(dados, tipo);

  if (doModulo) {
    return doModulo;
  }

  const rota = dados?.rota;

  return typeof rota === 'string' && rota.startsWith('/') && !rota.startsWith('//') ? rota : null;
}

/** "3", "9+" ou vazio (sem não lidas, o contador some). */
export function textoDoContador(naoLidas) {
  if (!Number.isInteger(naoLidas) || naoLidas <= 0) {
    return '';
  }

  return naoLidas > MAX_CONTADOR ? `${MAX_CONTADOR}+` : String(naoLidas);
}

/** Nome acessível do botão do sino. */
export function rotuloDoSino(naoLidas) {
  if (!Number.isInteger(naoLidas) || naoLidas <= 0) {
    return 'Notificações';
  }

  return `Notificações, ${naoLidas} ${naoLidas === 1 ? 'não lida' : 'não lidas'}`;
}

/** @param {number} total @param {number} tamanho */
export function totalDePaginasNotificacoes(total, tamanho = TAMANHO_NOTIFICACOES) {
  return Math.max(1, Math.ceil((Number(total) || 0) / tamanho));
}

const ROTULO_POR_MODULO = Object.freeze({
  crm: 'CRM',
  atendimento: 'Atendimento',
  kanban: 'Kanban',
  core: 'Sistema',
  alertas: 'Alertas',
  financeiro: 'Financeiro',
  assinaturas: 'Assinaturas',
});

/** Rótulo legível do módulo de origem para a etiqueta discreta no item do sino. */
export function rotuloDoModuloNotificacao(modulo) {
  if (typeof modulo !== 'string') {
    return null;
  }

  const chave = modulo.trim().toLowerCase();

  if (!chave) {
    return null;
  }

  if (Object.hasOwn(ROTULO_POR_MODULO, chave)) {
    return ROTULO_POR_MODULO[chave];
  }

  return `${chave[0].toUpperCase()}${chave.slice(1)}`;
}
