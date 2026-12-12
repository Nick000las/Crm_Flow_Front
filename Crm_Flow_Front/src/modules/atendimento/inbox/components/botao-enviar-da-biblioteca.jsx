/**
 * @file Botão "Enviar da biblioteca" do compositor (S2-D01): abre o diálogo dos arquivos que o
 * dono marcou como enviáveis.
 */
import { useState } from 'react';
import { FolderOpen } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { TEXTOS_ARQUIVOS } from '../../lib/arquivos-enviaveis-textos';
import { EnviarDaBibliotecaDialog } from './enviar-da-biblioteca-dialog';

/** @param {{ conversaId: string, desabilitado?: boolean, onEnviado?: (nome: string) => void }} props */
export function BotaoEnviarDaBiblioteca({ conversaId, desabilitado = false, onEnviado }) {
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <Button
        aria-label={TEXTOS_ARQUIVOS.compositor.botao}
        disabled={desabilitado}
        onClick={() => setAberto(true)}
        size="icon"
        type="button"
        variant="ghost"
      >
        <FolderOpen aria-hidden="true" />
      </Button>
      <EnviarDaBibliotecaDialog
        conversaId={conversaId}
        onEnviado={onEnviado}
        onOpenChange={setAberto}
        open={aberto}
      />
    </>
  );
}
