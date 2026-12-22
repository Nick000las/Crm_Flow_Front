/**
 * @file Regras puras do roteiro do assistente (Negócio M8.4): o passo aberto, o próximo e a tela
 * do `link` de cada alvo. A lista de passos e os caminhos são sempre os do back.
 */
import {
  ALVO_ALERTAS,
  ALVO_COMISSAO,
  ALVO_LEMBRETES,
} from '../../crm/lib/assistente-configuracao.js';
import { caminhoDaSecao } from '../../crm/lib/secoes-configuracoes.js';
import { ROTAS_CRM } from '../../crm/rotas.js';

export const ESTADO_PASSO = Object.freeze({
  FEITO: 'feito',
  PULADO: 'pulado',
  PENDENTE: 'pendente',
});

export const SITUACAO_IMPEDIDA = 'impedida';

/** Alvos cuja tela sabe receber a proposta (`ReceberProposta`): só neles há "Ajustar". */
const COM_AJUSTE = new Set([ALVO_ALERTAS, ALVO_LEMBRETES, ALVO_COMISSAO]);

/** @param {string} alvo */
export const recebeProposta = (alvo) => COM_AJUSTE.has(alvo);

/**
 * A tela liberada para a conta em que o `link` do back cai, ou `null`.
 *
 * @param {string | null | undefined} link caminho interno (`/alertas`)
 * @param {{ pages: { label: string, path: string, ativoEm?: readonly string[] }[] }[]} modulos o
 *   resultado de `modulosVisiveis`
 * @param {{ key: string, label: string }[]} secoes as de Configurações do CRM que a pessoa vê
 * @returns {{ nome: string, rota: string } | null}
 */
export function telaDoLink(link, modulos, secoes) {
  // `//site` sairia do sistema.
  if (typeof link !== 'string' || !/^\/(?!\/)/.test(link)) {
    return null;
  }

  const [caminho] = link.split(/[?#]/);

  // Cada seção tem a sua liberação: a da página não basta.
  if (caminho.startsWith(`${ROTAS_CRM.CONFIGURACOES}/`)) {
    const secao = secoes.find(({ key }) => caminhoDaSecao(key) === caminho);

    return secao ? { nome: secao.label, rota: link } : null;
  }

  const pagina = modulos
    .flatMap(({ pages }) => pages)
    .find(
      ({ path, ativoEm = [] }) =>
        path === caminho ||
        ativoEm.some((prefixo) => caminho === prefixo || caminho.startsWith(`${prefixo}/`)),
    );

  return pagina ? { nome: pagina.label, rota: link } : null;
}

/**
 * O passo aberto: o que a pessoa escolheu, se ainda existir; senão o próximo pendente ou o primeiro.
 *
 * @template {{ alvo: string }} P
 * @param {{ passos: P[], proximo: string | null }} roteiro
 * @param {string | null} escolhido
 * @returns {P | null}
 */
export function passoAberto({ passos, proximo }, escolhido) {
  return (
    passos.find(({ alvo }) => alvo === escolhido) ??
    passos.find(({ alvo }) => alvo === proximo) ??
    passos[0] ??
    null
  );
}

/** Para onde ir depois de `alvo`: o próximo pendente seguinte a ele ou, no fim, o primeiro. */
export function proximoPendente(passos, alvo) {
  const posicao = passos.findIndex((passo) => passo.alvo === alvo);
  const pendente = (passo) => passo.estado === ESTADO_PASSO.PENDENTE && passo.alvo !== alvo;

  return (passos.slice(posicao + 1).find(pendente) ?? passos.find(pendente))?.alvo ?? null;
}

/** "1 de 3 passos prontos". */
export function resumoDosPassos(passos) {
  const feitos = passos.filter(({ estado }) => estado === ESTADO_PASSO.FEITO).length;

  return `${feitos} de ${passos.length} ${passos.length === 1 ? 'passo pronto' : 'passos prontos'}`;
}
