/**
 * @file Tomadas do Reel 25: o cliente marca a visita pela página pública e ela aparece na agenda. Precisa do ambiente de
 * demonstração no ar; `MKT_DEMO` é a pasta dele e os dados são os da empresa e5.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import { APP, entrar } from '../../demo/entrar.js';
import { abrirTomada } from '../../motor/tomada.js';

const dados = JSON.parse(
  readFileSync(path.join(process.env.MKT_DEMO, 'sessoes', 'e5.json'), 'utf8'),
);
const t = await abrirTomada({
  nome: 'e5-25-cliente',
  url: dados.agenda.linkPublico,
  aparelho: 'celular',
  tamanho: { dpr: 3.4 },
});
const { page } = t;
const opcao = (nome) => page.getByRole('button', { name: nome });
const terca = page.locator('button', { hasText: /terça, /i });
const hora = page.locator('button', { hasText: /13:00.*Camila/s });
const nome = page.locator('#agendar-nome');
const telefone = page.locator('#agendar-telefone');
const aceite = page.getByRole('checkbox');
const agendar = page.getByRole('button', { name: 'Agendar', exact: true });

await opcao(/Visita técnica/).waitFor();
await t.gravar();
await t.marca('servicos', page.locator('fieldset').first());
await t.esperar(0.3);
await t.clicar(opcao(/Visita técnica/), { segundos: 0.2 });
await t.marca('servico');
await t.ate(terca);
await t.esperar(0.5);
await t.marca('diaPronto', terca);
await t.clicar(terca, { segundos: 0.4 });
await t.marca('dia', terca);
await t.ate(hora);
await t.esperar(0.3);
await t.rolar(170, 0.7);
await t.marca('horaPronta', hora);
await t.clicar(hora, { segundos: 0.4 });
await t.marca('hora');
await t.esperar(0.8);
await t.marca('dados', nome);
await t.clicar(nome, { segundos: 0.2 });
await t.digitar('Mônica Serrano', 24);
await t.clicar(telefone, { segundos: 0.2 });
await t.digitar('(11) 90000-0123', 24);
await t.marca('digitado', telefone);
await t.esperar(0.2);
await aceite.scrollIntoViewIfNeeded();
await t.esperar(0.2);
await t.clicar(aceite, { segundos: 0.2 });
await agendar.scrollIntoViewIfNeeded();
await t.esperar(0.3);
await t.marca('agendar', agendar);
await t.clicar(agendar, { segundos: 0.2 });
await t.ate(page.getByText('Horário agendado!'));
await t.esperar(0.6);
await t.marca('pronto', page.getByText('Horário agendado!'));
await t.marca('anote', page.getByText(/^Anote:/));
await t.marca('calendario', page.getByRole('button', { name: 'Adicionar ao calendário' }));
await t.esperar(1.6);
await t.clicar(page.getByRole('button', { name: 'Adicionar ao calendário' }), { segundos: 0.4 });
await t.esperar(1);
await t.fim();

// Do outro lado: a mesma visita na agenda da empresa
const lado = await abrirTomada({
  nome: 'e5-25-agenda',
  url: `${APP}/agenda?data=2026-12-29`,
  aparelho: 'celular',
  tamanho: { dpr: 3.4 },
  sessao: await entrar('e5', 'marcos'),
});
const visita = lado.page.getByText('Mônica Serrano').filter({ visible: true }).first();

await visita.waitFor();
await lado.gravar();
await lado.esperar(0.6);
await lado.marca('visita', visita);
await lado.esperar(1);
await lado.fim();
