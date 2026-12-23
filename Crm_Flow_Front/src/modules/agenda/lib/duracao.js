/**
 * @file Duração em texto, a mesma no cadastro, no agendamento e no link público.
 */

/** "45 min", "1 h", "1 h 30 min". @param {number} minutos */
export function formatarDuracao(minutos) {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;

  if (horas === 0) {
    return `${resto} min`;
  }

  return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`;
}
