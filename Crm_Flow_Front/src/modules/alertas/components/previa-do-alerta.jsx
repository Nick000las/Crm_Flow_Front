/**
 * @file Prévia do alerta proposto pelo assistente (Negócio M8.3): a configuração em português e o
 * aviso como a equipe o recebe. Na alteração, mostra como está hoje e como fica.
 */

/** @param {{ titulo: string, retrato: { texto: string, exemplo: { texto: string } } }} props */
function Retrato({ titulo, retrato }) {
  return (
    <section className="grid min-w-0 content-start gap-2 rounded-lg border border-border/70 bg-surface/60 p-3">
      <h4 className="text-xs font-medium text-muted-foreground">{titulo}</h4>
      <p className="text-sm font-medium break-words">{retrato.texto}</p>
      <p className="text-xs break-words text-muted-foreground">
        Exemplo do aviso: “{retrato.exemplo.texto}”
      </p>
    </section>
  );
}

/** @param {{ proposta: import('@/modules/crm/api/assistente-configuracao.api').Proposta }} props */
export function PreviaDoAlerta({ proposta: { previa } }) {
  return (
    <div className="grid gap-2">
      <div className={previa.antes ? 'grid gap-3 sm:grid-cols-2' : 'grid gap-3'}>
        {previa.antes && <Retrato retrato={previa.antes} titulo="Como está hoje" />}
        <Retrato retrato={previa} titulo={previa.antes ? 'Como vai ficar' : 'Novo alerta'} />
      </div>
      <p className="text-xs text-muted-foreground">Nada foi salvo ainda.</p>
    </div>
  );
}
