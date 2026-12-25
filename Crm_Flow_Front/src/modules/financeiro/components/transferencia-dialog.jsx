/**
 * @file Transferência entre contas (M7.1): idempotente pela `chave`, como a baixa. Não é receita
 * nem despesa: no fluxo geral ela não aparece. As duas contas têm de estar ativas e ser diferentes.
 */
import { useRef, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { DialogoComRascunho } from '@/components/dialogo-com-rascunho';
import { Button } from '@/components/ui/button';
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { useRascunhoDoDialogo } from '@/hooks/use-rascunho-do-dialogo';
import { toApiError } from '@/services/api-error';

import { criarTransferencia } from '../api/financeiro.api';
import { useMutacaoFinanceira } from '../hooks/use-financeiro';
import { assinaturaDoPedido, novaChave, validarTransferencia } from '../lib/financeiro';
import { erroDoCampo } from '../lib/formulario';
import { CampoDeData, CampoDeDinheiro, CampoDeSelect, CampoDeTexto } from './campos';

function FormDaTransferencia({ contas, onFeita }) {
  const [valores, setValores] = useState({
    contaOrigemId: '',
    contaDestinoId: '',
    valor: '',
    data: '',
    descricao: '',
  });
  const [errosLocais, setErrosLocais] = useState({});
  const pedidoRef = useRef({ chave: novaChave(), assinatura: null });
  const transferir = useMutacaoFinanceira((api, corpo) => criarTransferencia(api, corpo));
  const erroDaApi = transferir.error ? toApiError(transferir.error) : null;
  const erro = erroDoCampo(errosLocais, erroDaApi);
  const opcoes = contas.map((conta) => ({ valor: conta.id, rotulo: conta.nome }));
  const alterar = (parcial) => setValores((atuais) => ({ ...atuais, ...parcial }));

  useRascunhoDoDialogo(valores, transferir.isPending);

  function enviar(event) {
    event.preventDefault();

    const resultado = validarTransferencia(valores);

    if (resultado.erros) {
      setErrosLocais(resultado.erros);

      return;
    }

    setErrosLocais({});

    const assinatura = assinaturaDoPedido(resultado.corpo);

    if (pedidoRef.current.assinatura && pedidoRef.current.assinatura !== assinatura) {
      pedidoRef.current = { chave: novaChave(), assinatura };
    } else {
      pedidoRef.current.assinatura = assinatura;
    }

    transferir.mutate(
      { ...resultado.corpo, chave: pedidoRef.current.chave },
      { onSuccess: onFeita },
    );
  }

  return (
    <Form className="grid gap-4" noValidate onSubmit={enviar}>
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoDeSelect
          erro={erro('contaOrigemId')}
          id="transferencia-origem"
          onChange={(contaOrigemId) => alterar({ contaOrigemId })}
          opcoes={opcoes}
          placeholder="Escolha a conta"
          rotulo="De"
          value={valores.contaOrigemId}
        />
        <CampoDeSelect
          erro={erro('contaDestinoId')}
          id="transferencia-destino"
          onChange={(contaDestinoId) => alterar({ contaDestinoId })}
          opcoes={opcoes.filter((opcao) => opcao.valor !== valores.contaOrigemId)}
          placeholder="Escolha a conta"
          rotulo="Para"
          value={valores.contaDestinoId}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoDeDinheiro
          erro={erro('valorCentavos')}
          id="transferencia-valor"
          onChange={(valor) => alterar({ valor })}
          rotulo="Valor (R$)"
          value={valores.valor}
        />
        <CampoDeData
          ajuda="Em branco, vale hoje. Nunca futura."
          erro={erro('data')}
          id="transferencia-data"
          onChange={(data) => alterar({ data })}
          rotulo="Data"
          value={valores.data}
        />
      </div>
      <CampoDeTexto
        erro={erro('descricao')}
        id="transferencia-descricao"
        onChange={(descricao) => alterar({ descricao })}
        rotulo="Descrição (opcional)"
        value={valores.descricao}
      />
      <ApiErrorAlert error={erroDaApi} title="Não foi possível transferir" />
      <DialogFooter>
        <DialogClose
          render={<Button disabled={transferir.isPending} type="button" variant="outline" />}
        >
          Cancelar
        </DialogClose>
        <Button loading={transferir.isPending} loadingText="Transferindo…" type="submit">
          Transferir
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{ open: boolean, onOpenChange: (aberto: boolean) => void, contas: object[] }} props
 *   `contas` só as ativas
 */
export function TransferenciaDialog({ open, onOpenChange, contas }) {
  return (
    <DialogoComRascunho onClose={() => onOpenChange(false)} open={open}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Nova transferência</DialogTitle>
          <DialogDescription>
            Move dinheiro entre duas contas. Não conta como receita nem como despesa.
          </DialogDescription>
        </DialogHeader>
        {open && <FormDaTransferencia contas={contas} onFeita={() => onOpenChange(false)} />}
      </DialogContent>
    </DialogoComRascunho>
  );
}
