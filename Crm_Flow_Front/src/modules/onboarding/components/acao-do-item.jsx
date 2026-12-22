/**
 * @file Ação de um item pendente do checklist (M3): "Ir" para a tela dele, com o destaque do guia, ou
 * o motivo de não haver botão. Usada no guia e no roteiro do assistente.
 */
import { ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { modulosVisiveis, temPaginaVisivel } from '@/lib/modules-registry';
import { itemDoGuia } from '@/lib/onboarding';

/** @param {{ chave: string }} props */
export function AcaoDoItem({ chave }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const info = itemDoGuia(chave);

  if (chave === 'usuario_convidado') {
    return (
      <span className="max-w-56 text-xs text-muted-foreground">
        Peça ao suporte do Matiz para incluir outra pessoa.
      </span>
    );
  }

  if (!info.rota || !temPaginaVisivel(modulosVisiveis(user), info.pagina)) {
    return <span className="text-xs text-muted-foreground">Tela não liberada na sua conta</span>;
  }

  return (
    <Button
      aria-label={`Ir: ${info.rotulo}`}
      onClick={() => navigate(info.rota, { state: { guia: chave } })}
      size="sm"
      type="button"
      variant="outline"
    >
      Ir
      <ArrowRight aria-hidden="true" />
    </Button>
  );
}
