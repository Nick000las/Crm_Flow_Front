/**
 * @file Leva o foco ao primeiro campo com erro depois que a tela mostra os erros.
 */

/** @param {{ current: HTMLFormElement | null }} form */
export function focarPrimeiroErro(form) {
  requestAnimationFrame(() => form.current?.querySelector('[aria-invalid="true"]')?.focus());
}
