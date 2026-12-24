/**
 * @file Regras puras da página pública do link de autoagendamento (S3-B01): textos, datas no
 * fuso da empresa, agrupamento dos horários por dia, validação local, corpo do pedido e a
 * leitura dos erros da API. Do S3-B02: a entrada na lista de espera quando a semana não tem
 * horário livre. A validação de verdade é a do back; aqui é só para o visitante corrigir antes
 * de enviar.
 */

import { formatarDuracao } from './duracao.js';

const STATUS_VALIDACAO = 400;
const STATUS_INDISPONIVEL = 404;
const STATUS_CONFLITO = 409;
const STATUS_MUITAS_TENTATIVAS = 429;
const MS_POR_DIA = 86_400_000;
const CASAS_DA_DATA = 10;
const DIGITOS_MINIMOS = 10;
const DIGITOS_MAXIMOS = 13;
const NOME_MINIMO = 2;
const NOME_MAXIMO = 120;
const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/u;

/** Dias por consulta (o máximo do back) e quantas semanas o visitante pode avançar. */

export const DIAS_POR_SEMANA_PUBLICA = 7;
export const SEMANAS_PUBLICAS = 8;
/** Quantas semanas a página procura sozinha por um horário livre antes de esperar um toque. */
export const SEMANAS_POR_PROCURA = 4;

/**
 * "com Marina" para pessoa; sala e unidade são lugar: "na Sala 2", "em Centro".
 *
 * @param {string} nome
 * @param {string} [tipo] `profissional`, `sala` ou `unidade`
 */
function comQuem(nome, tipo) {
  if (tipo !== 'sala' && tipo !== 'unidade') {
    return `com ${nome}`;
  }

  return /^(sala|unidade|cl[ií]nica|loja)(\s|$)/iu.test(nome) ? `na ${nome}` : `em ${nome}`;
}

