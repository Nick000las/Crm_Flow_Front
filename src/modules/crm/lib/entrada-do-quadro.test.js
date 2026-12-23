import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  colunaDeAceite,
  DESCRICAO_DO_DESCARTE,
  ehColunaDeEntrada,
  entradaDoFunil,
  funilSemEntrada,
  proximaEtapaAberta,
  TEXTOS_DA_ENTRADA,
} from './entrada-do-quadro.js';

const etapa = (key, category = 'aberto', ativo = true) => ({ key, category, ativo, label: key });
const funil = (status, entrada) => ({ id: 'p', status, entrada });

test('funil sem o campo ou com Entrada desligada não tem Entrada', () => {
  assert.deepEqual(entradaDoFunil(funil([])), { ativa: false, key: null });

  assert.deepEqual(entradaDoFunil(funil([], { ativa: false, key: 'entrada' })), {
    ativa: false,
    key: 'entrada',
  });

  assert.equal(ehColunaDeEntrada(funil([], { ativa: false, key: 'entrada' }), 'entrada'), false);
  assert.equal(ehColunaDeEntrada(null, 'entrada'), false);
});

test('a coluna da Entrada ligada é a da chave dela (que pode ser entrada_2)', () => {
  const ligado = funil([], { ativa: true, key: 'entrada_2' });

  assert.equal(ehColunaDeEntrada(ligado, 'entrada_2'), true);
  assert.equal(ehColunaDeEntrada(ligado, 'novo'), false);
});

test('Aceitar vai para a primeira etapa aberta e ativa depois da Entrada', () => {
  const pipeline = funil(
    [
      etapa('entrada'),
      etapa('velha', 'aberto', false),
      etapa('novo'),
      etapa('proposta'),
      etapa('ganho', 'ganho'),
    ],
    { ativa: true, key: 'entrada' },
  );

  assert.equal(proximaEtapaAberta(pipeline)?.key, 'novo');

  const colunas = [
    { ref: 'entrada', ativa: true },
    { ref: 'novo', ativa: true },
  ];

  assert.equal(colunaDeAceite(pipeline, colunas)?.ref, 'novo');
  assert.equal(colunaDeAceite(pipeline, [{ ref: 'novo', ativa: false }]), null);
});

test('sem etapa aberta depois da Entrada, não há para onde aceitar', () => {
  const pipeline = funil([etapa('entrada'), etapa('ganho', 'ganho')], {
    ativa: true,
    key: 'entrada',
  });

  assert.equal(proximaEtapaAberta(pipeline), null);
  assert.match(TEXTOS_DA_ENTRADA.SEM_PROXIMA, /crie uma/);
});

test('o editor mostra as etapas sem a Entrada, ligada ou guardada', () => {
  const status = [etapa('entrada', 'aberto', false), etapa('novo')];

  assert.deepEqual(
    funilSemEntrada(funil(status, { ativa: false, key: 'entrada' })).status.map((item) => item.key),
    ['novo'],
  );

  assert.deepEqual(
    funilSemEntrada(
      funil([etapa('entrada'), etapa('novo')], { ativa: true, key: 'entrada' }),
    ).status.map((item) => item.key),
    ['novo'],
  );

  const semCampo = funil(status);

  assert.equal(funilSemEntrada(semCampo), semCampo);
});

test('descartar arquiva e não fala em perda', () => {
  assert.match(DESCRICAO_DO_DESCARTE, /arquivado/);
  assert.match(DESCRICAO_DO_DESCARTE, /não conta como perdido/);
});
