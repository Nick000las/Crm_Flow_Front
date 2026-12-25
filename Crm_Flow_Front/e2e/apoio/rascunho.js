import { expect } from '@playwright/test';

/**
 * Um diálogo com `DialogoComRascunho`: preenchido, o Esc pergunta; continuar mantém o texto e
 * descartar fecha.
 */
export async function esperarProtecaoDoRascunho(page, dialogo, campo, texto) {
  const confirmar = page.getByRole('alertdialog', { name: /^Descartar/ });

  await campo.fill(texto);
  await page.keyboard.press('Escape');
  await expect(confirmar).toBeVisible();
  await confirmar.getByRole('button', { name: 'Continuar editando' }).click();
  await expect(confirmar).toHaveCount(0);
  await expect(campo).toHaveValue(texto);

  await dialogo.getByRole('button', { name: 'Cancelar' }).click();
  await confirmar.getByRole('button', { name: 'Descartar' }).click();
  await expect(dialogo).toHaveCount(0);
  await expect(confirmar).toHaveCount(0);
}
