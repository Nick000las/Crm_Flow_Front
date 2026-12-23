import { expect, test } from '@playwright/test';

const LEAD = {
  id: 'l1',
  nome: 'Ana Souza',
  email: 'ana@example.test',
  telefone: '47999990000',
  responsavelId: null,
  valor: null,
  dados: {},
  criadoEm: '2026-12-01T12:00:00Z',
  updatedAt: '2026-12-02T12:00:00Z',
};
const CAMPOS = [
  ['nome', 'Nome', 'texto'],
  ['email', 'E-mail', 'email'],
].map(([chave, label, tipo], ordem) => ({
  id: chave,
  chave,
  label,
  tipo,
  camada: 1,
  ativo: true,
  obrigatorio: false,
  ordem,
  visibilidade: { create_form: true, detail: true, table: true, filter: true },
}));

const email = (extra) => ({
  id: 'e1',
  criadoEm: '2026-12-20T13:00:00.000Z',
  direcao: 'entrada',
  estado: 'recebido',
  motivo: null,
  remetente: 'ana@example.test',
  remetenteNome: 'Ana Souza',
  destinatario: 'sorriso@r.example.test',
  assunto: 'Orçamento',
  resposta: 'Pode mandar o valor?',
  texto: 'Pode mandar o valor?\n> Olá, Ana!',
  outroRemetente: false,
  automatica: false,
  autor: null,
  emRespostaA: null,
  anexos: [],
  ...extra,
});
const anexo = (extra) => ({
  id: 'a1',
  nome: 'planta.pdf',
  mime: 'application/pdf',
  tamanho: 2_000_000,
  disponivel: true,
  motivo: null,
  ...extra,
});

const erro = (status, code, message, fields = {}) => ({
  status,
  json: { statusCode: status, error: { code, message, fields } },
});

