/**
 * @file O arquivo `.ics` do horário agendado pelo link público, que abre no calendário do celular ou
 * do computador.
 */
const MS_POR_MINUTO = 60_000;
/** Limite de uma linha no formato, em bytes; o que passa continua na seguinte, com um espaço. */
const BYTES_POR_LINHA = 73;

/** Vírgula, ponto e vírgula, barra e quebra de linha têm significado no formato. @param {string} texto */
const escapar = (texto) =>
  texto.replace(/[\\;,]/gu, (sinal) => `\\${sinal}`).replace(/\r?\n/gu, '\\n');

/** `20260310T120000Z`. @param {number} ms */
const instante = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/gu, '');

/** @param {string} linha */
function dobrar(linha) {
  const codificador = new TextEncoder();
  const partes = [''];
  let bytes = 0;

  for (const letra of linha) {
    const tamanho = codificador.encode(letra).length;

    if (bytes + tamanho > BYTES_POR_LINHA) {
      partes.push('');
      bytes = 0;
    }

    partes[partes.length - 1] += letra;
    bytes += tamanho;
  }

  return partes.join('\r\n ');
}

/**
 * @param {{
 *   titulo: string,
 *   descricao: string,
 *   inicio: string,
 *   duracaoMinutos: number,
 *   id: string,
 *   agora?: number,
 * }} evento `inicio` em ISO; `id` estável: baixar de novo atualiza o mesmo evento
 * @returns {string}
 */
export function arquivoDeCalendario({
  titulo,
  descricao,
  inicio,
  duracaoMinutos,
  id,
  agora = Date.now(),
}) {
  const comeca = Date.parse(inicio);

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Matiz//Agendamento//PT-BR',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${id}`,
    `DTSTAMP:${instante(agora)}`,
    `DTSTART:${instante(comeca)}`,
    `DTEND:${instante(comeca + duracaoMinutos * MS_POR_MINUTO)}`,
    `SUMMARY:${escapar(titulo)}`,
    `DESCRIPTION:${escapar(descricao)}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map(dobrar)
    .join('\r\n');
}
