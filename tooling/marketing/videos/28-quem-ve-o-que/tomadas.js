/**
 * @file Tomadas do Reel 28: o dono oculta um campo do Operador e a mesma ficha muda para a vendedora. A ordem importa:
 * primeiro a permissão é salva, depois a tela dela é gravada. Precisa do ambiente de demonstração no ar (empresa e5).
 */
import { APP, entrar } from '../../demo/entrar.js';
import { abrirTomada } from '../../motor/tomada.js';

const CAMPO = 'Probabilidade de fechamento';
const endereco = `${APP}/crm/configuracoes/permissoes`;
const seletor = (page) => page.getByRole('combobox', { name: `${CAMPO}: acesso do Operador` });
const salvar = (page) => page.getByRole('button', { name: 'Salvar', exact: true });

// Repetir a gravação parte sempre do campo liberado
const antes = await abrirTomada({
  nome: 'e5-28-permissao',
  url: endereco,
  sessao: await entrar('e5', 'marcos'),
});

await seletor(antes.page).waitFor();

if (!(await seletor(antes.page).innerText()).includes('Editar')) {
  await seletor(antes.page).click();
  await antes.page.getByRole('option', { name: 'Editar', exact: true }).click();
  await salvar(antes.page).click();
  await antes.page.getByText('Permissões salvas').first().waitFor();
}

await antes.fim();

const t = await abrirTomada({
  nome: 'e5-28-permissao',
  url: endereco,
  aparelho: 'estreito',
  tamanho: { width: 440, height: 820, dpr: 3 },
  sessao: await entrar('e5', 'marcos'),
});
const { page } = t;
const opcao = page.getByRole('option', { name: 'Oculto', exact: true });

await seletor(page).waitFor();
await seletor(page).evaluate((el) => el.scrollIntoView({ block: 'center' }));
await t.gravar();
await t.esperar(0.6);
await t.marca('campo', page.getByText(CAMPO, { exact: true }));
await t.marca('acesso', seletor(page));
await t.clicar(seletor(page), { segundos: 0.6 });
await t.ate(opcao);
await t.esperar(0.7);
await t.marca('lista', page.getByRole('listbox'));
await t.clicar(opcao, { segundos: 0.6 });
await t.esperar(0.6);
await t.marca('oculto', seletor(page));
await salvar(page).scrollIntoViewIfNeeded();
await t.esperar(0.2);
await t.marca('salvar', salvar(page));
await t.clicar(salvar(page), { segundos: 0.5 });
await t.ate(page.getByText('Permissões salvas'));
await t.esperar(0.5);
await t.marca('salvas', page.getByText('Permissões salvas'));
await t.esperar(1.2);
await t.fim();

for (const quem of ['marcos', 'camila']) {
  const busca = await abrirTomada({
    nome: `e5-28-${quem}`,
    url: `${APP}/crm/negocios`,
    aparelho: 'estreito',
    tamanho: { width: 2200, height: 1000, dpr: 1 },
    sessao: await entrar('e5', quem),
  });

  await busca.page.getByText('Ricardo Amaral').first().click();
  await busca.page.waitForURL(/oportunidades\//);

  const url = busca.page.url();

  await busca.fim();

  const painel = await abrirTomada({
    nome: `e5-28-${quem}`,
    url,
    aparelho: 'estreito',
    tamanho: { width: 480, height: 900, dpr: 3 },
    sessao: await entrar('e5', quem),
  });

  await painel.page.getByText('Última interação').first().waitFor();
  await painel.page.evaluate(() => document.activeElement?.blur());
  await painel.gravar();
  await painel.esperar(0.4);
  await painel.fim();
}
