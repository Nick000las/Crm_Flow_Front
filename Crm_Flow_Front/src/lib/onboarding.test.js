import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  descreverConclusao,
  deveOferecerRoteiro,
  ehObrigatoriosPendentes,
  itemDoGuia,
  ITENS_DO_GUIA,
  mostrarGuia,
  pendentesDoErro,
  resumoDoGuia,
} from './onboarding.js';

const resumo = { score: 45, oculto: false, obrigatoriosFeitos: false };

test('mostrarGuia: só o DONO, com resumo e guia visível', () => {
  assert.equal(mostrarGuia({ role: 'DONO', onboarding: resumo }), true);
  assert.equal(mostrarGuia({ role: 'OPERADOR', onboarding: resumo }), false);
  assert.equal(mostrarGuia({ role: 'DONO', onboarding: null }), false);
  assert.equal(mostrarGuia({ role: 'DONO' }), false);
  assert.equal(mostrarGuia({ role: 'DONO', onboarding: { ...resumo, oculto: true } }), false);
  assert.equal(mostrarGuia(null), false);
  // Sessão de suporte (M4): o guia some.
  assert.equal(mostrarGuia({ role: 'DONO', onboarding: resumo, impersonacao: { id: 'i' } }), false);
});

test('roteiro: oferecido só ao DONO, fora do suporte, quando o back pede', () => {
  const onboarding = { ...resumo, oferecerRoteiro: true };

  assert.equal(deveOferecerRoteiro({ role: 'DONO', onboarding }), true);
  assert.equal(deveOferecerRoteiro({ role: 'DONO', onboarding, impersonacao: { id: 'i' } }), false);
  assert.equal(deveOferecerRoteiro({ role: 'OPERADOR', onboarding }), false);
  assert.equal(deveOferecerRoteiro({ role: 'DONO', onboarding: resumo }), false);
  assert.equal(deveOferecerRoteiro({ role: 'DONO', onboarding: null }), false);
  assert.equal(deveOferecerRoteiro(null), false);
});

test('resumoDoGuia normaliza o campo', () => {
  assert.equal(resumoDoGuia({ onboarding: null }), null);

  assert.deepEqual(resumoDoGuia({ onboarding: { score: 'x' } }), {
    score: 0,
    oculto: false,
    obrigatoriosFeitos: false,
  });
});

test('o mapa cobre as 8 chaves do back, na ordem', () => {
  assert.deepEqual(Object.keys(ITENS_DO_GUIA), [
    'whatsapp_conectado',
    'lead_respondido',
    'funil_configurado',
    'bot_configurado',
    'horario_configurado',
    'campos_crm',
    'usuario_convidado',
    'formulario_publicado',
  ]);

  for (const item of Object.values(ITENS_DO_GUIA)) {
    assert.equal(Boolean(item.rota), Boolean(item.alvo));
  }

  assert.equal(itemDoGuia('usuario_convidado').rota, '/configuracoes/equipe');
  assert.equal(itemDoGuia('novo_item').rotulo, 'novo_item');
  assert.equal(itemDoGuia('novo_item').rota, null);
});

test('409 de dispensa: código e pendentes', () => {
  const erro = {
    code: 'ONBOARDING_OBRIGATORIOS_PENDENTES',
    details: { pendentes: ['lead_respondido', 3, 'funil_configurado'] },
  };

  assert.equal(ehObrigatoriosPendentes(erro), true);
  assert.equal(ehObrigatoriosPendentes({ code: 'FORBIDDEN' }), false);
  assert.deepEqual(pendentesDoErro(erro), ['lead_respondido', 'funil_configurado']);
  assert.deepEqual(pendentesDoErro(null), []);
});

test('descreverConclusao para os dois motivos', () => {
  assert.equal(descreverConclusao(null), null);

  assert.equal(
    descreverConclusao({ concluidoEm: '2027-01-10T15:00:00.000Z', score: 72, motivo: 'dispensa' }),
    'Concluído em 10/01/2027 com 72% (guia dispensado)',
  );

  assert.equal(
    descreverConclusao({
      concluidoEm: '2027-01-10T15:00:00.000Z',
      score: 100,
      motivo: 'score_100',
    }),
    'Concluído em 10/01/2027 com 100% (score 100)',
  );
});
