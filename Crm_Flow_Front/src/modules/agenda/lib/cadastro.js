/**
 * @file Regras puras do cadastro da agenda (S3-A01): validação e corpo das mutações de recurso,
 * serviço, bloqueio e regra de antecedência e limite (AG-06), mais os rótulos de duração, período
 * e regra. Os limites espelham os schemas Zod do back; o back confere tudo de novo.
 */
import { LIMITES_DO_CADASTRO as L, TIPOS_DE_RECURSO } from '../constants.js';
import { TEXTOS_CADASTRO } from './cadastro-textos.js';
import { somarDias } from './calendario.js';
import { instanteLocal, minutosEntre, partesLocais } from './fuso-local.js';

const E = TEXTOS_CADASTRO.erros;
const MINUTOS_POR_HORA = 60;
const MINUTOS_POR_DIA = 1440;
const MINUTOS_POR_UNIDADE = Object.freeze({
  minutos: 1,
  horas: MINUTOS_POR_HORA,
  dias: MINUTOS_POR_DIA,
});

/**
 * Lê um número inteiro digitado. `''` e texto que não é inteiro viram `null` (inválido).
 *
 * @param {unknown} texto
 * @returns {number | null}
 */
export function lerInteiro(texto) {
  const limpo = String(texto ?? '').trim();

  return /^\d+$/u.test(limpo) ? Number(limpo) : null;
}

const aparar = (texto) => String(texto ?? '').trim();

/* ---------------------------------------------------------------- recursos */

/** Só `https://`, com domínio e sem usuário e senha (o back confere de novo). */
export function linkDoMapaValido(texto) {
  if (/\s/u.test(texto) || !URL.canParse(texto)) {
    return false;
  }

  const url = new URL(texto);

  return (
    url.protocol === 'https:' &&
    url.hostname.includes('.') &&
    !url.username &&
    !url.password &&
    url.href.length <= L.LINK_DO_MAPA_MAXIMO
  );
}

/**
 * @param {{ tipo?: string, nome: string, descricao?: string, endereco?: string,
 *   linkDoMapa?: string }} valores
 * @returns {Record<string, string>}  mensagem por campo (vazio = válido)
 */
export function validarRecurso(valores) {
  const erros = {};
  const nome = aparar(valores.nome);

  if (!nome) {
    erros.nome = E.nomeObrigatorio;
  } else if (nome.length > L.NOME_MAXIMO) {
    erros.nome = E.nomeLongo(L.NOME_MAXIMO);
  }

  if (aparar(valores.descricao).length > L.DESCRICAO_MAXIMA) {
    erros.descricao = E.descricaoLonga(L.DESCRICAO_MAXIMA);
  }

  if (valores.tipo === TIPOS_DE_RECURSO.UNIDADE) {
    const link = aparar(valores.linkDoMapa);

    if (aparar(valores.endereco).length > L.ENDERECO_MAXIMO) {
      erros.endereco = E.enderecoLongo(L.ENDERECO_MAXIMO);
    }

    if (link && !linkDoMapaValido(link)) {
      erros.linkDoMapa = E.linkDoMapa(L.LINK_DO_MAPA_MAXIMO);
    }
  }

  return erros;
}

/**
 * O corpo do `POST /agenda/recursos` (criando) ou do `PATCH /agenda/recursos/:id` (editando). O
 * tipo só vai ao criar; a unidade só existe para profissional e sala, o endereço e o link do mapa
 * só para a unidade.
 *
 * @param {{ tipo: string, nome: string, descricao: string, unidadeId: string, endereco?: string,
 *   linkDoMapa?: string }} valores
 * @param {{ criando: boolean }} opcoes
 */
export function corpoDoRecurso(valores, { criando }) {
  const ehUnidade = valores.tipo === TIPOS_DE_RECURSO.UNIDADE;
  const unidadeId = ehUnidade ? null : aparar(valores.unidadeId) || null;
  const corpo = {
    nome: aparar(valores.nome),
    descricao: aparar(valores.descricao) || null,
    ...(ehUnidade && {
      endereco: aparar(valores.endereco) || null,
      linkDoMapa: aparar(valores.linkDoMapa) || null,
    }),
  };

  if (criando) {
    return { tipo: valores.tipo, ...corpo, unidadeId, ativo: true };
  }

  return ehUnidade ? corpo : { ...corpo, unidadeId };
}

/**
 * Recursos por tipo (profissionais, salas, unidades), em ordem de nome, para a lista.
 *
 * @param {{ tipo: string, nome: string }[]} recursos
 */
