/**
 * @file Endereço do socket a partir da URL da API, absoluta ou só um caminho na mesma origem
 * (`VITE_API_URL=/api`, atendido por proxy).
 */

/**
 * O caminho da API vira prefixo do `/socket.io`; o namespace fica na origem.
 *
 * @param {string} urlDaApi
 * @param {string} namespace ex.: `/kanban`
 * @param {string} [origem] base quando a URL da API é só um caminho
 */
export function enderecoDoSocket(urlDaApi, namespace, origem = window.location.origin) {
  const { origin, pathname } = new URL(urlDaApi, origem);

  return { url: `${origin}${namespace}`, path: `${pathname.replace(/\/+$/, '')}/socket.io` };
}
