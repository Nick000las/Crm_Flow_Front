/**
 * @file Filtro da lista do inbox por etiqueta de conversa (INB-20): chips de múltipla seleção
 * com a contagem de conversas abertas, escolha entre "qualquer uma" e "todas juntas" e o estado
 * na URL (`?etiquetas=`). Estados de carregando, erro e catálogo vazio explicam o que fazer.
 */
import { useState } from 'react';
import { Tags, X } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Presenca } from '@/components/motion/presenca';
import { Recolhivel } from '@/components/motion/recolhivel';
import { TextoCortado } from '@/components/texto-cortado';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

import { ROTAS_ATENDIMENTO } from '../../constants';
import { MODOS_DO_FILTRO_DE_ETIQUETAS } from '../constants';
import { useEtiquetas } from '../hooks/use-etiquetas';
import { useFiltroPorEtiqueta } from '../hooks/use-filtro-por-etiqueta';
import { classesDaCor, idsForaDoCatalogo, podeGerenciarEtiquetas } from '../lib/etiquetas';
import { TEXTOS_ETIQUETAS as T } from '../lib/etiquetas-textos';

const ATIVO = 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15';
const numero = new Intl.NumberFormat('pt-BR');

/** Os dois modos, só com duas ou mais etiquetas marcadas. */
function ModoDoFiltro({ modo, onMudar }) {
  const opcoes = [
    { valor: MODOS_DO_FILTRO_DE_ETIQUETAS.OU, rotulo: T.modoOu },
    { valor: MODOS_DO_FILTRO_DE_ETIQUETAS.E, rotulo: T.modoE },
  ];

  return (
    <div aria-label={T.modoGrupo} className="flex items-center gap-1" role="group">
      {opcoes.map(({ valor, rotulo }) => (
        <Button
          key={valor}
          aria-pressed={modo === valor}
          className={cn('h-7 px-2.5 text-xs font-normal', modo === valor && ATIVO)}
          onClick={() => onMudar(valor)}
          size="xs"
          type="button"
          variant="outline"
        >
          {rotulo}
        </Button>
      ))}
    </div>
  );
}

export function FiltroPorEtiqueta() {
  const { user } = useAuth();
  const { filtro, alternar, mudarModo, limpar } = useFiltroPorEtiqueta();
  const { data, error, isPending, refetch } = useEtiquetas();
  const etiquetas = data?.itens ?? [];
  // Com o catálogo em cache, quem entra é o popover.
  const [veioDoEsqueleto] = useState(isPending);
  const desconhecidas = idsForaDoCatalogo(filtro.ids, data?.itens);

  // Etiqueta sem conversa aberta não filtra nada; a marcada segue à vista para desmarcar.
  const comConversa = etiquetas.filter(
    (etiqueta) => (etiqueta.conversas ?? 0) > 0 || filtro.ids.includes(etiqueta.id),
  );

  if (isPending) {
    return (
      <div
        aria-busy="true"
        className="flex gap-1.5 border-t border-border px-3 py-2"
        data-filtro-etiquetas="carregando"
        role="status"
      >
        <span className="sr-only">{T.carregandoFiltro}</span>
        <Skeleton className="h-8 w-20 rounded-full" />
        <Skeleton className="h-8 w-24 rounded-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="flow-aparece flex flex-wrap items-center gap-2 border-t border-border px-3 py-2 text-xs text-muted-foreground"
        data-filtro-etiquetas="erro"
        role="alert"
      >
        <span>{T.erroFiltro}</span>
        <Button onClick={() => void refetch()} size="xs" type="button" variant="outline">
          {T.tentarDeNovo}
        </Button>
      </div>
    );
  }

  if (etiquetas.length === 0) {
    // Quem não gerencia não tem o que fazer com um catálogo vazio: a linha some.
    return podeGerenciarEtiquetas(user?.role) ? (
      <p
        className="flex flex-wrap items-center gap-x-2 border-t border-border px-3 py-2 text-xs text-muted-foreground"
        data-filtro-etiquetas="vazio"
      >
        <Tags aria-hidden="true" className="size-3.5" />
        <span>{T.semEtiquetasParaFiltrar}</span>
        <Link
          className="font-medium text-primary underline-offset-4 hover:underline"
          to={ROTAS_ATENDIMENTO.ETIQUETAS}
        >
          {T.criarEtiquetas}
        </Link>
      </p>
    ) : null;
  }

  if (comConversa.length === 0 && filtro.ids.length === 0 && desconhecidas.length === 0) {
    return null;
  }

  return (
    <div
      aria-label={T.filtroTitulo}
      className={cn(
        'flex flex-col gap-1.5 border-t border-border px-3 py-2',
        veioDoEsqueleto && 'flow-aparece',
      )}
      data-filtro-etiquetas="lista"
      role="group"
    >
      <div className="flex max-h-24 flex-wrap items-center gap-1.5 overflow-y-auto">
        <span className="meta-label mr-0.5 text-muted-foreground">{T.filtroRotulo}</span>
        {comConversa.map((etiqueta) => {
          const ativo = filtro.ids.includes(etiqueta.id);

          return (
            <Button
              key={etiqueta.id}
              aria-label={T.contagemDaEtiqueta(etiqueta.nome, etiqueta.conversas ?? 0)}
              aria-pressed={ativo}
              className={cn('h-8 max-w-full rounded-full px-2.5 font-normal', ativo && ATIVO)}
              data-etiqueta-id={etiqueta.id}
              onClick={() => alternar(etiqueta.id)}
              size="sm"
              type="button"
              variant="outline"
            >
              <span
                aria-hidden="true"
                className={cn('size-2 shrink-0 rounded-full', classesDaCor(etiqueta.cor).ponto)}
              />
              <TextoCortado className="truncate">{etiqueta.nome}</TextoCortado>
              <span aria-hidden="true" className="text-muted-foreground tabular-nums">
                {numero.format(etiqueta.conversas ?? 0)}
              </span>
            </Button>
          );
        })}
      </div>
      <Recolhivel aberto={filtro.ids.length > 0} className="-mt-1.5">
        <div className="pt-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Presenca visivel={filtro.ids.length > 1} deslocar={false}>
              <ModoDoFiltro modo={filtro.modo} onMudar={mudarModo} />
            </Presenca>
            <Button
              className="h-7 px-2 text-xs font-normal"
              onClick={limpar}
              size="xs"
              type="button"
              variant="ghost"
            >
              <X aria-hidden="true" data-icon="inline-start" />
              {T.limparFiltro}
            </Button>
          </div>
        </div>
      </Recolhivel>
      <Recolhivel aberto={desconhecidas.length > 0} className="-mt-1.5">
        <div className="pt-1.5">
          <p className="text-xs text-muted-foreground" role="status">
            {T.etiquetaRemovidaDoFiltro}
          </p>
        </div>
      </Recolhivel>
    </div>
  );
}
