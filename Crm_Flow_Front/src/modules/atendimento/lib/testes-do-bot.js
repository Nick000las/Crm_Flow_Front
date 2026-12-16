/**
 * @file Regras puras dos testes do bot (S2-A16): rascunho e validação do caso (os mesmos limites do
 * back, que valida de novo), corpo da API, resumo do que se espera, estimativa de custo, andamento
 * da execução e a decisão de publicar. Sem rede e sem React.
 */
import { TEXTOS_TESTES as T } from './testes-do-bot-textos.js';

/** Mesmos limites do back (`testes-do-bot/constants.js`). */
export const LIMITES_DOS_TESTES = Object.freeze({
  casos: 100,
  turnos: 20,
  tituloMinimo: 3,
  titulo: 80,
  textoDoCliente: 2000,
  textoDoBot: 4096,
  frases: 10,
  tamanhoDaFrase: 200,
  observacao: 300,
  /** Avaliação 👍/👎 (S2-A17): mesmos limites do back. */
  comentarioDaAvaliacao: 200,
  trechoDaResposta: 500,
});

/** Mesmos 20 turnos do caso no back (`LIMITES_DOS_TESTES.TURNOS_POR_CASO`). */
const TURNOS_POR_CASO = 20;
const FIM_DOS_CARACTERES_DE_CONTROLE = 32;
const CODIGO_DO_DELETE = 127;
const CARACTERES_DE_QUEBRA = new Set(['\n', '\r', '\t']);

export const DIRECOES = Object.freeze({ ENTRADA: 'entrada', SAIDA: 'saida' });
export const TRANSBORDO = Object.freeze({ INDIFERENTE: 'indiferente', SIM: 'sim', NAO: 'nao' });

/** Códigos que o back põe em `details.codigo` nos 409. */
export const CODIGOS = Object.freeze({
  LIMITE_DE_CASOS: 'LIMITE_DE_CASOS',
  EXECUCAO_EM_ANDAMENTO: 'EXECUCAO_EM_ANDAMENTO',
  CONFIRMACAO_NECESSARIA: 'CONFIRMACAO_NECESSARIA',
  /** S2-AJ11: caso reprovado barra publicar de vez. */
  CASOS_REPROVADOS: 'CASOS_REPROVADOS',
  EXECUCAO_DESATUALIZADA: 'EXECUCAO_DESATUALIZADA',
  EXECUCAO_INCOMPLETA: 'EXECUCAO_INCOMPLETA',
  CONFERENCIA_BLOQUEIA: 'CONFERENCIA_BLOQUEIA',
  AVISOS_NAO_CONFIRMADOS: 'AVISOS_NAO_CONFIRMADOS',
});

/** Abaixo de 1 centavo, mostra 4 casas para o custo não aparecer como R$ 0,00. */
const MENOR_VALOR_EM_DUAS_CASAS = 0.01;
const MS_POR_MINUTO = 60_000;

/** A execução usada para publicar vale por 30 minutos (igual ao back). */
export const VALIDADE_DA_EXECUCAO_MS = 30 * MS_POR_MINUTO;

/** @returns {{ direcao: string, texto: string }} */
export const mensagemVazia = () => ({ direcao: DIRECOES.ENTRADA, texto: '' });

/** Rascunho de um caso novo. */
export function rascunhoVazio() {
  return {
    titulo: '',
    mensagens: [mensagemVazia()],
    contem: '',
    naoContem: '',
    ferramentasDeve: [],
    ferramentasNaoDeve: [],
    transbordar: TRANSBORDO.INDIFERENTE,
    ativo: true,
  };
}

/** @param {boolean | null | undefined} valor */
function transbordoDoCaso(valor) {
  if (valor === true) {
    return TRANSBORDO.SIM;
  }

  return valor === false ? TRANSBORDO.NAO : TRANSBORDO.INDIFERENTE;
}

/**
 * Rascunho de edição a partir do caso da API (frases viram uma por linha).
 *
 * @param {import('../api/testes-do-bot.api.js').CasoDeTeste} caso
 */
export function rascunhoDoCaso(caso) {
  return {
    titulo: caso.titulo,
    mensagens: caso.mensagens.map((mensagem) => ({ ...mensagem })),
    contem: (caso.esperado.contem ?? []).join('\n'),
    naoContem: (caso.esperado.naoContem ?? []).join('\n'),
    ferramentasDeve: [...(caso.esperado.ferramentasDeve ?? [])],
    ferramentasNaoDeve: [...(caso.esperado.ferramentasNaoDeve ?? [])],
    transbordar: transbordoDoCaso(caso.esperado.transbordar),
    ativo: caso.ativo,
  };
}

