/**
 * @file Testes do orçamento (S2-D02): prévia igual à do back, percentual, validação, teto, ações
 * por situação e mapeamento dos erros.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  acoesDoOrcamento,
  avisoDeValidade,
  calcularPrevia,
  corpoDoOrcamento,
  descontoEfetivoPercentual,
  formatarCentavos,
  formularioDoOrcamento,
  formularioVazio,
  interpretarErro,
  itensAcimaDoTeto,
  linhaAvulsa,
  linhaDoCatalogo,
  percentualDeTexto,
  previaDoFormulario,
  situacaoDoOrcamento,
  textoDePercentual,
  textoDoAvisoDeTeto,
  validarFormulario,
} from './orcamento.js';

const semEspaco = (texto) => texto.replace(/\s/g, ' ');

test('formata centavos inteiros em reais', () => {
  assert.equal(semEspaco(formatarCentavos(123456)), 'R$ 1.234,56');
  assert.equal(semEspaco(formatarCentavos(5)), 'R$ 0,05');
});

test('percentual: vírgula ou ponto, até 2 casas, de 0 a 100', () => {
  assert.deepEqual(percentualDeTexto('10,5'), { valor: 10.5 });
  assert.deepEqual(percentualDeTexto('10.25'), { valor: 10.25 });
  assert.deepEqual(percentualDeTexto(' 100 '), { valor: 100 });
  assert.deepEqual(percentualDeTexto(''), { valor: 0 });
  assert.deepEqual(percentualDeTexto('5%'), { valor: 5 });

  for (const ruim of ['10,555', '100,01', '101', '-1', 'abc', '1,2,3']) {
    assert.deepEqual(percentualDeTexto(ruim), { erro: true }, ruim);
  }

  assert.equal(textoDePercentual(10.5), '10,5');
  assert.equal(textoDePercentual(0), '');
});

test('prévia: desconto sempre arredondado para baixo, em centavos inteiros', () => {
  // 3 × 3,33 = 9,99; 10,25% de 999 = 102,39 → 102.
  const previa = calcularPrevia(
    [{ quantidade: 3, precoUnitarioCentavos: 333, descontoPercentual: 10.25 }],
    0,
  );

  assert.equal(previa.itens[0].brutoCentavos, 999);
  assert.equal(previa.itens[0].descontoCentavos, 102);
  assert.equal(previa.totalCentavos, 897);
});

test('prévia: desconto geral incide sobre a soma já com os descontos dos itens', () => {
  const previa = calcularPrevia(
    [
      { quantidade: 2, precoUnitarioCentavos: 15000, descontoPercentual: 10 },
      { quantidade: 1, precoUnitarioCentavos: 5001, descontoPercentual: 0 },
    ],
    5.5,
  );

  assert.equal(previa.subtotalCentavos, 35001);
  assert.equal(previa.descontoItensCentavos, 3000);
  // soma 32001; 5,5% = 1760,055 → 1760.
  assert.equal(previa.descontoGeralCentavos, 1760);
  assert.equal(previa.descontoCentavos, 4760);
  assert.equal(previa.totalCentavos, 30241);
});

test('prévia: valores enormes não perdem precisão', () => {
  const previa = calcularPrevia(
    [{ quantidade: 9999, precoUnitarioCentavos: 2147483647, descontoPercentual: 33.33 }],
    0,
  );

  const bruto = 9999n * 2147483647n;

  assert.equal(BigInt(previa.itens[0].descontoCentavos), (bruto * 3333n) / 10000n);
});

test('o formulário vazio ou inválido não quebra a prévia', () => {
  const form = formularioVazio('2026-12-31');

  form.itens.push({ ...linhaAvulsa(), quantidade: 'x', preco: 'y', desconto: 'z' });
  assert.equal(previaDoFormulario(form).totalCentavos, 0);
});

test('teto: item e geral combinados, com o teto do produto e sem teto', () => {
  const teto = {
    definido: true,
    percentualMaximo: 10,
    porProduto: [{ produtoId: 'c1', percentualMaximo: 20 }],
  };
  const form = formularioVazio('2026-12-31');

  form.itens.push(
    { ...linhaAvulsa(), nome: 'A', preco: '10,00', desconto: '10' },
    { ...linhaAvulsa(), nome: 'B', preco: '10,00', desconto: '10,01' },
    { ...linhaAvulsa(), nome: 'C', preco: '10,00', catalogoItemId: 'c1', desconto: '20' },
    { ...linhaAvulsa(), nome: 'D', preco: '10,00', catalogoItemId: 'c1', desconto: '20,5' },
  );

  assert.deepEqual(
    itensAcimaDoTeto(form, teto).map((item) => item.indice),
    [1, 3],
  );

  // O geral soma ao desconto do item: 10% + 5% = 14,5% efetivo > 10%.
  form.descontoGeral = '5';
  assert.equal(descontoEfetivoPercentual(10, 5), 14.5);

  assert.deepEqual(
    itensAcimaDoTeto(form, teto).map((item) => item.indice),
    [0, 1, 2, 3],
  );
});

test('sem teto definido, qualquer desconto maior que zero passa', () => {
  const semTeto = { definido: false, percentualMaximo: null, porProduto: [] };
  const form = formularioVazio('2026-12-31');

  form.itens.push({ ...linhaAvulsa(), nome: 'A', preco: '10,00' });
  assert.deepEqual(itensAcimaDoTeto(form, semTeto), []);

  form.itens[0].desconto = '0,01';

  const acima = itensAcimaDoTeto(form, semTeto);

  assert.equal(acima.length, 1);
  assert.equal(acima[0].tetoPercentual, null);
  assert.match(textoDoAvisoDeTeto(acima, semTeto, ['A']), /Não há teto de desconto definido/);
  assert.match(textoDoAvisoDeTeto(acima, semTeto, ['A']), /O que o bot pode fazer/);
});

test('aviso de teto mostra o teto e os itens', () => {
  const teto = { definido: true, percentualMaximo: 10, porProduto: [] };
  const form = formularioVazio('2026-12-31');

  form.itens.push({ ...linhaAvulsa(), nome: 'Plano', preco: '10,00', desconto: '15' });

  const texto = textoDoAvisoDeTeto(itensAcimaDoTeto(form, teto), teto, ['Plano']);

  assert.match(texto, /teto de 10%/);
  assert.match(texto, /Plano/);
  assert.equal(textoDoAvisoDeTeto([], teto), null);
});

test('validação do formulário', () => {
  const hoje = '2026-12-12';
  const vazio = validarFormulario(formularioVazio('2026-12-20'), { hoje });

  assert.equal(vazio.valido, false);
  assert.match(vazio.erros.geral, /ao menos um item/);

  const form = formularioVazio('2026-12-11');

  form.itens.push(
    { ...linhaAvulsa(), nome: '', quantidade: '0', preco: '', desconto: '101' },
    { ...linhaAvulsa(), nome: 'B', quantidade: '10000', preco: '-1' },
    { ...linhaAvulsa(), nome: 'C', quantidade: '1,5', preco: '1,00' },
  );

  form.descontoGeral = 'x';
  form.observacoes = 'a'.repeat(501);

  const { valido, erros } = validarFormulario(form, { hoje });

  assert.equal(valido, false);
  assert.deepEqual(Object.keys(erros.itens[0]).sort(), ['desconto', 'nome', 'preco', 'quantidade']);
  assert.ok(erros.itens[1].quantidade);
  assert.ok(erros.itens[1].preco);
  assert.ok(erros.itens[2].quantidade);
  assert.ok(erros.descontoGeral);
  assert.match(erros.validade, /anterior a hoje/);
  assert.match(erros.observacoes, /500/);
});

test('validade: hoje vale; passar de 365 dias não', () => {
  const form = formularioVazio('2026-12-12');

  form.itens.push({ ...linhaAvulsa(), nome: 'A', preco: '1,00' });
  assert.equal(validarFormulario(form, { hoje: '2026-12-12' }).valido, true);

  form.validade = '2027-12-13';
  assert.match(validarFormulario(form, { hoje: '2026-12-12' }).erros.validade, /365 dias/);

  form.validade = '2027-12-12';
  assert.equal(validarFormulario(form, { hoje: '2026-12-12' }).valido, true);
});

test('item do catálogo não aceita preço abaixo do catálogo', () => {
  const form = formularioVazio('2026-12-20');

  form.itens.push(
    linhaDoCatalogo({ id: 'c1', nome: 'Plano', preco: { centavos: 15000, aPartirDe: false } }),
  );

  assert.equal(form.itens[0].preco, '150,00');
  assert.equal(validarFormulario(form, { hoje: '2026-12-12' }).valido, true);

  form.itens[0].preco = '149,99';
  assert.match(validarFormulario(form, { hoje: '2026-12-12' }).erros.itens[0].preco, /catálogo/);

  const sobConsulta = linhaDoCatalogo({ id: 'c2', nome: 'Projeto', preco: null });

  assert.equal(sobConsulta.preco, '');
  assert.equal(sobConsulta.precoMinimoCentavos, null);
});

test('corpo do POST/PUT: centavos inteiros, percentuais numéricos e exceção só quando pedida', () => {
  const form = formularioVazio('2026-12-20');

  form.itens.push(
    {
      ...linhaDoCatalogo({ id: 'c1', nome: 'Plano', preco: { centavos: 15000 } }),
      quantidade: '2',
    },
    { ...linhaAvulsa(), nome: ' Frete ', preco: '12,5', desconto: '10,5' },
  );

  form.descontoGeral = '5';
  form.observacoes = '  ';

  assert.deepEqual(corpoDoOrcamento(form), {
    itens: [
      {
        catalogoItemId: 'c1',
        nome: 'Plano',
        quantidade: 2,
        precoUnitarioCentavos: 15000,
        descontoPercentual: 0,
      },
      { nome: 'Frete', quantidade: 1, precoUnitarioCentavos: 1250, descontoPercentual: 10.5 },
    ],
    descontoGeralPercentual: 5,
    validade: '2026-12-20',
    observacoes: null,
  });

  const completo = corpoDoOrcamento(form, { versao: 3, excederTeto: true });

  assert.equal(completo.versao, 3);
  assert.equal(completo.excederTeto, true);
});

test('o formulário de edição parte do que está salvo', () => {
  const orcamento = {
    validade: '2026-12-30',
    observacoes: 'Entrega em 10 dias',
    descontoGeralPercentual: 2.5,
    itens: [
      {
        catalogoItemId: 'c1',
        nome: 'Plano',
        quantidade: 3,
        precoUnitarioCentavos: 15000,
        descontoPercentual: 10,
      },
    ],
  };
  const form = formularioDoOrcamento(orcamento, [
    { id: 'c1', nome: 'Plano', preco: { centavos: 14000, aPartirDe: false } },
  ]);

  assert.equal(form.descontoGeral, '2,5');
  assert.equal(form.itens[0].preco, '150,00');
  assert.equal(form.itens[0].desconto, '10');
  assert.equal(form.itens[0].precoMinimoCentavos, 14000);
  assert.equal(form.observacoes, 'Entrega em 10 dias');
});

test('situações: rótulo e tom; ações por situação', () => {
  assert.equal(situacaoDoOrcamento('aceito').rotulo, 'Aceito');
  assert.equal(situacaoDoOrcamento('expirado').variante, 'warning');

  assert.deepEqual(acoesDoOrcamento({ situacaoGravada: 'rascunho', expirado: false }), {
    editar: true,
    enviar: true,
    excluir: true,
    aceitar: false,
    recusar: false,
    novaVersao: true,
  });

  const rascunhoExpirado = acoesDoOrcamento({ situacaoGravada: 'rascunho', expirado: true });

  assert.equal(rascunhoExpirado.editar, true);
  assert.equal(rascunhoExpirado.enviar, false);

  const enviado = acoesDoOrcamento({ situacaoGravada: 'enviado', expirado: false });

  assert.equal(enviado.aceitar, true);
  assert.equal(enviado.recusar, true);
  assert.equal(enviado.editar, false);

  const enviadoExpirado = acoesDoOrcamento({ situacaoGravada: 'enviado', expirado: true });

  assert.equal(enviadoExpirado.aceitar, false);
  assert.equal(enviadoExpirado.recusar, true);
  assert.equal(enviadoExpirado.novaVersao, true);

  const aceito = acoesDoOrcamento({ situacaoGravada: 'aceito', expirado: false });

  assert.equal(aceito.recusar, false);
  assert.equal(aceito.novaVersao, true);
});

test('aviso de validade: vence hoje e expirado', () => {
  const base = { situacao: 'enviado', situacaoGravada: 'enviado', expirado: false };

  assert.equal(avisoDeValidade({ ...base, validade: '2026-12-12' }, '2026-12-12'), 'vence hoje');
  assert.equal(avisoDeValidade({ ...base, validade: '2026-12-20' }, '2026-12-12'), null);

  assert.equal(
    avisoDeValidade(
      { ...base, situacao: 'expirado', expirado: true, validade: '2026-12-01' },
      '2026-12-12',
    ),
    'expirado',
  );

  assert.equal(
    avisoDeValidade(
      { situacao: 'aceito', situacaoGravada: 'aceito', expirado: false, validade: '2026-12-12' },
      '2026-12-12',
    ),
    null,
  );
});

test('erro de teto: mensagem do back, itens e se o dono pode exceder', () => {
  const erro = interpretarErro({
    status: 400,
    message: 'O desconto passa do teto de 10% definido pelo dono.',
    fields: { 'itens.1.descontoPercentual': ['Acima do teto'], descontoGeralPercentual: ['Acima'] },
    details: {
      motivo: 'desconto_acima_do_teto',
      semTeto: false,
      tetoPercentual: 10,
      itens: [{ indice: 1, tetoPercentual: 10, descontoEfetivoPercentual: 15 }],
      podeExceder: true,
    },
  });

  assert.equal(erro.acimaDoTeto, true);
  assert.equal(erro.podeExceder, true);
  assert.equal(erro.mensagem, 'O desconto passa do teto de 10% definido pelo dono.');
  assert.equal(erro.tetoPercentual, 10);
  assert.deepEqual(erro.itens, { 1: { desconto: 'Acima do teto' } });
  assert.equal(erro.campos.descontoGeral, 'Acima');
});

test('erros de campo viram mensagens por linha', () => {
  const erro = interpretarErro({
    status: 400,
    message: 'Dados inválidos',
    fields: {
      validade: ['Data inválida'],
      'itens.2.nome': ['Nome obrigatório'],
      'itens.2.precoUnitarioCentavos': ['Menor que o catálogo'],
    },
  });

  assert.equal(erro.acimaDoTeto, false);
  assert.equal(erro.campos.validade, 'Data inválida');
  assert.deepEqual(erro.itens[2], { nome: 'Nome obrigatório', preco: 'Menor que o catálogo' });
});

test('conflito de versão e outros motivos', () => {
  const conflito = interpretarErro({
    status: 409,
    message: 'x',
    details: { motivo: 'versao_desatualizada', atual: { id: 'o1', versao: 4 } },
  });

  assert.equal(conflito.conflito, true);
  assert.match(conflito.mensagem, /alterado por outra pessoa/);
  assert.equal(conflito.atual.versao, 4);

  assert.equal(
    interpretarErro({ status: 409, details: { motivo: 'orcamento_expirado' } }).conflito,
    false,
  );

  assert.match(
    interpretarErro({ status: 409, details: { motivo: 'orcamento_expirado' } }).mensagem,
    /validade/,
  );

  assert.equal(interpretarErro({ status: 500, message: 'Falhou' }).mensagem, 'Falhou');
  assert.ok(interpretarErro(null).mensagem);
});
