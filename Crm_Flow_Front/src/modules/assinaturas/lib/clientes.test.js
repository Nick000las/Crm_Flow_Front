import assert from 'node:assert/strict';
import { test } from 'node:test';

import { queryDaLista } from './assinaturas.js';
import {
  corpoDoCliente,
  lerFiltroDeClientes,
  mascararDocumento,
  validarCliente,
  valoresDoCliente,
} from './clientes.js';

const cliente = {
  razaoSocial: null,
  documento: '12ABC34501DE35',
  emailCobranca: null,
  telefone: '47999990000',
  inscricaoMunicipal: null,
  endereco: {
    cep: '89010000',
    logradouro: 'Rua A',
    numero: null,
    complemento: null,
    bairro: null,
    cidade: null,
    uf: 'SC',
  },
};

test('documento: CPF até 11 números; letra ou mais que isso é CNPJ', () => {
  assert.equal(mascararDocumento('52998224725'), '529.982.247-25');
  assert.equal(mascararDocumento('12abc34501de35'), '12.ABC.345/01DE-35');
  assert.equal(mascararDocumento('12345678000190'), '12.345.678/0001-90');
  assert.equal(mascararDocumento('12a'), '12.A');
});

test('PATCH: só o que mudou, sem máscara, com o endereço parcial', () => {
  const iniciais = valoresDoCliente(cliente);

  assert.equal(iniciais.telefone, '(47) 99999-0000');
  assert.deepEqual(corpoDoCliente(iniciais, iniciais), {});

  assert.deepEqual(
    corpoDoCliente(iniciais, {
      ...iniciais,
      razaoSocial: ' Exemplo Ltda ',
      telefone: '',
      'endereco.numero': '10',
      'endereco.logradouro': '',
    }),
    { razaoSocial: 'Exemplo Ltda', telefone: null, endereco: { numero: '10', logradouro: null } },
  );

  // Só a máscara mudou: não é alteração.
  assert.deepEqual(corpoDoCliente(iniciais, { ...iniciais, documento: '12abc34501de35' }), {});
});

test('validação: campo vazio passa; formato errado não', () => {
  const vazio = Object.fromEntries(Object.keys(valoresDoCliente(cliente)).map((c) => [c, '']));

  assert.deepEqual(validarCliente(vazio), {});
  assert.deepEqual(validarCliente(valoresDoCliente(cliente)), {});

  assert.deepEqual(
    Object.keys(
      validarCliente({
        ...vazio,
        documento: '12.ABC',
        emailCobranca: 'x',
        telefone: '999',
        'endereco.cep': '89',
      }),
    ),
    ['documento', 'emailCobranca', 'telefone', 'endereco.cep'],
  );

  // 11 caracteres com letra não é CPF.
  assert.ok(validarCliente({ ...vazio, documento: '12ABC345678' }).documento);
});

test('filtro na URL e query da API', () => {
  const filtro = lerFiltroDeClientes(
    new URLSearchParams('busca=ana&situacao=x&pagina=-1&tamanho=7'),
  );

  assert.deepEqual(filtro, { busca: 'ana', situacao: '', pagina: 1, tamanho: 25 });

  assert.equal(
    queryDaLista({ busca: ' ana ', situacao: 'pendente', pagina: 2, tamanho: 50 }),
    'page=2&perPage=50&busca=ana&situacao=pendente',
  );
});