export function agruparRecursosPorTipo(recursos) {
  const porNome = (a, b) => a.nome.localeCompare(b.nome, 'pt-BR');

  return Object.values(TIPOS_DE_RECURSO)
    .map((tipo) => ({ tipo, itens: [...recursos.filter((r) => r.tipo === tipo)].sort(porNome) }))
    .filter((grupo) => grupo.itens.length > 0);
}

/**
 * Recursos na ordem de uso: profissionais, salas e unidades, cada tipo por nome (é a ordem dos
 * selects, e o primeiro ativo é o que o expediente abre).
 *
 * @template {{ tipo: string, nome: string }} R
 * @param {R[]} recursos
 * @returns {R[]}
 */
export const ordenarRecursos = (recursos) =>
  agruparRecursosPorTipo(recursos).flatMap((grupo) => grupo.itens);

/** Opções do select de recursos `{ valor, rotulo }`, do tipo ao nome. */
export const opcoesDeRecursos = (recursos) =>
  ordenarRecursos(recursos).map((recurso) => ({
    valor: recurso.id,
    rotulo: `${recurso.nome} (${TEXTOS_CADASTRO.recursos.tipos[recurso.tipo] ?? recurso.tipo})`,
  }));

/* ---------------------------------------------------------------- serviços */

/**
 * @param {{ nome: string, descricao?: string, instrucoesDePreparo?: string, duracao: string,
 *   intervalo: string }} valores
 * @returns {Record<string, string>}
 */
export function validarServico(valores) {
  const erros = {};
  const nome = aparar(valores.nome);
  const duracao = lerInteiro(valores.duracao);
  const intervalo = lerInteiro(valores.intervalo === '' ? '0' : valores.intervalo);

  if (!nome) {
    erros.nome = E.nomeObrigatorio;
  } else if (nome.length > L.NOME_MAXIMO) {
    erros.nome = E.nomeLongo(L.NOME_MAXIMO);
  }

  if (
    duracao === null ||
    duracao < L.DURACAO_MINIMA_MINUTOS ||
    duracao > L.DURACAO_MAXIMA_MINUTOS
  ) {
    erros.duracao = E.duracao;
  }

  if (intervalo === null || intervalo > L.INTERVALO_MAXIMO_MINUTOS) {
    erros.intervalo = E.intervalo;
  }

  if (aparar(valores.descricao).length > L.DESCRICAO_MAXIMA) {
    erros.descricao = E.descricaoLonga(L.DESCRICAO_MAXIMA);
  }

  if (aparar(valores.instrucoesDePreparo).length > L.INSTRUCOES_DE_PREPARO_MAXIMAS) {
    erros.instrucoesDePreparo = E.preparoLongo(L.INSTRUCOES_DE_PREPARO_MAXIMAS);
  }

  return erros;
}

/**
 * O corpo do `POST` ou do `PATCH /agenda/servicos`.
 *
 * @param {{ nome: string, descricao?: string, instrucoesDePreparo?: string, duracao: string,
 *   intervalo: string }} valores
 */
export function corpoDoServico(valores) {
  return {
    nome: aparar(valores.nome),
    descricao: aparar(valores.descricao) || null,
    instrucoesDePreparo: aparar(valores.instrucoesDePreparo) || null,
    duracaoMinutos: lerInteiro(valores.duracao),
    intervaloMinutos: lerInteiro(valores.intervalo === '' ? '0' : valores.intervalo) ?? 0,
  };
}

