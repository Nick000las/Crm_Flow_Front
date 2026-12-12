/**
 * @file Constantes da agenda no front (S2-B08): chave do módulo contratável, flag, papéis que
 * agendam e os estados da reserva. O back confere tudo de novo; aqui é só UX.
 */

/** `tenant_modules.module_key` da agenda. */
export const MODULO_AGENDA = 'agenda';

export const AGENDA_FEATURES = Object.freeze({
  BASE: 'agenda.base',
});

/** Quem agenda, cancela e remarca na ficha (o back: DONO, MASTER e OPERADOR). */
export const PAPEIS_QUE_AGENDAM = Object.freeze(['DONO', 'MASTER', 'OPERADOR']);

export const ESTADOS_DA_RESERVA = Object.freeze({
  PENDENTE: 'pendente_confirmacao',
  CONFIRMADA: 'confirmada',
  CANCELADA: 'cancelada',
});

/** Quantos agendamentos por bloco (próximos e histórico) a ficha pede. */
export const LIMITE_DE_AGENDAMENTOS = 20;

/** Quantos dias de horários livres cada "semana" da escolha mostra (máximo do back: 62). */
export const DIAS_POR_JANELA = 7;
export const JANELAS_MAXIMAS = 8;

/** Tamanho das listas de apoio do "Agendar" (recursos e serviços ativos). */
export const POR_PAGINA_DE_APOIO = 100;

/*
 * Tela da agenda (S2-B03).
 */

/** Rotas da agenda no front. */
export const ROTAS_AGENDA = Object.freeze({ RAIZ: '/agenda' });

/**
 * Quem agenda, remarca e cancela na tela da agenda: DONO e OPERADOR; o MASTER só consulta. (A ficha
 * da pessoa, do S2-B08, segue `PAPEIS_QUE_AGENDAM`; o back confere o papel de novo.)
 */
export const PAPEIS_QUE_EDITAM_A_AGENDA = Object.freeze(['DONO', 'OPERADOR']);

/** Quem vê a tela (qualquer papel da equipe). */
export const PAPEIS_QUE_VEEM_A_AGENDA = Object.freeze(['DONO', 'MASTER', 'OPERADOR']);

/** Parâmetros da URL da tela. */
export const PARAMETROS_DA_AGENDA = Object.freeze({
  DATA: 'data',
  VISAO: 'visao',
  RECURSO: 'recurso',
});
