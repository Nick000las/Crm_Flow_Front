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
export const ROTAS_AGENDA = Object.freeze({
  RAIZ: '/agenda',
  CADASTRO: '/agenda/cadastro',
  /** S3-B02: quem espera um horário. */
  LISTA_DE_ESPERA: '/agenda/lista-de-espera',
});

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

/*
 * Cadastro da agenda (S3-A01).
 */

/**
 * Quem configura recursos, serviços, expediente, bloqueios e regras: DONO e MASTER (o back, em
 * `PAPEIS_GESTAO_AGENDA`). Os demais papéis da equipe só leem.
 */
export const PAPEIS_QUE_CONFIGURAM_A_AGENDA = Object.freeze(['DONO', 'MASTER']);

/** Abas do cadastro (`?aba=`). */
export const ABAS_DO_CADASTRO = Object.freeze({
  RECURSOS: 'recursos',
  SERVICOS: 'servicos',
  EXPEDIENTE: 'expediente',
  BLOQUEIOS: 'bloqueios',
  REGRAS: 'regras',
  /** S3-B01: o link público de autoagendamento. */
  LINK: 'link',
});

export const TIPOS_DE_RECURSO = Object.freeze({
  PROFISSIONAL: 'profissional',
  SALA: 'sala',
  UNIDADE: 'unidade',
});

export const TIPOS_DE_BLOQUEIO = Object.freeze({
  FERIAS: 'ferias',
  FERIADO: 'feriado',
  PONTUAL: 'pontual',
});

/** Limites que espelham os schemas Zod do back (`agenda/constants.js`). */
export const LIMITES_DO_CADASTRO = Object.freeze({
  NOME_MAXIMO: 120,
  DESCRICAO_MAXIMA: 2000,
  ENDERECO_MAXIMO: 300,
  LINK_DO_MAPA_MAXIMO: 500,
  INSTRUCOES_DE_PREPARO_MAXIMAS: 1000,
  MOTIVO_MAXIMO: 200,
  DURACAO_MINIMA_MINUTOS: 5,
  DURACAO_MAXIMA_MINUTOS: 1440,
  INTERVALO_MAXIMO_MINUTOS: 480,
  ANTECEDENCIA_MINIMA_MAXIMA_MINUTOS: 525_600,
  ANTECEDENCIA_MAXIMA_DIAS_TETO: 730,
  LIMITE_POR_DIA_TETO: 1000,
  EXPEDIENTE_INTERVALOS_MAXIMO: 70,
  RECURSOS_POR_SERVICO_MAXIMO: 200,
  /** Itens por página de cada lista (o teto do back é 100). */
  POR_PAGINA: 100,
  BLOQUEIOS_POR_PAGINA: 50,
});
