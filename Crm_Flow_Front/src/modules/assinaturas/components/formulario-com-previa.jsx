/**
 * @file Formulário em dois passos, comum a contratar, trocar (M9.2) e migrar (M9.8): os campos e, depois de conferir a
 * prévia, a confirmação, que envia o mesmo corpo e o `previaHash` dela. Se o resultado mudou desde a prévia, ela é
 * calculada de novo, para conferir outra vez; outro erro ao confirmar volta aos campos.
 */
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { toApiError } from '@/services/api-error';

import { usePreviaDaAssinatura } from '../hooks/use-assinaturas';
import { erroPorCampo } from '../lib/assinaturas';
import { focarPrimeiroErro } from '../lib/foco';
import { ErroAoSalvar } from './erro-ao-salvar';
import { PreviaDaAssinatura } from './previa-da-assinatura';
import { TextoDoEnvio } from './texto-do-envio';

/** O que foi pedido, à vista e com o foco: a tela trocou debaixo do botão que a pessoa apertou. */
function Conferencia({
  clienteId,
  Previa,
  previa,
  mudou,
  recalculando,
  gravando,
  confirmar,
  confirmando,
  onVoltar,
  onConfirmar,
}) {
  const titulo = useRef(null);

  // Também com a prévia nova: os valores mudaram, e é preciso reler.
  useEffect(() => titulo.current?.focus(), [previa]);

  return (
    <div className="grid gap-4">
      <h2 className="text-base font-semibold outline-none" ref={titulo} tabIndex={-1}>
        Confira antes de confirmar
      </h2>
      {mudou && (
        <p
          className="rounded-lg border border-warning/25 bg-warning/15 px-3 py-2 text-sm"
          role="alert"
        >
          O resultado mudou depois da prévia, e nada foi gravado. Confira os valores novos e
          confirme de novo.
        </p>
      )}
      <Previa previa={previa} />
      <TextoDoEnvio clienteId={clienteId} />
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          disabled={gravando || recalculando}
          onClick={onVoltar}
          type="button"
          variant="outline"
        >
          Voltar e mudar
        </Button>
        <Button
          loading={gravando || recalculando}
          loadingText={recalculando ? 'Calculando de novo…' : confirmando}
          onClick={onConfirmar}
          type="button"
        >
          {confirmar}
        </Button>
      </div>
    </div>
  );
}

/**
 * @param {{ iniciais: any, campos: string[], confirmar: string, confirmando: string,
 *   ler: (valores: any) => { corpo?: any, erros?: Record<string, string> },
 *   calcular: (api: any, corpo: any) => Promise<any>,
 *   gravacao: import('@tanstack/react-query').UseMutationResult<any, any, any>,
 *   onFeito: (assinatura: any) => void,
 *   children: (dados: { valores: any, mudar: (parcial: object) => void, erro: (chave: string) => string | null }) => import('react').ReactNode,
 *   clienteId?: string, Previa?: import('react').ComponentType<{ previa: any }>,
 * }} props `campos`: os que mostram o próprio erro;
 *   `clienteId`: se o corpo não o traz
 */
export function FormularioComPrevia({
  iniciais,
  campos,
  confirmar,
  confirmando,
  ler,
  calcular,
  gravacao,
  onFeito,
  clienteId,
  Previa = PreviaDaAssinatura,
  children,
}) {
  const [valores, setValores] = useState(iniciais);
  const [erros, setErros] = useState({});
  // `{ corpo, previa, mudou }`: o que a pessoa está conferindo; `mudou`, se não é a primeira prévia.
  const [conferida, setConferida] = useState(null);
  const form = useRef(null);
  const previa = usePreviaDaAssinatura(calcular);
  const erroDaApi = gravacao.error ?? previa.error;
  const lido = ler(valores);
  const nadaMudou = Boolean(lido.corpo) && Object.keys(lido.corpo).length === 0;

  function mudar(parcial) {
    setValores((atuais) => ({ ...atuais, ...parcial }));
    setErros({});
    previa.reset();
    gravacao.reset();
  }

  function enviar(event) {
    event.preventDefault();

    if (previa.isPending || nadaMudou) {
      return;
    }

    if (lido.erros) {
      setErros(lido.erros);
      focarPrimeiroErro(form);

      return;
    }

    gravacao.reset();

    previa.mutate(lido.corpo, {
      onSuccess: (resposta) => setConferida({ corpo: lido.corpo, previa: resposta }),
      onError: () => focarPrimeiroErro(form),
    });
  }

  function voltarAosCampos() {
    setConferida(null);
    focarPrimeiroErro(form);
  }

  function confirmarConferida() {
    const { corpo } = conferida;

    gravacao.mutate(
      { ...corpo, previaHash: conferida.previa.previaHash },
      {
        onSuccess: onFeito,
        onError: (error) => {
          if (!toApiError(error).fields?.previaHash) {
            voltarAosCampos();

            return;
          }

          gravacao.reset();

          previa.mutate(corpo, {
            onSuccess: (resposta) => setConferida({ corpo, previa: resposta, mudou: true }),
            onError: voltarAosCampos,
          });
        },
      },
    );
  }

  if (conferida) {
    return (
      <Conferencia
        Previa={Previa}
        clienteId={clienteId ?? conferida.corpo.clienteId}
        confirmando={confirmando}
        confirmar={confirmar}
        gravando={gravacao.isPending}
        mudou={conferida.mudou}
        onConfirmar={confirmarConferida}
        onVoltar={() => setConferida(null)}
        previa={conferida.previa}
        recalculando={previa.isPending}
      />
    );
  }

  return (
    <Form className="grid gap-5" noValidate onSubmit={enviar} ref={form}>
      {/* Enquanto a prévia é calculada, mudar um campo a deixaria velha. */}
      <fieldset className="contents" disabled={previa.isPending}>
        {children({ valores, mudar, erro: erroPorCampo(erros, erroDaApi) })}
      </fieldset>
      <ErroAoSalvar campos={campos} error={erroDaApi} title="Não foi possível continuar" />
      <div className="flex justify-end">
        <Button
          disabled={nadaMudou}
          loading={previa.isPending}
          loadingText="Calculando…"
          type="submit"
        >
          Ver prévia
        </Button>
      </div>
    </Form>
  );
}
