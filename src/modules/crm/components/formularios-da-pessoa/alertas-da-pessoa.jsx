/**
 * @file Aba Formulários: todos os alertas da pessoa, os vistos com "Visto em". É por aqui que
 * se revê um alerta já marcado.
 */
import { Check } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { ListaQueAbre } from '@/components/motion/lista-que-abre';
import { ItemRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import { useEsperou } from '@/hooks/use-esperou';
import { cn } from '@/lib/utils';
import { toApiError } from '@/services/api';

import { useAlertasDaPessoa, useMarcarAlertaVisto } from '../../hooks/use-links-formulario';
import { formatarInstante } from '../../lib/formatadores';
import { CaixaDoNivel, SeloAlerta } from '../selo-alerta';

const ALERTAS_VAZIOS = [];

/**
 * Um alerta: nível, texto e de onde veio. O genérico (o papel não vê o alvo)
 * não tem link para a resposta.
 *
 * @param {{
 *   alerta: import('../../lib/alertas-formulario').AlertaDaPessoa,
 *   onAbrirResposta: (respostaId: string) => void,
 *   marcar?: ReturnType<typeof useMarcarAlertaVisto>,
 * }} props sem `marcar`, só leitura (já visto)
 */
function ItemDoAlerta({ alerta, onAbrirResposta, marcar }) {
  const marcandoEste = marcar?.isPending && marcar.variables === alerta.id;
  const erroDeste = marcar?.error && marcar.variables === alerta.id ? marcar.error : null;
  const visto = Boolean(alerta.vistoEm);

  return (
    <ItemRecolhivel as="li" className="pb-1.5" data-item-animado={alerta.id}>
      {/* A caixa do nível é um `li`: aqui ela só dá a cor, o item da lista é o de fora. */}
      <ul role="presentation">
        <CaixaDoNivel apagado={visto} className="px-3 py-2 text-sm" nivel={alerta.nivel}>
          <AlturaNaTroca chave={`${visto} ${Boolean(erroDeste)}`} className="grid gap-1.5">
            <div className="flex flex-wrap items-baseline gap-2">
              <SeloAlerta className="bg-background" nivel={alerta.nivel} />
              <span className="min-w-0 font-medium break-words text-foreground">
                {alerta.texto}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {alerta.formulario.nome}
              {' · '}
              <span className="tabular-nums">{formatarInstante(alerta.criadoEm)}</span>
              {visto && (
                <>
                  {' · Visto em '}
                  <span className="tabular-nums">{formatarInstante(alerta.vistoEm)}</span>
                </>
              )}
            </p>
            {(!alerta.generico || marcar) && (
              <div className="flex flex-wrap gap-2">
                {!alerta.generico && (
                  <Button
                    className="bg-background"
                    onClick={() => onAbrirResposta(alerta.respostaId)}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    Ver resposta
                    <span className="sr-only"> do alerta {alerta.texto}</span>
                  </Button>
                )}
                {marcar && (
                  <Button
                    aria-busy={marcandoEste}
                    disabled={marcandoEste}
                    onClick={() => marcar.mutate(alerta.id)}
                    size="sm"
                    type="button"
                    variant="ghost"
                    loading={marcandoEste}
                    loadingText="Marcando…"
                  >
                    <Check aria-hidden="true" />
                    {'Marcar como visto'}
                    <span className="sr-only"> — {alerta.texto}</span>
                  </Button>
                )}
              </div>
            )}
            {erroDeste && <FieldError message={toApiError(erroDeste).message} />}
          </AlturaNaTroca>
        </CaixaDoNivel>
      </ul>
    </ItemRecolhivel>
  );
}

/**
 * Topo da ficha (FM5): os alertas que **eu** ainda não vi. Marcar tira só para
 * mim. Sem alerta (ou enquanto carrega), não ocupa espaço; o erro aparece.
 *
 * @param {{ leadId: string, onAbrirResposta: (respostaId: string) => void }} props
 */
export function AlertasDaPessoa({ leadId, onAbrirResposta }) {
  const alertasQuery = useAlertasDaPessoa(leadId);
  const marcar = useMarcarAlertaVisto(leadId);
  const alertas = alertasQuery.data ?? ALERTAS_VAZIOS;

  if (alertasQuery.error) {
    return (
      <ApiErrorAlert
        className="mx-6 mt-4"
        error={alertasQuery.error}
        id="alertas-pessoa-erro"
        title="Não foi possível carregar os alertas"
      />
    );
  }

  return (
    <Recolhivel aberto={alertas.length > 0}>
      <section aria-labelledby="alertas-pessoa-titulo" className="grid gap-1.5 px-6 pt-4">
        <h3 className="sr-only" id="alertas-pessoa-titulo">
          Alertas do formulário
        </h3>
        <ListaQueAbre
          className="-mb-1.5 max-h-56 overflow-y-auto"
          ordem={alertas.map((alerta) => alerta.id)}
        >
          {alertas.map((alerta) => (
            <ItemDoAlerta
              alerta={alerta}
              key={alerta.id}
              marcar={marcar}
              onAbrirResposta={onAbrirResposta}
            />
          ))}
        </ListaQueAbre>
      </section>
    </Recolhivel>
  );
}

/**
 * Aba Formulários: todos os alertas da pessoa, os vistos com "Visto em". É por
 * aqui que se revê um alerta já marcado.
 *
 * @param {{ leadId: string, onAbrirResposta: (respostaId: string) => void }} props
 */
export function TodosOsAlertas({ leadId, onAbrirResposta }) {
  const alertasQuery = useAlertasDaPessoa(leadId, { todos: true });
  const esperou = useEsperou(alertasQuery.isPending);
  const marcar = useMarcarAlertaVisto(leadId);
  const alertas = alertasQuery.data ?? ALERTAS_VAZIOS;
  // Vazia, a seção cabe em uma linha.
  const semAlertas = alertas.length === 0 && !alertasQuery.isPending && !alertasQuery.error;

  return (
    <section
      aria-labelledby="formularios-alertas-titulo"
      className={cn('grid gap-2', semAlertas && 'flex flex-wrap items-baseline justify-between')}
    >
      <h3 className="text-sm font-semibold" id="formularios-alertas-titulo">
        Alertas
      </h3>
      <ApiErrorAlert error={alertasQuery.error} id="formularios-alertas-erro" />
      {alertas.length === 0 ? (
        semAlertas && (
          <p className={cn('text-sm text-muted-foreground', esperou && 'flow-aparece')}>
            Nenhum alerta.
          </p>
        )
      ) : (
        <ListaQueAbre
          className={cn('-mb-1.5', esperou && 'flow-aparece')}
          ordem={alertas.map((alerta) => alerta.id)}
        >
          {alertas.map((alerta) => (
            <ItemDoAlerta
              alerta={alerta}
              key={alerta.id}
              marcar={alerta.vistoEm ? undefined : marcar}
              onAbrirResposta={onAbrirResposta}
            />
          ))}
        </ListaQueAbre>
      )}
    </section>
  );
}
