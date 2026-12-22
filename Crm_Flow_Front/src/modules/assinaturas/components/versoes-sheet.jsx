/**
 * @file Histórico de versões de um plano ou add-on (M9.1), da mais nova para a mais antiga. Cada
 * versão fica como era, para quem a assinou.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { Badge } from '@/components/ui/badge';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { formatarMomento } from '@/lib/status-plataforma';
import { Paginacao } from '@/modules/crm/components/paginacao';

import { useVersoes } from '../hooks/use-assinaturas';
import { TAMANHOS_DA_LISTA } from '../lib/assinaturas';
import { CondicoesDaVersao } from './condicoes-da-versao';

function Versoes({ tipo, item, modulos }) {
  const [pagina, setPagina] = useState({ pagina: 1, tamanho: TAMANHOS_DA_LISTA[0] });
  const versoes = useVersoes(tipo, item.id, pagina);

  if (versoes.isPending) {
    return <LoadingState label="Carregando versões…" />;
  }

  if (versoes.error && !versoes.data) {
    return <ApiErrorAlert error={versoes.error} title="Não foi possível carregar as versões" />;
  }

  const { itens, total } = versoes.data;

  return (
    <>
      <ol aria-busy={versoes.isFetching} className="grid gap-3">
        {itens.map((versao) => (
          <li className="grid gap-3 rounded-xl border border-border p-4" key={versao.id}>
            <div className="grid gap-0.5">
              <p className="flex items-center gap-2 text-sm font-medium">
                Versão {versao.numero}
                {versao.id === item.versao.id && <Badge variant="success">Atual</Badge>}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatarMomento(versao.criadaEm)}
                {versao.criadaPor?.nome && ` por ${versao.criadaPor.nome}`}
              </p>
            </div>
            <CondicoesDaVersao modulos={modulos} tipo={tipo} versao={versao} />
          </li>
        ))}
      </ol>
      {total > TAMANHOS_DA_LISTA[0] && (
        <Paginacao
          {...pagina}
          onChange={(mudancas) => setPagina((atual) => ({ ...atual, ...mudancas }))}
          rotuloTamanho="Versões por página"
          tamanhos={TAMANHOS_DA_LISTA}
          total={total}
        />
      )}
    </>
  );
}

/**
 * @param {{ tipo: 'planos' | 'addons', item: any, modulos: { key: string, name: string }[], onClose: () => void }} props
 *   `item`: `null` fecha
 */
export function VersoesSheet({ tipo, item, modulos, onClose }) {
  return (
    <Sheet onOpenChange={(aberto) => !aberto && onClose()} open={Boolean(item)}>
      <SheetContent className="overflow-y-auto" size="lg">
        <SheetHeader>
          <SheetTitle>Versões de {item?.nome}</SheetTitle>
          <SheetDescription>
            Quem já assina continua na versão que assinou. As novas assinaturas usam a atual.
          </SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-6">
          {item && <Versoes item={item} key={item.id} modulos={modulos} tipo={tipo} />}
        </div>
      </SheetContent>
    </Sheet>
  );
}
