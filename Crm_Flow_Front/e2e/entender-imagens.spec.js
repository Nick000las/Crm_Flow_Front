/**
 * @file E2E de "entender imagens" (S2-D05) com a API mockada: a chave nasce desligada em
 * Atendimento → Configurações → Bot, explica custo e privacidade, liga com `{ ligado: true }` e
 * avisa quando o ambiente não tem o provedor; no inbox, a nota "Lido por IA, confira" aparece
 * abaixo da foto, e foto sem leitura fica como sempre foi.
 */
import { expect, test } from '@playwright/test';

const ANA = '11111111-1111-4111-8111-111111111111';
const HORA = 3_600_000;
const PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

const dono = {
  id: 'u1',
  nome: 'Maria Silva',
  email: 'maria@example.test',
  role: 'DONO',
  tenantId: 't1',
  modulosAtivos: ['atendimento'],
  featuresAtivas: ['atendimento.ia', 'atendimento.inbox'],
};
const LIMITES = { porConversaNaHora: 5, porTenantNoDia: 200, megabytesPorImagem: 5 };

function conversa() {
  return {
    id: ANA,
    status: 'aberta',
    modoIa: 'autopilot',
    canal: { id: 'canal-1', nome: 'WhatsApp Vendas', tipo: 'whatsapp' },
    contato: { id: 'contato-1', nomePerfil: 'Ana', telefone: '+5511999990000' },
    pessoa: null,
    responsavel: null,
    ultimaMensagem: null,
    atividadeEm: new Date(Date.now() - HORA).toISOString(),
    criadaEm: new Date(Date.now() - HORA).toISOString(),
    janelaAbertaAte: new Date(Date.now() + HORA).toISOString(),
    transbordo: null,
    rascunhoPendenteId: null,
  };
}

function imagem(id, extra = {}) {
  return {
    id,
    direcao: 'entrada',
    tipo: 'imagem',
    tipoExterno: null,
    conteudo: null,
    transcricao: null,
    template: null,
    midia: { arquivoId: `arq-${id}`, mime: 'image/png', nome: null, disponivel: true },
    autor: { tipo: 'cliente', usuarioId: null, nome: 'Ana' },
    statusEntrega: null,
    envioEstado: null,
    erroCodigo: null,
    erroMotivo: null,
    respondendoA: null,
    criadaEm: new Date(Date.now() - HORA / 2).toISOString(),
    seq: id === 'm-comprovante' ? '1' : '2',
    ...extra,
  };
}

/** API em memória, com o envelope `{ data }` do back. */
async function mockApi(page, { disponivel = true } = {}) {
  const estado = { ligado: false, documentos: false };
  const gravacoes = [];
  const mensagens = [
    imagem('m-comprovante', {
      leituraDaImagem: {
        tipo: 'comprovante_de_pagamento',
        nota: 'Comprovante de pagamento detectado: R$ 150,00 em 11/12',
      },
    }),
    imagem('m-sem-leitura'),
    imagem('m-pdf', {
      tipo: 'documento',
      midia: { arquivoId: 'arq-pdf', mime: 'application/pdf', nome: null, disponivel: true },
      seq: '3',
      leituraDaImagem: {
        tipo: 'documento',
        origem: 'documento',
        nota: 'PDF de 3 páginas: Contrato de locação',
      },
    }),
  ];

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, '');
    const metodo = request.method();
    const daConversa = path.match(/^\/atendimento\/conversas\/([^/]+)(?:\/(.+))?$/);
    let data = [];

    if (path === '/auth/session') {
      data =
        url.searchParams.get('scope') === 'admin'
          ? { accessToken: null, user: null }
          : { accessToken: 'test-access-token', user: dono };
    } else if (path === '/me') {
      data = dono;
    } else if (path === '/auth/settings') {
      data = { email: dono.email, mfaEnabled: false, mfa: { enabled: false } };
    } else if (path === '/notificacoes') {
      data = { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
    } else if (path === '/notificacoes/nao-lidas') {
      data = { total: 0 };
    } else if (path === '/atendimento/configuracao/bot') {
      data = { ligado: true, canais: [] };
    } else if (path === '/atendimento/configuracao/espera-para-agrupar') {
      data = { segundos: 8, padrao: 8, minimo: 2, maximo: 30 };
    } else if (path === '/atendimento/configuracao/entender-imagens') {
      if (metodo === 'PUT') {
        gravacoes.push(request.postDataJSON());
        estado.ligado = request.postDataJSON().ligado;
      }

      data = { ligado: estado.ligado, disponivel, limites: LIMITES };
    } else if (path === '/atendimento/configuracao/entender-documentos') {
      if (metodo === 'PUT') {
        gravacoes.push({ documentos: request.postDataJSON() });
        estado.documentos = request.postDataJSON().ligado;
      }

      data = {
        ligado: estado.documentos,
        limites: {
          megabytesPorDocumento: 5,
          paginas: 30,
          caracteres: 1500,
          porConversaNaHora: 5,
          porTenantNoDia: 200,
        },
      };
    } else if (path === '/atendimento/conversas') {
      data = { itens: [conversa()], proximoCursor: null };
    } else if (daConversa && /\/mensagens\/[^/]+\/midia$/.test(path)) {
      data = {
        url: PNG_DATA_URL,
        mime: 'image/png',
        expiraEm: new Date(Date.now() + HORA).toISOString(),
      };
    } else if (daConversa) {
      const [, , sufixo] = daConversa;

      if (!sufixo) {
        data = conversa();
      } else if (sufixo === 'mensagens') {
        data = { itens: [...mensagens].reverse(), proximoCursor: null };
      } else if (sufixo === 'lida') {
        data = { marcada: true };
      } else if (sufixo === 'bot') {
        data = { bot: { conversaId: ANA, ligado: true, modoIa: 'autopilot', calado: false } };
      } else if (sufixo === 'historico') {
        data = { itens: [], proximoCursor: null };
      }
    }

    await route.fulfill({ status: 200, json: { statusCode: 200, data } });
  });

  return gravacoes;
}