/** Uma frase por linha, sem linhas vazias. @param {string} texto */
export function frasesDoTexto(texto) {
  return String(texto ?? '')
    .split('\n')
    .map((linha) => linha.trim())
    .filter(Boolean);
}

/** @param {string} valor */
function transbordoParaCorpo(valor) {
  if (valor === TRANSBORDO.SIM) {
    return true;
  }

  return valor === TRANSBORDO.NAO ? false : null;
}

/** O corpo do POST/PUT a partir do rascunho (sem a versão). */
export function corpoDoCaso(rascunho) {
  return {
    titulo: rascunho.titulo.trim(),
    mensagens: rascunho.mensagens.map((mensagem) => ({
      direcao: mensagem.direcao,
      texto: mensagem.texto.trim(),
    })),
    esperado: {
      contem: frasesDoTexto(rascunho.contem),
      naoContem: frasesDoTexto(rascunho.naoContem),
      ferramentasDeve: [...rascunho.ferramentasDeve],
      ferramentasNaoDeve: [...rascunho.ferramentasNaoDeve],
      transbordar: transbordoParaCorpo(rascunho.transbordar),
    },
    ativo: rascunho.ativo,
  };
}

/** @param {ReturnType<typeof corpoDoCaso>['esperado']} esperado */
function temCriterio(esperado) {
  return (
    esperado.contem.length +
      esperado.naoContem.length +
      esperado.ferramentasDeve.length +
      esperado.ferramentasNaoDeve.length >
      0 || esperado.transbordar !== null
  );
}

/** @param {{ direcao: string, texto: string }} mensagem */
function erroDaMensagem(mensagem) {
  const texto = mensagem.texto.trim();
  const maximo =
    mensagem.direcao === DIRECOES.ENTRADA
      ? LIMITES_DOS_TESTES.textoDoCliente
      : LIMITES_DOS_TESTES.textoDoBot;

  if (!texto) {
    return T.erroMensagemVazia;
  }

  return texto.length > maximo ? T.erroMensagemLonga(maximo) : null;
}

/** @param {string[]} frases */
function erroDasFrases(frases) {
  if (frases.length > LIMITES_DOS_TESTES.frases) {
    return T.erroFrases(LIMITES_DOS_TESTES.frases);
  }

  return frases.some((frase) => frase.length > LIMITES_DOS_TESTES.tamanhoDaFrase)
    ? T.erroFraseLonga(LIMITES_DOS_TESTES.tamanhoDaFrase)
    : null;
}

/**
 * Erros do rascunho por campo, antes do envio (o back valida de novo). `mensagens` é um mapa
 * índice → texto; vazio = sem erro.
 *
 * @param {ReturnType<typeof rascunhoVazio>} rascunho
 * @returns {{ titulo?: string, mensagens?: Record<number, string>, conversa?: string, contem?: string,
 *   naoContem?: string, esperado?: string }}
 */
export function errosDoCaso(rascunho) {
  const erros = {};
  const titulo = rascunho.titulo.trim();
  const corpo = corpoDoCaso(rascunho);

  if (titulo.length < LIMITES_DOS_TESTES.tituloMinimo) {
    erros.titulo = T.erroSemTitulo(LIMITES_DOS_TESTES.tituloMinimo);
  } else if (titulo.length > LIMITES_DOS_TESTES.titulo) {
    erros.titulo = T.erroTituloLongo(LIMITES_DOS_TESTES.titulo);
  }

  const mensagens = {};

  rascunho.mensagens.forEach((mensagem, indice) => {
    const erro = erroDaMensagem(mensagem);

    if (erro) {
      mensagens[indice] = erro;
    }
  });

  if (Object.keys(mensagens).length > 0) {
    erros.mensagens = mensagens;
  }

  if (rascunho.mensagens.length === 0) {
    erros.conversa = T.erroSemMensagem;
  } else if (rascunho.mensagens.at(-1).direcao !== DIRECOES.ENTRADA) {
    erros.conversa = T.erroUltimaDoCliente;
  }

  const erroContem = erroDasFrases(corpo.esperado.contem);
  const erroNaoContem = erroDasFrases(corpo.esperado.naoContem);

  if (erroContem) {
    erros.contem = erroContem;
  }

  if (erroNaoContem) {
    erros.naoContem = erroNaoContem;
  }

  if (!temCriterio(corpo.esperado)) {
    erros.esperado = T.erroSemCriterio;
  }

  return erros;
}

