/**
 * @file Regras puras da aba Etapas do editor de funil: zona móvel e zona final fixa (ganho e
 * perdido), ordem completa para o `PUT /ordem`, valores e corpo de criar/editar etapa, quando dá
 * para desativar e o corpo e o resultado de "Mover negócios para…".
 */
import { corValida } from '../../../lib/contraste.js';
import { CATEGORIAS_STATUS } from '../constants.js';
import { staleDaysParaEnvio } from './inatividade.js';
import { moverPara } from './ordem.js';
import { lerProbabilidade, probabilidadeFixa, validarProbabilidade } from './probabilidade.js';

/**
 * @typedef {import('./listas.js').OpcaoConfigurada & {
 *   staleDays?: number | null,
 *   textoPublico?: string | null,
 *   usosForaDoQuadro?: number,
 * }} Etapa
 *
 * @typedef {{
 *   label: string, color: string, probabilidade: string, dias: string, textoPublico: string,
 * }} ValoresEtapa
 */

/** O back recusa acima disto (S3-D05). */
export const LIMITE_TEXTO_PUBLICO = 500;

export const MENSAGENS_ETAPA = Object.freeze({
  NOME: 'Informe o nome da etapa',
  COR: 'Use uma cor no formato #RRGGBB',
  PROBABILIDADE_VAZIA: 'Informe a probabilidade de 0 a 100',
});

/** Ganho e perdido ficam no fim do funil: não arrastam nem recebem outra etapa depois. */
export const ehEtapaFinal = (etapa) => probabilidadeFixa(etapa.category) !== null;

/**
 * Zona móvel (abertas, ativas ou não) e zona final (ganho e perdido), cada uma na ordem do funil.
 *
 * @param {Etapa[]} status
 */
export function separarZonas(status) {
  return {
    moveis: status.filter((etapa) => !ehEtapaFinal(etapa)),
    finais: status.filter(ehEtapaFinal),
  };
}

/**
 * Todos os ids na ordem que o back espera: a zona móvel, depois a final.
 *
 * @param {Etapa[]} moveis
 * @param {Etapa[]} finais
 */
const idsCompletos = (moveis, finais) => [...moveis, ...finais].map((etapa) => etapa.id);

/**
 * Ordem completa depois de mover uma etapa aberta de `de` para `para` (índices da zona móvel).
 * `null` = nada a enviar (mesma posição, fora da zona ou etapa final).
 *
 * @param {Etapa[]} status
 * @param {number} de
 * @param {number} para
 * @returns {string[] | null}
 */
export function ordemAposMover(status, de, para) {
  const { moveis, finais } = separarZonas(status);

  if (de < 0 || de >= moveis.length || para < 0 || para >= moveis.length || de === para) {
    return null;
  }

  return idsCompletos(moverPara(moveis, de, para), finais);
}

/**
 * Ordem completa com a etapa nova na zona móvel, logo depois do índice `depoisDe` (`-1` = no
 * começo). Depois do último aberto, ou índice fora da faixa, ela fica no fim da zona móvel — nunca
 * depois de ganho ou perdido.
 *
 * @param {Etapa[]} status
 * @param {string} novoId
 * @param {number} depoisDe
 * @returns {string[]}
 */
export function ordemComEtapaNova(status, novoId, depoisDe) {
  const { moveis, finais } = separarZonas(status);
  const ids = moveis.map((etapa) => etapa.id);
  const posicao = Math.min(Math.max(depoisDe + 1, 0), ids.length);

  ids.splice(posicao, 0, novoId);

  return [...ids, ...finais.map((etapa) => etapa.id)];
}

/**
 * @param {Etapa | null | undefined} etapa ausente = criando
 * @returns {ValoresEtapa}
 */
export function valoresDaEtapa(etapa) {
  const fixa = etapa ? probabilidadeFixa(etapa.category) : null;
  const probabilidade = fixa ?? etapa?.probabilidadePadrao;

  return {
    label: etapa?.label ?? '',
    color: etapa?.color ?? '',
    probabilidade: typeof probabilidade === 'number' ? String(probabilidade) : '',
    dias: typeof etapa?.staleDays === 'number' ? String(etapa.staleDays) : '',
    textoPublico: etapa?.textoPublico ?? '',
  };
}

/**
 * Erros de UX (o back valida de novo). Probabilidade só vale em etapa aberta; dias, só com a flag.
 * Editando, a probabilidade não pode ficar vazia; criando, vazio usa a sugestão do sistema.
 *
 * @param {ValoresEtapa} valores
 * @param {{ etapa?: Etapa | null, comDias?: boolean }} [opcoes]
 */
