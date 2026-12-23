/**
 * @file O que os formulários das operações na cobrança (M9.6) têm em comum: a cobrança em questão, o
 * motivo e o aviso.
 */
import { textoDeCentavos } from '@/lib/dinheiro';
import { CampoDeTextoLongo } from '@/modules/financeiro/components/campos';
import { formatarDia } from '@/modules/financeiro/lib/financeiro';

import { SUSPENSA, tipoDaCobranca } from '../lib/ciclo';
import { MOTIVO_MAX } from '../lib/contratacao';
import { textoDaSuspensao } from '../lib/pagamento';

/** @param {{ rotulo: string, centavos: number, cobranca: any, children?: import('react').ReactNode }} props */
export function ValorDaCobranca({ rotulo, centavos, cobranca, children }) {
  return (
    <div className="grid gap-0.5 rounded-xl border border-border bg-surface/60 px-4 py-3">
      <p className="text-xs text-muted-foreground">{rotulo}</p>
      <p className="text-2xl font-semibold tabular-nums">{textoDeCentavos(centavos)}</p>
      <p className="text-sm text-muted-foreground">
        {tipoDaCobranca(cobranca.tipo)} · vence em {formatarDia(cobranca.vencimento)}
      </p>
      {children}
    </div>
  );
}

/** @param {{ erro: string | null, value: string, onChange: (motivo: string) => void }} props */
export function CampoDoMotivo(props) {
  return (
    <CampoDeTextoLongo
      ajuda="Fica no histórico."
      id="cobranca-motivo"
      maxLength={MOTIVO_MAX}
      rotulo="Motivo"
      {...props}
    />
  );
}

export function Aviso({ children }) {
  return (
    <p className="rounded-lg border border-warning/25 bg-warning/15 px-3 py-2 text-sm">
      {children}
    </p>
  );
}

/** Só com a empresa suspensa. @param {{ assinatura: any }} props */
export function AvisoDeReativacao({ assinatura }) {
  if (assinatura.situacao !== SUSPENSA) {
    return null;
  }

  return (
    <Aviso>
      {assinatura.suspensaPor === 'master'
        ? `A empresa continua sem acesso. ${textoDaSuspensao(assinatura)}`
        : 'Se não sobrar nada vencido, a empresa suspensa volta a ter acesso. Pode levar instantes.'}
    </Aviso>
  );
}
