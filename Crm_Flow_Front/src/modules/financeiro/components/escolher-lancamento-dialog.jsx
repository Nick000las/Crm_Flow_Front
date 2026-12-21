/**
 * @file "Escolher outro lançamento" (M7.2): busca os lançamentos em aberto da mesma natureza da
 * linha (entrada → a receber; saída → a pagar) para conciliar quando o par sugerido não serve.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDebouncedCallback } from '@/hooks/use-debounced-callback';
import { textoDeCentavos } from '@/lib/dinheiro';

import { useLancamentos } from '../hooks/use-financeiro';
import { naturezaDaLinha, valorAbsoluto } from '../lib/conciliacao';
import { formatarDia, NATUREZAS, queryDosLancamentos } from '../lib/financeiro';

const ESPERA_DA_BUSCA_MS = 300;

function Busca({ linha, onEscolher }) {
  const [busca, setBusca] = useState('');
  const buscarComAtraso = useDebouncedCallback(setBusca, ESPERA_DA_BUSCA_MS);
  const natureza = naturezaDaLinha(linha);
  const lista = useLancamentos(queryDosLancamentos({ natureza, busca: busca.trim() || undefined }));
  // O back filtra um status por vez; "em aberto" = tudo menos quitado (aberto e parcial).
  const itens = (lista.data?.itens ?? []).filter((item) => item.status !== 'quitado');
  const valor = valorAbsoluto(linha);

  return (
    <div className="grid gap-3">
      <div className="grid gap-1.5">
        <Label htmlFor="escolher-lancamento-busca">Buscar pela descrição</Label>
        <Input
          autoComplete="off"
          id="escolher-lancamento-busca"
          onChange={(event) => buscarComAtraso(event.target.value)}
          placeholder="Descrição, cliente ou fornecedor"
        />
      </div>
      <ApiErrorAlert error={lista.error} title="Não foi possível carregar os lançamentos" />
      {lista.isPending ? (
        <LoadingState label="Carregando lançamentos…" />
      ) : itens.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhum lançamento {NATUREZAS[natureza].toLowerCase()} em aberto.
        </p>
      ) : (
        <ul className="grid max-h-80 gap-1.5 overflow-y-auto" aria-label="Lançamentos em aberto">
          {itens.map((item) => (
            <li key={item.id}>
              <Button
                className="h-auto w-full justify-between gap-3 py-2 text-left whitespace-normal"
                onClick={() =>
                  onEscolher({
                    id: item.id,
                    descricao: item.descricao,
                    saldoCentavos: item.saldoCentavos,
                  })
                }
                type="button"
                variant="outline"
              >
                <span className="grid gap-0.5">
                  <span className="font-medium">{item.descricao}</span>
                  <span className="text-xs text-muted-foreground">
                    venc. {formatarDia(item.vencimento)}
                  </span>
                </span>
                <span className="text-right text-sm tabular-nums">
                  {textoDeCentavos(item.saldoCentavos)}
                  {item.saldoCentavos < valor && (
                    <span className="block text-xs text-destructive">menor que a linha</span>
                  )}
                </span>
              </Button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">
        A linha não pode passar do saldo em aberto: o excedente é juros e se lança pela tela do
        lançamento, ligando a baixa depois.
      </p>
    </div>
  );
}

/**
 * @param {{
 *   linha: object | null,
 *   onClose: () => void,
 *   onEscolher: (lancamento: { id: string, descricao: string, saldoCentavos: number }) => void,
 * }} props
 */
export function EscolherLancamentoDialog({ linha, onClose, onEscolher }) {
  return (
    <Dialog onOpenChange={(valor) => !valor && onClose()} open={Boolean(linha)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Escolher outro lançamento</DialogTitle>
          <DialogDescription>
            {linha
              ? `${linha.descricao} · ${formatarDia(linha.data)} · ${textoDeCentavos(valorAbsoluto(linha))}`
              : null}
          </DialogDescription>
        </DialogHeader>
        {linha && <Busca linha={linha} onEscolher={onEscolher} />}
      </DialogContent>
    </Dialog>
  );
}
