/**
 * @file "Transferir o que ficou com ela" (U2): só aparece se quem já saiu ainda tem algo aberto. A
 * conta só é pedida quando a linha aparece na tela.
 */
import { Button } from '@/components/ui/button';
import { useVisivelUmaVez } from '@/hooks/use-visivel-uma-vez';

import { useEmAberto } from '../hooks/use-equipe';

/**
 * @param {{ pessoa: import('../api/equipe.api').Pessoa, onTransferir: () => void,
 *   linha: import('react').RefObject<HTMLTableRowElement | null> }} props `linha`: no celular, a
 *   coluna das ações começa fora da tela
 */
export function BotaoTransferir({ pessoa, linha, onTransferir }) {
  const visivel = useVisivelUmaVez(linha);
  const emAberto = useEmAberto(pessoa, { enabled: visivel });

  if (!(emAberto.data?.total > 0)) {
    return null;
  }

  return (
    <Button onClick={onTransferir} size="sm" type="button" variant="outline">
      Transferir o que ficou
      <span className="sr-only"> com {pessoa.nome}</span>
    </Button>
  );
}
