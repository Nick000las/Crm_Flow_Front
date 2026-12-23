/**
 * @file Testes da aba que a ficha abre, com as abas antigas e as indisponíveis.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import { ABAS_LEAD } from '../rotas.js';
import { abaVisivel } from './abas-do-lead.js';

const TUDO = {
  comAgenda: true,
  comAtividades: true,
  comFormularios: true,
  comHistorico: true,
  comProjetos: true,
};

test('as abas antigas abrem a que as absorveu', () => {
  assert.equal(abaVisivel(ABAS_LEAD.LINHA_DO_TEMPO, TUDO), ABAS_LEAD.HISTORICO);
  assert.equal(abaVisivel(ABAS_LEAD.AGENDAMENTOS, TUDO), ABAS_LEAD.ATIVIDADES);

  assert.equal(
    abaVisivel(ABAS_LEAD.AGENDAMENTOS, { ...TUDO, comAtividades: false }),
    ABAS_LEAD.AGENDAMENTOS,
  );
});

test('aba indisponível cai em Dados', () => {
  const nada = Object.fromEntries(Object.keys(TUDO).map((chave) => [chave, false]));

  for (const aba of Object.values(ABAS_LEAD).filter((item) => item !== ABAS_LEAD.OPORTUNIDADES)) {
    assert.equal(abaVisivel(aba, nada), ABAS_LEAD.DADOS);
  }

  assert.equal(abaVisivel(ABAS_LEAD.OPORTUNIDADES, nada), ABAS_LEAD.OPORTUNIDADES);
});