/** @param {ReturnType<typeof errosDoCaso>} erros */
export const temErros = (erros) => Object.keys(erros).length > 0;

/** Mais um turno cabe? @param {unknown[]} mensagens */
export const podeAdicionarMensagem = (mensagens) => mensagens.length < LIMITES_DOS_TESTES.turnos;

/**
 * As linhas do que o caso espera, para a lista.
 *
 * @param {import('../api/testes-do-bot.api.js').EsperadoDoCaso} esperado
 * @returns {string[]}
 */
export function resumoDoEsperado(esperado) {
  const R = T.resumoDoEsperado;
  const linhas = [];

  if (esperado.contem?.length) {
    linhas.push(R.contem(esperado.contem));
  }

  if (esperado.naoContem?.length) {
    linhas.push(R.naoContem(esperado.naoContem));
  }

  if (esperado.ferramentasDeve?.length) {
    linhas.push(R.ferramentasDeve(esperado.ferramentasDeve));
  }

  if (esperado.ferramentasNaoDeve?.length) {
    linhas.push(R.ferramentasNaoDeve(esperado.ferramentasNaoDeve));
  }

  if (esperado.transbordar === true) {
    linhas.push(R.transbordarSim);
  } else if (esperado.transbordar === false) {
    linhas.push(R.transbordarNao);
  }

  return linhas;
}

/** O primeiro texto do cliente do caso (para a lista). @param {{ direcao: string, texto: string }[]} mensagens */
export function perguntaDoCaso(mensagens) {
  return mensagens.findLast((mensagem) => mensagem.direcao === DIRECOES.ENTRADA)?.texto ?? '';
}

/** Centavos em reais, com vírgula. @param {number} centavos */
export function formatarCentavos(centavos) {
  const reais = centavos / 100;
  const casas = reais < MENOR_VALOR_EM_DUAS_CASAS ? 4 : 2;

  return `R$ ${reais.toFixed(casas).replace('.', ',')}`;
}

/**
 * O aviso do que vai ser gasto, ou `null` sem casos ativos.
 *
 * @param {import('../api/testes-do-bot.api.js').EstimativaDosTestes | undefined} estimativa
 * @returns {{ casos: string, custo: string, limite: string } | null}
 */
export function avisoDeCusto(estimativa) {
  if (!estimativa || estimativa.casosAtivos === 0) {
    return null;
  }

  const faixa = estimativa.custoEstimadoCentavos;

  return {
    casos: T.estimativa(
      estimativa.casosAtivos,
      estimativa.chamadasMinimas,
      estimativa.chamadasMaximas,
    ),
    custo: faixa
      ? T.custo(formatarCentavos(faixa.minimo), formatarCentavos(faixa.maximo))
      : T.custoDesconhecido,
    limite: T.limiteDiario(estimativa.execucoesPorDia),
  };
}

/** @param {{ situacao: string } | null | undefined} execucao */
export const execucaoEmAndamento = (execucao) => execucao?.situacao === 'executando';

/**
 * O que a tela faz com a execução: andamento, resultado ou parada.
 *
 * @param {import('../api/testes-do-bot.api.js').ExecucaoDeTeste | null | undefined} execucao
 * @returns {'nenhuma' | 'rodando' | 'concluida' | 'interrompida'}
 */
export function estadoDaExecucao(execucao) {
  if (!execucao) {
    return 'nenhuma';
  }

  if (execucao.situacao === 'executando') {
    return 'rodando';
  }

  return execucao.situacao === 'interrompida' ? 'interrompida' : 'concluida';
}

/**
 * Separa os casos reprovados dos aprovados, reprovados primeiro (o que pede atenção).
 *
 * @param {import('../api/testes-do-bot.api.js').ResultadoDoCaso[] | undefined} resultados
 */
export function ordenarResultados(resultados) {
  const lista = [...(resultados ?? [])];

  return [...lista.filter((item) => !item.aprovado), ...lista.filter((item) => item.aprovado)];
}

/**
 * A decisão do passo final de publicar, a partir da execução de publicação concluída.
 *
 * - concluída sem reprovado: publica;
 * - concluída com reprovado (de ouro ou do dono): NÃO publica, nem confirmando (S2-AJ11); o dono
 *   corrige e roda de novo;
 * - interrompida ou ainda rodando: não publica.
 *
 * @param {import('../api/testes-do-bot.api.js').ExecucaoDeTeste | null | undefined} execucao
 * @returns {{ podePublicar: boolean, motivo: 'reprovados' | 'nenhuma' | 'rodando' | 'interrompida' | null }}
 */
