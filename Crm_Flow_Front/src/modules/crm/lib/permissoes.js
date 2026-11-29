/**
 * @file Regras puras da matriz de permissões por campo (Operador e Assistente/BOT) e mapeamento
 * de erros 400 (`<papel>.<campoId>` na linha e `<papel>` no alerta).
 */
import { ACESSO_PADRAO_DO_PAPEL, ACESSOS_CAMPO, PAPEIS_PERMISSAO } from '../constants.js';

/**
 * Permissão por campo, tela de gestão: por papel configurável (as colunas
 * de `papeis`: OPERADOR com `crm.permissoes`, BOT com `crm.assistente`),
 * cada campo é Editar, Só ver ou Oculto. O PUT leva o mapa inteiro do
 * papel. Puro.
 *
 * O Assistente (BOT) nasce oculto em tudo, configura todo campo (o
 * `podeRestringir` é só do OPERADOR) e não tem a regra de contato.
 *
 * @typedef {import('../api/permissoes.api.js').ConfigPermissoes} ConfigPermissoes
 * @typedef {Record<string, Record<string, string>>} ValoresPermissoes  papel → campoId → acesso
 */

/** As duas formas de contato: uma delas fica editável (o back dá 400). */
const CHAVES_CONTATO = Object.freeze(['email', 'telefone']);

export const MENSAGENS_PERMISSOES = Object.freeze({
  CONTATO: 'Deixe e-mail ou telefone editável: sem um dos dois, não dá para criar lead.',
  SEMPRE_EDITAVEL: 'Sempre editável: o lead não existe sem ele.',
  FLAG_DESLIGADA:
    'Esta coluna foi desligada para a sua empresa. Recarregamos a tela; nada foi salvo.',
});

/** Título da coluna; papel desconhecido sai como veio. */
export const ROTULOS_PAPEL = Object.freeze({
  [PAPEIS_PERMISSAO.OPERADOR]: 'Operador',
  [PAPEIS_PERMISSAO.BOT]: 'Assistente',
});

/** @param {string} papel */
export const rotuloDoPapel = (papel) => ROTULOS_PAPEL[papel] ?? papel;

/** Sem valor na resposta: o padrão do papel (o BOT nunca cai em `edit`). */
const acessoPadrao = (papel) => ACESSO_PADRAO_DO_PAPEL[papel] ?? ACESSOS_CAMPO.EDITAR;

/** @param {ConfigPermissoes} config @returns {ValoresPermissoes} */
export function valoresDasPermissoes(config) {
  return Object.fromEntries(
    config.papeis.map((papel) => [
      papel,
      Object.fromEntries(
        config.campos.map((campo) => [campo.id, campo.acessos?.[papel] ?? acessoPadrao(papel)]),
      ),
    ]),
  );
}

/**
 * Célula travada em "Editar" (o Nome do OPERADOR). Na coluna do Assistente
 * o `podeRestringir` não vale: todo campo é configurável.
 *
 * @param {{ podeRestringir: boolean }} campo
 * @param {string} papel
 */
export function campoTravado(campo, papel) {
  return papel !== PAPEIS_PERMISSAO.BOT && !campo.podeRestringir;
}

/**
 * Textos de ajuda da tela conforme as colunas que vieram: a frase de
 * contato só com o OPERADOR, a do Assistente só com o BOT.
 *
 * @param {string[]} papeis
 * @returns {string[]}
 */
export function avisosDaMatriz(papeis) {
  const avisos = ['DONO e MASTER sempre veem e editam tudo.'];

  if (papeis.includes(PAPEIS_PERMISSAO.OPERADOR)) {
    avisos.push('Para o Operador, e-mail ou telefone precisa continuar editável.');
  }

  if (papeis.includes(PAPEIS_PERMISSAO.BOT)) {
    avisos.push(
      'O Assistente começa sem ver nenhum campo: libere só o que ele precisa, inclusive o Nome.',
    );
  }

  return avisos;
}

/**
 * Corpo do PUT: o mapa inteiro de cada papel, com as chaves em ordem (para
 * comparar com o salvo sem falso "mudou").
 *
 * @param {ValoresPermissoes} valores
 */
export function permissoesParaEnvio(valores) {
  return Object.fromEntries(
    Object.entries(valores).map(([papel, acessos]) => [
      papel,
      Object.fromEntries(Object.entries(acessos).sort(([a], [b]) => a.localeCompare(b))),
    ]),
  );
}

/** @param {ValoresPermissoes} valores @param {ConfigPermissoes} config */
export function permissoesMudaram(valores, config) {
  return (
    JSON.stringify(permissoesParaEnvio(valores)) !==
    JSON.stringify(permissoesParaEnvio(valoresDasPermissoes(config)))
  );
}

/**
 * Erros locais por papel (o mesmo do 400 do back): e-mail e telefone não
 * podem ficar os dois restritos. Só para o OPERADOR: o back não aplica essa
 * regra ao Assistente.
 *
 * @param {ValoresPermissoes} valores
 * @param {ConfigPermissoes} config
 * @returns {Record<string, string>} papel → mensagem
 */
export function validarPermissoes(valores, config) {
  const erros = {};
  const contatos = config.campos.filter((campo) => CHAVES_CONTATO.includes(campo.chave));

  if (contatos.length < CHAVES_CONTATO.length) {
    return erros;
  }

  for (const [papel, acessos] of Object.entries(valores)) {
    if (papel === PAPEIS_PERMISSAO.BOT) {
      continue;
    }

    if (contatos.every((campo) => acessos[campo.id] !== ACESSOS_CAMPO.EDITAR)) {
      erros[papel] = MENSAGENS_PERMISSOES.CONTATO;
    }
  }

  return erros;
}

/**
 * 400 do PUT → `porCampo` (`<papel>.<campoId>`, na linha) e `porPapel`
 * (`<papel>`, no alerta). O resto volta em `outros`.
 *
 * @param {Record<string, string[]> | null | undefined} fields
 * @param {string[]} papeis
 * @returns {{ porCampo: Record<string, Record<string, string>>, porPapel: Record<string, string>, outros: string[] }}
 */
export function errosDasPermissoes(fields, papeis) {
  const porCampo = {};
  const porPapel = {};
  const outros = [];

  for (const [caminho, mensagens] of Object.entries(fields ?? {})) {
    const mensagem = Array.isArray(mensagens) ? mensagens[0] : String(mensagens);
    const [papel, campoId, ...resto] = caminho.split('.');

    if (!papeis.includes(papel) || resto.length > 0) {
      outros.push(mensagem);
    } else if (campoId) {
      porCampo[campoId] = { ...porCampo[campoId], [papel]: mensagem };
    } else {
      porPapel[papel] = mensagem;
    }
  }

  return { porCampo, porPapel, outros };
}
