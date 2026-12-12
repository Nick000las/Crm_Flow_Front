/**
 * @file Testa as regras puras das mensagens com botões ou lista da rotina (S2-A12): limites da
 * Meta, validação que ensina, edição das opções, prévia e corpo da API.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  adicionarOpcao,
  alterarOpcao,
  corpoDasInterativas,
  interativaVazia,
  LIMITES_PADRAO_DAS_INTERATIVAS,
  limitesDasInterativas,
  modeloDaPrevia,
  removerOpcao,
  temErroNaInterativa,
  trocarTipo,
  validarInterativa,
  validarInterativas,
  valoresDasInterativas,
} from './interativas.js';

const L = LIMITES_PADRAO_DAS_INTERATIVAS;
const botoes = (titulos, corpo = 'Escolha') => ({
  tipo: 'botoes',
  corpo,
  rotuloDoBotao: '',
  opcoes: titulos.map((titulo) => ({ titulo, descricao: '' })),
});
const lista = (opcoes, corpo = 'Escolha') => ({
  tipo: 'lista',
  corpo,
  rotuloDoBotao: '',
  opcoes,
});
const itens = (quantos) =>
  Array.from({ length: quantos }, (_, i) => ({ titulo: `Item ${i + 1}`, descricao: '' }));

describe('limites da Meta', () => {
  it('usam o padrão até o back responder e aceitam os vigentes', () => {
    assert.deepEqual(limitesDasInterativas(undefined), L);
    assert.equal(limitesDasInterativas({ botoes: 2 }).botoes, 2);
    assert.equal(L.botoes, 3);
    assert.equal(L.tituloDoBotao, 20);
    assert.equal(L.itens, 10);
    assert.equal(L.tituloDoItem, 24);
    assert.equal(L.descricaoDoItem, 72);
  });
});

describe('validarInterativa', () => {
  it('3 botões de 20 letras valem', () => {
    const erros = validarInterativa(botoes(['a'.repeat(20), 'b', 'c']));

    assert.equal(temErroNaInterativa(erros), false);
  });

  it('4 botões: ensina a trocar para lista', () => {
    const erros = validarInterativa(botoes(['a', 'b', 'c', 'd']));

    assert.match(erros.opcoes, /até 3 opções/);
    assert.match(erros.opcoes, /lista/);
  });

  it('botão com 21 letras: erro na opção, com o limite', () => {
    const erros = validarInterativa(botoes(['a'.repeat(21)]));

    assert.match(erros.porOpcao[0].titulo, /até 20 letras/);
  });

  it('lista: 10 itens valem, 11 não; título 24 vale, 25 não; descrição 72 vale, 73 não', () => {
    assert.equal(temErroNaInterativa(validarInterativa(lista(itens(10)))), false);
    assert.match(validarInterativa(lista(itens(11))).opcoes, /até 10 itens/);

    const limites = lista([{ titulo: 'a'.repeat(24), descricao: 'd'.repeat(72) }]);

    assert.equal(temErroNaInterativa(validarInterativa(limites)), false);

    const passou = lista([{ titulo: 'a'.repeat(25), descricao: 'd'.repeat(73) }]);
    const erros = validarInterativa(passou);

    assert.match(erros.porOpcao[0].titulo, /até 24 letras/);
    assert.match(erros.porOpcao[0].descricao, /até 72 caracteres/);
  });

  it('corpo vazio ou acima de 1024 e nome do botão da lista acima de 20', () => {
    assert.match(validarInterativa(botoes(['a'], '   ')).corpo, /Escreva o texto/);
    assert.match(validarInterativa(botoes(['a'], 'x'.repeat(1025))).corpo, /até 1024/);

    const longo = { ...lista(itens(2)), rotuloDoBotao: 'x'.repeat(21) };

    assert.match(validarInterativa(longo).rotuloDoBotao, /até 20 letras/);
  });

  it('opção vazia e opção repetida (sem diferenciar maiúsculas) são recusadas', () => {
    assert.match(validarInterativa(botoes(['', 'b'])).porOpcao[0].titulo, /Escreva o texto/);
    assert.match(validarInterativa(botoes(['Sim', 'sim'])).porOpcao[1].titulo, /diferente/);
  });

  it('sem nenhuma opção: pede ao menos uma', () => {
    assert.match(validarInterativa(botoes([])).opcoes, /pelo menos um botão/);
    assert.match(validarInterativa(lista([])).opcoes, /pelo menos um item/);
  });

  it('descrição de botão não é validada (botão não tem descrição)', () => {
    const comDescricao = {
      ...botoes(['a']),
      opcoes: [{ titulo: 'a', descricao: 'd'.repeat(200) }],
    };

    assert.equal(temErroNaInterativa(validarInterativa(comDescricao)), false);
  });
});

describe('validarInterativas (passo a passo)', () => {
  it('lista vazia vale (bloco opcional)', () => {
    assert.deepEqual(validarInterativas([]), {});
  });

  it('uma mensagem inválida leva um aviso que aponta para o bloco', () => {
    assert.match(validarInterativas([botoes([''])]).interativas, /Corrija as mensagens/);
  });

  it('mais de 5 mensagens: limite por rotina', () => {
    const seis = Array.from({ length: 6 }, () => botoes(['a']));

    assert.match(validarInterativas(seis).interativas, /até 5 mensagens/);
    assert.deepEqual(validarInterativas(seis.slice(0, 5)), {});
  });
});

describe('edição', () => {
  it('mensagem nova: botões e lista começam com 2 opções vazias', () => {
    assert.equal(interativaVazia('botoes').opcoes.length, 2);
    assert.equal(interativaVazia('lista').tipo, 'lista');
  });

  it('adicionar respeita o limite do tipo; remover tira a opção certa', () => {
    const tres = botoes(['a', 'b', 'c']);

    assert.equal(adicionarOpcao(tres).opcoes.length, 3);
    assert.equal(adicionarOpcao(botoes(['a'])).opcoes.length, 2);
    assert.equal(adicionarOpcao(lista(itens(9))).opcoes.length, 10);
    assert.equal(adicionarOpcao(lista(itens(10))).opcoes.length, 10);

    assert.deepEqual(
      removerOpcao(tres, 1).opcoes.map((o) => o.titulo),
      ['a', 'c'],
    );
  });

  it('alterarOpcao muda só a opção pedida, sem mutar o original', () => {
    const original = botoes(['a', 'b']);
    const novo = alterarOpcao(original, 1, 'titulo', 'z');

    assert.deepEqual(
      novo.opcoes.map((o) => o.titulo),
      ['a', 'z'],
    );

    assert.deepEqual(
      original.opcoes.map((o) => o.titulo),
      ['a', 'b'],
    );
  });

  it('de lista para botões: fica com as 3 primeiras e sem descrição; de botões para lista, mantém', () => {
    const grande = lista(itens(5).map((o) => ({ ...o, descricao: 'x' })));
    const virou = trocarTipo({ ...grande, rotuloDoBotao: 'Ver' }, 'botoes');

    assert.equal(virou.opcoes.length, 3);
    assert.equal(virou.opcoes[0].descricao, '');
    assert.equal(virou.rotuloDoBotao, '');
    assert.equal(trocarTipo(botoes(['a', 'b']), 'lista').opcoes.length, 2);
    assert.equal(trocarTipo(grande, 'lista'), grande);
  });
});

describe('corpo da API e prévia', () => {
  it('botões não levam descrição nem nome de botão; lista leva os dois quando escritos', () => {
    const corpo = corpoDasInterativas([
      { ...botoes(['  Sim  ']), rotuloDoBotao: 'ignorado', corpo: '  Quer?  ' },
      {
        ...lista([
          { titulo: 'Preço', descricao: ' Valores ' },
          { titulo: 'Prazo', descricao: '' },
        ]),
        rotuloDoBotao: ' Ver assuntos ',
      },
    ]);

    assert.deepEqual(corpo[0], { tipo: 'botoes', corpo: 'Quer?', opcoes: [{ titulo: 'Sim' }] });

    assert.deepEqual(corpo[1], {
      tipo: 'lista',
      corpo: 'Escolha',
      rotuloDoBotao: 'Ver assuntos',
      opcoes: [{ titulo: 'Preço', descricao: 'Valores' }, { titulo: 'Prazo' }],
    });
  });

  it('valoresDasInterativas lê o que o back devolve e ignora lixo', () => {
    assert.deepEqual(valoresDasInterativas(undefined), []);
    assert.deepEqual(valoresDasInterativas('x'), []);

    const [lida] = valoresDasInterativas([
      {
        id: 'I1',
        tipo: 'lista',
        corpo: 'Escolha',
        rotuloDoBotao: null,
        opcoes: [{ titulo: 'A', descricao: null }],
      },
    ]);

    assert.deepEqual(lida, {
      tipo: 'lista',
      corpo: 'Escolha',
      rotuloDoBotao: '',
      opcoes: [{ titulo: 'A', descricao: '' }],
    });
  });

  it('a prévia usa "Ver opções" sem nome de botão e esconde descrição de botões', () => {
    const lis = modeloDaPrevia(lista([{ titulo: 'A', descricao: 'desc' }]));

    assert.equal(lis.rotuloDoBotao, 'Ver opções');
    assert.equal(lis.opcoes[0].descricao, 'desc');

    assert.equal(
      modeloDaPrevia({ ...botoes(['A']), opcoes: [{ titulo: 'A', descricao: 'desc' }] }).opcoes[0]
        .descricao,
      '',
    );
  });
});
