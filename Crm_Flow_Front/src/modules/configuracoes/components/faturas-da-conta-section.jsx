/**
 * @file Cartão "Faturas" em Minha conta (M9.5, só o DONO): cada cobrança da Matiz, com o estado, a nota
 * fiscal e a página para imprimir.
 */
import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { FileText } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { textoDeCentavos } from '@/lib/dinheiro';
import { ArquivosDaNota } from '@/modules/assinaturas/components/arquivos-da-nota';
import { estadoDaCobranca } from '@/modules/assinaturas/lib/ciclo';
import {
  FATURAS_POR_PAGINA,
  rotaDaFaturaNaConta,
  textoDaNotaNaFatura,
} from '@/modules/assinaturas/lib/faturas';
import { Paginacao } from '@/modules/crm/components/paginacao';
import { formatarDia } from '@/modules/financeiro/lib/financeiro';
import { toApiError } from '@/services/api-error';

const TAMANHOS = [FATURAS_POR_PAGINA, 50, 100];

function Fatura({ fatura }) {
  const { id, numero, vencimento, totalCentavos, reembolsadoCentavos, nota } = fatura;
  const { rotulo, variante } = estadoDaCobranca(fatura);
  const textoDaNota = textoDaNotaNaFatura(nota);

  return (
    <li className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3 text-sm">
      <div className="grid gap-0.5">
        <Link
          className="justify-self-start rounded-sm font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
          to={rotaDaFaturaNaConta(id)}
        >
          Fatura nº {numero}
        </Link>
        <p className="text-muted-foreground">Vencimento {formatarDia(vencimento)}</p>
        {reembolsadoCentavos > 0 && <p>Devolvido: {textoDeCentavos(reembolsadoCentavos)}</p>}
        {textoDaNota && (
          <p className="flex flex-wrap gap-x-3">
            {textoDaNota}
            <ArquivosDaNota nota={nota} qual={textoDaNota} />
          </p>
        )}
      </div>
      <div className="flex items-center gap-3">
        <Badge variant={variante}>{rotulo}</Badge>
        <span className="font-medium tabular-nums">{textoDeCentavos(totalCentavos)}</span>
      </div>
    </li>
  );
}

function Conteudo({ consulta, pagina, onPagina }) {
  if (consulta.isPending) {
    return <LoadingState label="Carregando faturas…" />;
  }

  if (!consulta.data) {
    return <ApiErrorAlert error={consulta.error} title="Não foi possível carregar as faturas" />;
  }

  const { itens = [], total = 0 } = consulta.data;

  if (total === 0) {
    return <p className="text-sm text-muted-foreground">Nenhuma fatura ainda.</p>;
  }

  return (
    <div aria-busy={consulta.isFetching}>
      <ul className="divide-y divide-border">
        {itens.map((fatura) => (
          <Fatura fatura={fatura} key={fatura.id} />
        ))}
      </ul>
      {total > FATURAS_POR_PAGINA && (
        <Paginacao
          {...pagina}
          onChange={onPagina}
          rotuloTamanho="Faturas por página"
          tamanhos={TAMANHOS}
          total={total}
        />
      )}
    </div>
  );
}

export function FaturasDaContaSection() {
  const { authApi } = useAuth();
  const [pagina, setPagina] = useState({ pagina: 1, tamanho: FATURAS_POR_PAGINA });
  const consulta = useQuery({
    queryKey: ['conta', 'faturas', pagina],
    queryFn: ({ signal }) =>
      authApi.get(`/conta/faturas?page=${pagina.pagina}&perPage=${pagina.tamanho}`, { signal }),
    placeholderData: keepPreviousData,
  });

  // Este servidor não cobra pelo sistema.
  if (consulta.error && toApiError(consulta.error).status === 404) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText aria-hidden="true" className="size-4" />
          Faturas
        </CardTitle>
        <CardDescription>
          As cobranças da Matiz para a sua empresa. Só o proprietário vê.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Conteudo
          consulta={consulta}
          onPagina={(mudancas) => setPagina((atual) => ({ ...atual, ...mudancas }))}
          pagina={pagina}
        />
      </CardContent>
    </Card>
  );
}
