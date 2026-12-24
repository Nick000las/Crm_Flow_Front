/** @file Fotos do carrossel: permissão por campo (sem salvar) e a janela de exportar leads. */
import { abrir } from '../demonstracao.js';

{
  const t = await abrir('e8-08', '/crm/configuracoes/permissoes', { height: 1400 });

  await t.page.locator('main').getByRole('combobox').nth(3).click();
  await t.assentar(500);
  await t.foto('e8-permissoes');
  await t.fim();
}

{
  const t = await abrir('e8-08', '/crm', { width: 520, height: 1000 });

  await t.page.getByRole('button', { name: 'Mais ações de leads' }).click();
  await t.assentar(600);
  await t.page.getByRole('menuitem', { name: 'Exportar' }).click();
  await t.assentar(900);
  await t.foto('e8-exportar', t.page.getByRole('dialog'));
  await t.fim();
}
