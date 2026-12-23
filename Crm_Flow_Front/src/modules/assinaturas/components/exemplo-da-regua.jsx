/**
 * @file O exemplo da prévia da régua (M9.4): o que acontece, em que dia, com uma cobrança. As datas vêm
 * do back.
 */
import { formatarDia } from '@/modules/financeiro/lib/financeiro';

/** @param {{ exemplo: { vencimento: string, avisos: string[], inadimplenteEm: string | null, suspensaEm: string | null } }} props */
export function ExemploDaRegua({ exemplo }) {
  const { vencimento, avisos, inadimplenteEm, suspensaEm } = exemplo;
  const linhas = [
    [avisos.length === 1 ? 'Aviso por e-mail' : 'Avisos por e-mail', avisos.map(formatarDia)],
    inadimplenteEm && ['Fica inadimplente', [formatarDia(inadimplenteEm)]],
    suspensaEm && ['Acesso suspenso', [formatarDia(suspensaEm)]],
  ].filter(Boolean);

  return (
    <dl className="grid gap-2 rounded-lg border border-border p-3 text-sm">
      {[['Vencimento', [formatarDia(vencimento)]], ...linhas].map(([rotulo, dias]) => (
        <div className="flex flex-wrap justify-between gap-x-3" key={rotulo}>
          <dt className="text-muted-foreground">{rotulo}</dt>
          <dd className="font-medium tabular-nums">{dias.join(', ')}</dd>
        </div>
      ))}
    </dl>
  );
}
