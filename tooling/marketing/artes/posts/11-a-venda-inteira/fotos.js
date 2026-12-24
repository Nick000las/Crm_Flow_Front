/** @file Foto do quadro de negócios no tema escuro, com as cinco etapas abertas. */
import { APP, entrar } from '../../../demo/entrar.js';
import { abrirTomada } from '../../../motor/tomada.js';

const t = await abrirTomada({
  nome: 'e7-post-11',
  url: `${APP}/crm/negocios`,
  aparelho: 'computador',
  tamanho: { width: 2100, height: 1500, dpr: 2 },
  tema: 'dark',
  sessao: await entrar('e7', 'marcos'),
});

await t.page.getByText('Ricardo Amaral').first().waitFor();
await t.esperar(1.5);
await t.foto('e7-post-11-quadro');
await t.fim();
