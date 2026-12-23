/**
 * @file As seções da "Fonte da resposta" (S2-C04), compartilhadas entre o diálogo do inbox e o "Por
 * que o bot respondeu isso" do simulador (S2-AJ06): só títulos, páginas e trechos curtos.
 */

/**
 * @param {{ secoes: ReturnType<typeof import('../lib/fonte-da-resposta').secoesDaFonte> }} props
 */
export function FonteDaRespostaSecoes({ secoes }) {
  return secoes.map((secao) => (
    <section aria-labelledby={`fonte-${secao.chave}`} className="grid gap-2" key={secao.chave}>
      <h3 className="text-sm font-semibold text-foreground" id={`fonte-${secao.chave}`}>
        {secao.titulo}
      </h3>
      {secao.aviso && <p className="text-xs text-muted-foreground">{secao.aviso}</p>}
      <ul className="grid gap-2">
        {secao.itens.map((item, indice) => (
          <li
            className="grid gap-0.5 rounded-lg border border-border bg-surface/60 px-3 py-2"
            key={item.id ?? `${secao.chave}-${indice}`}
          >
            <p className="text-sm font-medium wrap-anywhere text-foreground">{item.titulo}</p>
            {item.detalhe && <p className="text-xs text-muted-foreground">{item.detalhe}</p>}
            {item.trecho && (
              <blockquote className="mt-1 border-l-2 border-border pl-2 text-xs leading-relaxed wrap-anywhere text-muted-foreground">
                {item.trecho}
              </blockquote>
            )}
            {item.aviso && <p className="text-xs text-destructive">{item.aviso}</p>}
          </li>
        ))}
      </ul>
    </section>
  ));
}