export function validarEtapa(valores, { etapa = null, comDias = false } = {}) {
  const erros = {};
  const categoria = etapa?.category ?? CATEGORIAS_STATUS.ABERTO;
  const aberta = probabilidadeFixa(categoria) === null;

  if (!valores.label.trim()) {
    erros.label = MENSAGENS_ETAPA.NOME;
  }

  if (valores.color && !corValida(valores.color)) {
    erros.color = MENSAGENS_ETAPA.COR;
  }

  if (aberta) {
    const texto = valores.probabilidade.trim();
    const erro =
      texto === '' && etapa ? MENSAGENS_ETAPA.PROBABILIDADE_VAZIA : validarProbabilidade(texto);

    if (erro) {
      erros.probabilidadePadrao = erro;
    }
  }

  if (comDias && aberta) {
    const resultado = staleDaysParaEnvio(valores.dias, null);

    if (resultado && 'erro' in resultado) {
      erros.staleDays = resultado.erro;
    }
  }

  return erros;
}

/**
 * Corpo do POST de etapa nova (sempre aberta: ganho e perdido já existem no funil). Probabilidade e
 * dias vazios não vão.
 *
 * @param {ValoresEtapa} valores
 * @param {{ comDias?: boolean }} [opcoes]
 */
export function corpoDaEtapaNova(valores, { comDias = false } = {}) {
  const probabilidade = lerProbabilidade(valores.probabilidade);
  const dias = comDias ? staleDaysParaEnvio(valores.dias, null) : null;

  return {
    label: valores.label.trim(),
    category: CATEGORIAS_STATUS.ABERTO,
    ...(valores.color && { color: valores.color.toLowerCase() }),
    ...(typeof probabilidade === 'number' && { probabilidadePadrao: probabilidade }),
    ...(dias && 'valor' in dias && dias.valor !== null && { staleDays: dias.valor }),
  };
}

/**
 * PUT parcial: só o que mudou. Ganho e perdido nunca mandam probabilidade, dias nem texto para o
 * cliente. Texto apagado vai como `null`. `null` no retorno = nada a gravar.
 *
 * @param {ValoresEtapa} valores
 * @param {Etapa} etapa
 * @param {{ comDias?: boolean }} [opcoes]
 */
export function corpoDaEdicao(valores, etapa, { comDias = false } = {}) {
  const aberta = !ehEtapaFinal(etapa);
  const label = valores.label.trim();
  const color = valores.color ? valores.color.toLowerCase() : null;
  const probabilidade = aberta ? lerProbabilidade(valores.probabilidade) : null;
  const dias = comDias && aberta ? staleDaysParaEnvio(valores.dias, etapa.staleDays ?? null) : null;

  const textoPublico = (valores.textoPublico ?? etapa.textoPublico ?? '').trim();

  const mudancas = {
    ...(aberta &&
      textoPublico !== (etapa.textoPublico ?? '') && {
        textoPublico: textoPublico || null,
      }),
    ...(label !== etapa.label && { label }),
    ...(color !== (etapa.color?.toLowerCase() ?? null) && { color }),
    ...(typeof probabilidade === 'number' &&
      probabilidade !== etapa.probabilidadePadrao && { probabilidadePadrao: probabilidade }),
    ...(dias && 'valor' in dias && { staleDays: dias.valor }),
  };

  return Object.keys(mudancas).length > 0 ? mudancas : null;
}

/**
 * Se há algo digitado que se perderia ao fechar a edição. Valor recusado também conta: some do mesmo
 * jeito. Espaço sobrando não conta.
 *
 * @param {ValoresEtapa} valores
 * @param {Etapa} etapa
 * @param {{ comDias?: boolean }} [opcoes]
 */
export function edicaoMudou(valores, etapa, { comDias = false } = {}) {
  const salvos = valoresDaEtapa(etapa);

  if (Object.keys(salvos).every((campo) => valores[campo] === salvos[campo])) {
    return false;
  }

  return (
    corpoDaEdicao(valores, etapa, { comDias }) !== null ||
    Object.keys(validarEtapa(valores, { etapa, comDias })).length > 0
  );
}

/**
 * Renomear em linha: `null` = vazio ou igual (não envia); o nome vazio volta ao anterior.
 *
 * @param {string} texto
 * @param {Etapa} etapa
 */
