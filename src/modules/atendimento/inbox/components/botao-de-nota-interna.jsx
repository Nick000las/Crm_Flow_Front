/**
 * @file Botão "Nota interna" do compositor (S2-G03, INB-06): abre o diálogo da nota que só a
 * equipe vê. Vale também com a janela de 24 h fechada, porque nada é enviado ao cliente.
 */
import { useState } from 'react';
import { StickyNote } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { TEXTOS_NOTAS as T } from '../lib/notas-textos';
import { NotaInternaDialog } from './nota-interna-dialog';

/** @param {{ conversaId: string, onSalva?: () => void }} props */
export function BotaoDeNotaInterna({ conversaId, onSalva }) {
  const [aberto, setAberto] = useState(false);

  return (
    <>
      {/* Com o texto à vista: nota interna não pode ser confundida com a resposta. */}
      <Button
        aria-label={T.botaoAria}
        className="h-9"
        onClick={() => setAberto(true)}
        size="sm"
        type="button"
        variant="ghost"
      >
        <StickyNote aria-hidden="true" data-icon="inline-start" />
        {T.botao}
      </Button>
      <NotaInternaDialog
        conversaId={conversaId}
        onOpenChange={setAberto}
        onSalva={onSalva}
        open={aberto}
      />
    </>
  );
}
