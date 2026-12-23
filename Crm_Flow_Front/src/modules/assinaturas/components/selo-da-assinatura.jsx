/**
 * @file Situação de uma assinatura (M9.2).
 */
import { Badge } from '@/components/ui/badge';

import { situacaoDaAssinatura } from '../lib/ciclo';

/** @param {{ situacao: string }} props */
export function SeloDaAssinatura({ situacao }) {
  const { rotulo, variante } = situacaoDaAssinatura(situacao);

  return <Badge variant={variante}>{rotulo}</Badge>;
}
