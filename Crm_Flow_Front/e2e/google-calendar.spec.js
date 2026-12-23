import { expect, test } from '@playwright/test';

const dono = {
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role: 'DONO',
  tenantId: 't1',
  modulosAtivos: ['agenda'],
  featuresAtivas: ['agenda.base'],
};
const RECURSOS = [
  { id: 'r1', tipo: 'profissional', nome: 'Ana Souza', usuarioId: 'u1', ativo: true },
  { id: 'r2', tipo: 'sala', nome: 'Sala 1', usuarioId: null, ativo: true },
];
const CALENDARIOS = [
  { id: 'c1', nome: 'Pessoal', principal: true },
  { id: 'c2', nome: 'Consultório', principal: false },
];
const CONEXAO = {
  estado: 'conectada',
  contaGoogle: 'maria@gmail.test',
  conectadaEm: '2026-12-01T15:00:00.000Z',
  ultimoErro: null,
};

/** API em memória de `/agenda/google/*`; devolve as chamadas que gravam. */
async function mockApi(page, { user = dono, estado, falhas = {} }) {
  const chamadas = [];

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api/, '');
    const metodo = request.method();
    let data = [];

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/auth/settings') {
      data = { nome: user.nome, email: user.email, role: user.role, mfaAtivo: false };
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/agenda/google/estado') {
      data = estado;
    } else if (path === '/agenda/google/calendarios') {
      data = { calendarios: CALENDARIOS };
    } else if (path === '/agenda/recursos') {
      data = { itens: RECURSOS, total: 2, pagina: 1, porPagina: 100 };
    } else if (path === '/agenda/google/conectar') {
      chamadas.push([metodo, path]);
      data = { url: 'https://accounts.google.test/oauth' };
    } else if (path === '/agenda/google/conexao') {
      chamadas.push([metodo, path]);
      data = { desconectado: true };
      estado.conexao = null;
      estado.vinculos = [];
    } else if (path.startsWith('/agenda/google/vinculos/')) {
      const corpo = request.postDataJSON();

      chamadas.push([metodo, path, corpo]);

      if (falhas.vinculo) {
        return route.fulfill(falhas.vinculo);
      }

      data = {
        id: 'v1',
        recursoId: 'r1',
        recursoNome: 'Ana Souza',
        calendarioId: corpo.calendarioId,
        calendarioNome: 'Consultório',
        sincronizacao: { pendentes: 0, falhas: 0 },
      };

      estado.vinculos = [data];
    } else if (path === '/agenda/google/sincronizacao/reprocessar') {
      chamadas.push([metodo, path]);

      estado.vinculos = estado.vinculos.map((v) => ({
        ...v,
        sincronizacao: { pendentes: 0, falhas: 0 },
      }));

      data = { reprocessadas: 2 };
    }

    return route.fulfill({ status: 200, json: { statusCode: 200, data } });
  });

  return chamadas;
}

test('sem o módulo agenda o cartão não aparece', async ({ page }) => {
  await mockApi(page, {
    user: { ...dono, modulosAtivos: ['crm'], featuresAtivas: [] },
    estado: { configurado: true, mensagem: null, conexao: null, vinculos: [] },
  });

  await page.goto('/configuracoes');

  await expect(page.getByRole('heading', { name: 'Minha conta' })).toBeVisible();
  await expect(page.getByText('Google Calendar')).toHaveCount(0);
});

test('sem integração configurada, o cartão nem aparece', async ({ page }) => {
  await mockApi(page, {
    estado: {
      configurado: false,
      mensagem: 'Integração não configurada neste ambiente',
      conexao: null,
      vinculos: [],
    },
  });

  await page.goto('/configuracoes');

  await expect(page.getByRole('heading', { name: 'Minha conta' })).toBeVisible();
  await expect(page.getByText('Google Calendar')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Conectar Google Calendar/ })).toHaveCount(0);
});

