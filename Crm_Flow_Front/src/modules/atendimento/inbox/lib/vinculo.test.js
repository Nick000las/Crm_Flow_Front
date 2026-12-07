import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { TEXTOS_INBOX as T } from './inbox-textos.js';
import {
  detalhesDaPessoa,
  ehBuscaValida,
  podeVincularPessoa,
  proximoIndice,
  rotuloDaPessoa,
  SEM_OPCAO_ATIVA,
} from './vinculo.js';

describe('podeVincularPessoa', () => {
  it('conversa sem pessoa: vale para DONO e OPERADOR (como o back)', () => {
    const conversa = { pessoa: null };

    assert.equal(podeVincularPessoa(conversa, 'DONO'), true);
    assert.equal(podeVincularPessoa(conversa, 'OPERADOR'), true);
  });

  it('MASTER só lê: o back recusa o vínculo dele, então o botão não aparece', () => {
    assert.equal(podeVincularPessoa({ pessoa: null }, 'MASTER'), false);
  });

  it('conversa já ligada a uma pessoa: não vale (trocar dá 409 no back)', () => {
    assert.equal(podeVincularPessoa({ pessoa: { id: 'p1', nome: 'Ana' } }, 'DONO'), false);
  });

  it('BOT, papel vazio ou conversa ausente: não vale', () => {
    assert.equal(podeVincularPessoa({ pessoa: null }, 'BOT'), false);
    assert.equal(podeVincularPessoa({ pessoa: null }, undefined), false);
    assert.equal(podeVincularPessoa(null, 'DONO'), false);
  });
});

describe('ehBuscaValida', () => {
  it('exige 2 caracteres depois de tirar os espaços das pontas', () => {
    assert.equal(ehBuscaValida('a'), false);
    assert.equal(ehBuscaValida(' a  '), false);
    assert.equal(ehBuscaValida('an'), true);
    assert.equal(ehBuscaValida(''), false);
    assert.equal(ehBuscaValida(undefined), false);
  });
});

describe('proximoIndice (teclado da lista)', () => {
  it('setas andam e dão a volta nas pontas', () => {
    assert.equal(proximoIndice({ atual: 0, total: 3, tecla: 'ArrowDown' }), 1);
    assert.equal(proximoIndice({ atual: 2, total: 3, tecla: 'ArrowDown' }), 0);
    assert.equal(proximoIndice({ atual: 0, total: 3, tecla: 'ArrowUp' }), 2);
    assert.equal(proximoIndice({ atual: 2, total: 3, tecla: 'ArrowUp' }), 1);
  });

  it('sem opção ativa, a seta para baixo cai na primeira', () => {
    assert.equal(proximoIndice({ atual: SEM_OPCAO_ATIVA, total: 3, tecla: 'ArrowDown' }), 0);
    assert.equal(proximoIndice({ atual: SEM_OPCAO_ATIVA, total: 3, tecla: 'ArrowUp' }), 2);
  });

  it('Home e End vão às pontas', () => {
    assert.equal(proximoIndice({ atual: 1, total: 4, tecla: 'Home' }), 0);
    assert.equal(proximoIndice({ atual: 1, total: 4, tecla: 'End' }), 3);
  });

  it('lista vazia: nada fica ativo; tecla que não é de navegação devolve null', () => {
    assert.equal(proximoIndice({ atual: -1, total: 0, tecla: 'ArrowDown' }), SEM_OPCAO_ATIVA);
    assert.equal(proximoIndice({ atual: 0, total: 3, tecla: 'a' }), null);
    assert.equal(proximoIndice({ atual: 0, total: 0, tecla: 'a' }), null);
  });
});

describe('rotuloDaPessoa e detalhesDaPessoa', () => {
  it('mostra o nome; sem nome, o telefone; sem os dois, o e-mail; sem nada, o texto fixo', () => {
    assert.equal(
      rotuloDaPessoa({ nome: ' Ana Souza ', telefone: '+5511', email: 'a@x' }),
      'Ana Souza',
    );

    assert.equal(rotuloDaPessoa({ nome: null, telefone: '+5511', email: 'a@x' }), '+5511');
    assert.equal(rotuloDaPessoa({ nome: null, telefone: null, email: 'a@x' }), 'a@x');
    assert.equal(rotuloDaPessoa({ nome: null, telefone: null, email: null }), T.pessoaSemNome);
  });

  it('os detalhes juntam telefone e e-mail que existirem', () => {
    assert.equal(detalhesDaPessoa({ telefone: '+5511', email: 'a@x' }), '+5511 · a@x');
    assert.equal(detalhesDaPessoa({ telefone: null, email: 'a@x' }), 'a@x');
    assert.equal(detalhesDaPessoa({ telefone: null, email: null }), '');
  });
});