export function decisaoDePublicar(execucao) {
  const estado = estadoDaExecucao(execucao);

  if (estado !== 'concluida') {
    return { podePublicar: false, motivo: estado };
  }

  return execucao.reprovados > 0
    ? { podePublicar: false, motivo: 'reprovados' }
    : { podePublicar: true, motivo: null };
}

/**
 * Os casos que barram publicar ou ligar o bot, com o motivo de cada falha (o mesmo formato do 409
 * do back): os de ouro primeiro. `apenasOuro` deixa só os de ouro (a trava de ligar).
 *
 * @param {import('../api/testes-do-bot.api.js').ResultadoDoCaso[] | null | undefined} resultados
 * @param {{ apenasOuro?: boolean }} [opcoes]
 * @returns {{ casoId: string | null, titulo: string | null, ouro: boolean, motivos: string[] }[]}
 */
export function casosQueBloqueiam(resultados, { apenasOuro = false } = {}) {
  const reprovados = (resultados ?? [])
    .filter((item) => item.aprovado !== true && (!apenasOuro || item.ouro === true))
    .map((item) => ({
      casoId: item.casoId ?? null,
      titulo: item.titulo ?? null,
      ouro: item.ouro === true,
      motivos: (item.falhas ?? []).map((falha) => falha.motivo).filter(Boolean),
    }));

  return [...reprovados.filter((item) => item.ouro), ...reprovados.filter((item) => !item.ouro)];
}

/**
 * Os casos que barram, lidos do 409 do back (`CASOS_REPROVADOS` ou `BOT_NAO_PODE_LIGAR`); `[]` em
 * outro erro.
 *
 * @param {unknown} erro
 * @returns {{ casoId: string | null, titulo: string | null, ouro: boolean, motivos: string[] }[]}
 */
export function casosQueBloqueiamDoErro(erro) {
  const details = /** @type {{ details?: Record<string, unknown> }} */ (erro ?? {}).details ?? {};
  const lista = details.casosReprovados ?? details.casosDeOuroReprovados;

  return Array.isArray(lista)
    ? lista.map((item) => ({
        casoId: item?.casoId ?? null,
        titulo: item?.titulo ?? null,
        ouro: item?.ouro === true,
        motivos: Array.isArray(item?.motivos) ? item.motivos.filter(Boolean) : [],
      }))
    : [];
}

/**
 * A execução ainda vale para publicar (até 30 minutos depois de rodar)?
 *
 * @param {{ concluidaEm: string | null, iniciadaEm: string } | null | undefined} execucao
 * @param {number} [agora]
 */
export function execucaoValida(execucao, agora = Date.now()) {
  if (!execucao) {
    return false;
  }

  const quando = Date.parse(execucao.concluidaEm ?? execucao.iniciadaEm);

  return Number.isFinite(quando) && agora - quando <= VALIDADE_DA_EXECUCAO_MS;
}

/**
 * A mensagem para a pessoa a partir do erro da API dos testes (códigos do 409 e o 429), ou `null`
 * para o erro genérico (que a tela mostra no alerta padrão).
 *
 * @param {unknown} erro
 */
export function mensagemDoErroDosTestes(erro) {
  const { status, details } = /** @type {{ status?: number, details?: { codigo?: string } }} */ (
    erro ?? {}
  );

  if (status === 429) {
    return T.limiteDoDia;
  }

  switch (details?.codigo) {
    case CODIGOS.LIMITE_DE_CASOS:
      return T.limiteAtingido(LIMITES_DOS_TESTES.casos);
    case CODIGOS.EXECUCAO_EM_ANDAMENTO:
      return T.emAndamento;
    case CODIGOS.EXECUCAO_DESATUALIZADA:
      return T.execucaoDesatualizada;
    case CODIGOS.EXECUCAO_INCOMPLETA:
      return T.execucaoIncompleta;
    case CODIGOS.CONFERENCIA_BLOQUEIA:
      return T.conferenciaBloqueia;
    case CODIGOS.AVISOS_NAO_CONFIRMADOS:
      return T.conferenciaAvisosNaoConfirmados;
    case CODIGOS.CASOS_REPROVADOS:
      return T.casosReprovadosBloqueiam;
    default:
      return null;
  }
}

/**
 * Erro de campo do caso vindo do back (409 de título e de versão).
 *
 * @param {unknown} erro
 * @returns {{ titulo?: string, geral?: string }}
 */