/** API em memória. `envios`: as respostas do POST, na ordem (`'queda'` derruba a rede). */
async function mockApi(
  page,
  {
    role = 'DONO',
    impersonacao,
    features = ['crm.email', 'crm.atividades'],
    emails = [email()],
    lista = {},
    respostaDaLista,
    envios = [],
    triagem = [],
    config = {},
    trocas = [],
    notificacoes = [],
  } = {},
) {
  const user = {
    id: 'u1',
    nome: 'Maria Silva',
    email: 'maria@example.test',
    role,
    tenantId: 't1',
    modulosAtivos: ['crm'],
    featuresAtivas: features,
    ...(impersonacao && { impersonacao }),
  };
  const estado = {
    chamadas: [],
    emails: [...emails],
    triagem: [...triagem],
    config: {
      endereco: 'sorriso@r.example.test',
      recebimentoDisponivel: true,
      envioDisponivel: true,
      limiteDiario: 200,
      enviadosHoje: 3,
      ...config,
    },
  };

  await page.route('**/api/**', async (route) => {
    const requisicao = route.request();
    const url = new URL(requisicao.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = requisicao.method();
    const corpo = requisicao.postDataJSON?.() ?? null;
    const ok = (json) => route.fulfill({ status: 200, json });
    const pagina = Number(url.searchParams.get('pagina') ?? 1);
    const tamanho = Number(url.searchParams.get('tamanho') ?? 20);
    const daPagina = (itens) => ({
      itens: itens.slice((pagina - 1) * tamanho, pagina * tamanho),
      total: itens.length,
      pagina,
      tamanho,
    });

    estado.chamadas.push({ metodo, path, corpo });

    if (path === '/auth/session') {
      return ok(
        url.searchParams.get('scope') === 'admin'
          ? { accessToken: null, user: null }
          : { accessToken: 'token', user },
      );
    }

    if (path === '/me' || path === '/auth/me') {
      return ok(user);
    }

    if (path === '/notificacoes') {
      return ok({
        itens: notificacoes,
        total: notificacoes.length,
        pagina: 1,
        tamanho: 10,
        naoLidas: notificacoes.length,
      });
    }

    if (path === '/notificacoes/nao-lidas') {
      return ok({ total: notificacoes.length });
    }

    if (path === '/crm/leads/fields') {
      return ok(CAMPOS);
    }

    if (path === '/crm/leads/search') {
      return ok({ itens: [LEAD], total: 1, pagina: 1, tamanho: 25 });
    }

    if (path === '/crm/leads/l1') {
      return ok(LEAD);
    }

    if (path === '/crm/leads/l1/historico') {
      return ok({
        itens: [
          {
            id: 'h1',
            tipo: 'email_recebido',
            autor: null,
            criadoEm: '2026-12-20T13:00:00.000Z',
            diff: [],
            detalhes: { emailId: 'e1' },
          },
        ],
        proximoCursor: null,
      });
    }

    if (path === '/crm/configuracoes/email') {
      if (metodo === 'PUT') {
        const recusa = trocas.shift();

        if (recusa) {
          return route.fulfill(recusa);
        }

        estado.config = { ...estado.config, endereco: `${corpo.endereco}@r.example.test` };
      }

      return ok(estado.config);
    }

    if (path === '/crm/leads/l1/emails') {
      if (metodo === 'GET') {
        return respostaDaLista
          ? route.fulfill(respostaDaLista)
          : ok({
              ...daPagina(estado.emails),
              destinatario: 'ana@example.test',
              optOutEmail: false,
              ...lista,
            });
      }

      const resposta = envios.shift() ?? {};

      if (resposta === 'queda') {
        return route.abort();
      }

      if (resposta.status) {
        return route.fulfill(resposta);
      }

      const item = email({
        id: `s${estado.emails.length}`,
        direcao: 'saida',
        estado: 'enviado',
        remetente: 'sorriso@r.example.test',
        remetenteNome: null,
        destinatario: 'ana@example.test',
        assunto: corpo.assunto,
        resposta: corpo.texto,
        texto: corpo.texto,
        emRespostaA: corpo.emRespostaA ?? null,
        autor: { id: 'u1', nome: 'Maria Silva' },
        ...resposta,
      });

      estado.emails.unshift(item);

      return route.fulfill({ status: 201, json: item });
    }

    if (path.startsWith('/crm/emails/anexos/')) {
      return ok({ url: 'http://127.0.0.1:4173/anexo-de-teste', expiraEm: '2026-12-20T14:00:00Z' });
    }

    if (path === '/crm/emails/triagem') {
      return ok(daPagina(estado.triagem));
    }

    if (path.startsWith('/crm/emails/triagem/')) {
      const id = path.split('/')[4];

      estado.triagem = estado.triagem.filter((item) => item.id !== id);

      return metodo === 'DELETE' ? route.fulfill({ status: 204 }) : ok(email({ id }));
    }

    return ok([]);
  });

  return estado;
}

const envios = (estado) =>
  estado.chamadas.filter((c) => c.metodo === 'POST' && c.path === '/crm/leads/l1/emails');

async function abrirAba(page) {
  await page.goto('/crm/leads/l1');
  await page.getByRole('tab', { name: 'E-mails', exact: true }).click();
}

const itens = (page) => page.getByRole('list', { name: 'E-mails do lead' }).locator('> li');

test('sem crm.email não há aba, menu nem rota', async ({ page }) => {
  await mockApi(page, { features: [] });
  await page.goto('/crm/emails/triagem');

  await expect(page).toHaveURL(/\/crm$/);
  await expect(page.getByRole('link', { name: 'Triagem de e-mails' })).toHaveCount(0);

  await page.goto('/crm/leads/l1');
  await expect(page.getByRole('tab', { name: 'Dados', exact: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'E-mails', exact: true })).toHaveCount(0);
});

test('lê a resposta, abre o e-mail inteiro e responde em cima dele', async ({ page }) => {
  const estado = await mockApi(page);

  await abrirAba(page);
  await expect(itens(page).getByText('Pode mandar o valor?', { exact: true })).toBeVisible();
  await expect(page.getByText('> Olá, Ana!')).toHaveCount(0);

  await page.getByRole('button', { name: 'Ver o e-mail inteiro' }).click();
  await expect(page.getByText('> Olá, Ana!')).toBeVisible();

  await page.getByRole('button', { name: 'Responder Orçamento' }).click();

  const janela = page.getByRole('dialog', { name: 'Responder e-mail' });

  await expect(janela.getByLabel(/Assunto/)).toHaveValue('Re: Orçamento');
  await expect(janela.getByText('3 de 200 e-mails enviados hoje pela empresa.')).toBeVisible();

  await janela.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(janela.getByText('Escreva a mensagem.')).toBeVisible();
  await expect(janela.getByLabel(/Mensagem/)).toBeFocused();
  expect(envios(estado)).toHaveLength(0);

  await janela.getByLabel(/Mensagem/).fill('Custa R$ 100.');
  await janela.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(page.getByText('E-mail enviado.')).toBeVisible();
  await expect(janela).toHaveCount(0);
  await expect(itens(page)).toHaveCount(2);

  const [{ corpo }] = envios(estado);

  expect(corpo).toEqual({
    chave: expect.stringMatching(/^[0-9a-f-]{36}$/),
    assunto: 'Re: Orçamento',
    texto: 'Custa R$ 100.',
    emRespostaA: 'e1',
  });
});

test('queda de rede: trava o conteúdo e repete com a mesma chave', async ({ page }) => {
  const estado = await mockApi(page, { envios: ['queda'] });

  await abrirAba(page);
  await page.getByRole('button', { name: 'Escrever e-mail' }).click();

  const janela = page.getByRole('dialog', { name: 'Escrever e-mail' });

  await janela.getByLabel(/Assunto/).fill('Oi');
  await janela.getByLabel(/Mensagem/).fill('Tudo bem?');
  await janela.getByRole('button', { name: 'Enviar', exact: true }).click();

  await expect(janela.getByText(/Não sabemos se o e-mail saiu/)).toBeVisible();
  await expect(janela.getByLabel(/Mensagem/)).not.toBeEditable();

  await janela.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(page.getByText('E-mail enviado.')).toBeVisible();

  const [primeiro, segundo] = envios(estado);

  expect(segundo.corpo).toEqual(primeiro.corpo);
});

test('envio que falhou (201): avisa e a nova tentativa usa outra chave', async ({ page }) => {
  const estado = await mockApi(page, { envios: [{ estado: 'falhou', motivo: 'erro_smtp' }] });

  await abrirAba(page);
  await page.getByRole('button', { name: 'Escrever e-mail' }).click();

  const janela = page.getByRole('dialog', { name: 'Escrever e-mail' });

  await janela.getByLabel(/Assunto/).fill('Oi');
  await janela.getByLabel(/Mensagem/).fill('Tudo bem?');
  await janela.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(janela.getByText('Não foi possível enviar.')).toBeVisible();

  await janela.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(page.getByText('E-mail enviado.')).toBeVisible();

  const [primeiro, segundo] = envios(estado);

  expect(segundo.corpo.chave).not.toBe(primeiro.corpo.chave);
  expect(segundo.corpo.texto).toBe('Tudo bem?');
});

test('limite do dia (429) mantém o texto; fechar com rascunho confirma', async ({ page }) => {
  await mockApi(page, {
    envios: [erro(429, 'EMAIL_LIMITE_DIARIO', 'Limite diário de e-mails atingido')],
  });

  await abrirAba(page);
  await page.getByRole('button', { name: 'Escrever e-mail' }).click();

  const janela = page.getByRole('dialog', { name: 'Escrever e-mail' });

  await janela.getByLabel(/Assunto/).fill('Oi');
  await janela.getByLabel(/Mensagem/).fill('Tudo bem?');
  await janela.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(janela.getByText('Limite diário de e-mails atingido')).toBeVisible();
  await expect(janela.getByLabel(/Mensagem/)).toHaveValue('Tudo bem?');
  await expect(janela.getByLabel(/Mensagem/)).toBeEditable();

  await janela.getByRole('button', { name: 'Cancelar' }).click();

  const confirmacao = page.getByRole('alertdialog', { name: 'Descartar este e-mail?' });

  await confirmacao.getByRole('button', { name: 'Continuar escrevendo' }).click();
  await expect(janela.getByLabel(/Mensagem/)).toHaveValue('Tudo bem?');

  await janela.getByRole('button', { name: 'Cancelar' }).click();
  await confirmacao.getByRole('button', { name: 'Descartar', exact: true }).click();
  await expect(janela).toHaveCount(0);
});

test('o que falhou é reenviado; o interrompido avisa que pode ter saído', async ({ page }) => {
  const estado = await mockApi(page, {
    emails: [
      email({
        id: 's9',
        direcao: 'saida',
        estado: 'falhou',
        motivo: 'interrompido',
        assunto: 'Proposta',
        resposta: 'Segue a proposta.',
        texto: 'Segue a proposta.',
        autor: { id: 'u1', nome: 'Maria Silva' },
      }),
    ],
  });

  await abrirAba(page);
  await expect(itens(page).getByText(/pode ter saído/)).toBeVisible();
  await page.getByRole('button', { name: 'Tentar de novo Proposta' }).click();

  const janela = page.getByRole('dialog', { name: 'Escrever e-mail' });

  await expect(janela.getByText(/pode ter saído/)).toBeVisible();
  await expect(janela.getByLabel(/Mensagem/)).toHaveValue('Segue a proposta.');
  await janela.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(page.getByText('E-mail enviado.')).toBeVisible();
  expect(envios(estado)).toHaveLength(1);
});

test('conteúdo de fora é sempre texto; outro remetente e anexos aparecem', async ({
  page,
  context,
}) => {
  const estado = await mockApi(page, {
    emails: [
      email({
        resposta: '<img src=x onerror="window.invadido=1"><b>oi</b>',
        texto: null,
        outroRemetente: true,
        remetente: 'outra@example.test',
        anexos: [
          anexo(),
          anexo({ id: 'a2', nome: 'video.mp4', disponivel: false, motivo: 'acima_do_teto' }),
          anexo({ id: 'a3', nome: null, disponivel: false, motivo: 'falha_ao_listar' }),
        ],
      }),
    ],
  });

  await abrirAba(page);
  await expect(page.getByText('<img src=x onerror="window.invadido=1"><b>oi</b>')).toBeVisible();
  expect(await page.evaluate(() => window.invadido)).toBeUndefined();
  await expect(page.getByText('Veio de outro endereço: outra@example.test')).toBeVisible();
  await expect(page.getByText('Maior que 16 MB')).toBeVisible();
  await expect(page.getByText('Pode haver anexos que não conseguimos ler')).toBeVisible();

  // O link só é pedido no clique.
  const pedidos = () => estado.chamadas.filter((c) => c.path.startsWith('/crm/emails/anexos/'));

  expect(pedidos()).toHaveLength(0);

  const aba = context.waitForEvent('page');

  await page.getByRole('button', { name: /Abrir anexo planta\.pdf/ }).click();
  await (await aba).waitForURL(/anexo-de-teste/);
  expect(pedidos()).toHaveLength(1);

  // A resposta vai para o endereço do lead, não para quem mandou.
  await page.getByRole('button', { name: 'Responder Orçamento' }).click();
  await expect(page.getByText(/mas a resposta vai para ana@example\.test/)).toBeVisible();
});

test('anexo baixando some da espera sozinho', async ({ page }) => {
  const estado = await mockApi(page, {
    emails: [email({ anexos: [anexo({ disponivel: false })] })],
  });

  await abrirAba(page);
  await expect(page.getByText('Baixando…')).toBeVisible();
  estado.emails = [email({ anexos: [anexo()] })];

  await expect(page.getByRole('button', { name: /Abrir anexo planta\.pdf/ })).toBeVisible({
    timeout: 10_000,
  });
});

test('sem e-mail no lead, sem envio ou sem permissão: diz o porquê', async ({ page }) => {
  await mockApi(page, { emails: [], lista: { destinatario: null, optOutEmail: true } });
  await abrirAba(page);
  await expect(page.getByText(/Este lead não tem e-mail/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Escrever e-mail' })).toBeDisabled();
  await expect(page.getByText('Este lead pediu para não receber e-mails.')).toBeVisible();

  await page.unrouteAll();
  await mockApi(page, { config: { envioDisponivel: false } });
  await abrirAba(page);
  await expect(page.getByText('O envio de e-mails está indisponível no momento.')).toBeVisible();
  await expect(page.getByRole('button', { name: /Responder/ })).toHaveCount(0);

  await page.unrouteAll();

  await mockApi(page, {
    role: 'OPERADOR',
    respostaDaLista: erro(403, 'FORBIDDEN', 'Sem permissão'),
  });

  await abrirAba(page);
  await expect(page.getByText('E-mails não disponíveis para você')).toBeVisible();
});

test('na sessão de suporte só dá para ler', async ({ page }) => {
  await mockApi(page, { impersonacao: { id: 'i1', modo: 'acao', modulosConcedidos: [] } });
  await abrirAba(page);
  await expect(itens(page)).toHaveCount(1);
  await expect(page.getByRole('button', { name: /Escrever e-mail|Responder/ })).toHaveCount(0);

  await page.goto('/crm/configuracoes/email');
  await expect(page.getByText('sorriso@r.example.test')).toBeVisible();
  await expect(page.getByLabel('Trocar o endereço')).toHaveCount(0);

  await page.goto('/crm/emails/triagem');
  await expect(page).toHaveURL(/\/crm$/);
});

test('o aviso do sino e o histórico levam à aba E-mails', async ({ page }) => {
  await mockApi(page, {
    notificacoes: [
      {
        id: 'n1',
        modulo: 'crm',
        tipo: 'crm.email_recebido',
        titulo: 'Novo e-mail de Ana Souza',
        corpo: 'Abra o lead para ler e responder.',
        dados: { rota: '/crm/leads/l1', leadId: 'l1', emailId: 'e1' },
        lida_em: null,
        created_at: '2026-12-20T13:00:00.000Z',
      },
    ],
  });

  await page.goto('/crm');
  await page.getByRole('button', { name: /^Notificações/ }).click();
  await page.getByText('Novo e-mail de Ana Souza').click();
  await expect(page).toHaveURL(/\/crm\/leads\/l1\?email=e1$/);
  await expect(itens(page)).toHaveCount(1);

  await page.getByRole('tab', { name: 'Histórico', exact: true }).click();
  await expect(page.getByText('E-mail recebido')).toBeVisible();
  await page.getByRole('button', { name: 'Ver e-mails' }).click();
  await expect(itens(page)).toHaveCount(1);
});

test('triagem: liga a um lead com confirmação e descarta', async ({ page }) => {
  const estado = await mockApi(page, {
    triagem: [
      email({
        id: 't1',
        motivo: 'nao_autenticado',
        assunto: 'Troquei a conta',
        anexos: [anexo({ disponivel: false })],
      }),
      email({ id: 't2', motivo: 'remetente_desconhecido', assunto: 'Promoção' }),
    ],
  });

  await page.goto('/crm');
  await page.getByRole('link', { name: 'Triagem de e-mails' }).click();
  await expect(page.getByText('Não deu para confirmar o remetente')).toBeVisible();
  await expect(page.getByText('Pode ser alguém se passando por este endereço.')).toBeVisible();
  await expect(page.getByText('Disponível depois de ligar a um lead')).toBeVisible();
  await expect(page.getByText(/apagado depois de 30 dias/)).toBeVisible();

  await page.getByRole('button', { name: 'Ligar a um lead o e-mail Troquei a conta' }).click();

  const janela = page.getByRole('dialog', { name: 'Ligar a um lead' });

  await expect(janela.getByText(/Pode ser golpe/)).toBeVisible();
  await janela.getByRole('button', { name: /Ana Souza/ }).click();
  await expect(janela.getByText(/Não dá para desligar depois/)).toBeVisible();
  expect(estado.chamadas.some((c) => c.path.endsWith('/vincular'))).toBe(false);

  await janela.getByRole('button', { name: 'Ligar ao lead' }).click();
  await expect(page.getByText(/E-mail ligado a Ana Souza\. Os anexos aparecem/)).toBeVisible();
  await expect(page.getByText('Troquei a conta')).toHaveCount(0);

  expect(estado.chamadas.find((c) => c.path.endsWith('/vincular'))).toMatchObject({
    path: '/crm/emails/triagem/t1/vincular',
    corpo: { leadId: 'l1' },
  });

  await page.getByRole('button', { name: 'Descartar o e-mail Promoção' }).click();

  await page
    .getByRole('alertdialog', { name: 'Descartar este e-mail?' })
    .getByRole('button', { name: 'Descartar', exact: true })
    .click();

  await expect(page.getByText('E-mail descartado.')).toBeVisible();
  await expect(page.getByText('Nada para conferir')).toBeVisible();
});

test('endereço da empresa: valida, mostra a recusa no campo e troca', async ({ page }) => {
  const estado = await mockApi(page, {
    trocas: [
      erro(409, 'CONFLICT', 'Conflito', { endereco: ['Este endereço já é de outra empresa'] }),
    ],
  });

  await page.goto('/crm/configuracoes/email');

  const campo = page.getByLabel('Trocar o endereço');
  const trocar = page.getByRole('button', { name: 'Trocar endereço' });
  const trocas = () => estado.chamadas.filter((c) => c.metodo === 'PUT');

  await expect(campo).toHaveValue('sorriso');
  await expect(trocar).toBeDisabled();

  await campo.fill('são-');
  await trocar.click();
  await expect(page.getByText(/Use de 3 a 30 letras sem acento/)).toBeVisible();
  expect(trocas()).toHaveLength(0);

  await campo.fill('Azul');
  await trocar.click();
  await expect(page.getByText('Este endereço já é de outra empresa')).toBeVisible();

  await trocar.click();
  await expect(page.getByText('Endereço trocado. O antigo continua recebendo.')).toBeVisible();
  await expect(page.getByText('azul@r.example.test', { exact: true })).toBeVisible();
  expect(trocas().at(-1).corpo).toEqual({ endereco: 'azul' });
});

test('OPERADOR vê o endereço, sem trocar; indisponível avisa', async ({ page }) => {
  await mockApi(page, { role: 'OPERADOR' });
  await page.goto('/crm/configuracoes/email');
  await expect(page.getByText('sorriso@r.example.test')).toBeVisible();
  await expect(page.getByText('Só o dono da empresa pode trocar o endereço.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Triagem de e-mails' })).toHaveCount(0);

  await page.unrouteAll();
  await mockApi(page, { config: { endereco: null, recebimentoDisponivel: false } });
  await page.goto('/crm/configuracoes/email');
  await expect(page.getByText('E-mail indisponível no momento.')).toBeVisible();
  await expect(page.getByLabel('Trocar o endereço')).toHaveCount(0);
});

test('MASTER muda o limite de e-mails com motivo', async ({ page }) => {
  const master = { id: 'm1', nome: 'Master', email: 'master@example.test', role: 'MASTER' };
  const tenant = {
    id: 't1',
    nome: 'Loja Azul',
    subdomain: 'azul',
    status: 'ativo',
    origemCobranca: 'manual',
    fusoHorario: 'America/Sao_Paulo',
    trialAte: null,
    modulosContratados: ['crm'],
    featuresAtivas: [],
    dominioCustomizado: null,
    limiteEmailsDia: 200,
  };
  let enviado = null;

  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api/, '');
    let json = [];

    if (path === '/auth/session') {
      json = { accessToken: 'token', user: master };
    } else if (path === '/me') {
      json = master;
    } else if (path === '/health') {
      json = { status: 'ok', service: 'api', modules: ['crm'], uptimeSeconds: 10 };
    } else if (path === '/admin/tenants/t1/limite-emails') {
      enviado = route.request().postDataJSON();
      tenant.limiteEmailsDia = enviado.limite;
      json = tenant;
    } else if (path === '/admin/tenants/t1') {
      json = tenant;
    }

    await route.fulfill({ json });
  });

  await page.goto('/admin/tenants/t1');

  const campo = page.getByLabel('E-mails por dia');
  const alterar = page.getByRole('button', { name: 'Alterar limite' });

  await expect(campo).toHaveValue('200');
  await campo.fill('1,5');
  await alterar.click();
  await expect(page.getByText('Use um número inteiro de 0 a 100.000.')).toBeVisible();

  await campo.fill('0');
  await alterar.click();

  const dialogo = page.getByRole('dialog', { name: /Alterar o limite de e-mails/ });

  await dialogo.getByLabel('Motivo').fill('Envio em massa denunciado');
  await dialogo.getByRole('button', { name: 'Alterar limite' }).click();
  await expect(page.getByText('Bloqueado', { exact: true })).toBeVisible();
  expect(enviado).toEqual({ limite: 0, motivo: 'Envio em massa denunciado' });
});
