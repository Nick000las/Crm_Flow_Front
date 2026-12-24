/** @file Filma a busca rápida no tema escuro: leva à previsão e, na segunda vez, troca o tema. */
import { APP, entrar } from '../../demo/entrar.js';
import { abrirTomada } from '../../motor/tomada.js';

const t = await abrirTomada({
  nome: 'e2-busca',
  url: `${APP}/crm/negocios`,
  aparelho: 'computador',
  tamanho: { width: 440, height: 782, dpr: 2.75 },
  sessao: await entrar('e2'),
  tema: 'dark',
});
const { page } = t;
const busca = page.getByRole('combobox', { name: 'Pesquisar páginas e comandos' });

await page.getByText('Helena Martins').first().waitFor();
await t.gravar();
await t.marca('inicio');
await t.tecla('Control+k');
await t.ate(busca);
await t.esperar(0.35);
await t.marca('caixa', page.locator('[data-command-palette]'));
await t.digitar('previsão', 13);
await t.esperar(0.3);
await t.marca('achou', page.getByRole('option').first());
await t.marca('enter');
await t.tecla('Enter');
await t.ate(page.getByText('Se tudo fechar'));
await t.esperar(1);
await t.marca('previsao');
await t.tecla('Control+k');
await t.ate(busca);
await t.esperar(0.3);
await t.digitar('tema claro', 13);
await t.esperar(0.3);
await t.marca('claro', page.getByRole('option').first());
await t.tecla('Enter');
await t.esperar(1.2);
await t.marca('fim');
await t.fim();
