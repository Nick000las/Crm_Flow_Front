/**
 * @file Gráfico do fluxo de caixa (M7.1): barras de entradas e saídas realizadas por período e duas
 * linhas, saldo realizado e saldo projetado (esta some com uma conta escolhida: sem previsto).
 * Cores só por token do tema.
 */
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { textoDeCentavos } from '@/lib/dinheiro';

const COR_ENTRADA = 'var(--success)';
const COR_SAIDA = 'var(--destructive)';
const COR_SALDO = 'var(--primary)';
const COR_PROJETADO = 'var(--info)';
const COR_GRADE = 'var(--border)';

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

const ROTULOS = Object.freeze({
  entradas: 'Entradas',
  saidas: 'Saídas',
  saldoRealizado: 'Saldo realizado',
  saldoProjetado: 'Saldo projetado',
});

function Dica({ active, payload, label }) {
  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div className="grid min-w-44 gap-1 rounded-xl border border-border bg-popover p-3 text-xs text-popover-foreground shadow-lg">
      <p className="font-medium">{label}</p>
      {payload.map((item) => (
        <p className="flex justify-between gap-4" key={item.dataKey}>
          <span className="text-muted-foreground">{ROTULOS[item.dataKey] ?? item.name}</span>
          <span className="tabular-nums">{textoDeCentavos(Math.round(item.value * 100))}</span>
        </p>
      ))}
    </div>
  );
}

/**
 * @param {{ linhas: ReturnType<typeof import('../lib/financeiro').linhasDoFluxo>['linhas'],
 *   comPrevisto: boolean }} props valores em centavos
 */
export function GraficoFluxo({ linhas, comPrevisto }) {
  const dados = linhas.map((linha) => ({
    rotulo: linha.rotulo,
    entradas: linha.entradas / 100,
    saidas: linha.saidas / 100,
    saldoRealizado: linha.saldoRealizado / 100,
    ...(comPrevisto && { saldoProjetado: (linha.saldoProjetado ?? 0) / 100 }),
  }));

  return (
    <figure aria-label="Gráfico do fluxo de caixa" className="h-72 w-full">
      <ResponsiveContainer height="100%" width="100%">
        <ComposedChart data={dados} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
          <CartesianGrid stroke={COR_GRADE} strokeDasharray="3 3" vertical={false} />
          <XAxis axisLine={false} dataKey="rotulo" tick={TICK} tickLine={false} />
          <YAxis
            axisLine={false}
            tick={TICK}
            tickFormatter={(valor) => moedaCompacta.format(valor)}
            tickLine={false}
            width={72}
          />
          <Tooltip content={<Dica />} cursor={{ fill: 'var(--muted)', opacity: 0.4 }} />
          <Legend
            formatter={(valor) => (
              <span className="text-xs text-muted-foreground">{ROTULOS[valor] ?? valor}</span>
            )}
          />
          <Bar dataKey="entradas" fill={COR_ENTRADA} maxBarSize={28} radius={[3, 3, 0, 0]} />
          <Bar dataKey="saidas" fill={COR_SAIDA} maxBarSize={28} radius={[3, 3, 0, 0]} />
          <Line
            dataKey="saldoRealizado"
            dot={false}
            stroke={COR_SALDO}
            strokeWidth={2}
            type="monotone"
          />
          {comPrevisto && (
            <Line
              dataKey="saldoProjetado"
              dot={false}
              stroke={COR_PROJETADO}
              strokeDasharray="5 4"
              strokeWidth={2}
              type="monotone"
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </figure>
  );
}
