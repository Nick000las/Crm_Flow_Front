/**
 * @file Reenviar um convite (U1). O 429 com `Retry-After` trava só este botão, com a contagem.
 */
import { Button } from '@/components/ui/button';
import { useBloqueioDeTentativas } from '@/hooks/use-bloqueio-de-tentativas';
import { formatarContagem } from '@/lib/limite-tentativas';

import { reenviarConvite } from '../api/equipe.api';
import { useAcaoDaEquipe } from '../hooks/use-equipe';

/**
 * @param {{ id: string, quem: string, onFeito: () => void, onErro: (erro: any) => void }} props
 *   `onErro` recebe `null` ao tentar de novo
 */
export function BotaoReenviar({ id, quem, onFeito, onErro }) {
  const reenviar = useAcaoDaEquipe(reenviarConvite);
  const { bloqueado, restantes, bloquearSePreciso } = useBloqueioDeTentativas();

  function enviar() {
    onErro(null);

    reenviar.mutate(id, {
      onSuccess: onFeito,
      onError: (erro) => {
        // Sem o prazo é o limite do dia: esperar um minuto não adianta.
        if (erro.retryAfter) {
          bloquearSePreciso(erro);
        }

        onErro(erro);
      },
    });
  }

  return (
    <Button
      disabled={bloqueado}
      loading={reenviar.isPending}
      loadingText="Reenviando…"
      onClick={enviar}
      size="sm"
      type="button"
      variant="outline"
    >
      {bloqueado ? `Reenviar em ${formatarContagem(restantes)}` : 'Reenviar'}
      <span className="sr-only"> o convite de {quem}</span>
    </Button>
  );
}
