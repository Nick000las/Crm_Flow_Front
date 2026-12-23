/**
 * @file E2E da anamnese pela conversa (S2-E02, CRM-08) com a API mockada: enviar pelo menu da
 * conversa (com o formulário sugerido e o teclado), a janela de 24 h fechada (ação desabilitada
 * com explicação), o reaproveitamento de 10 min, e a faixa com as situações "enviada",
 * "preenchida em <data>" e "expirada" em linguagem simples.
 */
import { expect, test } from '@playwright/test';

const ANA = '11111111-1111-4111-8111-111111111111';
const BRUNO = '22222222-2222-4222-8222-222222222222';
const PESSOA_ANA = '33333333-3333-4333-8333-333333333333';
const PESSOA_BRUNO = '44444444-4444-4444-8444-444444444444';
const ANAMNESE = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const PESQUISA = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const HORA = 3_600_000;
const DATA_DO_ENVIO = '2026-12-12T15:00:00.000Z';
const DATA_DO_PREENCHIMENTO = '2026-12-10T12:00:00.000Z';

const usuario = (role) => ({
  id: 'u1',
  nome: 'Olívia',
  email: 'olivia@example.test',
  role,
  tenantId: 't1',
  modulosAtivos: ['atendimento', 'crm'],
  featuresAtivas: ['atendimento.inbox', 'crm.formularios'],
});

function criarBackend(role) {
  const agora = Date.now();
  const conversa = (id, nome, { pessoa = null, janelaAberta = true } = {}) => ({
    id,
    status: 'aberta',
    modoIa: 'shadow',
    canal: { id: 'canal-1', nome: 'WhatsApp', tipo: 'whatsapp' },
    contato: { id: `c-${id}`, nomePerfil: nome, telefone: '+5511999990000' },
    pessoa,
    responsavel: null,
    ultimaMensagem: {
      id: `m-${id}`,
      direcao: 'entrada',
      tipo: 'texto',
      resumo: 'Oi',
      statusEntrega: null,
      envioEstado: null,
      em: new Date(agora - HORA).toISOString(),
    },
    atividadeEm: new Date(agora - HORA).toISOString(),
    criadaEm: new Date(agora - HORA).toISOString(),
    janelaAbertaAte: janelaAberta ? new Date(agora + 20 * HORA).toISOString() : null,
    transbordo: null,
    rascunhoPendenteId: null,
    etiquetas: [],
  });

  const backend = {
    usuario: usuario(role),
    formularios: [
      { id: PESQUISA, nome: 'Pesquisa de satisfação', descricao: null, validadeDias: 7 },
      { id: ANAMNESE, nome: 'Anamnese', descricao: null, validadeDias: 7 },
    ],
    formulariosComFlagDesligada: false,
    envios: {},
    chamadas: [],
    reaproveitar: false,
    conversas: {
      [ANA]: conversa(ANA, 'Ana Souza', { pessoa: { id: PESSOA_ANA, nome: 'Ana Souza' } }),
      [BRUNO]: conversa(BRUNO, 'Bruno Lima', {
        pessoa: { id: PESSOA_BRUNO, nome: 'Bruno Lima' },
        janelaAberta: false,
      }),
    },
  };

  backend.envios[ANA] = [
    {
      id: 'e-1',
      formulario: { id: ANAMNESE, nome: 'Anamnese' },
      situacao: 'preenchida',
      enviadaEm: '2026-12-01T12:00:00.000Z',
      preenchidaEm: DATA_DO_PREENCHIMENTO,
      expiraEm: '2026-12-08T12:00:00.000Z',
      mensagemId: 'm-1',
    },
    {
      id: 'e-2',
      formulario: { id: PESQUISA, nome: 'Pesquisa de satisfação' },
      situacao: 'expirada',
      enviadaEm: '2026-11-01T12:00:00.000Z',
      preenchidaEm: null,
      expiraEm: '2026-11-08T12:00:00.000Z',
      mensagemId: 'm-2',
    },
  ];

  return backend;
}

const erro = (status, code, message) => ({
  status,
  json: { statusCode: status, error: { code, message } },
});

