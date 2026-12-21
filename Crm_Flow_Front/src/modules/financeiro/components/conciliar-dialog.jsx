/**
 * @file Confirmação de "conciliar a linha do extrato com um lançamento" (M7.2): a baixa nasce com o
 * valor, a data e a conta da linha (sem juros nem desconto). O extrato não diz a forma de
 * pagamento, então o usuário confirma uma (a mais comum já vem marcada).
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
import { Form } from '@/components/ui/form';
import { textoDeCentavos } from '@/lib/dinheiro';
import { toApiError } from '@/services/api-error';

import { corpoDaConciliacao, valorAbsoluto } from '../lib/conciliacao';
import { FORMAS, formatarDia } from '../lib/financeiro';
import { erroDoCampo, opcoesDe } from '../lib/formulario';
import { CampoDeSelect } from './campos';

function FormDaConciliacao({ linha, lancamento, formaInicial, onConfirm, onFeito }) {
  const [forma, setForma] = useState(formaInicial);
  const [erroLocal, setErroLocal] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [erroDaApi, setErroDaApi] = useState(null);
  const erro = erroDoCampo(erroLocal ? { forma: erroLocal } : {}, erroDaApi);

  async function enviar(event) {
    event.preventDefault();

    if (enviando) {
      return;
    }

    const resultado = corpoDaConciliacao({ lancamentoId: lancamento.id, forma });

    if (resultado.erro) {
      setErroLocal(resultado.erro);

      return;
    }

    setErroLocal(null);
    setErroDaApi(null);
    setEnviando(true);

    try {
      await onConfirm(resultado.corpo);
      onFeito();
    } catch (error) {
      setErroDaApi(toApiError(error));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Form className="grid gap-4" noValidate onSubmit={enviar}>
      <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border p-3 text-sm">
        <div className="col-span-2">
          <dt className="text-xs text-muted-foreground">Lançamento</dt>
          <dd className="font-medium">{lancamento.descricao}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Valor da baixa</dt>
          <dd className="tabular-nums">{textoDeCentavos(valorAbsoluto(linha))}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Data da baixa</dt>
          <dd className="tabular-nums">{formatarDia(linha.data)}</dd>
        </div>
        {lancamento.saldoCentavos !== undefined && (
          <div>
            <dt className="text-xs text-muted-foreground">Saldo em aberto</dt>
            <dd className="tabular-nums">{textoDeCentavos(lancamento.saldoCentavos)}</dd>
          </div>
        )}
      </dl>
      <p className="text-xs text-muted-foreground">
        O valor, a data e a conta vêm da linha do extrato, sem juros nem desconto.
        {lancamento.saldoCentavos !== undefined &&
          lancamento.saldoCentavos > valorAbsoluto(linha) &&
          ' O lançamento fica parcial.'}
      </p>
      <CampoDeSelect
        erro={erro('forma')}
        id="conciliar-forma"
        onChange={(valor) => valor && setForma(valor)}
        opcoes={opcoesDe(FORMAS)}
        rotulo="Forma de pagamento"
        value={forma}
      />
      <ApiErrorAlert error={erroDaApi} title="Não foi possível conciliar" />
      <DialogFooter>
        <DialogClose render={<Button disabled={enviando} type="button" variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button loading={enviando} loadingText="Conciliando…" type="submit">
          Conciliar
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{
 *   linha: object | null,
 *   lancamento: { id: string, descricao: string, saldoCentavos?: number } | null,
 *   formaInicial: string,
 *   onClose: () => void,
 *   onConfirm: (corpo: object) => Promise<unknown>,
 * }} props
 */
export function ConciliarDialog({ linha, lancamento, formaInicial, onClose, onConfirm }) {
  const aberto = Boolean(linha && lancamento);

  return (
    <Dialog onOpenChange={(valor) => !valor && onClose()} open={aberto}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Conciliar com o lançamento</DialogTitle>
          <DialogDescription>
            Cria a baixa do lançamento e liga a linha do extrato a ela.
          </DialogDescription>
        </DialogHeader>
        {aberto && (
          <FormDaConciliacao
            formaInicial={formaInicial}
            lancamento={lancamento}
            linha={linha}
            onConfirm={onConfirm}
            onFeito={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
