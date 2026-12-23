/**
 * @file Lista de Negócios: a consulta que vai ao back, as colunas e os textos de cada linha.
 * Quem filtra, ordena e pagina é o servidor (`GET /crm/oportunidades`).
 */
import { formatarInstante, formatarMoeda } from './formatadores.js';

/** O back recusa páginas maiores que isto (a lista de pessoas aceita até 200). */
export const TAMANHOS_DA_LISTA = Object.freeze([25, 50, 100]);
export const TAMANHO_MAXIMO_DA_LISTA = 100;

/** `aberto` aparece como "Ativo": é o que o dono vê no quadro, ao lado de Ganho e Perdido. */
export const OPCOES_DE_STATUS = Object.freeze([
  { valor: 'aberto', rotulo: 'Ativo' },
  { valor: 'ganho', rotulo: 'Ganho' },
  { valor: 'perdido', rotulo: 'Perdido' },
]);

const ROTULO_DO_STATUS = new Map(OPCOES_DE_STATUS.map((opcao) => [opcao.valor, opcao.rotulo]));

/** @param {string | undefined} categoria */
export const rotuloDoStatus = (categoria) => ROTULO_DO_STATUS.get(categoria ?? '') ?? null;

/**
 * `ordem`: o campo que o back ordena ao clicar no título da coluna. `exigeCampo`: a chave do campo
 * em `/fields`; sem ele o papel não vê a coluna nem ordena por ela (o back daria 400).
 */
export const COLUNAS_DA_LISTA = Object.freeze([
  { id: 'titulo', rotulo: 'Negócio', ordem: 'titulo' },
  { id: 'funil', rotulo: 'Funil' },
  { id: 'etapa', rotulo: 'Etapa' },
  { id: 'valor', rotulo: 'Valor', ordem: 'valor', exigeCampo: 'valor' },
  { id: 'responsavel', rotulo: 'Responsável' },
  {
    id: 'probabilidade',
    rotulo: 'Probabilidade',
    ordem: 'probabilidadeFechamento',
    exigeCampo: 'probabilidadeFechamento',
  },
  { id: 'pontuacao', rotulo: 'Interesse', ordem: 'pontuacao' },
  { id: 'ultimaInteracao', rotulo: 'Última interação', ordem: 'ultimaInteracao' },
  { id: 'status', rotulo: 'Status' },
]);

/**
 * As colunas que este papel vê: valor e probabilidade somem com o campo oculto; a Pontuação
 * (S2-E06) some quando a empresa a desligou.
 *
 * @param {{ chave: string }[]} campos todos os de `/fields`
 * @param {{ pontuacao?: boolean, status?: boolean }} [opcoes] `false` esconde a coluna; `status`
 *   só interessa nos Ganhos / Perdidos
 */
export function colunasDaLista(campos, { pontuacao = true, status = true } = {}) {
  return COLUNAS_DA_LISTA.filter((coluna) => {
    if (coluna.id === 'pontuacao') {
      return pontuacao;
    }

    if (coluna.id === 'status') {
      return status;
    }

    return !coluna.exigeCampo || campos.some((campo) => campo.chave === coluna.exigeCampo);
  });
}

/**
 * Antes de `/fields`: as colunas da última visita. Na primeira, sem a probabilidade, que a empresa
 * precisa ligar.
 *
 * @param {unknown} ids o que ficou salvo
 * @param {{ status?: boolean }} [opcoes]
 */
export function colunasLembradas(ids, { status = true } = {}) {
  const salvas = new Set(Array.isArray(ids) ? ids : []);

  return COLUNAS_DA_LISTA.filter(({ id, exigeCampo }) => {
    if (id === 'status') {
      return status;
    }

    if (!exigeCampo && id !== 'pontuacao') {
      return true;
    }

    return salvas.size > 0 ? salvas.has(id) : id !== 'probabilidade';
  });
}

/**
 * Clicar no título da coluna: a primeira vez ordena (valor e datas, do maior para o menor; texto,
 * de A a Z); clicar de novo inverte.
 *
 * @param {{ campo: string, direcao: 'asc' | 'desc' }} atual
 * @param {string} campo
 * @returns {{ ordem: string, direcao: 'asc' | 'desc' }}
 */
export function proximaOrdem(atual, campo) {
  if (atual.campo === campo) {
    return { ordem: campo, direcao: atual.direcao === 'asc' ? 'desc' : 'asc' };
  }

  return { ordem: campo, direcao: campo === 'titulo' ? 'asc' : 'desc' };
}

/**
 * O valor de `aria-sort` de uma coluna.
 *
 * @param {{ ordem?: string }} coluna
 * @param {{ campo: string, direcao: 'asc' | 'desc' }} atual
 */
export function ariaSortDaColuna(coluna, atual) {
  if (!coluna.ordem) {
    return undefined;
  }

  if (coluna.ordem !== atual.campo) {
    return 'none';
  }

  return atual.direcao === 'asc' ? 'ascending' : 'descending';
}

/**
 * Query de `GET /crm/oportunidades`: só o que tem valor, para a URL da requisição ficar curta.
 *
 * @param {{
 *   funilId: string,
 *   busca: string,
 *   pagina: number,
 *   tamanho: number,
 *   filtros?: Record<string, unknown>,
 *   faixaPontuacao?: string,
 *   ordem: string,
 *   direcao: string,
 * }} estado
 * @returns {Record<string, string | number>}
 */
export function consultaDaLista({
  funilId,
  busca,
  pagina,
  tamanho,
  filtros,
  faixaPontuacao,
  ordem,
  direcao,
}) {
  return {
    pipelineId: funilId,
    ...(busca && { busca }),
    ...(filtros && { filtros: JSON.stringify(filtros) }),
    ...(faixaPontuacao && { faixaPontuacao }),
    ordem,
    direcao,
    pagina,
    tamanho: Math.min(tamanho, TAMANHO_MAXIMO_DA_LISTA),
  };
}

/**
 * O que o link do negócio diz: o título, ou a pessoa se ele não tem.
 *
 * @param {{ titulo?: string | null, pessoaNome?: string | null }} negocio
 */
export function tituloDoNegocio({ titulo, pessoaNome }) {
  return titulo?.trim() || pessoaNome || 'Negócio sem título';
}

/** A pessoa embaixo do título, quando o título é outra coisa. @param {{ titulo?: string | null, pessoaNome?: string | null }} negocio */
export function pessoaDoNegocio({ titulo, pessoaNome }) {
  return titulo?.trim() && pessoaNome ? pessoaNome : null;
}

/** @param {{ valor?: number | null }} negocio */
export const valorDoNegocio = ({ valor }) => formatarMoeda(valor) ?? '—';

/** A que vale no forecast (a própria ou a padrão da etapa). @param {{ probabilidadeEfetiva?: number | null }} negocio */
export function probabilidadeDoNegocio({ probabilidadeEfetiva }) {
  return typeof probabilidadeEfetiva === 'number' ? `${probabilidadeEfetiva}%` : '—';
}

/** @param {{ ultimaInteracaoEm?: string | null }} negocio */
export const ultimaInteracaoDoNegocio = ({ ultimaInteracaoEm }) =>
  formatarInstante(ultimaInteracaoEm ?? undefined) ?? 'Sem interação';
