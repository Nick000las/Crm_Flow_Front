import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  acoesDaPessoa,
  comMensagemDaEquipe,
  descreverConvite,
  descreverHistorico,
  descreverResultado,
  historicoPedeNomes,
  lerConvites,
  lerEdicao,
  lerFiltroDaEquipe,
  listaDesatualizada,
  opcoesComContagem,
  podeEditarEquipe,
  podeVerEquipe,
  resumoDosResultados,
} from './equipe.js';

const DONO = { id: 'u1', role: 'DONO' };
const convite = {
  enviadoEm: '2026-12-23T12:00:00.000Z',
  expiraEm: '2026-12-30T12:00:00.000Z',
  envio: 'enviado',
  convidadoPor: null,
};

test('só o DONO vê, e o suporte não mexe', () => {
  assert.equal(podeVerEquipe(DONO), true);
  assert.equal(podeVerEquipe({ role: 'OPERADOR' }), false);
  assert.equal(podeVerEquipe(null), false);
  assert.equal(podeVerEquipe({ ...DONO, impersonacao: {} }), true);
  assert.equal(podeEditarEquipe({ ...DONO, impersonacao: {} }), false);
});

test('as ações seguem a tabela do contrato', () => {
  const de = (situacao, id = 'u2', user = DONO) => acoesDaPessoa({ id, situacao }, user);

  assert.deepEqual(de('ativo'), ['editar', 'desativar']);
  assert.deepEqual(de('ativo', 'u1'), ['editar']);
  assert.deepEqual(de('convidado'), ['editar', 'reenviar', 'cancelar']);
  assert.deepEqual(de('vencido'), ['editar', 'reenviar', 'cancelar']);
  assert.deepEqual(de('desativado'), ['editar', 'reativar']);
  assert.deepEqual(de('outra'), []);
  assert.deepEqual(de('ativo', 'u2', { ...DONO, impersonacao: {} }), []);
});

test('filtro e contagem', () => {
  const ler = (query) => lerFiltroDaEquipe(new URLSearchParams(query));

  assert.deepEqual(ler('busca=ana&situacao=vencido&pagina=2'), {
    busca: 'ana',
    situacao: 'vencido',
    pagina: 2,
    tamanho: 25,
  });

  assert.equal(ler('situacao=toString').situacao, '');

  const totais = opcoesComContagem({ ativo: 3, convidado: 1, vencido: 0, desativado: 2 });

  assert.deepEqual(
    totais.map(({ total }) => total),
    [6, 3, 1, 0, 2],
  );
});

test('o convite na lista: prazo, envio e o usuário antigo sem link', () => {
  const de = (situacao, mudancas) =>
    descreverConvite({ situacao, convite: mudancas === null ? null : { ...convite, ...mudancas } });

  assert.equal(de('ativo', null), null);
  assert.equal(de('desativado', null), null);
  assert.match(de('convidado').texto, /^Enviado em 23\/12\/2026.* Vale até 30\/12\/2026/);
  assert.match(de('vencido').texto, /Venceu em 30\/12\/2026/);
  assert.match(de('convidado', { envio: 'pendente' }).texto, /em até um minuto/);
  assert.match(de('convidado', { envio: null }).texto, /^Enviado em/);
  assert.equal(de('convidado', { envio: 'falhou' }).falhou, true);
  assert.match(de('convidado', null).texto, /Reenvie o convite/);
});

test('convidar: e-mail normalizado, nome opcional, sem repetir', () => {
  const linha = (email, nome = '') => ({ email, nome, role: 'OPERADOR' });

  assert.deepEqual(lerConvites([linha(' Ana@Empresa.com ', ' Ana '), linha('b@x.com')]), {
    corpo: [
      { email: 'ana@empresa.com', nome: 'Ana', role: 'OPERADOR' },
      { email: 'b@x.com', role: 'OPERADOR' },
    ],
  });

  const { erros } = lerConvites([linha(''), linha('a@x.com'), linha('A@x.com', 'n'.repeat(121))]);

  assert.deepEqual(Object.keys(erros), ['convites.0.email', 'convites.2.email', 'convites.2.nome']);

  assert.match(erros['convites.2.email'], /já está na lista/);
});

