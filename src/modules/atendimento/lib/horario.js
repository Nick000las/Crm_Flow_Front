/**
 * @file Regras puras do horário de atendimento (EQP-01): linhas editáveis, corpo das gravações e
 * validação da semana (inclusive turno que cruza a meia-noite) e dos feriados.
 */

export const FIM_DO_DIA = '24:00';

/** O fuso como a pessoa conhece ("horário de Brasília", "horário do Amazonas"). @param {string} fuso */
export function nomeDoFuso(fuso) {
  try {
    const nome = new Intl.DateTimeFormat('pt-BR', { timeZone: fuso, timeZoneName: 'longGeneric' })
      .formatToParts(new Date(0))
      .find((parte) => parte.type === 'timeZoneName').value;

    return nome.replace(/^Horário( Padrão)?/u, 'horário');
  } catch {
    return `fuso ${fuso}`;
  }
}

const MEIA_NOITE = '00:00';
const MINUTOS_DO_DIA = 1_440;
const DIAS_NA_SEMANA = 7;

/** `dia` como no back: 0 é domingo. */
export const NOMES_DOS_DIAS = Object.freeze([
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
]);

/** Ordem na tela: a semana começa na segunda. */
export const ORDEM_DOS_DIAS = Object.freeze([1, 2, 3, 4, 5, 6, 0]);

export const proximoDia = (dia) => (dia + 1) % DIAS_NA_SEMANA;

let sequencia = 0;

/** Identificador local de uma linha da tela (chave do React e dos campos). */
export function novaLinha(valores) {
  sequencia += 1;

  return { ...valores, id: `linha-${sequencia}` };
}

/** Os 7 dias, indexados por `dia`, cada um com suas linhas. */
export function diasEditaveis(semana) {
  const dias = NOMES_DOS_DIAS.map(() => []);

  for (const { dia, intervalos } of semana) {
    dias[dia] = intervalos.map(({ inicio, fim }) => novaLinha({ inicio, fim }));
  }

  return dias;
}

/**
 * Fim "00:00" é o mesmo que "24:00"; o back recebe sempre a segunda forma.
 */
function fimParaGravar({ inicio, fim }) {
  return fim === MEIA_NOITE && inicio !== MEIA_NOITE ? FIM_DO_DIA : fim;
}

/** Corpo do PUT: só os dias com intervalo, em ordem de início. */
export function semanaParaGravar(dias) {
  return dias.flatMap((linhas, dia) => {
    if (linhas.length === 0) {
      return [];
    }

    const intervalos = linhas
      .map((linha) => ({ inicio: linha.inicio, fim: fimParaGravar(linha) }))
      .sort((a, b) => a.inicio.localeCompare(b.inicio));

    return [{ dia, intervalos }];
  });
}

/** @param {string} valor `HH:MM` */
function emMinutos(valor) {
  if (valor === FIM_DO_DIA) {
    return MINUTOS_DO_DIA;
  }

  const partes = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(valor);

  return partes ? Number(partes[1]) * 60 + Number(partes[2]) : null;
}

/** O intervalo passa da meia-noite e termina no dia seguinte? "00:00" no fim não conta. */
export function cruzaMeiaNoite({ inicio, fim }) {
  const de = emMinutos(inicio);
  const ate = emMinutos(fim);

  return de !== null && ate !== null && ate > 0 && ate < de;
}

/**
 * Erros por linha (`{ [id]: mensagem }`), com as mesmas regras do back: início e fim preenchidos e
 * diferentes, e nenhuma sobreposição, nem com a parte de um turno que passa para o dia seguinte.
 *
 * @param {{ id: string, inicio: string, fim: string }[][]} dias
 * @returns {Record<string, string>}
 */
export function validarSemana(dias) {
  const erros = {};
  const trechos = [];

  dias.forEach((linhas, dia) => {
    for (const linha of linhas) {
      const de = emMinutos(linha.inicio);
      const ate = emMinutos(fimParaGravar(linha));

      if (de === null || ate === null || de === MINUTOS_DO_DIA) {
        erros[linha.id] = 'Informe o início e o fim.';
      } else if (de === ate) {
        erros[linha.id] = 'O fim deve ser diferente do início.';
      } else if (ate > de) {
        trechos.push({ id: linha.id, dia, de, ate, vemDe: null });
      } else {
        trechos.push({ id: linha.id, dia, de, ate: MINUTOS_DO_DIA, vemDe: null });
        trechos.push({ id: linha.id, dia: proximoDia(dia), de: 0, ate, vemDe: dia });
      }
    }
  });

  trechos.sort((a, b) => a.dia - b.dia || a.de - b.de);

  // `maior` é o trecho do dia que termina mais tarde entre os já vistos.
  let maior = null;

  for (const trecho of trechos) {
    if (maior?.dia === trecho.dia && trecho.de < maior.ate) {
      const cauda = [maior, trecho].find((item) => item.vemDe !== null);
      const marcado = cauda === trecho ? maior : trecho;

      erros[marcado.id] = cauda
        ? `Sobrepõe o turno de ${NOMES_DOS_DIAS[cauda.vemDe]} que passa da meia-noite.`
        : 'Este intervalo se sobrepõe a outro do mesmo dia.';
    }

    if (maior?.dia !== trecho.dia || trecho.ate > maior.ate) {
      maior = trecho;
    }
  }

  return erros;
}

export function feriadosEditaveis(feriados) {
  return feriados.map(({ data, nome, repetir }) => novaLinha({ data, nome, repetir }));
}

export function feriadosParaGravar(linhas) {
  return linhas.map(({ data, nome, repetir }) => ({ data, nome: nome.trim(), repetir }));
}

/** `AAAA-MM-DD` que existe no calendário. */
function ehDataValida(data) {
  const instante = new Date(`${data}T00:00:00Z`);

  return (
    /^\d{4}-\d{2}-\d{2}$/.test(data) &&
    !Number.isNaN(instante.getTime()) &&
    instante.toISOString().startsWith(data)
  );
}

/**
 * @param {{ id: string, data: string, nome: string }[]} linhas
 * @param {number} limiteDoNome
 * @returns {Record<string, { data?: string, nome?: string }>}
 */
export function validarFeriados(linhas, limiteDoNome) {
  const erros = {};
  const datas = new Set();

  for (const { id, data, nome } of linhas) {
    const erro = {};
    const limpo = nome.trim();

    if (!ehDataValida(data)) {
      erro.data = 'Informe uma data válida.';
    } else if (datas.has(data)) {
      erro.data = 'Já há um feriado nesta data.';
    }

    datas.add(data);

    if (!limpo) {
      erro.nome = 'Informe o nome do feriado.';
    } else if (limpo.length > limiteDoNome) {
      erro.nome = `Use até ${limiteDoNome} caracteres.`;
    }

    if (erro.data || erro.nome) {
      erros[id] = erro;
    }
  }

  return erros;
}
