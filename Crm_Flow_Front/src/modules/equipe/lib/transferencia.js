/**
 * @file Regras puras de quem assume o que estava aberto com a pessoa desativada (U2): a escolha, o
 * andamento na lista e os textos.
 */

/** As duas escolhas do diálogo. Nenhuma vem marcada: a pessoa decide. */
export const ESCOLHA = Object.freeze({ PASSAR: 'passar', SEM_RESPONSAVEL: 'sem_responsavel' });

/** De quanto em quanto tempo a lista é relida com algo em andamento. */
export const INTERVALO_DO_ANDAMENTO_MS = 4000;

const EM_ANDAMENTO = 'em_andamento';
const COM_FALHA = 'com_falha';
const CONCLUIDA = 'concluida';
const SEM_NOME = 'Outra pessoa';

const emLista = new Intl.ListFormat('pt-BR', { type: 'conjunction' });

/** @typedef {import('../api/equipe.api').Pessoa} Pessoa */

/** "12 leads e 2 conversas", com os nomes que a API manda. @param {{ total: number, nome: string }[]} itens */
export const listarItens = (itens) =>
  emLista.format(itens.map(({ total, nome }) => `${total.toLocaleString('pt-BR')} ${nome}`));

/** Ainda há o que passar: o sistema segue sozinho, inclusive depois de uma falha. @param {Pessoa} pessoa */
export const transferenciaPendente = ({ transferencia }) =>
  transferencia?.estado === EM_ANDAMENTO || transferencia?.estado === COM_FALHA;

/** Pode ter ficado algo com quem já saiu: só o `em-aberto` diz. @param {Pessoa} pessoa */
export const podeTerFicado = (pessoa) =>
  pessoa.situacao === 'desativado' && !transferenciaPendente(pessoa);

/** @param {Pessoa[] | undefined} itens @returns {number | false} */
export const intervaloDaLista = (itens) =>
  itens?.some(({ transferencia }) => transferencia?.estado === EM_ANDAMENTO)
    ? INTERVALO_DO_ANDAMENTO_MS
    : false;

/**
 * O que dizer da transferência na lista. `null`: não há, ou é um estado que a tela não conhece.
 *
 * @param {Pessoa['transferencia'] | undefined} transferencia
 * @returns {{ texto: string, falhou: boolean } | null}
 */
export function descreverTransferencia(transferencia) {
  if (!transferencia) {
    return null;
  }

  const { estado, para, total, itens } = transferencia;
  const quem = para && (para.nome ?? SEM_NOME);
  const jaFoi = total > 0 ? ` Já foi: ${listarItens(itens)}.` : '';

  if (estado === EM_ANDAMENTO) {
    return { texto: `Transferindo${quem ? ` para ${quem}` : ''}…${jaFoi}`, falhou: false };
  }

  if (estado === COM_FALHA) {
    return {
      texto: `Parte ainda não foi transferida. O sistema tenta de novo sozinho.${jaFoi}`,
      falhou: true,
    };
  }

  if (estado !== CONCLUIDA) {
    return null;
  }

  if (total === 0) {
    return { texto: 'Nada precisou ser transferido.', falhou: false };
  }

  return {
    texto: quem
      ? `${quem} assumiu ${listarItens(itens)}.`
      : `Sem responsável: ${listarItens(itens)}.`,
    falhou: false,
  };
}

/**
 * Quem pode assumir: as pessoas ativas, menos quem sai. O e-mail só entra para separar nomes iguais.
 *
 * @param {Pessoa[]} pessoas @param {string} deId @param {string} euId
 */
export function opcoesDeQuemAssume(pessoas, deId, euId) {
  const candidatas = pessoas.filter(({ id, situacao }) => id !== deId && situacao === 'ativo');

  return candidatas.map(({ id, nome, email }) => {
    const repetido = candidatas.some((outra) => outra.id !== id && outra.nome === nome);

    return {
      valor: id,
      rotulo: `${nome}${repetido ? ` · ${email}` : ''}${id === euId ? ' (você)' : ''}`,
    };
  });
}

/**
 * A escolha → corpo do pedido. Sem nada aberto, não há o que perguntar.
 *
 * @param {{ total: number, escolha: string | null, paraId: string, opcoes: { valor: string }[] }} dados
 * @returns {{ corpo: { paraUsuarioId: string | null } } | { erros: Record<string, string> }}
 */
export function lerEscolha({ total, escolha, paraId, opcoes }) {
  if (total === 0 || escolha === ESCOLHA.SEM_RESPONSAVEL) {
    return { corpo: { paraUsuarioId: null } };
  }

  if (escolha !== ESCOLHA.PASSAR) {
    return { erros: { escolha: 'Escolha quem assume, ou deixe sem responsável.' } };
  }

  // A lista pode ter sido relida: quem saiu dela não vale mais.
  return opcoes.some(({ valor }) => valor === paraId)
    ? { corpo: { paraUsuarioId: paraId } }
    : { erros: { paraUsuarioId: 'Escolha uma pessoa ativa da equipe.' } };
}
