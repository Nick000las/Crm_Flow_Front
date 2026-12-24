/** @file Baixa pela tela o PDF de um orçamento enviado e o transforma em imagem (usa `pdftoppm`). */
import path from 'node:path';

import { APP, entrar } from '../../../demo/entrar.js';
import { CACHE, pasta, rodar } from '../../../motor/ambiente.js';
import { abrirTomada } from '../../../motor/tomada.js';

const NEGOCIO = 'Uniformes e EPIs do centro de distribuição';
const base = path.join(pasta(CACHE, 'fotos'), 'e7-post-08-pdf');

const t = await abrirTomada({
  nome: 'e7-post-08',
  url: `${APP}/crm/negocios`,
  aparelho: 'computador',
  tamanho: { width: 1700, height: 1100, dpr: 1 },
  sessao: await entrar('e7', 'marcos'),
});

await t.page.getByText(NEGOCIO).first().click();

const botao = t.page.getByRole('button', { name: /^Baixar PDF/ }).first();

await botao.waitFor();

const chega = t.page.waitForEvent('download');

await botao.click();
await (await chega).saveAs(`${base}.pdf`);
await t.fim();
await rodar('pdftoppm', ['-r', '320', '-png', '-singlefile', `${base}.pdf`, base]);
