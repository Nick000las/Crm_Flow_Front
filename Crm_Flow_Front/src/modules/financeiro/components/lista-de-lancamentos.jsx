/**
 * @file Os lançamentos da página: tabela e, no celular, cartões com valor e situação à vista.
 */
import { RotateCcw } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useTelaEstreita } from '@/hooks/use-tela-estreita';
import { textoDeCentavos } from '@/lib/dinheiro';
import { formatarMomento } from '@/lib/status-plataforma';

import {
  contraparteDoLancamento,
  descreverSerie,
  formatarDia,
  NATUREZAS,
  rotuloDaCategoria,
  STATUS_LANCAMENTO,
} from '../lib/financeiro';

function Selos({ lancamento }) {
  const status = STATUS_LANCAMENTO[lancamento.status];

  return (
    <div className="flex flex-wrap gap-1">
      {status && <Badge variant={status.variante}>{status.rotulo}</Badge>}
      {lancamento.atrasado && <Badge variant="destructive">Atrasado</Badge>}
    </div>
  );
}

/** A situação ou, na lixeira, quando foi excluído e o botão de restaurar. */
function Situacao({ lancamento, naLixeira, restaurando, onRestaurar }) {
  if (!naLixeira) {
    return <Selos lancamento={lancamento} />;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs text-muted-foreground">
        {formatarMomento(lancamento.excluidoEm)}
      </span>
      <Button
        className="relative z-10"
        disabled={restaurando}
        onClick={() => onRestaurar(lancamento.id)}
        size="sm"
        type="button"
        variant="outline"
      >
        <RotateCcw aria-hidden="true" />
        Restaurar
      </Button>
    </div>
  );
}

const detalheDaSerie = (lancamento, naLixeira) =>
  [naLixeira && NATUREZAS[lancamento.natureza], descreverSerie(lancamento.serie)]
    .filter(Boolean)
    .join(' · ');

function Cartao({ lancamento, naLixeira, onAbrir, ...situacao }) {
  const contraparte = contraparteDoLancamento(lancamento);
  const detalhe = detalheDaSerie(lancamento, naLixeira);
  // Sem baixa, o saldo é o próprio valor; quitado, a situação já diz.
  const parcial =
    lancamento.saldoCentavos > 0 && lancamento.saldoCentavos !== lancamento.valorCentavos;

  return (
    <li className="relative grid min-w-0 gap-2 rounded-xl border border-border bg-card p-3">
      <div className="flex items-start justify-between gap-3">
        {/* O `after` leva o toque ao cartão inteiro. */}
        <Button
          className="h-auto min-w-0 shrink justify-start p-0 text-left font-medium wrap-anywhere whitespace-normal after:absolute after:inset-0 after:rounded-xl"
          onClick={() => onAbrir(lancamento.id)}
          type="button"
          variant="link"
        >
          {lancamento.descricao}
        </Button>
        <div className="shrink-0 text-right tabular-nums">
          <p className="font-semibold">{textoDeCentavos(lancamento.valorCentavos)}</p>
          {parcial && (
            <p className="text-xs text-muted-foreground">
              Saldo {textoDeCentavos(lancamento.saldoCentavos)}
            </p>
          )}
        </div>
      </div>
      <p className="text-xs wrap-anywhere text-muted-foreground">
        {[`Vence ${formatarDia(lancamento.vencimento)}`, contraparte].filter(Boolean).join(' · ')}
      </p>
      <p className="text-xs wrap-anywhere text-muted-foreground">
        {[rotuloDaCategoria(lancamento), detalhe].filter(Boolean).join(' · ')}
      </p>
      <Situacao lancamento={lancamento} naLixeira={naLixeira} {...situacao} />
    </li>
  );
}

/**
 * @param {{
 *   itens: object[],
 *   rotulo: string,
 *   rotuloDaContraparte: string,
 *   naLixeira: boolean,
 *   restaurando: boolean,
 *   onAbrir: (id: string) => void,
 *   onRestaurar: (id: string) => void,
 * }} props
 */
export function ListaDeLancamentos({
  itens,
  rotulo,
  rotuloDaContraparte,
  naLixeira,
  restaurando,
  onAbrir,
  onRestaurar,
}) {
  const telaEstreita = useTelaEstreita();
  const situacao = { naLixeira, restaurando, onRestaurar };

  if (telaEstreita) {
    return (
      <ul aria-label={rotulo} className="grid grid-cols-1 gap-2">
        {itens.map((item) => (
          <Cartao key={item.id} lancamento={item} onAbrir={onAbrir} {...situacao} />
        ))}
      </ul>
    );
  }

  return (
    <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
      <Table aria-label={rotulo}>
        <TableHeader>
          <TableRow>
            <TableHead data-coluna-auxiliar scope="col">
              Vencimento
            </TableHead>
            <TableHead scope="col">Descrição</TableHead>
            <TableHead scope="col">{rotuloDaContraparte}</TableHead>
            <TableHead scope="col">Categoria</TableHead>
            <TableHead className="text-right" scope="col">
              Valor
            </TableHead>
            <TableHead className="text-right" scope="col">
              Saldo
            </TableHead>
            <TableHead scope="col">{naLixeira ? 'Excluído em' : 'Situação'}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {itens.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="whitespace-nowrap tabular-nums" data-coluna-auxiliar>
                {formatarDia(item.vencimento)}
              </TableCell>
              <TableCell>
                <Button
                  className="h-auto p-0 text-left font-medium whitespace-normal"
                  onClick={() => onAbrir(item.id)}
                  type="button"
                  variant="link"
                >
                  {item.descricao}
                </Button>
                <p className="text-xs text-muted-foreground">{detalheDaSerie(item, naLixeira)}</p>
              </TableCell>
              <TableCell className="max-w-48 truncate">
                {contraparteDoLancamento(item) ?? '—'}
              </TableCell>
              <TableCell>{rotuloDaCategoria(item)}</TableCell>
              <TableCell className="text-right tabular-nums">
                {textoDeCentavos(item.valorCentavos)}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {textoDeCentavos(item.saldoCentavos)}
              </TableCell>
              <TableCell>
                <Situacao lancamento={item} {...situacao} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
