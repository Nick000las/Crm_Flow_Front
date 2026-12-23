/**
 * @file Envia erros ao Sentry (ou a um serviço compatível com o DSN dele). Só é baixado com
 * `VITE_SENTRY_DSN`. Nada de replay, rastreio, navegação anterior ou dados da pessoa.
 */
import {
  captureException,
  dedupeIntegration,
  eventFiltersIntegration,
  httpContextIntegration,
  init,
  linkedErrorsIntegration,
} from '@sentry/browser';

import { limparEvento } from './monitoramento-limpeza.js';

/** @param {string} dsn @returns {(erro: unknown) => void} */
export function iniciarSentry(dsn) {
  init({
    dsn,
    environment: import.meta.env.MODE,
    release: import.meta.env.VITE_VERSAO || undefined,
    defaultIntegrations: false,
    // As demais integrações padrão gravam cliques, rede, console, sessão e idioma. Os erros soltos da
    // página chegam por `monitoramento.js`.
    integrations: [
      eventFiltersIntegration(),
      linkedErrorsIntegration(),
      dedupeIntegration(),
      httpContextIntegration(),
    ],
    // Na v11 do SDK, categoria omitida vem ligada.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: { request: false, response: false },
      httpBodies: [],
      urlQueryParams: false,
      genAI: { inputs: false, outputs: false },
      mcp: { inputs: false, outputs: false },
      databaseQueryData: false,
      queues: false,
      graphQL: { document: false, variables: false },
      stackFrameVariables: false,
      frameContextLines: 0,
    },
    sendClientReports: false,
    beforeSend: limparEvento,
  });

  return (erro) => captureException(erro);
}
