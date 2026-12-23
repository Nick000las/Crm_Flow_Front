/**
 * @file Cartão "Pagamentos" em Minha conta (só o DONO): o que a empresa pagou à Matiz e quanto foi
 * reembolsado (`GET /conta/pagamentos`). Só leitura.
 */
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ReceiptText } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { textoDeCentavos } from '@/lib/dinheiro';
import {
  formatarData,
  getFormaLabel,
  getStatusPagamentoLabel,
} from '@/modules/admin/lib/pagamentos';

import { PAGAMENTOS_A_VISTA } from '../lib/pagamentos-da-conta';

function Pagamento({ pagamento }) {
  const { valorCentavos, reembolsadoCentavos, vencimento, pagoEm, forma, status } = pagamento;

  return (
    <li className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3 text-sm">
      <div className="grid gap-0.5">
        <p className="font-medium">Vencimento {formatarData(vencimento)}</p>
        {pagoEm && (
          <p className="text-muted-foreground">
            Pago em {formatarData(pagoEm)}
            {forma && ` · ${getFormaLabel(forma)}`}
          </p>
        )}
        {reembolsadoCentavos > 0 && <p>Reembolsado: {textoDeCentavos(reembolsadoCentavos)}</p>}
      </div>
      <div className="flex items-center gap-3">
        <Badge variant={status === 'paga' ? 'success' : 'outline'}>
          {getStatusPagamentoLabel(status)}
        </Badge>
        <span className="font-medium tabular-nums">{textoDeCentavos(valorCentavos)}</span>
      </div>
    </li>
  );
}

function Conteudo({ consulta }) {
  const [todos, setTodos] = useState(false);

  if (consulta.isPending) {
    return <LoadingState label="Carregando pagamentos…" />;
  }

  if (!consulta.data) {
    return <ApiErrorAlert error={consulta.error} title="Não foi possível carregar os pagamentos" />;
  }

  if (consulta.data.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhum pagamento registrado.</p>;
  }

  const visiveis = todos ? consulta.data : consulta.data.slice(0, PAGAMENTOS_A_VISTA);

  return (
    <div className="grid gap-2">
      <ul className="divide-y divide-border">
        {visiveis.map((pagamento) => (
          <Pagamento key={pagamento.id} pagamento={pagamento} />
        ))}
      </ul>
      {visiveis.length < consulta.data.length && (
        <div>
          <Button onClick={() => setTodos(true)} size="sm" type="button" variant="outline">
            Ver todos ({consulta.data.length})
          </Button>
        </div>
      )}
    </div>
  );
}

export function PagamentosDaContaSection() {
  const { authApi } = useAuth();
  const consulta = useQuery({
    queryKey: ['conta', 'pagamentos'],
    queryFn: ({ signal }) => authApi.get('/conta/pagamentos', { signal }),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ReceiptText aria-hidden="true" className="size-4" />
          Pagamentos
        </CardTitle>
        <CardDescription>O que a sua empresa pagou à Matiz. Só o proprietário vê.</CardDescription>
      </CardHeader>
      <CardContent>
        <Conteudo consulta={consulta} />
      </CardContent>
    </Card>
  );
}