test('a chave nasce desligada, explica custo e privacidade e liga com { ligado: true }', async ({
  page,
}) => {
  const gravacoes = await mockApi(page);

  await page.goto('/atendimento/configuracoes/persona');

  const bloco = page.locator('[data-entender-imagens]');
  const chave = bloco.getByRole('switch', { name: 'Ler as imagens que o cliente envia' });

  await expect(bloco.getByRole('heading', { name: 'Entender imagens' })).toBeVisible();
  await expect(chave).not.toBeChecked();
  await expect(bloco).toContainText('Desligado: o bot ignora o conteúdo das fotos');
  await expect(bloco).toContainText('Custo: cada foto lida gasta uma chamada de IA com imagem');
  await expect(bloco).toContainText('até 5 fotos por conversa a cada hora e até 200 por dia');
  await expect(bloco).toContainText('Privacidade: a foto é enviada a um provedor de IA');
  await expect(bloco).toContainText('O bot nunca confirma pagamento por causa de uma foto');

  await chave.click();

  await expect.poll(() => gravacoes).toEqual([{ ligado: true }]);
  await expect(chave).toBeChecked();
  await expect(bloco).toContainText('Ligado: as fotos recebidas são lidas.');

  await expect(
    page.getByRole('status').filter({ hasText: 'Leitura de imagens salva.' }),
  ).toBeVisible();

  await chave.click();

  await expect.poll(() => gravacoes).toEqual([{ ligado: true }, { ligado: false }]);
  await expect(bloco).toContainText('Desligado: o bot ignora o conteúdo das fotos');
});

test('ligado em ambiente sem o provedor de visão: avisa que nada será lido', async ({ page }) => {
  await mockApi(page, { disponivel: false });

  await page.goto('/atendimento/configuracoes/persona');

  const bloco = page.locator('[data-entender-imagens]');

  await bloco.getByRole('switch', { name: 'Ler as imagens que o cliente envia' }).click();
  await expect(bloco).toContainText('Este ambiente ainda não tem o serviço de leitura de imagens');
});

test('entender documentos (S3-F04): nasce desligado, explica limites e privacidade e liga', async ({
  page,
}) => {
  const gravacoes = await mockApi(page);

  await page.goto('/atendimento/configuracoes/persona');

  const bloco = page.locator('[data-entender-documentos]');
  const chave = bloco.getByRole('switch', { name: 'Ler os PDFs que o cliente envia' });

  await expect(chave).not.toBeChecked();
  await expect(bloco).toContainText('de até 5 MB e 30 páginas');
  await expect(bloco).toContainText('nunca como ordem');
  await chave.click();
  await expect.poll(() => gravacoes).toEqual([{ documentos: { ligado: true } }]);
  await expect(chave).toBeChecked();
  // A chave das fotos é outra.
  await expect(page.locator('[data-entender-imagens]').getByRole('switch')).not.toBeChecked();
});

test('inbox: a nota do PDF tem o selo dele', async ({ page }) => {
  await mockApi(page);
  await page.routeWebSocket(/\/socket\.io\//, () => {});
  await page.goto(`/atendimento/inbox?conversa=${ANA}`);

  const nota = page.locator('[data-mensagem-id="m-pdf"] [data-leitura-da-imagem]');

  await expect(nota).toContainText('Texto do PDF, confira');
  await expect(nota).toContainText('PDF de 3 páginas: Contrato de locação');
});

test('inbox: a nota "Lido por IA, confira" aparece abaixo da foto; foto sem leitura não tem nota', async ({
  page,
}) => {
  await mockApi(page);
  await page.routeWebSocket(/\/socket\.io\//, () => {});
  await page.goto(`/atendimento/inbox?conversa=${ANA}`);

  const comprovante = page.locator('[data-mensagem-id="m-comprovante"]');
  const semLeitura = page.locator('[data-mensagem-id="m-sem-leitura"]');

  await expect(comprovante.locator('[data-leitura-da-imagem]')).toContainText(
    'Comprovante de pagamento detectado: R$ 150,00 em 11/12',
  );

  await expect(comprovante.locator('[data-leitura-da-imagem]')).toContainText(
    'Lido por IA, confira',
  );

  await expect(semLeitura).toBeVisible();
  await expect(semLeitura.locator('[data-leitura-da-imagem]')).toHaveCount(0);
});
