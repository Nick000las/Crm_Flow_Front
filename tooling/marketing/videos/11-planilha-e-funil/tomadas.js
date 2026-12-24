/** @file Filma o quadro inteiro em uma tela larga: a cena passeia pelas etapas com a câmera. */
import { APP, entrar } from '../../demo/entrar.js';
import { abrirTomada } from '../../motor/tomada.js';

const t = await abrirTomada({
  nome: 'e2-quadro',
  url: `${APP}/crm/negocios`,
  aparelho: 'computador',
  tamanho: { width: 2040, height: 940, dpr: 2.4 },
  sessao: await entrar('e2'),
});
const { page } = t;
const coluna = (nome) =>
  page.getByText(nome, { exact: true }).first().locator('xpath=ancestor::section[1]');

await page.getByText('Helena Martins').first().waitFor();
await t.gravar();
await t.marca('tela');

for (const nome of [
  'Novo contato',
  'Qualificação',
  'Proposta enviada',
  'Negociação',
  'Fechamento',
]) {
  await t.marca(nome, coluna(nome));
}

await t.esperar(0.2);
await t.fim();
