import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  aparenciaDaNotificacao,
  destinoDaNotificacao,
  rotuloDoModuloNotificacao,
  rotuloDoSino,
  textoDoContador,
  totalDePaginasNotificacoes,
} from './notificacoes.js';

test('CRM: /crm/leads vira a lista com o filtro na URL', () => {
  const destino = destinoDaNotificacao({
    modulo: 'crm',
    dados: {
      rota: '/crm/leads',
      filtro: { esfriando: true, usuarioResponsavelId: 'u-1' },
      total: 3,
    },
  });
  const url = new URL(destino, 'http://x');

  assert.equal(url.pathname, '/crm');

  assert.deepEqual(JSON.parse(url.searchParams.get('f')), {
    filtros: [],
    usuarioResponsavelId: 'u-1',
    esfriando: true,
  });
});

test('CRM com leadId (crm.lead_atribuido) abre o lead', () => {
  assert.equal(
    destinoDaNotificacao({ modulo: 'crm', dados: { rota: '/crm/leads', leadId: 'l-1' } }),
    '/crm/leads/l-1',
  );
});

test('CRM: crm.leads_atribuidos abre a lista filtrada pelo responsável', () => {
  const destino = destinoDaNotificacao({
    modulo: 'crm',
    dados: {
      rota: '/crm/leads',
      filtro: { usuarioResponsavelId: 'u-1' },
      importJobId: 'j-1',
      total: 3,
    },
  });
  const url = new URL(destino, 'http://x');

  assert.equal(url.pathname, '/crm');

  assert.deepEqual(JSON.parse(url.searchParams.get('f')), {
    filtros: [],
    usuarioResponsavelId: 'u-1',
  });
});

test('CRM sem filtro vai para a lista limpa', () => {
  assert.equal(destinoDaNotificacao({ modulo: 'crm', dados: { rota: '/crm/leads' } }), '/crm');
});

test('módulo sem regra usa dados.rota interna; externa ou ausente não navega', () => {
  assert.equal(destinoDaNotificacao({ modulo: 'agenda', dados: { rota: '/agenda' } }), '/agenda');

  assert.equal(
    destinoDaNotificacao({ modulo: 'agenda', dados: { rota: 'https://mal.example' } }),
    null,
  );

  assert.equal(destinoDaNotificacao({ modulo: 'agenda', dados: { rota: '//mal.example' } }), null);
  assert.equal(destinoDaNotificacao({ modulo: 'agenda', dados: null }), null);
});

test('atendimento: aviso de uso de IA abre a tela no mês do aviso', () => {
  const aviso = (tipo, dados) => destinoDaNotificacao({ modulo: 'atendimento', tipo, dados });

  assert.equal(
    aviso('uso_ia_80', { mes: '2026-11', nivel: 80 }),
    '/atendimento/uso-ia?mes=2026-11',
  );

  assert.equal(
    aviso('uso_ia_100', { mes: '2026-11', nivel: 100 }),
    '/atendimento/uso-ia?mes=2026-11',
  );

  assert.equal(aviso('uso_ia_80', { mes: 'lixo' }), '/atendimento/uso-ia');
  assert.equal(aviso('uso_ia_80', null), '/atendimento/uso-ia');
  // Outro tipo do atendimento não tem regra: só `dados.rota` interna.
  assert.equal(aviso('outro', { mes: '2026-11' }), null);
  assert.equal(aviso('outro', { rota: '/atendimento/canais' }), '/atendimento/canais');
});

test('atendimento: lead quente e dados para revisar abrem a conversa no inbox', () => {
  const aviso = (tipo, dados) => destinoDaNotificacao({ modulo: 'atendimento', tipo, dados });
  const dados = { conversaId: 'c-1', pessoaId: 'p-1', rodadaId: 'r-1' };

  assert.equal(
    aviso('lead_quente', { ...dados, oportunidadeId: null }),
    '/atendimento/inbox?conversa=c-1',
  );

  assert.equal(
    aviso('dados_para_revisar', { ...dados, itens: [] }),
    '/atendimento/inbox?conversa=c-1',
  );

  // Sem conversa válida, o inbox; `dados.rota` não manda aqui.
  assert.equal(aviso('lead_quente', null), '/atendimento/inbox');
  assert.equal(aviso('dados_para_revisar', { conversaId: 42, rota: '/crm' }), '/atendimento/inbox');
  assert.equal(aviso('lead_quente', { conversaId: 'a&b' }), '/atendimento/inbox?conversa=a%26b');
});

