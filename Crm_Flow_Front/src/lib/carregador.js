/**
 * @file Carrega o código de uma tela uma vez só, sob demanda, e recupera o app quando o arquivo
 * pedido já não existe no servidor (publicação nova com a aba antiga aberta).
 */
export const CHAVE_DA_RECARGA = 'flow-crm:recarga-por-versao';

const INTERVALO_ENTRE_RECARGAS_MS = 60_000;

/**
 * Guarda o módulo carregado: quem já carregou renderiza na hora, sem passar pelo esqueleto. A falha
 * não fica guardada, então a próxima tentativa pede o arquivo de novo.
 *
 * @template T
 * @param {() => Promise<T>} importar
 */
export function criarCarregador(importar) {
  let promessa = null;
  let modulo = null;

  return {
    get modulo() {
      return modulo;
    },
    /** @returns {Promise<T>} */
    carregar() {
      promessa ??= importar().then(
        (carregado) => {
          modulo = carregado;

          return carregado;
        },
        (erro) => {
          promessa = null;

          throw erro;
        },
      );

      return promessa;
    },
  };
}

/**
 * Recarrega a página uma vez para buscar a versão publicada. Devolve `false` quando não adianta:
 * sem internet, logo depois de outra recarga ou sem onde lembrar que já recarregou.
 *
 * @param {{ janela?: Window, agora?: number }} [opcoes]
 */
export function recarregarPorVersaoNova({ janela = window, agora = Date.now() } = {}) {
  if (janela.navigator.onLine === false) {
    return false;
  }

  try {
    const ultima = Number(janela.sessionStorage.getItem(CHAVE_DA_RECARGA) ?? 0);

    if (agora - ultima < INTERVALO_ENTRE_RECARGAS_MS) {
      return false;
    }

    janela.sessionStorage.setItem(CHAVE_DA_RECARGA, String(agora));
  } catch {
    // Sem armazenamento não dá para garantir que seria uma vez só.
    return false;
  }

  janela.location.reload();

  return true;
}