export function erroDoCasoDoServidor(erro) {
  const { status, fields } = /** @type {{ status?: number, fields?: Record<string, string[]> }} */ (
    erro ?? {}
  );

  if (status === 409 && fields?.versao) {
    return { geral: T.conflitoDeVersao };
  }

  if (status === 409 && fields?.titulo) {
    return { titulo: T.tituloRepetido };
  }

  const geral = mensagemDoErroDosTestes(erro);

  return geral ? { geral } : {};
}

/**
 * Data e hora curtas em pt-BR para o histórico ("12/12/2026 10:01").
 *
 * @param {string | null | undefined} iso
 */
export function quandoTexto(iso) {
  const data = new Date(iso ?? '');

  if (Number.isNaN(data.getTime())) {
    return '';
  }

  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(data);
}

/**
 * O comentário da avaliação, do mesmo jeito que o back sanea: quebras viram espaço, caracteres de
 * controle saem, espaços se juntam e corta em 200. `null` se sobrou vazio.
 *
 * @param {string | null | undefined} texto
 * @returns {string | null}
 */
export function sanearComentarioDaAvaliacao(texto) {
  const limpo = [...String(texto ?? '')]
    .map((caractere) => {
      if (CARACTERES_DE_QUEBRA.has(caractere)) {
        return ' ';
      }

      const codigo = caractere.codePointAt(0) ?? 0;

      return codigo < FIM_DOS_CARACTERES_DE_CONTROLE || codigo === CODIGO_DO_DELETE
        ? ''
        : caractere;
    })
    .join('')
    .trim()
    .replace(/ {2,}/g, ' ');

  return limpo ? [...limpo].slice(0, LIMITES_DOS_TESTES.comentarioDaAvaliacao).join('') : null;
}

/** O trecho da resposta guardado no back (até 500 caracteres). @param {string | null | undefined} texto */
function trechoDaResposta(texto) {
  return [...String(texto ?? '').trim()].slice(0, LIMITES_DOS_TESTES.trechoDaResposta).join('');
}

/**
 * O corpo do POST /avaliacoes. Origem `caso` leva a execução e a referência do caso; `simulador`
 * e `whatsapp` (o número de teste do dono, S2-A17) não levam nenhum dos dois.
 *
 *   origem: 'simulador' | 'caso' | 'whatsapp', avaliacao: 'boa' | 'ruim', comentario?: string | null,
 *   trechoDaResposta: string, casoReferencia?: string | null, execucaoId?: string | null,
 * }} dados
 */
export function corpoDaAvaliacao({
  origem,
  avaliacao,
  comentario,
  trechoDaResposta: texto,
  casoReferencia = null,
  execucaoId = null,
}) {
  const doCaso = origem === 'caso';

  return {
    origem,
    avaliacao,
    comentario: sanearComentarioDaAvaliacao(comentario),
    trechoDaResposta: trechoDaResposta(texto),
    casoReferencia: doCaso ? casoReferencia : null,
    execucaoId: doCaso ? execucaoId : null,
  };
}

/**
 * O histórico de uma conversa do Simulador até o turno `indice`, no formato de uma conversa de
 * caso: o cliente de cada turno, e a resposta do bot antes dos turnos anteriores. Termina sempre
 * com a fala do cliente (a que gerou a resposta avaliada).
 *
 * @param {{ texto: string, rodada?: { textoDoBot?: string | null } | null }[]} turnos
 * @param {number} indice
 * @returns {{ direcao: 'entrada' | 'saida', texto: string }[]}
 */
export function historicoDaConversa(turnos, indice) {
  const historico = [];

  turnos.slice(0, indice + 1).forEach((turno, posicao) => {
    historico.push({ direcao: DIRECOES.ENTRADA, texto: turno.texto });

    if (posicao < indice && turno.rodada?.textoDoBot) {
      historico.push({ direcao: DIRECOES.SAIDA, texto: turno.rodada.textoDoBot });
    }
  });

  return historico.slice(-TURNOS_POR_CASO);
}

/**
 * O rascunho do formulário de um caso a partir de uma resposta RUIM: a conversa até a fala do
 * cliente e, em "não pode conter", o trecho da resposta ruim (se ela voltar, o caso reprova). Só
 * preenche o formulário: quem salva é a pessoa.
 *
 * @param {{ historico: { direcao: string, texto: string }[], respostaRuim: string }} dados
 */
