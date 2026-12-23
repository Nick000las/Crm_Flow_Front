/**
 * @file Leva o foco a um campo: ao primeiro com erro, depois que a tela mostra os erros, ou a um escolhido.
 */

/** Até quando esperar a tela: com a máquina ocupada, o erro pode não estar no próximo quadro. */
const QUADROS = 20;

const ESPERA_DO_DIALOGO_MS = 100;

/** Depois que um diálogo fecha: ele devolve o foco ao botão que o abriu, e só então dá para mudar. @param {string} id */
export function focarCampo(id) {
  setTimeout(() => document.getElementById(id)?.focus(), ESPERA_DO_DIALOGO_MS);
}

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
