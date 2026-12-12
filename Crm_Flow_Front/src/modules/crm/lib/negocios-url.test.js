import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  destinoDaRotaAntiga,
  escreverNegocios,
  FILTROS_DA_LISTA_VAZIOS,
  lerFechados,
  lerFiltrosDaLista,
  lerFunil,
  lerVisao,
  paramsAoTrocarDeFunil,
  searchDaVisao,
  VISOES,
} from './negocios-url.js';

const params = (texto) => new URLSearchParams(texto);

test('sem parâmetro, abre o quadro do funil principal', () => {
  assert.equal(lerVisao(params('')), VISOES.QUADRO);
  assert.equal(lerFunil(params('')), null);
  assert.deepEqual(lerFiltrosDaLista(params('')), FILTROS_DA_LISTA_VAZIOS);
});

test('a visão e o funil vêm da URL; valor editado à mão cai no padrão', () => {
  assert.equal(lerVisao(params('visao=lista')), VISOES.LISTA);
  assert.equal(lerVisao(params('visao=quadro')), VISOES.QUADRO);
  assert.equal(lerVisao(params('visao=tabela')), VISOES.QUADRO);
  assert.equal(lerFunil(params('pipeline=p1')), 'p1');
  assert.equal(lerFunil(params('pipeline=%20')), null);

  assert.deepEqual(lerFiltrosDaLista(params('status=aberto&direcao=baixo&ordem=')), {
    ...FILTROS_DA_LISTA_VAZIOS,
    categoria: 'aberto',
  });

  assert.equal(lerFiltrosDaLista(params('status=cancelado')).categoria, '');
});

test('os filtros da lista são lidos juntos', () => {
  assert.deepEqual(
    lerFiltrosDaLista(params('etapa=proposta&status=ganho&responsavel=u1&ordem=valor&direcao=asc')),
    {
      etapa: 'proposta',
      categoria: 'ganho',
      responsavel: 'u1',
      faixaPontuacao: '',
      ordem: 'valor',
      direcao: 'asc',
    },
  );
});

test('a faixa de pontuação vive na URL como `faixa` e volta para a primeira página', () => {
  assert.equal(lerFiltrosDaLista(params('faixa=quente&ordem=pontuacao')).faixaPontuacao, 'quente');
  assert.equal(lerFiltrosDaLista(params('faixa=quente&ordem=pontuacao')).ordem, 'pontuacao');

  const escrito = escreverNegocios(params('pagina=3'), { faixaPontuacao: 'quente' });

  assert.equal(escrito.get('faixa'), 'quente');
  assert.equal(escrito.has('pagina'), false);
  assert.equal(escreverNegocios(escrito, { faixaPontuacao: '' }).has('faixa'), false);
});

test('trocar de visão preserva busca, filtro e funil, e deixa o link limpo no quadro', () => {
  const lista = escreverNegocios(params('pipeline=p1&q=ana&f=%5B%5D'), { visao: 'lista' });

  assert.equal(lista.get('visao'), 'lista');
  assert.equal(lista.get('pipeline'), 'p1');
  assert.equal(lista.get('q'), 'ana');
  assert.equal(lista.get('f'), '[]');

  const quadro = escreverNegocios(lista, { visao: 'quadro' });

  assert.equal(quadro.has('visao'), false);
  assert.equal(quadro.get('q'), 'ana');
  assert.equal(searchDaVisao('?pipeline=p1&q=ana', 'lista'), '?pipeline=p1&q=ana&visao=lista');
  assert.equal(searchDaVisao('?visao=lista', 'quadro'), '');
});

test('mudar filtro ou ordem volta para a primeira página; o padrão sai da URL', () => {
  const atuais = params('pipeline=p1&visao=lista&pagina=4&tamanho=25');
  const filtrada = escreverNegocios(atuais, { etapa: 'proposta' });

  assert.equal(filtrada.get('etapa'), 'proposta');
  assert.equal(filtrada.has('pagina'), false);
  assert.equal(filtrada.get('tamanho'), '25');

  const ordenada = escreverNegocios(filtrada, { ordem: 'valor', direcao: 'asc' });

  assert.equal(ordenada.get('ordem'), 'valor');
  assert.equal(ordenada.get('direcao'), 'asc');

  const padrao = escreverNegocios(ordenada, { ordem: 'atualizadoEm', direcao: 'desc', etapa: '' });

  assert.equal(padrao.has('ordem'), false);
  assert.equal(padrao.has('direcao'), false);
  assert.equal(padrao.has('etapa'), false);
});

test('a página pedida na mesma escrita vale', () => {
  assert.equal(escreverNegocios(params('visao=lista'), { pagina: 3 }).get('pagina'), '3');
  assert.equal(escreverNegocios(params('pagina=3'), { pagina: 1 }).has('pagina'), false);
});

test('trocar de funil leva a visão e a busca, e larga a etapa e o resto', () => {
  const proximos = paramsAoTrocarDeFunil(
    params('pipeline=p1&visao=lista&q=ana&etapa=proposta&pagina=2&editar=funil&f=x'),
    'p2',
  );

  assert.equal(proximos.toString(), 'visao=lista&q=ana&pipeline=p2');
  assert.equal(paramsAoTrocarDeFunil(params(''), 'p2').toString(), 'pipeline=p2');

  const escrito = escreverNegocios(params('pipeline=p1&etapa=x&pagina=2'), { funil: 'p2' });

  assert.equal(escrito.has('etapa'), false);
  assert.equal(escrito.has('pagina'), false);
});

test('a rota antiga do quadro vira Negócios com o funil em ?pipeline= e o search intacto', () => {
  assert.deepEqual(destinoDaRotaAntiga({ quadroRef: 'p1' }), {
    pathname: '/crm/negocios',
    search: '?pipeline=p1',
  });

  assert.deepEqual(destinoDaRotaAntiga({ quadroRef: 'p1', search: '?busca=ana&editar=funil' }), {
    pathname: '/crm/negocios',
    search: '?busca=ana&editar=funil&pipeline=p1',
  });

  assert.deepEqual(destinoDaRotaAntiga({ quadroRef: 'p1', leadId: 'l 9', search: '?q=ana' }), {
    pathname: '/crm/negocios/leads/l%209',
    search: '?q=ana&pipeline=p1',
  });
});

test('`/crm/funil` e `/kanban/pipeline` sem funil abrem o principal, sem inventar parâmetro', () => {
  assert.deepEqual(destinoDaRotaAntiga({}), { pathname: '/crm/negocios', search: '' });

  assert.deepEqual(destinoDaRotaAntiga({ search: '?q=ana' }), {
    pathname: '/crm/negocios',
    search: '?q=ana',
  });
});

test('a visão "Ganhos / Perdidos" mora em ?fechados=1 e some no padrão', () => {
  assert.equal(lerFechados(params('')), false);
  assert.equal(lerFechados(params('fechados=1')), true);
  assert.equal(lerFechados(params('fechados=sim')), false);

  assert.equal(
    escreverNegocios(params('q=ana'), { fechados: true }).toString(),
    'q=ana&fechados=1',
  );

  assert.equal(
    escreverNegocios(params('q=ana&fechados=1'), { fechados: false }).toString(),
    'q=ana',
  );

  assert.equal(paramsAoTrocarDeFunil(params('fechados=1'), 'f2').toString(), 'pipeline=f2');
});
