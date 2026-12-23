/**
 * @file Aplica o tema no `<html>` com transição curta de fundos e bordas (`tema-trocando`, em
 * `styles/animacoes.css`). Não usa View Transitions: ela descarta cliques enquanto roda.
 */
import { movimentoReduzido, OPCOES_WAAPI } from './animacao-tokens';

const CLASSE = 'tema-trocando';
// Folga para o último quadro: tirar a classe antes corta a transição.
const FOLGA_MS = 50;

let espera;

/**
 * A primeira carga não anima, porque o `index.html` já deixou a classe certa.
 *
 * @param {'light' | 'dark'} tema
 */
export function aplicarTema(tema) {
  const raiz = document.documentElement;
  const escuro = tema === 'dark';

  if (raiz.classList.contains('dark') !== escuro && !movimentoReduzido()) {
    window.clearTimeout(espera);
    raiz.classList.add(CLASSE);

    espera = window.setTimeout(
      () => raiz.classList.remove(CLASSE),
      OPCOES_WAAPI.duration + FOLGA_MS,
    );
  }

  raiz.classList.toggle('dark', escuro);
  raiz.style.colorScheme = tema;
}
