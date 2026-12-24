/** @file Filma o Acerto da previsão: o gráfico dos meses fechados e o mês aberto por responsável. */
import { APP, entrar } from '../../demo/entrar.js';
import { abrirTomada } from '../../motor/tomada.js';

const t = await abrirTomada({
  nome: 'e2-acerto',
  url: `${APP}/crm/forecast?aba=assertividade`,
  aparelho: 'computador',
  tamanho: { width: 480, height: 1500, dpr: 3.5 },
  sessao: await entrar('e2'),
});
const { page } = t;
const grafico = page.locator('[data-tour="crm-forecast-chart"]');
const meses = grafico.getByRole('group', { name: 'Meses da assertividade' }).getByRole('button');

await meses.last().waitFor();
await t.gravar();
await t.marca('leitura', page.getByRole('region', { name: 'Leitura do acerto' }));
await t.marca('grafico', grafico.locator('[role="img"]'));

// As barras saem na ordem do gráfico: primeiro as do previsto, depois as do realizado.
for (const [serie, nome] of ['previsto', 'realizado'].entries()) {
  const barras = grafico.locator('.recharts-bar').nth(serie).locator('.recharts-rectangle');

  for (let i = 0; i < (await barras.count()); i += 1) {
    await t.marca(`${nome}-${i}`, barras.nth(i));
  }
}

await t.esperar(0.3);
await t.marca('antes');
await t.clicar(meses.last(), { segundos: 0.7 });
await t.ate(page.getByText(/Por responsável/).first());
await t.esperar(1.2);
await t.marca('abriu');

await t.marca(
  'tabela',
  page
    .getByText(/Por responsável/)
    .first()
    .locator('xpath=ancestor::table[1]'),
);

await t.esperar(0.5);
await t.fim();
