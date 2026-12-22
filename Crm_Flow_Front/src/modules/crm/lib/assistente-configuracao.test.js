import assert from 'node:assert/strict';
import { test } from 'node:test';

import { salvarProposta } from '../api/assistente-configuracao.api.js';
import {
  ALVO_LEMBRETES,
  alvoDisponivel,
  avisoQueEsconde,
  comFalaDoCliente,
  conversaCheia,
  conversaRespondida,
  idDaProposta,
  podeUsarAssistente,
  propostaDaConversa,
} from './assistente-configuracao.js';

const REGRAS = '/crm/configuracoes/lembretes/regras';
const proposta = {
  situacao: 'proposta',
  acao: 'criar',
  dados: { canal: 'email', ativo: true },
  sugeridos: ['assunto'],
  previa: { texto: 'E-mail ao contato 1 dia antes', exemplo: { texto: 'Olá' }, antes: null },
  salvar: { metodo: 'POST', caminho: REGRAS },
  textoOriginal: 'mande um e-mail\n1 dia antes',
};

test('só o DONO, fora da sessão de suporte', () => {
  assert.equal(podeUsarAssistente({ role: 'DONO' }), true);
  assert.equal(podeUsarAssistente({ role: 'DONO', impersonacao: { id: 'i' } }), false);
  assert.equal(podeUsarAssistente({ role: 'MASTER' }), false);
  assert.equal(podeUsarAssistente({ role: 'OPERADOR' }), false);
  assert.equal(podeUsarAssistente(null), false);
});

test('o campo aparece só se disponível e com o alvo da tela', () => {
  const alvos = [{ alvo: ALVO_LEMBRETES, titulo: 'Lembretes', modulo: 'crm' }];

  assert.equal(alvoDisponivel({ disponivel: true, motivo: null, alvos }, ALVO_LEMBRETES), true);
  assert.equal(alvoDisponivel({ disponivel: false, alvos }, ALVO_LEMBRETES), false);
  assert.equal(alvoDisponivel({ disponivel: true, alvos: [] }, ALVO_LEMBRETES), false);
  assert.equal(alvoDisponivel(undefined, ALVO_LEMBRETES), false);
});

test('a fala não muda a conversa guardada: reenviar depois de uma falha não duplica', () => {
  const guardadas = [];

  comFalaDoCliente(guardadas, 'oi');

  assert.deepEqual(guardadas, []);

  assert.deepEqual(comFalaDoCliente(guardadas, '  oi '), [{ autor: 'cliente', texto: 'oi' }]);
});

test('a proposta entra na conversa como o texto da prévia; nova resposta a substitui', () => {
  const primeira = conversaRespondida(comFalaDoCliente([], 'pedido'), proposta);

  assert.deepEqual(primeira.mensagens.at(-1), {
    autor: 'assistente',
    texto: proposta.previa.texto,
  });

  assert.equal(propostaDaConversa(primeira), proposta);

  const segunda = conversaRespondida(comFalaDoCliente(primeira.mensagens, 'mude'), {
    situacao: 'pergunta',
    texto: 'O quê?',
  });

  assert.equal(propostaDaConversa(segunda), null);
  assert.equal(segunda.mensagens.length, 4);
});

test('com 20 mensagens não cabe outra, mas a última proposta ainda vale', () => {
  const dezoito = Array.from({ length: 18 }, () => ({ autor: 'cliente', texto: 'x' }));

  assert.equal(conversaCheia(dezoito), false);

  const cheia = conversaRespondida(comFalaDoCliente(dezoito, 'última'), proposta);

  assert.equal(conversaCheia(cheia.mensagens), true);
  assert.equal(propostaDaConversa(cheia), proposta);
});

test('erros que escondem o campo; 503 e 400 mantêm a conversa', () => {
  assert.match(
    avisoQueEsconde({ code: 'ASSISTENTE_INDISPONIVEL', details: { motivo: 'teto_mensal' } }),
    /limite de IA/,
  );

  for (const code of ['MODULE_NOT_ENABLED', 'FORBIDDEN', 'IMPERSONACAO_ACAO_BLOQUEADA']) {
    assert.ok(avisoQueEsconde({ code }));
  }

  assert.equal(avisoQueEsconde({ code: 'EXTERNAL_SERVICE_UNAVAILABLE' }), null);
  assert.equal(avisoQueEsconde({ code: 'VALIDATION_ERROR' }), null);
});

test('o id da regra alterada vem do caminho', () => {
  assert.equal(idDaProposta(proposta), null);

  assert.equal(
    idDaProposta({ acao: 'alterar', salvar: { metodo: 'PUT', caminho: `${REGRAS}/abc-1` } }),
    'abc-1',
  );

  assert.equal(
    idDaProposta({
      acao: 'alterar',
      salvar: { metodo: 'PUT', caminho: '/regras/abc-1/rascunho' },
    }),
    'abc-1',
  );
});

test('confirmar usa o método e o caminho da proposta, com o texto original', () => {
  const chamadas = [];
  const api = {
    post: (...args) => chamadas.push(['post', ...args]),
    put: (...args) => chamadas.push(['put', ...args]),
  };
  const alteracao = { metodo: 'PUT', caminho: `${REGRAS}/abc-1` };

  salvarProposta(api, proposta);
  salvarProposta(api, { ...proposta, dados: { ativo: false }, salvar: alteracao });

  assert.deepEqual(chamadas, [
    ['post', REGRAS, { ...proposta.dados, textoOriginal: proposta.textoOriginal }],
    ['put', `${REGRAS}/abc-1`, { ativo: false, textoOriginal: proposta.textoOriginal }],
  ]);
});
