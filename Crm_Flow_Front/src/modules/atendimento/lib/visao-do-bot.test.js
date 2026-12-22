import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ATALHOS_DA_VISAO, resumoDasAcoes, resumoDasRotinas } from './visao-do-bot.js';

describe('visão única do bot', () => {
  it('os atalhos apontam para as telas que já existem', () => {
    assert.equal(ATALHOS_DA_VISAO.rotinas, '/atendimento/configuracoes/rotinas');
    assert.equal(ATALHOS_DA_VISAO.autonomia, '/atendimento/configuracoes/autonomia');
    assert.equal(ATALHOS_DA_VISAO.conhecimento, '/atendimento/configuracoes/base');
    assert.equal(ATALHOS_DA_VISAO.etiquetas, '/atendimento/etiquetas');

    assert.equal(
      ATALHOS_DA_VISAO.editarRotina('a b'),
      '/atendimento/configuracoes/rotinas?editar=a%20b',
    );

    assert.equal(ATALHOS_DA_VISAO.novaRotina, '/atendimento/configuracoes/rotinas?nova=1');
    assert.equal(ATALHOS_DA_VISAO.exemplos, '/atendimento/configuracoes/rotinas?exemplos=1');
  });

  it('resume as rotinas: ativas primeiro, por título, e conta as escondidas', () => {
    const rotinas = [
      { id: '1', titulo: 'Zeta', ativa: false },
      { id: '2', titulo: 'Beta', ativa: true },
      { id: '3', titulo: 'Alfa', ativa: true },
    ];
    const resumo = resumoDasRotinas(rotinas, 2);

    assert.equal(resumo.total, 3);
    assert.equal(resumo.ativas, 2);

    assert.deepEqual(
      resumo.visiveis.map((item) => item.id),
      ['3', '2'],
    );

    assert.equal(resumo.escondidas, 1);

    assert.deepEqual(resumoDasRotinas(undefined), {
      total: 0,
      ativas: 0,
      visiveis: [],
      escondidas: 0,
    });
  });

  it('resume as ações por nível, com o nível em palavras', () => {
    const resumo = resumoDasAcoes([
      { nome: 'a', titulo: 'A', autonomia: 'autonomo' },
      { nome: 'b', autonomia: 'sombra' },
      { nome: 'c', autonomia: 'desligado' },
      { nome: 'd', autonomia: 'sombra' },
      { nome: 'e', autonomia: 'bloqueado' },
    ]);

    assert.deepEqual(resumo.porNivel, { autonomo: 1, sombra: 2, bloqueado: 1, desligado: 1 });
    assert.equal(resumo.linhas[4].rotulo, 'Bloqueado');
    assert.equal(resumo.linhas[1].titulo, 'b');
    assert.equal(resumo.linhas[0].rotulo, 'Faz sozinho');
    assert.equal(resumoDasAcoes().total, 0);
  });
});