test('core/anonimizacao_pendente leva ao cartão de pendências', () => {
  const destino = destinoDaNotificacao({
    modulo: 'core',
    tipo: 'anonimizacao_pendente',
    dados: { pendenciaId: 'p1' },
  });

  assert.equal(destino, '/crm/configuracoes/privacidade#pendencias-anonimizacao');
});

test('contador e rótulo do sino', () => {
  assert.equal(textoDoContador(0), '');
  assert.equal(textoDoContador(3), '3');
  assert.equal(textoDoContador(10), '9+');
  assert.equal(textoDoContador(undefined), '');
  assert.equal(rotuloDoSino(0), 'Notificações');
  assert.equal(rotuloDoSino(1), 'Notificações, 1 não lida');
  assert.equal(rotuloDoSino(4), 'Notificações, 4 não lidas');
});

test('total de páginas nunca é zero', () => {
  assert.equal(totalDePaginasNotificacoes(0), 1);
  assert.equal(totalDePaginasNotificacoes(21, 10), 3);
});

test('CRM sem responsável: o filtro vai inteiro para a URL', () => {
  const destino = destinoDaNotificacao({
    modulo: 'crm',
    dados: { rota: '/crm/leads', filtro: { esfriando: true, semResponsavel: true }, total: 2 },
  });

  assert.deepEqual(JSON.parse(new URL(destino, 'http://x').searchParams.get('f')), {
    filtros: [],
    esfriando: true,
    semResponsavel: true,
  });
});

test('aparência: um ícone por tipo novo, pelo módulo e pelo tipo', () => {
  assert.equal(aparenciaDaNotificacao({ modulo: 'core', tipo: 'evento_falho' }), 'aviso');

  assert.equal(
    aparenciaDaNotificacao({ modulo: 'core', tipo: 'anonimizacao_pendente' }),
    'pendencia',
  );

  assert.equal(aparenciaDaNotificacao({ modulo: 'atendimento', tipo: 'uso_ia_80' }), 'uso');
  assert.equal(aparenciaDaNotificacao({ modulo: 'atendimento', tipo: 'uso_ia_100' }), 'limite');
  assert.equal(aparenciaDaNotificacao({ modulo: 'atendimento', tipo: 'lead_quente' }), 'lead');

  assert.equal(
    aparenciaDaNotificacao({ modulo: 'atendimento', tipo: 'dados_para_revisar' }),
    'revisao',
  );

  assert.equal(aparenciaDaNotificacao({ modulo: 'crm', tipo: 'evento_falho' }), null);
  assert.equal(aparenciaDaNotificacao({ modulo: 'core', tipo: 'uso_ia_80' }), null);
  assert.equal(aparenciaDaNotificacao({ modulo: 'core', tipo: 'outro' }), null);
  assert.equal(aparenciaDaNotificacao({ modulo: 'core', tipo: 'toString' }), null);
});

test('só o evento falho deixa de navegar; os outros tipos novos levam à tela', () => {
  const destinos = [
    { modulo: 'core', tipo: 'anonimizacao_pendente', dados: { pendenciaId: 'p1' } },
    { modulo: 'atendimento', tipo: 'uso_ia_80', dados: { mes: '2026-11', nivel: 80 } },
    { modulo: 'atendimento', tipo: 'uso_ia_100', dados: { mes: '2026-11', nivel: 100 } },
  ].map(destinoDaNotificacao);

  assert.ok(destinos.every((destino) => typeof destino === 'string'));
  assert.equal(destinoDaNotificacao({ modulo: 'core', tipo: 'evento_falho', dados: {} }), null);
});

test('core/evento_falho nunca navega, nem com dados.rota', () => {
  const base = { modulo: 'core', tipo: 'evento_falho' };

  assert.equal(destinoDaNotificacao({ ...base, dados: {} }), null);
  assert.equal(destinoDaNotificacao({ ...base, dados: null }), null);
  assert.equal(destinoDaNotificacao({ ...base, dados: { rota: '/crm' } }), null);
});

test('rotuloDoModuloNotificacao devolve rótulo legível para módulos conhecidos e fallback seguro', () => {
  assert.equal(rotuloDoModuloNotificacao('crm'), 'CRM');
  assert.equal(rotuloDoModuloNotificacao('atendimento'), 'Atendimento');
  assert.equal(rotuloDoModuloNotificacao('kanban'), 'Kanban');
  assert.equal(rotuloDoModuloNotificacao('core'), 'Sistema');
  assert.equal(rotuloDoModuloNotificacao('agenda'), 'Agenda');
  assert.equal(rotuloDoModuloNotificacao(''), null);
  assert.equal(rotuloDoModuloNotificacao(null), null);
});

