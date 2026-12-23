/**
 * @file O exemplo da prévia da regra do Asaas (M9.3): quando o link vai e quando o cartão é cobrado. As
 * datas vêm do back.
 */
import { LinhaDoTempo } from './linha-do-tempo';

/** @param {{ exemplo: { vencimento: string, enviadaEm: string, tentativasNoCartao: string[] } }} props */
export function ExemploDaCobranca({ exemplo }) {
  const { vencimento, enviadaEm, tentativasNoCartao } = exemplo;

  return (
    <LinhaDoTempo
      linhas={[
        ['Link enviado por e-mail', [enviadaEm]],
        ['Vencimento', [vencimento]],
        tentativasNoCartao.length > 0 && [
          'Tentativas no cartão, enquanto for recusado',
          tentativasNoCartao,
        ],
      ]}
    />
  );
}
