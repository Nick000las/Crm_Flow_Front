/** @file Cliente da API real para semear e para conferir o isolamento por fora da tela. */

/** @returns {Promise<{ status: number, data: any, error: any }>} */
async function pedir(url, { metodo = 'GET', corpo, token } = {}) {
  const resposta = await fetch(url, {
    method: metodo,
    headers: {
      ...(corpo ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: corpo && JSON.stringify(corpo),
  });
  const texto = await resposta.text();
  const lido = texto ? JSON.parse(texto) : {};

  return { status: resposta.status, data: lido.data, error: lido.error };
}

/**
 * Entra com a senha da pessoa e devolve o cliente dela. `get`, `post` e `put` exigem sucesso;
 * `status` só devolve o código, para o que deve ser recusado.
 *
 * @param {string} urlDaApi
 * @param {{ email: string, senha: string }} pessoa
 */
export async function apiDe(urlDaApi, { email, senha }) {
  const chamar = async (metodo, caminho, corpo, token) => {
    const { status, data, error } = await pedir(`${urlDaApi}${caminho}`, { metodo, corpo, token });

    if (status >= 400) {
      throw new Error(`${metodo} ${caminho}: ${status} ${JSON.stringify(error)}`);
    }

    return data;
  };
  const { accessToken } = await chamar('POST', '/auth/login/password', { email, senha });

  return {
    get: (caminho) => chamar('GET', caminho, undefined, accessToken),
    post: (caminho, corpo) => chamar('POST', caminho, corpo, accessToken),
    put: (caminho, corpo) => chamar('PUT', caminho, corpo, accessToken),
    status: async (metodo, caminho, corpo) =>
      (await pedir(`${urlDaApi}${caminho}`, { metodo, corpo, token: accessToken })).status,
  };
}
