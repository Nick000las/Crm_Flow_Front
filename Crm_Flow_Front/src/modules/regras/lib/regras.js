/**
 * @file Regras do tenant (Negócio M8.1): o estado de cada regra na lista e os erros do ciclo
 * rascunho → prévia → ativação. Puro.
 */

export const ESTADOS = Object.freeze({
  ativa: { rotulo: 'Ativa', variante: 'success' },
  pendente: { rotulo: 'Alteração pendente', variante: 'warning' },
  rascunho: { rotulo: 'Sem ativação', variante: 'outline' },
});

/**
 * Ativa (versão N), ativa com rascunho pendente, ou ainda sem ativação.
 *
 * @param {{ versaoAtiva: number | null, rascunho: unknown }} regra
 * @returns {{ chave: keyof typeof ESTADOS, rotulo: string, variante: string }}
 */
export function estadoDaRegra(regra) {
  const temVersao = regra.versaoAtiva !== null && regra.versaoAtiva !== undefined;
  const temRascunho = regra.rascunho !== null && regra.rascunho !== undefined;
  const chave = temVersao ? (temRascunho ? 'pendente' : 'ativa') : 'rascunho';
  const { rotulo, variante } = ESTADOS[chave];

  return {
    chave,
    variante,
    rotulo: temVersao ? `${rotulo} · versão ${regra.versaoAtiva}` : rotulo,
  };
}

/** Prévia desatualizada: o rascunho mudou depois dela; recarregue e confirme de novo. */
export const previaDesatualizada = (erro) => erro?.code === 'REGRA_PREVIA_DESATUALIZADA';

/** Ativar regra de dinheiro sem `previaHash`: abra a prévia e peça a confirmação. */
export const exigeConfirmacao = (erro) => erro?.code === 'REGRA_CONFIRMACAO_OBRIGATORIA';

/** Nome já usado por outra regra (409): mensagem no campo nome. */
export const nomeDuplicado = (erro) => erro?.code === 'REGRA_NOME_DUPLICADO';

/** O `rascunho` já foi ativado ou não existe mais: recarregue a lista. */
export const semRascunho = (erro) => erro?.code === 'REGRA_SEM_RASCUNHO';

/** @param {{ sensivel?: boolean }} tipo */
export function avisoDaRestauracao(tipo) {
  return tipo?.sensivel
    ? 'Esta regra mexe com dinheiro: restaurar só prepara o rascunho. Você vê a prévia e confirma a ativação.'
    : 'A versão escolhida vira uma versão nova, já ativa, a partir de agora. O que passou não é recalculado.';
}
