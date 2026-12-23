/**
 * @file O exemplo da prévia da régua (M9.4): o que acontece, em que dia, com uma cobrança. As datas vêm
 * do back.
 */
import { LinhaDoTempo } from './linha-do-tempo';

/** @param {{ exemplo: { vencimento: string, avisos: string[], inadimplenteEm: string | null, suspensaEm: string | null } }} props */
export function ExemploDaRegua({ exemplo }) {
  const { vencimento, avisos, inadimplenteEm, suspensaEm } = exemplo;

  return (
    <LinhaDoTempo
      linhas={[
        ['Vencimento', [vencimento]],
        [avisos.length === 1 ? 'Aviso por e-mail' : 'Avisos por e-mail', avisos],
        inadimplenteEm && ['Fica inadimplente', [inadimplenteEm]],
        suspensaEm && ['Acesso suspenso', [suspensaEm]],
      ]}
    />
  );
}
