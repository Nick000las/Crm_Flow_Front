/**
 * @file E2E das automações do funil (S2-F01 a S3-D03): o rascunho não se perde ao trocar de aba ou
 * fechar, a barra de salvar fica à vista, a sequência de pós-venda é um cartão só e nasce
 * desligada, e a data do cliente grava o campo e a direção.
 */
import { expect, test } from '@playwright/test';

import { etapa, resposta, respostaDoQuadro, semAutomacao, usuario } from './helpers/funil.js';

const status = [
  etapa('s1', 'novo', 'Novo', 'aberto'),
  etapa('s2', 'ganho', 'Ganho', 'ganho'),
  etapa('s3', 'perdido', 'Perdido', 'perdido'),
];
const funil = {
  id: 'p1',
  nome: 'Vendas',
  tipo: 'sales',
  position: 0,
  padrao: true,
  ativo: true,
  visivelOperador: true,
  oportunidades: 0,
  automacao: semAutomacao,
  status,
};
const gatilhos = {
  gatilhos: [],
  mensagensPorPessoaPorDia: 2,
  versao: 1,
  atualizadoEm: null,
  atualizadoPor: null,
  opcoes: {
    funis: [
      {
        id: 'p1',
        nome: 'Vendas',
        tipo: 'sales',
        etapas: status.map(({ key, label, category }) => ({
          chave: key,
          nome: label,
          categoria: category,
        })),
      },
    ],
    templates: [{ id: 't1', nome: 'retorno', categoria: 'utility', idioma: 'pt_BR', corpo: 'Oi' }],
    camposDeData: [{ chave: 'proximo_followup', nome: 'Próximo follow-up' }],
    autonomias: [],
    travas: {
      mensagensPorPessoaTeto: 5,
      lacoMinutos: 30,
      aprovacaoHoras: 72,
      reativacoesPorDia: 50,
    },
  },
};

async function abrirAutomacoes(page, { aoGravar = () => {}, dados = gatilhos } = {}) {
  const user = { ...usuario('DONO'), modulosAtivos: ['crm', 'kanban_universal', 'automacoes'] };
  let atuais = dados;

  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api/, '');
    let data = respostaDoQuadro(path, status);

    if (path === '/auth/session') {
      data = { accessToken: 'test-access-token', user };
    } else if (path === '/me') {
      data = user;
    } else if (path === '/crm/configuracoes/pipelines') {
      data = [funil];
    } else if (path === '/automacoes/gatilhos') {
      data = atuais;
    } else if (path === '/automacoes/execucoes') {
      data = { itens: [] };
    } else if (path === '/automacoes/funis/p1/gatilhos') {
      const corpo = route.request().postDataJSON();

      aoGravar(corpo);

      atuais = {
        ...atuais,
        gatilhos: corpo.gatilhos,
        mensagensPorPessoaPorDia: corpo.mensagensPorPessoaPorDia,
        versao: atuais.versao + 1,
      };

      data = atuais;
    }

    await route.fulfill(resposta(data));
  });

  await page.goto('/crm/negocios?pipeline=p1&editar=funil');

  const painel = page.getByRole('dialog', { name: 'Funil Vendas' });

  await painel.getByRole('tab', { name: 'Automações' }).click();

  return painel;
}

async function novaAutomacao(page, painel, opcao) {
  await painel.getByRole('button', { name: 'Nova automação' }).click();
  await page.getByRole('menuitem', { name: opcao }).click();
}

async function escolherMensagem(page, painel, rotulo) {
  await painel.getByRole('combobox', { name: rotulo }).click();
  await page.getByRole('option', { name: /retorno/ }).click();
}

const salvar = (painel) => painel.getByRole('button', { name: 'Salvar automações' });

test('trocar de aba ou fechar com automação não salva pede confirmação e não perde nada', async ({
  page,
}) => {
  const painel = await abrirAutomacoes(page);
  const aviso = page.getByRole('alertdialog', { name: 'Descartar alterações não salvas?' });
  const espera = painel.getByRole('spinbutton', { name: /Sem resposta há/ });

  await novaAutomacao(page, painel, /Cobrar quem não respondeu/);
  await espera.fill('48');
  await expect(painel.getByText('Você tem alterações não salvas')).toBeVisible();

  await painel.getByRole('tab', { name: 'Acesso' }).click();
  await aviso.getByRole('button', { name: 'Continuar editando' }).click();
  await expect(aviso).toBeHidden();

  await expect(painel.getByRole('tab', { name: 'Automações' })).toHaveAttribute(
    'aria-selected',
    'true',
  );

  await expect(espera).toHaveValue('48');

  await page.keyboard.press('Escape');
  await aviso.getByRole('button', { name: 'Continuar editando' }).click();
  await expect(aviso).toBeHidden();
  await expect(espera).toHaveValue('48');

  await painel.getByRole('tab', { name: 'Acesso' }).click();
  await aviso.getByRole('button', { name: 'Descartar alterações' }).click();
  await expect(painel.getByRole('switch', { name: 'Visível para operadores' })).toBeVisible();

  // Sem nada pendente, a aba troca direto.
  await painel.getByRole('tab', { name: 'Automações' }).click();
  await expect(painel.getByText('Nenhuma automação neste funil')).toBeVisible();
  await expect(aviso).toBeHidden();
});

