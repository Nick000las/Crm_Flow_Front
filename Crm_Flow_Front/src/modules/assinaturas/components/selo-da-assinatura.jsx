/**
 * @file Situação de uma assinatura (M9.2 e M9.8).
 */
import { Badge } from '@/components/ui/badge';

import { seloDe } from '../lib/ciclo';

/** @param {{ assinatura: { situacao: string, migracao?: any } }} props */
export function SeloDaAssinatura({ assinatura }) {
  const { rotulo, variante } = seloDe(assinatura);

  return <Badge variant={variante}>{rotulo}</Badge>;
}
