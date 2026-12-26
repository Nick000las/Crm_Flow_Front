/**
 * @file A regra "Atraso e suspensão" (M9.4, `assinaturas.regua`): ponto de partida, leitura do
 * formulário e o texto em português. Sem regra ativa, a régua está desligada. Puro.
 */
import { lerInteiro } from './assinaturas.js';
import { contar } from './ciclo.js';

export const TIPO_REGUA = Object.freeze({ tipo: 'assinaturas.regua', sensivel: true });
export const NOME_DA_REGUA = 'Atraso e suspensão';

export const SUSPENDER = 'suspender';

export const DIAS_MAX = 90;
export const AVISOS_MAX = 6;
export const HORA_DOS_AVISOS = Object.freeze({ min: 6, max: 20, padrao: 8 });

/** Só preenche o formulário: não vale nada até ser ativada. */
export const REGUA_INICIAL = Object.freeze({
  carenciaDias: 3,
  avisos: Object.freeze([0, 3, 7]),
  acaoFinal: SUSPENDER,
  suspensaoDias: 15,
  horaDosAvisos: HORA_DOS_AVISOS.padrao,
});

export const OPCOES_DE_ACAO = Object.freeze([
  { valor: 'avisar', rotulo: 'Só avisar por e-mail' },
  { valor: 'marcar', rotulo: 'Avisar e marcar como inadimplente' },
  { valor: SUSPENDER, rotulo: 'Avisar, marcar e suspender o acesso' },
]);

/**
 * Os dados da regra como texto dos campos. A regra antiga vem sem `horaDosAvisos`: vale o padrão,
 * como no back.
 *
 * @param {Omit<typeof REGUA_INICIAL, 'horaDosAvisos'> & { horaDosAvisos?: number }} dados
 */
export const valoresDaRegua = ({
  carenciaDias,
  avisos,
  acaoFinal,
  suspensaoDias,
  horaDosAvisos = HORA_DOS_AVISOS.padrao,
}) => ({
  carenciaDias: String(carenciaDias),
  avisos: avisos.join(', '),
  acaoFinal,
  suspensaoDias: suspensaoDias === null ? '' : String(suspensaoDias),
  horaDosAvisos: String(horaDosAvisos),
});

const FAIXA = Object.freeze({ min: 0, max: DIAS_MAX });

function lerDias(texto) {
  const lido = lerInteiro(texto, FAIXA);

  return lido.valor === null ? { erro: 'Informe quantos dias.' } : lido;
}

function lerHora(texto) {
  const { min, max } = HORA_DOS_AVISOS;
  const lido = lerInteiro(texto, { min, max });

  return lido.valor === null || lido.erro
    ? { erro: `Use uma hora cheia de ${min} a ${max}.` }
    : lido;
}

/** "7, 0, 3" → `[0, 3, 7]`. */
function lerAvisos(texto) {
  const lidos = texto
    .split(/[\s,;]+/)
    .filter(Boolean)
    .map((parte) => lerInteiro(parte, FAIXA));
  const dias = lidos.map(({ valor }) => valor);

  if (dias.length === 0 || dias.length > AVISOS_MAX) {
    return { erro: `Informe de 1 a ${AVISOS_MAX} avisos, separados por vírgula.` };
  }

  if (lidos.some(({ erro }) => erro)) {
    return { erro: `Use números inteiros de 0 a ${DIAS_MAX}, separados por vírgula.` };
  }

  return new Set(dias).size === dias.length
    ? { valor: dias.sort((a, b) => a - b) }
    : { erro: 'Há avisos repetidos.' };
}

/**
 * O formulário → `dados` da regra. Os erros usam os caminhos da API (`dados.avisos`).
 *
 * @param {ReturnType<typeof valoresDaRegua>} valores
 * @returns {{ dados: any } | { erros: Record<string, string> }}
 */
export function lerRegua({ carenciaDias, avisos, acaoFinal, suspensaoDias, horaDosAvisos }) {
  const lidos = {
    carenciaDias: lerDias(carenciaDias),
    avisos: lerAvisos(avisos),
    suspensaoDias: acaoFinal === SUSPENDER ? lerDias(suspensaoDias) : { valor: null },
    horaDosAvisos: lerHora(horaDosAvisos),
  };
  const semErro = Object.values(lidos).every(({ erro }) => !erro);

  if (
    semErro &&
    acaoFinal === SUSPENDER &&
    lidos.suspensaoDias.valor <= Math.max(lidos.carenciaDias.valor, ...lidos.avisos.valor)
  ) {
    lidos.suspensaoDias = { erro: 'A suspensão precisa vir depois da carência e do último aviso.' };
  }

  const erros = Object.entries(lidos).filter(([, { erro }]) => erro);

  return erros.length > 0
    ? { erros: Object.fromEntries(erros.map(([campo, { erro }]) => [`dados.${campo}`, erro])) }
    : {
        dados: {
          carenciaDias: lidos.carenciaDias.valor,
          avisos: lidos.avisos.valor,
          acaoFinal,
          suspensaoDias: lidos.suspensaoDias.valor,
          horaDosAvisos: lidos.horaDosAvisos.valor,
        },
      };
}

/** @param {Parameters<typeof valoresDaRegua>[0]} dados */
export function descreverRegua({
  carenciaDias,
  avisos,
  acaoFinal,
  suspensaoDias,
  horaDosAvisos = HORA_DOS_AVISOS.padrao,
}) {
  const carencia =
    carenciaDias === 0 ? 'sem carência' : `depois de ${contar(carenciaDias, 'dia', 'dias')}`;

  return [
    `Avisa por e-mail nestes dias depois do vencimento: ${avisos.join(', ')}, a partir das ${horaDosAvisos}h.`,
    acaoFinal === 'avisar'
      ? 'Não marca nem suspende.'
      : `Marca como inadimplente ${carencia}, com acesso normal.`,
    acaoFinal === SUSPENDER &&
      `Suspende o acesso com ${contar(suspensaoDias, 'dia', 'dias')} de atraso.`,
  ]
    .filter(Boolean)
    .join(' ');
}
