/**
 * @file Regras puras do diálogo "Novo funil": escolha do modelo e nome padrão, validação do nome,
 * estado do limite de funis do plano e corpo do `POST`. O limite e o uso vêm da API.
 */

/**
 * @typedef {import('../api/pipelines.api.js').ModeloDeFunil} ModeloDeFunil
 * @typedef {import('../api/pipelines.api.js').ModelosDeFunil} ModelosDeFunil
 */

export const ORIENTACAO_NOVO_FUNIL =
  'Crie outro funil só se a forma de vender for diferente. Para outro tipo de cliente, use uma lista ou uma etiqueta.';

export const MENSAGENS_NOVO_FUNIL = Object.freeze({
  NOME: 'Informe o nome do funil',
  MODELO: 'Escolha um modelo para o funil',
});

export const TAMANHO_MAXIMO_NOME = 80;

/** Tipo do modelo como detalhe do cartão. @param {ModeloDeFunil['tipo']} tipo */
export function rotuloDoTipoDoModelo(tipo) {
  return tipo === 'atendimento' ? 'Atendimento' : 'Vendas';
}

/**
 * Escolher (ou trocar) o modelo: o nome vem do modelo, a não ser que a pessoa já tenha digitado um
 * nome próprio (diferente do nome do modelo anterior).
 *
 * @param {{ modeloId: string | null, nome: string }} estado
 * @param {ModeloDeFunil} modelo
 * @param {ModeloDeFunil[]} modelos
 * @returns {{ modeloId: string, nome: string }}
 */
export function escolherModelo({ modeloId, nome }, modelo, modelos) {
  const anterior = modelos.find((item) => item.id === modeloId);
  const nomePadrao = !nome.trim() || nome === anterior?.nome;

  return { modeloId: modelo.id, nome: nomePadrao ? modelo.nome : nome };
}

/**
 * Estado do limite do plano. Sem dados (carregando ou falha) não trava: o back recusa de qualquer
 * jeito, com a mensagem pronta em `fields.pipeline`.
 *
 * @param {Pick<ModelosDeFunil, 'limite' | 'usados'> | null | undefined} dados
 * @returns {{ conhecido: boolean, noLimite: boolean, resumo: string | null, motivo: string | null }}
 */
export function estadoDoLimite(dados) {
  if (!dados || !Number.isFinite(dados.limite) || !Number.isFinite(dados.usados)) {
    return { conhecido: false, noLimite: false, resumo: null, motivo: null };
  }

  const { limite, usados } = dados;
  const noLimite = usados >= limite;

  return {
    conhecido: true,
    noLimite,
    resumo: `${usados} de ${limite} funis`,
    motivo: noLimite
      ? `Você usa ${usados} de ${limite} funis. O plano permite mais funis: fale com o suporte ou com o responsável pela conta para ampliar.`
      : null,
  };
}

/**
 * @param {{ modeloId: string | null, nome: string }} valores
 * @returns {{ nome?: string, modelo?: string }}
 */
export function validarNovoFunil({ modeloId, nome }) {
  const erros = {};

  if (!modeloId) {
    erros.modelo = MENSAGENS_NOVO_FUNIL.MODELO;
  }

  if (!nome.trim()) {
    erros.nome = MENSAGENS_NOVO_FUNIL.NOME;
  }

  return erros;
}

/**
 * Corpo do `POST`: só `{ nome, modeloId }` (os dois juntos com `tipo` dão 400).
 *
 * @param {{ modeloId: string, nome: string }} valores
 */
export function corpoDoNovoFunil({ modeloId, nome }) {
  return { nome: nome.trim(), modeloId };
}

/**
 * Resumo das etapas na ordem, com a cor de cada uma.
 *
 * @param {ModeloDeFunil} modelo
 * @returns {{ nome: string, cor: string | null }[]}
 */
export function resumoDasEtapas(modelo) {
  return (modelo.etapas ?? []).map(({ nome, cor }) => ({ nome, cor: cor || null }));
}

/**
 * URL do editor do funil recém-criado: preserva o resto da busca e põe `?pipeline=<id>&editar=funil`.
 *
 * @param {string} search
 * @param {string} pipelineId
 */
export function searchDoFunilCriado(search, pipelineId) {
  const params = new URLSearchParams(search);

  params.set('pipeline', pipelineId);
  params.set('editar', 'funil');

  return `?${params.toString()}`;
}
