import { expect, test } from '@playwright/test';

const user = {
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role: 'DONO',
  tenantId: 't1',
  modulosAtivos: ['atendimento'],
  featuresAtivas: ['atendimento.ia'],
};
const URL_DA_TELA = '/atendimento/configuracoes/horario';
const ROTA = '/atendimento/configuracao/horario';

/** API em memória: o mesmo contrato do back (`/atendimento/configuracao/horario`). */
async function mockApi(page, { semana = [], feriados = [], recusaDaSemana = null } = {}) {
  const estado = {
    fuso: 'America/Manaus',
    semana,
    feriados,
    limites: { intervalosPorDia: 6, feriados: 60, nomeDoFeriado: 80 },
  };
  const gravacoes = [];

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api/, '');
    const grava = request.method() === 'PUT';
    let data = [];

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === ROTA || path === `${ROTA}/feriados`) {
      if (grava) {
        const corpo = request.postDataJSON();

        gravacoes.push({ path, corpo });

        if (path === ROTA && recusaDaSemana) {
          await route.fulfill({
            status: 400,
            json: {
              statusCode: 400,
              error: {
                code: 'VALIDATION_ERROR',
                message: recusaDaSemana,
                fields: { intervalos: [recusaDaSemana] },
              },
            },
          });

          return;
        }

        if (corpo.semana) {
          estado.semana = corpo.semana;
        } else {
          estado.feriados = corpo.feriados.map((item, i) => ({ id: `f${i}`, ...item }));
        }
      }

      data = estado;
    }

    await route.fulfill({ json: data });
  });

  return gravacoes;
}

const dia = (page, nome) => page.getByRole('group', { name: nome, exact: true });

test('monta a semana com dois intervalos, virada de dia e 24:00 e salva', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  const gravacoes = await mockApi(page);

  await page.goto(URL_DA_TELA);

  await expect(page.getByText(/seguem o fuso America\/Manaus/)).toBeVisible();
  await expect(page.getByText(/sempre há alguém da equipe/)).toBeVisible();

  const segunda = dia(page, 'Segunda-feira');

  await page.getByRole('button', { name: 'Adicionar intervalo em Segunda-feira' }).click();
  await segunda.getByLabel('Fim do intervalo 1 de Segunda-feira').fill('12:00');
  await page.getByRole('button', { name: 'Adicionar intervalo em Segunda-feira' }).click();
  await segunda.getByLabel('Início do intervalo 2 de Segunda-feira').fill('13:00');

  await segunda
    .getByRole('checkbox', {
      name: 'Até o fim do dia (24:00) do intervalo 2 de Segunda-feira',
    })
    .click();

  await expect(segunda.getByLabel('Fim do intervalo 2 de Segunda-feira')).toHaveValue('24:00');

  const sabado = dia(page, 'Sábado');

  await page.getByRole('button', { name: 'Adicionar intervalo em Sábado' }).click();
  await sabado.getByLabel('Início do intervalo 1 de Sábado').fill('22:00');
  await sabado.getByLabel('Fim do intervalo 1 de Sábado').fill('02:00');
  await expect(sabado.getByText('Termina no dia seguinte (Domingo).')).toBeVisible();

  // O turno de sábado entra no domingo: sobrepor é recusado antes de ir ao servidor.
  const domingo = dia(page, 'Domingo');

  await page.getByRole('button', { name: 'Adicionar intervalo em Domingo' }).click();
  await domingo.getByLabel('Início do intervalo 1 de Domingo').fill('01:00');
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();

  await expect(
    domingo.getByText('Sobrepõe o turno de Sábado que passa da meia-noite.'),
  ).toBeVisible();

  expect(gravacoes).toEqual([]);

  await page.getByRole('button', { name: 'Remover intervalo 1 de Domingo' }).click();
  await expect(domingo.getByText('Fechado')).toBeVisible();
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();

  await expect(page.getByText('Horário salvo.')).toBeVisible();
  await expect(page.getByText('Alterações não salvas')).toHaveCount(0);

  expect(gravacoes).toEqual([
    {
      path: ROTA,
      corpo: {
        semana: [
          {
            dia: 1,
            intervalos: [
              { inicio: '08:00', fim: '12:00' },
              { inicio: '13:00', fim: '24:00' },
            ],
          },
          { dia: 6, intervalos: [{ inicio: '22:00', fim: '02:00' }] },
        ],
      },
    },
  ]);
});