async function mockApi(page, backend) {
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = request.method();
    let data = [];
    let status = 200;
    const envios = path.match(/^\/atendimento\/conversas\/([^/]+)\/formularios$/);
    const daConversa = path.match(/^\/atendimento\/conversas\/([^/]+)(\/[a-z]+)?$/);

    const resumoDaPessoa = path.match(/^\/crm\/leads\/([^/]+)\/resumo-para-conversa$/);
    const reservasDaPessoa = path.match(/^\/agenda\/pessoas\/([^/]+)\/reservas$/);

    if (path === '/auth/session') {
      data =
        url.searchParams.get('scope') === 'admin'
          ? { accessToken: null, user: null }
          : { accessToken: 'test-access-token', user: backend.usuario };
    } else if (path === '/me') {
      data = backend.usuario;
    } else if (path === '/auth/settings') {
      data = { email: backend.usuario.email, mfaEnabled: false, mfa: { enabled: false } };
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/crm/formularios/disponiveis') {
      if (backend.formulariosComFlagDesligada) {
        await route.fulfill(erro(403, 'FEATURE_NOT_ENABLED', 'Recurso não contratado'));

        return;
      }

      data = backend.formularios;
    } else if (resumoDaPessoa) {
      data = {
        id: resumoDaPessoa[1],
        nome: 'Pessoa',
        telefone: null,
        etiquetas: [],
        oportunidades: [],
      };
    } else if (reservasDaPessoa) {
      data = { proximas: [], fuso: 'America/Sao_Paulo' };
    } else if (envios && metodo === 'GET') {
      data = backend.envios[envios[1]] ?? [];
    } else if (envios && metodo === 'POST') {
      const corpo = request.postDataJSON();
      const conversaId = envios[1];
      const alvo = backend.conversas[conversaId];

      backend.chamadas.push(['POST', path, corpo]);

      if (!alvo.janelaAbertaAte) {
        await route.fulfill(
          erro(422, 'JANELA_FECHADA', 'Fora da janela de 24 horas: só mensagem de modelo.'),
        );

        return;
      }

      if (backend.reaproveitar) {
        data = {
          envio: backend.envios[conversaId][0],
          reaproveitado: true,
        };

        status = 200;
      } else {
        const formulario = backend.formularios.find((f) => f.id === corpo.formularioId);
        const novo = {
          id: `e-${(backend.envios[conversaId] ?? []).length + 10}`,
          formulario: { id: formulario.id, nome: formulario.nome },
          situacao: 'enviada',
          enviadaEm: DATA_DO_ENVIO,
          preenchidaEm: null,
          expiraEm: '2026-12-19T15:00:00.000Z',
          mensagemId: 'm-novo',
        };

        backend.envios[conversaId] = [novo, ...(backend.envios[conversaId] ?? [])];
        status = 201;
        data = { envio: novo, reaproveitado: false };
      }
    } else if (path === '/atendimento/conversas') {
      data = {
        itens: Object.values(backend.conversas),
        proximoCursor: null,
      };
    } else if (path === '/atendimento/conversas/contagens') {
      data = {
        minhas: 0,
        semDono: 2,
        comBot: 0,
        aguardandoHumano: 0,
        aguardandoAprovacao: 0,
        encerradas: 0,
      };
    } else if (path === '/atendimento/etiquetas') {
      data = { itens: [], limite: 50 };
    } else if (daConversa) {
      const [, id, sufixo] = daConversa;

      if (!sufixo) {
        data = backend.conversas[id];
      } else if (sufixo === '/mensagens') {
        data = { itens: [], proximoCursor: null };
      } else if (sufixo === '/rascunho') {
        data = { rascunho: null };
      } else if (sufixo === '/historico') {
        data = { itens: [] };
      } else if (sufixo === '/lida') {
        data = { marcada: true };
      }
    }

    await route.fulfill({ status, json: { statusCode: status, data } });
  });

  await page.routeWebSocket(/\/socket\.io\//, (ws) => {
    ws.send(
      `0${JSON.stringify({ sid: 'eio-1', upgrades: [], pingInterval: 25000, pingTimeout: 60000, maxPayload: 1000000 })}`,
    );

    ws.onMessage((pacote) => {
      if (typeof pacote === 'string' && pacote.startsWith('40/atendimento')) {
        ws.send(`40/atendimento,${JSON.stringify({ sid: 'socket-1' })}`);
      }
    });
  });
}

