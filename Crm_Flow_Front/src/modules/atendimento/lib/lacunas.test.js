import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ACOES_DA_LACUNA } from '../api/lacunas.api.js';
import {
  acoesDaLacuna,
  avisoDaAcao,
  detalhesDaLacuna,
  inicialDaFaq,
  lerLacunas,
  quandoFoi,
  quantasNaSituacao,
  SITUACOES_DAS_LACUNAS,
} from './lacunas.js';
import { TEXTOS_LACUNAS as T } from './lacunas-textos.js';

const AGORA = new Date('2026-12-12T12:00:00.000Z');
const diasAtras = (dias) => new Date(AGORA.getTime() - dias * 86_400_000).toISOString();

test('lerLacunas: resposta vazia, torta ou completa', () => {
  assert.deepEqual(lerLacunas(undefined), {
    itens: [],
    resumo: { abertas: 0, ignoradas: 0, resolvidas: 0 },
    retencaoDias: 90,
  });

  assert.deepEqual(lerLacunas({ itens: 'x', resumo: { abertas: 'a' } }).itens, []);

  const completa = lerLacunas({
    itens: [{ id: '1' }],
    resumo: { abertas: 3, ignoradas: 1, resolvidas: 2 },
    retencaoDias: 60,
  });

  assert.equal(completa.itens.length, 1);
  assert.equal(completa.retencaoDias, 60);
  assert.equal(quantasNaSituacao(completa.resumo, 'aberta'), 3);
  assert.equal(quantasNaSituacao(completa.resumo, 'resolvida'), 2);
  assert.equal(quantasNaSituacao(completa.resumo, 'ignorada'), 1);
  assert.equal(quantasNaSituacao(completa.resumo, 'outra'), 0);
});

test('quandoFoi: hoje, ontem, há N dias e data', () => {
  assert.equal(quandoFoi(diasAtras(0), AGORA), 'hoje');
  assert.equal(quandoFoi(diasAtras(1), AGORA), 'ontem');
  assert.equal(quandoFoi(diasAtras(5), AGORA), 'há 5 dias');
  assert.match(quandoFoi('2026-01-05T12:00:00.000Z', AGORA), /^05\/01\/2026$/u);
  assert.equal(quandoFoi('lixo', AGORA), '');
  assert.equal(quandoFoi(null, AGORA), '');
  // Relógio do aparelho atrasado: data no futuro vira "hoje", nunca "há -2 dias".
  assert.equal(quandoFoi(diasAtras(-2), AGORA), 'hoje');
});

test('detalhesDaLacuna: total, janelas com algo e última vez', () => {
  assert.deepEqual(
    detalhesDaLacuna(
      {
        total: 5,
        nosUltimosSeteDias: 2,
        nosUltimosTrintaDias: 4,
        ultimaVez: diasAtras(1),
      },
      AGORA,
    ),
    ['5 vezes', '2 nos últimos 7 dias', '4 nos últimos 30 dias', 'Última vez: ontem'],
  );

  assert.deepEqual(
    detalhesDaLacuna(
      { total: 1, nosUltimosSeteDias: 0, nosUltimosTrintaDias: 0, ultimaVez: diasAtras(40) },
      AGORA,
    ).slice(0, 1),
    ['1 vez'],
  );

  assert.deepEqual(
    detalhesDaLacuna({ total: 3, nosUltimosSeteDias: 0, nosUltimosTrintaDias: 0 }, AGORA),
    ['3 vezes'],
  );
});

test('acoesDaLacuna: aberta tem três ações; decidida só volta para a lista', () => {
  assert.deepEqual(
    acoesDaLacuna({ situacao: 'aberta' }).map((a) => a.chave),
    ['adicionar', 'resolver', 'ignorar'],
  );

  assert.equal(acoesDaLacuna({ situacao: 'aberta' })[0].acao, null);

  assert.deepEqual(acoesDaLacuna({ situacao: 'ignorada' }), [
    { chave: 'reabrir', acao: ACOES_DA_LACUNA.REABRIR },
  ]);

  assert.deepEqual(acoesDaLacuna({ situacao: 'resolvida' }), [
    { chave: 'reabrir', acao: ACOES_DA_LACUNA.REABRIR },
  ]);
});

test('avisoDaAcao: um aviso por ação', () => {
  assert.equal(avisoDaAcao(ACOES_DA_LACUNA.IGNORAR), T.avisos.ignorada);
  assert.equal(avisoDaAcao(ACOES_DA_LACUNA.RESOLVER), T.avisos.resolvida);
  assert.equal(avisoDaAcao(ACOES_DA_LACUNA.REABRIR), T.avisos.reaberta);
});

test('inicialDaFaq: pergunta pronta (cortada no limite) e resposta vazia, nada salvo', () => {
  assert.deepEqual(inicialDaFaq({ pergunta: 'Aceitam Pix?' }, 300), {
    pergunta: 'Aceitam Pix?',
    resposta: '',
  });

  assert.equal(inicialDaFaq({ pergunta: 'a'.repeat(400) }, 300).pergunta.length, 300);
  assert.deepEqual(inicialDaFaq({}, 300), { pergunta: '', resposta: '' });
});

test('filtros: as três situações, com texto', () => {
  assert.deepEqual(SITUACOES_DAS_LACUNAS, ['aberta', 'resolvida', 'ignorada']);

  for (const situacao of SITUACOES_DAS_LACUNAS) {
    assert.ok(T.filtros[situacao]);
    assert.ok(T.vazio[situacao].titulo);
    assert.ok(T.vazio[situacao].descricao);
  }
});

test('textos: nunca "pipeline" nem "status"; privacidade cita os dias e o que fica de fora', () => {
  const todos = JSON.stringify(T).toLowerCase();

  assert.doesNotMatch(todos, /pipeline|status/u);
  assert.match(T.privacidade(90), /90 dias/u);
  assert.match(T.privacidade(90), /sem nome, telefone nem a conversa/u);
});
