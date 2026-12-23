/**
 * @file Leva o foco ao primeiro campo com erro depois que a tela mostra os erros.
 */

/** Até quando esperar a tela: com a máquina ocupada, o erro pode não estar no próximo quadro. */
const QUADROS = 20;

/** @param {{ current: HTMLFormElement | null }} form @param {number} [restam] */
export function focarPrimeiroErro(form, restam = QUADROS) {
  requestAnimationFrame(() => {
    const campo = form.current?.querySelector('[aria-invalid="true"]');

    campo?.focus();

    // Sem erro de campo, ou com o campo ainda travado pelo envio, tenta no quadro seguinte.
    if (restam > 1 && (!campo || document.activeElement !== campo)) {
      focarPrimeiroErro(form, restam - 1);
    }
  });
}
