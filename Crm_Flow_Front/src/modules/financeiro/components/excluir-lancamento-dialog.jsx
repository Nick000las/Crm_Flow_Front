/**
 * @file Excluir lançamento (M7.1): vai para a lixeira (apagada de vez em 30 dias). Na série,
 * "Só esta" ou "Esta e as próximas" (sem baixa); na recorrência, a série é encerrada. Com baixa
 * ativa o back dá 409: o dialog avisa e leva às baixas para estornar.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Radio } from '@/components/ui/radio';

import { excluirLancamento } from '../api/financeiro.api';
import { useMutacaoFinanceira } from '../hooks/use-financeiro';

function FormDaExclusao({ lancamento, comBaixa, onExcluido, onVerBaixas }) {
  const [escopo, setEscopo] = useState('esta');
  const excluir = useMutacaoFinanceira((api) => excluirLancamento(api, lancamento.id, escopo));
  const recorrente = lancamento.serie?.tipo === 'recorrencia';

  if (comBaixa) {
    return (
      <div className="grid gap-4">
        <p className="text-sm">
          Este lançamento tem baixa ativa. Estorne as baixas antes de excluir.
        </p>
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>Fechar</DialogClose>
          <Button onClick={onVerBaixas} type="button">
            Ver baixas
          </Button>
        </DialogFooter>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {lancamento.serie && (
        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-medium">Excluir</legend>
          {[
            ['esta', 'Só esta'],
            [
              'proximas',
              recorrente
                ? 'Esta e as próximas (encerra a recorrência)'
                : 'Esta e as próximas sem baixa',
            ],
          ].map(([valor, rotulo]) => (
            <div className="flex items-center gap-2" key={valor}>
              <Radio
                checked={escopo === valor}
                id={`excluir-escopo-${valor}`}
                name="excluir-escopo"
                onChange={() => setEscopo(valor)}
              />
              <Label className="cursor-pointer font-normal" htmlFor={`excluir-escopo-${valor}`}>
                {rotulo}
              </Label>
            </div>
          ))}
        </fieldset>
      )}
      <ApiErrorAlert error={excluir.error} title="Não foi possível excluir" />
      <DialogFooter>
        <DialogClose
          render={<Button disabled={excluir.isPending} type="button" variant="outline" />}
        >
          Cancelar
        </DialogClose>
        <Button
          loading={excluir.isPending}
          loadingText="Excluindo…"
          onClick={() => excluir.mutate(undefined, { onSuccess: onExcluido })}
          type="button"
          variant="destructive"
        >
          Mandar para a lixeira
        </Button>
      </DialogFooter>
    </div>
  );
}

/**
 * @param {{
 *   lancamento: object | null,
 *   comBaixa: boolean,
 *   onOpenChange: (aberto: boolean) => void,
 *   onExcluido: () => void,
 *   onVerBaixas: () => void,
 * }} props `lancamento` aberto = dialog aberto
 */
export function ExcluirLancamentoDialog({
  lancamento,
  comBaixa,
  onOpenChange,
  onExcluido,
  onVerBaixas,
}) {
  return (
    <Dialog onOpenChange={onOpenChange} open={Boolean(lancamento)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Excluir “{lancamento?.descricao}”?</DialogTitle>
          <DialogDescription>
            Vai para a lixeira, de onde dá para restaurar por 30 dias.
          </DialogDescription>
        </DialogHeader>
        {lancamento && (
          <FormDaExclusao
            comBaixa={comBaixa}
            lancamento={lancamento}
            onExcluido={() => {
              onOpenChange(false);
              onExcluido();
            }}
            onVerBaixas={() => {
              onOpenChange(false);
              onVerBaixas();
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
