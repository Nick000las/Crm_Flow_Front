/**
 * @file Testa as regras puras do Catálogo (S2-AJ02): dinheiro em centavos inteiros, validação
 * espelhando o contrato, corpo do PUT, vigência do preço especial, filtro, resumo da composição
 * e leitura dos erros do back.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  aplicarMascaraDeReais,
  campoParaCentavos,
  catalogoCheio,
  centavosParaCampo,
  chaveDoFormulario,
  componenteVazio,
  contadorDeItens,
  corpoDoItem,
  dataParaIso,
  filtrarItens,
  formatarReais,
  isoParaData,
  lerErroDoCatalogo,
  limparTextoImportado,
  MODELO_DA_IMPORTACAO,
  resumoDaComposicao,
  situacaoDoPrecoEspecial,
  textoDoPrazo,
  textoDoPreco,
  validarArquivoDeImportacao,
  validarItem,
  valoresIniciais,
} from './catalogo.js';

const valido = (extra = {}) => ({ ...valoresIniciais(), nome: 'Corte', ...extra });

describe('dinheiro em centavos', () => {
  it('a máscara cresce da direita para a esquerda', () => {
    assert.equal(aplicarMascaraDeReais(''), '');
    assert.equal(aplicarMascaraDeReais('abc'), '');
    assert.equal(aplicarMascaraDeReais('5'), '0,05');
    assert.equal(aplicarMascaraDeReais('50'), '0,50');
    assert.equal(aplicarMascaraDeReais('0,50' + '0'), '5,00');
    assert.equal(aplicarMascaraDeReais('120000'), '1.200,00');
    assert.equal(aplicarMascaraDeReais('123456789'), '1.234.567,89');
    assert.equal(aplicarMascaraDeReais('0'), '0,00');
  });

  it('passa do teto do back: mantém o texto anterior', () => {
    assert.equal(aplicarMascaraDeReais('21474836470', '1,00'), '1,00');
    assert.equal(aplicarMascaraDeReais('2147483648', '1,00'), '1,00');
    assert.equal(aplicarMascaraDeReais('2147483647'), '21.474.836,47');
  });

  it('converte de e para centavos inteiros sem ponto flutuante', () => {
    assert.equal(campoParaCentavos(''), null);
    assert.equal(campoParaCentavos('1.200,00'), 120000);
    assert.equal(campoParaCentavos('0,29'), 29);
    assert.equal(campoParaCentavos('19,90'), 1990);
    assert.equal(centavosParaCampo(1990), '19,90');
    assert.equal(centavosParaCampo(0), '0,00');
    assert.equal(centavosParaCampo(null), '');
    assert.equal(formatarReais(5000), 'R$ 50,00');
    assert.equal(formatarReais(null), '');
    assert.ok(Number.isInteger(campoParaCentavos('1.005,05')));
  });
});

describe('datas do preço especial', () => {
  it('vai e volta pela data local e o fim cobre o dia inteiro', () => {
    const inicio = dataParaIso('2026-12-01', 'inicio');
    const fim = dataParaIso('2026-12-01', 'fim');

    assert.equal(isoParaData(inicio), '2026-12-01');
    assert.equal(isoParaData(fim), '2026-12-01');
    assert.ok(new Date(fim) > new Date(inicio));
    assert.equal(dataParaIso('', 'fim'), null);
    assert.equal(isoParaData(null), '');
  });

  it('vigência: vigente, agendado e encerrado', () => {
    const agora = new Date('2026-06-15T12:00:00.000Z');

    assert.equal(situacaoDoPrecoEspecial(null, agora), null);

    assert.equal(
      situacaoDoPrecoEspecial({ centavos: 1, inicio: null, fim: null }, agora),
      'vigente',
    );

    assert.equal(
      situacaoDoPrecoEspecial(
        { centavos: 1, inicio: '2026-06-16T00:00:00.000Z', fim: null },
        agora,
      ),
      'agendado',
    );

    assert.equal(
      situacaoDoPrecoEspecial(
        { centavos: 1, inicio: null, fim: '2026-06-15T12:00:00.000Z' },
        agora,
      ),
      'encerrado',
    );

    assert.equal(
      situacaoDoPrecoEspecial(
        { centavos: 1, inicio: '2026-06-01T00:00:00.000Z', fim: '2026-06-30T00:00:00.000Z' },
        agora,
      ),
      'vigente',
    );
  });
});

describe('validarItem', () => {
  it('um item mínimo é válido e vira corpo com nulos', () => {
    assert.deepEqual(validarItem(valido()), {});

    assert.deepEqual(corpoDoItem(valido()), {
      nome: 'Corte',
      tipo: 'produto',
      codigo: null,
      categoria: null,
      descricaoCurta: null,
      descricao: null,
      preco: null,
      unidade: null,
      precoEspecial: null,
      composicao: [],
      prazo: null,
      politicaPreco: 'mostrar',
      midias: [],
      ativo: true,
      ordem: 0,
    });
  });

  it('exige o nome', () => {
    assert.match(validarItem(valido({ nome: '  ' })).nome, /nome/i);
  });

  it('preço especial precisa de preço e ser menor que ele', () => {
    assert.match(validarItem(valido({ precoEspecial: '10,00' })).precoEspecial, /preço normal/);

    assert.match(
      validarItem(valido({ preco: '10,00', precoEspecial: '10,00' })).precoEspecial,
      /menor que o preço normal \(R\$ 10,00\)/,
    );

    assert.deepEqual(validarItem(valido({ preco: '10,00', precoEspecial: '9,99' })), {});
  });

  it('"a partir de" sem preço e datas sem preço especial ensinam o que fazer', () => {
    assert.ok(validarItem(valido({ aPartirDe: true })).preco);
    assert.match(validarItem(valido({ especialInicio: '2026-01-01' })).precoEspecial, /datas/);
  });

  it('o fim não pode vir antes do início', () => {
    const base = valido({ preco: '10,00', precoEspecial: '5,00', especialInicio: '2026-05-10' });

    assert.ok(validarItem({ ...base, especialFim: '2026-05-09' }).especialFim);
    assert.deepEqual(validarItem({ ...base, especialFim: '2026-05-10' }), {});
  });

  it('componente opcional exige preço adicional (0,00 vale)', () => {
    const c = { ...componenteVazio(), nome: 'Hidratação', inclusao: 'opcional' };

    assert.ok(validarItem(valido({ composicao: [c] }))['composicao.0.preco']);
    assert.deepEqual(validarItem(valido({ composicao: [{ ...c, preco: '0,00' }] })), {});
  });

  it('nomes de componentes são únicos, sem diferenciar maiúscula nem acento', () => {
    const a = { ...componenteVazio(), nome: 'Lavagem' };
    const b = { ...componenteVazio(), nome: 'lavagem', inclusao: 'opcional', preco: '1,00' };
    const erros = validarItem(valido({ composicao: [a, b] }));

    assert.match(erros['composicao.1.nome'], /não pode ser incluso e opcional/);
    assert.equal(erros['composicao.0.nome'], undefined);
  });

  it('componente sem nome e quantidade inválida', () => {
    const erros = validarItem(valido({ composicao: [{ ...componenteVazio(), quantidade: '0' }] }));

    assert.ok(erros['composicao.0.nome']);
    assert.ok(erros['composicao.0.quantidade']);
  });

  it('limite de 30 componentes', () => {
    const trinta = Array.from({ length: 30 }, (_, i) => ({ ...componenteVazio(), nome: `C${i}` }));

    assert.deepEqual(validarItem(valido({ composicao: trinta })), {});

    assert.match(
      validarItem(valido({ composicao: [...trinta, { ...componenteVazio(), nome: 'extra' }] }))
        .composicao,
      /no máximo 30/,
    );

    assert.ok(
      validarItem(valido({ composicao: [...trinta, componenteVazio()] }), {
        componentesPorItem: 31,
      })['composicao.30.nome'],
    );
  });

  it('prazo: valor e unidade andam juntos e o texto é obrigatório', () => {
    assert.ok(validarItem(valido({ prazoValor: '3' })).prazoTexto);
    assert.ok(validarItem(valido({ prazoTexto: 'logo', prazoValor: '3' })).prazoUnidade);
    assert.ok(validarItem(valido({ prazoTexto: 'logo', prazoUnidade: 'dias' })).prazoValor);

    assert.ok(
      validarItem(valido({ prazoTexto: 'logo', prazoValor: '10000', prazoUnidade: 'dias' }))
        .prazoValor,
    );

    assert.deepEqual(validarItem(valido({ prazoTexto: 'logo' })), {});
  });

  it('ordem de 0 a 9999 e textos nos tamanhos máximos', () => {
    assert.ok(validarItem(valido({ ordem: '10000' })).ordem);
    assert.ok(validarItem(valido({ ordem: '-1' })).ordem);
    assert.ok(validarItem(valido({ descricaoCurta: 'x'.repeat(201) })).descricaoCurta);
  });

  it('o corpo leva preço em centavos, datas ISO e componentes limpos', () => {
    const op = {
      ...componenteVazio(),
      nome: ' Hidratação ',
      inclusao: 'opcional',
      preco: '20,00',
      quantidade: '2',
    };
    const inc = { ...componenteVazio(), nome: 'Lavagem', preco: '9,99' };
    const corpo = corpoDoItem(
      valido({
        tipo: 'servico',
        preco: '50,00',
        aPartirDe: true,
        precoEspecial: '40,00',
        especialInicio: '2026-12-01',
        composicao: [op, inc],
        prazoTexto: 'até 1 hora',
        prazoValor: '1',
        prazoUnidade: 'horas',
        ativo: false,
        ordem: '7',
      }),
    );

    assert.deepEqual(corpo.preco, { centavos: 5000, aPartirDe: true });
    assert.equal(corpo.precoEspecial.centavos, 4000);
    assert.equal(corpo.precoEspecial.fim, null);
    assert.equal(isoParaData(corpo.precoEspecial.inicio), '2026-12-01');

    assert.deepEqual(corpo.composicao, [
      { nome: 'Hidratação', inclusao: 'opcional', precoAdicionalCentavos: 2000, quantidade: 2 },
      { nome: 'Lavagem', inclusao: 'incluso', precoAdicionalCentavos: null, quantidade: null },
    ]);

    assert.deepEqual(corpo.prazo, { texto: 'até 1 hora', valor: 1, unidade: 'horas' });
    assert.equal(corpo.ativo, false);
    assert.equal(corpo.ordem, 7);
  });

  it('valoresIniciais de um item do back reconstrói o formulário', () => {
    const v = valoresIniciais({
      nome: 'Kit',
      tipo: 'produto',
      preco: { centavos: 120000, aPartirDe: false },
      precoEspecial: { centavos: 99900, inicio: null, fim: null },
      composicao: [
        { nome: 'A', inclusao: 'opcional', precoAdicionalCentavos: 5000, quantidade: 3 },
      ],
      prazo: { texto: 'rápido', valor: 2, unidade: 'dias' },
      ordem: 4,
    });

    assert.equal(v.preco, '1.200,00');
    assert.equal(v.precoEspecial, '999,00');
    assert.equal(v.composicao[0].preco, '50,00');
    assert.equal(v.composicao[0].quantidade, '3');
    assert.equal(v.prazoValor, '2');
    assert.equal(v.ordem, '4');
  });
});

describe('exibição', () => {
  it('preço', () => {
    assert.equal(textoDoPreco({ preco: null }), 'Sob consulta');
    assert.equal(textoDoPreco({ preco: { centavos: 5000, aPartirDe: false } }), 'R$ 50,00');

    assert.equal(
      textoDoPreco({ preco: { centavos: 5000, aPartirDe: true }, unidade: 'hora' }),
      'a partir de R$ 50,00 / hora',
    );
  });

  it('linha-resumo da composição', () => {
    assert.equal(resumoDaComposicao([]), '');

    assert.equal(
      resumoDaComposicao([
        { nome: 'A', inclusao: 'incluso', precoAdicionalCentavos: null, quantidade: null },
        { nome: 'B', inclusao: 'incluso', precoAdicionalCentavos: null, quantidade: 2 },
        { nome: 'C', inclusao: 'opcional', precoAdicionalCentavos: 5000, quantidade: null },
        { nome: 'D', inclusao: 'nao_incluso', precoAdicionalCentavos: null, quantidade: null },
      ]),
      'inclui: A, 2x B; opcional: C (+R$ 50,00); não inclui: D',
    );
  });

  it('prazo e contador', () => {
    assert.equal(textoDoPrazo(null), '');
    assert.equal(textoDoPrazo({ texto: 'logo', valor: null, unidade: null }), 'logo');

    assert.equal(
      textoDoPrazo({ texto: 'até 5 dias', valor: 5, unidade: 'dias' }),
      'até 5 dias (5 dias)',
    );

    assert.equal(textoDoPrazo({ texto: 'rápido', valor: 1, unidade: 'horas' }), 'rápido (1 hora)');
    assert.equal(contadorDeItens(12), '12 de 500 itens');
    assert.equal(contadorDeItens(1, { itensPorEmpresa: 10 }), '1 de 10 itens');
    assert.equal(catalogoCheio(500), true);
    assert.equal(catalogoCheio(499), false);
  });
});

describe('filtrarItens', () => {
  const itens = [
    {
      nome: 'Corte',
      tipo: 'servico',
      codigo: 'C1',
      categoria: 'Cabelo',
      ativo: true,
      arquivado: false,
    },
    {
      nome: 'Shampoo',
      tipo: 'produto',
      codigo: 'S1',
      categoria: 'Produtos',
      ativo: false,
      arquivado: false,
    },
    {
      nome: 'Coloração antiga',
      tipo: 'servico',
      codigo: null,
      categoria: 'Cabelo',
      ativo: false,
      arquivado: true,
    },
  ];
  const nomes = (filtros) => filtrarItens(itens, filtros).map((i) => i.nome);

  it('atuais é o padrão e esconde arquivados', () => {
    assert.deepEqual(nomes({}), ['Corte', 'Shampoo']);
  });

  it('por estado, tipo e categoria', () => {
    assert.deepEqual(nomes({ estado: 'ativos' }), ['Corte']);
    assert.deepEqual(nomes({ estado: 'inativos' }), ['Shampoo']);
    assert.deepEqual(nomes({ estado: 'arquivados' }), ['Coloração antiga']);
    assert.equal(nomes({ estado: 'todos' }).length, 3);
    assert.deepEqual(nomes({ tipo: 'produto' }), ['Shampoo']);

    assert.deepEqual(nomes({ estado: 'todos', categoria: 'Cabelo' }), [
      'Corte',
      'Coloração antiga',
    ]);
  });

  it('busca por nome, código e categoria sem acento nem maiúscula', () => {
    assert.deepEqual(nomes({ busca: 'SHAMP' }), ['Shampoo']);
    assert.deepEqual(nomes({ busca: 'c1' }), ['Corte']);
    assert.deepEqual(nomes({ busca: 'cabelo' }), ['Corte']);
    assert.deepEqual(nomes({ estado: 'todos', busca: 'coloracao' }), ['Coloração antiga']);
  });
});

describe('erros do back', () => {
  it('mapeia os campos do back para as chaves do formulário', () => {
    assert.equal(chaveDoFormulario('composicao.2.precoAdicionalCentavos'), 'composicao.2.preco');
    assert.equal(chaveDoFormulario('precoEspecial.fim'), 'especialFim');
    assert.equal(chaveDoFormulario('precoEspecial.centavos'), 'precoEspecial');
    assert.equal(chaveDoFormulario('nome'), 'nome');
  });

  it('409 de versão pede recarregar; 409 de nome e código vai no campo', () => {
    assert.equal(
      lerErroDoCatalogo({ status: 409, fields: { versao: ['Este item mudou'] } })
        .versaoDesatualizada,
      true,
    );

    const duplicado = lerErroDoCatalogo({
      status: 409,
      message: 'Conflito',
      fields: { codigo: ['Já existe um item com este código.'] },
    });

    assert.equal(duplicado.versaoDesatualizada, false);
    assert.equal(duplicado.campos.codigo, 'Já existe um item com este código.');
    assert.equal(duplicado.mensagem, '');
  });

  it('sem campos, a mensagem geral aparece', () => {
    assert.equal(lerErroDoCatalogo({ status: 500, message: 'Falhou' }).mensagem, 'Falhou');
    assert.equal(lerErroDoCatalogo(null).mensagem, '');
  });
});

describe('importação', () => {
  it('modelo tem o cabeçalho e uma linha com o mesmo número de colunas', () => {
    const [cabecalho, linha] = MODELO_DA_IMPORTACAO.split('\n');

    assert.equal(cabecalho.split(';').length, 20);
    assert.equal(linha.split(';').length, 20);
  });

  it('limpa BOM e quebras do Windows; só aceita .csv ou .txt', () => {
    assert.equal(limparTextoImportado('﻿nome\r\nA\r\n'), 'nome\nA\n');
    assert.equal(validarArquivoDeImportacao({ name: 'catalogo.CSV' }), null);
    assert.ok(validarArquivoDeImportacao({ name: 'foto.png' }));
    assert.ok(validarArquivoDeImportacao(null));
  });
});

describe('política de preço e mídias do item (S2-AJ02)', () => {
  const FOTO = '00000000-0000-4000-8000-0000000000f1';

  it('item antigo (sem os campos) abre com "mostrar" e sem mídias', () => {
    const v = valoresIniciais({ nome: 'Antigo', composicao: [] });

    assert.equal(v.politicaPreco, 'mostrar');
    assert.deepEqual(v.midias, []);
  });

  it('item com política e mídias volta no corpo do PUT, sem alias do item original', () => {
    const item = { nome: 'Kit', politicaPreco: 'ocultar', midias: [FOTO], composicao: [] };
    const v = valoresIniciais(item);

    assert.deepEqual(corpoDoItem({ ...valido(), ...v }).midias, [FOTO]);
    assert.equal(corpoDoItem({ ...valido(), ...v }).politicaPreco, 'ocultar');
    assert.notEqual(v.midias, item.midias);
  });

  it('mais de 5 mídias não passa na validação', () => {
    const muitas = Array.from({ length: 6 }, (_, i) => `id-${i}`);

    assert.match(validarItem(valido({ midias: muitas })).midias, /no máximo 5/);
    assert.equal(validarItem(valido({ midias: muitas.slice(0, 5) })).midias, undefined);
  });
});
