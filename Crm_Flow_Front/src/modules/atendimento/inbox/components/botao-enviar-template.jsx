/**
 * @file Botão "Enviar template" do aviso de janela fechada (S1-F04), com o diálogo.
 */
import { useState } from 'react';
import { LayoutTemplate } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { TEXTOS_TEMPLATE_INBOX as T } from '../lib/template-inbox-textos';
import { EnviarTemplateDialog } from './enviar-template-dialog';

/** @param {{ conversaId: string }} props */
export function BotaoEnviarTemplate({ conversaId }) {
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <Button onClick={() => setAberto(true)} size="sm" type="button" variant="outline">
        <LayoutTemplate aria-hidden="true" data-icon="inline-start" />
        {T.abrir}
      </Button>
      <EnviarTemplateDialog conversaId={conversaId} onOpenChange={setAberto} open={aberto} />
    </>
  );
}
