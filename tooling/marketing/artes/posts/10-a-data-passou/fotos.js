/** @file Fotos da previsão: o quadro "Se tudo fechar" e o cartão "Atrasados". */
import { APP, entrar } from '../../../demo/entrar.js';
import { abrirTomada } from '../../../motor/tomada.js';

const t = await abrirTomada({
  nome: 'e7-post-10',
  url: `${APP}/crm/forecast`,
  aparelho: 'computador',
  tamanho: { width: 1180, height: 1500, dpr: 4 },
  sessao: await entrar('e7', 'marcos'),
});

const atrasados = t.page.getByRole('button', { name: /Atrasados/ }).first();

await t.page.getByText('Se tudo fechar').first().waitFor();
await t.esperar(1.5);
await atrasados.waitFor();

await t.foto('e7-post-10-total', t.page.getByText('Se tudo fechar').first().locator('xpath=../..'));

await t.foto('e7-post-10-atrasados', atrasados);

await t.fim();
