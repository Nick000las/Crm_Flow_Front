import { expect, test } from '@playwright/test';

import { entrar, entregarNoWebhook, mensagemDeTexto } from './ajuda.js';
import { GAMA } from './infra/empresas.js';

test('lead vira negócio, é ganho e aparece nos resultados', async ({ page }) => {
  await entrar(page, GAMA);
  await page.getByRole('link', { name: 'Novo lead' }).click();
  await page.getByLabel('Nome').fill('Nina Negócio');
  await page.getByLabel('Telefone').fill('(11) 91111-0003');
  await page.getByRole('button', { name: 'Criar lead' }).click();
  await expect(page.getByRole('link', { name: 'Abrir Nina Negócio' })).toBeVisible();

  // A mesma pessoa fala no WhatsApp: é o que liga o negócio aos números do atendimento.
  const mensagem = mensagemDeTexto({
    canal: GAMA.canal,
    de: '5511911110003',
    nome: 'Nina no WhatsApp',
    texto: 'Quero fechar!',
  });

  expect(await entregarNoWebhook(mensagem)).toBe(200);

  await page.goto('/crm/negocios');
  await page.getByRole('button', { name: 'Nina Negócio', exact: true }).click();
  await page.getByRole('button', { name: 'Preencher negócio' }).click();

  const edicao = page.getByRole('dialog', { name: 'Editar negócio' });

  await edicao.getByLabel('Título').fill('Contrato da Nina');
  await edicao.getByLabel('Valor').fill('1500,00');
  await edicao.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(edicao).toBeHidden();
  await page.getByRole('button', { name: 'Ganhou' }).click();
  await expect(page.getByText('Ganhou: "Contrato da Nina" foi para Ganho.')).toBeVisible();

  await page.goto('/crm/negocios?visao=lista');

  const linha = page.getByRole('row', { name: /Contrato da Nina/ });

  await expect(linha).toContainText('Ganho');
  await expect(linha).toContainText('R$ 1.500,00');

  // Previsão de vendas: o mês atual abre a lista com o que foi realizado.
  await page.goto('/crm/forecast');

  await page
    .getByRole('group', { name: 'Meses da previsão de vendas' })
    .getByRole('button', { name: /Atual/ })
    .click();

  await page.getByRole('tab', { name: 'Realizado' }).click();
  await expect(page.getByRole('row', { name: /Nina Negócio/ })).toContainText('R$ 1.500,00');

  // Números do atendimento: uma venda só, sem contar o card que o Pós-venda ganhou.
  await page.goto('/atendimento/metricas');

  await expect(page.getByRole('region', { name: 'Resumo do período' })).toContainText(
    '1 oportunidades criadas · 1 ganhas',
  );

  // A Início não mostra valores: leva de volta ao funil em que a venda foi feita.
  await page.goto('/dashboard');

  await page
    .getByRole('region', { name: 'Continue de onde parou' })
    .getByRole('link', { name: /Vendas/ })
    .click();

  await expect(page).toHaveURL(/\/crm\/negocios\?pipeline=/);
});
