/**
 * @file Fixtures compartilhadas dos E2E de funil (editor, novo funil e fluxo completo): usuário por
 * papel, automação desligada e construtores de etapa e de funil.
 */

export const usuario = (role) => ({
  id: 'u1',
  nome: 'Dora Dona',
  email: 'dora@example.test',
  role,
  tenantId: 't1',
  modulosAtivos: ['crm', 'kanban_universal'],
  featuresAtivas: [
    'crm.layout',
    'crm.regras',
    'crm.quadro_comercial',
    'kanban_universal.quadros_entidade',
  ],
});

export const semAutomacao = {
  ativa: false,
  origemId: null,
  statusInicial: null,
  regraDoDono: 'person_owner',
  donoId: null,
};

export const etapa = (id, key, label, category, extra = {}) => ({
  id,
  key,
  label,
  category,
  ativo: true,
  color: null,
  usos: 0,
  position: 0,
  ...extra,
});

export const resposta = (data) => ({ json: { statusCode: 200, data } });

/** Respostas vazias das telas ao redor (quadro, notificações), iguais em todos os mocks de funil. */
export function respostaDoQuadro(path, status = []) {
  if (path.endsWith('/colunas')) {
    return status.map(({ key, label, category }) => ({
      ref: key,
      nome: label,
      categoria: category,
      ativa: true,
    }));
  }

  if (path.endsWith('/cards/busca')) {
    return { proximoCursor: null, itens: [] };
  }

  if (path.endsWith('/resumo')) {
    return { total: 0, soma: 0 };
  }

  if (path.startsWith('/notificacoes')) {
    return { itens: [], total: 0, pagina: 1, tamanho: 10, naoLidas: 0 };
  }

  return [];
}

/** O item do menu "⋯" de uma etapa no editor do funil (abre o menu). */
export async function itemDaEtapa(page, painel, etapaNome, acao) {
  await painel.getByRole('button', { name: `Mais ações da etapa ${etapaNome}` }).click();

  return page.getByRole('menuitem', { name: acao, exact: true });
}
