import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  alternarGrupo,
  ehGrupo,
  estaAberto,
  grupoAtivo,
  rotuloConfigurar,
  secaoAtiva,
  separarPaginas,
} from './grupos-menu.js';
import { MAX_GRUPOS_ABERTOS } from './preferencias-menu.js';

const crm = {
  key: 'crm',
  label: 'CRM',
  path: '/crm',
  pages: [
    { key: 'leads', path: '/crm', ativoEm: ['/crm/leads', '/crm/importar'] },
    { key: 'forecast', path: '/crm/forecast', ativoEm: ['/crm/forecast'] },
    {
      key: 'configuracoes',
      path: '/crm/configuracoes',
      configuracao: true,
      ativoEm: ['/crm/configuracoes'],
    },
  ],
};
const dashboard = {
  key: 'dashboard',
  label: 'Dashboard',
  path: '/dashboard',
  pages: [{ key: 'overview', path: '/dashboard' }],
};
const kanban = {
  key: 'kanban',
  label: 'Kanban',
  path: '/kanban',
  pages: [
    { key: 'workspace', path: '/kanban', ativoEm: ['/kanban/pipeline'] },
    { key: 'boards', path: '/kanban/quadros' },
  ],
};
const modulos = [dashboard, kanban, crm];
const vazio = { salvos: [], ativo: null, fechadoPelaPessoa: null };

describe('separarPaginas e ehGrupo', () => {
  it('separa a configuração das seções comuns', () => {
    const { secoes, configuracao } = separarPaginas(crm);

    assert.deepEqual(
      secoes.map((p) => p.key),
      ['leads', 'forecast'],
    );

    assert.equal(configuracao.key, 'configuracoes');
    assert.equal(separarPaginas(dashboard).configuracao, null);
  });

  it('só módulo com mais de uma página vira grupo', () => {
    assert.equal(ehGrupo(crm), true);
    assert.equal(ehGrupo(dashboard), false);
    assert.equal(rotuloConfigurar(crm), 'Configurações do CRM');
  });
});

describe('secaoAtiva e grupoAtivo', () => {
  it('acende uma seção só, inclusive em rota filha', () => {
    assert.equal(secaoAtiva(crm, '/crm'), 'leads');
    assert.equal(secaoAtiva(crm, '/crm/leads/abc'), 'leads');
    assert.equal(secaoAtiva(crm, '/crm/forecast'), 'forecast');
    assert.equal(secaoAtiva(crm, '/crm/configuracoes/campos'), 'configuracoes');
    assert.equal(secaoAtiva(crm, '/dashboard'), null);
  });

  it('acha o grupo da tela e ignora módulo de página única', () => {
    assert.equal(grupoAtivo(modulos, '/crm/forecast'), 'crm');
    assert.equal(grupoAtivo(modulos, '/kanban/pipeline/p1'), 'kanban');
    assert.equal(grupoAtivo(modulos, '/dashboard'), null);
  });

  it('sem página casando, cai no prefixo do módulo', () => {
    assert.equal(grupoAtivo(modulos, '/crm/rota-nova'), 'crm');
  });
});

describe('estaAberto', () => {
  it('o grupo da tela abre sozinho, sem estar salvo', () => {
    assert.equal(estaAberto('crm', { ...vazio, ativo: 'crm' }), true);
    assert.equal(estaAberto('kanban', { ...vazio, ativo: 'crm' }), false);
  });

  it('mescla o salvo com o da tela', () => {
    const estado = { ...vazio, salvos: ['kanban'], ativo: 'crm' };

    assert.equal(estaAberto('kanban', estado), true);
    assert.equal(estaAberto('crm', estado), true);
  });

  it('o grupo fechado de propósito fica fechado até trocar de grupo', () => {
    const estado = { salvos: ['crm'], ativo: 'crm', fechadoPelaPessoa: 'crm' };

    assert.equal(estaAberto('crm', estado), false);
  });
});

describe('alternarGrupo', () => {
  it('abrir grava a chave sem duplicar', () => {
    const r = alternarGrupo('kanban', { ...vazio, salvos: ['crm'], ativo: 'crm' });

    assert.deepEqual(r.gruposAbertos, ['crm', 'kanban']);
  });

  it('fechar tira dos salvos', () => {
    const r = alternarGrupo('kanban', { ...vazio, salvos: ['crm', 'kanban'], ativo: 'crm' });

    assert.deepEqual(r.gruposAbertos, ['crm']);
    assert.equal(r.fechadoPelaPessoa, null);
  });

  it('fechar o grupo da tela marca o fechamento e reabrir limpa', () => {
    const fechado = alternarGrupo('crm', { ...vazio, salvos: ['crm'], ativo: 'crm' });

    assert.deepEqual(fechado.gruposAbertos, []);
    assert.equal(fechado.fechadoPelaPessoa, 'crm');

    const reaberto = alternarGrupo('crm', {
      salvos: fechado.gruposAbertos,
      ativo: 'crm',
      fechadoPelaPessoa: fechado.fechadoPelaPessoa,
    });

    assert.deepEqual(reaberto.gruposAbertos, ['crm']);
    assert.equal(reaberto.fechadoPelaPessoa, null);
  });

  it('respeita o limite de grupos salvos', () => {
    const salvos = Array.from({ length: MAX_GRUPOS_ABERTOS }, (_, i) => `g${i}`);
    const r = alternarGrupo('novo', { ...vazio, salvos });

    assert.equal(r.gruposAbertos.length, MAX_GRUPOS_ABERTOS);
    assert.equal(r.gruposAbertos.at(-1), 'novo');
  });
});
