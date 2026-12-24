import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  acaoAoDesativar,
  corpoDaEdicao,
  corpoDaEtapaNova,
  corpoDoMoverNegocios,
  corpoDoRenomear,
  destinosDoMover,
  edicaoMudou,
  ehEtapaFinal,
  ordemAposMover,
  ordemComEtapaNova,
  podeConcluirDesativacao,
  podeDesativarEtapa,
  resumoDoMover,
  separarZonas,
  textosDeUso,
  validarEtapa,
  valoresDaEtapa,
} from './etapas-funil.js';

const etapa = (id, category = 'aberto', extra = {}) => ({
  id,
  key: id,
  label: id.toUpperCase(),
  color: null,
  category,
  ativo: true,
  usos: 0,
  position: 0,
  ...extra,
});

const STATUS = [etapa('a'), etapa('b'), etapa('c'), etapa('g', 'ganho'), etapa('p', 'perdido')];

test('separa a zona móvel da zona final fixa', () => {
  const { moveis, finais } = separarZonas([etapa('g', 'ganho'), etapa('a'), etapa('p', 'perdido')]);

  assert.deepEqual(
    moveis.map((e) => e.id),
    ['a'],
  );

  assert.deepEqual(
    finais.map((e) => e.id),
    ['g', 'p'],
  );

  assert.equal(ehEtapaFinal(etapa('g', 'ganho')), true);
  assert.equal(ehEtapaFinal(etapa('a')), false);
});

test('mover manda todos os ids, com ganho e perdido sempre no fim', () => {
  assert.deepEqual(ordemAposMover(STATUS, 0, 2), ['b', 'c', 'a', 'g', 'p']);
  assert.equal(ordemAposMover(STATUS, 1, 1), null);
  assert.equal(ordemAposMover(STATUS, 0, 3), null);
  assert.equal(ordemAposMover(STATUS, -1, 0), null);
});

test('etapa nova entra depois do índice e nunca depois de ganho ou perdido', () => {
  assert.deepEqual(ordemComEtapaNova(STATUS, 'n', 0), ['a', 'n', 'b', 'c', 'g', 'p']);
  assert.deepEqual(ordemComEtapaNova(STATUS, 'n', -1), ['n', 'a', 'b', 'c', 'g', 'p']);
  assert.deepEqual(ordemComEtapaNova(STATUS, 'n', 2), ['a', 'b', 'c', 'n', 'g', 'p']);
  assert.deepEqual(ordemComEtapaNova(STATUS, 'n', 99), ['a', 'b', 'c', 'n', 'g', 'p']);
});

test('valores: ganho mostra 100 e perdido 0; dias vêm de staleDays', () => {
  assert.deepEqual(valoresDaEtapa(null), {
    label: '',
    color: '',
    probabilidade: '',
    dias: '',
    textoPublico: '',
  });

  assert.equal(
    valoresDaEtapa(etapa('g', 'ganho', { probabilidadePadrao: 80 })).probabilidade,
    '100',
  );

  assert.equal(valoresDaEtapa(etapa('p', 'perdido')).probabilidade, '0');
  assert.equal(valoresDaEtapa(etapa('a', 'aberto', { staleDays: 7 })).dias, '7');
});

test('validar: nome, cor, probabilidade 0 a 100 e dias 1 a 365', () => {
  const ok = { label: 'Nova', color: '', probabilidade: '', dias: '' };

  assert.deepEqual(validarEtapa(ok, { comDias: true }), {});
  assert.ok(validarEtapa({ ...ok, label: '  ' }).label);
  assert.ok(validarEtapa({ ...ok, color: 'azul' }).color);
  assert.ok(validarEtapa({ ...ok, probabilidade: '101' }).probabilidadePadrao);
  assert.ok(validarEtapa({ ...ok, probabilidade: '-1' }).probabilidadePadrao);
  assert.ok(validarEtapa({ ...ok, probabilidade: '1.5' }).probabilidadePadrao);
  assert.equal(validarEtapa({ ...ok, probabilidade: '0' }).probabilidadePadrao, undefined);
  assert.equal(validarEtapa({ ...ok, probabilidade: '100' }).probabilidadePadrao, undefined);
  assert.ok(validarEtapa({ ...ok, dias: '0' }, { comDias: true }).staleDays);
  assert.ok(validarEtapa({ ...ok, dias: '366' }, { comDias: true }).staleDays);
  assert.ok(validarEtapa({ ...ok, dias: '2,5' }, { comDias: true }).staleDays);
  assert.equal(validarEtapa({ ...ok, dias: '365' }, { comDias: true }).staleDays, undefined);
  assert.equal(validarEtapa({ ...ok, dias: '999' }).staleDays, undefined);
});

