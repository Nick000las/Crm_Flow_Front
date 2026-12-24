/**
 * @file Os três passos que faltam para a agenda oferecer horários (quem atende, serviço e
 * expediente), e qual é o próximo.
 */
import { ABAS_DO_CADASTRO } from '../constants.js';

/**
 * O serviço só conta com alguém ativo que o atenda; o expediente, com quem atende algum serviço (antes
 * de existir serviço, vale o de qualquer um).
 *
 * @param {{
 *   recursos: { id: string, ativo: boolean }[],
 *   servicos: { ativo: boolean, recursoIds: string[] }[],
 *   comExpediente: string[],
 * }} cadastro `comExpediente`: ids de quem tem ao menos um turno na semana
 * @returns {{ aba: string, feito: boolean }[]}
 */
export function passosDoCadastro({ recursos, servicos, comExpediente }) {
  const ativos = new Set(recursos.filter(({ ativo }) => ativo).map(({ id }) => id));
  const atendem = new Set(
    servicos
      .filter(({ ativo }) => ativo)
      .flatMap(({ recursoIds }) => recursoIds)
      .filter((id) => ativos.has(id)),
  );
  const esperados = atendem.size > 0 ? atendem : ativos;

  return [
    { aba: ABAS_DO_CADASTRO.RECURSOS, feito: ativos.size > 0 },
    { aba: ABAS_DO_CADASTRO.SERVICOS, feito: atendem.size > 0 },
    { aba: ABAS_DO_CADASTRO.EXPEDIENTE, feito: comExpediente.some((id) => esperados.has(id)) },
  ];
}

/** O primeiro que falta; `null` com tudo pronto. @param {{ aba: string, feito: boolean }[]} passos */
export const proximoPasso = (passos) => passos.find(({ feito }) => !feito) ?? null;
