/**
 * @file Views salvas do usuário. Aplicar substitui busca e filtro da URL; excluir pede
 * confirmação. Não há compartilhamento: são de quem salvou. Views do sistema (`sistema: true`,
 * ex.: "Esfriando" com `crm.inatividade`) vêm primeiro do back, com selo e sem excluir (o
 * DELETE delas é 400).
 */
import { useState } from 'react';
import { Bookmark, Save, Trash2 } from 'lucide-react';

import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { TextoCortado } from '@/components/texto-cortado';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

import { useViews } from '../hooks/use-views';
import { ExcluirViewDialog } from './excluir-view-dialog';
import { SalvarViewDialog } from './salvar-view-dialog';

const MENU_CLASS = 'w-56   ring-border';

/**
 * Views salvas do usuário. Aplicar substitui busca e filtro da URL;
 * excluir pede confirmação. Não há compartilhamento: são de quem salvou.
 * Views do sistema (`sistema: true`, ex.: "Esfriando" com `crm.inatividade`)
 * vêm primeiro do back, com selo e sem excluir (o DELETE delas é 400).
 *
 * @param {{
 *   visaoAtual: object,
 *   onAplicar: (filtros: object) => void,
 *   semSistema?: boolean,
 * }} props `visaoAtual` = filtro aplicado + `busca`, o que "Salvar" grava. `semSistema`: a tela já
 *   tem o atalho (o chip "Esfriando" em Leads)
 */
export function ViewsMenu({ visaoAtual, onAplicar, semSistema = false }) {
  const { data = [], isPending, error } = useViews();
  const views = semSistema ? data.filter((view) => !view.sistema) : data;
  const [salvando, setSalvando] = useState(false);
  const [viewAExcluir, setViewAExcluir] = useState(null);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          className={cn(
            buttonVariants({ variant: 'ghost', size: 'xs' }),
            'gap-1.5 text-muted-foreground hover:text-foreground',
          )}
        >
          <Bookmark aria-hidden="true" />
          Visões
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className={MENU_CLASS}>
          <DropdownMenuGroup>
            <DropdownMenuLabel>Visões salvas</DropdownMenuLabel>
            <AlturaNaTroca chave={isPending ? 'carregando' : views.length}>
              {isPending && <DropdownMenuItem disabled>Carregando…</DropdownMenuItem>}
              {error && <DropdownMenuItem disabled>Não foi possível carregar</DropdownMenuItem>}
              {!isPending && !error && views.length === 0 && (
                <DropdownMenuItem disabled>Nenhuma visão salva</DropdownMenuItem>
              )}
              {views.map((view) => (
                <div className="flex items-center gap-1" key={view.id}>
                  <DropdownMenuItem
                    className="min-w-0 flex-1"
                    onClick={() => onAplicar(view.filtros)}
                  >
                    <TextoCortado className="truncate">{view.nome}</TextoCortado>
                    {view.sistema && (
                      <span className="ml-auto text-3xs tracking-wide text-muted-foreground uppercase">
                        <span className="sr-only">, visão do </span>sistema
                      </span>
                    )}
                  </DropdownMenuItem>
                  {!view.sistema && (
                    <Button
                      aria-label={`Excluir visão ${view.nome}`}
                      className="shrink-0 text-muted-foreground hover:text-destructive"
                      onClick={() => setViewAExcluir(view)}
                      size="icon-xs"
                      title="Excluir visão"
                      type="button"
                      variant="ghost"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              ))}
            </AlturaNaTroca>
          </DropdownMenuGroup>

          <DropdownMenuSeparator />

          <DropdownMenuItem onClick={() => setSalvando(true)}>
            <Save aria-hidden="true" />
            Salvar visão atual…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <SalvarViewDialog filtros={visaoAtual} onOpenChange={setSalvando} open={salvando} />
      <ExcluirViewDialog
        onOpenChange={(aberto) => !aberto && setViewAExcluir(null)}
        view={viewAExcluir}
      />
    </>
  );
}
