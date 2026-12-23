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
const limites = {
  FAQ_ITENS: 100,
  FAQ_PERGUNTA: 300,
  FAQ_RESPOSTA: 1500,
  DADOS_FIXOS_ITENS: 30,
  DADOS_FIXOS_ROTULO: 60,
  DADOS_FIXOS_VALOR: 500,
};
const REJEICOES = {
  'http://169.254.169.254/latest/meta-data/': {
    status: 400,
    code: 'VALIDATION_ERROR',
    motivo: 'endereco_privado',
    message:
      'Esse endereço aponta para uma rede interna ou privada. Só importamos páginas públicas da internet.',
  },
  'https://pdf.exemplo.com.br/tabela': {
    status: 400,
    code: 'VALIDATION_ERROR',
    motivo: 'tipo_nao_aceito',
    message:
      'Esse endereço não é uma página de texto (HTML). Para PDF, DOCX ou TXT, envie o arquivo.',
  },
  'https://limite.exemplo.com.br/a': {
    status: 429,
    code: 'RATE_LIMITED',
    motivo: 'limite_por_hora',
    message: 'Você já fez 10 importações na última hora. Espere um pouco e tente de novo.',
  },
};

/** API em memória com o contrato do back (`/atendimento/conhecimento/documentos`). */
async function mockApi(page, { documentos = [] } = {}) {
  const lista = [...documentos];
  const chamadas = [];
  let proximo = 0;

  const documento = (url, extra = {}) => {
    proximo += 1;

    return {
      id: `d${proximo}`,
      nome: 'Serviços da clínica',
      tipo: 'txt',
      estado: 'enviado',
      motivoErro: null,
      versao: 1,
      totalTrechos: 0,
      origem: 'url',
      url,
      urlCanonica: null,
      importadoEm: '2026-12-10T17:30:00.000Z',
      ...extra,
    };
  };

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api/, '');
    const metodo = request.method();
    let status = 200;
    let body = { data: [] };

    if (path === '/auth/session') {
      body = { data: { accessToken: 'test-access-token', user } };
    } else if (path === '/me') {
      body = { data: user };
    } else if (path === '/notificacoes') {
      body = { data: { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 } };
    } else if (path === '/notificacoes/nao-lidas') {
      body = { data: { total: 0 } };
    } else if (path === '/atendimento/conhecimento') {
      body = { data: { faq: [], dadosFixos: [], limites } };
    } else if (path === '/atendimento/conhecimento/documentos' && metodo === 'GET') {
      body = { data: { itens: lista, limites: { paginasImportadas: 50, importacoesPorHora: 10 } } };
    } else if (path === '/atendimento/conhecimento/documentos/importar-url') {
      const { url } = request.postDataJSON();

      chamadas.push(['importar', url]);

      const recusa = REJEICOES[url];

      if (recusa) {
        status = recusa.status;

        body = {
          statusCode: recusa.status,
          error: {
            code: recusa.code,
            message: recusa.message,
            fields: { url: [recusa.message] },
            details: { motivo: recusa.motivo },
          },
        };
      } else {
        const existente = lista.find((item) => item.url === url);

        await new Promise((resolver) => setTimeout(resolver, 400));

        if (existente) {
          existente.versao += 1;
          existente.estado = 'enviado';
          body = { data: { documento: existente, criado: false, mudou: true, truncado: false } };
        } else {
          const novo = documento(url);

          lista.push(novo);
          // O job do back termina logo depois: a próxima leitura já vem pronta.
          setTimeout(() => Object.assign(novo, { estado: 'pronto', totalTrechos: 3 }), 600);
          status = 201;
          body = { data: { documento: novo, criado: true, mudou: true, truncado: false } };
        }
      }
    } else if (path.endsWith('/reimportar')) {
      const id = path.split('/').at(-2);
      const atual = lista.find((item) => item.id === id);

      chamadas.push(['reimportar', id]);
      atual.versao += 1;
      atual.estado = 'pronto';
      body = { data: { documento: atual, criado: false, mudou: false, truncado: false } };
    } else if (metodo === 'DELETE' && path.startsWith('/atendimento/conhecimento/documentos/')) {
      const id = path.split('/').at(-1);

      chamadas.push(['excluir', id]);

      lista.splice(
        lista.findIndex((item) => item.id === id),
        1,
      );

      body = { data: { id } };
    }

    await route.fulfill({ status, json: { statusCode: status, ...body } });
  });

  return chamadas;
}