test('desconectado: Conectar chama o POST e vai ao Google', async ({ page }) => {
  const chamadas = await mockApi(page, {
    estado: { configurado: true, mensagem: null, conexao: null, vinculos: [] },
  });

  await page.route('https://accounts.google.test/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: '<h1>Google</h1>' }),
  );

  await page.goto('/configuracoes');

  await expect(page.getByText(/não copiamos título, descrição nem convidados/i)).toBeVisible();
  await page.getByRole('button', { name: 'Conectar Google Calendar' }).click();

  await page.waitForURL('https://accounts.google.test/oauth');
  expect(chamadas).toContainEqual(['POST', '/agenda/google/conectar']);
});

test('conectado: escolhe o calendário do recurso e salva o vínculo', async ({ page }) => {
  const chamadas = await mockApi(page, {
    estado: { configurado: true, mensagem: null, conexao: CONEXAO, vinculos: [] },
  });

  await page.goto('/configuracoes');

  await expect(page.getByText('maria@gmail.test')).toBeVisible();

  await page.getByRole('combobox', { name: 'Calendário do Google de Ana Souza' }).click();
  await page.getByRole('option', { name: 'Consultório' }).click();
  await page.getByRole('button', { name: 'Salvar calendário de Ana Souza' }).click();

  await expect(page.getByText('Calendário de Ana Souza salvo.')).toBeVisible();
  expect(chamadas).toContainEqual(['PUT', '/agenda/google/vinculos/r1', { calendarioId: 'c2' }]);
  await expect(page.getByRole('button', { name: 'Remover vínculo de Ana Souza' })).toBeVisible();
});

test('falhas de sincronização oferecem tentar de novo', async ({ page }) => {
  const chamadas = await mockApi(page, {
    estado: {
      configurado: true,
      mensagem: null,
      conexao: CONEXAO,
      vinculos: [
        {
          id: 'v1',
          recursoId: 'r1',
          recursoNome: 'Ana Souza',
          calendarioId: 'c1',
          calendarioNome: 'Pessoal',
          sincronizacao: { pendentes: 1, falhas: 2 },
        },
      ],
    },
  });

  await page.goto('/configuracoes');
  await page.getByRole('button', { name: 'Tentar de novo' }).click();

  await expect(page.getByText('2 sincronizações reenviadas ao Google.')).toBeVisible();
  expect(chamadas).toContainEqual(['POST', '/agenda/google/sincronizacao/reprocessar']);
});

test('reautorizar mostra aviso e botão Reconectar', async ({ page }) => {
  await mockApi(page, {
    estado: {
      configurado: true,
      mensagem: null,
      conexao: { ...CONEXAO, estado: 'reautorizar' },
      vinculos: [],
    },
  });

  await page.goto('/configuracoes');

  await expect(page.getByText('O Google recusou o acesso ao seu calendário')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reconectar Google Calendar' })).toBeVisible();
});

test('retorno com erro do Google mostra o aviso e limpa a URL', async ({ page }) => {
  await mockApi(page, {
    estado: { configurado: true, mensagem: null, conexao: null, vinculos: [] },
  });

  await page.goto('/configuracoes?google=erro&motivo=negado');

  await expect(page.getByRole('alert').filter({ hasText: 'Você não autorizou' })).toBeVisible();
  await expect(page).toHaveURL(/\/configuracoes$/);
});

test('desconectar pede confirmação e só então chama o DELETE', async ({ page }) => {
  const chamadas = await mockApi(page, {
    estado: { configurado: true, mensagem: null, conexao: CONEXAO, vinculos: [] },
  });

  await page.goto('/configuracoes');
  await page.getByRole('button', { name: 'Desconectar', exact: true }).click();

  const dialogo = page.getByRole('alertdialog');

  await expect(dialogo).toContainText('continuam lá');
  await dialogo.getByRole('button', { name: 'Cancelar' }).click();
  // A janela leva um instante para sair e também tem um botão "Desconectar".
  await expect(dialogo).toHaveCount(0);
  expect(chamadas.filter(([metodo]) => metodo === 'DELETE')).toHaveLength(0);

  await page.getByRole('button', { name: 'Desconectar', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Desconectar' }).click();

  await expect(page.getByRole('button', { name: 'Conectar Google Calendar' })).toBeVisible();
  expect(chamadas).toContainEqual(['DELETE', '/agenda/google/conexao']);
});
