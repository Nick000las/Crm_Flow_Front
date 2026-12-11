/**
 * @file Tabela de canais WhatsApp configurados na empresa, com edição e troca de estado.
 */
import { useId } from 'react';
import { Link2, MoreHorizontal, Pencil, Power, PowerOff } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import { ESTADOS_CANAL } from '../constants';
import { useAtualizarCanal } from '../hooks/use-canais';
import { acoesDeEstado, erroDoCanal, rotuloDaAcao } from '../lib/canais';
import { TEXTOS_CANAIS as T } from '../lib/canais-textos';
import { TEXTOS_LINK_WHATSAPP as TL } from '../lib/link-whatsapp-textos';
import { SeloEstadoCanal } from './selo-estado-canal';

function LinhaCanal({ canal, onEditar, onGerarLink, onAviso }) {
  const atualizar = useAtualizarCanal();
  const erroId = useId();
  const { porCampo, geral } = erroDoCanal(atualizar.error);
  const mensagemErro = porCampo.estado ?? Object.values(porCampo)[0] ?? geral?.message;
  const descricao = mensagemErro ? erroId : undefined;

  function mudarPara(estado) {
    atualizar.reset();
    onAviso('');

    atualizar.mutate(
      { id: canal.id, parcial: { estado } },
      {
        onSuccess: () => onAviso(estado === ESTADOS_CANAL.ATIVO ? T.ativado : T.desativado),
      },
    );
  }

  return (
    <TableRow>
      <TableCell className="font-medium">
        <button
          type="button"
          onClick={() => onEditar(canal)}
          className="cursor-pointer rounded-sm text-left outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          {canal.nome}
        </button>
      </TableCell>
      <TableCell className="tabular-nums">{canal.numeroExibicao || '—'}</TableCell>
      <TableCell className="hidden font-mono text-xs text-muted-foreground tabular-nums md:table-cell">
        {canal.phoneNumberId}
      </TableCell>
      <TableCell>
        <SeloEstadoCanal estado={canal.estado} />
      </TableCell>
      <TableCell className="hidden md:table-cell">
        <Badge variant={canal.tokenConfigurado ? 'secondary' : 'outline'}>
          {canal.tokenConfigurado ? T.sim : T.nao}
        </Badge>
      </TableCell>
      <TableCell className="text-right">
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-describedby={descricao}
            aria-label={`Ações do canal ${canal.nome}`}
            disabled={atualizar.isPending}
            className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
          >
            <MoreHorizontal aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 ring-border">
            <DropdownMenuItem onClick={() => onEditar(canal)}>
              <Pencil aria-hidden="true" />
              {T.editar}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onGerarLink(canal)}>
              <Link2 aria-hidden="true" />
              {TL.acao}
            </DropdownMenuItem>
            {acoesDeEstado(canal).map((estado) => (
              <DropdownMenuItem key={estado} onClick={() => mudarPara(estado)}>
                {estado === ESTADOS_CANAL.ATIVO ? (
                  <Power aria-hidden="true" />
                ) : (
                  <PowerOff aria-hidden="true" />
                )}
                {rotuloDaAcao(estado)}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        {mensagemErro && (
          <p className="mt-1.5 text-right text-xs text-destructive" id={erroId} role="alert">
            {mensagemErro}
          </p>
        )}
      </TableCell>
    </TableRow>
  );
}

/**
 * @param {{
 *   canais: import('../api/canais.api').Canal[],
 *   onEditar: (canal: import('../api/canais.api').Canal) => void,
 *   onGerarLink: (canal: import('../api/canais.api').Canal) => void,
 *   onAviso: (texto: string) => void,
 * }} props
 */
export function TabelaCanais({ canais, onEditar, onGerarLink, onAviso }) {
  return (
    <Card className="theme-data-table overflow-x-auto" layout="plain">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">{T.colunaNome}</TableHead>
            <TableHead scope="col">{T.colunaNumero}</TableHead>
            <TableHead className="hidden md:table-cell" scope="col">
              {T.colunaPhoneNumberId}
            </TableHead>
            <TableHead scope="col">{T.colunaEstado}</TableHead>
            <TableHead className="hidden md:table-cell" scope="col">
              {T.colunaToken}
            </TableHead>
            <TableHead className="w-12 text-right" scope="col">
              <span className="sr-only">{T.colunaAcoes}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {canais.map((canal) => (
            <LinhaCanal
              canal={canal}
              key={canal.id}
              onAviso={onAviso}
              onEditar={onEditar}
              onGerarLink={onGerarLink}
            />
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
