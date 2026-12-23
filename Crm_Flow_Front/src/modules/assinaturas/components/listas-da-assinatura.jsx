/**
 * @file Abas de cobranças e histórico de uma assinatura (M9.2), paginadas, da mais nova para a mais
 * antiga.
 */
import { useState } from 'react';
import { History, Receipt } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { LoadingState } from '@/components/loading-state';
import { Badge } from '@/components/ui/badge';
import { textoDeCentavos } from '@/lib/dinheiro';
import { formatarMomento } from '@/lib/status-plataforma';
import { Paginacao } from '@/modules/crm/components/paginacao';

import { useListaDaAssinatura } from '../hooks/use-assinaturas';
import { TAMANHOS_DA_LISTA } from '../lib/assinaturas';
import { descreverEvento, estadoDaCobranca, textoDoPeriodo, tipoDaCobranca } from '../lib/ciclo';
import { ContaDaCobranca } from './conta-da-cobranca';

function Lista({ assinaturaId, lista, carregando, erro, porPagina, vazio, children }) {
  const [pagina, setPagina] = useState({ pagina: 1, tamanho: TAMANHOS_DA_LISTA[0] });
  const consulta = useListaDaAssinatura(assinaturaId, lista, pagina);

  if (consulta.isPending) {
    return <LoadingState label={carregando} />;
  }

  if (!consulta.data) {
    return <ApiErrorAlert error={consulta.error} title={erro} />;
  }

  const { itens, total } = consulta.data;

  return (
    <div aria-busy={consulta.isFetching} className="grid gap-3">
      <ApiErrorAlert error={consulta.error} title={erro} />
      {itens.length === 0 ? vazio : <ol className="grid gap-2">{itens.map(children)}</ol>}
      {total > TAMANHOS_DA_LISTA[0] && (
        <Paginacao
          {...pagina}
          onChange={(mudancas) => setPagina((atual) => ({ ...atual, ...mudancas }))}
          rotuloTamanho={porPagina}
          tamanhos={TAMANHOS_DA_LISTA}
          total={total}
        />
      )}
    </div>
  );
}

function Cobranca({ cobranca }) {
  const { tipo, periodoInicio, periodoFim, valorCentavos, estado } = cobranca;
  const { rotulo, variante } = estadoDaCobranca(estado);

  return (
    <li className="rounded-xl border border-border">
      <details>
        <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl px-4 py-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
          <span className="min-w-0">
            <span className="font-medium">{tipoDaCobranca(tipo)}</span>
            <span className="block text-muted-foreground">
              {textoDoPeriodo(periodoInicio, periodoFim)}
            </span>
          </span>
          <span className="flex items-center gap-3">
            <Badge variant={variante}>{rotulo}</Badge>
            <span className="font-medium tabular-nums">{textoDeCentavos(valorCentavos)}</span>
          </span>
        </summary>
        <div className="border-t border-border px-4 py-3">
          <ContaDaCobranca cobranca={cobranca} />
        </div>
      </details>
    </li>
  );
}

/** @param {{ assinaturaId: string }} props */
export function CobrancasDaAssinatura({ assinaturaId }) {
  return (
    <Lista
      assinaturaId={assinaturaId}
      carregando="Carregando cobranças…"
      erro="Não foi possível carregar as cobranças"
      lista="cobrancas"
      porPagina="Cobranças por página"
      vazio={<EmptyState icon={Receipt} title="Nenhuma cobrança ainda" />}
    >
      {(cobranca) => <Cobranca cobranca={cobranca} key={cobranca.id} />}
    </Lista>
  );
}

/** @param {{ assinaturaId: string }} props */
export function HistoricoDaAssinatura({ assinaturaId }) {
  return (
    <Lista
      assinaturaId={assinaturaId}
      carregando="Carregando o histórico…"
      erro="Não foi possível carregar o histórico"
      lista="eventos"
      porPagina="Eventos por página"
      vazio={<EmptyState icon={History} title="Nada no histórico" />}
    >
      {(evento) => {
        const { titulo, detalhe } = descreverEvento(evento);

        return (
          <li
            className="grid gap-0.5 rounded-xl border border-border px-4 py-3 text-sm"
            key={evento.id}
          >
            <p className="font-medium">{titulo}</p>
            {detalhe && <p className="break-words text-muted-foreground">{detalhe}</p>}
            <p className="text-xs text-muted-foreground">
              {formatarMomento(evento.criadoEm)} por {evento.autor?.nome ?? 'sistema'}
            </p>
          </li>
        );
      }}
    </Lista>
  );
}
