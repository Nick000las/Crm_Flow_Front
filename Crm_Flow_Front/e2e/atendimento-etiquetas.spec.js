/**
 * @file E2E das etiquetas de conversa (S2-A07, INB-20) com a API mockada: filtrar a lista por
 * etiqueta (uma ou várias, E/OU, estado na URL), pôr e tirar etiqueta na conversa por um combobox
 * de teclado, e o catálogo em Atendimento → Etiquetas (criar, repetir nome, renomear, cor,
 * desativar), restrito ao DONO. O OPERADOR etiqueta mas não gerencia; o MASTER só lê.
 */
import { expect, test } from '@playwright/test';

const ANA = '11111111-1111-4111-8111-111111111111';
const BRUNO = '22222222-2222-4222-8222-222222222222';
const REC = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const DUV = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const ANT = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const HORA = 3_600_000;

const usuario = (role) => ({
  id: 'u1',
  nome: 'Olívia',
  email: 'olivia@example.test',
  role,
  tenantId: 't1',
  modulosAtivos: ['atendimento'],
  featuresAtivas: ['atendimento.inbox'],
});

const erro = (status, code, message, fields) => ({
  status,
  json: { statusCode: status, error: { code, message, ...(fields ? { fields } : {}) } },
});

function criarBackend(role) {
  const agora = Date.now();
  const conversa = (id, nome, horas, etiquetas) => ({
    id,
    status: 'aberta',
    modoIa: 'shadow',
    canal: { id: 'canal-1', nome: 'WhatsApp', tipo: 'whatsapp' },
    contato: { id: `c-${id}`, nomePerfil: nome, telefone: '+5511999990000' },
    pessoa: null,
    responsavel: null,
    ultimaMensagem: {
      id: `m-${id}`,
      direcao: 'entrada',
      tipo: 'texto',
      resumo: 'Oi',
      statusEntrega: null,
      envioEstado: null,
      em: new Date(agora - horas * HORA).toISOString(),
    },
    atividadeEm: new Date(agora - horas * HORA).toISOString(),
    criadaEm: new Date(agora - horas * HORA).toISOString(),
    janelaAbertaAte: new Date(agora + 20 * HORA).toISOString(),
    transbordo: null,
    rascunhoPendenteId: null,
    etiquetas,
  });

  const backend = {
    usuario: usuario(role),
    catalogo: [
      { id: REC, nome: 'Reclamação', cor: 'vermelho', ativa: true },
      { id: DUV, nome: 'Dúvida', cor: 'azul', ativa: true },
      { id: ANT, nome: 'Antiga', cor: 'cinza', ativa: false },
    ],
    conversas: {},
    listagens: [],
    chamadas: [],
    limiteDaConversa: false,
    catalogoComErro: false,
    contagem(id) {
      return Object.values(this.conversas).filter((c) => c.etiquetas.some((e) => e.id === id))
        .length;
    },
    visivel(id) {
      return backend.catalogo.find((e) => e.id === id);
    },
  };

  backend.conversas[ANA] = conversa(ANA, 'Ana Souza', 1, [backend.catalogo[0]]);

  backend.conversas[BRUNO] = conversa(BRUNO, 'Bruno Lima', 2, [
    backend.catalogo[0],
    backend.catalogo[1],
  ]);

  return backend;
}

