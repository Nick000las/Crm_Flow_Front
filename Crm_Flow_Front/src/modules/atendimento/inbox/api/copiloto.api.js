/**
 * @file Cliente HTTP do copiloto do atendente (S2-G01, S2-G02): sugerir resposta, melhorar o texto
 * e resumir a conversa, sempre a pedido. Nenhuma rota envia mensagem. Sem resultado (IA barrada,
 * falha do provedor, sem fonte para o valor), o back responde 200 com `disponivel: false` e um
 * `motivo`.
 */

/**
 * @typedef {{ disponivel: false, motivo: string }} CopilotoIndisponivel
 * @typedef {{ disponivel: true, texto: string, modelo: string, custoCentavos: number | null }
 *   } TextoDoCopiloto
 * @typedef {{ disponivel: true, resumo: string, modelo: string, custoCentavos: number | null }
 *   } ResumoDoCopiloto
 */

/** @param {string} conversaId @param {string} acao */
const rota = (conversaId, acao) =>
  `/atendimento/conversas/${encodeURIComponent(conversaId)}/copiloto/${acao}`;

/**
 * O rascunho da próxima resposta (DONO e OPERADOR). 404 para conversa que o leitor não vê.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @returns {Promise<TextoDoCopiloto | CopilotoIndisponivel>}
 */
export function sugerirResposta(authApi, conversaId) {
  return authApi.post(rota(conversaId, 'sugestao'), {});
}

/**
 * O texto do campo revisado (ortografia, clareza e tom), sem mudar o sentido.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {string} texto
 * @returns {Promise<TextoDoCopiloto | CopilotoIndisponivel>}
 */
export function melhorarTexto(authApi, conversaId, texto) {
  return authApi.post(rota(conversaId, 'melhorar'), { texto });
}

/**
 * O resumo da conversa para quem vai atender. Não grava na ficha da pessoa.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @returns {Promise<ResumoDoCopiloto | CopilotoIndisponivel>}
 */
export function resumirConversa(authApi, conversaId) {
  return authApi.post(rota(conversaId, 'resumo'), {});
}

/**
 * Pergunta à base de conhecimento (S3-D06). Não envia nada ao cliente. 429 quando estoura o limite
 * de consultas.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {string} pergunta
 * @returns {Promise<{ disponivel: true, resposta: string, fonte: { documentos: object[] } }
 *   | CopilotoIndisponivel>}
 */
export function consultarBase(authApi, conversaId, pergunta) {
  return authApi.post(rota(conversaId, 'consulta'), { pergunta });
}
