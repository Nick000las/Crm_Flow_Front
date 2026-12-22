import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  alertasEmOrdem,
  corpoDoAlerta,
  listaDesatualizada,
  podeEditarAlertas,
  rotuloDoTempo,
  temPreferenciaDeResumo,
  tituloDoAlerta,
  validarAlerta,
  valoresIniciais,
} from './alertas.js';

const esfriando = {
  tipo: 'crm.lead_esfriando',
  titulo: 'Lead esfriando',
  unidade: null,
  tempo: null,
  prioridade: 'normal',
  destinatarios: ['responsavel', 'dono'],
};
const antes = {
  ...esfriando,
  tipo: 'crm.antes_da_tarefa',
  titulo: 'Antes da tarefa',
  unidade: 'minutos',
  tempo: { minimo: 5, maximo: 10080, padrao: 30 },
};
const tipos = [esfriando, antes];
const alerta = {
  id: 'a1',
  tipo: antes.tipo,
  padrao: true,
  tempo: 30,
  prioridade: 'normal',
  canais: ['sino', 'resumo'],
  canaisEscolhidos: null,
  destinatario: 'responsavel',
  ativo: false,
  origem: 'dono',
  textoOriginal: null,
};

test('quem edita e quem tem a preferência; o suporte não', () => {
  assert.equal(podeEditarAlertas({ role: 'DONO' }), true);
  assert.equal(podeEditarAlertas({ role: 'DONO', impersonacao: {} }), false);
  assert.equal(podeEditarAlertas({ role: 'OPERADOR' }), false);
  assert.equal(temPreferenciaDeResumo({ role: 'OPERADOR' }), true);
  assert.equal(temPreferenciaDeResumo({ role: 'MASTER' }), false);
  assert.equal(temPreferenciaDeResumo({ role: 'DONO', impersonacao: {} }), false);
});

test('título com o tempo só no tipo que tem', () => {
  assert.equal(rotuloDoTempo(1, 'dias'), '1 dia');
  assert.equal(tituloDoAlerta(alerta, antes), 'Antes da tarefa (30 minutos)');
  assert.equal(tituloDoAlerta({ ...alerta, tempo: null }, esfriando), 'Lead esfriando');
});

test('ordem: a dos tipos, com o padrão primeiro', () => {
  const lista = [
    { id: 'extra', tipo: antes.tipo, padrao: false },
    { id: 'padrao', tipo: antes.tipo, padrao: true },
    { id: 'lead', tipo: esfriando.tipo, padrao: true },
  ];

  assert.deepEqual(
    alertasEmOrdem(lista, tipos).map(({ id }) => id),
    ['lead', 'padrao', 'extra'],
  );
});

test('criar: parte do padrão do tipo e não manda tempo quando o tipo não tem', () => {
  const valores = valoresIniciais(null, null, tipos);

  assert.deepEqual(corpoDoAlerta(valores, esfriando, null), {
    tipo: esfriando.tipo,
    prioridade: 'normal',
    canais: null,
    destinatario: 'responsavel',
    ativo: true,
  });

  const propostos = valoresIniciais(null, { dados: { tipo: antes.tipo, tempo: 45 } }, tipos);

  assert.equal(propostos.tempo, '45');
  assert.equal(corpoDoAlerta(propostos, antes, null).tempo, 45);
});

test('editar: só o que mudou; canais comparados pelos escolhidos', () => {
  const valores = valoresIniciais(alerta, null, tipos);

  assert.equal(corpoDoAlerta(valores, antes, alerta), null);

  assert.deepEqual(corpoDoAlerta({ ...valores, canais: ['sino', 'resumo'] }, antes, alerta), {
    canais: ['sino', 'resumo'],
  });

  const comCanais = { ...alerta, canais: ['email', 'sino'], canaisEscolhidos: ['email', 'sino'] };

  assert.equal(corpoDoAlerta({ ...valores, canais: ['sino', 'email'] }, antes, comCanais), null);
  assert.deepEqual(corpoDoAlerta(valores, antes, comCanais), { canais: null });

  const ajustados = valoresIniciais(alerta, { dados: { tempo: 60, ativo: true } }, tipos);

  assert.deepEqual(corpoDoAlerta(ajustados, antes, alerta), { tempo: 60, ativo: true });
});

test('validação: limites do tempo e ao menos um canal', () => {
  const valores = valoresIniciais(alerta, null, tipos);

  assert.deepEqual(validarAlerta(valores, antes), {});

  for (const tempo of ['', '4', '10081', '7.5', 'x']) {
    assert.equal(
      validarAlerta({ ...valores, tempo }, antes).tempo,
      'Escolha de 5 a 10080 minutos.',
    );
  }

  assert.ok(validarAlerta({ ...valores, canais: [] }, antes).canais);
  assert.deepEqual(validarAlerta({ ...valores, tempo: '' }, esfriando), {});
});

test('erros que pedem reler a lista', () => {
  assert.equal(listaDesatualizada({ code: 'ALERTA_LIMITE' }), true);
  assert.equal(listaDesatualizada({ code: 'ALERTA_PADRAO' }), true);
  assert.equal(listaDesatualizada({ code: 'VALIDATION_ERROR' }), false);
  assert.equal(listaDesatualizada(null), false);
});
