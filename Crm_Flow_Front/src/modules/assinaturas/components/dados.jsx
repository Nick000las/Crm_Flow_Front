/**
 * @file Lista de rótulo e valor em colunas, para os resumos das assinaturas.
 */

/** @param {{ itens: ([string, import('react').ReactNode] | null | false)[] }} props o que for vazio não aparece */
export function Dados({ itens }) {
  return (
    <dl className="grid gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
      {itens.filter(Boolean).map(([rotulo, valor]) => (
        <div className="min-w-0" key={rotulo}>
          <dt className="text-xs text-muted-foreground">{rotulo}</dt>
          <dd className="break-words">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}
