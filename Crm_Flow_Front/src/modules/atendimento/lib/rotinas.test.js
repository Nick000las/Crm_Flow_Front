import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ApiError } from '../../../services/api-error.js';
import {
  alternarFerramenta,
  autonomiaEfetiva,
  contarAtivas,
  corpoDaRotina,
  definirAutonomia,
  ferramentasParaEscolher,
  lerErroDaRotina,
  LIMITES_PADRAO_DAS_ROTINAS,
  limitesDasRotinas,
  ordenarRotinas,
  passoDoCampo,
  primeiroCampoComErro,
  rotuloDaAutonomia,
  validarPasso,
  validarTudo,
  valoresDaRotina,
  valoresDoModelo,
  valoresVazios,
} from './rotinas.js';

const validos = () => ({
  ...valoresVazios(),
  titulo: 'Orçamento',
  quandoUsar: 'Quando o cliente pedir orçamento',
  passos: '1. Pergunte o nome do cliente.',
});

describe('limites', () => {
  it('usam o padrão até o back responder e aceitam os valores vigentes', () => {
    assert.equal(limitesDasRotinas(undefined).passos, 4000);
    assert.equal(limitesDasRotinas({ passos: 50 }).passos, 50);
    assert.equal(limitesDasRotinas({ passos: 50 }).titulo, LIMITES_PADRAO_DAS_ROTINAS.titulo);
  });
});

describe('validarPasso', () => {
  it('passo 1 exige nome e "quando usar" com o mínimo e ensina o que escrever', () => {
    const erros = validarPasso(0, { ...valoresVazios(), titulo: 'ab', quandoUsar: 'curto' });

    assert.match(erros.titulo, /pelo menos 3 caracteres/);
    assert.match(erros.quandoUsar, /pelo menos 10 caracteres/);
    assert.match(erros.quandoUsar, /Ex\./);
  });

  it('conta o texto sem espaços nas pontas', () => {
    assert.ok(validarPasso(0, { ...validos(), titulo: '   a   ' }).titulo);
    assert.deepEqual(validarPasso(0, validos()), {});
  });

  it('respeita os limites máximos que vêm do back', () => {
    const erros = validarPasso(0, { ...validos(), titulo: 'a'.repeat(11) }, { titulo: 10 });

    assert.match(erros.titulo, /até 10 caracteres/);
    assert.deepEqual(validarPasso(0, { ...validos(), titulo: 'a'.repeat(10) }, { titulo: 10 }), {});
  });

  it('passo 2 exige o passo a passo, limita "quando termina" e confere "ao terminar"', () => {
    assert.match(validarPasso(1, { ...validos(), passos: 'curto' }).passos, /pelo menos 20/);

    assert.match(
      validarPasso(1, { ...validos(), passos: 'x'.repeat(21) }, { passos: 20 }).passos,
      /passou de 20 caracteres/,
    );

    assert.match(
      validarPasso(1, { ...validos(), passos: 'x'.repeat(30), quandoTermina: 'y'.repeat(301) })
        .quandoTermina,
      /até 300/,
    );

    assert.ok(
      validarPasso(1, { ...validos(), passos: 'x'.repeat(30), aoTerminar: 'x' }).aoTerminar,
    );

    assert.deepEqual(validarPasso(1, { ...validos(), passos: 'x'.repeat(30) }), {});
  });

  it('passo 3 limita a quantidade de ferramentas', () => {
    const ferramentas = [1, 2, 3].map((n) => ({ nome: `f${n}`, autonomia: 'sombra' }));

    assert.match(
      validarPasso(2, { ...validos(), ferramentas }, { ferramentas: 2 }).ferramentas,
      /até 2/,
    );

    assert.deepEqual(validarPasso(2, { ...validos(), ferramentas }), {});
    assert.deepEqual(validarPasso(3, valoresVazios()), {});
  });

  it('validarTudo junta os passos e indica onde o erro mora', () => {
    const erros = validarTudo(valoresVazios());

    assert.deepEqual(Object.keys(erros).sort(), ['passos', 'quandoUsar', 'titulo']);
    assert.equal(primeiroCampoComErro(erros), 'titulo');
    assert.equal(passoDoCampo('passos'), 1);
    assert.equal(passoDoCampo('ferramentas'), 2);
    assert.equal(passoDoCampo('outro'), null);
  });
});

