/**
 * @file Armazena destinos recentes do usuário (quadros e pipelines) e dispara eventos leves do
 * shell para abrir busca rápida ou tutorial a partir de qualquer tela.
 */

const STORAGE_PREFIX = 'flow:recent-destinations:';
const MAX_ITEMS = 6;

export const SHELL_EVENT_OPEN_PALETTE = 'flow:open-command-palette';
export const SHELL_EVENT_START_TOUR = 'flow:start-tour';

/** Dispara a abertura da paleta de comandos global (`⌘K`) a partir de botões internos. */
export function requestOpenCommandPalette() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SHELL_EVENT_OPEN_PALETTE));
  }
}

/** Dispara o tutorial interativo da tela atual a partir de banners internos. */
export function requestStartTour() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SHELL_EVENT_START_TOUR));
  }
}

function storageKey(scopeKey) {
  return `${STORAGE_PREFIX}${scopeKey || 'anon'}`;
}

/**
 * Lê os últimos destinos abertos (quadros Kanban e pipelines comerciais) para o escopo atual.
 *
 * @param {string | undefined} scopeKey
 * @returns {{ id: string, path: string, label: string, kind: 'board' | 'pipeline', visitedAt: number }[]}
 */
export function readRecentDestinations(scopeKey) {
  if (typeof window === 'undefined' || !scopeKey) {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(storageKey(scopeKey));

    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.path === 'string' &&
        item.path.startsWith('/') &&
        typeof item.label === 'string',
    );
  } catch {
    return [];
  }
}

/**
 * Registra um destino recente no topo da lista do usuário.
 *
 * @param {string | undefined} scopeKey
 * @param {{ id: string, path: string, label: string, kind: 'board' | 'pipeline' }} entry
 */
export function recordRecentDestination(scopeKey, entry) {
  if (typeof window === 'undefined' || !scopeKey || !entry?.id || !entry?.path || !entry?.label) {
    return;
  }

  try {
    const current = readRecentDestinations(scopeKey).filter(
      (item) => item.id !== entry.id && item.path !== entry.path,
    );
    const next = [{ ...entry, visitedAt: Date.now() }, ...current].slice(0, MAX_ITEMS);

    window.localStorage.setItem(storageKey(scopeKey), JSON.stringify(next));
  } catch {
    // Falha de cota ou privacidade no localStorage não interrompe a navegação.
  }
}
