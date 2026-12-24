/**
 * @file Filma o rascunho que espera a Marina: a pergunta, a resposta pronta, as três saídas e o toque
 * em Aprovar. O rascunho só pode ser aprovado uma vez; use `ensaio` para rodar sem clicar.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import { APP, entrar } from '../../demo/entrar.js';
import { abrirTomada } from '../../motor/tomada.js';

const ensaio = process.argv.includes('ensaio');
const { conversas } = JSON.parse(
  readFileSync(path.join(process.env.MKT_CACHE, '../demo/sessoes/e6.json'), 'utf8'),
);
const t = await abrirTomada({
  nome: ensaio ? 'e6-31-ensaio' : 'e6-31-aprovar',
  url: `${APP}${conversas.marina.rota}`,
  aparelho: 'computador',
  tamanho: { width: 460, height: 1180, dpr: 3 },
  sessao: await entrar('e6'),
});
const { page } = t;
const rascunho = page.locator('[data-texto-do-rascunho]').first();
const botao = (name) => page.getByRole('button', { name, exact: true });

await page.getByText('1 resposta para aprovar').click();
await rascunho.waitFor();
await t.gravar();
await t.marca('pergunta', page.getByText('Boa. E dá para receber em duas etapas?').last());
await t.marca('rascunho', rascunho);
await t.marca('selo', page.getByText('Aguardando aprovação').first());
await t.marca('aprovar', botao('Aprovar'));
await t.marca('editar', botao('Editar'));
await t.marca('assumir', botao('Assumir'));
await t.esperar(0.5);
await t.mover(botao('Aprovar'), 0.6);
await t.marca('sobre-aprovar');
await t.esperar(0.4);
await t.mover(botao('Editar'), 0.35);
await t.marca('sobre-editar');
await t.esperar(0.4);
await t.mover(botao('Assumir'), 0.35);
await t.marca('sobre-assumir');
await t.esperar(0.4);
await t.mover(botao('Aprovar'), 0.5);
await t.marca('volta');
await t.esperar(0.4);

if (!ensaio) {
  await t.clicar(botao('Aprovar'), { segundos: 0.05 });
  await t.marca('clicou');
  await t.ate(page.getByText('Rascunho aprovado e enviado.'));
  await t.marca('enviado');
  await t.esperar(2.5);
  await t.marca('mensagem', page.getByText('A gente divide a entrega').last());
  await t.esperar(1);
}

await t.fim();
