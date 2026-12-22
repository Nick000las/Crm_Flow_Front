/**
 * @file E2E dos gatilhos por tempo do funil (S3-D01 a S3-D03): a régua D+0, D+3, D+7 nasce
 * desligada e o gatilho por data grava o campo e a direção.
 */
import { expect, test } from '@playwright/test';

import { etapa, resposta, respostaDoQuadro, semAutomacao, usuario } from './helpers/funil.js';

const status = [
  etapa('s1', 'novo', 'Novo', 'aberto'),
  etapa('s2', 'ganho', 'Ganho', 'ganho'),
  etapa('s3', 'perdido', 'Perdido', 'perdido'),
];
const funil = {
  id: 'p1',
  nome: 'Vendas',
  tipo: 'sales',
  position: 0,
  padrao: true,
  ativo: true,
  visivelOperador: true,
  oportunidades: 0,
  automacao: semAutomacao,
  status,
};
const gatilhos = {
  gatilhos: [],
  mensagensPorPessoaPorDia: 2,
  versao: 1,
  atualizadoEm: null,
  atualizadoPor: null,
  opcoes: {
    funis: [
      {
        id: 'p1',
        nome: 'Vendas',
        tipo: 'sales',
        etapas: status.map(({ key, label, category }) => ({
          chave: key,
          nome: label,
          categoria: category,
        })),
      },
    ],
    templates: [{ id: 't1', nome: 'retorno', categoria: 'utility', idioma: 'pt_BR', corpo: 'Oi' }],
    camposDeData: [{ chave: 'proximo_followup', nome: 'Próximo follow-up' }],
    autonomias: [],
    travas: { mensagensPorPessoaTeto: 5, lacoMinutos: 30, aprovacaoHoras: 72 },
  },
};

test('a régua nasce desligada e o gatilho por data grava o campo e a direção', async ({ page }) => {
  const user = { ...usuario('DONO'), modulosAtivos: ['crm', 'kanban_universal', 'automacoes'] };
  let gravado = null;

  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api/, '');
    let data = respostaDoQuadro(path, status);

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/crm/configuracoes/pipelines') {
      data = [funil];
    } else if (path === '/automacoes/gatilhos') {
      data = gatilhos;
    } else if (path === '/automacoes/execucoes') {
      data = { itens: [] };
    } else if (path === '/automacoes/funis/p1/gatilhos') {
      gravado = route.request().postDataJSON();
      data = gatilhos;
    }

    await route.fulfill(resposta(data));
  });

  await page.goto('/crm/negocios?pipeline=p1&editar=funil');

  const painel = page.getByRole('dialog', { name: 'Funil Vendas' });

  await painel.getByRole('tab', { name: 'Automações' }).click();
  await painel.getByRole('button', { name: 'Régua D+0, D+3, D+7' }).click();

  await expect(painel.getByRole('switch', { name: 'Ligado' })).toHaveCount(3);

  for (const chave of await painel.getByRole('switch', { name: 'Ligado' }).all()) {
    await expect(chave).not.toBeChecked();
  }

  await painel.getByRole('button', { name: 'Novo gatilho por data' }).click();
  await expect(painel.getByRole('combobox', { name: 'Campo de data' })).toBeVisible();
  await painel.getByRole('combobox', { name: 'Campo de data' }).click();
  await page.getByRole('option', { name: 'Próximo follow-up' }).click();

  for (const template of await painel.getByRole('combobox', { name: 'Template' }).all()) {
    await template.click();
    await page.getByRole('option', { name: /retorno/ }).click();
  }

  await painel.getByRole('button', { name: 'Salvar gatilhos' }).click();
  await expect.poll(() => gravado).not.toBeNull();

  expect(gravado.gatilhos.map((gatilho) => [gatilho.quando, gatilho.ativo])).toEqual([
    ['ganho', false],
    ['ganho', false],
    ['ganho', false],
    ['data_do_campo', false],
  ]);

  expect(gravado.gatilhos[3]).toMatchObject({
    etapa: '',
    campo: 'proximo_followup',
    direcao: 'antes',
    espera: { quantidade: 3, unidade: 'dias' },
  });
});