export function rascunhoDaRespostaRuim({ historico, respostaRuim }) {
  const rascunho = rascunhoVazio();
  const trecho = sanearComentarioDaAvaliacao(respostaRuim);

  return {
    ...rascunho,
    mensagens: historico.length > 0 ? historico.map((item) => ({ ...item })) : rascunho.mensagens,
    naoContem: trecho ?? '',
  };
}

/**
 * O rascunho de um caso a partir de um turno simulado (S2-AJ06, "Salvar como caso de teste"): a
 * conversa até a fala do cliente e um critério sugerido pelo que o bot fez (transbordou: espera
 * transbordo; respondeu: espera NÃO transbordar). O título vem da fala do cliente. Só preenche o
 * formulário: quem confere e salva é a pessoa.
 *
 * @param {{ historico: { direcao: string, texto: string }[], transbordou: boolean }} dados
 */
export function rascunhoDoTurnoSimulado({ historico, transbordou }) {
  const rascunho = rascunhoVazio();
  const fala = historico.at(-1)?.texto?.replace(/\s+/gu, ' ').trim() ?? '';
  const titulo = fala.slice(0, LIMITES_DOS_TESTES.titulo);

  return {
    ...rascunho,
    titulo: titulo.length >= LIMITES_DOS_TESTES.tituloMinimo ? titulo : '',
    mensagens: historico.length > 0 ? historico.map((item) => ({ ...item })) : rascunho.mensagens,
    transbordar: transbordou ? TRANSBORDO.SIM : TRANSBORDO.NAO,
  };
}

/**
 * O rascunho de um caso NOVO a partir de um resultado ruim: a conversa do próprio caso e o trecho
 * ruim em "não pode conter" (se a resposta voltar, reprova). O título ganha o sufixo, dentro do
 * limite de 80. Não salva.
 *
 * @param {import('../api/testes-do-bot.api.js').CasoDeTeste | import('../api/testes-do-bot.api.js').CasoDeOuro} caso
 * @param {string | null | undefined} respostaRuim
 */
export function rascunhoDoCasoComRespostaRuim(caso, respostaRuim) {
  const base = rascunhoDoCaso(caso);
  const trecho = sanearComentarioDaAvaliacao(respostaRuim);
  const sufixo = ' (variação)';
  const titulo = `${caso.titulo}`.slice(0, LIMITES_DOS_TESTES.titulo - sufixo.length) + sufixo;

  return {
    ...base,
    titulo,
    ativo: true,
    naoContem: [base.naoContem, trecho].filter(Boolean).join('\n'),
  };
}

/**
 * O resumo de aprovação para a tela (boas de total e a taxa).
 *
 * @param {{ total: number, boas: number, taxaDeAprovacao: number | null }} resumo
 */
export function textoDoResumoDeAvaliacoes(resumo) {
  return T.avaliacoesResumo(resumo.boas, resumo.total, resumo.taxaDeAprovacao);
}

/** Tamanho de um número brasileiro com DDI: 55 + DDD (2) + 8 ou 9 dígitos. */
const TAMANHOS_DO_NUMERO_BR = Object.freeze([12, 13]);
const DDI_BR = '55';

/**
 * O número de teste do dono (S2-A17): só dígitos, com DDI 55 (quem digita sem o 55 ganha). Não
 * valida se o número existe no WhatsApp; isso é o back quem confere ao salvar.
 *
 * @param {string | null | undefined} texto
 * @returns {{ valido: boolean, numero: string | null }}
 */
export function normalizarNumeroDeTeste(texto) {
  const digitos = String(texto ?? '').replace(/\D/gu, '');
  const comDdi = digitos.startsWith(DDI_BR) ? digitos : `${DDI_BR}${digitos}`;
  const valido = TAMANHOS_DO_NUMERO_BR.includes(comDdi.length) && digitos.length > 0;

  return { valido, numero: valido ? comDdi : null };
}

/**
 * O número para leitura: `+55 (11) 91234-5678`. `null` se não der para formatar.
 *
 * @param {string | null | undefined} numero  só dígitos, com DDI
 */
export function formatarNumeroDeTeste(numero) {
  const normalizado = normalizarNumeroDeTeste(numero);

  if (!normalizado.valido || !normalizado.numero) {
    return null;
  }

  const digitos = normalizado.numero;
  const ddd = digitos.slice(2, 4);
  const corpo = digitos.slice(4);
  const meio = corpo.length === 9 ? 5 : 4;

  return `+55 (${ddd}) ${corpo.slice(0, meio)}-${corpo.slice(meio)}`;
}
