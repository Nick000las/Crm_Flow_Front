/**
 * @file Tabela de canais WhatsApp configurados na empresa, com edição e troca de estado.
 */
import { useId } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
import { SeloEstadoCanal } from './selo-estado-canal';

function LinhaCanal({ canal, onEditar, onAviso }) {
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
      <TableCell className="font-medium">{canal.nome}</TableCell>
      <TableCell className="tabular-nums">{canal.numeroExibicao || '—'}</TableCell>
      <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
        {canal.phoneNumberId}
      </TableCell>
      <TableCell>
        <SeloEstadoCanal estado={canal.estado} />
      </TableCell>
      <TableCell>
        <Badge variant={canal.tokenConfigurado ? 'secondary' : 'outline'}>
          {canal.tokenConfigurado ? T.sim : T.nao}
        </Badge>
      </TableCell>
      <TableCell className="text-right">
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button
            aria-describedby={descricao}
            disabled={atualizar.isPending}
            onClick={() => onEditar(canal)}
            size="sm"
            type="button"
            variant="outline"
          >
            {T.editar}
          </Button>
          {acoesDeEstado(canal).map((estado) => (
            <Button
              aria-describedby={descricao}
              key={estado}
              loading={atualizar.isPending}
              onClick={() => mudarPara(estado)}
              size="sm"
              type="button"
              variant="outline"
            >
              {rotuloDaAcao(estado)}
            </Button>
          ))}
        </div>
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
 *   onAviso: (texto: string) => void,
 * }} props
 */
export function TabelaCanais({ canais, onEditar, onAviso }) {
  return (
    <Card className="theme-data-table overflow-x-auto" layout="plain">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">{T.colunaNome}</TableHead>
            <TableHead scope="col">{T.colunaNumero}</TableHead>
            <TableHead scope="col">{T.colunaPhoneNumberId}</TableHead>
            <TableHead scope="col">{T.colunaEstado}</TableHead>
            <TableHead scope="col">{T.colunaToken}</TableHead>
            <TableHead className="text-right" scope="col">
              {T.colunaAcoes}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {canais.map((canal) => (
            <LinhaCanal canal={canal} key={canal.id} onAviso={onAviso} onEditar={onEditar} />
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
