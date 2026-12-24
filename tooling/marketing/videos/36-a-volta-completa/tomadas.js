/**
 * @file Telas da volta da Lívia: cada tomada recria a cliente pela API no ponto certo da história,
 * então qualquer uma pode ser regravada sozinha. Uso: `node tomadas.js [lead|funil|...]`.
 */
import process from 'node:process';

import { clienteDaApi } from '../../demo/api.js';
import { APP, entrar } from '../../demo/entrar.js';
import { SENHA } from '../../demo/equipe.js';
import { abrirTomada } from '../../motor/tomada.js';

const EMPRESA = 'e6';
const POS_VENDA = 'ea083cec-c1f0-421e-bc94-959cc41f9dc6';
const NOME = 'Lívia Prado';
const EMAIL = 'livia@exemplo.com.br';
const TELEFONE = '(11) 90000-0212';
const TITULO = '12 cadeiras para o estúdio';
const TAREFA = 'Confirmar a medida das mesas';
const ETAPAS = ['Novo contato', 'Qualificação', 'Proposta enviada', 'Negociação', 'Fechamento'];

const api = await clienteDaApi('http://127.0.0.1:3490').entrar(
  `marcos.teixeira.${EMPRESA}@exemplo.com.br`,
  SENHA,
);
const pedidas = process.argv.slice(2);
const filmar = (nome) => pedidas.length === 0 || pedidas.includes(nome);

/** Só a cliente deste vídeo vai para a lixeira. */
async function limpar() {
  const { itens } = await api.post('/crm/leads/search', { busca: EMAIL, filtros: [] });

  for (const { id, email } of itens.filter((lead) => lead.email === EMAIL)) {
    await api.delete(`/crm/leads/${id}`);
    console.log('apagada', email);
  }
}

/** Recria a Lívia com o negócio na etapa pedida. */
async function criarLivia(etapa, { tarefa = false, ganhou = false } = {}) {
  await limpar();

  const { id } = await api.post('/crm/leads', {
    nome: NOME,
    email: EMAIL,
    telefone: TELEFONE,
    empresa: 'Estúdio Prado',
    valor: 14268,
  });
  const [negocio] = await api.get(`/crm/leads/${id}/oportunidades`);

  await api.put(`/crm/oportunidades/${negocio.id}`, {
    titulo: TITULO,
    expectedUpdatedAt: negocio.atualizadaEm,
  });

  const funil = (await api.get('/crm/configuracoes/pipelines')).find(({ padrao }) => padrao);
  const chaves = funil.status.map(({ key }) => key);
  const ate = ETAPAS.indexOf(etapa);

  for (const status of chaves.slice(1, ate + 1)) {
    await api.patch(`/crm/oportunidades/${negocio.id}/status`, { status });
  }

  if (tarefa) {
    await api.post(`/crm/leads/${id}/atividades`, {
      tipo: 'tarefa',
      titulo: TAREFA,
      concluida: true,
    });
  }

  if (ganhou) {
    const status = funil.status.find(({ category }) => category === 'ganho').key;

    await api.patch(`/crm/oportunidades/${negocio.id}/status`, { status });
  }

  return id;
}

const abrir = async (nome, rota, tamanho = {}) =>
  abrirTomada({
    nome: `e6-36-${nome}`,
    url: `${APP}${rota}`,
    aparelho: 'computador',
    tamanho: { width: 640, height: 640, dpr: 3, ...tamanho },
    sessao: await entrar(EMPRESA),
  });
const cartaoDe = (page) => page.locator('li[data-item-animado]').filter({ hasText: NOME }).first();

/** O quadro só monta as colunas à vista: rola até a última antes de procurar o cartão. */
async function rolarQuadro(page) {
  await page.locator('li[data-item-animado]').first().waitFor();

  await page.evaluate(() => {
    const rolaveis = [...document.querySelectorAll('main *')].filter(
      (el) => el.scrollWidth > el.clientWidth + 200 && getComputedStyle(el).overflowX !== 'visible',
    );

    for (const el of rolaveis) {
      el.scrollTo({ left: el.scrollWidth, behavior: 'instant' });
    }
  });
}

if (filmar('lead')) {
  await limpar();

  const t = await abrir('lead', '/crm/leads/novo', { width: 440, height: 700, dpr: 3 });
  const { page } = t;
  const nome = page.getByLabel('Nome', { exact: false }).first();

  await nome.waitFor();
  await t.gravar();
  await t.marca('inicio');
  await t.clicar(nome, { segundos: 0.3 });
  await t.digitar(NOME, 18);
  await t.clicar(page.getByLabel('E-mail').first(), { segundos: 0.3, antes: 0.05 });
  await t.digitar(EMAIL, 28);
  await t.clicar(page.getByLabel('Telefone').first(), { segundos: 0.3, antes: 0.05 });
  await t.digitar('11900000212', 20);
  await t.marca('telefone', page.getByLabel('Telefone').first());
  await t.clicar(page.getByRole('button', { name: 'Criar lead' }), { segundos: 0.4 });
  await t.marca('criou');
  await t.ate(page.getByText(NOME));
  await t.esperar(0.4);
  await t.marca('lista', page.getByText(NOME).first());
  await t.clicar(page.getByText(NOME).first(), { segundos: 0.5 });
  await t.ate(page.getByRole('tab', { name: 'Dados' }));
  await t.marca('ficha');
  await t.esperar(1.6);
  await t.fim();
}

