/**
 * @file Linha de uma rotina na lista: título, quando usar, ações, chave de ativar e desativar e o menu
 * com Editar (o texto), Histórico, Desenho (avançado) e Excluir.
 */
import { useState } from 'react';
import { History, MoreHorizontal, Pencil, Trash2, Workflow } from 'lucide-react';

import { ItemRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Switch } from '@/components/ui/switch';

import { TEXTOS_ROTINAS as T } from '../../lib/rotinas-textos';
import { HistoricoDaRotina } from './historico-da-rotina';

/**
 * @param {{
 *   rotina: import('../../api/rotinas.api').Rotina,
 *   ocupada: boolean,
 *   nomeDasFerramentas: (nome: string) => string,
 *   onAlternar: (rotina: object, ativa: boolean) => void,
 *   onEditar: (rotina: object) => void,
 *   onEditarDesenho: (rotina: object) => void,
 *   onApagar: (rotina: object) => void,
 * }} props
 */
export function LinhaDaRotina({
  rotina,
  ocupada,
  nomeDasFerramentas,
  onAlternar,
  onEditar,
  onEditarDesenho,
  onApagar,
}) {
  const [historicoAberto, setHistoricoAberto] = useState(false);
  const ferramentas = rotina.ferramentas.map((item) => nomeDasFerramentas(item.nome)).join(', ');

  return (
    <ItemRecolhivel as="li" data-item-animado={rotina.id}>
      <div className="px-5 py-4">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium break-words text-foreground">{rotina.titulo}</p>
            <p className="mt-1 text-sm break-words text-muted-foreground">
              <span className="font-medium">{T.quandoUsarRotulo}</span> {rotina.quandoUsar}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {ferramentas ? T.ferramentasDaRotina(ferramentas) : T.semFerramentas}
            </p>
          </div>

          <div className="-my-1.5 flex items-center gap-2">
            <Switch
              aria-label={T.alternarAtiva(rotina.titulo)}
              checked={rotina.ativa}
              disabled={ocupada}
              onCheckedChange={(marcado) => onAlternar(rotina, Boolean(marcado))}
            />

            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={T.acoesDaRotina(rotina.titulo)}
                className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
              >
                <MoreHorizontal aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52 ring-border">
                <DropdownMenuItem onClick={() => onEditar(rotina)}>
                  <Pencil aria-hidden="true" />
                  {T.editar}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setHistoricoAberto((aberto) => !aberto)}>
                  <History aria-hidden="true" />
                  {historicoAberto ? T.fecharHistorico : T.historico}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onEditarDesenho(rotina)}>
                  <Workflow aria-hidden="true" />
                  {T.editarDesenho}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onApagar(rotina)} variant="destructive">
                  <Trash2 aria-hidden="true" />
                  {T.apagar}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <Recolhivel aberto={historicoAberto}>
          <div className="pt-2">
            <HistoricoDaRotina id={rotina.id} titulo={rotina.titulo} />
          </div>
        </Recolhivel>
      </div>
    </ItemRecolhivel>
  );
}
