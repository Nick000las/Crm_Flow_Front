/**
 * @file Cartão somente leitura de pendências de anonimização LGPD em retentativa automática.
 */
import { useEffect, useRef, useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { useLocation } from 'react-router-dom';

import { Card } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

import { usePendenciasAnonimizacao } from '../../hooks/use-pendencias-anonimizacao';
import {
  ANCORA_PENDENCIAS,
  linhasDasPendencias,
  mostraCartao,
} from '../../lib/pendencias-anonimizacao';
import { TEXTOS_PENDENCIAS_ANONIMIZACAO as T } from '../../lib/pendencias-anonimizacao-textos';

const ID_TITULO = 'pendencias-anonimizacao-titulo';

/**
 * Cartão só de leitura das pendências de anonimização (B8). Carregando, erro e
 * lista vazia não mostram nada: o cartão nunca atrapalha a tela de Privacidade.
 */
export function PendenciasAnonimizacao() {
  const { data, isSuccess } = usePendenciasAnonimizacao();
  const { hash, key: navegacao } = useLocation();
  const ref = useRef(null);
  // Uma vez por navegação (não por montagem): clicar no aviso de novo, já
  // nesta tela, é outra navegação e volta ao cartão.
  const focadoNa = useRef(null);
  const visivel = isSuccess && mostraCartao(data);
  // Só esmaece quando chega depois da tela; do cache, a troca de seção já anima.
  const [esperou] = useState(!isSuccess);
  const veioDoSino = hash === `#${ANCORA_PENDENCIAS}`;

  useEffect(() => {
    if (!visivel || !veioDoSino || focadoNa.current === navegacao || !ref.current) {
      return;
    }

    focadoNa.current = navegacao;
    ref.current.scrollIntoView({ block: 'start' });
    ref.current.focus({ preventScroll: true });
  }, [visivel, veioDoSino, navegacao]);

  if (!visivel) {
    return null;
  }

  return (
    <Card
      aria-labelledby={ID_TITULO}
      as="section"
      className={cn(
        'grid gap-4 border-warning/35 p-5 outline-none focus-visible:ring-2 focus-visible:ring-ring',
        esperou && 'flow-aparece',
      )}
      id={ANCORA_PENDENCIAS}
      layout="plain"
      ref={ref}
      tabIndex={-1}
    >
      <div className="flex items-start gap-2.5">
        <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
        <div className="grid gap-1">
          <h2 className="text-base font-semibold tracking-tight" id={ID_TITULO}>
            {T.titulo}
          </h2>
          <p className="text-sm text-muted-foreground">{T.descricao}</p>
        </div>
      </div>

      <div className="theme-data-table overflow-x-auto rounded-lg border border-border">
        <Table aria-label={T.ariaTabela}>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">{T.colunaModulo}</TableHead>
              <TableHead scope="col">{T.colunaDesde}</TableHead>
              <TableHead className="text-right" scope="col">
                {T.colunaTentativas}
              </TableHead>
              <TableHead scope="col">{T.colunaProximaTentativa}</TableHead>
              <TableHead scope="col">{T.colunaUltimoErro}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {linhasDasPendencias(data).map((linha) => (
              <TableRow key={linha.key}>
                <TableCell className="font-medium">{linha.modulo}</TableCell>
                <TableCell className="text-xs text-muted-foreground tabular-nums">
                  {linha.desde}
                </TableCell>
                <TableCell className="text-right text-xs tabular-nums">
                  {linha.tentativas}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground tabular-nums">
                  {linha.proximaTentativa}
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {linha.erro}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <p className="text-xs text-muted-foreground">{T.ajudaSuporte}</p>
    </Card>
  );
}
