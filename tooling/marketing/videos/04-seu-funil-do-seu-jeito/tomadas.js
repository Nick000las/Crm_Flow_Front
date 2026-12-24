/**
 * @file Tomadas do Reel "Seu funil, do seu jeito": a segunda etapa ganha outro nome, outro lugar e
 * outra cor, e a ficha de um cliente já mostra a mudança. Depois de gravar, desfaça no editor.
 */
import process from 'node:process';

import { APP, entrar } from '../../demo/entrar.js';
import { abrirTomada } from '../../motor/tomada.js';

const NOME = 'Amostra na mão do cliente';
const COR = '#12A594';
const pedidas = process.argv[2]?.split(',') ?? ['editor', 'ficha'];

if (pedidas.includes('editor')) {
  const t = await abrirTomada({
    nome: 'e1-04-editor',
    url: `${APP}/crm/negocios?editar=funil`,
    sessao: await entrar('e1', 'marcos'),
    aparelho: 'computador',
    tamanho: { width: 540, height: 1340, dpr: 2.8 },
  });
  const { page } = t;
  const botao = (texto) => page.getByRole('button', { name: texto, exact: true });
  const linha = (nome) => botao(`Renomear etapa ${nome}`).locator('xpath=ancestor::li[1]');

  await botao('Renomear etapa Qualificação').click();
  await page.keyboard.press('Control+A');
  await page.keyboard.press('Delete');
  await t.gravar();

  const texto = await page.locator('input:focus').evaluate((el) => {
    const caixa = el.getBoundingClientRect();
    const estilo = getComputedStyle(el);

    return {
      x:
        caixa.x + Number.parseFloat(estilo.paddingLeft) + Number.parseFloat(estilo.borderLeftWidth),
      y: caixa.y + caixa.height / 2,
      width: caixa.width,
      height: Number.parseFloat(estilo.fontSize),
    };
  });

  await t.marca('texto', texto);
  await t.digitar(NOME, 11);
  await t.esperar(0.3);
  await t.tecla('Enter');
  await t.ate(botao(`Renomear etapa ${NOME}`));
  await t.esperar(0.4);

  const lista = page.getByRole('list', { name: /Etapas de/ });

  await t.marca('nomeada', linha(NOME));
  await t.marca('lista', lista);
  await t.marca('topo', lista);

  await t.arrastar(botao(`Reordenar ${NOME}`), botao('Reordenar Proposta enviada'), {
    segundos: 0.9,
    desvio: { x: 0, y: 8 },
  });

  await t.esperar(0.6);
  await t.marca('ordenada', linha(NOME));
  await t.clicar(botao(`Editar etapa ${NOME}`), { segundos: 0.6 });

  const cor = page.getByRole('textbox', { name: 'Cor', exact: true });

  await t.ate(cor);
  await t.esperar(0.3);
  await t.marca('painelCor', page.getByRole('region', { name: `Editar etapa ${NOME}` }));
  await t.marca('campoCor', cor);
  await t.clicar(cor, { segundos: 0.5 });
  await page.keyboard.press('Control+A');
  await page.keyboard.press('Delete');
  await t.digitar(COR, 12);
  await t.marca('trocada', cor);
  await t.esperar(0.4);
  await t.clicar(botao('Salvar etapa'), { segundos: 0.6 });
  await t.assentar();
  await t.esperar(0.9);
  await t.marca('pintada', linha(NOME));
  await t.marca('linha', linha(NOME));

  const bolinha = await linha(NOME).evaluate((el) => {
    const alvo = [...el.querySelectorAll('span, div, i')].find(
      (no) => getComputedStyle(no).backgroundColor === 'rgb(18, 165, 148)',
    );
    const { x, y, width, height } = alvo.getBoundingClientRect();

    return { x, y, width, height };
  });

  await t.marca('bolinha', bolinha);
  await t.esperar(0.8);
  await t.fim();
}

if (pedidas.includes('ficha')) {
  const t = await abrirTomada({
    nome: 'e1-04-ficha',
    url: `${APP}/crm`,
    sessao: await entrar('e1', 'marcos'),
    aparelho: 'computador',
    tamanho: { width: 480, height: 900, dpr: 3.5 },
  });
  const { page } = t;

  await page
    .getByPlaceholder(/Buscar/)
    .first()
    .fill('Marina Couto');

  await page.getByText('Marina Couto').first().click();
  await page.getByRole('tab', { name: 'Histórico' }).waitFor();
  await t.gravar();

  const ponto = await page.evaluate(() => {
    const alvo = [...document.querySelectorAll('[role="dialog"] *')].find(
      (no) => getComputedStyle(no).backgroundColor === 'rgb(18, 165, 148)',
    );
    const { x, y, width, height } = alvo.getBoundingClientRect();

    return { x, y, width, height };
  });

  await t.marca('ponto', ponto);
  await t.esperar(0.5);
  await t.fim();
}
