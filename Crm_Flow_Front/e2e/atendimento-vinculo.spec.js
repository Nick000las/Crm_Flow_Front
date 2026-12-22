/**
 * @file E2E do vínculo manual da conversa a uma pessoa do CRM (S1-E06) com a API mockada: buscar
 * a pessoa, escolher pelo teclado, vincular, ver o nome no cabeçalho, não oferecer o botão para
 * conversa já vinculada nem ao MASTER (só lê) e mostrar o 409 do back no diálogo.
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
const PESSOA_ANA = '33333333-3333-4333-8333-333333333331';
const PESSOA_ANA_ARQUIVADA = '33333333-3333-4333-8333-333333333332';
const PESSOA_DO_BRUNO = '44444444-4444-4444-8444-444444444444';
const HORA = 3_600_000;

function conversa(id, nomePerfil, pessoa) {
  return {
    id,
    status: 'aberta',
    modoIa: 'shadow',
    canal: { id: 'canal-1', nome: 'WhatsApp Vendas', tipo: 'whatsapp' },
    contato: { id: `contato-${id}`, nomePerfil, telefone: '+5511999990000' },
    pessoa,
    responsavel: null,
    ultimaMensagem: null,
    atividadeEm: new Date(Date.now() - HORA).toISOString(),
    criadaEm: new Date(Date.now() - HORA).toISOString(),
    janelaAbertaAte: null,
  };
}

/** Candidatas que o back devolve para "An": a ativa e uma arquivada (entra, com a situação). */
const CANDIDATAS_PARA_AN = [
  {
    pessoaId: PESSOA_ANA,
    nome: 'Ana Souza',
    telefone: '+5511988887777',
    email: 'ana@example.test',
    situacao: 'ativa',
    criadaEm: new Date(Date.now() - 2 * HORA).toISOString(),
  },
  {
    pessoaId: PESSOA_ANA_ARQUIVADA,
    nome: 'Ana Souza Lima',
    telefone: null,
    email: null,
    situacao: 'arquivada',
    criadaEm: new Date(Date.now() - 3 * HORA).toISOString(),
  },
];

function criarBackend(usuario = user) {
  return {
    usuario,
    buscas: [],
    vinculos: [],
    /** Quando true, o PUT responde 409 (a conversa foi ligada a outra pessoa agora). */
    conflito: false,
    conversas: {
      [ANA]: conversa(ANA, 'Ana no WhatsApp', null),
      [BRUNO]: conversa(BRUNO, 'Bruno WhatsApp', {
        id: PESSOA_DO_BRUNO,
        nome: 'Bruno Lima',
        situacao: 'ativa',
      }),
    },
  };
}

async function mockApi(page, backend) {
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = request.method();
    let data = [];
    let status = 200;
    let erro = null;
    const daConversa = path.match(/^\/atendimento\/conversas\/([^/]+)(?:\/(.+))?$/);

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
    } else if (path === '/atendimento/conversas') {
      data = { itens: Object.values(backend.conversas), proximoCursor: null };
    } else if (daConversa) {
      const [, id, sufixo] = daConversa;

      if (!sufixo) {
        data = backend.conversas[id];
      } else if (sufixo === 'mensagens') {
        data = { itens: [], proximoCursor: null };
      } else if (sufixo === 'lida') {
        data = { marcada: true };
      } else if (sufixo === 'pessoas-para-vinculo' && metodo === 'GET') {
        const busca = url.searchParams.get('busca') ?? '';

        backend.buscas.push(busca);

        data = {
          itens: busca.toLowerCase().startsWith('an') ? CANDIDATAS_PARA_AN : [],
        };
      } else if (sufixo === 'pessoa' && metodo === 'PUT') {
        const { pessoaId } = request.postDataJSON();

        if (backend.conflito) {
          status = 409;

          erro = {
            code: 'CONFLICT',
            message: 'A conversa já está ligada a outra pessoa',
          };
        } else {
          const escolhida = CANDIDATAS_PARA_AN.find((item) => item.pessoaId === pessoaId);

          backend.vinculos.push({ conversaId: id, pessoaId });

          backend.conversas[id].pessoa = {
            id: pessoaId,
            nome: escolhida.nome,
            situacao: escolhida.situacao,
          };

          data = { conversaId: id, pessoaId, alterou: true };
        }
      }
    }

    if (erro) {
      await route.fulfill({ status, json: { statusCode: status, error: erro } });

      return;
    }

    await route.fulfill({ status, json: { statusCode: status, data } });
  });
}

