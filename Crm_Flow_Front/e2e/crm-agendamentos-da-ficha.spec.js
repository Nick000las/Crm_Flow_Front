/**
 * @file E2E da aba "Agendamentos" da ficha da pessoa (S2-B08) com a API mockada: listar os
 * próximos e o histórico, agendar escolhendo serviço, recurso e horário livre, o "mover
 * oportunidade" opcional (desligado por padrão) e a aba que some sem o módulo agenda.
 */
import { expect, test } from '@playwright/test';

import { etapa, resposta, semAutomacao } from './helpers/funil';

const LEAD = 'lead-1';
const HORA = 3_600_000;
const DIA = 24 * HORA;
const VERSAO = '2026-12-10T12:00:00.000Z';

const usuario = (modulos) => ({
  id: 'u1',
  nome: 'Olívia',
  email: 'olivia@example.test',
  role: 'OPERADOR',
  tenantId: 't1',
  modulosAtivos: modulos,
  featuresAtivas: ['crm.layout', 'agenda.base'],
});

const funil = {
  id: 'p1',
  nome: 'Vendas',
  tipo: 'sales',
  position: 0,
  padrao: true,
  ativo: true,
  visivelOperador: true,
  oportunidades: 1,
  automacao: semAutomacao,
  status: [
    etapa('a1', 'novo', 'Novo', 'aberto'),
    etapa('a2', 'agendado', 'Agendado', 'aberto'),
    etapa('a3', 'ganho', 'Ganho', 'ganho'),
    etapa('a4', 'perdido', 'Perdido', 'perdido'),
  ],
};

function criarEstado() {
  const agora = Date.now();
  const reserva = (id, deslocamento, estado, extra = {}) => ({
    id,
    recursoId: 'rec1',
    recursoNome: 'Dra. Bia',
    servicoId: 'sv1',
    servicoNome: 'Consulta',
    pessoaId: LEAD,
    inicio: new Date(agora + deslocamento).toISOString(),
    fim: new Date(agora + deslocamento + HORA).toISOString(),
    estado,
    expiraEm: null,
    origem: 'equipe',
    criadoPorId: 'u1',
    canceladaEm: null,
    motivoCancelamento: null,
    ...extra,
  });

  return {
    proximas: [reserva('r1', 2 * DIA, 'confirmada')],
    passadas: [reserva('r0', -3 * DIA, 'confirmada')],
    agendamentos: [],
    status: [],
    horario: new Date(agora + 3 * DIA).toISOString(),
  };
}

async function mockApi(page, modulos, estado) {
  const user = usuario(modulos);

  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = req.method();

    if (path === '/auth/session') {
      return route.fulfill(resposta({ accessToken: 'test-access-token', user }));
    }

    if (path === '/me') {
      return route.fulfill(resposta(user));
    }

    if (path === '/auth/preferencias') {
      return route.fulfill(resposta({ menu: { recolhido: false, gruposAbertos: [] } }));
    }

    if (path === '/crm/usuarios') {
      return route.fulfill(resposta([{ id: 'u1', nome: 'Olívia' }]));
    }

    if (path === '/crm/leads/fields') {
      return route.fulfill(resposta([]));
    }

    if (path === '/crm/configuracoes/pipelines') {
      return route.fulfill(resposta([funil]));
    }

    if (path === '/crm/leads/search') {
      return route.fulfill(resposta({ itens: [], total: 0, pagina: 1, tamanho: 25 }));
    }

    if (path === `/crm/leads/${LEAD}`) {
      return route.fulfill(
        resposta({
          id: LEAD,
          nome: 'Ana Souza',
          email: 'ana@exemplo.test',
          telefone: '11999990000',
          usuario_responsavel_id: 'u1',
          origem_codigo: null,
          origem_detalhe: null,
          ultima_interacao_em: VERSAO,
          updated_at: VERSAO,
          created_at: VERSAO,
          ciclo_de_vida: 'oportunidade',
          oportunidades_abertas: 1,
        }),
      );
    }

    if (path === `/crm/leads/${LEAD}/oportunidades`) {
      return route.fulfill(
        resposta([
          {
            id: 'o1',
            leadId: LEAD,
            pipelineId: 'p1',
            origemId: null,
            titulo: 'Plano anual',
            responsavelId: 'u1',
            arquivadaEm: null,
            origemReabertaEm: null,
            criadaEm: VERSAO,
            atualizadaEm: VERSAO,
            status: 'novo',
            categoria: 'aberto',
            etapaNome: 'Novo',
            valor: 1000,
          },
        ]),
      );
    }

    if (path === '/crm/oportunidades/o1/status' && metodo === 'PATCH') {
      estado.status.push(req.postDataJSON());

      return route.fulfill(resposta({ id: 'o1' }));
    }

    if (path === `/agenda/pessoas/${LEAD}/reservas`) {
      return route.fulfill(
        resposta({
          fuso: 'America/Sao_Paulo',
          proximas: estado.proximas,
          passadas: estado.passadas,
        }),
      );
    }

    if (path === '/agenda/servicos') {
      return route.fulfill(
        resposta({
          itens: [
            { id: 'sv1', nome: 'Consulta', duracaoMinutos: 60, ativo: true, recursoIds: ['rec1'] },
          ],
          total: 1,
        }),
      );
    }

    if (path === '/agenda/recursos') {
      return route.fulfill(
        resposta({
          itens: [{ id: 'rec1', nome: 'Dra. Bia', tipo: 'profissional', ativo: true }],
          total: 1,
        }),
      );
    }

    if (path === '/agenda/recursos/rec1/horarios-livres') {
      return route.fulfill(
        resposta({
          fuso: 'America/Sao_Paulo',
          horarios: [
            {
              inicio: estado.horario,
              fim: new Date(Date.parse(estado.horario) + HORA).toISOString(),
              data: estado.horario.slice(0, 10),
            },
          ],
        }),
      );
    }

    if (path === '/agenda/reservas' && metodo === 'POST') {
      const corpo = req.postDataJSON();

      estado.agendamentos.push(corpo);

      return route.fulfill({
        status: 201,
        json: {
          statusCode: 201,
          data: { reserva: { id: 'r2', ...corpo, estado: 'confirmada' }, criada: true },
        },
      });
    }

    if (path.startsWith('/notificacoes')) {
      return route.fulfill(resposta({ itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 }));
    }

    return route.fulfill(resposta([]));
  });
}

