/**
 * @file Linha de uma rotina na lista: título, selo Ativa/Desativada, versão, ferramentas, chave de
 * ativar e desativar, menu de ações e histórico recolhido.
 */
import { useId, useState } from 'react';
import { MoreHorizontal, Pencil, Trash2, Workflow } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Switch } from '@/components/ui/switch';

import { ROTAS_ATENDIMENTO } from '../../constants';
import { TEXTOS_FLUXO } from '../../lib/fluxo-da-rotina-textos';
import { TEXTOS_ROTINAS as T } from '../../lib/rotinas-textos';
import { HistoricoDaRotina } from './historico-da-rotina';

/**
 * @param {{
 *   rotina: import('../../api/rotinas.api').Rotina,
 *   ocupada: boolean,
 *   nomeDasFerramentas: (nome: string) => string,
 *   onAlternar: (rotina: object, ativa: boolean) => void,
 *   onEditar: (rotina: object) => void,
 *   onApagar: (rotina: object) => void,
 * }} props
 */
export function LinhaDaRotina({
  rotina,
  ocupada,
  nomeDasFerramentas,
  onAlternar,
  onEditar,
  onApagar,
}) {
  const idHistorico = useId();
  const navigate = useNavigate();
  const [historicoAberto, setHistoricoAberto] = useState(false);
  const ferramentas = rotina.ferramentas.map((item) => nomeDasFerramentas(item.nome)).join(', ');

  return (
    <li className="grid gap-2 px-5 py-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
            <span className="min-w-0 break-words">{rotina.titulo}</span>
            <Badge variant={rotina.ativa ? 'success' : 'outline'}>
              {rotina.ativa ? T.ativa : T.desativada}
            </Badge>
            <span className="text-xs font-normal text-muted-foreground tabular-nums">
              {T.versao(rotina.versao)}
            </span>
          </p>
          <p className="mt-1 text-sm break-words text-muted-foreground">
            <span className="font-medium">{T.quandoUsarRotulo}</span> {rotina.quandoUsar}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {ferramentas ? T.ferramentasDaRotina(ferramentas) : T.semFerramentas}
          </p>
        </div>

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
          <DropdownMenuContent align="end" className="w-40 ring-border">
            <DropdownMenuItem
              onClick={() =>
                navigate(
                  `${ROTAS_ATENDIMENTO.CONFIGURACOES}/rotinas/${encodeURIComponent(rotina.id)}/fluxo`,
                )
              }
            >
              <Workflow aria-hidden="true" />
              {TEXTOS_FLUXO.abrirFluxo}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onEditar(rotina)}>
              <Pencil aria-hidden="true" />
              {T.editar}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onApagar(rotina)}>
              <Trash2 aria-hidden="true" />
              {T.apagar}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="grid gap-2">
        <Button
          aria-controls={idHistorico}
          aria-expanded={historicoAberto}
          aria-label={T.historicoDaRotina(historicoAberto, rotina.titulo)}
          className="w-fit"
          onClick={() => setHistoricoAberto((aberto) => !aberto)}
          size="xs"
          type="button"
          variant="ghost"
        >
          {T.historico}
        </Button>
        <div hidden={!historicoAberto} id={idHistorico}>
          {historicoAberto && <HistoricoDaRotina id={rotina.id} titulo={rotina.titulo} />}
        </div>
      </div>
    </li>
  );
}
