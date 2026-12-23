/**
 * @file Regras puras e textos da tela Configurações › Assistente (`crm.assistente`, B2):
 * diff parcial das ações liberáveis e mapeamento de erros 400 (`acoes.<acao>`).
 *
 * @typedef {import('../api/assistente.api.js').AcoesDoAssistente} AcoesDoAssistente
 * @typedef {Record<string, boolean>} ValoresAcoes  acao → permitido
 */

export const TEXTOS_ASSISTENTE = Object.freeze({
  INTRO: 'Libere o que o Assistente pode fazer no CRM. Visibilidade de campos fica em Permissões.',
  PODE_FAZER: 'Pode fazer',
  NUNCA_PODE: 'Nunca pode fazer',
  NUNCA_PODE_AJUDA: 'Estas ações ficam sempre com a equipe, sem opção de liberar.',
  NUNCA_PERMITIDO: 'Nunca permitido',
  SEM_LIBERAVEIS: 'Nenhuma ação disponível para o Assistente.',
  SALVO: 'Configurações do Assistente salvas.',
  DESTINO_INCOMPLETO: 'Escolha o funil e a etapa do destino para salvar.',
  ERRO_SALVAR: 'Não foi possível salvar',
  CARREGANDO: 'Carregando ações do Assistente…',
});

const PREFIXO = 'acoes.';

/** @param {AcoesDoAssistente} config @returns {ValoresAcoes} */
export function valoresDasAcoes(config) {
  return Object.fromEntries(config.liberaveis.map((item) => [item.acao, item.permitido === true]));
}

/**
 * Corpo do PUT (`acoes`): só as ações que mudaram, na ordem da tela.
 * Vazio = nada a salvar (o back exige ao menos uma).
 *
 * @param {ValoresAcoes} valores
 * @param {AcoesDoAssistente} config
 * @returns {ValoresAcoes}
 */
export function acoesQueMudaram(valores, config) {
  return Object.fromEntries(
    config.liberaveis
      .filter((item) => item.acao in valores && valores[item.acao] !== (item.permitido === true))
      .map((item) => [item.acao, valores[item.acao]]),
  );
}

/**
 * 400 do PUT → `porAcao` (na linha da liberável) e `geral` (alerta). O
 * caminho é `acoes.<acao>` e a ação tem pontos (`acoes.pessoa.arquivar`):
 * tira só o primeiro `acoes.`. Ação que não está nas liberáveis (proibida,
 * desconhecida) vai para o alerta, com o rótulo quando houver.
 *
 * @param {Record<string, string[] | string> | null | undefined} fields
 * @param {AcoesDoAssistente} config
 * @returns {{ porAcao: Record<string, string>, geral: string[] }}
 */
export function errosDasAcoes(fields, config) {
  const liberaveis = new Set(config.liberaveis.map((item) => item.acao));
  const rotulos = new Map(
    [...config.liberaveis, ...config.proibidas].map((item) => [item.acao, item.label]),
  );
  const porAcao = {};
  const geral = [];

  for (const [caminho, mensagens] of Object.entries(fields ?? {})) {
    const mensagem = Array.isArray(mensagens) ? mensagens[0] : String(mensagens);
    const acao = caminho.startsWith(PREFIXO) ? caminho.slice(PREFIXO.length) : null;

    if (acao && liberaveis.has(acao)) {
      porAcao[acao] = mensagem;
    } else if (acao) {
      geral.push(`${rotulos.get(acao) ?? acao}: ${mensagem}`);
    } else {
      geral.push(mensagem);
    }
  }

  return { porAcao, geral };
}
