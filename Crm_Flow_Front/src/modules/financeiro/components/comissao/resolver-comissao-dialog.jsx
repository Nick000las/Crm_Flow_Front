/**
 * @file Resolver uma comissão pendente (M7.4): o cliente teve o pagamento estornado depois de a
 * comissão ser paga, e o DONO diz que já acertou por fora. Só tira o alerta: o saldo da conta a
 * pagar, se houver, continua em aberto.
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

import { resolverComissao } from '../../api/financeiro.api';
import { useMutacaoFinanceira } from '../../hooks/use-financeiro';
import { OBSERVACAO_MAX } from '../../lib/comissao';
import { erroDoCampo } from '../../lib/formulario';
import { CampoDeTextoLongo } from '../campos';

function Formulario({ comissao, onVerConta, onResolvida }) {
  const [observacao, setObservacao] = useState('');
  const resolver = useMutacaoFinanceira((api, corpo) => resolverComissao(api, comissao.id, corpo));
  const erroDaApi = resolver.error ? toApiError(resolver.error) : null;
  const erro = erroDoCampo({}, erroDaApi);

  function enviar(event) {
    event.preventDefault();

    const texto = observacao.trim();

    resolver.mutate(texto ? { observacao: texto } : {}, { onSuccess: onResolvida });
  }

  return (
    <Form className="grid gap-4" noValidate onSubmit={enviar}>
      <div className="grid gap-2 text-sm">
        <p>
          Isto só tira o alerta. Se a comissão foi paga em parte, o saldo da conta a pagar continua
          em aberto.
        </p>
        <p>
          Se a pessoa devolveu o dinheiro, estorne o pagamento na conta a pagar: a comissão é
          cancelada sozinha.
        </p>
        {comissao.lancamentoId && (
          <div>
            <Button onClick={onVerConta} size="sm" type="button" variant="outline">
              Ver a conta a pagar
            </Button>
          </div>
        )}
      </div>
      <CampoDeTextoLongo
        ajuda="Opcional. Ex.: descontado na comissão de janeiro."
        erro={erro('observacao')}
        id="resolver-observacao"
        maxLength={OBSERVACAO_MAX}
        onChange={setObservacao}
        rotulo="Como foi acertado"
        value={observacao}
      />
      <ApiErrorAlert error={erroDaApi} title="Não foi possível resolver" />
      <DialogFooter>
        <DialogClose
          render={<Button disabled={resolver.isPending} type="button" variant="outline" />}
        >
          Cancelar
        </DialogClose>
        <Button loading={resolver.isPending} loadingText="Salvando…" type="submit">
          Já acertei
        </Button>
      </DialogFooter>
    </Form>
  );
}

/** @param {{ comissao: any | null, onClose: () => void, onVerConta: (lancamentoId: string) => void, onResolvida: () => void }} props */
export function ResolverComissaoDialog({ comissao, onClose, onVerConta, onResolvida }) {
  return (
    <Dialog onOpenChange={(aberto) => !aberto && onClose()} open={Boolean(comissao)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Resolver a comissão pendente?</DialogTitle>
          <DialogDescription>
            {comissao &&
              `${comissao.profissional.nome}, ${textoDeCentavos(comissao.valorCentavos)}: o pagamento do cliente foi estornado depois de a comissão ser paga.`}
          </DialogDescription>
        </DialogHeader>
        {comissao && (
          <Formulario
            comissao={comissao}
            key={comissao.id}
            onResolvida={onResolvida}
            onVerConta={() => onVerConta(comissao.lancamentoId)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
