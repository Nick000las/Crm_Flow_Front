import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  descreverRegraDaNota,
  lerRegraDaNota,
  NOTA_INICIAL,
  temErroAvancado,
  valoresDaNota,
} from './regra-da-nota.js';

const DADOS = {
  ...NOTA_INICIAL,
  emissor: { ...NOTA_INICIAL.emissor, documento: '11222333000181' },
  camposAvancados: { cbs: 0.9, regime: 'simples', isento: false },
};
const valores = (mudancas) => ({ ...valoresDaNota(DADOS), ...mudancas });

test('ida e volta: o formulário devolve os mesmos dados', () => {
  assert.deepEqual(lerRegraDaNota(valores()), { dados: DADOS });
});

test('regra nova: o documento começa em branco e é obrigatório', () => {
  assert.deepEqual(Object.keys(lerRegraDaNota(valoresDaNota(NOTA_INICIAL)).erros), [
    'dados.emissor.documento',
  ]);
});

test('serviço: id ou código, e o nome sempre', () => {
  const de = (servico) => lerRegraDaNota(valores({ servico }));

  assert.deepEqual(de({ id: '7', codigo: '', nome: 'Software' }).dados.servico, {
    id: '7',
    codigo: null,
    nome: 'Software',
  });

  assert.deepEqual(Object.keys(de({ id: null, codigo: ' ', nome: '' }).erros), [
    'dados.servico.codigo',
    'dados.servico.nome',
  ]);
});

test('impostos: até duas casas, o ISS até 5', () => {
  const de = (impostos) =>
    lerRegraDaNota(valores({ impostos: { ...valores().impostos, ...impostos } }));

  assert.equal(de({ iss: '4,75' }).dados.impostos.iss, 4.75);
  assert.equal(de({ ir: '100' }).dados.impostos.ir, 100);
  assert.match(de({ iss: '5,01' }).erros['dados.impostos.iss'], /0 a 5%/);
  assert.match(de({ pis: '1,234' }).erros['dados.impostos.pis'], /duas casas/);
  assert.ok(de({ pis: '' }).erros['dados.impostos.pis']);
});

test('campos avançados: nome só com letras, sem repetir, e o valor no tipo', () => {
  const de = (avancados) => lerRegraDaNota(valores({ avancados }));
  const { erros } = de([
    { nome: 'ibs_uf', tipo: 'texto', valor: 'a' },
    { nome: 'ibs', tipo: 'numero', valor: 'abc' },
    { nome: 'ibs', tipo: 'texto', valor: ' ' },
  ]);

  assert.deepEqual(Object.keys(erros), [
    'avancado.0.nome',
    'avancado.1.valor',
    'avancado.2.nome',
    'avancado.2.valor',
  ]);

  assert.equal(temErroAvancado(erros), true);
  assert.equal(temErroAvancado({ 'dados.descricao': 'x' }), false);

  assert.deepEqual(de([{ nome: 'ibs', tipo: 'simOuNao', valor: 'sim' }]).dados.camposAvancados, {
    ibs: true,
  });
});

test('a regra em português', () => {
  const texto = descreverRegraDaNota(DADOS);

  assert.match(texto, /Emitida por Matiz, 11\.222\.333\/0001-81\./);
  assert.match(texto, /1\.05 - Licenciamento de software/);
  assert.match(texto, /Impostos: ISS de 2%\./);
  assert.match(texto, /Multa e juros não entram/);
  assert.match(texto, /Campos avançados: cbs, regime, isento\./);
});