export const TEXTOS_AGENDAMENTO_PUBLICO = Object.freeze({
  titulo: 'Agendar horário',
  carregando: 'Carregando horários…',
  servico: 'Serviço',
  escolhaServico: 'Escolha o serviço',
  semServicos: 'Não há serviços disponíveis para agendar por aqui agora.',
  horario: 'Dia e horário',
  dia: 'Dia',
  semanaAnterior: 'Semana anterior',
  proximaSemana: 'Próxima semana',
  semHorarios: 'Nenhum horário livre nesta semana.',
  semHorariosAdiante: 'Nenhum horário livre nas próximas semanas.',
  procurando: 'Procurando o próximo horário livre…',
  verProximo: 'Ver próximo horário livre',
  proximoHorario: (dia, hora) => `Próximo horário livre: ${dia}, às ${hora}.`,
  erroHorarios: 'Não foi possível carregar os horários.',
  tentarDeNovo: 'Tentar de novo',
  seusDados: 'Seus dados',
  nome: 'Nome',
  telefone: 'WhatsApp com DDD',
  telefoneAjuda: 'Se já conversamos pelo WhatsApp, a confirmação e o lembrete chegam por lá.',
  aceite: 'Li e aceito o aviso de privacidade',
  agendar: 'Agendar',
  agendando: 'Agendando…',
  sucessoTitulo: 'Horário agendado!',
  sucessoTexto:
    'Se já conversamos pelo WhatsApp, a confirmação chega por lá. Para mudar ou cancelar, fale com a gente.',
  calendario: 'Adicionar ao calendário',
  arquivoDoCalendario: 'agendamento.ics',
  tituloNoCalendario: (servico, empresa) => (empresa ? `${servico} - ${empresa}` : servico),
  descricaoNoCalendario: (servico, quem) =>
    `${servico} ${quem}. Para mudar ou cancelar, fale com a gente.`,
  indisponivelTitulo: 'Não foi possível abrir',
  trocarHorario: 'Trocar',
  com: comQuem,
  duracao: formatarDuracao,
  anote: (servico, dia, hora, quem) => `Anote: ${servico}, ${dia}, ${hora}, ${quem}.`,
  erros: Object.freeze({
    INDISPONIVEL: 'Este link de agendamento não está disponível.',
    MUITAS_TENTATIVAS: 'Muitas tentativas. Aguarde um pouco e tente de novo.',
    GENERICA: 'Não foi possível concluir agora. Seus dados continuam preenchidos; tente de novo.',
    CARREGAR: 'Não foi possível carregar a página.',
    HORARIO: 'Escolha um horário.',
    NOME: 'Informe seu nome.',
    TELEFONE: 'Informe um WhatsApp com DDD.',
    ACEITE: 'Para agendar, aceite o aviso de privacidade.',
    ACEITE_ESPERA: 'Para entrar na lista, aceite o aviso de privacidade.',
    DATA_DE: 'Informe o primeiro dia.',
    DATA_ATE: 'Informe o último dia, igual ou depois do primeiro.',
    PERIODO_LONGO: (dias) => `Escolha um período de até ${dias} dias.`,
    PASSADO: 'Escolha dias a partir de hoje.',
  }),
  espera: Object.freeze({
    oferta: 'Não achou um horário que sirva? Entre na lista de espera.',
    entrar: 'Entrar na lista de espera',
    titulo: 'Lista de espera',
    voltar: 'Voltar aos horários',
    profissional: 'Profissional',
    qualquerProfissional: 'Qualquer profissional',
    dataDe: 'A partir de',
    dataAte: 'Até',
    periodo: 'Parte do dia',
    enviar: 'Entrar na lista',
    enviando: 'Enviando…',
    telefoneAjuda: 'Se abrir um horário, o aviso vem por este WhatsApp.',
    sucessoTitulo: 'Pedido de lista de espera recebido',
    resumo: (servico, de, ate, periodo) =>
      de === ate ? `${servico}, ${de}, ${periodo}` : `${servico}, de ${de} a ${ate}, ${periodo}`,
  }),
  periodos: Object.freeze({
    manha: 'de manhã',
    tarde: 'à tarde',
    noite: 'à noite',
    qualquer: 'em qualquer horário',
  }),
});

const E = TEXTOS_AGENDAMENTO_PUBLICO.erros;

/**
 * O dia de hoje (`AAAA-MM-DD`) no fuso da empresa.
 *
 * @param {string} fuso
 * @param {Date} [agora]
 */
export function hojeNoFuso(fuso, agora = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: fuso,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(agora);
}

/**
 * `AAAA-MM-DD` mais `dias` dias (só o calendário, sem fuso).
 *
 * @param {string} data
 * @param {number} dias
 */
export function somarDiasPublico(data, dias) {
  return new Date(Date.parse(`${data}T00:00:00Z`) + dias * MS_POR_DIA)
    .toISOString()
    .slice(0, CASAS_DA_DATA);
}

/**
 * "segunda, 14/12" a partir de `AAAA-MM-DD` (o dia do calendário, sem converter fuso).
 *
 * @param {string} data
 */
export function rotuloDoDiaPublico(data) {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'UTC',
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
  }).format(new Date(`${data}T00:00:00Z`));
}

/**
 * "24/12 a 30/12": o período da semana mostrada, curto para caber no celular.
 *
 * @param {string} de
 * @param {string} ate
 */
export function rotuloDaSemanaPublica(de, ate) {
  const curto = (data) => data.slice(5).split('-').reverse().join('/');

  return `${curto(de)} a ${curto(ate)}`;
}

/**
 * Os horários agrupados pelo dia local, na ordem em que vieram.
 *
 * @template {{ data: string }} H
 * @param {H[]} horarios
 * @returns {{ data: string, rotulo: string, horarios: H[] }[]}
 */
export function horariosPorDia(horarios) {
  const dias = new Map();

  for (const horario of horarios) {
    dias.set(horario.data, [...(dias.get(horario.data) ?? []), horario]);
  }

  return [...dias].map(([data, doDia]) => ({
    data,
    rotulo: rotuloDoDiaPublico(data),
    horarios: doDia,
  }));
}

