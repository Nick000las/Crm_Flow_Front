/**
 * @file Regras puras da rejeição com motivo e da taxa de aprovação sem edição por ação (S2-A15):
 * a lista fechada de motivos (a mesma do back, migration 0138), a validação do formulário, o corpo
 * do pedido e a leitura da taxa para o dono decidir se sobe a autonomia.
 */
import { TEXTOS_APROVACOES as T } from './aprovacoes-textos.js';

/** Tamanho máximo do texto livre do motivo (o back recusa acima disso). */
export const TEXTO_DO_MOTIVO_MAXIMO = 200;

/** Quantas sugestões a ação precisa ter na janela para a taxa servir de base para uma decisão. */
export const SUGESTOES_PARA_DECIDIR = 10;

/** Janela padrão da taxa, em dias (a do back). */
export const JANELA_DA_TAXA_DIAS = 30;

/** Acima disto o bot "está acertando"; abaixo de `TAXA_BAIXA`, "erra bastante". */
export const TAXA_BOA = 0.9;
export const TAXA_BAIXA = 0.6;

/** @type {readonly { valor: string, rotulo: string }[]} Do mais comum ao menos comum. */
export const MOTIVOS_DA_REJEICAO = Object.freeze([
  Object.freeze({ valor: 'nao_era_para_fazer', rotulo: 'Não era para o bot fazer isso' }),
  Object.freeze({ valor: 'cliente_nao_pediu', rotulo: 'O cliente não pediu isso' }),
  Object.freeze({ valor: 'dados_incorretos', rotulo: 'Os dados estão incorretos' }),
  Object.freeze({ valor: 'resposta_errada', rotulo: 'O bot entendeu errado' }),
  Object.freeze({ valor: 'tom_inadequado', rotulo: 'O jeito de falar não ficou bom' }),
  Object.freeze({ valor: 'outro', rotulo: 'Outro motivo' }),
]);

/** @param {string | null | undefined} codigo */
export function rotuloDoMotivo(codigo) {
  return MOTIVOS_DA_REJEICAO.find((item) => item.valor === codigo)?.rotulo ?? T.semMotivo;
}

/**
 * Valida o formulário de rejeição. O motivo é obrigatório na tela; o texto é opcional e curto.
 *
 * @param {{ motivo?: string, texto?: string }} valores
 * @returns {{ motivo?: string, texto?: string }} erros por campo (vazio = válido)
 */
export function validarRejeicao({ motivo, texto = '' } = {}) {
  const erros = {};

  if (!MOTIVOS_DA_REJEICAO.some((item) => item.valor === motivo)) {
    erros.motivo = T.motivoObrigatorio;
  }

  if (texto.trim().length > TEXTO_DO_MOTIVO_MAXIMO) {
    erros.texto = T.textoLongo(TEXTO_DO_MOTIVO_MAXIMO);
  }

  return erros;
}

/**
 * O corpo do POST rejeitar: o texto vazio não vai.
 *
 * @param {{ motivo: string, texto?: string }} valores
 */
export function corpoDaRejeicao({ motivo, texto = '' }) {
  const limpo = texto.trim();

  return limpo ? { motivo, texto: limpo } : { motivo };
}

/** @param {number} taxa de 0 a 1 */
export const porcentagem = (taxa) => `${Math.round(taxa * 100)}%`;

/**
 * Só as sugestões que esperam decisão, da mais antiga para a mais nova.
 *
 * @param {{ situacao: string | null, criadaEm: string }[]} itens
 */
export function sugestoesPendentes(itens = []) {
  return itens
    .filter((item) => item.situacao === 'sugerida')
    .sort((a, b) => String(a.criadaEm).localeCompare(String(b.criadaEm)));
}

/**
 * Nome legível da ação quando o back não mandou o resumo.
 *
 * @param {{ ferramenta: string, resumo?: string | null }} item
 */
export function nomeDaSugestao(item) {
  if (item.resumo) {
    return item.resumo;
  }

  const texto = String(item.ferramenta ?? '').replaceAll('_', ' ');

  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/**
 * A linha de métrica de uma ação (ou `null`) a partir da resposta do back.
 *
 * @param {{ itens?: object[] } | null | undefined} metricas
 * @param {string} nome
 */
export function metricaDaAcao(metricas, nome) {
  const itens = Array.isArray(metricas?.itens) ? metricas.itens : [];

  return itens.find((item) => item.ferramenta === nome) ?? null;
}

/**
 * O que a taxa diz ao dono. `tom` guia a cor; `texto` é a frase. Poucas sugestões = sem conclusão.
 *
 * @param {{ sugeridas: number, aprovadasSemEdicao: number, taxaAprovacaoSemEdicao: number | null }} metrica
 * @returns {{ tom: 'poucos' | 'boa' | 'media' | 'baixa', texto: string }}
 */
export function leituraDaTaxa(metrica) {
  if (metrica.sugeridas < SUGESTOES_PARA_DECIDIR || metrica.taxaAprovacaoSemEdicao === null) {
    return { tom: 'poucos', texto: T.leitura.poucos(SUGESTOES_PARA_DECIDIR) };
  }

  if (metrica.taxaAprovacaoSemEdicao >= TAXA_BOA) {
    return { tom: 'boa', texto: T.leitura.boa };
  }

  if (metrica.taxaAprovacaoSemEdicao < TAXA_BAIXA) {
    return { tom: 'baixa', texto: T.leitura.baixa };
  }

  return { tom: 'media', texto: T.leitura.media };
}

/**
 * O motivo de rejeição mais comum da ação, ou `null` sem rejeições.
 *
 * @param {Record<string, number> | undefined} motivos
 * @returns {{ valor: string, total: number, rotulo: string } | null}
 */
export function motivoMaisComum(motivos = {}) {
  const [primeiro] = Object.entries(motivos).sort(
    ([nomeA, totalA], [nomeB, totalB]) => totalB - totalA || nomeA.localeCompare(nomeB),
  );

  return primeiro
    ? { valor: primeiro[0], total: primeiro[1], rotulo: rotuloDoMotivo(primeiro[0]) }
    : null;
}
