/** @file Cliente da API local da demonstração: entra com a senha da pessoa e repete quando há limite. */
import { setTimeout as esperar } from 'node:timers/promises';

const MUITAS_TENTATIVAS = 429;
const TENTATIVAS = 8;
const ESPERA_MS = 5_000;

/**
 * @param {string} base  endereço da API, sempre desta máquina
 */
export function clienteDaApi(base) {
  if (new URL(base).hostname !== '127.0.0.1') {
    throw new Error('A demonstração só fala com a API desta máquina.');
  }

  /** Chama e devolve `data`; erro da API vira exceção com o corpo inteiro. */
  async function chamar(metodo, caminho, corpo, token) {
    for (let tentativa = 1; ; tentativa += 1) {
      const resposta = await fetch(`${base}${caminho}`, {
        method: metodo,
        headers: {
          ...(corpo === undefined ? {} : { 'content-type': 'application/json' }),
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        body: corpo === undefined ? undefined : JSON.stringify(corpo),
      });

      if (resposta.status === MUITAS_TENTATIVAS && tentativa < TENTATIVAS) {
        await esperar(ESPERA_MS);
        continue;
      }

      const texto = await resposta.text();

      if (!resposta.ok) {
        throw new Error(`${metodo} ${caminho}: ${resposta.status} ${texto}`);
      }

      return texto ? JSON.parse(texto).data : null;
    }
  }

  return {
    publica: (metodo, caminho, corpo) => chamar(metodo, caminho, corpo),
    async entrar(email, senha) {
      const { accessToken } = await chamar('POST', '/auth/login/password', { email, senha });
      const com = (metodo) => (caminho, corpo) => chamar(metodo, caminho, corpo, accessToken);

      return {
        get: com('GET'),
        post: com('POST'),
        put: com('PUT'),
        patch: com('PATCH'),
        delete: com('DELETE'),
      };
    },
  };
}
