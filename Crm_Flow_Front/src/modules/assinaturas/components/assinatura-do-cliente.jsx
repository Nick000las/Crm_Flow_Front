/**
 * @file A assinatura de um cliente, na ficha dele (M9.2), ou o caminho para contratar.
 */
import { Link } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { buttonVariants } from '@/components/ui/button';
import { textoDeCentavos } from '@/lib/dinheiro';

import { useAssinaturas } from '../hooks/use-assinaturas';
import { queryDaLista, rotaDaAssinatura, ROTAS_ASSINATURAS } from '../lib/assinaturas';
import { CANCELADA, textoDoMomento, textoDoValor } from '../lib/ciclo';
import { SeloDaAssinatura } from './selo-da-assinatura';

/** A suspensa não assina; a cancelada sim, e volta a ter acesso. */
const podeAssinar = (empresa) => Boolean(empresa) && empresa.status !== 'suspenso';

function Conteudo({ cliente, podeContratar }) {
  // Só há uma viva por cliente, e ela é sempre a mais nova.
  const consulta = useAssinaturas(queryDaLista({ pagina: 1, tamanho: 1, clienteId: cliente.id }));

  if (consulta.isPending) {
    return <LoadingState inline label="Carregando a assinatura…" />;
  }

  if (!consulta.data) {
    return <ApiErrorAlert error={consulta.error} title="Não foi possível carregar a assinatura" />;
  }

  const [assinatura] = consulta.data.itens;
  const contratar =
    podeContratar &&
    podeAssinar(cliente.empresa) &&
    (!assinatura || assinatura.situacao === CANCELADA);

  // Ativa e sem assinatura: já paga por fora, e contratar cobraria hoje.
  const migrar = contratar && cliente.empresa.status === 'active';

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {assinatura ? (
        <div className="grid gap-1 text-sm">
          <p className="flex flex-wrap items-center gap-2">
            <Link
              className="rounded-sm font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
              to={rotaDaAssinatura(assinatura.id)}
            >
              {assinatura.plano.nome}
            </Link>
            <SeloDaAssinatura assinatura={assinatura} />
          </p>
          <p className="text-muted-foreground">
            {textoDoValor(assinatura)}, sem cupom · {textoDoMomento(assinatura)}
          </p>
          {assinatura.emAbertoCentavos > 0 && (
            <p className="tabular-nums">{textoDeCentavos(assinatura.emAbertoCentavos)} em aberto</p>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Este cliente não tem assinatura.</p>
      )}
      {contratar && (
        <div className="flex flex-wrap gap-2">
          {migrar && (
            <Link
              className={buttonVariants({ size: 'sm' })}
              to={`${ROTAS_ASSINATURAS.MIGRACAO}?busca=${encodeURIComponent(cliente.nome)}`}
            >
              Migrar sem cobrar hoje
            </Link>
          )}
          <Link
            className={buttonVariants({ size: 'sm', variant: migrar ? 'outline' : 'default' })}
            to={`${ROTAS_ASSINATURAS.NOVA}?clienteId=${encodeURIComponent(cliente.id)}`}
          >
            {migrar ? 'Contratar e cobrar hoje' : 'Contratar'}
          </Link>
        </div>
      )}
    </div>
  );
}

/** @param {{ cliente: any, podeContratar: boolean }} props */
export function AssinaturaDoCliente(props) {
  return (
    <section
      aria-labelledby="assinatura-do-cliente"
      className="grid gap-3 rounded-xl border border-border bg-card p-4"
    >
      <h2 className="text-base font-semibold" id="assinatura-do-cliente">
        Assinatura
      </h2>
      <Conteudo {...props} />
    </section>
  );
}
