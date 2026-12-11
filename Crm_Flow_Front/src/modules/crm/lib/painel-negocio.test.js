import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  caminhoDoPainel,
  camposDaEdicaoRapida,
  destinoDaFichaCompleta,
  entradasDoHistorico,
  legendaDoHistorico,
  resumoDaTarefa,
  textoDaProbabilidade,
} from './painel-negocio.js';

test('o painel abre em rota filha de Negócios e mantém a query da tela', () => {
  assert.deepEqual(caminhoDoPainel('o 1', '?pipeline=p1&visao=lista'), {
    pathname: '/crm/negocios/oportunidades/o%201',
    search: '?pipeline=p1&visao=lista',
  });

  assert.equal(caminhoDoPainel('o1').search, '');
});

test('a ficha completa abre sobre Negócios, na aba Oportunidades com o negócio em destaque', () => {
  const destino = destinoDaFichaCompleta({
    leadId: 'l1',
    oportunidadeId: 'o1',
    search: '?pipeline=p1',
    focoAoFechar: 'crm-card-o1',
  });

  assert.deepEqual(destino.to, { pathname: '/crm/negocios/leads/l1', search: '?pipeline=p1' });

  assert.deepEqual(destino.state, {
    aba: 'oportunidades',
    oportunidadeId: 'o1',
    focoAoFechar: 'crm-card-o1',
  });

  assert.equal(
    'focoAoFechar' in destinoDaFichaCompleta({ leadId: 'l', oportunidadeId: 'o' }).state,
    false,
  );
});

test('a edição rápida mostra só nome, telefone e e-mail que o papel vê', () => {
  const campos = [{ chave: 'nome' }, { chave: 'cpf' }, { chave: 'email' }, { chave: 'telefone' }];

  assert.deepEqual(
    camposDaEdicaoRapida(campos).map((campo) => campo.chave),
    ['nome', 'email', 'telefone'],
  );

  assert.deepEqual(camposDaEdicaoRapida([{ chave: 'nome' }]), [{ chave: 'nome' }]);
  assert.deepEqual(camposDaEdicaoRapida([]), []);
});

test('a próxima tarefa traz o título, a data e o atraso', () => {
  const agora = new Date('2026-12-10T12:00:00.000Z');

  assert.equal(resumoDaTarefa(null), null);
  assert.equal(resumoDaTarefa(undefined), null);

  const atrasada = resumoDaTarefa(
    { titulo: 'Ligar', tipo: 'ligacao', agendadaPara: '2026-12-09T12:00:00.000Z' },
    agora,
  );

  assert.equal(atrasada.titulo, 'Ligar');
  assert.equal(atrasada.atrasada, true);
  assert.match(atrasada.quando, /09\/12\/2026/);

  const futura = resumoDaTarefa(
    { titulo: 'Ligar', tipo: 'ligacao', agendadaPara: '2026-12-11T12:00:00.000Z' },
    agora,
  );

  assert.equal(futura.atrasada, false);

  const semData = resumoDaTarefa({ titulo: 'Ligar', tipo: 'ligacao', agendadaPara: null }, agora);

  assert.deepEqual(semData, { titulo: 'Ligar', quando: 'Sem data', atrasada: false });
});

test('a legenda do histórico diz se é do negócio ou da pessoa', () => {
  assert.equal(legendaDoHistorico(null), 'Nada registrado ainda.');
  assert.equal(legendaDoHistorico({ vinculado: true, itens: [] }), 'Nada registrado ainda.');
  assert.equal(legendaDoHistorico({ vinculado: true, itens: [{}] }), 'Deste negócio');
  assert.equal(legendaDoHistorico({ vinculado: false, itens: [{}] }), 'Da pessoa');
});

test('o histórico mostra no máximo cinco entradas', () => {
  assert.equal(entradasDoHistorico({ itens: [1, 2, 3, 4, 5, 6, 7] }).length, 5);
  assert.deepEqual(entradasDoHistorico(undefined), []);
});

test('a probabilidade some quando o papel não a vê', () => {
  assert.equal(textoDaProbabilidade({ probabilidadeEfetiva: 40 }), '40%');
  assert.equal(textoDaProbabilidade({ probabilidadeEfetiva: 0 }), '0%');
  assert.equal(textoDaProbabilidade({}), null);
  assert.equal(textoDaProbabilidade({ probabilidadeEfetiva: null }), null);
});
