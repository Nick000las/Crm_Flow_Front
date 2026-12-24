/** @file Foto do telefone com os botões WhatsApp e Ligar, no painel do negócio. */
import { APP, entrar } from '../../../demo/entrar.js';
import { abrirTomada } from '../../../motor/tomada.js';

const t = await abrirTomada({
  nome: 'e7-post-09',
  url: `${APP}/crm/negocios`,
  aparelho: 'computador',
  tamanho: { width: 620, height: 1100, dpr: 8 },
  sessao: await entrar('e7', 'camila'),
});

await t.page.getByText('Cadeiras ergonômicas para a recepção').first().click();

await t.page
  .getByRole('link', { name: /WhatsApp/ })
  .first()
  .waitFor();

await t.esperar(1.5);

await t.foto(
  'e7-post-09-telefone',
  t.page
    .getByRole('link', { name: /WhatsApp/ })
    .first()
    .locator('xpath=../..'),
);

await t.fim();