describe('valores e corpo', () => {
  it('valoresDaRotina copia a rotina e trata quandoTermina nulo', () => {
    const valores = valoresDaRotina({
      titulo: 'A',
      quandoUsar: 'B',
      passos: 'C',
      quandoTermina: null,
      aoTerminar: 'transbordar',
      ferramentas: [{ nome: 'x', autonomia: 'autonomo', extra: 1 }],
    });

    assert.equal(valores.quandoTermina, '');
    assert.equal(valores.aoTerminar, 'transbordar');
    assert.deepEqual(valores.ferramentas, [{ nome: 'x', autonomia: 'autonomo' }]);
    assert.deepEqual(valoresDaRotina(null), valoresVazios());
  });

  it('um modelo pronto do back só preenche o formulário e passa na validação', () => {
    const modelo = {
      chave: 'recomendar_produto',
      titulo: 'Recomendar produto',
      quandoUsar: 'quando o cliente pedir uma indicação',
      passos: '1. Pergunte a necessidade.\n2. Recomende de um a três itens do catálogo.',
      quandoTermina: 'quando o cliente escolher uma opção',
      aoTerminar: 'voltar_ao_fluxo',
      ferramentas: [{ nome: 'etiquetar', autonomia: 'sombra' }],
      explicacao: 'O bot indica produtos.',
      ajustes: ['Cadastre o catálogo.'],
    };
    const valores = valoresDoModelo(modelo);

    assert.equal(valores.titulo, 'Recomendar produto');
    assert.deepEqual(valores.ferramentas, [{ nome: 'etiquetar', autonomia: 'sombra' }]);
    assert.deepEqual(valores.interativas, []);
    assert.equal('explicacao' in valores, false);
    assert.deepEqual(validarTudo(valores), {});
  });

  it('as mensagens com botões vão no corpo e na validação do passo a passo', () => {
    const valores = {
      ...validos(),
      interativas: [
        {
          tipo: 'botoes',
          corpo: 'Qual plano?',
          rotuloDoBotao: '',
          opcoes: [{ titulo: 'Básico', descricao: '' }],
        },
      ],
    };

    assert.deepEqual(validarPasso(1, valores), {});

    assert.deepEqual(corpoDaRotina(valores).interativas, [
      { tipo: 'botoes', corpo: 'Qual plano?', opcoes: [{ titulo: 'Básico' }] },
    ]);

    const invalida = { ...valores, interativas: [{ ...valores.interativas[0], corpo: '' }] };

    assert.match(validarPasso(1, invalida).interativas, /Corrija as mensagens/);
    assert.equal(passoDoCampo('interativas'), 1);
  });

  it('rotina antiga (sem o campo) vira lista vazia e o corpo manda [] para o back', () => {
    assert.deepEqual(valoresDaRotina({ titulo: 'A' }).interativas, []);
    assert.deepEqual(corpoDaRotina(validos()).interativas, []);
  });

  it('o erro do back em `interativas.0.opcoes.1.titulo` aparece no bloco do passo a passo', () => {
    const erro = new ApiError('x', {
      status: 400,
      fields: { 'interativas.0.opcoes.1.titulo': ['O texto do botão cabe em até 20 caracteres.'] },
    });
    const lido = lerErroDaRotina(erro);

    assert.match(lido.porCampo.interativas, /até 20 caracteres/);
    assert.equal(lido.passo, 1);
    assert.equal(lido.geral, null);
  });

  it('corpoDaRotina apara textos, manda null sem "quando termina" e só leva versao/id se pedidos', () => {
    const corpo = corpoDaRotina({ ...validos(), titulo: '  T  ', quandoTermina: '   ' });

    assert.equal(corpo.titulo, 'T');
    assert.equal(corpo.quandoTermina, null);
    assert.equal('versao' in corpo, false);
    assert.equal('id' in corpo, false);

    assert.deepEqual(Object.keys(corpo).sort(), [
      'aoTerminar',
      'ferramentas',
      'interativas',
      'passos',
      'quandoTermina',
      'quandoUsar',
      'titulo',
    ]);

    assert.equal(corpoDaRotina(validos(), { versao: 3 }).versao, 3);
    assert.equal(corpoDaRotina(validos(), { id: 'r1' }).id, 'r1');
  });
});

describe('autonomia', () => {
  it('a efetiva é a menor entre a da rotina e a do tenant', () => {
    assert.equal(autonomiaEfetiva('autonomo', 'sombra'), 'sombra');
    assert.equal(autonomiaEfetiva('sombra', 'autonomo'), 'sombra');
    assert.equal(autonomiaEfetiva('autonomo', 'autonomo'), 'autonomo');
    assert.equal(autonomiaEfetiva('autonomo', 'desligado'), 'desligado');
    assert.equal(autonomiaEfetiva('sombra', undefined), 'desligado');
  });

  it('usa os textos do dono, nunca os termos técnicos', () => {
    assert.equal(rotuloDaAutonomia('desligado'), 'Nunca faz');
    assert.equal(rotuloDaAutonomia('sombra'), 'Pede minha aprovação');
    assert.equal(rotuloDaAutonomia('autonomo', 'consultar_disponibilidade'), 'Faz sozinho');
    assert.equal(rotuloDaAutonomia('autonomo', 'mover_etapa'), 'Pede minha aprovação');
  });

  it('ao ligar uma ferramenta começa pedindo aprovação, e "Nunca faz" não é escolha da rotina', () => {
    const ligada = alternarFerramenta([], 'mover_etapa', true);

    assert.deepEqual(ligada, [{ nome: 'mover_etapa', autonomia: 'sombra' }]);
    assert.equal(alternarFerramenta(ligada, 'mover_etapa', true), ligada);
    assert.deepEqual(alternarFerramenta(ligada, 'mover_etapa', false), []);
    assert.equal(definirAutonomia(ligada, 'mover_etapa', 'autonomo')[0].autonomia, 'autonomo');
    assert.equal(definirAutonomia(ligada, 'mover_etapa', 'desligado')[0].autonomia, 'sombra');
  });

  it('ferramentas que saíram do catálogo continuam visíveis, marcadas, para serem tiradas', () => {
    const itens = ferramentasParaEscolher(
      [{ nome: 'a', descricao: 'A', autonomia: 'sombra' }],
      [
        { nome: 'a', autonomia: 'sombra' },
        { nome: 'velha', autonomia: 'sombra' },
      ],
    );

    assert.deepEqual(
      itens.map((item) => [item.nome, item.sumiu]),
      [
        ['a', false],
        ['velha', true],
      ],
    );

    assert.deepEqual(ferramentasParaEscolher([], []), []);
  });
});