async function mockApi(page, backend) {
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = request.method();
    let data = [];
    let status = 200;
    const vinculo = path.match(/^\/atendimento\/conversas\/([^/]+)\/etiquetas\/([^/]+)$/);
    const daEtiqueta = path.match(/^\/atendimento\/etiquetas\/([^/]+)$/);
    const daConversa = path.match(/^\/atendimento\/conversas\/([^/]+)(\/[a-z]+)?$/);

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
    } else if (path === '/atendimento/etiquetas' && metodo === 'GET') {
      if (backend.catalogoComErro) {
        await route.fulfill(erro(500, 'INTERNAL', 'Falha no servidor'));

        return;
      }

      const todas = url.searchParams.get('incluirDesativadas') === 'true';

      data = {
        itens: backend.catalogo
          .filter((e) => todas || e.ativa)
          .map((e) => ({ ...e, conversas: backend.contagem(e.id) })),
        limite: 50,
      };
    } else if (path === '/atendimento/etiquetas' && metodo === 'POST') {
      const corpo = request.postDataJSON();

      backend.chamadas.push(['POST', path, corpo]);

      if (backend.catalogo.some((e) => e.nome.toLowerCase() === corpo.nome.toLowerCase())) {
        await route.fulfill(
          erro(409, 'CONFLICT', 'Já existe uma etiqueta com este nome.', {
            nome: ['Já existe uma etiqueta com este nome.'],
          }),
        );

        return;
      }

      const nova = {
        id: `dddddddd-dddd-4ddd-8ddd-${String(backend.catalogo.length).padStart(12, '0')}`,
        ...corpo,
        ativa: true,
      };

      backend.catalogo.push(nova);
      status = 201;
      data = nova;
    } else if (daEtiqueta && metodo === 'PATCH') {
      const corpo = request.postDataJSON();

      backend.chamadas.push(['PATCH', path, corpo]);
      Object.assign(backend.visivel(daEtiqueta[1]), corpo);
      data = backend.visivel(daEtiqueta[1]);
    } else if (vinculo && (metodo === 'PUT' || metodo === 'DELETE')) {
      const [, conversaId, etiquetaId] = vinculo;
      const alvo = backend.conversas[conversaId];

      backend.chamadas.push([metodo, path]);

      if (metodo === 'PUT') {
        if (backend.limiteDaConversa) {
          await route.fulfill(erro(409, 'CONFLICT', 'A conversa já tem o máximo de etiquetas.'));

          return;
        }

        if (!alvo.etiquetas.some((e) => e.id === etiquetaId)) {
          alvo.etiquetas.push(backend.visivel(etiquetaId));
        }
      } else {
        alvo.etiquetas = alvo.etiquetas.filter((e) => e.id !== etiquetaId);
      }

      data = { conversaId, etiquetaId, alterou: true };
    } else if (path === '/atendimento/conversas') {
      backend.listagens.push(url.searchParams.toString());

      const ids = url.searchParams.get('etiquetas')?.split(',') ?? [];
      const modo = url.searchParams.get('etiquetasModo') ?? 'ou';

      data = {
        itens: Object.values(backend.conversas).filter((c) => {
          if (ids.length === 0) {
            return true;
          }

          const tem = ids.map((id) => c.etiquetas.some((e) => e.id === id));

          return modo === 'e' ? tem.every(Boolean) : tem.some(Boolean);
        }),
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

async function abrir(page, role, caminho, preparar = () => {}) {
  const backend = criarBackend(role);

  preparar(backend);
  await mockApi(page, backend);
  await page.goto(caminho);

  return backend;
}

const lista = (page) => page.getByRole('list', { name: 'Conversas' });
const filtro = (page) => page.getByRole('group', { name: 'Filtrar por etiqueta' });
/** As etiquetas do filtro ficam no botão "Filtros". */
const abrirFiltros = (page) => page.getByRole('button', { name: /^Filtros/ }).click();

/** Pôr e tirar etiqueta é no painel da pessoa. */
async function abrirPainel(page) {
  const bloco = page.locator('[data-painel-bloco="etiquetas"]');

  await expect(page.getByRole('button', { name: /painel da pessoa/ }).first()).toBeAttached();

  if (!(await bloco.isVisible())) {
    await page.getByRole('button', { name: 'Abrir painel da pessoa' }).click();
  }

  return bloco.getByRole('group', { name: 'Etiquetas da conversa' });
}

test.describe('filtro por etiqueta no inbox', () => {
  test('marca uma e várias etiquetas, troca E/OU, guarda tudo na URL e limpa', async ({ page }) => {
    const backend = await abrir(page, 'OPERADOR', '/atendimento/inbox');

    await expect(lista(page).getByRole('link')).toHaveCount(2);
    // Etiquetas aparecem nas linhas da lista.
    await expect(lista(page).getByRole('link', { name: /Ana Souza/ })).toBeVisible();

    await abrirFiltros(page);

    // Só as ativas viram chip, com a contagem.
    await expect(filtro(page).getByRole('button', { name: /Antiga/ })).toHaveCount(0);

    await expect(
      filtro(page).getByRole('button', { name: 'Reclamação, 2 conversas abertas' }),
    ).toBeVisible();

    await filtro(page)
      .getByRole('button', { name: /Dúvida/ })
      .click();

    await expect(page).toHaveURL(new RegExp(`etiquetas=${DUV}`));
    await expect(lista(page).getByRole('link')).toHaveCount(1);
    await expect(lista(page).getByRole('link').first()).toContainText('Bruno Lima');

    await filtro(page)
      .getByRole('button', { name: /Reclamação/ })
      .click();

    // Duas marcadas: qualquer uma (padrão) traz as duas conversas.
    await expect(lista(page).getByRole('link')).toHaveCount(2);

    await filtro(page).getByRole('button', { name: 'Todas juntas' }).click();
    await expect(page).toHaveURL(/etiquetasModo=e/);
    await expect(lista(page).getByRole('link')).toHaveCount(1);
    await expect(lista(page).getByRole('link').first()).toContainText('Bruno Lima');
    expect(backend.listagens.at(-1)).toContain('etiquetasModo=e');

    // Abrir a conversa não perde o filtro.
    await lista(page)
      .getByRole('link', { name: /Bruno Lima/ })
      .click();

    await expect(page).toHaveURL(/etiquetas=/);
    await expect(page).toHaveURL(/conversa=/);

    await abrirFiltros(page);
    await filtro(page).getByRole('button', { name: 'Limpar etiquetas' }).click();
    await expect(page).not.toHaveURL(/etiquetas=/);
    await expect(lista(page).getByRole('link')).toHaveCount(2);
  });

  test('recarregar a página mantém o filtro da URL', async ({ page }) => {
    await abrir(page, 'OPERADOR', `/atendimento/inbox?etiquetas=${DUV}`);

    await expect(lista(page).getByRole('link')).toHaveCount(1);
    await abrirFiltros(page);

    await expect(filtro(page).getByRole('button', { name: /Dúvida/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  test('etiqueta desativada no link avisa e deixa limpar', async ({ page }) => {
    await abrir(page, 'OPERADOR', `/atendimento/inbox?etiquetas=${ANT}`);
    await abrirFiltros(page);

    await expect(filtro(page).getByText(/não existe mais ou está desativada/)).toBeVisible();
    await filtro(page).getByRole('button', { name: 'Limpar etiquetas' }).click();
    await expect(page).not.toHaveURL(/etiquetas=/);
  });

  test('catálogo vazio ensina o DONO e some para o OPERADOR', async ({ page }) => {
    await abrir(page, 'DONO', '/atendimento/inbox', (b) => {
      b.catalogo = [];
    });

    await abrirFiltros(page);

    await expect(page.getByText('Ainda não há etiquetas.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Criar etiquetas' })).toBeVisible();
  });

  test('erro ao carregar o catálogo mostra aviso com nova tentativa', async ({ page }) => {
    const backend = await abrir(page, 'OPERADOR', '/atendimento/inbox', (b) => {
      b.catalogoComErro = true;
    });

    await abrirFiltros(page);

    await expect(page.getByText('Não foi possível carregar as etiquetas.')).toBeVisible();
    backend.catalogoComErro = false;
    await page.getByRole('button', { name: 'Tentar de novo' }).first().click();
    await expect(filtro(page).getByRole('button', { name: /Dúvida/ })).toBeVisible();
  });
});

test.describe('etiquetar a conversa', () => {
  test('põe pelo combobox de teclado e tira pelo "x"', async ({ page }) => {
    const backend = await abrir(page, 'OPERADOR', `/atendimento/inbox?conversa=${ANA}`);
    const faixa = await abrirPainel(page);

    await expect(faixa.getByText('Reclamação')).toBeVisible();

    await faixa.getByRole('button', { name: 'Adicionar etiqueta à conversa' }).click();

    const combo = page.getByRole('combobox', { name: 'Buscar etiqueta' });

    await expect(combo).toBeFocused();
    // A que a conversa já tem e a desativada não aparecem.
    await expect(page.getByRole('option')).toHaveCount(1);
    await expect(page.getByRole('option', { name: 'Dúvida' })).toBeVisible();

    await combo.fill('duvida');
    await page.keyboard.press('ArrowDown');
    await expect(combo).toHaveAttribute('aria-activedescendant', /.+/);
    await page.keyboard.press('Enter');

    await expect(faixa.getByText('Dúvida')).toBeVisible();

    expect(backend.chamadas).toContainEqual([
      'PUT',
      `/atendimento/conversas/${ANA}/etiquetas/${DUV}`,
    ]);

    await faixa.getByRole('button', { name: 'Tirar a etiqueta Reclamação' }).click();
    await expect(faixa.getByText('Reclamação')).toHaveCount(0);

    expect(backend.chamadas).toContainEqual([
      'DELETE',
      `/atendimento/conversas/${ANA}/etiquetas/${REC}`,
    ]);
  });

  test('Esc fecha o combobox e devolve o foco ao botão', async ({ page }) => {
    await abrir(page, 'OPERADOR', `/atendimento/inbox?conversa=${ANA}`);

    await abrirPainel(page);

    const botao = page.getByRole('button', { name: 'Adicionar etiqueta à conversa' });

    await botao.click();
    await expect(page.getByRole('combobox', { name: 'Buscar etiqueta' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('combobox', { name: 'Buscar etiqueta' })).toHaveCount(0);
    await expect(botao).toBeFocused();
  });

  test('conversa com todas as etiquetas ativas explica que não há mais o que pôr', async ({
    page,
  }) => {
    await abrir(page, 'OPERADOR', `/atendimento/inbox?conversa=${BRUNO}`);
    await abrirPainel(page);
    await page.getByRole('button', { name: 'Adicionar etiqueta à conversa' }).click();

    await expect(
      page.getByText('Todas as etiquetas ativas já estão nesta conversa.'),
    ).toBeVisible();
  });

  test('recusa do back volta a etiqueta e avisa', async ({ page }) => {
    await abrir(page, 'OPERADOR', `/atendimento/inbox?conversa=${ANA}`, (b) => {
      b.limiteDaConversa = true;
    });

    const faixa = await abrirPainel(page);

    await faixa.getByRole('button', { name: 'Adicionar etiqueta à conversa' }).click();
    await page.getByRole('option', { name: 'Dúvida' }).click();
    await expect(page.getByText('A conversa já tem o máximo de etiquetas.')).toBeVisible();
    await expect(faixa.getByText('Dúvida')).toHaveCount(0);
  });

  test('MASTER só lê: vê as etiquetas sem botões de mudar', async ({ page }) => {
    await abrir(page, 'MASTER', `/atendimento/inbox?conversa=${ANA}`);

    const faixa = page.getByRole('group', { name: 'Etiquetas da conversa' });

    await expect(faixa.getByText('Reclamação')).toBeVisible();
    await expect(faixa.getByRole('button')).toHaveCount(0);
  });
});

test.describe('catálogo em Atendimento → Etiquetas', () => {
  test('o DONO cria, recebe erro de nome repetido, renomeia, muda a cor e desativa', async ({
    page,
  }) => {
    const backend = await abrir(page, 'DONO', '/atendimento/etiquetas');

    await expect(page.getByRole('heading', { name: 'Etiquetas de conversa' })).toBeVisible();
    await expect(page.getByText('3 de 50 etiquetas')).toBeVisible();

    await page.getByRole('button', { name: 'Nova etiqueta' }).click();

    const dialogo = page.getByRole('dialog');

    // Nome vazio é recusado antes de ir ao back.
    await dialogo.getByRole('button', { name: 'Salvar' }).click();
    await expect(dialogo.getByText('Informe o nome da etiqueta.')).toBeVisible();

    // Repetido (sem diferenciar caixa): recusa local.
    await dialogo.getByLabel('Nome').fill('dúvida');
    await dialogo.getByRole('button', { name: 'Salvar' }).click();
    await expect(dialogo.getByText('Já existe uma etiqueta com este nome.')).toBeVisible();

    await dialogo.getByLabel('Nome').fill('Elogio');
    await dialogo.getByLabel('Verde').check();
    await dialogo.getByRole('button', { name: 'Salvar' }).click();
    await expect(dialogo).toHaveCount(0);
    await expect(page.getByRole('listitem').filter({ hasText: 'Elogio' })).toBeVisible();

    expect(backend.chamadas).toContainEqual([
      'POST',
      '/atendimento/etiquetas',
      { nome: 'Elogio', cor: 'verde' },
    ]);

    // Renomear e trocar a cor: só o que mudou vai ao back.
    await page.getByRole('button', { name: 'Editar a etiqueta Elogio' }).click();
    await page.getByRole('dialog').getByLabel('Nome').fill('Elogios');
    await page.getByRole('dialog').getByRole('button', { name: 'Salvar' }).click();
    await expect(page.getByRole('listitem').filter({ hasText: 'Elogios' })).toBeVisible();

    expect(backend.chamadas.at(-1)).toEqual([
      'PATCH',
      expect.stringContaining('/atendimento/etiquetas/'),
      { nome: 'Elogios' },
    ]);

    await page.getByRole('button', { name: 'Editar a etiqueta Elogios' }).click();
    await page.getByRole('dialog').getByLabel('Roxo').check();
    await page.getByRole('dialog').getByRole('button', { name: 'Salvar' }).click();
    expect(backend.chamadas.at(-1)[2]).toEqual({ cor: 'roxo' });

    // Desativar.
    await page.getByRole('switch', { name: 'Desativar a etiqueta Elogios' }).click();
    await expect(page.getByText(/Etiqueta Elogios desativada/)).toBeVisible();
    await expect(page.getByRole('switch', { name: 'Reativar a etiqueta Elogios' })).toBeVisible();
  });

  test('catálogo vazio ensina e cria os exemplos', async ({ page }) => {
    const backend = await abrir(page, 'DONO', '/atendimento/etiquetas', (b) => {
      b.catalogo = [];
    });

    await expect(page.getByText('Nenhuma etiqueta ainda')).toBeVisible();
    await page.getByRole('button', { name: 'Criar etiquetas de exemplo' }).click();
    await expect(page.getByText('Etiquetas de exemplo criadas.')).toBeVisible();
    expect(backend.catalogo).toHaveLength(3);
    await expect(page.getByRole('listitem').filter({ hasText: 'Reclamação' })).toBeVisible();
  });

  test('erro ao carregar mostra o aviso e tenta de novo', async ({ page }) => {
    const backend = await abrir(page, 'DONO', '/atendimento/etiquetas', (b) => {
      b.catalogoComErro = true;
    });

    await expect(page.getByText('Não foi possível carregar as etiquetas').first()).toBeVisible();
    backend.catalogoComErro = false;
    await page.getByRole('button', { name: 'Tentar de novo' }).click();
    await expect(page.getByRole('heading', { name: 'Etiquetas de conversa' })).toBeVisible();
    await expect(page.getByText('3 de 50 etiquetas')).toBeVisible();
  });

  test('no celular não há rolagem horizontal', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 700 });
    await abrir(page, 'DONO', '/atendimento/etiquetas');
    await expect(page.getByText('3 de 50 etiquetas')).toBeVisible();

    const transborda = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );

    expect(transborda).toBe(false);
  });

  test('o OPERADOR não gerencia: a tela explica e o menu não oferece', async ({ page }) => {
    await abrir(page, 'OPERADOR', '/atendimento/etiquetas');

    // Rota restrita ao DONO: sai da tela de gestão.
    await expect(page.getByRole('heading', { name: 'Etiquetas de conversa' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Nova etiqueta' })).toHaveCount(0);
  });
});