/** Chave estável de um horário (o mesmo início pode existir para dois profissionais). */
export const chaveDoHorario = (horario) => `${horario.recursoId}|${horario.inicio}`;

/**
 * @param {string} telefone
 */
const digitosDo = (telefone) => String(telefone ?? '').replace(/\D/gu, '');

/**
 * Erros locais por campo (`horario`, `nome`, `telefone`, `aceite`). Vazio: pode enviar.
 *
 * @param {{ horario: object | null, nome: string, telefone: string, aceite: boolean }} dados
 * @returns {Record<string, string>}
 */
export function validarPedidoPublico({ horario, nome, telefone, aceite }) {
  const erros = {};
  const nomeLimpo = String(nome ?? '').trim();
  const digitos = digitosDo(telefone);

  if (!horario) {
    erros.horario = E.HORARIO;
  }

  if (nomeLimpo.length < NOME_MINIMO || nomeLimpo.length > NOME_MAXIMO) {
    erros.nome = E.NOME;
  }

  if (digitos.length < DIGITOS_MINIMOS || digitos.length > DIGITOS_MAXIMOS) {
    erros.telefone = E.TELEFONE;
  }

  if (!aceite) {
    erros.aceite = E.ACEITE;
  }

  return erros;
}

/**
 * O corpo do `POST`. `chave` é gerada por tentativa: o duplo clique repete a mesma e o back
 * devolve o mesmo resultado. `site` é o campo-isca (vai vazio quando gente preenche).
 *
 * @param {{ servicoId: string, horario: { recursoId: string, inicio: string }, nome: string,
 *   telefone: string, chave: string, isca?: string }} dados
 */
export function corpoDoPedidoPublico({ servicoId, horario, nome, telefone, chave, isca }) {
  return {
    servicoId,
    recursoId: horario.recursoId,
    inicio: horario.inicio,
    nome: String(nome).trim(),
    telefone: String(telefone).trim(),
    aceite: true,
    chave,
    ...(isca ? { site: isca } : {}),
  };
}

/** Campos que o visitante corrige (reserva e lista de espera). */
const CAMPOS_DO_VISITANTE = Object.freeze([
  'nome',
  'telefone',
  'aceite',
  'dataDe',
  'dataAte',
  'periodo',
]);

/**
 * O pedido de lista de espera começa na semana que não teve horário, de qualquer profissional e
 * em qualquer parte do dia.
 *
 * @param {{ de: string, ate: string }} semana
 */
export function esperaInicial({ de, ate }) {
  return { recursoId: '', dataDe: de, dataAte: ate, periodo: 'qualquer' };
}

/**
 * Os profissionais que atendem o serviço, na ordem que vieram.
 *
 * @template {{ servicoIds: string[] }} P
 * @param {P[] | undefined} profissionais
 * @param {string | null} servicoId
 * @returns {P[]}
 */
export function profissionaisDoServico(profissionais, servicoId) {
  return (profissionais ?? []).filter((item) => item.servicoIds.includes(servicoId));
}

/** Dias do calendário entre duas datas `AAAA-MM-DD`. */
const diasEntre = (de, ate) => Math.round((Date.parse(ate) - Date.parse(de)) / MS_POR_DIA);

/**
 * Erros locais da lista de espera (`dataDe`, `dataAte`, `nome`, `telefone`, `aceite`).
 *
 * @param {{ dataDe: string, dataAte: string, nome: string, telefone: string, aceite: boolean,
 *   hoje: string, diasMaximo: number }} dados
 * @returns {Record<string, string>}
 */
