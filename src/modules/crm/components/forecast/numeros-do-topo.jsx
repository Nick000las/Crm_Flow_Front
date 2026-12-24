/**
 * @file Os números grandes no topo da previsão.
 */
// As mesmas marcas da legenda do gráfico.
const MARCA = Object.freeze({
  realizado: 'size-2.5 bg-success',
  ponderado: 'size-2.5 bg-info',
  emAberto: 'size-2.5 bg-info',
  melhorCaso: 'h-0.5 w-3.5 bg-success',
});

/**
 * @param {{ numeros: import('../../lib/forecast-vista').NumeroDoTopo[] }} props
 */
export function NumerosDoTopo({ numeros }) {
  return (
    <dl className="grid overflow-hidden rounded-xl border border-border bg-card shadow-xs max-sm:divide-y sm:auto-cols-fr sm:grid-flow-col sm:divide-x sm:divide-border">
      {numeros.map((numero) => (
        <div className="grid content-start gap-1 px-4 py-3 sm:p-5" key={numero.chave}>
          <dt className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <span aria-hidden="true" className={MARCA[numero.chave]} />
            {numero.rotulo}
          </dt>
          <dd className="text-2xl font-semibold tracking-tight wrap-anywhere tabular-nums lg:text-3xl">
            {numero.texto}
          </dd>
          <dd className="text-xs text-muted-foreground tabular-nums">{numero.detalhe}</dd>
        </div>
      ))}
    </dl>
  );
}
