/**
 * @file E2E do resumo do transbordo (S1-D05, TRA-03) com a API mockada: o atendente abre a
 * conversa que aguarda a equipe e vê motivo, resumo e dados coletados no topo; pede o resumo à
 * IA; conversa sem transbordo não mostra nada.
 */
import { expect, test } from '@playwright/test';

const user = {
  id: 'u1',
  nome: 'Olívia Operadora',
  email: 'olivia@example.test',
  role: 'OPERADOR',
  tenantId: 't1',
  modulosAtivos: ['atendimento'],
  featuresAtivas: ['atendimento.inbox'],
};

const ANA = '11111111-1111-4111-8111-111111111111';
const BRUNO = '22222222-2222-4222-8222-222222222222';
const DESDE = new Date(Date.now() - 60_000).toISOString();
const TRANSBORDO = {
  desde: DESDE,
  gatilho: 'pedido_do_cliente',
  motivo: 'pedido_do_cliente',
  termo: 'atendente',
};

const conversa = (id, nomePerfil, transbordo) => ({
  id,
  status: 'aberta',
  modoIa: 'autopilot',
  canal: { id: 'canal-1', nome: 'WhatsApp Vendas', tipo: 'whatsapp' },
  contato: { id: `contato-${id}`, nomePerfil, telefone: '+5511999990000' },
  pessoa: null,
  responsavel: null,
  ultimaMensagem: null,
  atividadeEm: DESDE,
  criadaEm: DESDE,
  janelaAbertaAte: null,
  transbordo,
});

const RESUMO = {
  transbordo: TRANSBORDO,
  intencao: 'orcamento',
  resumo: { origem: 'mensagens', linhas: ['quero falar com um atendente'] },
  podeResumirComIa: true,
  dados: {
    situacao: 'ok',
    itens: [{ chave: 'cidade', rotulo: 'Cidade', tipo: 'texto', valor: 'Itu' }],
  },
};

async function abrirConversa(page, conversaId) {
  const chamadas = [];
  const conversas = {
    [ANA]: conversa(ANA, 'Ana no WhatsApp', TRANSBORDO),
    [BRUNO]: conversa(BRUNO, 'Bruno WhatsApp', null),
  };

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, '');
    const daConversa = path.match(/^\/atendimento\/conversas\/([^/]+)(?:\/(.+))?$/);
    let data = [];

    if (path === '/auth/session') {
      data =
        url.searchParams.get('scope') === 'admin'
          ? { accessToken: null, user: null }
          : { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/auth/settings') {
      data = { email: user.email, mfaEnabled: false, mfa: { enabled: false } };
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/atendimento/conversas') {
      data = { itens: Object.values(conversas), proximoCursor: null };
    } else if (daConversa) {
      const [, id, sufixo] = daConversa;

      if (!sufixo) {
        data = conversas[id];
      } else if (sufixo === 'mensagens') {
        data = { itens: [], proximoCursor: null };
      } else if (sufixo === 'lida') {
        data = { marcada: true };
      } else if (sufixo === 'resumo-do-transbordo') {
        chamadas.push(`${request.method()} ${id}`);

        data =
          request.method() === 'POST'
            ? {
                ...RESUMO,
                resumo: { origem: 'ia', linhas: ['Cliente quer um orçamento.'] },
                podeResumirComIa: false,
              }
            : RESUMO;
      }
    }

    await route.fulfill({ status: 200, json: { statusCode: 200, data } });
  });

  // Socket de tempo real fora do teste.
  await page.routeWebSocket(/\/socket\.io\//, () => {});
  await page.goto(`/atendimento/inbox?conversa=${conversaId}`);

  return chamadas;
}

test('o atendente vê motivo, resumo e dados no topo e pede o resumo à IA', async ({ page }) => {
  const chamadas = await abrirConversa(page, ANA);
  const painel = page.getByRole('region', { name: 'Resumo para o atendimento' });

  await expect(painel).toContainText('O cliente pediu atendimento humano (termo "atendente")');
  await expect(painel).toContainText('Intenção: Orçamento');
  await expect(painel).toContainText('quero falar com um atendente');
  await expect(painel).toContainText('Cidade:Itu');
  expect(chamadas).not.toContain(`POST ${ANA}`);

  await painel.getByRole('button', { name: 'Resumir com IA' }).click();

  await expect(painel).toContainText('Cliente quer um orçamento.');
  await expect(painel.getByRole('button', { name: 'Resumir com IA' })).toHaveCount(0);

  await painel.getByRole('button', { name: 'Ocultar resumo' }).click();
  await expect(painel.getByText('Cliente quer um orçamento.')).toBeHidden();
  await expect(painel.getByRole('button', { name: 'Mostrar resumo' })).toBeVisible();
});

test('conversa sem transbordo não mostra o resumo nem o busca', async ({ page }) => {
  const chamadas = await abrirConversa(page, BRUNO);

  await expect(page.getByRole('heading', { name: 'Bruno WhatsApp' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Resumo para o atendimento' })).toHaveCount(0);
  expect(chamadas).toEqual([]);
});
