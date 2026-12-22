/**
 * @file A comissão no detalhe da conta a receber (M7.4): quem está marcado e o que cada baixa gerou,
 * com o atalho para a conta a pagar.
 */
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { textoDeCentavos } from '@/lib/dinheiro';
import { cn } from '@/lib/utils';

import { ESTADOS_DA_COMISSAO, textoDoPercentual } from '../../lib/comissao';
import { formatarDia } from '../../lib/financeiro';

/** @param {{ lancamento: any, onAbrir?: (lancamentoId: string) => void }} props */
export function ComissoesDoLancamento({ lancamento, onAbrir }) {
  const { comissao } = lancamento;
  const geradas = lancamento.comissoes ?? [];

  if (!comissao && geradas.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="comissoes-titulo" className="grid gap-2 text-sm">
      <h3 className="font-semibold" id="comissoes-titulo">
        Comissão
      </h3>
      {comissao && (
        <div className="grid gap-0.5">
          <p>
            {comissao.profissionais
              .map(({ nome, parte }) =>
                comissao.profissionais.length > 1 ? `${nome} (${textoDoPercentual(parte)}%)` : nome,
              )
              .join(', ')}
          </p>
          {(comissao.custoCentavos > 0 || comissao.convenio) && (
            <p className="text-xs text-muted-foreground">
              {[
                comissao.custoCentavos > 0 && `Custo ${textoDeCentavos(comissao.custoCentavos)}`,
                comissao.convenio && `Convênio ${comissao.convenio.nome}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
        </div>
      )}
      {geradas.length === 0 ? (
        <p className="text-xs text-muted-foreground">Nenhuma comissão gerada ainda.</p>
      ) : (
        <ul className="grid gap-2">
          {geradas.map((item) => {
            const estado = ESTADOS_DA_COMISSAO[item.estado];
            const cancelada = item.estado === 'cancelada';

            return (
              <li
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3"
                key={item.id}
              >
                <div className={cn('grid gap-0.5', cancelada && 'line-through opacity-70')}>
                  <span className="font-medium">
                    {item.profissional.nome}: {textoDeCentavos(item.valorCentavos)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Vence em {formatarDia(item.vencimento)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={estado?.variante}>{estado?.rotulo ?? item.estado}</Badge>
                  {item.lancamentoId && onAbrir && (
                    <Button
                      onClick={() => onAbrir(item.lancamentoId)}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      Ver conta a pagar
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
