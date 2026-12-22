/**
 * @file Impersonação do suporte (M4): estados e modos do pedido, limites do pedido e da aprovação
 * (o DONO só reduz), códigos de erro da sessão de suporte e leitura da trilha. Puro.
 */

export const CODIGOS_IMPERSONACAO = Object.freeze({
  SOMENTE_LEITURA: 'IMPERSONACAO_SOMENTE_LEITURA',
  ACAO_BLOQUEADA: 'IMPERSONACAO_ACAO_BLOQUEADA',
  ENCERRADA: 'IMPERSONACAO_ENCERRADA',
  EM_ANDAMENTO: 'IMPERSONACAO_EM_ANDAMENTO',
  NAO_APROVADA: 'IMPERSONACAO_NAO_APROVADA',
  MODULO_NEGADO: 'IMPERSONACAO_MODULO_NEGADO',
});

export const MOTIVO_MIN = 10;
export const MOTIVO_MAX = 500;
export const DURACAO_MIN = 15;
export const DURACAO_MAX = 1440;

/** Módulos que o suporte só vê se o DONO conceder à parte (M4, 20/12). */
export const MODULOS_SENSIVEIS = Object.freeze({
  financeiro: 'Financeiro',
  assinaturas: 'Assinaturas',
});

/** Opções de duração oferecidas nos seletores, em minutos. */
export const DURACOES = Object.freeze([15, 30, 60, 120, 240, 480, 1440]);

/** `acao` > `leitura`: a ordem é a do "reduzir". */
export const MODOS = Object.freeze({
  leitura: 'Somente leitura',
  acao: 'Ação',
});

/** @type {Readonly<Record<string, { rotulo: string, variante: string }>>} */
export const ESTADOS_IMPERSONACAO = Object.freeze({
  pendente: { rotulo: 'Aguardando resposta', variante: 'warning' },
  aprovada: { rotulo: 'Aprovado', variante: 'success' },
  recusada: { rotulo: 'Recusado', variante: 'outline' },
  cancelada: { rotulo: 'Cancelado', variante: 'outline' },
  revogada: { rotulo: 'Revogado', variante: 'destructive' },
  encerrada: { rotulo: 'Encerrado', variante: 'outline' },
  expirada: { rotulo: 'Expirado', variante: 'outline' },
});

/** Rota da tela do DONO, aberta também pela notificação `impersonacao_pedida`. */
export const ROTA_ACESSOS_DO_SUPORTE = '/acessos-suporte';

/** Só o DONO, e nunca dentro de uma sessão de suporte. */
export function podeVerAcessosDoSuporte(user) {
  return user?.role === 'DONO' && !user?.impersonacao;
}

/** Módulos sensíveis de uma lista da API (pedidos antigos vêm `[]` ou sem o campo). */
export function modulosSensiveisDe(lista) {
  return (Array.isArray(lista) ? lista : []).filter((chave) =>
    Object.hasOwn(MODULOS_SENSIVEIS, chave),
  );
}

/**
 * Sessão de suporte que não recebeu o módulo: o menu some e o back dá 403 em toda rota (até GET).
 * Sem o campo na sessão, vale o mais seguro: sem concessão.
 *
 * @param {{ impersonacao?: { modulosSensiveis?: string[] | null } | null } | null | undefined} user
 * @param {string} modulo
 */
export function suporteSemModulo(user, modulo) {
  return Boolean(
    user?.impersonacao && !modulosSensiveisDe(user.impersonacao.modulosSensiveis).includes(modulo),
  );
}

/** Os módulos sensíveis concedidos à sessão de suporte: só leitura, até no modo `acao`. */
export function modulosSoLeituraDoSuporte(user) {
  return modulosSensiveisDe(user?.impersonacao?.modulosSensiveis);
}

/** @param {string} estado */
export function estadoDoPedido(estado) {
  return ESTADOS_IMPERSONACAO[estado] ?? { rotulo: String(estado ?? '—'), variante: 'outline' };
}

/** @param {string} modo */
export function rotuloDoModo(modo) {
  return MODOS[modo] ?? String(modo ?? '—');
}