test('importar uma página, acompanhar o processamento, reimportar e excluir', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  const chamadas = await mockApi(page);

  await page.goto('/atendimento/configuracoes/base');

  const bloco = page.getByRole('region', { name: 'Documentos e páginas' });

  await expect(bloco.getByText('Nenhum documento na base')).toBeVisible();
  await expect(bloco.getByText('Só conteúdo público')).toBeVisible();
  await expect(bloco.getByText(/O texto da página vira conhecimento do bot/)).toBeVisible();

  // Erro de digitação: ensina antes de chamar o back.
  await bloco.getByLabel('Endereço da página').fill('ftp://exemplo.com.br/a');
  await bloco.getByRole('button', { name: 'Importar página' }).click();

  await expect(
    bloco.getByText('Só aceitamos endereços que começam com http:// ou https://.'),
  ).toBeVisible();

  expect(chamadas).toEqual([]);

  // Importar (progresso e depois a página na lista).
  await bloco.getByLabel('Endereço da página').fill('https://clinica.exemplo.com.br/servicos');
  await bloco.getByRole('button', { name: 'Importar página' }).click();
  await expect(bloco.getByText(/Lendo a página do seu site/)).toBeVisible();
  await expect(bloco.getByText('Serviços da clínica')).toBeVisible();
  await expect(page.getByText(/Página importada\. O bot passa a usar/)).toBeVisible();
  await expect(bloco.getByLabel('Endereço da página')).toHaveValue('');

  await expect(
    bloco.getByRole('link', { name: /clinica\.exemplo\.com\.br\/servicos/ }),
  ).toHaveAttribute('rel', 'noopener noreferrer');

  // O estado muda para "Em uso" sozinho (nova leitura enquanto processa).
  await expect(bloco.getByText('Em uso')).toBeVisible({ timeout: 15000 });

  // Reimportar.
  await bloco.getByRole('button', { name: 'Mais ações de Serviços da clínica' }).click();
  await page.getByRole('menuitem', { name: 'Reimportar' }).click();
  await expect(page.getByText(/A página não mudou desde a última importação/)).toBeVisible();

  // Sem rolagem horizontal.
  const larguras = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);

  expect(larguras[0]).toBeLessThanOrEqual(larguras[1]);

  // Excluir, com confirmação.
  await bloco.getByRole('button', { name: 'Mais ações de Serviços da clínica' }).click();
  await page.getByRole('menuitem', { name: 'Excluir' }).click();
  await page.getByRole('button', { name: 'Excluir página' }).click();
  await expect(bloco.getByText('Nenhum documento na base')).toBeVisible();

  expect(chamadas).toEqual([
    ['importar', 'https://clinica.exemplo.com.br/servicos'],
    ['reimportar', 'd1'],
    ['excluir', 'd1'],
  ]);
});

test('erros do servidor ensinam o que fazer (URL privada, tipo errado, limite por hora)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mockApi(page);
  await page.goto('/atendimento/configuracoes/base');

  const bloco = page.getByRole('region', { name: 'Documentos e páginas' });
  const campo = bloco.getByLabel('Endereço da página');
  const casos = [
    ['https://pdf.exemplo.com.br/tabela', 'Não foi possível ler a página'],
    ['https://limite.exemplo.com.br/a', 'Limite atingido'],
  ];

  // O endereço privado só passa pela checagem do cliente se parecer público: o back recusa.
  await campo.fill('http://169.254.169.254/latest/meta-data/');
  await bloco.getByRole('button', { name: 'Importar página' }).click();
  await expect(bloco.getByRole('alert')).toContainText('rede interna ou privada');
  await expect(bloco.getByRole('alert')).toContainText('Esse endereço não pode ser importado');

  for (const [url, titulo] of casos) {
    await campo.fill(url);
    await bloco.getByRole('button', { name: 'Importar página' }).click();
    await expect(bloco.getByRole('alert')).toContainText(titulo);
  }

  await expect(bloco.getByRole('alert')).toContainText('10 importações na última hora');

  // Digitar de novo limpa o erro.
  await campo.fill('https://clinica.exemplo.com.br/outra');
  await expect(bloco.getByRole('alert')).toHaveCount(0);
});

test('é acessível por teclado e não rola na horizontal no celular', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });

  await mockApi(page, {
    documentos: [
      {
        id: 'd9',
        nome: 'Uma página com um título bem comprido para testar a quebra de linha no celular',
        tipo: 'txt',
        estado: 'erro',
        motivoErro: 'falha_na_ia',
        versao: 1,
        totalTrechos: 0,
        origem: 'url',
        url: 'https://clinica.exemplo.com.br/uma/url/muito/longa/que/nao/cabe/na/tela/do/celular/de-jeito-nenhum',
        urlCanonica: null,
        importadoEm: '2026-12-10T17:30:00.000Z',
      },
    ],
  });

  await page.goto('/atendimento/configuracoes/base');

  const bloco = page.getByRole('region', { name: 'Documentos e páginas' });

  await expect(bloco.getByText('Com erro')).toBeVisible();
  await expect(bloco.getByText(/Clique em Reimportar/).first()).toBeVisible();

  const larguras = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);

  expect(larguras[0]).toBeLessThanOrEqual(larguras[1]);

  // Só pelo teclado: foca o campo, digita e envia com Enter.
  const campo = bloco.getByLabel('Endereço da página');

  await campo.focus();
  await expect(campo).toBeFocused();
  await page.keyboard.type('https://pdf.exemplo.com.br/tabela');
  await page.keyboard.press('Enter');
  await expect(bloco.getByRole('alert')).toContainText('não é uma página de texto');

  // O menu da página (onde fica o Reimportar) abre pelo teclado.
  await bloco.getByRole('button', { name: /^Mais ações de/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Reimportar' })).toBeVisible();
});
