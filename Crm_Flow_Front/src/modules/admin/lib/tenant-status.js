/**
 * @file Cor de texto base do selo, preservada no tema escuro. O tema claro aplica as
 * superfícies semânticas de status em `src/styles/light-theme.css` usando `data-status`;
 * rótulos e valores enviados à API permanecem os mesmos.
 */
/**
 * Espelha `TENANT_STATUS` de `shared/constants/index.js` no backend, que é o
 * que `PUT /admin/tenants/:id/status` valida com `z.enum`. As chaves são
 * minúsculas e misturam português e inglês (`active` ao lado de `suspenso`):
 * é uma inconsistência real do backend, não intencional, mas é o contrato de
 * hoje — o front escreve exatamente essas strings, sem normalizar caixa nem
 * idioma, senão o enum rejeita.
 *
 * A ordem é a do ciclo de vida da conta, que é como o seletor apresenta.
 */
const STATUS_LABELS = {
  trial: 'Avaliação',
  active: 'Ativo',
  past_due: 'Em atraso',
  suspenso: 'Suspenso',
  cancelado: 'Cancelado',
};

/** Ordem de exibição no seletor. */
export const TENANT_STATUS_OPTIONS = Object.keys(STATUS_LABELS);

/**
 * Opções do seletor de troca: todas menos o status atual, que o backend
 * recusa com 409 `RESOURCE_CONFLICT`.
 *
 * @param {string | null | undefined} atual
 */
export function opcoesDeNovoStatus(atual) {
  return TENANT_STATUS_OPTIONS.filter((opcao) => opcao !== atual);
}

/**
 * Cai para o valor cru em chave desconhecida, para que um status novo apareça
 * na tela em vez de sumir.
 *
 * @param {string} status
 */
export function getTenantStatusLabel(status) {
  if (!status) {
    return '—';
  }

  return STATUS_LABELS[status] ?? status;
}

/**
 * Cor de texto base do selo, preservada no tema escuro. O tema claro aplica
 * as superfícies semânticas de status em `src/styles/light-theme.css` usando
 * `data-status`; rótulos e valores enviados à API permanecem os mesmos.
 *
 * @param {string} status
 */
export function getTenantStatusTone(status) {
  if (status === 'active') {
    return 'text-success';
  }

  if (status === 'trial') {
    return 'text-info';
  }

  if (status === 'past_due') {
    return 'text-warning';
  }

  if (status === 'suspenso') {
    return 'text-destructive';
  }

  if (status === 'cancelado') {
    return 'text-muted-foreground';
  }

  return 'text-foreground';
}
