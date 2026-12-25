import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  descreverTransferencia,
  INTERVALO_DO_ANDAMENTO_MS,
  intervaloDaLista,
  lerEscolha,
  opcoesDeQuemAssume,
  podeTerFicado,
  transferenciaPendente,
} from './transferencia.js';

const LEADS = { modulo: 'crm', tipo: 'leads', nome: 'leads', total: 1200 };
const CONVERSA = { modulo: 'atendimento', tipo: 'conversas', nome: 'conversa', total: 1 };
const transferencia = (estado, mudancas) => ({
  estado,
  pedidaEm: '2026-12-23T12:00:00.000Z',
  para: { id: 'u7', nome: 'Bia' },
  total: 1201,
  itens: [LEADS, CONVERSA],
  ...mudancas,
});

test('andamento, falha e conclusão, com os nomes da API', () => {
  const de = (...dados) => descreverTransferencia(transferencia(...dados));
  const vazia = { total: 0, itens: [] };

  assert.equal(descreverTransferencia(null), null);
  assert.equal(descreverTransferencia(undefined), null);
  assert.equal(de('outro'), null);

  assert.equal(
    de('em_andamento').texto,
    'Transferindo para Bia… Já foi: 1.200 leads e 1 conversa.',
  );

  assert.equal(de('em_andamento', { ...vazia, para: null }).texto, 'Transferindo…');
  assert.equal(de('com_falha', vazia).falhou, true);
  assert.match(de('com_falha', vazia).texto, /tenta de novo sozinho\.$/);
  assert.equal(de('concluida').texto, 'Bia assumiu 1.200 leads e 1 conversa.');
  assert.equal(de('concluida', { para: null }).texto, 'Sem responsável: 1.200 leads e 1 conversa.');
  assert.equal(de('concluida', vazia).texto, 'Nada precisou ser transferido.');
});

test('relê a lista só com algo em andamento; quem já saiu só é conferido sem nada pendente', () => {
  const pessoa = (estado, situacao = 'desativado') => ({
    situacao,
    transferencia: estado && transferencia(estado),
  });

  assert.equal(intervaloDaLista([pessoa(null), pessoa('em_andamento')]), INTERVALO_DO_ANDAMENTO_MS);

  assert.equal(intervaloDaLista([pessoa('com_falha'), pessoa('concluida')]), false);
  assert.equal(intervaloDaLista(undefined), false);
  assert.equal(transferenciaPendente(pessoa('com_falha')), true);
  assert.equal(transferenciaPendente(pessoa('concluida')), false);
  assert.equal(podeTerFicado(pessoa('concluida')), true);
  assert.equal(podeTerFicado(pessoa(null)), true);
  assert.equal(podeTerFicado(pessoa('em_andamento')), false);
  assert.equal(podeTerFicado(pessoa('com_falha')), false);
  assert.equal(podeTerFicado(pessoa(null, 'ativo')), false);
});

test('quem assume: ativos menos quem sai, com o e-mail só nos nomes iguais', () => {
  const pessoa = (id, nome, situacao = 'ativo') => ({ id, nome, email: `${id}@x.com`, situacao });
  const opcoes = opcoesDeQuemAssume(
    [
      pessoa('u1', 'Bruno'),
      pessoa('u2', 'Ana'),
      pessoa('u3', 'Ana'),
      pessoa('u4', 'Sai'),
      pessoa('u5', 'Eva', 'desativado'),
    ],
    'u4',
    'u1',
  );

  assert.deepEqual(opcoes, [
    { valor: 'u1', rotulo: 'Bruno (você)' },
    { valor: 'u2', rotulo: 'Ana · u2@x.com' },
    { valor: 'u3', rotulo: 'Ana · u3@x.com' },
  ]);
});

test('a escolha é obrigatória, menos sem nada aberto', () => {
  const ler = (mudancas) =>
    lerEscolha({ total: 3, escolha: null, paraId: '', opcoes: [{ valor: 'u7' }], ...mudancas });

  assert.ok(ler().erros.escolha);
  assert.ok(ler({ escolha: 'passar' }).erros.paraUsuarioId);
  assert.ok(ler({ escolha: 'passar', paraId: 'saiu' }).erros.paraUsuarioId);

  assert.deepEqual(ler({ escolha: 'passar', paraId: 'u7' }), { corpo: { paraUsuarioId: 'u7' } });

  assert.deepEqual(ler({ escolha: 'sem_responsavel', paraId: 'u7' }), {
    corpo: { paraUsuarioId: null },
  });

  assert.deepEqual(ler({ total: 0 }), { corpo: { paraUsuarioId: null } });
});