if (filmar('funil')) {
  await criarLivia('Novo contato');

  const t = await abrir('funil', '/crm/negocios', { width: 720, height: 760 });
  const { page } = t;
  const cartao = cartaoDe(page);

  await cartao.waitFor();
  await t.gravar();
  await t.marca('cartao', cartao);
  await t.esperar(0.2);

  await t.arrastar(cartao, page.getByRole('heading', { name: 'Qualificação' }).first(), {
    segundos: 1,
    desvio: { x: 40, y: 150 },
  });

  await t.marca('solto');
  await t.esperar(1.2);
  await t.marca('chegou', cartao);
  await t.fim();
}

if (filmar('tarefa')) {
  await criarLivia('Qualificação');

  const t = await abrir('tarefa', '/crm/negocios');
  const { page } = t;

  await cartaoDe(page).click();
  await page.getByRole('button', { name: 'Criar tarefa' }).click();

  const dialogo = page.getByRole('dialog', { name: 'Criar tarefa' });

  // A data entra antes de filmar: vazio, o campo do Chromium aparece em inglês.
  await dialogo.getByLabel('Agendada para').fill('2026-12-28T10:00');
  await t.gravar();
  await t.marca('dialogo', dialogo);
  await t.clicar(dialogo.getByLabel('Título'), { segundos: 0.4, antes: 0.05 });
  await t.digitar(TAREFA, 18);
  await t.esperar(0.4);
  await t.clicar(dialogo.getByRole('button', { name: 'Criar tarefa' }), { segundos: 0.5 });
  await t.marca('criou');
  await t.ate(page.getByText(TAREFA));
  await t.esperar(1.6);
  await t.marca('feita', page.getByText(TAREFA));
  await t.fim();
}

if (filmar('orcamento')) {
  await criarLivia('Fechamento');

  const t = await abrir('orcamento', '/crm/negocios', { height: 700 });
  const { page } = t;

  await rolarQuadro(page);
  await cartaoDe(page).click();

  const secao = page.getByTestId('orcamentos');
  const editor = page.getByTestId('orcamento-editor');

  await secao.getByRole('button', { name: 'Novo orçamento' }).waitFor();
  await secao.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await secao.getByRole('button', { name: 'Novo orçamento' }).click();
  await editor.getByLabel('Buscar no catálogo').waitFor();
  await t.gravar();
  await t.marca('editor', editor);
  await t.clicar(editor.getByLabel('Buscar no catálogo'), { segundos: 0.3 });
  await t.digitar('cadeira', 16);

  const achado = editor.getByRole('button', { name: /^Adicionar Cadeira ergonômica/ });

  await t.ate(achado);
  await t.esperar(0.3);
  await t.clicar(achado, { segundos: 0.35 });
  await t.ate(editor.getByLabel('Quantidade'));
  await t.esperar(0.3);
  await t.clicar(editor.getByLabel('Quantidade'), { segundos: 0.3 });
  await t.tecla('Control+a');
  await t.digitar('12', 8);
  await t.esperar(0.5);
  await t.marca('total');
  await t.clicar(editor.getByRole('button', { name: 'Criar orçamento' }), { segundos: 0.35 });
  await t.marca('criou');
  await t.ate(secao.locator('[data-testid^="orcamento-"]'));
  await t.esperar(1.4);
  await t.marca('cartao', secao);
  await t.fim();
}

if (filmar('ganhou')) {
  await criarLivia('Fechamento');

  const t = await abrir('ganhou', '/crm/negocios', { height: 760 });
  const { page } = t;
  const cartao = cartaoDe(page);

  await rolarQuadro(page);
  await cartao.waitFor();
  await t.gravar();
  await t.marca('cartao', cartao);
  await t.esperar(0.2);

  // Pega o cartão pela base: assim ele chega sem cobrir a faixa verde.
  const { x, y, width, height } = await cartao.boundingBox();
  const base = { x, y: y + height - 7, width, height: 4 };

  await t.arrastar(base, page.locator('[data-faixa="ganhou"]'), {
    segundos: 1.1,
    pausa: 0.5,
    desvio: { x: 30, y: -23 },
  });

  await t.marca('solto');
  await t.esperar(2);
  await t.fim();
}

if (filmar('pos')) {
  await criarLivia('Fechamento', { tarefa: true, ganhou: true });

  const t = await abrir('pos', `/crm/negocios?pipeline=${POS_VENDA}`, { height: 760 });
  const { page } = t;
  const cartao = cartaoDe(page);

  await cartao.waitFor();
  await t.gravar();
  await t.marca('cartao', cartao);
  await t.esperar(0.5);
  await t.clicar(cartao, { segundos: 0.6 });
  await t.ate(page.getByRole('button', { name: 'Editar lead' }));
  await t.marca('abriu');
  await t.esperar(1.6);
  await t.fim();
}