test('editar manda só o que mudou', () => {
  const pessoa = { nome: 'Ana', role: 'OPERADOR' };

  assert.deepEqual(lerEdicao(pessoa, { nome: ' Ana ', role: 'OPERADOR' }), { corpo: {} });

  assert.deepEqual(lerEdicao(pessoa, { nome: 'Ana Souza', role: 'DONO' }), {
    corpo: { nome: 'Ana Souza', role: 'DONO' },
  });

  assert.ok(lerEdicao(pessoa, { nome: ' ', role: 'DONO' }).erros.nome);
});

test('resultado de cada e-mail e o resumo', () => {
  const de = (resultado, usuarioId = 'u9') => descreverResultado({ resultado, usuarioId });

  assert.deepEqual(de('convidado'), { texto: 'Convite enviado', deuCerto: true, acao: null });
  assert.equal(de('ja_convidado').acao, 'reenviar');
  assert.equal(de('desativado').acao, 'reativar');
  assert.equal(de('desativado', null).acao, null);
  assert.equal(de('email_indisponivel', null).deuCerto, false);
  assert.match(de('novo').texto, /novo/);

  const resumo = (...lista) => resumoDosResultados(lista.map((resultado) => ({ resultado })));

  assert.equal(resumo('convidado'), 'Convite enviado.');
  assert.equal(resumo('convidado', 'convidado'), '2 convites enviados.');
  assert.equal(resumo('convidado', 'desativado'), '1 de 2 convites enviados.');
  assert.equal(resumo('limite_diario'), 'Nenhum convite foi enviado.');
});

test('erros: o último dono sem o nome interno, e quando reler a lista', () => {
  assert.match(
    comMensagemDaEquipe({ code: 'ULTIMO_DONO', message: 'um DONO ativo' }).message,
    /pelo menos um proprietário ativo/,
  );

  assert.equal(comMensagemDaEquipe({ code: 'X', message: 'igual' }).message, 'igual');
  assert.equal(listaDesatualizada({ status: 409, code: 'RESOURCE_CONFLICT' }), true);
  assert.equal(listaDesatualizada({ status: 404 }), true);
  assert.equal(listaDesatualizada({ status: 400, fields: { paraUsuarioId: ['x'] } }), true);
  assert.equal(listaDesatualizada({ status: 429, code: 'RATE_LIMITED' }), false);
});

test('histórico: papel como texto ou de/para, sem nome e sem autor', () => {
  const de = (acao, detalhes, mudancas) =>
    descreverHistorico({
      acao,
      detalhes,
      por: { id: 'u1', nome: 'Bruno' },
      usuario: { id: 'u2', nome: 'Ana' },
      ...mudancas,
    });

  assert.deepEqual(de('usuario.convidado', { role: 'OPERADOR' }), {
    titulo: 'Convite enviado',
    pessoa: 'Ana',
    detalhe: 'Operador',
    autor: 'Bruno',
  });

  assert.equal(
    de('usuario.alterado', { role: { de: 'OPERADOR', para: 'DONO' }, nome: true }).detalhe,
    'Papel: de Operador para Proprietário · Nome alterado',
  );

  const liberado = de(
    'usuario.convite_vencido_liberado',
    {},
    { por: null, usuario: { nome: null } },
  );

  assert.equal(liberado.autor, null);
  assert.equal(liberado.pessoa, 'Pessoa que não chegou a entrar');
  assert.match(liberado.detalhe, /usado em outro lugar/);
  assert.equal(de('usuario.novo', null).titulo, 'usuario.novo');
});

test('histórico: quem assumiu, pelo id, e o registro antigo sem a chave (U2)', () => {
  const nomes = new Map([['u7', 'Bia']]);
  const de = (acao, paraUsuarioId) =>
    descreverHistorico(
      { acao, detalhes: { role: 'OPERADOR', paraUsuarioId }, por: null, usuario: { nome: 'Ana' } },
      nomes,
    );

  assert.equal(de('usuario.desativado', 'u7').detalhe, 'Operador · Quem assume: Bia');
  assert.equal(de('usuario.desativado', null).detalhe, 'Operador · Sem responsável');
  assert.equal(de('usuario.desativado', undefined).detalhe, 'Operador');
  assert.match(de('usuario.transferido', 'u8').detalhe, /outra pessoa da equipe$/);
  assert.equal(de('usuario.transferido', 'u7').titulo, 'Transferência do que ficou');
  assert.equal(historicoPedeNomes([{ detalhes: { paraUsuarioId: 'u7' } }]), true);

  assert.equal(
    historicoPedeNomes([{ detalhes: { paraUsuarioId: null } }, { detalhes: null }]),
    false,
  );
});
