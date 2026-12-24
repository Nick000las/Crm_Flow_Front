/**
 * @file Tomadas do Reel "Já tentei CRM e não colou": o nome de uma etapa sendo escrito e uma regra
 * de campo por etapa. As duas são filmadas sem salvar. O Início vem da tomada `e1-05-inicio`.
 */
import process from 'node:process';

import { APP, entrar } from '../../demo/entrar.js';
import { abrirTomada } from '../../motor/tomada.js';

const pedidas = process.argv[2]?.split(',') ?? ['etapas', 'regra'];
const abrir = async (nome, rota) =>
  abrirTomada({
    nome,
    url: `${APP}${rota}`,
    sessao: await entrar('e1', 'marcos'),
    aparelho: 'computador',
    tamanho: { width: 480, height: 860, dpr: 3 },
  });

if (pedidas.includes('etapas')) {
  const t = await abrir('e1-06-etapas', '/crm/negocios?editar=funil');
  const { page } = t;

  await page.getByRole('button', { name: /Renomear etapa Qualificação/ }).click();
  await page.keyboard.press('Control+A');
  await t.gravar();

  const campo = page.locator('input:focus');

  await t.marca('campo', campo);
  await t.esperar(0.4);
  await page.keyboard.press('Delete');
  await t.digitar('Visita ao showroom');
  await t.marca('escrita', campo);
  await t.esperar(1);
  await t.fim();
}

if (pedidas.includes('regra')) {
  const t = await abrir('e1-06-regra', '/crm/configuracoes/regras');
  const { page } = t;

  await page.getByRole('button', { name: 'Nova regra' }).click();
  await page.getByRole('combobox', { name: /Exigir o campo/ }).click();
  await page.getByRole('option', { name: 'Segmento', exact: true }).click();
  await t.gravar();

  const caixa = page.getByRole('checkbox', { name: 'Negociação' });

  await t.marca('opcoes', page.getByRole('group', { name: /Para entrar em/ }));
  await t.marca('exigir', page.getByRole('combobox', { name: /Exigir o campo/ }));
  await t.esperar(0.3);
  await t.clicar(caixa, { segundos: 0.7 });
  await t.marca('marcada', caixa);
  await t.esperar(1.2);
  await t.fim();
}