test('cadastra e remove feriados', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  const gravacoes = await mockApi(page, {
    feriados: [{ id: 'f0', data: '2026-11-02', nome: 'Finados', repetir: false }],
  });

  await page.goto(URL_DA_TELA);

  await page.getByRole('button', { name: 'Adicionar feriado' }).click();
  await expect(page.getByLabel('Data do feriado 2')).toBeFocused();
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(page.getByText('Informe uma data válida.')).toBeVisible();
  await expect(page.getByText('Informe o nome do feriado.')).toBeVisible();
  expect(gravacoes).toEqual([]);

  await page.getByLabel('Data do feriado 2').fill('2026-12-25');
  await page.getByLabel('Nome do feriado 2').fill('Natal');
  await page.getByRole('checkbox', { name: 'Repetir todo ano do feriado 2' }).click();
  await page.getByRole('button', { name: 'Remover feriado 1' }).click();
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();

  await expect(page.getByText('Feriados salvos.')).toBeVisible();

  expect(gravacoes).toEqual([
    {
      path: `${ROTA}/feriados`,
      corpo: { feriados: [{ data: '2026-12-25', nome: 'Natal', repetir: true }] },
    },
  ]);
});

test('mostra a recusa do servidor, mantém o rascunho e avisa ao trocar de seção', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  const recusa = 'Os intervalos do mesmo dia não podem se sobrepor.';

  await mockApi(page, {
    semana: [{ dia: 2, intervalos: [{ inicio: '08:00', fim: '18:00' }] }],
    recusaDaSemana: recusa,
  });

  await page.goto(URL_DA_TELA);

  const fim = page.getByLabel('Fim do intervalo 1 de Terça-feira');

  await fim.fill('17:00');
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: recusa })).toBeVisible();
  await expect(fim).toHaveValue('17:00');

  await page.getByRole('link', { name: 'Como o bot age' }).click();

  const dialog = page.getByRole('alertdialog');

  await expect(dialog.getByText('Descartar alterações não salvas?')).toBeVisible();
  await dialog.getByRole('button', { name: 'Continuar editando' }).click();
  await expect(page).toHaveURL(/\/atendimento\/configuracoes\/horario$/);

  await page.getByRole('button', { name: 'Descartar', exact: true }).click();
  await expect(fim).toHaveValue('18:00');
  await page.getByRole('link', { name: 'Como o bot age' }).click();
  await expect(page).toHaveURL(/\/atendimento\/configuracoes\/autonomia$/);
});

test('no celular a grade cabe na largura da tela', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });

  await mockApi(page, {
    semana: [{ dia: 1, intervalos: [{ inicio: '22:00', fim: '02:00' }] }],
    feriados: [{ id: 'f0', data: '2026-12-25', nome: 'Natal', repetir: true }],
  });

  await page.goto(URL_DA_TELA);

  await expect(page.getByLabel('Nome do feriado 1')).toHaveValue('Natal');

  // O conteúdo rola dentro do shell: mede cada controle em vez da largura do documento.
  const foraDaTela = await page
    .locator('form input:not([aria-hidden="true"]):visible, form button:visible')
    .evaluateAll((itens) =>
      itens.filter((item) => {
        const { left, right } = item.getBoundingClientRect();

        return left < 0 || right > window.innerWidth;
      }),
    );

  expect(foraDaTela).toHaveLength(0);
});
