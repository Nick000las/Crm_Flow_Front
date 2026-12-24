/**
 * @file Filtro de uma lista por cliente (M9.5): abre a busca num diálogo e mostra o escolhido.
 */
import { useState } from 'react';
import { Building2, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { useCliente } from '../hooks/use-assinaturas';
import { EscolherCliente } from './escolher-cliente';

/** @param {{ clienteId: string, onMudar: (clienteId: string) => void }} props `''`: todos */
export function FiltroDeCliente({ clienteId, onMudar }) {
  const [aberto, setAberto] = useState(false);
  const cliente = useCliente(clienteId);

  return (
    <div className="flex min-w-0 items-center gap-1">
      <Button
        className="min-w-0"
        onClick={() => setAberto(true)}
        type="button"
        variant={clienteId ? 'secondary' : 'outline'}
      >
        <Building2 aria-hidden="true" />
        <span className="truncate">
          {clienteId ? `Cliente: ${cliente.data?.nome ?? 'escolhido'}` : 'Todos os clientes'}
        </span>
      </Button>
      {clienteId && (
        <Button
          aria-label="Ver todos os clientes"
          onClick={() => onMudar('')}
          size="icon"
          type="button"
          variant="ghost"
        >
          <X aria-hidden="true" />
        </Button>
      )}
      <Dialog onOpenChange={setAberto} open={aberto}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Filtrar por cliente</DialogTitle>
            <DialogDescription>A lista mostra só as notas do cliente escolhido.</DialogDescription>
          </DialogHeader>
          <EscolherCliente
            clienteId=""
            erro={null}
            onMudar={(escolhido) => {
              setAberto(false);
              onMudar(escolhido);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
