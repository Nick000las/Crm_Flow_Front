import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  estaPausado,
  qualidadePorCanal,
  retomadoAMao,
  rotuloDaQualidade,
  rotuloDoEvento,
  rotuloDoLimite,
  TEXTOS_QUALIDADE,
  varianteDaQualidade,
} from './qualidade-do-numero.js';

describe('qualidade do número (S3-D04)', () => {
  it('rótulo e cor da qualidade da Meta; valor estranho vira "sem dado"', () => {
    assert.equal(rotuloDaQualidade('GREEN'), 'Alta');
    assert.equal(rotuloDaQualidade('YELLOW'), 'Média');
    assert.equal(rotuloDaQualidade('RED'), 'Baixa');
    assert.equal(rotuloDaQualidade('X'), 'Sem dado');
    assert.equal(varianteDaQualidade('GREEN'), 'success');
    assert.equal(varianteDaQualidade('YELLOW'), 'warning');
    assert.equal(varianteDaQualidade('RED'), 'destructive');
    assert.equal(varianteDaQualidade(undefined), 'outline');
  });

  it('pausa e retomada manual', () => {
    assert.equal(estaPausado({ pausa: 'parcial' }), true);
    assert.equal(estaPausado({ pausa: 'nenhuma' }), false);
    assert.equal(estaPausado(undefined), false);
    assert.equal(retomadoAMao({ pausa: 'nenhuma', nivel: 'total', liberadoAte: 'total' }), true);
    assert.equal(retomadoAMao({ pausa: 'total', nivel: 'total', liberadoAte: 'parcial' }), false);
    assert.equal(retomadoAMao({ pausa: 'nenhuma', nivel: 'nenhuma', liberadoAte: null }), false);
  });

  it('mapa por canal e textos com o nome', () => {
    const mapa = qualidadePorCanal([{ canalId: 'a', pausa: 'total' }]);

    assert.equal(mapa.get('a').pausa, 'total');
    assert.equal(qualidadePorCanal(undefined).size, 0);
    assert.match(TEXTOS_QUALIDADE.confirmarRetomarTitulo('Recepção'), /Recepção/);
  });
});

describe('limite e último aviso da Meta', () => {
  it('traduz os códigos conhecidos e mantém os desconhecidos', () => {
    assert.equal(rotuloDoLimite('TIER_250'), '250 conversas por dia');
    assert.equal(rotuloDoLimite('TIER_2K'), '2.000 conversas por dia');
    assert.equal(rotuloDoLimite('TIER_UNLIMITED'), 'sem limite de conversas');
    assert.equal(rotuloDoLimite('TIER_NOVO'), 'TIER_NOVO');
    assert.equal(rotuloDoLimite(null), null);
    assert.equal(rotuloDoEvento('DOWNGRADE'), 'limite reduzido');
    assert.equal(rotuloDoEvento('OUTRO'), 'OUTRO');
    assert.equal(rotuloDoEvento(null), null);
  });
});