test('editando, a probabilidade da etapa aberta não pode ficar vazia', () => {
  const valores = { label: 'A', color: '', probabilidade: '', dias: '' };

  assert.ok(validarEtapa(valores, { etapa: etapa('a') }).probabilidadePadrao);
});

test('ganho e perdido ignoram probabilidade e dias no validar e no corpo', () => {
  const ganho = etapa('g', 'ganho', { probabilidadePadrao: 100 });
  const valores = { label: 'Fechado', color: '', probabilidade: '55', dias: '9' };

  assert.deepEqual(validarEtapa(valores, { etapa: ganho, comDias: true }), {});
  assert.deepEqual(corpoDaEdicao(valores, ganho, { comDias: true }), { label: 'Fechado' });
});

test('corpo da etapa nova: aberta, sem campos vazios', () => {
  assert.deepEqual(
    corpoDaEtapaNova({ label: ' Proposta ', color: '', probabilidade: '', dias: '' }),
    {
      label: 'Proposta',
      category: 'aberto',
    },
  );

  assert.deepEqual(
    corpoDaEtapaNova(
      { label: 'X', color: '#AABBCC', probabilidade: '40', dias: '10' },
      { comDias: true },
    ),
    { label: 'X', category: 'aberto', color: '#aabbcc', probabilidadePadrao: 40, staleDays: 10 },
  );

  assert.equal(
    'staleDays' in corpoDaEtapaNova({ label: 'X', color: '', probabilidade: '', dias: '10' }),
    false,
  );
});

test('corpo da edição: só o que mudou; dias vazios desligam com null', () => {
  const a = etapa('a', 'aberto', { probabilidadePadrao: 30, staleDays: 7, color: '#112233' });
  const igual = { label: 'A', color: '#112233', probabilidade: '30', dias: '7' };

  assert.equal(corpoDaEdicao(igual, a, { comDias: true }), null);

  assert.deepEqual(corpoDaEdicao({ ...igual, probabilidade: '45' }, a, { comDias: true }), {
    probabilidadePadrao: 45,
  });

  assert.deepEqual(corpoDaEdicao({ ...igual, dias: '' }, a, { comDias: true }), {
    staleDays: null,
  });

  assert.deepEqual(corpoDaEdicao({ ...igual, color: '' }, a, { comDias: true }), { color: null });
  assert.equal(corpoDaEdicao({ ...igual, dias: '' }, a), null);
});

test('texto para o cliente: só em etapa aberta, aparado; apagado vai como null', () => {
  const a = etapa('a', 'aberto', { probabilidadePadrao: 30, textoPublico: 'Em produção.' });
  const igual = valoresDaEtapa(a);

  assert.equal(corpoDaEdicao(igual, a), null);

  assert.deepEqual(corpoDaEdicao({ ...igual, textoPublico: '  Saiu para entrega. ' }, a), {
    textoPublico: 'Saiu para entrega.',
  });

  assert.deepEqual(corpoDaEdicao({ ...igual, textoPublico: '   ' }, a), { textoPublico: null });

  const ganho = etapa('g', 'ganho', { probabilidadePadrao: 100 });

  assert.equal(corpoDaEdicao({ ...valoresDaEtapa(ganho), textoPublico: 'x' }, ganho), null);
});

test('renomear em linha ignora vazio e igual', () => {
  assert.deepEqual(corpoDoRenomear(' Novo nome ', etapa('a')), { label: 'Novo nome' });
  assert.equal(corpoDoRenomear('A', etapa('a')), null);
  assert.equal(corpoDoRenomear('   ', etapa('a')), null);
});

test('desativar: final nunca; em uso passa pelo diálogo; sem uso desativa direto', () => {
  assert.equal(podeDesativarEtapa(etapa('g', 'ganho')), false);
  assert.equal(podeDesativarEtapa(etapa('a')), true);
  assert.equal(acaoAoDesativar(etapa('a', 'aberto', { usos: 3 })), 'mover');
  assert.equal(acaoAoDesativar(etapa('a')), 'desativar');
  assert.equal(podeConcluirDesativacao(etapa('a', 'aberto', { usos: 1 })), false);
  assert.equal(podeConcluirDesativacao(etapa('a')), true);
});

