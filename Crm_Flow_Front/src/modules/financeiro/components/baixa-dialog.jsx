/**
 * @file Registrar baixa (M7.1). A `chave` nasce quando o formulário abre e vai igual em cada
 * tentativa (clique duplo, rede caindo): o back devolve a mesma baixa. Mudou o conteúdo, chave
 * nova — a mesma chave com outro conteúdo daria 409. A conta já vem escolhida quando só há uma ativa
 * ou quando a última usada ainda vale.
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
import { useAuth } from '@/hooks/useAuth';
import { reaisDeCentavos, textoDeCentavos } from '@/lib/dinheiro';
import { lerPreferencia, salvarPreferencia } from '@/lib/preferencia-local';
import { toApiError } from '@/services/api-error';

import { registrarBaixa } from '../api/financeiro.api';
import { useContas, useMutacaoFinanceira } from '../hooks/use-financeiro';
import {
  assinaturaDoPedido,
  chaveDaUltimaConta,
  contaSugerida,
  descontoDaQuitacao,
  FORMAS,
  novaChave,
  validarBaixa,
} from '../lib/financeiro';
import { erroDoCampo, opcoesDe } from '../lib/formulario';
import { CampoDeData, CampoDeDinheiro, CampoDeSelect } from './campos';

function FormDaBaixa({ lancamento, onResultado, onRegistrada }) {
  const { user } = useAuth();
  const saldo = lancamento.saldoCentavos;
  const chaveDaConta = chaveDaUltimaConta(user?.tenantId, lancamento.natureza);
  const [ultimaConta] = useState(() => lerPreferencia(chaveDaConta));
  const [digitados, setDigitados] = useState({
    // `null` = a pessoa ainda não mexeu: vale a sugerida.
    contaId: null,
    forma: 'pix',
    valor: reaisDeCentavos(saldo),
    juros: '',
    desconto: '',
    data: '',
  });
  const [errosLocais, setErrosLocais] = useState({});
  // A chave e a assinatura do último envio: reenviar o mesmo conteúdo usa a mesma chave.
  const pedidoRef = useRef({ chave: novaChave(), assinatura: null });
  const contasQuery = useContas();
  const contas = (contasQuery.data ?? []).filter((conta) => !conta.arquivada);
  const valores = {
    ...digitados,
    contaId: digitados.contaId ?? contaSugerida(contas, ultimaConta),
  };
  const registrar = useMutacaoFinanceira(async (authApi, corpo) => {
    const baixa = await registrarBaixa(authApi, lancamento.id, corpo);

    // Aqui, e não no `onSuccess`: a tela pode ter sido trocada durante o envio.
    onResultado?.(baixa);
    salvarPreferencia(chaveDaConta, corpo.contaId);

    return baixa;
  });
  const erroDaApi = registrar.error ? toApiError(registrar.error) : null;
  const erro = erroDoCampo(errosLocais, erroDaApi);
  const alterar = (parcial) => setDigitados((atuais) => ({ ...atuais, ...parcial }));

  useRascunhoDoDialogo(digitados, registrar.isPending);

  function quitarComDesconto() {
    const { descontoCentavos, erros } = descontoDaQuitacao(valores.valor, saldo);

    setErrosLocais(erros ?? {});

    if (!erros) {
      alterar({ desconto: reaisDeCentavos(descontoCentavos) });
    }
  }

  function enviar(event) {
    event.preventDefault();

    const resultado = validarBaixa(valores, saldo);

    if (resultado.erros) {
      setErrosLocais(resultado.erros);

      return;
    }

    setErrosLocais({});
    // Fixa a conta enviada: reenviar não pode trocar de conta (nem de chave) se a lista mudar.
    alterar({ contaId: valores.contaId });

    const assinatura = assinaturaDoPedido(resultado.corpo);

    if (pedidoRef.current.assinatura && pedidoRef.current.assinatura !== assinatura) {
      pedidoRef.current = { chave: novaChave(), assinatura };
    } else {
      pedidoRef.current.assinatura = assinatura;
    }

    registrar.mutate(
      { ...resultado.corpo, chave: pedidoRef.current.chave },
      { onSuccess: onRegistrada },
    );
  }

  return (
    <Form className="grid gap-4" noValidate onSubmit={enviar}>
      <p className="text-sm">
        Saldo em aberto:{' '}
        <span className="font-semibold tabular-nums">{textoDeCentavos(saldo)}</span>
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <CampoDeSelect
          ajuda={
            contas.length === 0 && contasQuery.isSuccess
              ? 'Crie uma conta antes, em Contas.'
              : undefined
          }
          erro={erro('contaId')}
          id="baixa-conta"
          onChange={(contaId) => alterar({ contaId })}
          opcoes={contas.map((conta) => ({ valor: conta.id, rotulo: conta.nome }))}
          placeholder="Escolha a conta"
          rotulo="Conta"
          value={valores.contaId}
        />
        <CampoDeSelect
          erro={erro('forma')}
          id="baixa-forma"
          onChange={(forma) => forma && alterar({ forma })}
          opcoes={opcoesDe(FORMAS)}
          rotulo="Forma"
          value={valores.forma}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <CampoDeDinheiro
          ajuda="Menor que o saldo = baixa parcial."
          erro={erro('valorCentavos')}
          id="baixa-valor"
          onChange={(valor) => alterar({ valor })}
          rotulo="Valor (R$)"
          value={valores.valor}
        />
        <CampoDeDinheiro
          ajuda="Pago a mais; não abate o saldo."
          erro={erro('jurosCentavos')}
          id="baixa-juros"
          onChange={(juros) => alterar({ juros })}
          rotulo="Juros/multa (R$)"
          value={valores.juros}
        />
        <CampoDeDinheiro
          ajuda="Só quitando."
          erro={erro('descontoCentavos')}
          id="baixa-desconto"
          onChange={(desconto) => alterar({ desconto })}
          rotulo="Desconto (R$)"
          value={valores.desconto}
        />
      </div>

      <div>
        <Button onClick={quitarComDesconto} size="sm" type="button" variant="outline">
          Quitar com desconto
        </Button>
      </div>

      <CampoDeData
        ajuda="Em branco, vale hoje. Pode ser uma data passada, nunca futura."
        erro={erro('data')}
        id="baixa-data"
        onChange={(data) => alterar({ data })}
        rotulo="Data da baixa"
        value={valores.data}
      />

      <ApiErrorAlert error={erroDaApi} title="Não foi possível registrar a baixa" />

      <DialogFooter>
        <DialogClose
          render={<Button disabled={registrar.isPending} type="button" variant="outline" />}
        >
          Cancelar
        </DialogClose>
        <Button loading={registrar.isPending} loadingText="Registrando…" type="submit">
          Registrar baixa
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{ lancamento: object | null, onOpenChange: (aberto: boolean) => void,
 *   onRegistrada?: (baixa: { semRegra?: { id: string, nome: string }[] }) => void }} props
 *   `lancamento` aberto = dialog aberto
 */
export function BaixaDialog({ lancamento, onOpenChange, onRegistrada }) {
  return (
    <DialogoComRascunho onClose={() => onOpenChange(false)} open={Boolean(lancamento)}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Registrar baixa</DialogTitle>
          <DialogDescription>{lancamento?.descricao}</DialogDescription>
        </DialogHeader>
        {lancamento && (
          <FormDaBaixa
            key={lancamento.id}
            lancamento={lancamento}
            onRegistrada={() => onOpenChange(false)}
            onResultado={onRegistrada}
          />
        )}
      </DialogContent>
    </DialogoComRascunho>
  );
}
