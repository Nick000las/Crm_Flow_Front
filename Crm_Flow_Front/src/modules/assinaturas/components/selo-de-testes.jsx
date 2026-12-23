/**
 * @file O selo do Asaas de testes (M9.3): nada do que é cobrado ali é dinheiro de verdade.
 */
import { Badge } from '@/components/ui/badge';

import { useOpcoes } from '../hooks/use-assinaturas';
import { situacaoDoAsaas } from '../lib/asaas';

export function SeloDeTestes() {
  const opcoes = useOpcoes();

  return (
    situacaoDoAsaas(opcoes.data).deTestes && <Badge variant="warning">Ambiente de testes</Badge>
  );
}
