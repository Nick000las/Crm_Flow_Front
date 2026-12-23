import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  cardEmDestaque,
  CHAVE_CARD_EM_DESTAQUE,
  destinoDoCardNoQuadro,
  estaFechada,
  quadroMostraOCard,
  temCardNoQuadro,
} from './card-no-quadro.js';

const funis = [
  { id: 'p1', ativo: true },
  { id: 'p2', ativo: false },
];

test('só tem card no quadro o negócio ativo, em funil ativo que o papel vê', () => {
  assert.equal(temCardNoQuadro({ pipelineId: 'p1' }, funis), true);
  assert.equal(temCardNoQuadro({ pipelineId: 'p1', arquivadaEm: '2026-12-01' }, funis), false);
  assert.equal(temCardNoQuadro({ pipelineId: 'p1', excluidaEm: '2026-12-01' }, funis), false);
  // Funil desativado, e funil que a listagem tirou (oculto para o OPERADOR).
  assert.equal(temCardNoQuadro({ pipelineId: 'p2' }, funis), false);
  assert.equal(temCardNoQuadro({ pipelineId: 'p9' }, funis), false);
  assert.equal(temCardNoQuadro(null, funis), false);
  assert.equal(temCardNoQuadro({ pipelineId: 'p1' }, undefined), false);
});

test('ganho e perdido estão fechados; sem categoria (papel sem a etapa), aberto', () => {
  assert.equal(estaFechada({ categoria: 'ganho' }), true);
  assert.equal(estaFechada({ categoria: 'perdido' }), true);
  assert.equal(estaFechada({ categoria: 'aberto' }), false);
  assert.equal(estaFechada({}), false);
});

test('"Ver no quadro" leva ao funil do negócio com o card em destaque', () => {
  assert.deepEqual(destinoDoCardNoQuadro({ id: 'o1', pipelineId: 'p 2', categoria: 'aberto' }), {
    to: { pathname: '/crm/negocios', search: '?pipeline=p+2' },
    state: { [CHAVE_CARD_EM_DESTAQUE]: 'o1' },
  });
});

test('negócio ganho ou perdido abre a visão "Ganhos / Perdidos", onde ele é coluna', () => {
  assert.equal(
    destinoDoCardNoQuadro({ id: 'o1', pipelineId: 'p1', categoria: 'ganho' }).to.search,
    '?pipeline=p1&fechados=1',
  );
});

test('o quadro atrás do painel mostra o card só no funil, visão e fechados certos', () => {
  const aberto = { pipelineId: 'p1', categoria: 'aberto' };
  const ganho = { pipelineId: 'p1', categoria: 'ganho' };

  assert.equal(quadroMostraOCard('?pipeline=p1', aberto, 'p1'), true);
  // Sem `?pipeline=` vale o principal.
  assert.equal(quadroMostraOCard('', aberto, 'p1'), true);
  assert.equal(quadroMostraOCard('', aberto, 'p2'), false);
  assert.equal(quadroMostraOCard('?pipeline=p2', aberto, 'p1'), false);
  assert.equal(quadroMostraOCard('?pipeline=p1&visao=lista', aberto, 'p1'), false);
  assert.equal(quadroMostraOCard('?pipeline=p1', ganho, 'p1'), false);
  assert.equal(quadroMostraOCard('?pipeline=p1&fechados=1', ganho, 'p1'), true);
  assert.equal(quadroMostraOCard('?pipeline=p1&fechados=1', aberto, 'p1'), false);
});

test('o card em destaque vem do state da rota, e nada mais o liga', () => {
  assert.equal(cardEmDestaque({ cardEmDestaque: 'o1' }), 'o1');
  assert.equal(cardEmDestaque({ cardEmDestaque: '' }), null);
  assert.equal(cardEmDestaque({ cardEmDestaque: 1 }), null);
  assert.equal(cardEmDestaque({ focoAoFechar: 'crm-card-o1' }), null);
  assert.equal(cardEmDestaque(null), null);
  assert.equal(cardEmDestaque(undefined), null);
});
