/**
 * @file Testa as regras puras da autonomia do bot: níveis, opções por teto e bloqueio, validação do
 * teto de desconto, aplicação otimista e frase do histórico.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  ACESSO_AO_CRM,
  acessoDaAcaoAoCrm,
  agruparAcoes,
  aplicarAutonomia,
  aplicarObservacao,
  corpoDoTeto,
  descreverMudanca,
  formatarQuando,
  opcoesDaAcao,
  rotuloDoNivel,
  textoDoPercentual,
  textoDoTeto,
  validarPercentual,
} from './autonomia.js';

const LIVRE = { nome: 'criar_tarefa', autonomiaMaxima: 'autonomo', limite: null, bloqueio: null };
const LIMITADA = {
  nome: 'marcar_ganho',
  autonomiaMaxima: 'sombra',
  limite: 'sempre_pede_aprovacao',
  bloqueio: null,
};
const IRREVERSIVEL = { ...LIMITADA, limite: 'irreversivel' };
const SEM_TETO = {
  nome: 'dar_desconto',
  autonomiaMaxima: 'autonomo',
  limite: null,
  bloqueio: 'sem_teto_de_desconto',
};

describe('rotuloDoNivel', () => {
  it('traduz os quatro níveis e o padrão do histórico', () => {
    assert.equal(rotuloDoNivel('autonomo'), 'Faz sozinho');
    assert.equal(rotuloDoNivel('sombra'), 'Pede minha aprovação');
    assert.equal(rotuloDoNivel('bloqueado'), 'Passa para a equipe');
    assert.equal(rotuloDoNivel('desligado'), 'Nunca faz');
    assert.equal(rotuloDoNivel('padrao'), 'Padrão');
  });
});

describe('opcoesDaAcao', () => {
  it('habilita tudo quando o teto da ação é autonomo', () => {
    const opcoes = opcoesDaAcao(LIVRE);

    assert.deepEqual(
      opcoes.map((o) => o.valor),
      ['autonomo', 'sombra', 'bloqueado', 'desligado'],
    );

    assert.ok(opcoes.every((o) => o.habilitada && o.motivo === null));
  });

  it('desabilita "Faz sozinho" quando o teto é sombra, com o motivo', () => {
    const [autonomo, sombra, bloqueado, desligado] = opcoesDaAcao(LIMITADA);

    assert.equal(autonomo.habilitada, false);
    assert.match(autonomo.motivo, /sempre pede sua aprovação porque mexe em algo importante/);
    assert.equal(sombra.habilitada, true);

    assert.equal(
      bloqueado.habilitada,
      true,
      '"Passa para a equipe" vale mesmo com teto em aprovação',
    );

    assert.equal(desligado.habilitada, true);
  });

  it('explica a ação irreversível', () => {
    assert.match(opcoesDaAcao(IRREVERSIVEL)[0].motivo, /não pode ser desfeita/);
  });

  it('sem teto de desconto só "Passa para a equipe" e "Nunca faz" ficam habilitados (não executam)', () => {
    const opcoes = opcoesDaAcao(SEM_TETO);

    assert.deepEqual(
      opcoes.map((o) => o.habilitada),
      [false, false, true, true],
    );

    assert.match(opcoes[0].motivo, /Defina um teto de desconto/);
  });

  it('S3-A07: o assunto mostra só os níveis que aceita (preço: Faz sozinho e Passa para a equipe)', () => {
    const preco = { ...LIVRE, tipo: 'assunto', niveis: ['autonomo', 'bloqueado'] };

    assert.deepEqual(
      opcoesDaAcao(preco).map((o) => o.valor),
      ['autonomo', 'bloqueado'],
    );
  });

  it('S3-A07: desconto sem teto: só "Faz sozinho" fica indisponível, com o motivo', () => {
    const desconto = {
      ...LIVRE,
      tipo: 'assunto',
      niveis: ['autonomo', 'sombra', 'bloqueado', 'desligado'],
      semTetoParaFazerSozinho: true,
    };
    const opcoes = opcoesDaAcao(desconto);

    assert.deepEqual(
      opcoes.map((o) => o.habilitada),
      [false, true, true, true],
    );

    assert.match(opcoes[0].motivo, /teto de desconto para o bot dar desconto sozinho/);
  });
});

describe('grupos e chave do CRM', () => {
  it('agrupa na ordem da tela; ação desconhecida cai em Conversa e grupo vazio some', () => {
    const itens = ['mover_etapa', 'nova', 'informar_preco', 'etiquetar'].map((nome) => ({ nome }));

    assert.deepEqual(
      agruparAcoes(itens).map(({ chave, itens: doGrupo }) => [chave, doGrupo.map((i) => i.nome)]),
      [
        ['conversa', ['etiquetar', 'nova']],
        ['orcamento', ['informar_preco']],
        ['crm', ['mover_etapa']],
      ],
    );
  });

  it('avisa só quando o dono quer a ação e a chave do CRM está desligada', () => {
    const item = { acaoC2: 'oportunidade.mover', autonomia: 'sombra' };
    const acoes = [{ acao: 'oportunidade.mover', permitido: false }];
    const crm = { temAcesso: true, acoes };

    assert.equal(acessoDaAcaoAoCrm(item, crm), ACESSO_AO_CRM.FALTA_LIBERAR);
    assert.equal(acessoDaAcaoAoCrm({ ...item, autonomia: 'desligado' }, crm), ACESSO_AO_CRM.OK);
    assert.equal(acessoDaAcaoAoCrm({ ...item, acaoC2: null }, crm), ACESSO_AO_CRM.OK);
    assert.equal(acessoDaAcaoAoCrm(item, { temAcesso: true }), ACESSO_AO_CRM.OK);
    assert.equal(acessoDaAcaoAoCrm(item, { temAcesso: false }), ACESSO_AO_CRM.INDISPONIVEL);

    assert.equal(
      acessoDaAcaoAoCrm(item, { temAcesso: true, acoes: [{ ...acoes[0], permitido: true }] }),
      ACESSO_AO_CRM.OK,
    );
  });
});

describe('textoDoTeto', () => {
  it('é nulo quando o teto é autonomo', () => {
    assert.equal(textoDoTeto(LIVRE), null);
  });

  it('cai num texto genérico para um limite desconhecido', () => {
    assert.match(textoDoTeto({ autonomiaMaxima: 'sombra', limite: null }), /sempre pede/);
  });
});

describe('validarPercentual', () => {
  it('em branco é "sem teto"', () => {
    assert.deepEqual(validarPercentual('  '), { valor: null, erro: null });
  });

  it('aceita vírgula, ponto e os limites 0 e 100', () => {
    assert.equal(validarPercentual('12,5').valor, 12.5);
    assert.equal(validarPercentual('12.25').valor, 12.25);
    assert.equal(validarPercentual('0').valor, 0);
    assert.equal(validarPercentual('100').valor, 100);
  });

  it('recusa texto, negativo, acima de 100 e mais de 2 casas', () => {
    assert.match(validarPercentual('abc').erro, /número/);
    assert.match(validarPercentual('-1').erro, /número/);
    assert.match(validarPercentual('100,01').erro, /entre 0 e 100/);
    assert.match(validarPercentual('101').erro, /entre 0 e 100/);
    assert.match(validarPercentual('1,234').erro, /2 casas/);
  });
});

describe('textoDoPercentual e corpoDoTeto', () => {
  it('mostra o salvo com vírgula e em branco para sem teto', () => {
    assert.equal(textoDoPercentual(12.5), '12,5');
    assert.equal(textoDoPercentual(null), '');
  });

  it('preserva o teto por produto quando ele existe', () => {
    assert.deepEqual(corpoDoTeto(5), { percentualMaximo: 5 });

    assert.deepEqual(corpoDoTeto(null, [{ produtoId: 'p', percentualMaximo: 3 }]), {
      percentualMaximo: null,
      porProduto: [{ produtoId: 'p', percentualMaximo: 3 }],
    });
  });
});

describe('aplicação otimista', () => {
  const base = Object.freeze({
    itens: [
      { nome: 'a', autonomia: 'sombra' },
      { nome: 'b', autonomia: 'desligado' },
    ],
    observacao: { ligado: false, atualizadoEm: null, atualizadoPor: null },
  });

  it('troca só o nível da ação pedida, sem mutar', () => {
    const novo = aplicarAutonomia(base, 'b', 'autonomo');

    assert.equal(novo.itens[1].autonomia, 'autonomo');
    assert.equal(novo.itens[0].autonomia, 'sombra');
    assert.equal(base.itens[1].autonomia, 'desligado');
  });

  it('liga a observação mantendo o resto', () => {
    assert.equal(aplicarObservacao(base, true).observacao.ligado, true);
    assert.equal(aplicarObservacao(base, true).itens.length, 2);
  });

  it('ignora cache vazio', () => {
    assert.equal(aplicarAutonomia(undefined, 'a', 'sombra'), undefined);
    assert.equal(aplicarObservacao(undefined, true), undefined);
  });
});

describe('histórico', () => {
  it('formata dia/mês e hora, e ignora data inválida', () => {
    const iso = new Date(2026, 11, 11, 14, 30).toISOString();

    assert.equal(formatarQuando(iso), '11/12 14:30');
    assert.equal(formatarQuando('nada'), '');
    assert.equal(formatarQuando(null), '');
  });

  it('descreve a mudança com o título da ação e os rótulos', () => {
    const iso = new Date(2026, 11, 11, 14, 30).toISOString();
    const frase = descreverMudanca(
      {
        ferramenta: 'mover_etapa',
        de: 'desligado',
        para: 'sombra',
        por: { nome: 'Maria' },
        em: iso,
      },
      [{ nome: 'mover_etapa', titulo: 'Mover o negócio de etapa' }],
    );

    assert.equal(
      frase,
      'Maria mudou Mover o negócio de etapa de Nunca faz para Pede minha aprovação · 11/12 14:30',
    );
  });

  it('S3-A07: a primeira escolha de um assunto sai "de Padrão" e "Passa para a equipe" com o rótulo', () => {
    const frase = descreverMudanca(
      { ferramenta: 'aplicar_desconto', de: 'padrao', para: 'bloqueado', por: null, em: '' },
      [{ nome: 'aplicar_desconto', titulo: 'Dar desconto' }],
    );

    assert.equal(frase, 'Alguém mudou Dar desconto de Padrão para Passa para a equipe');
  });

  it('usa "Alguém" quando não há autor', () => {
    const frase = descreverMudanca({
      ferramenta: 'x',
      de: 'sombra',
      para: 'sombra',
      por: null,
      em: '',
    });

    assert.match(frase, /^Alguém mudou x/);
  });
});