async function abrirConversa(page, role, nome, preparar = () => {}) {
  const backend = criarBackend(role);

  preparar(backend);
  await mockApi(page, backend);
  await page.goto('/atendimento/inbox');

  await page
    .getByRole('list', { name: 'Conversas' })
    .getByRole('link', { name: new RegExp(nome) })
    .click();

  return backend;
}

const faixa = (page) => page.getByRole('region', { name: 'Anamneses enviadas' });
const menuDaConversa = (page) => page.getByRole('button', { name: 'Mais ações da conversa' });

test.describe('anamnese pela conversa (S2-E02)', () => {
  test('envia o formulário sugerido pelo menu e a faixa mostra "enviada"', async ({ page }) => {
    const backend = await abrirConversa(page, 'OPERADOR', 'Ana Souza');

    await expect(faixa(page).getByText('Anamnese preenchida em 10/12/2026')).toBeVisible();
    await expect(faixa(page).getByText('Link da anamnese expirou')).toBeVisible();

    await menuDaConversa(page).click();
    await page.getByRole('menuitem', { name: 'Enviar anamnese' }).click();

    const dialogo = page.getByRole('dialog', { name: 'Enviar anamnese' });

    await expect(dialogo).toBeVisible();
    // O nome com "anamnese" vem marcado, mesmo sendo o segundo da lista.
    await expect(dialogo.getByLabel('Formulário')).toHaveValue(ANAMNESE);

    await dialogo.getByRole('button', { name: 'Enviar', exact: true }).click();

    await expect(dialogo).toBeHidden();
    await expect(faixa(page).getByText('Anamnese enviada em 12/12/2026')).toBeVisible();

    expect(backend.chamadas.at(-1)).toEqual([
      'POST',
      `/atendimento/conversas/${ANA}/formularios`,
      {
        formularioId: ANAMNESE,
      },
    ]);
  });

  test('pelo teclado: abre o menu, escolhe a ação e confirma sem mouse', async ({ page }) => {
    await abrirConversa(page, 'DONO', 'Ana Souza');

    await menuDaConversa(page).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('menuitem', { name: 'Enviar anamnese' }).focus();
    await page.keyboard.press('Enter');

    const dialogo = page.getByRole('dialog', { name: 'Enviar anamnese' });

    await expect(dialogo).toBeVisible();
    await dialogo.getByLabel('Formulário').focus();
    await page.keyboard.press('Tab');
    await page.getByRole('button', { name: 'Enviar', exact: true }).focus();
    await page.keyboard.press('Enter');

    await expect(dialogo).toBeHidden();
    await expect(faixa(page).getByText('Anamnese enviada em 12/12/2026')).toBeVisible();
  });

  test('fora da janela de 24 h a ação fica desabilitada e explica o motivo', async ({ page }) => {
    await abrirConversa(page, 'OPERADOR', 'Bruno Lima');

    await menuDaConversa(page).click();

    const acao = page.getByRole('menuitem', { name: 'Enviar anamnese' });

    await expect(acao).toHaveAttribute('aria-disabled', 'true');
    await expect(page.getByText(/há mais de 24 horas: ele precisa escrever/)).toBeVisible();
  });

  test('um envio repetido em 10 min avisa e não fecha o diálogo', async ({ page }) => {
    const backend = await abrirConversa(page, 'OPERADOR', 'Ana Souza', (b) => {
      b.reaproveitar = true;
    });

    await menuDaConversa(page).click();
    await page.getByRole('menuitem', { name: 'Enviar anamnese' }).click();

    const dialogo = page.getByRole('dialog', { name: 'Enviar anamnese' });

    await dialogo.getByRole('button', { name: 'Enviar', exact: true }).click();

    await expect(dialogo.getByRole('status')).toContainText('Aguarde 10 minutos');
    await expect(dialogo).toBeVisible();
    expect(backend.chamadas).toHaveLength(1);
  });

  test('sem pessoa do CRM, a ação explica que é preciso vincular a pessoa', async ({ page }) => {
    await abrirConversa(page, 'OPERADOR', 'Bruno Lima', (b) => {
      b.conversas[BRUNO].pessoa = null;
      b.conversas[BRUNO].janelaAbertaAte = new Date(Date.now() + HORA).toISOString();
    });

    await menuDaConversa(page).click();

    await expect(page.getByRole('menuitem', { name: 'Enviar anamnese' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );

    await expect(page.getByText(/Vincule a pessoa do CRM/)).toBeVisible();
  });
});
