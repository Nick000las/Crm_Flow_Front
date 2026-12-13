import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  corpoDaExportacao,
  corpoDoFiltroDeOportunidades,
  corpoDoFiltroDeTarefas,
  itensDeColunas,
  janelaDeExportacao,
  mensagemDoErroDeExportacao,
  resumirFiltroRegistrado,
} from './exportacao.js';

test('filtro de oportunidades: tira vazios, etapa só com pipeline, datas no dia de Brasília', () => {
  assert.deepEqual(
    corpoDoFiltroDeOportunidades({
      pipelineId: 'p1',
      status: 'proposta',
      situacao: '',
      responsavelId: 'u1',
      criadoDe: '2026-01-05',
      criadoAte: '2026-01-31',
    }),
    {
      pipelineId: 'p1',
      status: 'proposta',
      responsavelId: 'u1',
      criadoDe: '2026-01-05T00:00:00.000-03:00',
      criadoAte: '2026-01-31T23:59:59.999-03:00',
    },
  );

  assert.deepEqual(corpoDoFiltroDeOportunidades({ status: 'proposta', criadoDe: '05/01' }), {});
});

test('filtro de tarefas', () => {
  assert.deepEqual(
    corpoDoFiltroDeTarefas({ tipo: 'ligacao', situacao: 'pendente', agendadaAte: '2026-02-01' }),
    { tipo: 'ligacao', situacao: 'pendente', agendadaAte: '2026-02-01T23:59:59.999-03:00' },
  );
});

test('corpo: formato só com csv liberado, filtro vazio não vai', () => {
  assert.deepEqual(corpoDaExportacao({ colunas: ['a'], formato: 'csv', filtro: {} }), {
    colunas: ['a'],
  });

  assert.deepEqual(
    corpoDaExportacao({ colunas: ['a'], formato: 'csv', filtro: { tipo: 'x' }, comCsv: true }),
    { colunas: ['a'], formato: 'csv', filtro: { tipo: 'x' } },
  );
});

test('itens de coluna começam todos marcados', () => {
  assert.deepEqual(itensDeColunas([{ chave: 'titulo', label: 'Título' }]), [
    { chave: 'titulo', label: 'Título', marcada: true },
  ]);

  assert.deepEqual(itensDeColunas(null), []);
});

test('erros do export', () => {
  assert.match(mensagemDoErroDeExportacao({ code: 'EXPORTACAO_NAO_PERMITIDA' }), /dono da conta/);

  assert.equal(
    mensagemDoErroDeExportacao({ code: 'VALIDATION_ERROR', fields: { colunas: ['valor', 'x'] } }, [
      { chave: 'valor', label: 'Valor' },
    ]),
    'Estas colunas não estão disponíveis para você: Valor, x.',
  );

  assert.equal(mensagemDoErroDeExportacao({ code: 'VALIDATION_ERROR', fields: {} }), null);
  assert.equal(mensagemDoErroDeExportacao(null), null);
});

test('resumo do filtro registrado', () => {
  assert.equal(resumirFiltroRegistrado(null), 'Sem filtro');
  assert.equal(resumirFiltroRegistrado({}), 'Sem filtro');

  assert.equal(
    resumirFiltroRegistrado({ busca: '[omitido]', situacao: 'ganho', pipelineId: 'p1' }),
    'busca (omitido) · situação: ganho · pipeline',
  );
});

test('janela de exportação', () => {
  assert.equal(
    janelaDeExportacao({ janelaExportacao: { ate: '2027-01-10T00:00:00Z' } }),
    '2027-01-10T00:00:00Z',
  );

  assert.equal(janelaDeExportacao({}), null);
  assert.equal(janelaDeExportacao(null), null);
});