test('Kanban: abre o quadro e o card indicado na notificação', () => {
  assert.equal(
    destinoDaNotificacao({
      modulo: 'kanban',
      tipo: 'kanban.card_atribuido',
      dados: { boardId: 'b-1', cardId: 'c-9' },
    }),
    '/kanban?quadro=b-1&card=c-9',
  );

  assert.equal(
    destinoDaNotificacao({
      modulo: 'kanban',
      tipo: 'kanban.card_movido',
      dados: { boardId: 'b-1' },
    }),
    '/kanban?quadro=b-1',
  );

  assert.equal(
    destinoDaNotificacao({
      modulo: 'kanban',
      tipo: 'kanban.comentario',
      dados: { cardId: 'c-9' },
    }),
    null,
  );
});

test('CRM pipeline/atendimento: abre o pipeline e a ficha do lead quando houver', () => {
  assert.equal(
    destinoDaNotificacao({
      modulo: 'crm',
      tipo: 'crm.atendimento_criado',
      dados: {
        rota: '/kanban/pipeline',
        pipelineId: 'pipe-atend',
        leadId: 'lead-1',
        oportunidadeId: 'op-1',
      },
    }),
    '/kanban/pipeline/pipe-atend/leads/lead-1',
  );

  assert.equal(
    destinoDaNotificacao({
      modulo: 'crm',
      tipo: 'crm.origem_reaberta',
      dados: {
        rota: '/kanban/pipeline',
        pipelineId: 'pipe-atend',
      },
    }),
    '/kanban/pipeline/pipe-atend',
  );
});

test('aparência semântica para notificações de Kanban e pipeline de atendimento', () => {
  assert.equal(
    aparenciaDaNotificacao({ modulo: 'kanban', tipo: 'kanban.card_atribuido' }),
    'atribuicao',
  );

  assert.equal(
    aparenciaDaNotificacao({ modulo: 'kanban', tipo: 'kanban.card_movido' }),
    'movimento',
  );

  assert.equal(
    aparenciaDaNotificacao({ modulo: 'kanban', tipo: 'kanban.card_bloqueado' }),
    'bloqueio',
  );

  assert.equal(
    aparenciaDaNotificacao({ modulo: 'kanban', tipo: 'kanban.comentario' }),
    'comentario',
  );

  assert.equal(aparenciaDaNotificacao({ modulo: 'kanban', tipo: 'kanban.mencao' }), 'mencao');

  assert.equal(aparenciaDaNotificacao({ modulo: 'kanban', tipo: 'kanban.prazo_hoje' }), 'lembrete');

  assert.equal(
    aparenciaDaNotificacao({ modulo: 'kanban', tipo: 'kanban.proxima_acao' }),
    'lembrete',
  );

  assert.equal(
    aparenciaDaNotificacao({ modulo: 'crm', tipo: 'crm.atendimento_criado' }),
    'atendimento',
  );

  assert.equal(aparenciaDaNotificacao({ modulo: 'crm', tipo: 'crm.origem_reaberta' }), 'aviso');

  assert.equal(
    aparenciaDaNotificacao({ modulo: 'crm', tipo: 'crm.oportunidade_atribuida' }),
    'atribuicao',
  );

  assert.equal(
    aparenciaDaNotificacao({ modulo: 'crm', tipo: 'crm.oportunidade_movida' }),
    'movimento',
  );
});

test('pedido de acesso do suporte (M4) leva à tela do DONO', () => {
  const notificacao = {
    modulo: 'core',
    tipo: 'impersonacao_pedida',
    dados: { impersonacaoId: 'i-1' },
  };

  assert.equal(destinoDaNotificacao(notificacao), '/acessos-suporte');
  assert.equal(aparenciaDaNotificacao(notificacao), 'pendencia');
});

test('CRM: lembrete que falhou abre a ficha com a tarefa à vista, com ícone de aviso', () => {
  const notificacao = {
    modulo: 'crm',
    tipo: 'crm.lembrete_falhou',
    dados: {
      rota: '/crm/leads',
      leadId: 'l-1',
      atividadeId: 'a-1',
      envioId: 'e-1',
      motivo: 'sem_email',
    },
  };

  assert.equal(destinoDaNotificacao(notificacao), '/crm/leads/l-1?atividade=a-1');
  assert.equal(aparenciaDaNotificacao(notificacao), 'aviso');
});
