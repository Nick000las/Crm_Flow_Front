/**
 * @file Tomadas do Reel "Segunda, oito da manhã", no celular: o Início, o histórico de um lead e a
 * previsão do mês. Só leitura, nada muda na demonstração.
 */
import process from 'node:process';

import { APP, entrar } from '../../demo/entrar.js';
import { abrirTomada } from '../../motor/tomada.js';

/** `node tomadas.js inicio,previsao` grava só essas; sem nada, grava as três. */
const pedidas = process.argv[2]?.split(',') ?? ['inicio', 'historico', 'previsao'];
const abrir = async (nome, rota) =>
  abrirTomada({
    nome,
    url: `${APP}${rota}`,
    sessao: await entrar('e1', 'marcos'),
    aparelho: 'celular',
    tamanho: { dpr: 4 },
  });

if (pedidas.includes('inicio')) {
  const t = await abrir('e1-05-inicio', '/dashboard');
  const painel = (titulo) =>
    t.page.locator('section, article, [data-slot="card"]').filter({ hasText: titulo }).last();

  await t.page.getByText('Leandro Vidal').waitFor();

  await t.page.evaluate(() => {
    const alvo = [...document.querySelectorAll('h2, h3')].find((el) =>
      el.textContent.includes('Negócios atrasados'),
    );

    let rolavel = alvo.parentElement;

    while (rolavel.scrollHeight <= rolavel.clientHeight + 20 || rolavel.clientHeight > 900) {
      rolavel = rolavel.parentElement;
    }

    alvo.scrollIntoView({ block: 'start' });
    rolavel.scrollTop -= 36;
  });

  await t.gravar();
  await t.marca('atrasados', painel('Negócios atrasados'));
  await t.marca('esfriando', painel('Leads esfriando'));
  await t.esperar(1.2);
  await t.fim();
}

if (pedidas.includes('historico')) {
  const t = await abrir('e1-05-historico', '/crm');

  await t.page
    .getByPlaceholder(/Buscar/)
    .first()
    .fill('Luciana Brandão');

  await t.page.getByText('Luciana Brandão').first().click();
  await t.page.getByRole('tab', { name: 'Histórico' }).waitFor();
  await t.gravar();
  await t.esperar(0.4);
  await t.clicar(t.page.getByRole('tab', { name: 'Histórico' }), { segundos: 0.3 });
  await t.ate(t.page.getByText('Camila Rocha alterou'));
  await t.esperar(0.8);
  await t.marca('topo', { x: 0, y: 0, width: 390, height: 440 });

  await t
    .marca('etapa', t.page.getByText('Proposta enviada → Negociação').first())
    .catch(() => t.marca('etapa', t.page.getByText('Camila Rocha alterou').first()));

  await t.esperar(0.5);
  await t.fim();
}

if (pedidas.includes('previsao')) {
  const mes = new Date().toISOString().slice(0, 7);
  const t = await abrir('e1-05-previsao', `/crm/forecast?de=${mes}&ate=${mes}`);
  const linha = (rotulo) =>
    t.page.getByText(rotulo, { exact: true }).first().locator('xpath=../..');

  await t.page.getByText('Valor provável').first().waitFor();
  await t.gravar();
  await t.marca('realizado', linha('Realizado'));
  await t.marca('provavel', linha('Valor provável'));
  await t.marca('tudoFecha', linha('Se tudo fechar'));
  await t.esperar(0.5);
  await t.fim();
}
