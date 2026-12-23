/**
 * @file Regras puras do simulador de conversa (S1-G06): corpo do pedido dentro dos limites do back,
 * leitura do resultado de uma rodada e espera depois do 429.
 */

import { secoesDaFonte, TEXTOS_FONTE } from '../inbox/lib/fonte-da-resposta.js';
import { TEXTOS_SIMULADOR as T } from './simulador-textos.js';

/** Espelham `simulador/constants.js` do back. */
export const LIMITES_DO_SIMULADOR = Object.freeze({
  MENSAGENS: 20,
  TEXTO_DO_CLIENTE: 2000,
  TEXTO_DA_EMPRESA: 4096,
  ITENS: 50,
  NOME_DO_ITEM: 120,
  DESCRICAO_DO_ITEM: 500,
});

/** A tela só usa `shadow`, o modo em que o bot trabalha; o contrato do back aceita os dois. */
export const MODOS_DO_SIMULADOR = Object.freeze({ AUTOPILOT: 'autopilot', SHADOW: 'shadow' });

export const SITUACOES_DA_RODADA = Object.freeze({
  RESPONDEU: 'respondeu',
  RASCUNHO: 'rascunho',
  TRANSBORDO: 'transbordo',
  IGNORADA: 'ignorada',
});

/** Defesa para um 429 sem `Retry-After` legível. */
const ESPERA_PADRAO_S = 60;

/**
 * @typedef {{
 *   situacao: string,
 *   textoDoBot: string | null,
 *   textoRetido: string | null,
 *   motivo: string | null,
 *   motivoSemIA: string | null,
 *   anotariaDados: boolean,
 *   leadQuente: boolean,
 *   tags: string[],
 *   fonte: object | null,
 *   ferramentas: { nome: string, situacao: string }[],
 *   partes: string[] | null,
 *   citando: string | null,
 *   aindaEstaAi: { depoisDeMinutos: number, texto: string } | null,
 * }} RodadaLida
 * @typedef {{ id: number, texto: string, rodada: RodadaLida | null }} Turno  uma mensagem do
 *   cliente e o que o bot fez com ela (`null` enquanto responde)
 */

/** @param {unknown} valor */
const textoOuNulo = (valor) => (typeof valor === 'string' && valor.trim() ? valor : null);

/**
 * As partes da resposta dividida (2 ou mais textos), ou `null` quando sai inteira.
 *
 * @param {{ partes?: unknown } | null | undefined} envio
 * @returns {string[] | null}
 */
function partesDoEnvio(envio) {
  const partes = Array.isArray(envio?.partes) ? envio.partes.filter(textoOuNulo) : [];

  return partes.length > 1 ? partes : null;
}

/**
 * @param {{ depoisDeMinutos?: unknown, texto?: unknown } | null | undefined} aviso
 * @returns {{ depoisDeMinutos: number, texto: string } | null}
 */
function aindaEstaAiDaRodada(aviso) {
  const texto = textoOuNulo(aviso?.texto);

  return texto && Number.isInteger(aviso?.depoisDeMinutos)
    ? { depoisDeMinutos: /** @type {number} */ (aviso.depoisDeMinutos), texto }
    : null;
}

/**
 * `textoDoBot` é o que chegaria ao cliente (ou o rascunho); `textoRetido`, o que o modelo escreveu
 * num transbordo e o cliente não receberia.
 *
 * @param {import('../api/simulador.api.js').RodadaSimulada} resposta
 * @returns {RodadaLida}
 */
export function lerRodada(resposta) {
  const partes = partesDoEnvio(resposta?.envioSimulado);
  // Dividida (S2-G09): o texto do bot é a resposta inteira; as partes vão para os balões.
  const enviado = partes ? partes.join('\n\n') : (resposta?.envioSimulado?.texto ?? null);
  const escrito = resposta?.resposta ?? null;
  const dados = resposta?.vendas?.dados;
  const lida = {
    motivo: resposta?.motivo ?? null,
    motivoSemIA: resposta?.motivoSemIA ?? null,
    textoRetido: null,
    anotariaDados:
      Object.keys(dados?.gravaria ?? {}).length > 0 || (dados?.paraRevisar?.length ?? 0) > 0,
    leadQuente: Boolean(resposta?.vendas?.leadQuente),
    tags: resposta?.vendas?.tags?.aplicaria ?? [],
    // "Por que o bot respondeu isso" (S2-AJ06): resumo de fontes da rodada simulada (não gravada).
    fonte: resposta?.fonte ?? null,
    ferramentas: resposta?.ferramentas ?? [],
    // Comportamento do bot (S2-G09): o que seria citado e o "ainda está aí?" que sairia depois.
    partes,
    citando: textoOuNulo(resposta?.envioSimulado?.citando),
    aindaEstaAi: aindaEstaAiDaRodada(resposta?.aindaEstaAi),
  };

  if (!resposta?.decisao) {
    return { ...lida, situacao: SITUACOES_DA_RODADA.IGNORADA, textoDoBot: null };
  }

  if (resposta.decisao === 'transbordar') {
    return {
      ...lida,
      situacao: SITUACOES_DA_RODADA.TRANSBORDO,
      textoDoBot: enviado,
      textoRetido: enviado ? null : escrito,
    };
  }

  if (resposta.entrega === 'rascunho') {
    return { ...lida, situacao: SITUACOES_DA_RODADA.RASCUNHO, textoDoBot: escrito };
  }

  return { ...lida, situacao: SITUACOES_DA_RODADA.RESPONDEU, textoDoBot: enviado ?? escrito };
}

