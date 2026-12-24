/** @file Tomadas do Reel 19: a planilha de 14 colunas passa pelos quatro passos da importação. */
import path from 'node:path';
import process from 'node:process';

import { abrirTomada } from '../../motor/tomada.js';
import {
  api,
  APP,
  encostar,
  JANELA,
  leads,
  sessaoDe,
} from '../24-pov-memoria-da-empresa/empresa-e4.js';
import { gerarPlanilha } from './planilha.js';

const dono = await api('marcos');
const planilha = gerarPlanilha(path.join(process.env.MKT_CACHE, 'clientes-antigos.xlsx'));

/** O que a importação criou sai: dá para gravar de novo e as outras tomadas não mudam. */
async function limpar() {
  for (const { id, email } of await leads(dono)) {
    if (/^[a-z]+[.][a-z]+\d?@exemplo/.test(email ?? '')) {
      await dono.delete(`/crm/leads/${id}`);
    }
  }
}

await limpar();

const abrir = async (nome) =>
  abrirTomada({
    nome,
    url: `${APP}/crm/importar`,
    aparelho: 'estreito',
    tamanho: { ...JANELA, height: 552 },
    sessao: await sessaoDe('marcos'),
  });
const campoDe = (page, coluna) =>
  page.getByLabel(`Campo do CRM para a coluna ${coluna}`, { exact: true });

async function escolher(page, coluna, nome) {
  await campoDe(page, coluna).click();
  await page.getByRole('option', { name: nome, exact: true }).click();
}

async function ateMapear({ page }) {
  await page.locator('input[type=file]').setInputFiles(planilha);
  await campoDe(page, 'Nome').waitFor();
  await escolher(page, 'Origem', 'Origem do lead');
}

{
  const t = await abrir('e4-mapear');
  const { page } = t;

  await ateMapear(t);

  const rolavel = await encostar(page, page.getByRole('table'), 66);

  await t.gravar();
  await t.marca('topo');
  await t.marca('inicio');
  await t.esperar(0.5);
  await t.rolar(210, 0.9, rolavel);
  // O Matiz liga sozinho a coluna "Status" à etapa do funil; aqui ela não serve.
  await t.clicar(campoDe(page, 'Status'), { segundos: 0.6 });
  await t.ate(page.getByRole('option', { name: 'Não importar' }));
  await t.tecla('Home');
  await t.esperar(0.2);
  await t.clicar(page.getByRole('option', { name: 'Não importar' }), { segundos: 0.5 });
  await t.esperar(0.5);

  if (!/Não importar/.test(await campoDe(page, 'Status').innerText())) {
    throw new Error('A coluna Status não mudou para "Não importar"');
  }

  await t.rolar(250, 1.2, rolavel);
  await t.esperar(0.4);
  await t.marca('fim');
  await t.fim();
}

{
  const t = await abrir('e4-revisar');
  const { page } = t;

  await ateMapear(t);
  await escolher(page, 'Status', 'Não importar');
  await page.getByRole('button', { name: 'Validar planilha' }).click();
  await page.getByText('Linhas com problema').waitFor();
  await encostar(page, page.getByText(/válidas de/), 90);
  await t.gravar();
  await t.marca('resumo');
  await t.marca('erros', page.getByRole('table'));
  await t.esperar(0.3);
  await t.fim();
}

{
  const t = await abrir('e4-importados');
  const { page } = t;

  await ateMapear(t);
  await escolher(page, 'Status', 'Não importar');
  await page.getByRole('button', { name: 'Validar planilha' }).click();

  const confirmar = page.getByRole('button', { name: 'Confirmar importação' });

  await confirmar.waitFor();
  await encostar(page, page.getByText(/válidas de/), 90);
  await t.gravar();
  await t.marca('inicio');
  await t.clicar(confirmar, { segundos: 0.6 });
  await t.ate(page.getByText('Importação concluída.'), 20);
  await t.esperar(1);
  await t.marca('fim');
  await t.fim();
}

await limpar();
