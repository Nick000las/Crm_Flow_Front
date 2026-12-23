/**
 * @file Testes das regras dos avisos ao atendente: quando notificar e o contador.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import {
  contarNaoLidas,
  deveNotificar,
  rotuloDoContador,
  textoDoContador,
  trechoDaMensagem,
} from './avisos.js';

const ultima = (direcao = 'entrada', id = 'm1') => ({ id, direcao, tipo: 'texto', resumo: 'oi' });
const conversa = (campos = {}) => ({
  id: 'c1',
  status: 'aberta',
  responsavel: null,
  ultimaMensagem: ultima(),
  ...campos,
});
const base = {
  aviso: { tipo: 'mensagem', conversaId: 'c1', mensagemId: 'm1' },
  conversa: conversa(),
  usuarioId: 'u1',
  abaEmFoco: false,
  conversaAbertaId: null,
};

test('notifica mensagem de cliente em conversa sem dono ou do atendente', () => {
  assert.equal(deveNotificar(base), true);

  assert.equal(
    deveNotificar({ ...base, conversa: conversa({ responsavel: { id: 'u1', nome: 'Eu' } }) }),
    true,
  );
});

test('não notifica conversa de outro atendente', () => {
  assert.equal(
    deveNotificar({ ...base, conversa: conversa({ responsavel: { id: 'u2', nome: 'Outro' } }) }),
    false,
  );
});

test('não notifica mensagem própria, do bot ou de sistema (direção de saída)', () => {
  assert.equal(
    deveNotificar({ ...base, conversa: conversa({ ultimaMensagem: ultima('saida') }) }),
    false,
  );
});

test('não notifica avisos que não são de mensagem', () => {
  for (const tipo of ['status', 'atribuicao', 'conversa', 'transbordo', 'aviso', 'rascunho']) {
    assert.equal(deveNotificar({ ...base, aviso: { ...base.aviso, tipo } }), false);
  }
});

test('deixa para o aviso seguinte quando a mensagem avisada não é mais a última', () => {
  assert.equal(
    deveNotificar({ ...base, conversa: conversa({ ultimaMensagem: ultima('entrada', 'm2') }) }),
    false,
  );
});

test('aba em foco com a conversa aberta não notifica; fora de foco ou outra conversa, sim', () => {
  const emFoco = { ...base, abaEmFoco: true, conversaAbertaId: 'c1' };

  assert.equal(deveNotificar(emFoco), false);
  assert.equal(deveNotificar({ ...emFoco, abaEmFoco: false }), true);
  assert.equal(deveNotificar({ ...emFoco, conversaAbertaId: 'c9' }), true);
  assert.equal(deveNotificar({ ...emFoco, conversaAbertaId: null }), true);
});

test('sem conversa lida do back, não notifica', () => {
  assert.equal(deveNotificar({ ...base, conversa: null }), false);
});

test('trechoDaMensagem enxuga espaços, corta e devolve null para vazio', () => {
  assert.equal(trechoDaMensagem('  olá \n  mundo '), 'olá mundo');
  assert.equal(trechoDaMensagem(null), null);
  assert.equal(trechoDaMensagem('   '), null);
  assert.equal(trechoDaMensagem('a'.repeat(100), 10), 'aaaaaaaaa…');
});

test('contarNaoLidas conta última de cliente ainda não vista, fora as resolvidas', () => {
  const lista = [
    conversa({ id: 'a', ultimaMensagem: ultima('entrada', 'ma') }),
    conversa({ id: 'b', ultimaMensagem: ultima('entrada', 'mb') }),
    conversa({ id: 'c', ultimaMensagem: ultima('saida', 'mc') }),
    conversa({ id: 'd', status: 'resolvida', ultimaMensagem: ultima('entrada', 'md') }),
    conversa({ id: 'e', ultimaMensagem: null }),
  ];

  assert.equal(contarNaoLidas(lista, {}), 2);
  assert.equal(contarNaoLidas(lista, { a: 'ma' }), 1);

  // Chegou outra depois da vista: volta a contar.
  assert.equal(
    contarNaoLidas([conversa({ id: 'a', ultimaMensagem: ultima('entrada', 'ma2') })], { a: 'ma' }),
    1,
  );
});

test('contador: vazio, número, 99+ e rótulo legível', () => {
  assert.equal(textoDoContador(0), '');
  assert.equal(textoDoContador(3), '3');
  assert.equal(textoDoContador(150), '99+');
  assert.equal(textoDoContador(20, true), '20+');
  assert.equal(rotuloDoContador(0), '');
  assert.equal(rotuloDoContador(1), '1 conversa não lida');
  assert.equal(rotuloDoContador(4), '4 conversas não lidas');
  assert.equal(rotuloDoContador(20, true), '20+ conversas não lidas');
});
