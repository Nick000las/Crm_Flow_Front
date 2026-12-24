/**
 * @file Filma "Criar tarefa" no painel de um negócio: título, dia e hora. O dia é a próxima terça,
 * para a cena poder dizer "Terça, 10h".
 */
import { APP, entrar } from '../../demo/entrar.js';
import { abrirTomada } from '../../motor/tomada.js';

const TERCA = 2;
const t = await abrirTomada({
  nome: 'e2-tarefa',
  url: `${APP}/crm/negocios`,
  aparelho: 'computador',
  tamanho: { width: 440, height: 900, dpr: 2.75 },
  sessao: await entrar('e2'),
});
const { page } = t;
const dia = new Date();

dia.setDate(dia.getDate() + ((TERCA - dia.getDay() + 7) % 7 || 7));

// O ano aceita seis dígitos: sem a seta, a hora entraria nele.
const digitos = [
  ...String(dia.getDate()).padStart(2, '0'),
  ...String(dia.getMonth() + 1).padStart(2, '0'),
  ...String(dia.getFullYear()),
  'ArrowRight',
  ...'1000',
];

// Em tela estreita a coluna da proposta nem é montada: abre o negócio na larga e volta.
await page.setViewportSize({ width: 1500, height: 900 });
await page.getByPlaceholder('Buscar por nome, e-mail ou telefone').fill('César');
await page.getByText('Bancada industrial sob medida').first().click();
await page.getByRole('heading', { name: 'Próxima tarefa' }).waitFor();
await page.setViewportSize({ width: 440, height: 900 });
await page.getByRole('button', { name: 'Criar tarefa' }).click();

const dialogo = page.getByRole('dialog', { name: 'Criar tarefa' });

await dialogo.getByLabel('Título').waitFor();
await t.gravar();
await t.marca('dialogo', dialogo);
await t.esperar(0.2);
await t.digitar('Ligar para o César', 15);
await t.esperar(0.15);
await t.marca('titulo', dialogo.getByLabel('Título'));

const quando = dialogo.getByLabel('Agendada para');

await t.clicar(quando, { segundos: 0.5, desvio: { x: -170, y: 0 }, antes: 0.05 });

for (const [i, digito] of digitos.entries()) {
  if (digito === 'ArrowRight') {
    await t.marca('dia');
  }

  await t.tecla(digito);
  await t.esperar(i % 2 ? 0.07 : 0.03);
}

await t.marca('quando', quando);
await t.esperar(0.3);
await t.marca('criar', dialogo.getByRole('button', { name: 'Criar tarefa' }));
await t.clicar(dialogo.getByRole('button', { name: 'Criar tarefa' }), { segundos: 0.5 });
await t.marca('criou');

await t.ate(
  page
    .getByRole('dialog', { name: 'Bancada industrial sob medida' })
    .getByText('Ligar para o César'),
);

await t.esperar(1.2);
await t.marca('tarefa', page.locator('section', { hasText: 'Próxima tarefa' }).last());
await t.esperar(0.3);
await t.fim();
