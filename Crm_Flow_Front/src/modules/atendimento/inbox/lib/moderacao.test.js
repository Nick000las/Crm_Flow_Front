/**
 * @file Testa as regras da moderação da conversa (S2-G08): papéis, só mensagem recebida, estado da
 * marca e as linhas do bloqueio.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  ajudaDoSelo,
  estaMarcadaComoOfensiva,
  linhaDoBloqueio,
  podeMarcarOfensiva,
  podeModerar,
} from './moderacao.js';
import { TEXTOS_MODERACAO as T } from './moderacao-textos.js';

const formatar = (iso) => `<${iso}>`;

describe('moderação da conversa (S2-G08)', () => {
  it('DONO e OPERADOR agem; o MASTER só lê', () => {
    assert.equal(podeModerar('DONO'), true);
    assert.equal(podeModerar('OPERADOR'), true);
    assert.equal(podeModerar('MASTER'), false);
    assert.equal(podeModerar(undefined), false);
  });

  it('só a mensagem recebida pode ser marcada', () => {
    assert.equal(podeMarcarOfensiva({ direcao: 'entrada' }, 'OPERADOR'), true);
    assert.equal(podeMarcarOfensiva({ direcao: 'saida' }, 'OPERADOR'), false);
    assert.equal(podeMarcarOfensiva({ direcao: 'entrada' }, 'MASTER'), false);
    assert.equal(podeMarcarOfensiva(null, 'DONO'), false);
  });

  it('o estado local ganha do que veio na lista', () => {
    assert.equal(estaMarcadaComoOfensiva({ ofensiva: true }), true);
    assert.equal(estaMarcadaComoOfensiva({ ofensivaEm: '2026-01-01T00:00:00Z' }), true);
    assert.equal(estaMarcadaComoOfensiva({}), false);
    assert.equal(estaMarcadaComoOfensiva({ ofensiva: true }, false), false);
    assert.equal(estaMarcadaComoOfensiva({}, true), true);
  });

  it('diz quem e quando bloqueou, e omite o que falta', () => {
    const bloqueio = { bloqueadoEm: '2026-01-02', bloqueadoPor: { nome: 'Ana' } };

    assert.equal(linhaDoBloqueio(bloqueio, formatar), 'Bloqueado por Ana em <2026-01-02>.');

    assert.equal(
      linhaDoBloqueio({ bloqueadoEm: '2026-01-02', bloqueadoPor: null }, formatar),
      'Bloqueado em <2026-01-02>.',
    );

    assert.equal(linhaDoBloqueio({ bloqueadoEm: null }, formatar), null);
    assert.equal(ajudaDoSelo(bloqueio, formatar), 'por Ana em <2026-01-02>');
    assert.equal(ajudaDoSelo({}, formatar), T.seloAjuda(null, null));
  });
});
