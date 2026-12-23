/**
 * @file Colunas por mês das métricas (M9.7), empilhadas quando há mais de uma série. O mês em andamento
 * fica com a cor mais fraca, e o incompleto leva asterisco. Os mesmos números estão na tabela da seção.
 */
import {
  Bar,
  BarChart,
  CartesianGrid,
  Rectangle,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { rotuloDoMes } from '@/modules/crm/lib/forecast-textos';

import { selosDoMes } from '../../lib/metricas';

const COR_GRADE = 'var(--border)';
const OPACIDADE_EM_ANDAMENTO = 0.5;

const TICK = {
  fill: 'var(--muted-foreground)',
  fontSize: 11,
  style: { fontFamily: 'var(--font-sans)', fontVariantNumeric: 'tabular-nums' },
};

const moedaCompacta = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  maximumFractionDigits: 1,
});

function Coluna(props) {
  return (
    <Rectangle {...props} fillOpacity={props.payload.mes.fechado ? 1 : OPACIDADE_EM_ANDAMENTO} />
  );
}

function Dica({ active, payload, linhasDe }) {
  const mes = active ? payload?.[0]?.payload?.mes : null;

  if (!mes) {
    return null;
  }

  return (
    <div className="grid min-w-44 gap-1.5 rounded-xl border border-border bg-popover p-3 text-xs text-popover-foreground shadow-lg">
      <p className="font-medium">
        {[rotuloDoMes(mes.mes), ...selosDoMes(mes).map(({ rotulo }) => rotulo.toLowerCase())].join(
          ', ',
        )}
      </p>
      <dl className="grid gap-1">
        {linhasDe(mes).map(([rotulo, texto]) => (
          <div className="flex justify-between gap-4" key={rotulo}>
            <dt className="text-muted-foreground">{rotulo}</dt>
            <dd className="font-medium tabular-nums">{texto}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Legenda({ series, pontos }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {series.length > 1 &&
        series.map(({ chave, rotulo, cor }) => (
          <li className="flex items-center gap-1.5" key={chave}>
            <span aria-hidden="true" className="size-2.5 rounded-xs" style={{ background: cor }} />
            {rotulo}
          </li>
        ))}
      {pontos.some(({ mes }) => !mes.fechado) && <li>Cor mais fraca: mês em andamento</li>}
      {pontos.some(({ mes }) => mes.parcial) && (
        <li>* Mês incompleto: o registro começou no meio dele</li>
      )}
    </ul>
  );
}

/**
 * @param {{ titulo: string, pontos: NonNullable<ReturnType<typeof import('../../lib/metricas').pontosDoGrafico>>,
 *   series: readonly { chave: string, rotulo: string, cor: string }[],
 *   linhasDaDica: (mes: any) => string[][] }} props
 */
export function GraficoMensal({ titulo, pontos, series, linhasDaDica }) {
  const primeiro = rotuloDoMes(pontos[0].mes.mes);
  const ultimo = rotuloDoMes(pontos[pontos.length - 1].mes.mes);

  return (
    <div className="grid gap-3 rounded-xl border border-border bg-card p-4">
      <div
        aria-label={`${titulo}, de ${primeiro} a ${ultimo}. Os valores estão na tabela abaixo.`}
        className="h-64 w-full"
        role="img"
      >
        <ResponsiveContainer height="100%" width="100%">
          <BarChart
            accessibilityLayer={false}
            data={pontos}
            margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
          >
            <CartesianGrid stroke={COR_GRADE} vertical={false} />
            <XAxis axisLine={{ stroke: COR_GRADE }} dataKey="rotulo" tick={TICK} tickLine={false} />
            <YAxis
              axisLine={false}
              tick={TICK}
              tickFormatter={(valor) => moedaCompacta.format(valor)}
              tickLine={false}
              width={72}
            />
            <Tooltip
              content={<Dica linhasDe={linhasDaDica} />}
              cursor={{ fill: 'var(--muted)' }}
              isAnimationActive={false}
            />
            {series.map(({ chave, cor }) => (
              <Bar
                dataKey={chave}
                fill={cor}
                isAnimationActive={false}
                key={chave}
                maxBarSize={24}
                radius={series.length === 1 ? [4, 4, 0, 0] : 0}
                shape={<Coluna />}
                stackId="mes"
                stroke="var(--card)"
                strokeWidth={series.length === 1 ? 0 : 1}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <Legenda pontos={pontos} series={series} />
    </div>
  );
}
