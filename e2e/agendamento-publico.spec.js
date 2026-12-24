/**
 * @file E2E do link público de agendamento com a API simulada: abre na primeira semana com horário sem
 * passar do limite de leituras, avisa quando não há vaga e entrega o horário para o calendário.
 */
import { readFile } from 'node:fs/promises';

import { expect, test } from '@playwright/test';

import { resposta } from './helpers/funil';

const TOKEN = 'a'.repeat(43);
const MS_POR_DIA = 86_400_000;
const AGORA = '2030-03-11T12:00:00.000Z';
const HOJE = '2030-03-11';

const somarDias = (data, dias) =>
  new Date(Date.parse(`${data}T00:00:00Z`) + dias * MS_POR_DIA).toISOString().slice(0, 10);

/** @param {{ semanaComVaga?: number | null, falha?: boolean }} opcoes `null` = nenhuma semana tem vaga */
async function abrir(page, opcoes = {}) {
  const estado = { semanaComVaga: 2, falha: false, leituras: [], reservas: [], ...opcoes };

  await page.clock.setFixedTime(new Date(AGORA));

  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace(/^\/api/, '');

    if (path === `/public/agendar/${TOKEN}`) {
      return route.fulfill(
        resposta({
          empresa: { nome: 'Salão da Bia' },
          escopo: { tipo: 'empresa', nome: null },
          fuso: 'America/Sao_Paulo',
          servicos: [{ id: 'sv1', nome: 'Corte', duracaoMinutos: 45 }],
          aviso: { versao: 1, texto: 'Usamos seu nome e telefone só para marcar este horário.' },
          listaDeEspera: null,
        }),
      );
    }

    if (path.endsWith('/horarios')) {
      const de = url.searchParams.get('de');

      estado.leituras.push(de);

      if (estado.falha) {
        return route.fulfill({
          status: 429,
          json: { statusCode: 429, error: { code: 'RATE_LIMITED', message: 'Aguarde.' } },
        });
      }

      const comVaga =
        estado.semanaComVaga !== null && de === somarDias(HOJE, estado.semanaComVaga * 7);
      const data = somarDias(de, 1);

      return route.fulfill(
        resposta({
          fuso: 'America/Sao_Paulo',
          horarios: comVaga
            ? ['09:00', '10:00'].map((hora) => ({
                inicio: new Date(`${data}T${hora}:00-03:00`).toISOString(),
                data,
                hora,
                recursoId: 'rec1',
                recursoNome: 'Bia',
                recursoTipo: 'profissional',
              }))
            : [],
        }),
      );
    }

    if (path.endsWith('/reservas')) {
      estado.reservas.push(req.postDataJSON());

      return route.fulfill({ status: 201, json: { statusCode: 201, data: { agendado: true } } });
    }

    return route.fulfill(resposta({ accessToken: null, user: null }));
  });

  await page.goto(`/agendar/${TOKEN}`);

  return estado;
}

test.describe('Link público de agendamento', () => {
  test('abre na primeira semana com horário, lendo só até ela', async ({ page }) => {
    const estado = await abrir(page);

    await expect(
      page.getByText('Próximo horário livre: terça-feira, 26/03, às 09:00.'),
    ).toBeVisible();

    await expect(page.getByRole('button', { name: /09:00/ })).toBeVisible();
    expect(new Set(estado.leituras)).toEqual(new Set([HOJE, '2030-03-18', '2030-03-25']));

    // Voltar a uma semana já lida não gasta outra leitura.
    const antes = estado.leituras.length;

    await page.getByRole('button', { name: 'Semana anterior' }).click();
    await expect(page.getByText('Nenhum horário livre nesta semana.')).toBeVisible();
    expect(estado.leituras).toHaveLength(antes);

    await page.getByRole('button', { name: 'Ver próximo horário livre' }).click();
    await expect(page.getByRole('button', { name: /09:00/ })).toBeVisible();
    expect(estado.leituras).toHaveLength(antes);
  });

  test('procura quatro semanas sozinha e as outras só quando a pessoa pede', async ({ page }) => {
    const estado = await abrir(page, { semanaComVaga: null });

    await expect(page.getByText('Nenhum horário livre nesta semana.')).toBeVisible();
    expect(new Set(estado.leituras).size).toBe(4);

    await page.getByRole('button', { name: 'Ver próximo horário livre' }).click();
    await expect(page.getByText('Nenhum horário livre nas próximas semanas.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ver próximo horário livre' })).toHaveCount(0);
    expect(new Set(estado.leituras).size).toBe(8);
  });

  test('com o limite de leituras atingido, para e oferece tentar de novo', async ({ page }) => {
    const estado = await abrir(page, { falha: true });

    await expect(page.getByText(/Muitas tentativas/)).toBeVisible();
    expect(new Set(estado.leituras).size).toBe(1);

    estado.falha = false;
    estado.semanaComVaga = 0;
    await page.getByRole('button', { name: 'Tentar de novo' }).click();
    await expect(page.getByRole('button', { name: /09:00/ })).toBeVisible();
  });

  test('depois de agendar, baixa o horário para o calendário', async ({ page }) => {
    const estado = await abrir(page, { semanaComVaga: 0 });

    await page.getByRole('button', { name: /10:00/ }).click();
    await page.getByLabel(/^Nome/).fill('Clara Nunes');
    await page.getByLabel(/^WhatsApp com DDD/).fill('11955554444');
    await page.getByRole('checkbox', { name: /aviso de privacidade/ }).click();
    await page.getByRole('button', { name: 'Agendar', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Horário agendado!' })).toBeVisible();
    expect(estado.reservas).toHaveLength(1);

    const espera = page.waitForEvent('download');

    await page.getByRole('button', { name: 'Adicionar ao calendário' }).click();

    const arquivo = await espera;
    const conteudo = await readFile(await arquivo.path(), 'utf8');

    expect(arquivo.suggestedFilename()).toBe('agendamento.ics');
    expect(conteudo).toContain('SUMMARY:Corte - Salão da Bia');
    expect(conteudo).toContain('DTSTART:20300312T130000Z');
    expect(conteudo).toContain('DTEND:20300312T134500Z');
  });

  test('no celular de 390 px não rola na horizontal', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await abrir(page);
    await expect(page.getByRole('button', { name: /09:00/ })).toBeVisible();

    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
  });
});
