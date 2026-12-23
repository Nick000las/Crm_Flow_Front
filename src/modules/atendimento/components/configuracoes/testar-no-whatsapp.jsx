/**
 * @file Testar no próprio WhatsApp do dono (S2-A17): o dono cadastra o número dele, manda mensagens
 * da conta dele para a empresa e avalia cada resposta do bot com 👍/👎 (botões de texto, não de
 * cor). Número de teste não cria pessoa nem negócio no CRM. Só o DONO, com a flag `atendimento.ia`.
 */
import { useId, useState } from 'react';
import { MessageSquare, Trash2 } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import {
  useDefinirNumeroDeTeste,
  useNumeroDeTeste,
  useRemoverNumeroDeTeste,
  useRespostasDoWhatsappDeTeste,
} from '../../hooks/use-testes-do-bot';
import {
  formatarNumeroDeTeste,
  normalizarNumeroDeTeste,
  quandoTexto,
} from '../../lib/testes-do-bot';
import { TEXTOS_TESTES as T } from '../../lib/testes-do-bot-textos';
import { AvaliacaoDaResposta } from './avaliacao-da-resposta';

/** A conversa do número de teste: cadastro, respostas do bot e 👍/👎 de cada uma. */
export function TestarNoWhatsapp() {
  const id = useId();
  const numero = useNumeroDeTeste();
  const salvar = useDefinirNumeroDeTeste();
  const remover = useRemoverNumeroDeTeste();
  const cadastrado = Boolean(numero.data?.numero);
  const respostas = useRespostasDoWhatsappDeTeste(cadastrado);
  const [campo, setCampo] = useState('');
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');

  function cadastrar(event) {
    event.preventDefault();

    const normalizado = normalizarNumeroDeTeste(campo);

    if (!normalizado.valido || !normalizado.numero) {
      setErro(T.whatsappErroNumero);
      setAviso('');

      return;
    }

    setErro('');

    salvar.mutate(normalizado.numero, {
      onSuccess: (dados) => {
        setCampo('');
        setAviso(T.whatsappSalvo(formatarNumeroDeTeste(dados.numero) ?? ''));
      },
    });
  }

  function tirar() {
    setAviso('');
    remover.mutate(undefined, { onSuccess: () => setAviso(T.whatsappRemovido) });
  }

  const erroDaLeitura = numero.error ?? respostas.error;

  return (
    <Card className="grid min-w-0 gap-4 p-5" layout="plain">
      <div className="grid gap-0.5">
        <h3 className="text-sm font-semibold">{T.whatsappTitulo}</h3>
        <p className="text-xs text-muted-foreground">{T.whatsappDescricao}</p>
      </div>
      <Alert variant="info">
        <p className="text-xs text-foreground">{T.whatsappSemEfeito}</p>
      </Alert>

      {erroDaLeitura && <ApiErrorAlert error={erroDaLeitura} />}

      {numero.isPending && (
        <p className="text-sm text-muted-foreground" role="status">
          {T.carregando}
        </p>
      )}

      {numero.data && !cadastrado && (
        <>
          <p className="text-sm text-muted-foreground">{T.whatsappVazio}</p>
          <Form className="grid min-w-0 gap-2" noValidate onSubmit={cadastrar}>
            <Label htmlFor={`${id}-numero`}>{T.whatsappCampo}</Label>
            <Input
              aria-describedby={`${id}-ajuda`}
              aria-invalid={erro ? true : undefined}
              id={`${id}-numero`}
              inputMode="tel"
              onChange={(event) => setCampo(event.target.value)}
              value={campo}
            />
            <p className="text-xs text-muted-foreground" id={`${id}-ajuda`}>
              {erro || T.whatsappAjuda}
            </p>
            <div>
              <Button
                loading={salvar.isPending}
                loadingText={T.whatsappSalvando}
                size="sm"
                type="submit"
              >
                <MessageSquare aria-hidden="true" />
                {T.whatsappSalvar}
              </Button>
            </div>
            {salvar.error && <ApiErrorAlert error={salvar.error} title={T.whatsappFalhou} />}
          </Form>
        </>
      )}

      {cadastrado && (
        <div className="flow-aparece grid min-w-0 gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-foreground" role="status">
              {T.whatsappCadastrado(
                formatarNumeroDeTeste(numero.data.numero) ?? numero.data.numero,
                quandoTexto(numero.data.cadastradoEm),
              )}
            </p>
            <Button
              loading={remover.isPending}
              loadingText={T.whatsappRemovendo}
              onClick={tirar}
              size="xs"
              variant="outline"
            >
              <Trash2 aria-hidden="true" />
              {T.whatsappRemover}
            </Button>
          </div>
          {aviso && (
            <p className="flow-aparece text-xs text-muted-foreground" role="status">
              {aviso}
            </p>
          )}

          <h4 className="text-sm font-medium text-foreground">{T.whatsappRespostasTitulo}</h4>
          {respostas.data?.itens?.length === 0 && (
            <p className="text-sm text-muted-foreground">{T.whatsappRespostasVazias}</p>
          )}
          <ListaAnimada
            aria-label={T.whatsappRespostasTitulo}
            className="grid gap-2"
            ordem={(respostas.data?.itens ?? []).map((resposta) => resposta.id)}
          >
            {(respostas.data?.itens ?? []).map((resposta) => (
              <li
                className="surface-subtle grid min-w-0 gap-2 p-3.5"
                data-item-animado={resposta.id}
                key={resposta.id}
              >
                <p className="break-words text-sm text-foreground">{resposta.trechoDaResposta}</p>
                <p className="text-xs text-muted-foreground">
                  {T.whatsappRespostaQuando(quandoTexto(resposta.recebidaEm))}
                </p>
                <AvaliacaoDaResposta
                  origem="whatsapp"
                  trechoDaResposta={resposta.trechoDaResposta}
                />
              </li>
            ))}
          </ListaAnimada>
        </div>
      )}
    </Card>
  );
}
