/**
 * @file E2E da S2-010: dias para esfriar e probabilidade de cada etapa se editam num lugar só, o
 * editor de funil. Configurações → Inatividade só mostra o resumo, e Funis nem mostra; as duas
 * levam ao editor pelo link "Editar no funil"; o painel da etapa nunca manda `staleDays` da etapa que não mudou. Back
 * falso com estado, sem servidor real.
 */
import { expect, test } from '@playwright/test';

import { etapa, resposta, respostaDoQuadro, semAutomacao, usuario } from './helpers/funil';

const PIPELINE = '/crm/configuracoes/pipelines';
const INATIVIDADE = '/crm/configuracoes/inatividade';

function mockApi(page) {
  const chamadas = [];
  const user = { ...usuario('DONO'), featuresAtivas: ['crm.layout', 'crm.inatividade'] };
  const status = [
    etapa('s1', 'novo', 'Novo', 'aberto', { position: 0, probabilidadePadrao: 10, staleDays: 7 }),
    etapa('s2', 'proposta', 'Proposta', 'aberto', {
      position: 1,
      probabilidadePadrao: 50,
      staleDays: null,
    }),
    etapa('s3', 'ganho', 'Ganho', 'ganho', { position: 2, probabilidadePadrao: 100 }),
    etapa('s4', 'perdido', 'Perdido', 'perdido', { position: 3, probabilidadePadrao: 0 }),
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

  page.route('**/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace(/^\/api/, '');
    const corpo = req.postDataJSON?.() ?? null;

    if (req.method() !== 'GET') {
      chamadas.push({ metodo: req.method(), path, corpo });
    }

    if (path === '/auth/session') {
      return route.fulfill(resposta({ accessToken: 'test-access-token', user }));
    }

    if (path === '/me') {
      return route.fulfill(resposta(user));
    }

    if (path === PIPELINE) {
      return route.fulfill(resposta([funil]));
    }

    if (path === INATIVIDADE && req.method() === 'GET') {
      return route.fulfill(
        resposta(
          status.map(({ id, key, label, color, category, ativo, staleDays }) => ({
            id,
            key,
            label,
            color,
            category,
            ativo,
            dias: staleDays ?? null,
          })),
        ),
      );
    }

    if (req.method() === 'PUT' && path.startsWith(`${PIPELINE}/p1/status/`)) {
      const alvo = status.find((item) => path.endsWith(`/${item.id}`));
      const { staleDays, ...resto } = corpo;

      Object.assign(alvo, resto, staleDays === undefined ? {} : { staleDays });

      // Como o back: a resposta de escrita não traz `staleDays`.
      return route.fulfill(resposta({ ...alvo, staleDays: undefined }));
    }

    if (path === '/crm/configuracoes/listas') {
      return route.fulfill(resposta({ status: [], motivo_perda: [] }));
    }

    return route.fulfill(resposta(respostaDoQuadro(path, status)));
  });

  return { chamadas };
}

const editor = (page) => page.getByRole('dialog', { name: 'Funil Vendas' });

test('Inatividade só mostra os dias e leva ao editor do funil', async ({ page }) => {
  const { chamadas } = mockApi(page);

  await page.goto(`${INATIVIDADE}`);

  const lista = page.getByRole('list', { name: 'Dias sem interação por etapa' });

  await expect(lista.getByText('Esfria após 7 dias')).toBeVisible();
  await expect(lista.getByText('Não esfria', { exact: true })).toBeVisible();
  await expect(lista.getByText('Etapa final não esfria')).toHaveCount(2);

  // Nada editável aqui: nem campo de dias, nem liga/desliga por etapa, nem salvar.
  await expect(lista.getByRole('textbox')).toHaveCount(0);
  await expect(lista.getByRole('switch')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Salvar/ })).toHaveCount(0);

  await page.getByRole('link', { name: 'Editar no funil Vendas' }).click();

  await expect(page).toHaveURL(/\/crm\/configuracoes\/pipelines\?pipeline=p1&editar=funil$/);
  await expect(editor(page)).toBeVisible();
  expect(chamadas).toEqual([]);
});