export function validarEsperaPublica({
  dataDe,
  dataAte,
  nome,
  telefone,
  aceite,
  hoje,
  diasMaximo,
}) {
  const doVisitante = validarPedidoPublico({ horario: true, nome, telefone, aceite: true });
  const erros = {};

  if (doVisitante.nome) {
    erros.nome = doVisitante.nome;
  }

  if (doVisitante.telefone) {
    erros.telefone = doVisitante.telefone;
  }

  const deOk = DATA_ISO.test(String(dataDe ?? ''));
  const ateOk = DATA_ISO.test(String(dataAte ?? ''));

  if (!deOk) {
    erros.dataDe = E.DATA_DE;
  }

  if (!ateOk || (deOk && diasEntre(dataDe, dataAte) < 0)) {
    erros.dataAte = E.DATA_ATE;
  } else if (deOk && diasEntre(dataDe, dataAte) > diasMaximo) {
    erros.dataAte = E.PERIODO_LONGO(diasMaximo);
  } else if (diasEntre(hoje, dataAte) < 0) {
    erros.dataAte = E.PASSADO;
  }

  if (!aceite) {
    erros.aceite = E.ACEITE_ESPERA;
  }

  return erros;
}

/**
 * O corpo do `POST` da lista de espera. Sem profissional, `recursoId` não vai (o back usa o
 * escopo do link). `chave` e `site` como na reserva.
 *
 * @param {{ servicoId: string, espera: { recursoId: string, dataDe: string, dataAte: string,
 *   periodo: string }, nome: string, telefone: string, chave: string, isca?: string }} dados
 */
export function corpoDaEsperaPublica({ servicoId, espera, nome, telefone, chave, isca }) {
  return {
    servicoId,
    ...(espera.recursoId ? { recursoId: espera.recursoId } : {}),
    dataDe: espera.dataDe,
    dataAte: espera.dataAte,
    periodo: espera.periodo,
    nome: String(nome).trim(),
    telefone: String(telefone).trim(),
    aceite: true,
    chave,
    ...(isca ? { site: isca } : {}),
  };
}

/**
 * Como a página reage a um erro da API.
 *
 * - `fecha`: o link acabou (404): a página inteira vira o aviso.
 * - `horarioTomado`: 409 no campo `inicio`: volta à escolha e relê os horários.
 * - `campos`: 400 com `fields` (nome, telefone, aceite).
 * - `texto`: o que mostrar.
 *
 * @param {{ status?: number | null, retryAfter?: number | null, message?: string,
 *   fields?: Record<string, string[]> } | null | undefined} erro
 */
export function lerErroPublico(erro) {
  if (!erro) {
    return null;
  }

  if (erro.status === STATUS_INDISPONIVEL) {
    return { fecha: true, horarioTomado: false, campos: {}, texto: E.INDISPONIVEL };
  }

  if (erro.status === STATUS_MUITAS_TENTATIVAS) {
    const segundos = Number(erro.retryAfter);
    const texto =
      segundos > 0
        ? `Muitas tentativas. Aguarde ${segundos} segundos e tente de novo.`
        : E.MUITAS_TENTATIVAS;

    return { fecha: false, horarioTomado: false, campos: {}, texto };
  }

  const fields = erro.fields ?? {};

  if (erro.status === STATUS_CONFLITO) {
    const tomado = Boolean(fields.inicio);

    return {
      fecha: false,
      horarioTomado: tomado,
      campos: {},
      texto: erro.message || E.GENERICA,
    };
  }

  if (erro.status === STATUS_VALIDACAO) {
    const campos = Object.fromEntries(
      CAMPOS_DO_VISITANTE.filter((campo) => fields[campo]?.[0]).map((campo) => [
        campo,
        fields[campo][0],
      ]),
    );
    const horarioRuim = ['servicoId', 'recursoId', 'inicio'].some((campo) => fields[campo]);

    return {
      fecha: false,
      horarioTomado: horarioRuim,
      campos,
      texto: Object.keys(campos).length > 0 ? null : E.GENERICA,
    };
  }

  return { fecha: false, horarioTomado: false, campos: {}, texto: E.GENERICA };
}
