/**
 * @file Aba "Linha do tempo" da ficha da pessoa (S2-E04): conversas, transbordos, atividades,
 * agendamentos, orçamentos e formulários, com filtro por tipo e "Carregar mais". Só títulos e datas.
 */
import { useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent, LinhasSkeleton } from '@/components/loading-skeletons';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';

import { useHistoricoDaPessoa } from '../../hooks/use-historico-da-pessoa';
import {
  dataDoEvento,
  FILTROS_DO_HISTORICO,
  itensDaLinhaDoTempo,
  rotuloDoTipo,
  TEXTOS_HISTORICO_DA_PESSOA as T,
} from '../../lib/historico-da-pessoa';

const chaveDoEvento = (evento) => `${evento.tipo}-${evento.referenciaId}-${evento.data}`;

/** @param {{ pessoaId: string }} props */
export function LinhaDoTempoDaPessoa({ pessoaId }) {
  const prefixo = useId();
  const [tipo, setTipo] = useState('');
  const consulta = useHistoricoDaPessoa(pessoaId, { tipo });
  const itens = itensDaLinhaDoTempo(consulta.data?.pages);
  const paginaSemItens = consulta.isSuccess && itens.length === 0;
  const fimDaLista = consulta.isSuccess && !consulta.hasNextPage;

  return (
    <section aria-label={T.titulo} className="grid gap-4">
      <div className="grid gap-0.5">
        <h3 className="text-sm font-semibold text-foreground">{T.titulo}</h3>
        <p className="text-xs text-muted-foreground">{T.descricao}</p>
      </div>

      <div className="grid gap-1.5 sm:max-w-xs">
        <Label htmlFor={`${prefixo}-tipo`}>{T.filtro}</Label>
        <NativeSelect
          id={`${prefixo}-tipo`}
          onChange={(evento) => setTipo(evento.target.value)}
          value={tipo}
        >
          {FILTROS_DO_HISTORICO.map((filtro) => (
            <option key={filtro.valor || 'tudo'} value={filtro.valor}>
              {filtro.rotulo}
            </option>
          ))}
        </NativeSelect>
      </div>

      {consulta.isError ? (
        <ApiErrorAlert error={consulta.error} title={T.erroTitulo} />
      ) : (
        <AsyncContent
          loading={consulta.isPending}
          skeleton={
            <LinhasSkeleton label={T.carregando} separadas textos={['h-5 w-40', 'h-3.5 w-3/5']} />
          }
        >
          {paginaSemItens ? (
            <EmptyState
              className="rounded-lg border bg-transparent px-5 py-8"
              description={tipo ? T.vazioDoFiltro : T.vazioDescricao}
              title={T.vazioTitulo}
            />
          ) : (
            <ListaAnimada as="ol" className="grid gap-2" ordem={itens.map(chaveDoEvento)}>
              {itens.map((evento) => (
                <li
                  className="grid gap-0.5 rounded-lg border border-border bg-surface/60 px-3 py-2.5"
                  data-item-animado={chaveDoEvento(evento)}
                  key={chaveDoEvento(evento)}
                >
                  <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="secondary">{rotuloDoTipo(evento.tipo)}</Badge>
                    <time dateTime={evento.data}>{dataDoEvento(evento.data)}</time>
                  </p>
                  <p className="text-sm wrap-anywhere text-foreground">{evento.titulo}</p>
                </li>
              ))}
            </ListaAnimada>
          )}
        </AsyncContent>
      )}

      {consulta.hasNextPage && (
        <div>
          <Button
            loading={consulta.isFetchingNextPage}
            loadingText={T.carregandoMais}
            onClick={() => consulta.fetchNextPage()}
            size="sm"
            type="button"
            variant="outline"
          >
            {T.carregarMais}
          </Button>
        </div>
      )}

      {fimDaLista && itens.length > 0 && (
        <p className="text-center text-xs text-muted-foreground">{T.fimDaLista}</p>
      )}
    </section>
  );
}