async function abrirFicha(page, modulos = ['crm', 'agenda']) {
  const estado = criarEstado();

  await mockApi(page, modulos, estado);
  await page.goto(`/crm/leads/${LEAD}`);

  return estado;
}

const aba = (page) => page.getByRole('tab', { name: 'Agendamentos' });

async function escolherHorario(page) {
  await page.getByRole('button', { name: 'Agendar', exact: true }).click();

  const dialogo = page.getByRole('dialog', { name: 'Agendar' });

  await dialogo.getByLabel('Serviço').click();
  await page.getByRole('option', { name: /Consulta/ }).click();
  await dialogo.locator('[data-horario]').first().click();

  return dialogo;
}

test.describe('aba Agendamentos da ficha', () => {
  test('lista os próximos e o histórico no fuso do tenant', async ({ page }) => {
    await abrirFicha(page);
    await aba(page).click();

    const painel = page.locator('[data-aba-agendamentos]');

    await expect(painel.locator('[data-agendamento="r1"]')).toContainText('Confirmado');
    await expect(painel.locator('[data-agendamento="r1"]')).toContainText('Dra. Bia');
    await expect(painel.locator('[data-agendamento="r0"]')).toContainText('Realizado');
  });

  test('agenda escolhendo serviço, recurso e horário, sem mover a oportunidade por padrão', async ({
    page,
  }) => {
    const estado = await abrirFicha(page);

    await aba(page).click();

    const dialogo = await escolherHorario(page);

    await expect(dialogo.getByRole('checkbox', { name: /Mover a oportunidade/ })).not.toBeChecked();
    await dialogo.getByRole('button', { name: 'Confirmar agendamento' }).click();

    await expect(dialogo).toBeHidden();
    expect(estado.agendamentos).toHaveLength(1);

    expect(estado.agendamentos[0]).toMatchObject({
      recursoId: 'rec1',
      servicoId: 'sv1',
      inicio: estado.horario,
    });

    expect(estado.status).toHaveLength(0);
  });

  test('com a opção marcada, move a oportunidade pelo mesmo caminho do CRM', async ({ page }) => {
    const estado = await abrirFicha(page);

    await aba(page).click();

    const dialogo = await escolherHorario(page);

    await dialogo.getByRole('checkbox', { name: /Mover a oportunidade/ }).click();
    await dialogo.getByRole('combobox', { name: 'Etapa' }).click();
    await page.getByRole('option', { name: 'Agendado' }).click();
    await dialogo.getByRole('button', { name: 'Confirmar agendamento' }).click();

    await expect(dialogo).toBeHidden();
    expect(estado.agendamentos).toHaveLength(1);
    expect(estado.status).toHaveLength(1);
    expect(estado.status[0]).toMatchObject({ status: 'agendado' });
  });

  test('sem o módulo agenda contratado a ficha não mostra agendamentos', async ({ page }) => {
    await abrirFicha(page, ['crm']);

    await expect(page.getByRole('tab', { name: 'Negócios' })).toBeVisible();
    await expect(aba(page)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Agendar', exact: true })).toHaveCount(0);
  });
});