/** "15 min", "2 h", "1 h 30 min", "24 h". @param {number} minutos */
export function rotuloDuracao(minutos) {
  const total = Number(minutos);

  if (!Number.isFinite(total) || total <= 0) {
    return '—';
  }

  const horas = Math.floor(total / 60);
  const resto = total % 60;

  if (horas === 0) {
    return `${resto} min`;
  }

  return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`;
}

/** Na aprovação o modo só desce: `acao` → `acao` ou `leitura`. @param {string} modoPedido */
export function modosPermitidos(modoPedido) {
  return modoPedido === 'acao' ? ['acao', 'leitura'] : ['leitura'];
}

/** Durações menores ou iguais à pedida, com a pedida sempre presente. @param {number} pedida */
export function duracoesPermitidas(pedida) {
  const limite = Number(pedida);
  const menores = DURACOES.filter((duracao) => duracao < limite);

  return Number.isFinite(limite) && limite > 0 ? [...menores, limite] : [...DURACOES];
}

/**
 * Formulário do MASTER → corpo de `POST /admin/tenants/:id/impersonacoes`.
 *
 * @param {{ motivo: string, modo: string, duracaoMinutos: number | string, modulosSensiveis?: string[] }} valores
 * @returns {{ corpo: { motivo: string, modo: string, duracaoMinutos: number, modulosSensiveis?: string[] } } | { erros: Record<string, string> }}
 */
export function validarPedido(valores) {
  const erros = {};
  const motivo = String(valores?.motivo ?? '').trim();
  const duracaoMinutos = Number(valores?.duracaoMinutos);

  if (motivo.length < MOTIVO_MIN || motivo.length > MOTIVO_MAX) {
    erros.motivo = `Explique o motivo em ${MOTIVO_MIN} a ${MOTIVO_MAX} caracteres.`;
  }

  if (!Object.hasOwn(MODOS, valores?.modo)) {
    erros.modo = 'Escolha o modo de acesso.';
  }

  if (
    !Number.isInteger(duracaoMinutos) ||
    duracaoMinutos < DURACAO_MIN ||
    duracaoMinutos > DURACAO_MAX
  ) {
    erros.duracaoMinutos = 'Escolha uma duração entre 15 minutos e 24 horas.';
  }

  if (Object.keys(erros).length > 0) {
    return { erros };
  }

  const modulosSensiveis = modulosSensiveisDe(valores?.modulosSensiveis);

  return {
    corpo: {
      motivo,
      modo: valores.modo,
      duracaoMinutos,
      ...(modulosSensiveis.length > 0 && { modulosSensiveis }),
    },
  };
}

/**
 * Corpo de `POST /impersonacoes/:id/aprovar`: só o que o DONO reduziu. Sem redução, `{}`
 * (aprova o que foi pedido). Os módulos sensíveis só vão se o DONO desligou algum.
 *
 * @param {{ modoPedido: string, duracaoPedidaMinutos: number, modulosSensiveisPedidos?: string[] }} pedido
 * @param {{ modo: string, duracaoMinutos: number, modulosSensiveis?: string[] }} escolha
 */
export function corpoDaAprovacao(pedido, escolha) {
  const corpo = {};

  if (
    escolha.modo !== pedido.modoPedido &&
    modosPermitidos(pedido.modoPedido).includes(escolha.modo)
  ) {
    corpo.modo = escolha.modo;
  }

  const duracao = Number(escolha.duracaoMinutos);

  if (Number.isInteger(duracao) && duracao < Number(pedido.duracaoPedidaMinutos)) {
    corpo.duracaoMinutos = duracao;
  }

  if (escolha.modulosSensiveis) {
    const pedidos = modulosSensiveisDe(pedido.modulosSensiveisPedidos);
    const concedidos = modulosSensiveisDe(escolha.modulosSensiveis).filter((chave) =>
      pedidos.includes(chave),
    );

    if (concedidos.length < pedidos.length) {
      corpo.modulosSensiveis = concedidos;
    }
  }

  return corpo;
}

/** @param {{ code?: string } | null | undefined} erro */
export function ehSessaoEncerrada(erro) {
  return erro?.code === CODIGOS_IMPERSONACAO.ENCERRADA;
}

/** Aviso global da sessão de suporte, ou `null`. @param {{ code?: string } | null | undefined} erro */
export function mensagemDeBloqueio(erro) {
  if (erro?.code === CODIGOS_IMPERSONACAO.SOMENTE_LEITURA) {
    return 'Acesso somente leitura: esta sessão de suporte não pode alterar dados.';
  }

  if (erro?.code === CODIGOS_IMPERSONACAO.MODULO_NEGADO) {
    return 'O suporte não tem acesso a este módulo.';
  }

  if (erro?.code === CODIGOS_IMPERSONACAO.ACAO_BLOQUEADA) {
    return 'O suporte não pode fazer esta ação.';
  }

  return null;
}

/**
 * Rota padrão da trilha com os ids no lugar: `/crm/leads/:id` + `{ id: 'a1' }` → `/crm/leads/a1`.
 *
 * @param {{ rota?: string, parametros?: Record<string, unknown> | null }} acao
 */
export function descreverRotaDaAcao(acao) {
  const rota = String(acao?.rota ?? '');
  const parametros = acao?.parametros && typeof acao.parametros === 'object' ? acao.parametros : {};

  return rota.replace(/:([A-Za-z_][\w]*)/g, (trecho, nome) =>
    Object.hasOwn(parametros, nome) ? String(parametros[nome]) : trecho,
  );
}