test('o editor é o único lugar que grava, e só manda o que mudou', async ({ page }) => {
  const { chamadas } = mockApi(page);

  await page.goto(`${PIPELINE}?pipeline=p1&editar=funil`);

  const painel = editor(page);

  await painel.getByRole('button', { name: 'Editar etapa Proposta' }).click();
  await painel.getByLabel('Esfria após (dias)').fill('5');
  await painel.getByRole('button', { name: 'Salvar etapa' }).click();

  await expect.poll(() => chamadas.length).toBe(1);

  expect(chamadas[0]).toEqual({
    metodo: 'PUT',
    path: `${PIPELINE}/p1/status/s2`,
    corpo: { staleDays: 5 },
  });

  // Renomear a etapa que já esfria não manda os dias (nem null).
  await painel.getByRole('button', { name: 'Editar etapa Novo' }).click();
  await painel.getByRole('textbox', { name: /^Nome da etapa/ }).fill('Entrada');
  await painel.getByRole('button', { name: 'Salvar etapa' }).click();

  await expect.poll(() => chamadas.length).toBe(2);
  expect(chamadas[1].corpo).toEqual({ label: 'Entrada' });

  await page.keyboard.press('Escape');
  await expect(painel).toBeHidden();

  await page.goto(INATIVIDADE);

  const lista = page.getByRole('list', { name: 'Dias sem interação por etapa' });

  await expect(lista.getByText('Esfria após 5 dias')).toBeVisible();
  await expect(lista.getByText('Esfria após 7 dias')).toBeVisible();
});

test('Funis não mostra nem edita probabilidade e dias: só o link para o editor', async ({
  page,
}) => {
  mockApi(page);

  await page.goto(`${PIPELINE}?pipeline=p1`);

  const tabela = page.getByRole('table');

  await expect(tabela.getByText('Proposta')).toBeVisible();
  await expect(tabela.getByRole('columnheader', { name: 'Esfria após' })).toHaveCount(0);
  await expect(tabela.getByRole('columnheader', { name: 'Probabilidade' })).toHaveCount(0);
  await expect(tabela.getByText('Esfria após 7 dias')).toHaveCount(0);
  await expect(tabela.getByText('50%')).toHaveCount(0);
  await expect(tabela.getByRole('textbox')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Editar no funil' })).toBeVisible();

  await page.getByRole('button', { name: 'Nova etapa' }).click();

  const dialogo = page.getByRole('dialog', { name: 'Nova opção' });

  await expect(dialogo).toBeVisible();
  await expect(dialogo.getByLabel('Probabilidade (%)')).toHaveCount(0);
  await expect(dialogo.getByLabel('Esfria após (dias)')).toHaveCount(0);
  await expect(dialogo.getByText(/se editam no editor do funil/)).toBeVisible();
});

test('texto para o cliente: só em etapa aberta, vazio por padrão, grava e apaga', async ({
  page,
}) => {
  const { chamadas } = mockApi(page);

  await page.goto(`${PIPELINE}?pipeline=p1&editar=funil`);

  const painel = editor(page);
  const texto = painel.getByLabel('Texto para o cliente');
  const salvar = painel.getByRole('button', { name: 'Salvar etapa' });

  await painel.getByRole('button', { name: 'Editar etapa Proposta' }).click();
  await expect(texto).toHaveValue('');
  await texto.fill('  Estamos preparando sua proposta.  ');
  await salvar.click();

  await expect.poll(() => chamadas.length).toBe(1);
  expect(chamadas[0].corpo).toEqual({ textoPublico: 'Estamos preparando sua proposta.' });

  await painel.getByRole('button', { name: 'Editar etapa Proposta' }).click();
  await expect(texto).toHaveValue('Estamos preparando sua proposta.');
  await texto.fill('');
  await salvar.click();

  await expect.poll(() => chamadas.length).toBe(2);
  expect(chamadas[1].corpo).toEqual({ textoPublico: null });

  await painel.getByRole('button', { name: 'Editar etapa Ganho' }).click();
  await expect(salvar).toBeVisible();
  await expect(texto).toHaveCount(0);
});
