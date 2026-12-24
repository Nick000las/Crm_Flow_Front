/** @file Fotos do carrossel: colunas da planilha ligadas aos campos e o quadro na reunião. */
import path from 'node:path';

import { CACHE } from '../../../motor/ambiente.js';
import { gerarPlanilha } from '../../../videos/19-planilha-entra/planilha.js';
import { abrir } from '../demonstracao.js';

{
  const planilha = gerarPlanilha(path.join(CACHE, 'e8-clientes.xlsx'));
  const t = await abrir('e8-05', '/crm/importar', { height: 1600 });

  await t.page.locator('input[type=file]').setInputFiles(planilha);
  await t.page.getByLabel('Campo do CRM para a coluna Nome', { exact: true }).waitFor();
  await t.assentar();
  await t.foto('e8-importar');
  await t.fim();
}

{
  const t = await abrir('e8-05', '/crm/negocios', { width: 1300, height: 800 });

  await t.foto('e8-quadro-reuniao');
  await t.fim();
}