describe('lista', () => {
  it('ordena ativas primeiro e depois pelo título, sem alterar o original', () => {
    const original = [
      { titulo: 'zeta', ativa: false },
      { titulo: 'Beta', ativa: true },
      { titulo: 'alfa', ativa: false },
      { titulo: 'Árvore', ativa: true },
    ];
    const ordenada = ordenarRotinas(original);

    assert.deepEqual(
      ordenada.map((item) => item.titulo),
      ['Árvore', 'Beta', 'alfa', 'zeta'],
    );

    assert.equal(original[0].titulo, 'zeta');
    assert.equal(contarAtivas(original), 2);
  });
});

function erro(status, code, { fields, details, message = 'Mensagem do back' } = {}) {
  return new ApiError(message, { status, code, fields, details });
}

describe('lerErroDaRotina', () => {
  it('sem erro não há nada a mostrar', () => {
    assert.deepEqual(lerErroDaRotina(null).porCampo, {});
    assert.equal(lerErroDaRotina(undefined).geral, null);
  });

  it('manda cada mensagem do back para o campo certo e aponta o passo', () => {
    const lido = lerErroDaRotina(
      erro(400, 'VALIDATION_ERROR', {
        fields: { passos: ['Escreva mais'], ferramentas: ['A ferramenta "x" não existe mais.'] },
      }),
    );

    assert.deepEqual(lido.porCampo, {
      passos: 'Escreva mais',
      ferramentas: 'A ferramenta "x" não existe mais.',
    });

    assert.equal(lido.geral, null);
    assert.equal(lido.passo, 1);
  });

  it('409 titulo_repetido vira erro no campo nome, passo 1', () => {
    const lido = lerErroDaRotina(
      erro(409, 'RESOURCE_CONFLICT', { details: { codigo: 'titulo_repetido' } }),
    );

    assert.match(lido.porCampo.titulo, /Já existe uma rotina com este nome/);
    assert.equal(lido.passo, 0);
    assert.equal(lido.geral, null);
  });

  it('409 titulo_repetido mantém a mensagem do campo quando o back manda uma', () => {
    const lido = lerErroDaRotina(
      erro(409, 'RESOURCE_CONFLICT', {
        fields: { titulo: ['Já existe uma rotina com este título'] },
        details: { codigo: 'titulo_repetido' },
      }),
    );

    assert.equal(lido.porCampo.titulo, 'Já existe uma rotina com este título');
  });

  it('409 de limite diz o que fazer, com o número dos limites vigentes', () => {
    const rotinas = lerErroDaRotina(
      erro(409, 'RESOURCE_CONFLICT', { details: { codigo: 'limite_de_rotinas' } }),
      { rotinas: 12 },
    );
    const ativas = lerErroDaRotina(
      erro(409, 'RESOURCE_CONFLICT', { details: { codigo: 'limite_de_ativas' } }),
    );

    assert.match(rotinas.geral, /chegou a 12 rotinas\. Exclua uma/);
    assert.match(ativas.geral, /Já há 10 rotinas ativas\. Desative uma/);
    assert.equal(rotinas.codigo, 'limite_de_rotinas');
    assert.equal(rotinas.passo, null);
  });

  it('409 versao_desatualizada pede para recarregar', () => {
    const lido = lerErroDaRotina(
      erro(409, 'RESOURCE_CONFLICT', { details: { codigo: 'versao_desatualizada' } }),
    );

    assert.match(lido.geral, /abra a rotina de novo/);
    assert.equal(lido.codigo, 'versao_desatualizada');
  });

  it('outro erro (rede, 500) vira mensagem geral com o texto do erro', () => {
    assert.equal(lerErroDaRotina(erro(500, 'X', { message: 'Falhou' })).geral, 'Falhou');
    assert.ok(lerErroDaRotina(new Error('boom')).geral);
  });
});
