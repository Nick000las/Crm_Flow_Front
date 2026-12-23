import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  alertaDaBarra,
  linhasPorModelo,
  mesDaUrl,
  mostraBarra,
  motivoDoBloqueio,
  textoDoMes,
  textoDoTeto,
} from './uso-ia.js';
import { TEXTOS_USO_IA } from './uso-ia-textos.js';

const semNbsp = (texto) => texto.replace(/\u00a0/g, ' ');

const uso = (extra = {}) => ({
  mes: '2026-11',
  totalCentavos: 1234.5678,
  tetoCentavos: 5000,
  percentual: 24.69,
  porModelo: [
    {
      modelo: 'gpt-4o-mini',
      chamadas: 812,
      tokensEntrada: 410000,
      tokensSaida: 95000,
      tokensCache: 120000,
      totalCentavos: 1234.5678,
    },
  ],
  permitido: true,
  ...extra,
});

test('mesDaUrl: só AAAA-MM válido', () => {
  assert.equal(mesDaUrl('2026-11'), '2026-11');

  for (const param of [null, '', '2026-13', '2026-1', '26-11', '2026-00', '2026-11-01']) {
    assert.equal(mesDaUrl(param), null, String(param));
  }
});

test('textoDoMes: mês por extenso, sem pular pelo fuso', () => {
  assert.equal(textoDoMes('2026-11'), 'novembro de 2026');
  assert.equal(textoDoMes('2027-01'), 'janeiro de 2027');
});

test('motivoDoBloqueio: liberada não tem faixa', () => {
  assert.equal(motivoDoBloqueio(uso()), null);
});

test('motivoDoBloqueio: texto por motivo; desconhecido ainda avisa', () => {
  const bloqueada = (motivo) => motivoDoBloqueio(uso({ permitido: false, motivo }));

  assert.equal(bloqueada('ia_desligada'), TEXTOS_USO_IA.motivoIaDesligada);
  assert.equal(bloqueada('teto_nao_definido'), TEXTOS_USO_IA.motivoTetoNaoDefinido);
  assert.equal(bloqueada('teto_mensal'), TEXTOS_USO_IA.motivoTetoMensal);
  assert.equal(bloqueada('novo'), TEXTOS_USO_IA.motivoDesconhecido);
});

test('mostraBarra: sem teto ou teto 0, sem barra', () => {
  assert.equal(mostraBarra(uso()), true);
  assert.equal(mostraBarra(uso({ tetoCentavos: null, percentual: null })), false);
  assert.equal(mostraBarra(uso({ tetoCentavos: 0, percentual: null })), false);
});

test('alertaDaBarra: não repete a faixa de teto mensal', () => {
  assert.equal(alertaDaBarra(uso({ percentual: 100 })), TEXTOS_USO_IA.alertaCheio);
  assert.equal(alertaDaBarra(uso({ permitido: false, motivo: 'teto_mensal' })), null);

  assert.equal(
    alertaDaBarra(uso({ permitido: false, motivo: 'ia_desligada' })),
    TEXTOS_USO_IA.alertaCheio,
  );
});

test('textoDoTeto: reais ou sem limite', () => {
  assert.equal(semNbsp(textoDoTeto(uso())), 'R$ 50,00');
  assert.equal(textoDoTeto(uso({ tetoCentavos: null })), TEXTOS_USO_IA.semTeto);
  assert.equal(semNbsp(textoDoTeto(uso({ tetoCentavos: 0 }))), 'R$ 0,00');
});

test('linhasPorModelo: na ordem da resposta, já formatadas', () => {
  const [linha] = linhasPorModelo(uso());

  assert.deepEqual(
    { ...linha, total: semNbsp(linha.total) },
    {
      modelo: 'gpt-4o-mini',
      chamadas: '812',
      tokensEntrada: '410.000',
      tokensSaida: '95.000',
      tokensCache: '120.000',
      total: 'R$ 12,35',
    },
  );

  assert.deepEqual(linhasPorModelo({ porModelo: null }), []);
});
