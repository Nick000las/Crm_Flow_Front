/**
 * @file Bloco da base de conhecimento (lista de FAQ ou de dados fixos) com criar, editar e
 * excluir no menu "⋯", e os estados vazio e de limite.
 */
import { useState } from 'react';
import { BookOpenText, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { useExcluirItemDaBase } from '../../hooks/use-conhecimento';
import { quantidadeQueConta } from '../../lib/conhecimento';
import { TEXTOS_BASE as T } from '../../lib/conhecimento-textos';
import { DialogItemBase } from './dialog-item-base';

function LinhaDoItem({ tipo, item, onEditar, onExcluir }) {
  const titulo = item[tipo.campo1];

  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-sm font-medium text-foreground">
          <span className="min-w-0 break-words">{titulo}</span>
          {tipo.temAtivo && !item.ativo && <Badge variant="outline">{T.inativa}</Badge>}
        </p>
        <p className="mt-0.5 line-clamp-2 text-sm break-words whitespace-pre-line text-muted-foreground">
          {item[tipo.campo2]}
        </p>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={tipo.textos.acoes(titulo)}
          className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
        >
          <MoreHorizontal aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40 ring-border">
          <DropdownMenuItem onClick={() => onEditar(item)}>
            <Pencil aria-hidden="true" />
            {T.editar}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onExcluir(item)}>
            <Trash2 aria-hidden="true" />
            {T.excluir}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}

/**
 * @param {{
 *   tipo: import('../../lib/conhecimento').TipoDaBase,
 *   itens: object[],
 *   onAviso: (texto: string) => void,
 * }} props
 */
export function BlocoBase({ tipo, itens, onAviso }) {
  const [dialog, setDialog] = useState({ aberto: false, item: null, abertura: 0 });
  const [excluindo, setExcluindo] = useState(null);
  const excluir = useExcluirItemDaBase();
  const noLimite = quantidadeQueConta(tipo, itens) >= tipo.maximoDeItens;
  const titulo = tipo.textos.titulo;

  function abrir(item = null) {
    onAviso('');
    setDialog((atual) => ({ aberto: true, item, abertura: atual.abertura + 1 }));
  }

  async function confirmarExclusao() {
    await excluir.mutateAsync({ tipo: tipo.tipo, id: excluindo.id });
    onAviso(T.excluido);
  }

  const botaoNovo = (
    <Button disabled={noLimite} onClick={() => abrir(null)} type="button">
      <Plus aria-hidden="true" data-icon="inline-start" />
      {tipo.textos.novo}
    </Button>
  );

  return (
    <section aria-label={titulo} className="grid gap-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-foreground">{titulo}</h3>
          <p className="text-sm text-muted-foreground">{tipo.textos.descricao}</p>
        </div>
        {itens.length > 0 && botaoNovo}
      </div>

      {noLimite && itens.length > 0 && (
        <p className="text-xs text-muted-foreground">{T.limiteDeItens(tipo.maximoDeItens)}</p>
      )}

      {itens.length === 0 ? (
        <EmptyState
          description={tipo.textos.vazioDescricao}
          icon={BookOpenText}
          title={tipo.textos.vazioTitulo}
        >
          {botaoNovo}
        </EmptyState>
      ) : (
        <Card className="overflow-hidden" layout="plain">
          <ul className="divide-y divide-border">
            {itens.map((item) => (
              <LinhaDoItem
                item={item}
                key={item.id}
                onEditar={abrir}
                onExcluir={setExcluindo}
                tipo={tipo}
              />
            ))}
          </ul>
        </Card>
      )}

      <DialogItemBase
        abertura={dialog.abertura}
        item={dialog.item}
        onOpenChange={(aberto) => setDialog((atual) => ({ ...atual, aberto }))}
        onSalvo={onAviso}
        open={dialog.aberto}
        tipo={tipo}
      />

      <ModalPresence>
        {excluindo && (
          <ConfirmationDialog
            cancelLabel={T.cancelar}
            confirmLabel={tipo.textos.confirmarAcao}
            description={tipo.textos.confirmarDescricao(excluindo[tipo.campo1])}
            onClose={() => setExcluindo(null)}
            onConfirm={confirmarExclusao}
            pendingLabel={T.excluindo}
            title={tipo.textos.confirmarTitulo}
          />
        )}
      </ModalPresence>
    </section>
  );
}
