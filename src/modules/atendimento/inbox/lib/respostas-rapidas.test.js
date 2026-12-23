/**
 * @file Testa a lógica pura das respostas rápidas (S2-G03): o comando "/", o filtro, as variáveis
 * do contato com fallback e a validação do formulário.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  consultaDoComando,
  contextoDasVariaveis,
  filtrarRespostas,
  moverIndice,
  normalizarAtalho,
  preencherVariaveis,
  problemaNasVariaveis,
  validarResposta,
} from './respostas-rapidas.js';

const RESPOSTAS = [
  { id: '1', atalho: 'ola', titulo: 'Saudação', texto: 'Olá!', ativa: true },
  { id: '2', atalho: 'preco', titulo: 'Preços e orçamento', texto: 'Preço', ativa: true },
  { id: '3', atalho: 'pix', titulo: 'Pagamento por Pix', texto: 'Pix', ativa: true },
  { id: '4', atalho: 'velha', titulo: 'Olá antiga', texto: 'x', ativa: false },
];

describe('consultaDoComando', () => {
  it('só vale quando o campo inteiro é o comando', () => {
    assert.equal(consultaDoComando('/'), '');
    assert.equal(consultaDoComando('/ol'), 'ol');
    assert.equal(consultaDoComando('/OLA'), 'ola');
    assert.equal(consultaDoComando('/pre-co_1'), 'pre-co_1');
  });

  it('uma barra no meio da frase ou depois de espaço não abre a lista', () => {
    assert.equal(consultaDoComando('oi /ola'), null);
    assert.equal(consultaDoComando('/ola tudo bem'), null);
    assert.equal(consultaDoComando('1/2'), null);
    assert.equal(consultaDoComando(''), null);
    assert.equal(consultaDoComando('//'), null);
  });
});

describe('filtrarRespostas', () => {
  it('sem consulta lista as ativas; a desativada nunca aparece', () => {
    assert.deepEqual(
      filtrarRespostas(RESPOSTAS, '').map((r) => r.atalho),
      ['ola', 'preco', 'pix'],
    );
  });

  it('atalho que começa com a consulta vem antes de título que a contém', () => {
    assert.deepEqual(
      filtrarRespostas(RESPOSTAS, 'p').map((r) => r.atalho),
      ['preco', 'pix'],
    );

    assert.deepEqual(
      filtrarRespostas(RESPOSTAS, 'orcamento').map((r) => r.atalho),
      ['preco'],
    );
  });

  it('respeita o limite e não casa o que está desativada', () => {
    assert.equal(filtrarRespostas(RESPOSTAS, '', 2).length, 2);
    assert.deepEqual(filtrarRespostas(RESPOSTAS, 'antiga'), []);
  });
});

describe('preencherVariaveis', () => {
  const contato = { nome: 'Ana Souza', telefone: '+55 11 90000-0000', atendente: 'Carlos' };

  it('troca as variáveis do contato', () => {
    assert.equal(
      preencherVariaveis('Oi, {{primeiro_nome}}! Aqui é {{atendente}} ({{telefone}}).', contato),
      'Oi, Ana! Aqui é Carlos (+55 11 90000-0000).',
    );

    assert.equal(preencherVariaveis('{{ nome }}', contato), 'Ana Souza');
  });

  it('dado ausente usa o fallback do texto; sem ele, o padrão da variável', () => {
    assert.equal(preencherVariaveis('Oi, {{primeiro_nome|tudo bem}}!', {}), 'Oi, tudo bem!');
    assert.equal(preencherVariaveis('Oi, {{primeiro_nome}}!', { nome: '  ' }), 'Oi, cliente!');
    assert.equal(preencherVariaveis('{{telefone}}', {}), 'seu número');
    assert.equal(preencherVariaveis('{{atendente}}', {}), 'nossa equipe');
  });

  it('o dado presente vence o fallback', () => {
    assert.equal(preencherVariaveis('{{nome|cliente}}', contato), 'Ana Souza');
  });

  it('variável desconhecida fica como está; texto sem variável não muda', () => {
    assert.equal(preencherVariaveis('Seu CPF {{cpf}}', contato), 'Seu CPF {{cpf}}');
    assert.equal(preencherVariaveis('Olá!', contato), 'Olá!');
  });

  it('nunca deixa "{{" de variável conhecida no texto final', () => {
    assert.doesNotMatch(
      preencherVariaveis('{{nome}} {{primeiro_nome|x}} {{telefone}}', {}),
      /\{\{/,
    );
  });
});

describe('contextoDasVariaveis', () => {
  it('prefere a pessoa do CRM, depois o nome do perfil; o atendente é o usuário logado', () => {
    assert.deepEqual(
      contextoDasVariaveis(
        {
          pessoa: { nome: 'Ana Souza' },
          contato: { nomePerfil: 'ana_s', telefone: '+55 11 9' },
        },
        { nome: 'Carlos' },
      ),
      { nome: 'Ana Souza', telefone: '+55 11 9', atendente: 'Carlos' },
    );

    assert.deepEqual(contextoDasVariaveis({ contato: { nomePerfil: 'ana_s' } }, null), {
      nome: 'ana_s',
      telefone: '',
      atendente: '',
    });

    assert.deepEqual(contextoDasVariaveis(null, undefined), {
      nome: '',
      telefone: '',
      atendente: '',
    });
  });
});

describe('validarResposta', () => {
  const base = { atalho: 'ola', titulo: 'Olá', texto: 'Oi {{primeiro_nome|tudo bem}}' };

  it('aceita o certo, com ou sem a barra no atalho', () => {
    assert.deepEqual(validarResposta(base), {});
    assert.deepEqual(validarResposta({ ...base, atalho: '/Ola' }), {});
  });

  it('aponta cada campo errado', () => {
    assert.ok(validarResposta({ ...base, atalho: ' ' }).atalho);
    assert.ok(validarResposta({ ...base, atalho: 'a b' }).atalho);
    assert.ok(validarResposta({ ...base, titulo: '' }).titulo);
    assert.ok(validarResposta({ ...base, texto: '' }).texto);
    assert.match(validarResposta({ ...base, texto: 'Oi {{cpf}}' }).texto, /\{\{cpf\}\}/);
    assert.match(validarResposta({ ...base, texto: 'Oi {{nome' }).texto, /mal escrita/);
    assert.match(validarResposta({ ...base, texto: 'a'.repeat(1001) }).texto, /até 1000/);
  });
});

describe('utilitários', () => {
  it('normaliza o atalho e confere as variáveis', () => {
    assert.equal(normalizarAtalho(' /Ola '), 'ola');
    assert.equal(problemaNasVariaveis('{{nome}}'), null);
  });

  it('o destaque dá a volta nas pontas', () => {
    assert.equal(moverIndice(0, 3, -1), 2);
    assert.equal(moverIndice(2, 3, 1), 0);
    assert.equal(moverIndice(0, 0, 1), 0);
  });
});
