/**
 * @file Constantes do módulo Atendimento: chave de módulo, feature flags, estados de canal, motivos de IA e rotas.
 */
import { ROLES } from '../../lib/roles.js';

/** Chave do módulo contratável no back (`tenant_modules`). */
export const MODULO_ATENDIMENTO = 'atendimento';

export const ATENDIMENTO_FEATURES = Object.freeze({
  CANAL_WHATSAPP: 'atendimento.canal_whatsapp',
  IA: 'atendimento.ia',
  /** Caixa de entrada e socket `/atendimento` (S1-E01, D-C12-5). Nasce desligada. */
  INBOX: 'atendimento.inbox',
});

/** `erro` só o sistema grava; o usuário sai dele mandando `ativo` ou `inativo`. */
export const ESTADOS_CANAL = Object.freeze({
  ATIVO: 'ativo',
  INATIVO: 'inativo',
  ERRO: 'erro',
});

/** Cadastro de canais e uso de IA: só gestão (o OPERADOR recebe 403). */
export const PAPEIS_CANAIS = Object.freeze([ROLES.DONO, ROLES.MASTER]);

/** Tom e nome do assistente (S1-G04): gestão, DONO e MASTER, como no back (`persona`). */
export const PAPEIS_PERSONA = Object.freeze([ROLES.DONO, ROLES.MASTER]);

/** Configurações do bot (chaves e base de conhecimento): só o DONO, como no back. */
export const PAPEIS_GESTAO_BOT = Object.freeze([ROLES.DONO]);

/** Canais, Etiquetas e a guiada são abas das Configurações; as rotas antigas redirecionam. */
export const ROTAS_ATENDIMENTO = Object.freeze({
  RAIZ: '/atendimento',
  INBOX: '/atendimento/inbox',
  TEMPLATES: '/atendimento/templates',
  CONFIGURACOES: '/atendimento/configuracoes',
  CANAIS: '/atendimento/configuracoes/canais',
  USO_IA: '/atendimento/uso-ia',
  METRICAS: '/atendimento/metricas',
  ETIQUETAS: '/atendimento/configuracoes/etiquetas',
  RESPOSTAS_RAPIDAS: '/atendimento/respostas-rapidas',
  CONFIGURACAO_GUIADA: '/atendimento/configuracoes/guiada',
});

/** `motivo` do bloqueio da IA (B7), quando `permitido: false`. */
export const MOTIVOS_IA = Object.freeze({
  IA_DESLIGADA: 'ia_desligada',
  TETO_NAO_DEFINIDO: 'teto_nao_definido',
  TETO_MENSAL: 'teto_mensal',
});
