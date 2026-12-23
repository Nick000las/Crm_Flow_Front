import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  ariaSortDaColuna,
  colunasDaLista,
  colunasLembradas,
  consultaDaLista,
  OPCOES_DE_STATUS,
  pessoaDoNegocio,
  probabilidadeDoNegocio,
  proximaOrdem,
  rotuloDoStatus,
  tituloDoNegocio,
  valorDoNegocio,
} from './negocios-lista.js';

const ESTADO = {
  funilId: 'p1',
  busca: '',
  pagina: 1,
  tamanho: 50,
  ordem: 'atualizadoEm',
  direcao: 'desc',
};

test('a consulta leva só o que tem valor e o funil escolhido', () => {
  assert.deepEqual(consultaDaLista(ESTADO), {
    pipelineId: 'p1',
    ordem: 'atualizadoEm',
    direcao: 'desc',
    pagina: 1,
    tamanho: 50,
  });

  assert.deepEqual(
    consultaDaLista({
      ...ESTADO,
      busca: 'ana',
      filtros: { categoriaDaEtapa: ['aberto'] },
      pagina: 3,
    }),
    {
      pipelineId: 'p1',
      busca: 'ana',
      filtros: '{"categoriaDaEtapa":["aberto"]}',
      ordem: 'atualizadoEm',
      direcao: 'desc',
      pagina: 3,
      tamanho: 50,
    },
  );
});

test('o tamanho da página não passa do que o back aceita', () => {
  assert.equal(consultaDaLista({ ...ESTADO, tamanho: 200 }).tamanho, 100);
});

test('valor e probabilidade somem das colunas quando o papel não vê o campo', () => {
  const ids = (campos) => colunasDaLista(campos).map((coluna) => coluna.id);

  assert.deepEqual(ids([]), [
    'titulo',
    'funil',
    'etapa',
    'responsavel',
    'pontuacao',
    'ultimaInteracao',
    'status',
  ]);

  assert.deepEqual(ids([{ chave: 'valor' }, { chave: 'probabilidadeFechamento' }]), [
    'titulo',
    'funil',
    'etapa',
    'valor',
    'responsavel',
    'probabilidade',
    'pontuacao',
    'ultimaInteracao',
    'status',
  ]);
});

test('a coluna Interesse ordena por `pontuacao` e some com a pontuação desligada', () => {
  const coluna = colunasDaLista([]).find((item) => item.id === 'pontuacao');

  assert.equal(coluna.rotulo, 'Interesse');
  assert.equal(coluna.ordem, 'pontuacao');

  assert.equal(
    colunasDaLista([], { pontuacao: false }).some((item) => item.id === 'pontuacao'),
    false,
  );

  assert.deepEqual(proximaOrdem({ campo: 'atualizadoEm', direcao: 'desc' }, 'pontuacao'), {
    ordem: 'pontuacao',
    direcao: 'desc',
  });
});

test('a consulta leva a faixa de pontuação só quando há uma escolhida', () => {
  assert.equal('faixaPontuacao' in consultaDaLista(ESTADO), false);

  assert.deepEqual(
    consultaDaLista({ ...ESTADO, faixaPontuacao: 'quente', ordem: 'pontuacao', direcao: 'desc' }),
    {
      ...consultaDaLista(ESTADO),
      faixaPontuacao: 'quente',
      ordem: 'pontuacao',
      direcao: 'desc',
    },
  );
});

test('clicar no título da coluna ordena e clicar de novo inverte', () => {
  const atual = { campo: 'atualizadoEm', direcao: 'desc' };

  assert.deepEqual(proximaOrdem(atual, 'valor'), { ordem: 'valor', direcao: 'desc' });
  assert.deepEqual(proximaOrdem(atual, 'titulo'), { ordem: 'titulo', direcao: 'asc' });

  assert.deepEqual(proximaOrdem({ campo: 'valor', direcao: 'desc' }, 'valor'), {
    ordem: 'valor',
    direcao: 'asc',
  });

  assert.deepEqual(proximaOrdem({ campo: 'valor', direcao: 'asc' }, 'valor'), {
    ordem: 'valor',
    direcao: 'desc',
  });
});

test('aria-sort só existe em coluna ordenável', () => {
  const ordem = { campo: 'valor', direcao: 'asc' };

  assert.equal(ariaSortDaColuna({ ordem: 'valor' }, ordem), 'ascending');
  assert.equal(ariaSortDaColuna({ ordem: 'valor' }, { ...ordem, direcao: 'desc' }), 'descending');
  assert.equal(ariaSortDaColuna({ ordem: 'titulo' }, ordem), 'none');
  assert.equal(ariaSortDaColuna({}, ordem), undefined);
});

test('o status aberto aparece como Ativo, ao lado de Ganho e Perdido', () => {
  assert.deepEqual(
    OPCOES_DE_STATUS.map((opcao) => opcao.rotulo),
    ['Ativo', 'Ganho', 'Perdido'],
  );

  assert.equal(rotuloDoStatus('aberto'), 'Ativo');
  assert.equal(rotuloDoStatus('ganho'), 'Ganho');
  assert.equal(rotuloDoStatus(undefined), null);
});

test('o negócio sem título é chamado pela pessoa, e o título leva a pessoa embaixo', () => {
  assert.equal(tituloDoNegocio({ titulo: 'Contrato anual', pessoaNome: 'Ana' }), 'Contrato anual');
  assert.equal(pessoaDoNegocio({ titulo: 'Contrato anual', pessoaNome: 'Ana' }), 'Ana');
  assert.equal(tituloDoNegocio({ titulo: '  ', pessoaNome: 'Ana' }), 'Ana');
  assert.equal(pessoaDoNegocio({ titulo: null, pessoaNome: 'Ana' }), null);
  assert.equal(tituloDoNegocio({}), 'Negócio sem título');
});

test('valor e probabilidade ausentes viram travessão', () => {
  assert.equal(valorDoNegocio({ valor: null }), '—');
  assert.match(valorDoNegocio({ valor: 1500 }), /1\.500,00/);
  assert.equal(probabilidadeDoNegocio({}), '—');
  assert.equal(probabilidadeDoNegocio({ probabilidadeEfetiva: 40 }), '40%');
  assert.equal(probabilidadeDoNegocio({ probabilidadeEfetiva: 0 }), '0%');
});

test('colunasLembradas: as da última visita; na primeira, sem a probabilidade', () => {
  const ids = (...args) => colunasLembradas(...args).map((coluna) => coluna.id);

  assert.equal(ids(null).includes('probabilidade'), false);
  assert.equal(ids(null).includes('valor'), true);
  assert.equal(ids(null, { status: false }).includes('status'), false);

  assert.deepEqual(ids(['titulo', 'probabilidade'], { status: false }), [
    'titulo',
    'funil',
    'etapa',
    'responsavel',
    'probabilidade',
    'ultimaInteracao',
  ]);
});
