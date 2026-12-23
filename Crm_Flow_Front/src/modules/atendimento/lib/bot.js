/**
 * @file Regras puras da chave do bot no Atendimento: quem responde de fato e a atualização otimista.
 */

/**
 * O canal só responde se o bot geral E a chave do próprio canal estiverem ligados (regra do back, S1-G01).
 *
 * @param {{ ligado: boolean } | null | undefined} configuracao
 * @param {{ ligado: boolean } | null | undefined} canal
 * @returns {boolean}
 */
export function canalResponde(configuracao, canal) {
  return Boolean(configuracao?.ligado && canal?.ligado);
}

/**
 * @template {{ ligado: boolean }} T
 * @param {T | undefined} configuracao
 * @param {boolean} ligado
 * @returns {T | undefined}
 */
export function aplicarChaveGeral(configuracao, ligado) {
  return configuracao ? { ...configuracao, ligado } : configuracao;
}

/**
 * @template {{ canais: { id: string, ligado: boolean }[] }} T
 * @param {T | undefined} configuracao
 * @param {string} canalId
 * @param {boolean} ligado
 * @returns {T | undefined}
 */
export function aplicarChaveDoCanal(configuracao, canalId, ligado) {
  if (!configuracao) {
    return configuracao;
  }

  return {
    ...configuracao,
    canais: configuracao.canais.map((canal) =>
      canal.id === canalId ? { ...canal, ligado } : canal,
    ),
  };
}

/**
 * O que impede o número de receber, além da chave do bot; `null` se está tudo certo ou se o
 * número ainda não chegou.
 *
 * @param {{ estado?: string, tokenConfigurado?: boolean } | null | undefined} numero
 * @returns {'sem_token' | 'erro' | 'inativo' | null}
 */
export function problemaDoNumero(numero) {
  if (!numero) {
    return null;
  }

  if (numero.tokenConfigurado === false) {
    return 'sem_token';
  }

  if (numero.estado === 'erro') {
    return 'erro';
  }

  return numero.estado === 'inativo' ? 'inativo' : null;
}
