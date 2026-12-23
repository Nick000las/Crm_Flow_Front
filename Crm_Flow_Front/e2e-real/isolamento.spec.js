import process from 'node:process';

import { expect, test } from '@playwright/test';

import { entrar, entregarNoWebhook, mensagemDeTexto, URL_DA_API } from './ajuda.js';
import { apiDe } from './infra/api.js';
import { ALFA, BETA } from './infra/empresas.js';

// O mesmo cliente, no mesmo número, fala com as duas empresas.
const DUDA = { de: '5511911110004', nome: 'Duda das Duas' };
const NAO_ENCONTRADO = 404;

const conversaDaDuda = async (api) =>
  (await api.get('/atendimento/conversas')).itens.find(
    ({ contato }) => contato.nomePerfil === DUDA.nome,
  );

test('cada empresa só vê e só alcança o que é dela', async ({ page }) => {
  const [alfa, beta] = [await apiDe(URL_DA_API, ALFA), await apiDe(URL_DA_API, BETA)];

  await entrar(page, BETA);
  await page.goto('/atendimento/inbox');
  await expect(page.getByRole('searchbox', { name: 'Buscar nas conversas' })).toBeVisible();

  for (const [empresa, texto] of [
    [ALFA, 'Segredo contado à Alfa'],
    [BETA, 'Recado para a Beta'],
  ]) {
    const corpo = mensagemDeTexto({ canal: empresa.canal, ...DUDA, texto });

    expect(await entregarNoWebhook(corpo)).toBe(200);
  }

  await expect.poll(async () => Boolean(await conversaDaDuda(alfa))).toBe(true);

  // Na tela da Beta, o mesmo cliente é uma conversa só, com o recado dela.
  const lista = page.getByRole('list', { name: 'Conversas' });

  await expect(lista.getByRole('link', { name: /Duda das Duas/ })).toContainText(
    'Recado para a Beta',
  );

  await expect(lista.getByRole('link')).toHaveCount(1);
  await expect(page.getByText('Segredo contado à Alfa')).toHaveCount(0);

  await page.goto('/agenda');
  await expect(page.getByText(BETA.profissional).first()).toBeVisible();
  await expect(page.getByText(ALFA.profissional)).toHaveCount(0);

  await page.goto(process.env.E2E_LINK_BETA);
  await expect(page.getByRole('button', { name: new RegExp(BETA.servico) })).toBeVisible();
  await expect(page.getByText(ALFA.servico)).toHaveCount(0);

  // Com os ids da Alfa na mão, a API responde à Beta como se não existissem.
  const daAlfa = await conversaDaDuda(alfa);
  const { id: leadDaAlfa } = await alfa.post('/crm/leads', {
    nome: 'Lead só da Alfa',
    email: 'lead@alfa.test',
  });
  const conversa = `/atendimento/conversas/${daAlfa.id}`;
  const lead = `/crm/leads/${leadDaAlfa}`;

  expect(await alfa.status('GET', conversa)).toBe(200);
  expect(await alfa.status('GET', lead)).toBe(200);
  expect(await beta.status('GET', conversa)).toBe(NAO_ENCONTRADO);
  expect(await beta.status('GET', `${conversa}/mensagens`)).toBe(NAO_ENCONTRADO);
  expect(await beta.status('GET', lead)).toBe(NAO_ENCONTRADO);
  expect(await beta.status('PUT', lead, { nome: 'Invadido' })).toBe(NAO_ENCONTRADO);
  expect((await alfa.get(lead)).nome).toBe('Lead só da Alfa');
});
