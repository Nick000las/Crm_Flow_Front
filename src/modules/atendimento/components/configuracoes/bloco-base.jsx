/**
 * @file Bloco da base de conhecimento (lista de perguntas ou de informações da empresa) com criar, editar e
 * excluir no menu "⋯", e os estados vazio e de limite.
 */
import { useState } from 'react';
import { BookOpenText, HelpCircle, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { ModalPresence } from '@/components/motion/modal-presence';
import { TextoCortado } from '@/components/texto-cortado';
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
    <li className="flex items-start gap-3 px-5 py-3.5" data-item-animado={item.id}>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-sm font-medium text-foreground">
          <span className="min-w-0 break-words">{titulo}</span>
          {tipo.temAtivo && !item.ativo && <Badge variant="outline">{T.inativa}</Badge>}
        </p>
        <TextoCortado
          as="p"
          className="mt-0.5 line-clamp-2 text-sm break-words whitespace-pre-line text-muted-foreground"
        >
          {item[tipo.campo2]}
        </TextoCortado>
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
          <DropdownMenuItem onClick={() => onExcluir(item)} variant="destructive">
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
  const usados = quantidadeQueConta(tipo, itens);
  const noLimite = usados >= tipo.maximoDeItens;
  const titulo = tipo.textos.titulo;
  const IconeVazio = tipo.temAtivo ? HelpCircle : BookOpenText;

  function abrir(item = null) {
    onAviso('');
    setDialog((atual) => ({ aberto: true, item, abertura: atual.abertura + 1 }));
  }

  async function confirmarExclusao() {
    await excluir.mutateAsync({ tipo: tipo.tipo, id: excluindo.id });
    onAviso(T.excluido);
  }

  const botaoNovo = (
    <Button disabled={noLimite} onClick={() => abrir(null)} size="sm" type="button">
      <Plus aria-hidden="true" data-icon="inline-start" />
      {tipo.textos.novo}
    </Button>
  );

  return (
    <Card as="section" aria-label={titulo} className="overflow-hidden p-0" layout="plain">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div className="min-w-0 grid gap-0.5">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-foreground">{titulo}</h3>
            <span className="text-xs text-muted-foreground tabular-nums">
              {usados}/{tipo.maximoDeItens}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">{tipo.textos.descricao}</p>
        </div>
        {itens.length > 0 && botaoNovo}
      </div>

      {noLimite && itens.length > 0 && (
        <p className="border-b border-border bg-surface/60 px-5 py-2 text-xs text-muted-foreground">
          {T.limiteDeItens(tipo.maximoDeItens)}
        </p>
      )}

      {itens.length === 0 ? (
        <EmptyState
          className="rounded-none border-0 bg-transparent px-5 py-10"
          description={tipo.textos.vazioDescricao}
          icon={IconeVazio}
          title={tipo.textos.vazioTitulo}
        >
          {botaoNovo}
        </EmptyState>
      ) : (
        <ListaAnimada className="divide-y divide-border" ordem={itens.map((item) => item.id)}>
          {itens.map((item) => (
            <LinhaDoItem
              item={item}
              key={item.id}
              onEditar={abrir}
              onExcluir={setExcluindo}
              tipo={tipo}
            />
          ))}
        </ListaAnimada>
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
    </Card>
  );
}
