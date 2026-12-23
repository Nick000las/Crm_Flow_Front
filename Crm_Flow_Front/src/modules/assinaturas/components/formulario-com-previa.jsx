/**
 * @file Formulário em dois passos, comum a contratar e trocar (M9.2): os campos e, depois de conferir a
 * prévia, a confirmação, que envia o mesmo corpo da prévia. Um erro ao confirmar volta aos campos.
 */
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';

import { usePreviaDaAssinatura } from '../hooks/use-assinaturas';
import { erroPorCampo } from '../lib/assinaturas';
import { SEM_ENVIO } from '../lib/ciclo';
import { focarPrimeiroErro } from '../lib/foco';
import { ErroAoSalvar } from './erro-ao-salvar';
import { PreviaDaAssinatura } from './previa-da-assinatura';

/** O que foi pedido, à vista e com o foco: a tela trocou debaixo do botão que a pessoa apertou. */
function Conferencia({ previa, gravando, confirmar, confirmando, onVoltar, onConfirmar }) {
  const titulo = useRef(null);

  useEffect(() => titulo.current?.focus(), []);

  return (
    <div className="grid gap-4">
      <h2 className="text-base font-semibold outline-none" ref={titulo} tabIndex={-1}>
        Confira antes de confirmar
      </h2>
      <PreviaDaAssinatura previa={previa} />
      <p className="text-xs text-muted-foreground">{SEM_ENVIO}</p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button disabled={gravando} onClick={onVoltar} type="button" variant="outline">
          Voltar e mudar
        </Button>
        <Button loading={gravando} loadingText={confirmando} onClick={onConfirmar} type="button">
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
 * }} props `campos`: os que mostram o próprio erro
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
  children,
}) {
  const [valores, setValores] = useState(iniciais);
  const [erros, setErros] = useState({});
  // `{ corpo, previa }`: o que a pessoa está conferindo.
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

  if (conferida) {
    return (
      <Conferencia
        confirmando={confirmando}
        confirmar={confirmar}
        gravando={gravacao.isPending}
        onConfirmar={() =>
          gravacao.mutate(conferida.corpo, {
            onSuccess: onFeito,
            onError: () => {
              setConferida(null);
              focarPrimeiroErro(form);
            },
          })
        }
        onVoltar={() => setConferida(null)}
        previa={conferida.previa}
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