/** Socket de tempo real fora do teste: sem aviso, sem erro de conexão no console. */
async function socketParado(page) {
  await page.routeWebSocket(/\/socket\.io\//, () => {});
}

async function abrirConversa(page, conversaId, usuario = user) {
  const backend = criarBackend(usuario);

  await mockApi(page, backend);
  await socketParado(page);
  await page.goto(`/atendimento/inbox?conversa=${conversaId}`);

  return backend;
}

test('busca a pessoa, escolhe pelo teclado, vincula e mostra o nome no cabeçalho', async ({
  page,
}) => {
  const backend = await abrirConversa(page, ANA);
  const conversa = page.locator(`[data-conversa-aberta="${ANA}"]`);

  await expect(conversa.getByRole('heading', { name: 'Ana no WhatsApp' })).toBeVisible();
  await conversa.getByRole('button', { name: 'Mais ações da conversa' }).click();
  await page.getByRole('menuitem', { name: 'Vincular pessoa' }).click();

  const dialogo = page.getByRole('dialog', { name: 'Vincular pessoa à conversa' });
  const campo = dialogo.getByRole('combobox', {
    name: 'Buscar pessoa por nome, telefone ou e-mail',
  });

  await expect(campo).toBeFocused();
  await expect(dialogo.getByText('Digite ao menos 2 caracteres.')).toBeVisible();

  await campo.fill('An');

  const lista = dialogo.getByRole('listbox', { name: 'Pessoas encontradas' });
  const opcoes = lista.getByRole('option');

  await expect(opcoes).toHaveCount(2);
  await expect(opcoes.first()).toContainText('Ana Souza');
  await expect(opcoes.first()).toContainText('+5511988887777 · ana@example.test');
  await expect(opcoes.last()).toContainText('Arquivada');
  await expect.poll(() => backend.buscas).toEqual(['An']);

  // Teclado: o foco fica no campo; a opção ativa vai no aria-activedescendant.
  const [idDaPrimeira, idDaSegunda] = [
    await opcoes.first().getAttribute('id'),
    await opcoes.last().getAttribute('id'),
  ];

  await campo.press('ArrowDown');
  await expect(campo).toHaveAttribute('aria-activedescendant', idDaPrimeira);
  await campo.press('ArrowDown');
  await expect(campo).toHaveAttribute('aria-activedescendant', idDaSegunda);
  await campo.press('ArrowUp');
  await campo.press('Enter');

  await expect(opcoes.first()).toHaveAttribute('aria-selected', 'true');
  await expect(dialogo.getByText('Pessoa escolhida')).toBeVisible();

  await dialogo.getByRole('button', { name: 'Vincular' }).click();

  await expect(dialogo).toBeHidden();
  await expect.poll(() => backend.vinculos).toEqual([{ conversaId: ANA, pessoaId: PESSOA_ANA }]);
  await expect(conversa.getByRole('heading', { name: 'Ana Souza' })).toBeVisible();
  // O menu "Mais ações" continua (transferir, formulário, bloqueio), mas sem "Vincular pessoa".
  await conversa.getByRole('button', { name: 'Mais ações da conversa' }).click();
  await expect(page.getByRole('menuitem', { name: 'Vincular pessoa' })).toHaveCount(0);
});

test('conversa já vinculada mostra a pessoa e não oferece "Vincular pessoa" no menu', async ({
  page,
}) => {
  await abrirConversa(page, BRUNO);

  const conversa = page.locator(`[data-conversa-aberta="${BRUNO}"]`);

  await expect(conversa.getByRole('heading', { name: 'Bruno Lima' })).toBeVisible();
  await conversa.getByRole('button', { name: 'Mais ações da conversa' }).click();
  await expect(page.getByRole('menuitem', { name: 'Vincular pessoa' })).toHaveCount(0);
});

test('o MASTER só lê: o botão "Vincular pessoa" não aparece (o back recusa o vínculo dele)', async ({
  page,
}) => {
  await abrirConversa(page, ANA, { ...user, id: 'm1', nome: 'Equipe Flow', role: 'MASTER' });

  const conversa = page.locator(`[data-conversa-aberta="${ANA}"]`);

  await expect(conversa.getByRole('heading', { name: 'Ana no WhatsApp' })).toBeVisible();
  await expect(conversa.getByRole('button', { name: 'Mais ações da conversa' })).toHaveCount(0);
  await expect(page.getByRole('menuitem', { name: 'Vincular pessoa' })).toHaveCount(0);
});

test('o 409 do back aparece no diálogo e nada é gravado', async ({ page }) => {
  const backend = await abrirConversa(page, ANA);

  // Outra pessoa da equipe ligou a conversa enquanto esta tela estava aberta.
  backend.conflito = true;

  const conversa = page.locator(`[data-conversa-aberta="${ANA}"]`);

  await conversa.getByRole('button', { name: 'Mais ações da conversa' }).click();
  await page.getByRole('menuitem', { name: 'Vincular pessoa' }).click();

  const dialogo = page.getByRole('dialog', { name: 'Vincular pessoa à conversa' });

  await dialogo.getByRole('combobox').fill('An');

  await dialogo
    .getByRole('option', { name: /Ana Souza/ })
    .first()
    .click();

  await dialogo.getByRole('button', { name: 'Vincular' }).click();

  await expect(dialogo.getByText('Não foi possível vincular a pessoa')).toBeVisible();
  await expect(dialogo.getByText('A conversa já está ligada a outra pessoa')).toBeVisible();

  // Escape fecha o diálogo sem gravar nada.
  await page.keyboard.press('Escape');
  await expect(dialogo).toBeHidden();
  expect(backend.vinculos).toEqual([]);
});
