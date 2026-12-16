/**
 * @file Testa as regras da pesquisa de satisfação (S2-F04): limites do texto, erro de campo do back,
 * corpo do PUT, linha do painel (nota e situações) e a média formatada.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  corpoDaPesquisa,
  erroDoTexto,
  erroDoTextoNoServidor,
  LIMITES_DA_PESQUISA,
  linhaDaPesquisa,
  mediaFormatada,
  mesmaPesquisa,
  PERIODO_PADRAO_DA_PESQUISA,
  PERIODOS_DA_PESQUISA,
} from './pesquisa-de-satisfacao.js';
import { TEXTOS_PESQUISA as T } from './pesquisa-de-satisfacao-textos.js';

describe('pesquisa de satisfação (S2-F04)', () => {
  it('confere o texto pelos limites do back', () => {
    assert.equal(erroDoTexto('curto'), T.textoCurto(LIMITES_DA_PESQUISA.textoMinimo));
    assert.equal(erroDoTexto('   Nota de 1 a 5?   '), null);

    assert.equal(
      erroDoTexto('x'.repeat(LIMITES_DA_PESQUISA.textoMaximo + 1)),
      T.textoLongo(LIMITES_DA_PESQUISA.textoMaximo),
    );
  });

  it('lê o erro do campo texto do 400 do back', () => {
    assert.equal(
      erroDoTextoNoServidor({ fields: { texto: ['Use no máximo 300'] } }),
      'Use no máximo 300',
    );

    assert.equal(erroDoTextoNoServidor({ fields: { outro: ['x'] } }), null);
    assert.equal(erroDoTextoNoServidor(null), null);
  });

  it('monta o corpo com texto aparado e a versão lida; compara sem espaços nas pontas', () => {
    assert.deepEqual(corpoDaPesquisa({ ativo: true, texto: '  De 1 a 5?  ' }, 3), {
      ativo: true,
      texto: 'De 1 a 5?',
      versaoAtual: 3,
    });

    assert.equal(mesmaPesquisa({ ativo: true, texto: 'a ' }, { ativo: true, texto: 'a' }), true);
    assert.equal(mesmaPesquisa({ ativo: false, texto: 'a' }, { ativo: true, texto: 'a' }), false);
  });

  it('o período padrão está entre os aceitos pelo back', () => {
    assert.ok(PERIODOS_DA_PESQUISA.includes(PERIODO_PADRAO_DA_PESQUISA));
  });

  it('a linha do painel mostra a nota ou a situação; sem pesquisa, nada', () => {
    assert.equal(linhaDaPesquisa(null), null);

    assert.deepEqual(linhaDaPesquisa({ situacao: 'respondida', nota: 4 }), {
      texto: T.painel.nota(4),
      nota: 4,
    });

    assert.deepEqual(linhaDaPesquisa({ situacao: 'janela_fechada', nota: null }), {
      texto: T.painel.situacoes.janela_fechada,
      nota: null,
    });

    assert.equal(linhaDaPesquisa({ situacao: 'desconhecida', nota: null }).texto, T.painel.semNota);
  });

  it('formata a média com uma casa e o traço sem respostas', () => {
    assert.equal(mediaFormatada(4.5), '4,5');
    assert.equal(mediaFormatada(4), '4,0');
    assert.equal(mediaFormatada(null), '—');
  });
});
