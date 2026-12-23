import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  etapasDoFunil,
  periodoDaUrl,
  periodoSemMovimento,
  rotuloDoMotivo,
  textoDaDuracao,
  textoDaHora,
  textoDaTaxa,
  textoDoDia,
  ultimosDias,
} from './metricas.js';
import { TEXTOS_METRICAS } from './metricas-textos.js';

test('duração: segundos, minutos, horas e dias; sem dado vira traço', () => {
  assert.equal(textoDaDuracao(null), '—');
  assert.equal(textoDaDuracao(undefined), '—');
  assert.equal(textoDaDuracao(0), '0 s');
  assert.equal(textoDaDuracao(45.4), '45 s');
  assert.equal(textoDaDuracao(130), '2 min 10 s');
  assert.equal(textoDaDuracao(120), '2 min');
  assert.equal(textoDaDuracao(3900), '1 h 05 min');
  assert.equal(textoDaDuracao(97200), '1 d 3 h');
  assert.equal(textoDaDuracao(86400), '1 d');
});

test('taxa: percentual com vírgula; sem base não vira 0%', () => {
  assert.equal(textoDaTaxa(null), '—');
  assert.equal(textoDaTaxa(0), '0%');
  assert.equal(textoDaTaxa(0.25), '25%');
  assert.equal(textoDaTaxa(0.3335), '33,4%');
});

test('período da URL: só vale completo, existente, em ordem e até 366 dias', () => {
  assert.deepEqual(periodoDaUrl('2026-05-01', '2026-05-31'), {
    de: '2026-05-01',
    ate: '2026-05-31',
  });

  assert.equal(periodoDaUrl(null, '2026-05-31'), null);
  assert.equal(periodoDaUrl('2026-05-31', '2026-05-01'), null);
  assert.equal(periodoDaUrl('2026-02-30', '2026-03-01'), null);
  assert.equal(periodoDaUrl('ontem', 'hoje'), null);
  assert.equal(periodoDaUrl('2025-01-01', '2026-12-31'), null);

  assert.deepEqual(periodoDaUrl('2026-05-01', '2026-05-01'), {
    de: '2026-05-01',
    ate: '2026-05-01',
  });
});

test('últimos dias: conta o dia de hoje e atravessa mês e ano', () => {
  assert.deepEqual(ultimosDias(7, new Date(2026, 0, 3)), { de: '2025-12-28', ate: '2026-01-03' });
  assert.deepEqual(ultimosDias(1, new Date(2026, 4, 10)), { de: '2026-05-10', ate: '2026-05-10' });
});

test('rótulos: dia, hora e motivo desconhecido nunca mostram o código cru', () => {
  assert.equal(textoDoDia('2026-05-10'), '10/05');
  assert.equal(textoDaHora(7), '07h');
  assert.equal(rotuloDoMotivo('pedido_do_cliente'), 'O cliente pediu uma pessoa');
  assert.equal(rotuloDoMotivo('codigo_novo_qualquer'), 'Outro motivo');
});

test('período sem conversa nem mensagem é vazio', () => {
  assert.equal(periodoSemMovimento({ resumo: { conversas: 0, mensagensRecebidas: 0 } }), true);
  assert.equal(periodoSemMovimento({ resumo: { conversas: 1, mensagensRecebidas: 0 } }), false);
  assert.equal(periodoSemMovimento(null), true);
});

test('textos: strings sem espaço nas bordas e objeto congelado', () => {
  assert.equal(Object.isFrozen(TEXTOS_METRICAS), true);

  for (const [chave, valor] of Object.entries(TEXTOS_METRICAS)) {
    if (typeof valor === 'string') {
      assert.equal(valor, valor.trim(), chave);
      assert.ok(valor.length > 0, chave);
    }
  }
});

test('funil: rótulo, taxa sobre as iniciadas e largura da barra; etapa desconhecida sai', () => {
  const linhas = etapasDoFunil([
    { etapa: 'iniciada', conversas: 8, taxa: 1 },
    { etapa: 'qualificada', conversas: 5, taxa: 0.625 },
    { etapa: 'ganha', conversas: 0, taxa: null },
    { etapa: 'codigo_novo', conversas: 1, taxa: 0.1 },
  ]);

  assert.deepEqual(
    linhas.map(({ etapa, taxa, largura }) => [etapa, taxa, largura]),
    [
      ['iniciada', '100%', 100],
      ['qualificada', '62,5%', 62.5],
      ['ganha', '—', 0],
    ],
  );

  assert.deepEqual(etapasDoFunil(undefined), []);
});

test('ganho influenciado sem conversa nova no período não é período vazio', () => {
  assert.equal(
    periodoSemMovimento({
      resumo: { conversas: 0, mensagensRecebidas: 0 },
      receitaInfluenciada: { negocios: 1 },
    }),
    false,
  );
});
