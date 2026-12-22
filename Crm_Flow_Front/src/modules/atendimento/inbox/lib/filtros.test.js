import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { FILTROS_DA_LISTA, STATUS_DA_CONVERSA } from '../constants.js';
import {
  caminhoDaLista,
  filaDaUrl,
  filtroDaUrl,
  linkDaConversa,
  parametrosDoFiltro,
  proximoFiltro,
} from './filtros.js';

const ATIVAS = 'aberta,pausada';

describe('parametrosDoFiltro', () => {
  it('minhas e sem dono: o escopo do back sobre as ativas', () => {
    assert.deepEqual(parametrosDoFiltro(FILTROS_DA_LISTA.MINHAS), {
      escopo: 'minhas',
      status: ATIVAS,
    });

    assert.deepEqual(parametrosDoFiltro(FILTROS_DA_LISTA.SEM_DONO), {
      escopo: 'sem_dono',
      status: ATIVAS,
    });
  });

  it('com bot e aguardando humano: o recorte do bot sobre as ativas, de todas', () => {
    assert.deepEqual(parametrosDoFiltro(FILTROS_DA_LISTA.COM_BOT), {
      escopo: 'todas',
      recorte: 'com_bot',
      status: ATIVAS,
    });

    assert.deepEqual(parametrosDoFiltro(FILTROS_DA_LISTA.AGUARDANDO_HUMANO), {
      escopo: 'todas',
      recorte: 'aguardando_humano',
      status: ATIVAS,
    });
  });

  it('aguardando aprovação: o recorte do rascunho pendente sobre as ativas (S1-D03)', () => {
    assert.deepEqual(parametrosDoFiltro(FILTROS_DA_LISTA.AGUARDANDO_APROVACAO), {
      escopo: 'todas',
      recorte: 'aguardando_aprovacao',
      status: ATIVAS,
    });
  });

  it('encerradas: só a resolvida, sem recorte', () => {
    assert.deepEqual(parametrosDoFiltro(FILTROS_DA_LISTA.ENCERRADAS), {
      escopo: 'todas',
      status: STATUS_DA_CONVERSA.RESOLVIDA,
    });
  });

  it('sem chip marcado: todas as ativas', () => {
    assert.deepEqual(parametrosDoFiltro(null), { escopo: 'todas', status: ATIVAS });
  });
});

describe('filtroDaUrl', () => {
  it('aceita as seis chaves e descarta o resto como "sem filtro"', () => {
    for (const chave of Object.values(FILTROS_DA_LISTA)) {
      assert.equal(filtroDaUrl(chave), chave);
    }

    assert.equal(filtroDaUrl('todas'), null);
    assert.equal(filtroDaUrl('MINHAS'), null);
    assert.equal(filtroDaUrl(''), null);
    assert.equal(filtroDaUrl(null), null);
    assert.equal(filtroDaUrl(undefined), null);
  });
});

describe('proximoFiltro', () => {
  it('clicar num chip marca; clicar no marcado desmarca', () => {
    assert.equal(proximoFiltro(null, FILTROS_DA_LISTA.COM_BOT), FILTROS_DA_LISTA.COM_BOT);

    assert.equal(
      proximoFiltro(FILTROS_DA_LISTA.COM_BOT, FILTROS_DA_LISTA.SEM_DONO),
      FILTROS_DA_LISTA.SEM_DONO,
    );

    assert.equal(proximoFiltro(FILTROS_DA_LISTA.COM_BOT, FILTROS_DA_LISTA.COM_BOT), null);
  });
});

describe('linkDaConversa', () => {
  it('leva o filtro marcado junto com a conversa', () => {
    assert.equal(linkDaConversa('c-1', FILTROS_DA_LISTA.COM_BOT), '?filtro=com_bot&conversa=c-1');
    assert.equal(linkDaConversa('c-1', null), '?conversa=c-1');
  });
});

describe('busca na URL (S2-G04)', () => {
  it('o link da conversa e o caminho da lista levam a busca', () => {
    assert.equal(linkDaConversa('c1', null, null, 'maria'), '?busca=maria&conversa=c1');
    assert.equal(caminhoDaLista('/x', 'minhas', null, 'a b'), '/x?filtro=minhas&busca=a+b');
    assert.equal(linkDaConversa('c1', null), '?conversa=c1');
  });
});

it('a fila da URL acompanha a conversa e o voltar; texto que não é id é ignorado', () => {
  const fila = '11111111-1111-4111-8111-111111111111';

  assert.equal(filaDaUrl(fila), fila);
  assert.equal(filaDaUrl('x'), null);
  assert.equal(filaDaUrl(null), null);
  assert.match(linkDaConversa('c1', null, null, null, fila), new RegExp(`fila=${fila}`));
  assert.equal(caminhoDaLista('/inbox', null, null, null, fila), `/inbox?fila=${fila}`);
});