/**
 * Conversa como o back espera: as últimas 20, terminando na mensagem nova do cliente. O rascunho
 * do modo sombra entra como se tivesse sido aprovado.
 *
 * @param {Turno[]} turnos  os já respondidos
 * @param {string} texto  a mensagem nova do cliente
 */
export function historicoDoTeste(turnos, texto) {
  const anteriores = turnos.flatMap((turno) => {
    const mensagens = [{ direcao: 'entrada', texto: turno.texto }];
    const doBot = turno.rodada?.textoDoBot?.trim();

    if (doBot) {
      mensagens.push({
        direcao: 'saida',
        texto: doBot.slice(0, LIMITES_DO_SIMULADOR.TEXTO_DA_EMPRESA),
      });
    }

    return mensagens;
  });

  return [...anteriores, { direcao: 'entrada', texto }].slice(-LIMITES_DO_SIMULADOR.MENSAGENS);
}

/**
 * Voltar a um turno (S2-AJ06): a conversa fica só com os turnos ANTES do escolhido e a mensagem
 * dele volta ao campo para ser mudada ou reenviada. Não chama o servidor nem grava nada.
 *
 * @param {Turno[]} turnos
 * @param {number} indice  posição do turno a refazer
 * @returns {{ turnos: Turno[], texto: string }}
 */
export function voltarAoTurno(turnos, indice) {
  const alvo = turnos[indice];

  if (!alvo) {
    return { turnos, texto: '' };
  }

  return { turnos: turnos.slice(0, indice), texto: alvo.texto };
}

/**
 * Uma linha com o que o bot usou nesta resposta (S2-AJ06): as seções da fonte pelo título, a rotina
 * com o nome. `null` quando a rodada não usou nenhuma seção (aí não há linha).
 *
 * @param {object | null | undefined} fonte  `fonte` da rodada simulada
 * @returns {string | null}
 */
export function linhaDaFonte(fonte) {
  const secoes = secoesDaFonte(fonte);

  if (secoes.length === 0) {
    return null;
  }

  const nomes = secoes.map((secao) =>
    secao.chave === 'rotina' ? `${TEXTOS_FONTE.rotina}: ${secao.itens[0].titulo}` : secao.titulo,
  );

  return T.usou(nomes.join(' · '));
}

/**
 * O que as ferramentas pedidas na rodada diriam ao dono: nada é executado no teste.
 *
 * @param {{ nome: string, situacao?: string, codigo?: string | null }[] | null | undefined} ferramentas
 * @param {{ nome: string, titulo?: string }[]} [titulos] o catálogo de ações, para não mostrar o código
 * @returns {string[]}
 */
export function linhasDasFerramentas(ferramentas, titulos = []) {
  return (ferramentas ?? []).map((ferramenta) =>
    T.ferramentaPedida(
      titulos.find((item) => item.nome === ferramenta.nome)?.titulo ?? ferramenta.nome,
      ferramenta.situacao,
      ferramenta.codigo,
    ),
  );
}

/**
 * Só os campos que o back aceita (ele recusa os demais), com os textos cortados no limite dele.
 *
 * @param {import('../../crm/lib/catalogo.js').ItemDoCatalogo[]} [itens]
 */
export function catalogoDoTeste(itens = []) {
  return itens.slice(0, LIMITES_DO_SIMULADOR.ITENS).map((item) => ({
    nome: item.nome.slice(0, LIMITES_DO_SIMULADOR.NOME_DO_ITEM),
    descricao: item.descricao?.slice(0, LIMITES_DO_SIMULADOR.DESCRICAO_DO_ITEM) ?? null,
    preco: item.preco
      ? { centavos: item.preco.centavos, aPartirDe: Boolean(item.preco.aPartirDe) }
      : null,
  }));
}

/**
 * @param {{ turnos: Turno[], texto: string, modoIa: string,
 *   itens?: import('../../crm/lib/catalogo.js').ItemDoCatalogo[] }} teste
 */
export function corpoDaSimulacao({ turnos, texto, modoIa, itens }) {
  const catalogo = catalogoDoTeste(itens);

  return {
    historico: historicoDoTeste(turnos, texto),
    modoIa,
    ...(catalogo.length > 0 ? { catalogo } : {}),
  };
}

/**
 * Segundos de espera pedidos pelo 429; `null` para outro erro. Sem o teto de 15 minutos do login:
 * o limite diário do simulador pede horas.
 *
 * @param {{ status?: number | null, code?: string, retryAfter?: unknown } | null | undefined} erro
 */
export function esperaDoSimulador(erro) {
  if (erro?.status !== 429 && erro?.code !== 'RATE_LIMITED') {
    return null;
  }

  const segundos = Number(erro.retryAfter);

  return Number.isFinite(segundos) && segundos > 0 ? Math.ceil(segundos) : ESPERA_PADRAO_S;
}

/** "45 s", "3 min" ou "5 h", arredondado para cima. @param {number} segundos */
export function textoDaEspera(segundos) {
  if (segundos < 60) {
    return `${segundos} s`;
  }

  return segundos < 3600 ? `${Math.ceil(segundos / 60)} min` : `${Math.ceil(segundos / 3600)} h`;
}
