/**
 * @file Botão "Nota interna" do compositor (S2-G03, INB-06): abre o diálogo da nota que só a
 * equipe vê. Vale também com a janela de 24 h fechada, porque nada é enviado ao cliente.
 */
import { useState } from 'react';
import { StickyNote } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { TEXTOS_NOTAS as T } from '../lib/notas-textos';
import { NotaInternaDialog } from './nota-interna-dialog';

/** @param {{ conversaId: string, onSalva?: () => void }} props */
export function BotaoDeNotaInterna({ conversaId, onSalva }) {
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <Tooltip>
        <TooltipTrigger render={<span className="inline-flex" />}>
          <Button
            aria-label={T.botaoAria}
            onClick={() => setAberto(true)}
            size="icon"
            type="button"
            variant="ghost"
          >
            <StickyNote aria-hidden="true" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{T.botao}</TooltipContent>
      </Tooltip>
      <NotaInternaDialog
        conversaId={conversaId}
        onOpenChange={setAberto}
        onSalva={onSalva}
        open={aberto}
      />
    </>
  );
}