test('a barra de salvar fica à vista, e salvar recolhe a automação numa frase', async ({
  page,
}) => {
  let gravado = null;
  const painel = await abrirAutomacoes(page, {
    aoGravar: (corpo) => {
      gravado = corpo;
    },
  });

  await page.setViewportSize({ width: 1280, height: 520 });
  await novaAutomacao(page, painel, /Cobrar quem não respondeu/);
  await painel.getByRole('spinbutton', { name: /Sem resposta há/ }).scrollIntoViewIfNeeded();
  await expect(salvar(painel)).toBeInViewport();

  // Falta a mensagem: o erro aparece e o foco vai para ela.
  await salvar(painel).click();
  await expect(painel.getByText('Escolha a mensagem.')).toBeVisible();
  await expect(painel.getByRole('combobox', { name: 'Mensagem' })).toBeFocused();
  expect(gravado).toBeNull();

  await escolherMensagem(page, painel, 'Mensagem');
  await painel.getByRole('combobox', { name: 'Quem envia?' }).click();
  await page.getByRole('option', { name: 'O CRM, sozinho' }).click();
  await salvar(painel).click();
  await expect(page.getByText('Automações salvas. Valem daqui para frente.')).toBeVisible();

  expect(gravado).toEqual({
    gatilhos: [
      {
        id: expect.any(String),
        etapa: 'novo',
        quando: 'sem_resposta',
        espera: { quantidade: 24, unidade: 'horas' },
        maximoDeFollowUps: 2,
        nome: null,
        ativo: true,
        acoes: [{ tipo: 'enviar_template', autonomia: 'autonomo', templateId: 't1' }],
      },
    ],
    mensagensPorPessoaPorDia: 2,
    versaoAtual: 1,
  });

  const frase = painel.getByRole('button', {
    name: 'Cliente não responde há 24 horas em Novo (até 2 vezes): enviar mensagem',
  });

  await expect(frase).toHaveAttribute('aria-expanded', 'false');
  await expect(painel.getByRole('combobox', { name: 'Mensagem' })).toHaveCount(0);
  await frase.click();
  await expect(painel.getByRole('combobox', { name: 'Mensagem' })).toContainText('retorno');
});

test('chamar de volta quem sumiu mostra o teto diário, nasce desligada e grava os dias', async ({
  page,
}) => {
  let gravado = null;
  const painel = await abrirAutomacoes(page, {
    aoGravar: (corpo) => {
      gravado = corpo;
    },
  });

  await novaAutomacao(page, painel, /Chamar de volta quem sumiu/);

  await expect(painel.getByText('No máximo 50 por dia.')).toBeVisible();
  await expect(painel.getByRole('switch', { name: /^Ligar: Cliente sem/ })).not.toBeChecked();

  await expect(painel.getByText(/vence em 72 horas/)).toBeHidden();
  await painel.getByText('Regras de segurança').click();
  await expect(painel.getByText(/vence em 72 horas/)).toBeVisible();

  await painel.getByRole('spinbutton', { name: /Sem conversar há/ }).fill('90');
  await escolherMensagem(page, painel, 'Mensagem');
  await salvar(painel).click();

  await expect.poll(() => gravado).not.toBeNull();

  expect(gravado.gatilhos[0]).toMatchObject({
    quando: 'sem_interacao',
    ativo: false,
    etapa: '',
    intervaloMinimoDias: 30,
    espera: { quantidade: 90, unidade: 'dias' },
  });
});

test('a sequência de 3 mensagens é um cartão só, e a data do cliente grava o campo e a direção', async ({
  page,
}) => {
  let gravado = null;
  const painel = await abrirAutomacoes(page, {
    aoGravar: (corpo) => {
      gravado = corpo;
    },
  });
  const sequencia = painel.getByRole('button', {
    name: '3 mensagens depois da venda: no dia, 3 dias e 7 dias depois',
  });

  await novaAutomacao(page, painel, /3 mensagens depois da venda/);

  await expect(painel.getByRole('switch', { name: /^Ligar:/ })).toHaveCount(1);
  await expect(painel.getByRole('switch', { name: /^Ligar:/ })).not.toBeChecked();
  await expect(painel.getByText(/^Desligada: preencha/)).toBeVisible();

  for (const ordem of ['1ª', '2ª', '3ª']) {
    await escolherMensagem(page, painel, `${ordem} mensagem`);
  }

  await sequencia.click();
  await novaAutomacao(page, painel, /Lembrar de uma data do cliente/);
  await painel.getByRole('combobox', { name: 'Qual data' }).click();
  await page.getByRole('option', { name: 'Próximo follow-up' }).click();
  await escolherMensagem(page, painel, /^Mensagem/);
  await painel.getByRole('switch', { name: /^Ligar: 3 mensagens/ }).click();
  await salvar(painel).click();
  await expect.poll(() => gravado).not.toBeNull();

  expect(
    gravado.gatilhos.map(({ quando, ativo, nome, espera }) => [
      quando,
      ativo,
      nome,
      espera.quantidade,
    ]),
  ).toEqual([
    ['ganho', true, 'Régua D+0', 0],
    ['ganho', true, 'Régua D+3', 3],
    ['ganho', true, 'Régua D+7', 7],
    ['data_do_campo', false, null, 3],
  ]);

  expect(gravado.gatilhos[3]).toMatchObject({
    etapa: '',
    campo: 'proximo_followup',
    direcao: 'antes',
    espera: { quantidade: 3, unidade: 'dias' },
  });

  // Relida do servidor, continua um cartão só.
  await expect(sequencia).toHaveAttribute('aria-expanded', 'false');
  await expect(painel.getByRole('switch', { name: /^Ligar:/ })).toHaveCount(2);
});