test('texto de uso traz o número e o aviso dos arquivados só quando há', () => {
  const textos = textosDeUso(etapa('a', 'aberto', { usos: 12, usosForaDoQuadro: 1 }));

  assert.match(textos.usos, /12 negócios/);
  assert.match(textos.foraDoQuadro, /1 negócio arquivado ou na lixeira ainda depende/);
  assert.equal(textosDeUso(etapa('a', 'aberto', { usos: 1 })).foraDoQuadro, null);
  assert.match(textosDeUso(etapa('a', 'aberto', { usos: 1 })).usos, /1 negócio /);
  assert.match(textosDeUso(etapa('a')).usos, /Já dá para desativar/);
});

test('destinos: ativas do mesmo funil, menos a origem', () => {
  const status = [
    etapa('a'),
    etapa('b', 'aberto', { ativo: false }),
    etapa('c'),
    etapa('p', 'perdido'),
  ];

  assert.deepEqual(
    destinosDoMover(status, 'a').map((d) => d.valor),
    ['c', 'p'],
  );
});

test('corpo do mover: destino obrigatório; perdido exige o motivo', () => {
  const aberto = { category: 'aberto' };
  const perdido = { category: 'perdido' };

  assert.ok('erro' in corpoDoMoverNegocios({ destinoId: '' }, undefined));

  assert.deepEqual(corpoDoMoverNegocios({ destinoId: 'c', motivoPerda: 'x' }, aberto), {
    corpo: { destinoOpcaoId: 'c' },
  });

  assert.ok('erro' in corpoDoMoverNegocios({ destinoId: 'p' }, perdido));

  assert.deepEqual(corpoDoMoverNegocios({ destinoId: 'p', motivoPerda: 'preco' }, perdido), {
    corpo: { destinoOpcaoId: 'p', campos: { motivoPerda: 'preco' } },
  });
});

test('resumo do mover: movidos, ignorados e falhas por item', () => {
  const falhas = [{ oportunidadeId: 'o1', motivo: 'Falta o motivo', codigo: 'X' }];
  const resumo = resumoDoMover({ movidos: 2, ignorados: 1, falhas });

  assert.match(resumo.movidos, /2 negócios movidos/);
  assert.match(resumo.ignorados, /1 negócio ignorado/);
  assert.deepEqual(resumo.falhas, falhas);
  assert.equal(resumoDoMover({ movidos: 1 }).ignorados, null);
  assert.match(resumoDoMover({ movidos: 0, falhas }).movidos, /Nenhum negócio/);
});

test('S2-010: salvar etapa sem mexer nos dias nunca manda staleDays (nem null)', () => {
  const funil = [
    etapa('a', 'aberto', { probabilidadePadrao: 30, staleDays: 7 }),
    etapa('b', 'aberto', { probabilidadePadrao: 40, staleDays: null }),
    etapa('c', 'aberto', { probabilidadePadrao: 50 }),
    etapa('g', 'ganho', { probabilidadePadrao: 100, staleDays: null }),
    etapa('p', 'perdido', { probabilidadePadrao: 0, staleDays: null }),
  ];

  for (const item of funil) {
    const valores = valoresDaEtapa(item);

    assert.equal(corpoDaEdicao(valores, item, { comDias: true }), null, item.id);

    const renomeada = corpoDaEdicao({ ...valores, label: 'Outro nome' }, item, { comDias: true });

    assert.deepEqual(renomeada, { label: 'Outro nome' }, item.id);
  }
});

test('rascunho da edição: conta o que se perderia, inclusive o recusado, e ignora espaço sobrando', () => {
  const a = etapa('a', 'aberto', { probabilidadePadrao: 30, staleDays: 7 });
  const iguais = valoresDaEtapa(a);
  const comDias = { comDias: true };

  assert.equal(edicaoMudou(iguais, a, comDias), false);
  assert.equal(edicaoMudou({ ...iguais, label: 'A ' }, a, comDias), false);
  assert.equal(edicaoMudou({ ...iguais, label: 'Outra' }, a, comDias), true);
  assert.equal(edicaoMudou({ ...iguais, textoPublico: 'Oi' }, a, comDias), true);
  assert.equal(edicaoMudou({ ...iguais, probabilidade: '150' }, a, comDias), true);

  // Já veio sem probabilidade: abrir a edição não cria rascunho.
  const semProbabilidade = etapa('b');

  assert.equal(edicaoMudou(valoresDaEtapa(semProbabilidade), semProbabilidade), false);
});
