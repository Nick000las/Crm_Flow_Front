import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  avisosDaMatriz,
  campoTravado,
  errosDasPermissoes,
  MENSAGENS_PERMISSOES,
  permissoesMudaram,
  permissoesParaEnvio,
  rotuloDoPapel,
  validarPermissoes,
  valoresDasPermissoes,
} from './permissoes.js';

const CONFIG = {
  papeis: ['OPERADOR'],
  campos: [
    {
      id: 'c-nome',
      chave: 'nome',
      label: 'Nome',
      camada: 1,
      podeRestringir: false,
      acessos: { OPERADOR: 'edit' },
    },
    {
      id: 'c-email',
      chave: 'email',
      label: 'E-mail',
      camada: 1,
      podeRestringir: true,
      acessos: { OPERADOR: 'edit' },
    },
    {
      id: 'c-tel',
      chave: 'telefone',
      label: 'Telefone',
      camada: 1,
      podeRestringir: true,
      acessos: { OPERADOR: 'view' },
    },
    {
      id: 'c-renda',
      chave: 'renda',
      label: 'Renda',
      camada: 3,
      podeRestringir: true,
      acessos: { OPERADOR: 'hidden' },
    },
  ],
};

test('ida e volta: o PUT leva o mapa inteiro do papel', () => {
  const valores = valoresDasPermissoes(CONFIG);

  assert.deepEqual(permissoesParaEnvio(valores), {
    OPERADOR: { 'c-email': 'edit', 'c-nome': 'edit', 'c-renda': 'hidden', 'c-tel': 'view' },
  });

  assert.equal(permissoesMudaram(valores, CONFIG), false);

  assert.equal(
    permissoesMudaram({ OPERADOR: { ...valores.OPERADOR, 'c-renda': 'view' } }, CONFIG),
    true,
  );
});

test('e-mail e telefone restritos juntos dão erro no papel', () => {
  const valores = valoresDasPermissoes(CONFIG);

  assert.deepEqual(validarPermissoes(valores, CONFIG), {});

  assert.deepEqual(
    validarPermissoes({ OPERADOR: { ...valores.OPERADOR, 'c-email': 'hidden' } }, CONFIG),
    {
      OPERADOR: MENSAGENS_PERMISSOES.CONTATO,
    },
  );
});

test('400 do PUT: erro do campo vai para a linha, do papel para o alerta', () => {
  assert.deepEqual(
    errosDasPermissoes(
      {
        'OPERADOR.c-nome': ['"Nome" é sempre editável'],
        OPERADOR: ['Deixe e-mail ou telefone editável'],
        outro: ['?'],
      },
      ['OPERADOR'],
    ),
    {
      porCampo: { 'c-nome': { OPERADOR: '"Nome" é sempre editável' } },
      porPapel: { OPERADOR: 'Deixe e-mail ou telefone editável' },
      outros: ['?'],
    },
  );
});

// --- Assistente (B2): coluna BOT ---

const CONFIG_BOT = {
  papeis: ['BOT'],
  campos: CONFIG.campos.map((campo) => ({ ...campo, acessos: { BOT: 'hidden' } })),
};

test('BOT: sem valor na resposta, a célula nasce Oculto (nunca Editar)', () => {
  const semValor = {
    papeis: ['OPERADOR', 'BOT'],
    campos: [{ ...CONFIG.campos[1], acessos: {} }],
  };

  assert.deepEqual(valoresDasPermissoes(semValor), {
    OPERADOR: { 'c-email': 'edit' },
    BOT: { 'c-email': 'hidden' },
  });
});

test('BOT: só a coluna do Assistente quando só ela vem em papeis', () => {
  const valores = valoresDasPermissoes(CONFIG_BOT);

  assert.deepEqual(Object.keys(valores), ['BOT']);
  assert.ok(Object.values(valores.BOT).every((acesso) => acesso === 'hidden'));
});

test('campoTravado: o Nome trava só para o OPERADOR; no BOT todo campo é configurável', () => {
  const nome = CONFIG.campos[0];

  assert.equal(campoTravado(nome, 'OPERADOR'), true);
  assert.equal(campoTravado(nome, 'BOT'), false);
  assert.equal(campoTravado(CONFIG.campos[1], 'OPERADOR'), false);
});

test('BOT: a regra de e-mail ou telefone não vale para o Assistente', () => {
  assert.deepEqual(validarPermissoes(valoresDasPermissoes(CONFIG_BOT), CONFIG_BOT), {});

  const ambos = {
    papeis: ['OPERADOR', 'BOT'],
    campos: CONFIG.campos.map((campo) => ({
      ...campo,
      acessos: { OPERADOR: campo.chave === 'nome' ? 'edit' : 'view', BOT: 'hidden' },
    })),
  };

  assert.deepEqual(Object.keys(validarPermissoes(valoresDasPermissoes(ambos), ambos)), [
    'OPERADOR',
  ]);
});

test('BOT: o 400 em BOT.<campoId> vai para a linha, na coluna do Assistente', () => {
  const erros = errosDasPermissoes({ 'BOT.c-email': ['Escolha um campo ativo'] }, ['BOT']);

  assert.deepEqual(erros.porCampo, { 'c-email': { BOT: 'Escolha um campo ativo' } });
  assert.deepEqual(erros.outros, []);
});

test('rótulos e avisos por coluna visível', () => {
  assert.equal(rotuloDoPapel('BOT'), 'Assistente');
  assert.equal(rotuloDoPapel('OPERADOR'), 'Operador');
  assert.equal(rotuloDoPapel('OUTRO'), 'OUTRO');

  const soBot = avisosDaMatriz(['BOT']);

  assert.equal(
    soBot.some((aviso) => aviso.includes('e-mail')),
    false,
  );

  assert.equal(
    soBot.some((aviso) => aviso.includes('Assistente')),
    true,
  );

  assert.equal(
    avisosDaMatriz(['OPERADOR']).some((aviso) => aviso.includes('Assistente')),
    false,
  );
});

test('BOT: o envio leva o mapa inteiro dos dois papéis', () => {
  const config = {
    papeis: ['OPERADOR', 'BOT'],
    campos: CONFIG.campos.map((campo) => ({
      ...campo,
      acessos: { OPERADOR: 'edit', BOT: 'hidden' },
    })),
  };
  const valores = valoresDasPermissoes(config);

  valores.BOT['c-nome'] = 'edit';
  assert.equal(permissoesMudaram(valores, config), true);
  assert.equal(permissoesParaEnvio(valores).BOT['c-nome'], 'edit');
});
