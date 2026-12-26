/**
 * @file Testes unitários para resolução de rotas e filtragem de passos visíveis dos tutoriais
 * interativos (Driver.js).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  createDriverOptions,
  isTourElementVisible,
  resolveTourForRoute,
  resolveVisibleTourSteps,
  TOURS,
} from './tours.js';

function createFakeElement({ hiddenAncestor = false, display = 'block', rects = 1 } = {}) {
  return {
    closest: () => (hiddenAncestor ? {} : null),
    getClientRects: () => Array.from({ length: rects }, () => ({ width: 100, height: 40 })),
    __display: display,
  };
}

function createFakeEnv(elementsBySelector) {
  return {
    doc: {
      querySelector: (selector) => elementsBySelector[selector] ?? null,
    },
    win: {
      getComputedStyle: (el) => ({ display: el.__display ?? 'block', visibility: 'visible' }),
    },
  };
}

describe('resolveTourForRoute', () => {
  it('resolve corretamente cada tela principal do aplicativo e do admin', () => {
    assert.equal(resolveTourForRoute('/dashboard').id, 'dashboard');
    assert.equal(resolveTourForRoute('/kanban').id, 'kanban-gallery');
    assert.equal(resolveTourForRoute('/kanban', '?quadro=abc-123').id, 'kanban-board');
    assert.equal(resolveTourForRoute('/kanban/quadros').id, 'kanban-manage');
    assert.equal(resolveTourForRoute('/kanban/pipeline/pipe-1').id, 'crm-pipeline');
    assert.equal(resolveTourForRoute('/kanban/pipeline/pipe-1/leads/lead-9').id, 'crm-pipeline');
    assert.equal(resolveTourForRoute('/crm').id, 'crm-leads');
    assert.equal(resolveTourForRoute('/crm/leads/lead-9').id, 'crm-leads');
    assert.equal(resolveTourForRoute('/crm/forecast').id, 'crm-forecast');
    assert.equal(resolveTourForRoute('/crm/forecast/leads/lead-9').id, 'crm-forecast');
    assert.equal(resolveTourForRoute('/crm/importar').id, 'crm-import');
    assert.equal(resolveTourForRoute('/crm/configuracoes').id, 'crm-settings');
    assert.equal(resolveTourForRoute('/crm/configuracoes/campos').id, 'crm-settings');
    assert.equal(resolveTourForRoute('/roteiro').id, 'roteiro');
    assert.equal(resolveTourForRoute('/assinaturas').id, 'assinaturas');
    assert.equal(resolveTourForRoute('/assinaturas/assinaturas').id, 'assinaturas');
    assert.equal(resolveTourForRoute('/assinaturas/assinaturas/nova').id, 'assinatura-nova');
    assert.equal(resolveTourForRoute('/assinaturas/assinaturas/1').id, 'assinatura');
    assert.equal(resolveTourForRoute('/assinaturas/regras').id, 'assinaturas-regras');
    assert.equal(resolveTourForRoute('/assinaturas/clientes').id, 'assinaturas-clientes');
    assert.equal(resolveTourForRoute('/assinaturas/clientes/1').id, 'assinaturas-cliente');
    assert.equal(resolveTourForRoute('/assinaturas/planos').id, 'assinaturas-catalogo');
    assert.equal(resolveTourForRoute('/assinaturas/addons').id, 'assinaturas-catalogo');
    assert.equal(resolveTourForRoute('/assinaturas/cupons').id, 'assinaturas-cupons');
    assert.equal(resolveTourForRoute('/assinaturas/migracao').id, 'assinaturas-migracao');
    assert.equal(resolveTourForRoute('/assinaturas/notas').id, 'assinaturas-notas');

    assert.equal(resolveTourForRoute('/assinaturas/assinaturas/1/cobrancas/2/fatura').id, 'fatura');

    assert.equal(resolveTourForRoute('/configuracoes/faturas/2').id, 'fatura');
    assert.equal(resolveTourForRoute('/assinaturas/metricas').id, 'assinaturas-metricas');
    assert.equal(resolveTourForRoute('/admin/metricas').id, 'assinaturas-metricas');
    assert.equal(resolveTourForRoute('/alertas').id, 'alertas');
    assert.equal(resolveTourForRoute('/configuracoes/equipe').id, 'equipe');
    assert.equal(resolveTourForRoute('/configuracoes').id, 'account-settings');
    assert.equal(resolveTourForRoute('/atendimento').id, 'atendimento-canais');
    assert.equal(resolveTourForRoute('/atendimento/canais').id, 'atendimento-canais');
    assert.equal(resolveTourForRoute('/atendimento/uso-ia').id, 'atendimento-uso-ia');
    assert.equal(resolveTourForRoute('/atendimento/inbox').id, 'atendimento-inbox');
    assert.equal(resolveTourForRoute('/atendimento/inbox/leads/lead-9').id, 'atendimento-inbox');
    assert.equal(resolveTourForRoute('/atendimento/templates').id, 'atendimento-templates');
    assert.equal(resolveTourForRoute('/atendimento/configuracoes').id, 'atendimento-configuracoes');

    assert.equal(
      resolveTourForRoute('/atendimento/configuracoes/simulador').id,
      'atendimento-configuracoes',
    );

    assert.equal(resolveTourForRoute('/admin').id, 'admin-tenants');
    assert.equal(resolveTourForRoute('/admin/tenants').id, 'admin-tenants');
    assert.equal(resolveTourForRoute('/admin/tenants/t-42').id, 'admin-tenant-detail');
    assert.equal(resolveTourForRoute('/admin/trial').id, 'admin-trial');
    assert.equal(resolveTourForRoute('/admin/armazenamento').id, 'admin-storage');
    assert.equal(resolveTourForRoute('/admin/uso-ia').id, 'admin-ai-usage');
  });

  it('normaliza barras finais e aplica fallback seguro para rotas desconhecidas', () => {
    assert.equal(resolveTourForRoute('/crm/').id, 'crm-leads');
    assert.equal(resolveTourForRoute('/rota-desconhecida').id, 'dashboard');
  });
});

describe('isTourElementVisible e resolveVisibleTourSteps', () => {
  it('mantém passos introdutórios e filtra seletores ausentes ou ocultos', () => {
    const { doc, win } = createFakeEnv({
      '[data-tour="kanban-gallery-search"]': createFakeElement(),
      '[data-tour="kanban-gallery-grid"]': createFakeElement({ display: 'none' }),
      '[data-tour="kanban-gallery-manage"]': createFakeElement({ rects: 0 }),
    });

    const visible = resolveVisibleTourSteps(TOURS['kanban-gallery'], doc, win);

    assert.equal(visible.length, 2);
    assert.equal(visible[0].element, undefined);
    assert.equal(visible[1].element, '[data-tour="kanban-gallery-search"]');
  });

  it('ignora elementos sob ancestrais ocultos ou inertes', () => {
    const el = createFakeElement({ hiddenAncestor: true });
    const win = { getComputedStyle: () => ({ display: 'block', visibility: 'visible' }) };

    assert.equal(isTourElementVisible(el, win), false);
    assert.equal(isTourElementVisible(null, win), false);
  });

  it('garante que todos os tutoriais registrados têm passo introdutório e textos em português', () => {
    for (const tour of Object.values(TOURS)) {
      assert.ok(tour.id);
      assert.ok(tour.title);
      assert.ok(tour.steps.length >= 2);
      assert.equal(tour.steps[0].element, undefined);

      for (const step of tour.steps) {
        assert.ok(step.popover?.title?.trim().length > 0);
        assert.ok(step.popover?.description?.trim().length > 0);
      }
    }
  });
});

describe('createDriverOptions', () => {
  it('configura rótulos em português, classe temática e movimento reduzido', () => {
    const normal = createDriverOptions(TOURS.dashboard.steps, { reducedMotion: false });
    const reduced = createDriverOptions([TOURS.dashboard.steps[0]], { reducedMotion: true });

    assert.equal(normal.popoverClass, 'flow-tour-popover');
    assert.equal(normal.nextBtnText, 'Próximo');
    assert.equal(normal.prevBtnText, 'Anterior');
    assert.equal(normal.doneBtnText, 'Concluir');
    assert.equal(normal.animate, true);
    assert.equal(normal.showProgress, true);

    assert.equal(reduced.animate, false);
    assert.equal(reduced.smoothScroll, false);
    assert.equal(reduced.showProgress, false);
  });
});
