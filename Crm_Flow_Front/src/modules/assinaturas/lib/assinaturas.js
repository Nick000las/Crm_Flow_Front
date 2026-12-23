/**
 * @file Base do módulo Assinaturas (Negócio M9.1 e M9.2), de uso interno da Matiz: portão, rotas,
 * permissões, filtro das listas, leitura de números e os erros da API por campo. Puro.
 */
import { toApiError } from '../../../services/api-error.js';

export const MODULO_ASSINATURAS = 'assinaturas';
export const PAPEIS_ASSINATURAS = Object.freeze(['DONO', 'OPERADOR']);

/** Quem entra no módulo (`podeVer`). Na sessão de suporte, só com a concessão do DONO. */
export const PORTAO_ASSINATURAS = Object.freeze({
  moduleKey: MODULO_ASSINATURAS,
  moduloSensivel: MODULO_ASSINATURAS,
  roles: PAPEIS_ASSINATURAS,
});

/** A API de regras só atende o DONO. */
export const PORTAO_REGRA_DO_CICLO = Object.freeze({ ...PORTAO_ASSINATURAS, roles: ['DONO'] });

export const ROTAS_ASSINATURAS = Object.freeze({
  RAIZ: '/assinaturas',
  ASSINATURAS: '/assinaturas/assinaturas',
  NOVA: '/assinaturas/assinaturas/nova',
  CLIENTES: '/assinaturas/clientes',
  PLANOS: '/assinaturas/planos',
  ADDONS: '/assinaturas/addons',
  CUPONS: '/assinaturas/cupons',
  REGRAS: '/assinaturas/regras',
});

/** @param {string} id */
export const rotaDaAssinatura = (id) =>
  `${ROTAS_ASSINATURAS.ASSINATURAS}/${encodeURIComponent(id)}`;

/** @param {string} id */
export const rotaDoCliente = (id) => `${ROTAS_ASSINATURAS.CLIENTES}/${encodeURIComponent(id)}`;

export const TAMANHOS_DA_LISTA = Object.freeze([25, 50, 100]);
export const NOME_MAX = 80;
export const DESCRICAO_MAX = 1000;
export const QUANTIDADE_MAX = 1_000_000;

/**
 * O que a pessoa faz no módulo. O back responde pelo papel; a sessão de suporte usa o do DONO, mas só
 * lê.
 *
 * @param {{ permissoes?: Record<string, boolean> } | undefined} opcoes
 * @param {{ impersonacao?: unknown } | null | undefined} user
 */
export function permissoesDe(opcoes, user) {
  const escreve = !user?.impersonacao;

  return {
    editarCliente: escreve && opcoes?.permissoes?.editarCliente === true,
    editarCatalogo: escreve && opcoes?.permissoes?.editarCatalogo === true,
    editarAssinatura: escreve && opcoes?.permissoes?.editarAssinatura === true,
  };
}

/** Só dígitos, dentro da faixa; vazio é `null`. @returns {{ valor: number | null } | { erro: string }} */
export function lerInteiro(texto, { min = 1, max = QUANTIDADE_MAX } = {}) {
  const limpo = String(texto ?? '').trim();

  if (!limpo) {
    return { valor: null };
  }

  const valor = /^\d{1,9}$/.test(limpo) ? Number(limpo) : NaN;

  return valor >= min && valor <= max
    ? { valor }
    : { erro: `Use um número inteiro de ${min} a ${max.toLocaleString('pt-BR')}.` };
}

/** Texto aparado; vazio é `null`, que apaga na API. @param {unknown} texto */
export const textoOuNull = (texto) => String(texto ?? '').trim() || null;

/** Só as chaves que mudaram: é o corpo do `PATCH`. Compara o valor inteiro (lista, objeto). */
export function soOQueMudou(antes, depois) {
  return Object.fromEntries(
    Object.entries(depois).filter(
      ([chave, valor]) => JSON.stringify(valor) !== JSON.stringify(antes[chave]),
    ),
  );
}

/**
 * O erro de um campo: o da tela primeiro, depois o da API. A API usa caminho com ponto; o erro num
 * item da lista (`formasPagamento.0`) sai na lista. O 409 vai para `campoUnico`.
 *
 * @param {Record<string, string>} errosLocais
 * @param {unknown} erroDaApi
 * @param {string} [campoUnico] o que não pode repetir (`nome`, `codigo`)
 * @returns {(chave: string) => string | null}
 */
export function erroPorCampo(errosLocais, erroDaApi, campoUnico) {
  const erro = erroDaApi ? toApiError(erroDaApi) : null;

  return (chave) => {
    if (errosLocais[chave]) {
      return errosLocais[chave];
    }

    if (erro?.code === 'RESOURCE_CONFLICT' && chave === campoUnico) {
      return erro.message;
    }

    const caminho = Object.keys(erro?.fields ?? {}).find(
      (item) => item === chave || item.startsWith(`${chave}.`),
    );

    return caminho ? erro.fields[caminho][0] : null;
  };
}

/** Mensagens que não são de nenhum campo da tela, sem repetir a do próprio erro (o 409 repete). */
export function errosSemCampo(erroDaApi, campos) {
  const { fields, message } = toApiError(erroDaApi);

  return Object.entries(fields)
    .filter(([caminho]) => !campos.some((c) => caminho === c || caminho.startsWith(`${c}.`)))
    .flatMap(([, mensagens]) => mensagens)
    .filter((mensagem) => mensagem !== message);
}

/** Página e tamanho da URL; valor inválido cai no padrão. @param {URLSearchParams} params */
export function lerPaginaDaUrl(params) {
  const pagina = Number(params.get('pagina'));
  const tamanho = Number(params.get('tamanho'));

  return {
    pagina: Number.isInteger(pagina) && pagina > 0 ? pagina : 1,
    tamanho: TAMANHOS_DA_LISTA.includes(tamanho) ? tamanho : TAMANHOS_DA_LISTA[0],
  };
}

/** Filtro da lista → query da API, sem o que está vazio. */
export function queryDaLista({ pagina, tamanho, ...filtro }) {
  const params = new URLSearchParams({ page: String(pagina), perPage: String(tamanho) });

  for (const [chave, valor] of Object.entries(filtro)) {
    if (valor?.trim()) {
      params.set(chave, valor.trim());
    }
  }

  return params.toString();
}
