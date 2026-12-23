/**
 * @file Selo do estado de um template (Rascunho, Pendente, Aprovado, Rejeitado, Pausado, Desativado).
 */
import { Badge } from '@/components/ui/badge';

import { SELOS_DO_TEMPLATE } from '../constants';

export function SeloDoTemplate({ estado }) {
  const selo = SELOS_DO_TEMPLATE[estado] ?? { rotulo: estado, variante: 'secondary' };

  return <Badge variant={selo.variante}>{selo.rotulo}</Badge>;
}
