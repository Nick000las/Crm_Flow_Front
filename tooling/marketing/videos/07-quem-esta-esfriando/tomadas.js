/** @file Filma o prazo da etapa no editor do funil e o filtro Esfriando na lista de leads. */
import process from 'node:process';

import { APP, entrar } from '../../demo/entrar.js';
import { abrirTomada } from '../../motor/tomada.js';

const comum = {
  aparelho: 'computador',
  tamanho: { width: 440, height: 900, dpr: 3.2 },
};
const ETAPAS = ['Novo contato', 'Qualificação', 'Proposta enviada', 'Negociação', 'Fechamento'];

/** Caixa só do "Esfria após N dias", no meio de uma linha com outros dados. */
const caixaDoTrecho = (alvo) =>
  alvo.evaluate((el) => {
    const nos = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const trecho = document.createRange();
    const texto = el.textContent;
    const [achado] = texto.match(/Esfria após \d+ dias/);
    const inicio = texto.indexOf(achado);
    let passou = 0;

    for (let no = nos.nextNode(); no; no = nos.nextNode()) {
      const fim = passou + no.length;

      if (inicio >= passou && inicio < fim) {
        trecho.setStart(no, inicio - passou);
      }

      if (inicio + achado.length > passou && inicio + achado.length <= fim) {
        trecho.setEnd(no, inicio + achado.length - passou);
        break;
      }

      passou = fim;
    }

    const { x, y, width, height } = trecho.getBoundingClientRect();

    return { x, y, width, height };
  });
const pedidas = process.argv.slice(2);
const filmar = (nome) => pedidas.length === 0 || pedidas.includes(nome);

if (filmar('etapa')) {
  const t = await abrirTomada({
    ...comum,
    sessao: await entrar('e2'),
    nome: 'e2-etapa',
    url: `${APP}/crm/negocios?editar=funil`,
  });
  const { page } = t;
  const etapa = page.locator('li', { hasText: 'Proposta enviada' }).first();
  const dias = page.getByLabel('Esfria após (dias)');

  await etapa.waitFor();
  await t.gravar();

  for (const [i, nome] of ETAPAS.entries()) {
    const linha = page.locator('li', { hasText: nome }).first();

    await t.marca(`linha-${i}`, linha);
    await t.marca(`prazo-${i}`, await caixaDoTrecho(linha.getByText(/Esfria após/).last()));
  }

  await t.esperar(0.3);
  await etapa.locator('button:has(svg.lucide-pencil)').click();
  await t.esperar(2.5);
  await t.marca('aberto');
  await t.marca('dias', dias);
  await t.clicar(dias, { segundos: 0.7, desvio: { x: -10, y: 0 } });
  await t.esperar(1);
  await t.fim();
}

if (filmar('lista')) {
  const t = await abrirTomada({
    ...comum,
    sessao: await entrar('e2'),
    nome: 'e2-esfriando',
    url: `${APP}/crm`,
  });
  const { page } = t;
  const filtro = page.getByRole('button', { name: 'Esfriando' }).first();
  const cesar = page.locator('li, article, tr, [data-lead]', { hasText: 'César Pinheiro' }).first();

  await filtro.waitFor();
  await t.gravar();
  await t.marca('filtro', filtro);
  await t.clicar(filtro, { segundos: 0.7 });
  await t.esperar(0.2);
  await t.ate(page.getByText(/Esfriando há/).first());
  await t.esperar(0.7);
  await t.marca('filtrou');
  await t.marca('selo', cesar.getByText(/Esfriando há/));
  await t.marca('nome', page.getByText('César Pinheiro').first());
  await t.marca('cesar', cesar);
  await t.esperar(1);
  await t.fim();
}