export function corpoDoRenomear(texto, etapa) {
  const label = texto.trim();

  return label && label !== etapa.label ? { label } : null;
}

/** Ganho e perdido não se desativam: o funil precisa de uma etapa de cada. */
export const podeDesativarEtapa = (etapa) => !ehEtapaFinal(etapa);

/**
 * O que fazer ao desativar: sem uso, desativa direto; em uso, passa pelo diálogo que move os negócios.
 *
 * @param {Etapa} etapa
 * @returns {'desativar' | 'mover'}
 */
export const acaoAoDesativar = (etapa) => ((etapa.usos ?? 0) > 0 ? 'mover' : 'desativar');

/** Só desativa de vez quando nenhum negócio ativo depende da etapa. */
export const podeConcluirDesativacao = (etapa) => (etapa.usos ?? 0) <= 0;

const plural = (n, singular, pluralTexto) =>
  `${n.toLocaleString('pt-BR')} ${n === 1 ? singular : pluralTexto}`;

/**
 * Mensagem do diálogo de etapa em uso: o número de `usos` e, se houver, o aviso dos arquivados e da
 * lixeira (`usosForaDoQuadro`), que não entram na contagem.
 *
 * @param {Etapa} etapa
 * @returns {{ usos: string, foraDoQuadro: string | null }}
 */
export function textosDeUso(etapa) {
  const usos = etapa.usos ?? 0;
  const fora = etapa.usosForaDoQuadro ?? 0;

  return {
    usos:
      usos > 0
        ? `"${etapa.label}" tem ${plural(usos, 'negócio', 'negócios')} no quadro. Mova para outra etapa antes de desativar.`
        : `Nenhum negócio ativo depende de "${etapa.label}". Já dá para desativar.`,
    foraDoQuadro:
      fora > 0
        ? `${plural(fora, 'negócio arquivado ou na lixeira ainda depende', 'negócios arquivados ou na lixeira ainda dependem')} desta etapa; eles não são movidos e voltam a ela se forem restaurados.`
        : null,
  };
}

/**
 * Etapas do mesmo funil para onde mover: ativas e diferentes da origem.
 *
 * @param {Etapa[]} status
 * @param {string} origemId
 * @returns {{ valor: string, rotulo: string, category: string }[]}
 */
export function destinosDoMover(status, origemId) {
  return status
    .filter((etapa) => etapa.ativo && etapa.id !== origemId)
    .map((etapa) => ({ valor: etapa.id, rotulo: etapa.label, category: etapa.category }));
}

export const destinoPedeMotivo = (destino) => destino?.category === CATEGORIAS_STATUS.PERDIDO;

/**
 * Corpo do `POST …/mover-negocios`. Destino perdido exige o motivo (`campos.motivoPerda`).
 *
 * @param {{ destinoId: string, motivoPerda?: string }} entrada
 * @param {{ category: string } | undefined} destino
 * @returns {{ corpo: { destinoOpcaoId: string, campos?: { motivoPerda: string } } } | { erro: string }}
 */
export function corpoDoMoverNegocios({ destinoId, motivoPerda = '' }, destino) {
  if (!destinoId || !destino) {
    return { erro: 'Escolha a etapa de destino' };
  }

  if (destinoPedeMotivo(destino)) {
    if (!motivoPerda) {
      return { erro: 'Escolha o motivo da perda' };
    }

    return { corpo: { destinoOpcaoId: destinoId, campos: { motivoPerda } } };
  }

  return { corpo: { destinoOpcaoId: destinoId } };
}

/**
 * Resumo da resposta do mover em lote.
 *
 * @param {{ movidos?: number, ignorados?: number, falhas?: { oportunidadeId: string, motivo: string }[] }} resposta
 * @returns {{ movidos: string, ignorados: string | null, falhas: { oportunidadeId: string, motivo: string }[] }}
 */
export function resumoDoMover(resposta) {
  const movidos = resposta?.movidos ?? 0;
  const ignorados = resposta?.ignorados ?? 0;
  const falhas = resposta?.falhas ?? [];

  return {
    movidos:
      movidos > 0
        ? `${plural(movidos, 'negócio movido', 'negócios movidos')}.`
        : 'Nenhum negócio foi movido.',
    ignorados:
      ignorados > 0
        ? `${plural(ignorados, 'negócio ignorado', 'negócios ignorados')} (já estavam fora da etapa).`
        : null,
    falhas,
  };
}