/** "45 min", "1 h", "1 h 30 min". @param {number} minutos */
export function formatarDuracao(minutos) {
  const horas = Math.floor(minutos / MINUTOS_POR_HORA);
  const resto = minutos % MINUTOS_POR_HORA;

  if (horas === 0) {
    return `${resto} min`;
  }

  return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`;
}

/**
 * Quem marca/desmarca: devolve a lista nova de ids (sem repetir).
 *
 * @param {string[]} ids
 * @param {string} id
 * @param {boolean} marcado
 */
export function alternarId(ids, id, marcado) {
  const semEle = ids.filter((atual) => atual !== id);

  return marcado ? [...semEle, id] : semEle;
}

/** As duas listas de ids têm os mesmos elementos (em qualquer ordem)? */
export function mesmosIds(a, b) {
  return a.length === b.length && a.every((id) => b.includes(id));
}

/* ---------------------------------------------------------------- bloqueios */

/**
 * Valida o formulário do bloqueio e monta o corpo do `POST /agenda/bloqueios`. As datas e horas
 * são do relógio do tenant; o corpo leva os instantes ISO. Dia inteiro vai da meia-noite do
 * primeiro dia à meia-noite depois do último.
 *
 * @param {{ tipo: string, recursoId: string, motivo: string, diaInteiro: boolean,
 *   dataInicio: string, horaInicio: string, dataFim: string, horaFim: string }} valores
 * @param {string} [fuso]
 * @returns {{ erros: Record<string, string>, corpo: object | null }}
 */
export function montarBloqueio(valores, fuso) {
  const erros = {};
  const horaInicio = valores.diaInteiro ? '00:00' : valores.horaInicio;
  const inicio = instanteLocal(valores.dataInicio, horaInicio, fuso);
  let fim;

  if (valores.diaInteiro) {
    fim = valores.dataFim ? instanteLocal(somarDias(valores.dataFim, 1), '00:00', fuso) : null;
  } else {
    fim = instanteLocal(valores.dataFim, valores.horaFim, fuso);
  }

  if (!valores.dataInicio || inicio === null) {
    erros.dataInicio = TEXTOS_CADASTRO.bloqueios.dialogo.erroData;
  }

  if (!valores.dataFim || fim === null) {
    erros.dataFim = TEXTOS_CADASTRO.bloqueios.dialogo.erroData;
  }

  if (!valores.diaInteiro && valores.dataInicio && !valores.horaInicio) {
    erros.horaInicio = TEXTOS_CADASTRO.bloqueios.dialogo.erroHora;
  }

  if (!valores.diaInteiro && valores.dataFim && !valores.horaFim) {
    erros.horaFim = TEXTOS_CADASTRO.bloqueios.dialogo.erroHora;
  }

  if (inicio && fim && Date.parse(fim) <= Date.parse(inicio)) {
    erros.dataFim = TEXTOS_CADASTRO.bloqueios.dialogo.erroPeriodo;
  }

  if (aparar(valores.motivo).length > L.MOTIVO_MAXIMO) {
    erros.motivo = E.motivoLongo(L.MOTIVO_MAXIMO);
  }

  if (Object.keys(erros).length > 0) {
    return { erros, corpo: null };
  }

  return {
    erros,
    corpo: {
      recursoId: aparar(valores.recursoId) || null,
      tipo: valores.tipo,
      motivo: aparar(valores.motivo) || null,
      inicio,
      fim,
    },
  };
}

const formatoCurto = (data) => `${data.slice(8, 10)}/${data.slice(5, 7)}/${data.slice(0, 4)}`;

/**
 * O período do bloqueio para a lista: "01/07/2026 a 15/07/2026" (dias inteiros) ou
 * "01/07/2026 08:00 a 01/07/2026 12:00".
 *
 * @param {{ inicio: string, fim: string }} bloqueio
 * @param {string} [fuso]
 */
export function periodoDoBloqueio(bloqueio, fuso) {
  const inicio = partesLocais(bloqueio.inicio, fuso);
  const fim = partesLocais(bloqueio.fim, fuso);
  const diaInteiro = inicio.hora === '00:00' && fim.hora === '00:00';

  if (diaInteiro) {
    const ultimoDia = somarDias(fim.data, -1);

    return ultimoDia === inicio.data
      ? formatoCurto(inicio.data)
      : `${formatoCurto(inicio.data)} a ${formatoCurto(ultimoDia)}`;
  }

  return `${formatoCurto(inicio.data)} ${inicio.hora} a ${formatoCurto(fim.data)} ${fim.hora}`;
}

/**
 * Em andamento, futuro ou encerrado, em relação a `agora`.
 *
 * @param {{ inicio: string, fim: string }} bloqueio
 * @param {Date} [agora]
 * @returns {'encerrado' | 'em_andamento' | 'futuro'}
 */
export function situacaoDoBloqueio(bloqueio, agora = new Date()) {
  if (Date.parse(bloqueio.fim) <= agora.getTime()) {
    return 'encerrado';
  }

  return Date.parse(bloqueio.inicio) <= agora.getTime() ? 'em_andamento' : 'futuro';
}

/** Duração em minutos do bloqueio (para teste e resumo). */
export const duracaoDoBloqueio = (bloqueio) => minutosEntre(bloqueio.inicio, bloqueio.fim);

/* ------------------------------------------------------------------ regras */

/**
 * Divide os minutos de antecedência mínima na maior unidade que os representa sem sobrar.
 *
 * @param {number} minutos
 * @returns {{ valor: string, unidade: 'minutos' | 'horas' | 'dias' }}
 */
export function dividirAntecedencia(minutos) {
  if (minutos > 0 && minutos % MINUTOS_POR_DIA === 0) {
    return { valor: String(minutos / MINUTOS_POR_DIA), unidade: 'dias' };
  }

  if (minutos > 0 && minutos % MINUTOS_POR_HORA === 0) {
    return { valor: String(minutos / MINUTOS_POR_HORA), unidade: 'horas' };
  }

  return { valor: String(minutos), unidade: 'minutos' };
}

/**
 * A regra do back no formato do formulário.
 *
 * @param {{ antecedenciaMinimaMinutos: number, antecedenciaMaximaDias: number | null,
 *   limitePorDia: number | null }} regra
 */
export function regraParaOFormulario(regra) {
  const minima = dividirAntecedencia(regra.antecedenciaMinimaMinutos);

  return {
    minimaValor: minima.valor,
    minimaUnidade: minima.unidade,
    semMaxima: regra.antecedenciaMaximaDias === null,
    maximaDias: regra.antecedenciaMaximaDias === null ? '' : String(regra.antecedenciaMaximaDias),
    semLimite: regra.limitePorDia === null,
    limitePorDia: regra.limitePorDia === null ? '' : String(regra.limitePorDia),
  };
}

/**
 * Valida o formulário da regra e monta o corpo do `PUT /agenda/regras`.
 *
 * @param {ReturnType<typeof regraParaOFormulario>} form
 * @returns {{ erros: Record<string, string>, corpo: object | null }}
 */
export function montarRegra(form) {
  const erros = {};
  const R = TEXTOS_CADASTRO.regras;
  const valor = lerInteiro(form.minimaValor === '' ? '0' : form.minimaValor);
  const minutos = valor === null ? null : valor * (MINUTOS_POR_UNIDADE[form.minimaUnidade] ?? 1);
  const maxima = form.semMaxima ? null : lerInteiro(form.maximaDias);
  const limite = form.semLimite ? null : lerInteiro(form.limitePorDia);

  if (minutos === null || minutos > L.ANTECEDENCIA_MINIMA_MAXIMA_MINUTOS) {
    erros.minima = R.erroMinima;
  }

  if (
    !form.semMaxima &&
    (maxima === null || maxima < 1 || maxima > L.ANTECEDENCIA_MAXIMA_DIAS_TETO)
  ) {
    erros.maxima = R.erroMaxima;
  }

  if (!form.semLimite && (limite === null || limite < 1 || limite > L.LIMITE_POR_DIA_TETO)) {
    erros.limite = R.erroLimite;
  }

  if (Object.keys(erros).length > 0) {
    return { erros, corpo: null };
  }

  return {
    erros,
    corpo: {
      antecedenciaMinimaMinutos: minutos,
      antecedenciaMaximaDias: maxima,
      limitePorDia: limite,
    },
  };
}

/** "mínimo de 2 horas de antecedência · até 60 dias à frente · até 8 atendimentos por dia". */
export function resumoDaRegra(regra) {
  const R = TEXTOS_CADASTRO.regras.resumo;
  const minima = dividirAntecedencia(regra.antecedenciaMinimaMinutos);
  const rotuloMinima = `${minima.valor} ${
    minima.valor === '1' ? minima.unidade.replace(/s$/u, '') : minima.unidade
  }`;

  return [
    regra.antecedenciaMinimaMinutos === 0 ? R.minimaZero : R.minima(rotuloMinima),
    regra.antecedenciaMaximaDias === null ? R.maximaNula : R.maxima(regra.antecedenciaMaximaDias),
    regra.limitePorDia === null ? R.limiteNulo : R.limite(regra.limitePorDia),
  ].join(' · ');
}

/** Dois formulários de regra iguais? */
export const regraMudou = (a, b) => JSON.stringify(a) !== JSON.stringify(b);

/**
 * Mensagem por campo do erro do back (`fields`), na primeira ocorrência.
 *
 * @param {{ fields?: Record<string, string[]> } | null | undefined} erro
 * @returns {Record<string, string>}
 */
export function errosDoBack(erro) {
  return Object.fromEntries(
    Object.entries(erro?.fields ?? {})
      .filter(([, mensagens]) => Array.isArray(mensagens) && mensagens.length > 0)
      .map(([campo, mensagens]) => [campo, mensagens[0]]),
  );
}
