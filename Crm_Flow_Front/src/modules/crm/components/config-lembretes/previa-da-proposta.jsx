/**
 * @file Prévia do que o assistente propôs (Negócio M8.2): a regra em português e a mensagem como o
 * contato a receberia. Na alteração, mostra como está hoje e como fica.
 */
import { Badge } from '@/components/ui/badge';

function MarcaSugestao() {
  return <Badge variant="info">Sugestão</Badge>;
}

/** @param {{ titulo: string, retrato: import('../../api/assistente-configuracao.api').RetratoDaProposta, sugeridos?: string[] }} props */
function Retrato({ titulo, retrato, sugeridos = [] }) {
  const { assunto, texto } = retrato.exemplo;

  return (
    <section className="grid min-w-0 content-start gap-2 rounded-lg border border-border/70 bg-surface/60 p-3">
      <h4 className="text-xs font-medium text-muted-foreground">{titulo}</h4>
      <p className="text-sm font-medium break-words">{retrato.texto}</p>
      {assunto !== undefined && (
        <div className="grid gap-0.5">
          <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            Assunto {sugeridos.includes('assunto') && <MarcaSugestao />}
          </p>
          <p className="text-sm break-words">{assunto}</p>
        </div>
      )}
      <div className="grid gap-0.5">
        <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          Mensagem {sugeridos.includes('texto') && <MarcaSugestao />}
          {sugeridos.includes('variaveis') && (
            <>
              · valores das variáveis <MarcaSugestao />
            </>
          )}
        </p>
        <p className="text-sm break-words whitespace-pre-wrap">{texto}</p>
      </div>
    </section>
  );
}

/** @param {{ proposta: import('../../api/assistente-configuracao.api').Proposta }} props */
export function PreviaDaProposta({ proposta }) {
  const { previa, sugeridos } = proposta;

  return (
    <div className="grid gap-2">
      <div className={previa.antes ? 'grid gap-3 sm:grid-cols-2' : 'grid gap-3'}>
        {previa.antes && <Retrato retrato={previa.antes} titulo="Como está hoje" />}
        <Retrato
          retrato={previa}
          sugeridos={sugeridos}
          titulo={previa.antes ? 'Como vai ficar' : 'Nova regra'}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Exemplo com um contato fictício. Nada foi salvo ainda.
      </p>
    </div>
  );
}
