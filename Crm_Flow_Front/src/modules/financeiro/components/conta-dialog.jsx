/**
 * @file Nova conta ou edição (nome e saldo inicial, que pode ser negativo). Nome repetido dá 409,
 * mostrado junto do nome.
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
import { reaisDeCentavos } from '@/lib/dinheiro';
import { toApiError } from '@/services/api-error';

import { atualizarConta, criarConta } from '../api/financeiro.api';
import { useMutacaoFinanceira } from '../hooks/use-financeiro';
import { validarConta } from '../lib/financeiro';
import { erroDoCampo } from '../lib/formulario';
import { CampoDeDinheiro, CampoDeTexto } from './campos';

function inicialDoSaldo(centavos) {
  if (typeof centavos !== 'number') {
    return '';
  }

  return centavos < 0 ? `-${reaisDeCentavos(-centavos)}` : reaisDeCentavos(centavos);
}

function FormDaConta({ conta, onSalva }) {
  const [valores, setValores] = useState({
    nome: conta?.nome ?? '',
    saldoInicial: inicialDoSaldo(conta?.saldoInicialCentavos),
  });
  const [errosLocais, setErrosLocais] = useState({});
  const salvar = useMutacaoFinanceira((api, corpo) =>
    conta ? atualizarConta(api, conta.id, corpo) : criarConta(api, corpo),
  );
  const erroDaApi = salvar.error ? toApiError(salvar.error) : null;
  const conflito = erroDaApi?.code === 'RESOURCE_CONFLICT' ? erroDaApi.message : null;
  const erro = erroDoCampo({ ...errosLocais, ...(conflito && { nome: conflito }) }, erroDaApi);

  function enviar(event) {
    event.preventDefault();

    const resultado = validarConta(valores);

    if (resultado.erros) {
      setErrosLocais(resultado.erros);

      return;
    }

    setErrosLocais({});
    salvar.mutate(resultado.corpo, { onSuccess: onSalva });
  }

  return (
    <Form className="grid gap-4" noValidate onSubmit={enviar}>
      <CampoDeTexto
        erro={erro('nome')}
        id="conta-nome"
        onChange={(nome) => setValores((atuais) => ({ ...atuais, nome }))}
        placeholder="Ex.: Banco, Caixa da loja"
        rotulo="Nome"
        value={valores.nome}
      />
      <CampoDeDinheiro
        ajuda="Pode ser negativo, como -200,00."
        erro={erro('saldoInicialCentavos')}
        id="conta-saldo"
        inputMode="text"
        onChange={(saldoInicial) => setValores((atuais) => ({ ...atuais, saldoInicial }))}
        rotulo="Saldo inicial (R$)"
        value={valores.saldoInicial}
      />
      {erroDaApi && !conflito && (
        <ApiErrorAlert error={erroDaApi} title="Não foi possível salvar a conta" />
      )}
      <DialogFooter>
        <DialogClose
          render={<Button disabled={salvar.isPending} type="button" variant="outline" />}
        >
          Cancelar
        </DialogClose>
        <Button loading={salvar.isPending} loadingText="Salvando…" type="submit">
          {conta ? 'Salvar' : 'Criar conta'}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{ open: boolean, onOpenChange: (aberto: boolean) => void, conta?: object | null }} props
 *   `conta` = edição
 */
export function ContaDialog({ open, onOpenChange, conta = null }) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{conta ? 'Editar conta' : 'Nova conta'}</DialogTitle>
          <DialogDescription>
            O saldo atual soma o inicial, as baixas e as transferências.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <FormDaConta
            conta={conta}
            key={conta?.id ?? 'nova'}
            onSalva={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
