/**
 * @file Porta única para relatar erros inesperados. Sem `VITE_SENTRY_DSN` não faz nada; com ele,
 * guarda os primeiros erros e baixa o SDK só quando o navegador fica ocioso.
 */
import { ApiError } from '../services/api-error.js';
import { quandoOcioso } from './quando-ocioso.js';

const DSN = import.meta.env?.VITE_SENTRY_DSN;
const MAXIMO_NA_FILA = 10;

const fila = [];
let enviar = null;

/** Erro da API já aparece na tela e no log do servidor; aqui só interessa defeito do front. */
export const deveRelatar = (erro) => erro instanceof Error && !(erro instanceof ApiError);

/** @param {unknown} erro */
export function relatarErro(erro) {
  if (!DSN || !deveRelatar(erro)) {
    return;
  }

  if (enviar) {
    enviar(erro);
  } else if (fila.length < MAXIMO_NA_FILA) {
    fila.push(erro);
  }
}

/** Chamado uma vez, na abertura do app. */
export function iniciarMonitoramento() {
  if (!DSN) {
    return;
  }

  window.addEventListener('error', (evento) => relatarErro(evento.error));
  window.addEventListener('unhandledrejection', (evento) => relatarErro(evento.reason));

  quandoOcioso(() => {
    import('./monitoramento-sentry.js').then(
      ({ iniciarSentry }) => {
        enviar = iniciarSentry(DSN);
        fila.splice(0).forEach(enviar);
      },
      // Bloqueador de anúncios ou rede: o app segue sem monitoramento.
      () => {},
    );
  });
}
