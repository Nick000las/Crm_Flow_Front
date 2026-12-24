/**
 * @file "Criar tarefa" da pessoa sem sair do painel do negócio: o mesmo diálogo das atividades, já
 * com o tipo escolhido.
 */
import { useState } from 'react';
import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { useTiposDeAtividade } from '../../hooks/use-atividades';
import { AtividadeDialog } from '../atividades/atividade-dialog';

/** @param {{ leadId: string, onCriada: (aviso: string) => void }} props */
export function CriarTarefa({ leadId, onCriada }) {
  const [aberto, setAberto] = useState(false);
  const tipos = useTiposDeAtividade({ enabled: aberto });

  return (
    <>
      <Button onClick={() => setAberto(true)} size="sm" type="button" variant="outline">
        <Plus aria-hidden="true" />
        Criar tarefa
      </Button>
      <AtividadeDialog
        erroDosTipos={tipos.error}
        leadId={leadId}
        onOpenChange={setAberto}
        onSalvo={onCriada}
        open={aberto}
        tarefa
        tipos={tipos.data}
      />
    </>
  );
}
