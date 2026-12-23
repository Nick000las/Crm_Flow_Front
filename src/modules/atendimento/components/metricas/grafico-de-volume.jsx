/**
 * @file Gráfico de barras do volume (por dia ou por hora) com duas séries, conversas abertas e
 * mensagens do cliente. Acessível: o gráfico é uma imagem com resumo em texto (total e pico) e os
 * mesmos números ficam numa tabela que se abre abaixo; a legenda e a dica nomeiam cada série, então
 * a cor nunca é a única pista.
 */
import { useId } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import { textoDoNumero } from '../../lib/metricas';
import { TEXTOS_METRICAS as T } from '../../lib/metricas-textos';

const COR_CONVERSAS = 'var(--info)';
const COR_MENSAGENS = 'var(--success)';
/** Em número, não em 100%: com a tela escondida na troca de rota, o Recharts avisava altura zero. */
const ALTURA = 224;
const TICK = {
  fill: 'var(--muted-foreground)',
  fontSize: 11,
  style: { fontFamily: 'var(--font-sans)', fontVariantNumeric: 'tabular-nums' },
};

function Dica({ active, payload }) {
  const ponto = active ? payload?.[0]?.payload : null;

  if (!ponto) {
    return null;
  }

  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-medium">{ponto.legivel}</p>
      <p className="tabular-nums">
        {T.serieConversas}: {textoDoNumero(ponto.conversas)}
      </p>
      <p className="tabular-nums">
        {T.serieMensagens}: {textoDoNumero(ponto.mensagensRecebidas)}
      </p>
    </div>
  );
}

/**
 * @param {{
 *   titulo: string, colunaRotulo: string,
 *   pontos: { chave: string, rotulo: string, legivel: string, conversas: number, mensagensRecebidas: number }[],
 * }} props
 */
export function GraficoDeVolume({ titulo, colunaRotulo, pontos }) {
  const idTitulo = useId();
  const totalConversas = pontos.reduce((soma, p) => soma + p.conversas, 0);
  const totalMensagens = pontos.reduce((soma, p) => soma + p.mensagensRecebidas, 0);
  const pico = pontos.reduce(
    (maior, p) => (p.mensagensRecebidas > (maior?.mensagensRecebidas ?? 0) ? p : maior),
    null,
  );
  const resumo = T.graficoDescricao(
    titulo,
    T.graficoTotal(textoDoNumero(totalConversas), textoDoNumero(totalMensagens)),
    pico ? T.graficoPico(pico.legivel, textoDoNumero(pico.mensagensRecebidas)) : '',
  );

  return (
    <section aria-labelledby={idTitulo} className="grid gap-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold" id={idTitulo}>
          {titulo}
        </h2>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-sm"
              style={{ background: COR_CONVERSAS }}
            />
            {T.serieConversas}
          </li>
          <li className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-sm"
              style={{ background: COR_MENSAGENS }}
            />
            {T.serieMensagens}
          </li>
        </ul>
      </div>

      <div aria-label={resumo} role="img" style={{ height: ALTURA }}>
        <ResponsiveContainer height={ALTURA} width="100%">
          <BarChart
            accessibilityLayer={false}
            data={pontos}
            margin={{ top: 4, right: 4, left: -16, bottom: 0 }}
          >
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis
              axisLine={false}
              dataKey="rotulo"
              // Mostra só as datas que cabem na largura, sem sobrepor.
              interval="preserveStartEnd"
              minTickGap={12}
              tick={TICK}
              tickLine={false}
            />
            <YAxis allowDecimals={false} axisLine={false} tick={TICK} tickLine={false} width={40} />
            <Tooltip content={<Dica />} cursor={{ fill: 'var(--muted)', opacity: 0.4 }} />
            <Bar
              dataKey="conversas"
              fill={COR_CONVERSAS}
              isAnimationActive={false}
              radius={[3, 3, 0, 0]}
            />
            <Bar
              dataKey="mensagensRecebidas"
              fill={COR_MENSAGENS}
              isAnimationActive={false}
              radius={[3, 3, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <details className="text-sm">
        <summary className="cursor-pointer text-xs font-medium text-muted-foreground">
          {T.verEmTabela}
        </summary>
        <div className="theme-data-table mt-2 max-h-72 overflow-auto">
          <Table aria-label={`${titulo}: tabela`}>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">{colunaRotulo}</TableHead>
                <TableHead className="text-right" scope="col">
                  {T.serieConversas}
                </TableHead>
                <TableHead className="text-right" scope="col">
                  {T.serieMensagens}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pontos.map((p) => (
                <TableRow key={p.chave}>
                  <TableCell className="text-xs">{p.legivel}</TableCell>
                  <TableCell className="text-right text-xs tabular-nums">{p.conversas}</TableCell>
                  <TableCell className="text-right text-xs tabular-nums">
                    {p.mensagensRecebidas}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </details>
    </section>
  );
}
