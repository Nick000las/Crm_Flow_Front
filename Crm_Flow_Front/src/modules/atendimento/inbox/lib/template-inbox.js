/**
 * @file Regras puras do envio de template pelo inbox (S1-F04): o que falta digitar, a prévia com os
 * valores e o corpo do envio.
 */
import { TIPOS_DE_BOTAO } from '../../templates/constants.js';
import { linkDinamico } from '../../templates/lib/templates.js';

/** Espelha o corte do back (`VALOR_DA_VARIAVEL_MAX`). */
export const VALOR_DA_VARIAVEL_MAXIMO = 200;

/** Botões de link cujo final é preenchido no envio. */
export function botoesComLinkDinamico(template) {
  return (template?.botoes ?? []).filter(
    (botao) => botao.tipo === TIPOS_DE_BOTAO.URL && linkDinamico(botao.url),
  );
}

/** Só as chaves pedidas, com texto aparado e não vazio. */
function preenchidos(digitados, chaves) {
  return Object.fromEntries(
    chaves
      .map((chave) => [String(chave), (digitados[chave] ?? '').trim()])
      .filter(([, texto]) => texto),
  );
}

/** Verdadeiro quando toda variável pendente e todo link dinâmico têm valor. */
export function estaCompleto({ template, previa, valores, links }) {
  if (!template || !previa) {
    return false;
  }

  return (
    previa.pendentes.every((posicao) => (valores[posicao] ?? '').trim()) &&
    botoesComLinkDinamico(template).every(({ indice }) => (links[indice] ?? '').trim())
  );
}

/** Corpo do POST: só o que a pessoa digitou. */
export function corpoDoEnvio({ template, previa, valores, links }) {
  const valoresManuais = preenchidos(valores, previa.pendentes);
  const valoresDosBotoes = preenchidos(
    links,
    botoesComLinkDinamico(template).map(({ indice }) => indice),
  );

  return {
    ...(Object.keys(valoresManuais).length > 0 && { valoresManuais }),
    ...(Object.keys(valoresDosBotoes).length > 0 && { valoresDosBotoes }),
  };
}

/** No formato da `PreviaDoTemplate`: o valor do CRM vale mais que o digitado, como no back. */
export function valoresDaPrevia({ template, previa, valores }) {
  return {
    cabecalho: template.cabecalho ?? '',
    corpo: template.corpo,
    rodape: template.rodape ?? '',
    botoes: template.botoes,
    exemplos: { ...valores, ...previa?.valores },
  };
}
