/**
 * @file Filma a Previsão de vendas só do mês corrente, em densidade alta (os números viram cartaz) e
 * em uma tela comprida, para a câmera descer sem rolar.
 */
import { APP, entrar } from '../../demo/entrar.js';
import { abrirTomada } from '../../motor/tomada.js';

const mes = new Date().toISOString().slice(0, 7);
const t = await abrirTomada({
  nome: 'e2-previsao',
  url: `${APP}/crm/forecast?de=${mes}&ate=${mes}`,
  aparelho: 'computador',
  tamanho: { width: 480, height: 1720, dpr: 6 },
  sessao: await entrar('e2'),
});
const { page } = t;

await page.getByText('Se tudo fechar').first().waitFor();
await t.gravar();
await t.marca('topo');

for (const [marca, rotulo] of [
  ['realizado', 'Realizado'],
  ['provavel', 'Valor provável'],
  ['tudo', 'Se tudo fechar'],
]) {
  const numero = page.locator('dl > div', { hasText: rotulo }).locator('dd').first();

  await t.marca(marca, numero);
  await t.marca(`${marca}-bloco`, page.locator('dl > div', { hasText: rotulo }));
}

await t.marca('numeros', page.locator('dl').first());
await t.marca('grafico', page.locator('[data-tour="crm-forecast-chart"]'));

for (const rotulo of ['Atrasados', 'Sem previsão', 'Sem valor']) {
  await t.marca(rotulo, page.locator('[data-tour="crm-forecast-blocks"] li', { hasText: rotulo }));
}

await t.esperar(0.2);
await t.fim();
