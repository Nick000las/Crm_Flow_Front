/**
 * @file Qual ação cada tecla da tela da agenda dispara (S2-B03). Pura: o hook liga ao teclado.
 */
/**
 * A ação de um atalho simples, ou `null` se a tecla não é da agenda.
 *
 * @param {{ key: string, metaKey?: boolean, ctrlKey?: boolean, altKey?: boolean, shiftKey?: boolean }} evento
 * @returns {'hoje' | 'proximo' | 'anterior' | 'dia' | 'semana' | 'novo' | null}
 */
export function acaoDoAtalho(evento) {
  if (evento.metaKey || evento.ctrlKey || evento.altKey || evento.shiftKey) {
    return null;
  }

  return (
    { t: 'hoje', j: 'proximo', k: 'anterior', d: 'dia', w: 'semana', n: 'novo' }[
      evento.key.toLowerCase()
    ] ?? null
  );
}
