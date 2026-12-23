/**
 * @file Janela de escrever, responder ou reenviar um e-mail ao lead (Negócio M6.4). A chave nasce
 * com a janela e se repete quando não veio resposta, para o lead não receber duas vezes; por isso
 * o conteúdo trava nesse caso (o back devolveria o e-mail antigo). O envio que falhou responde 201
 * com `falhou`, e tentar de novo pede outra chave.
 */
import { useState } from 'react';
import { TriangleAlert } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { getFieldError, toApiError } from '@/services/api';

import { useEnviarEmail } from '../../hooks/use-emails';
import {
  assuntoDoEmail,
  corpoDoEnvio,
  ESTADO_EMAIL,
  LIMITES_EMAIL,
  MENSAGENS_EMAIL,
  motivoDaFalha,
  rascunhoInicial,
  resultadoIncerto,
  usoDoDia,
  validarEmail,
} from '../../lib/emails';
import { CampoForm } from '../campo-form';

const ID_ASSUNTO = 'email-assunto';
const ID_TEXTO = 'email-texto';

const novaChave = () => globalThis.crypto.randomUUID();

/** O motivo da recusa que o back prende a um campo que a janela não tem. */
const erroForaDosCampos = (erro) =>
  getFieldError(erro, 'id') ?? getFieldError(erro, 'emRespostaA') ?? getFieldError(erro, 'chave');

/** O que a pessoa precisa saber antes de escrever. */
function Avisos({ optOutEmail, responderA, reenviar, destinatario, uso }) {
  return (
    <>
      {optOutEmail && (
        <Alert icon={TriangleAlert} variant="warning">
          <p>Este lead pediu para não receber e-mails. Escreva só se for mesmo necessário.</p>
        </Alert>
      )}
      {responderA?.outroRemetente && responderA.remetente && (
        <Alert icon={TriangleAlert} variant="warning">
          <p className="break-words">
            O e-mail veio de {responderA.remetente}, mas a resposta vai para {destinatario}, o
            endereço do lead.
          </p>
        </Alert>
      )}
      {reenviar && (
        <Alert icon={TriangleAlert} variant="warning">
          <p>{motivoDaFalha(reenviar)} Este será um novo envio.</p>
        </Alert>
      )}
      {uso?.esgotado && (
        <Alert icon={TriangleAlert} variant="warning">
          <p>{uso.texto}</p>
        </Alert>
      )}
    </>
  );
}

/**
 * Montada só aberta: cada abertura começa com outra chave.
 *
 * @param {{
 *   leadId: string,
 *   destinatario: string,
 *   optOutEmail?: boolean,
 *   config?: import('../../api/emails.api').ConfigEmail,
 *   responderA?: import('../../api/emails.api').EmailDoLead | null,
 *   reenviar?: import('../../api/emails.api').EmailDoLead | null,
 *   onEnviado: (aviso: string) => void,
 *   onFechar: () => void,
 * }} props
 */
export function EscreverDialog({
  leadId,
  destinatario,
  optOutEmail = false,
  config,
  responderA = null,
  reenviar = null,
  onEnviado,
  onFechar,
}) {
  const [inicial] = useState(() => rascunhoInicial({ responderA, reenviar }));
  const [chave, setChave] = useState(novaChave);
  const [assunto, setAssunto] = useState(inicial.assunto);
  const [texto, setTexto] = useState(inicial.texto);
  const [erros, setErros] = useState({});
  const [falha, setFalha] = useState(null);
  const [descartando, setDescartando] = useState(false);
  const enviar = useEnviarEmail(leadId);

  const erroApi = enviar.error ? toApiError(enviar.error) : null;
  const incerto = Boolean(erroApi) && resultadoIncerto(erroApi);
  const sujo = assunto !== inicial.assunto || texto !== inicial.texto;
  const erroDoAssunto = erros.assunto ?? (erroApi && getFieldError(erroApi, 'assunto'));
  const erroDoTexto = erros.texto ?? (erroApi && getFieldError(erroApi, 'texto'));
  const recusa = erroApi && erroForaDosCampos(erroApi);
  const uso = config ? usoDoDia(config) : null;

  function mudar(campo, definir) {
    return (event) => {
      definir(event.target.value);
      setErros((atuais) => ({ ...atuais, [campo]: undefined }));
      setFalha(null);

      if (enviar.error) {
        enviar.reset();
      }
    };
  }

  function pedirFechar() {
    if (enviar.isPending) {
      return;
    }

    if (sujo) {
      setDescartando(true);
    } else {
      onFechar();
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (enviar.isPending) {
      return;
    }

    const encontrados = validarEmail({ assunto, texto });

    if (Object.keys(encontrados).length > 0) {
      setErros(encontrados);
      document.getElementById(encontrados.assunto ? ID_ASSUNTO : ID_TEXTO)?.focus();

      return;
    }

    setFalha(null);

    enviar.mutate(corpoDoEnvio(chave, { assunto, texto, emRespostaA: inicial.emRespostaA }), {
      onSuccess: (item) => {
        if (item.estado === ESTADO_EMAIL.FALHOU) {
          setFalha(motivoDaFalha(item));
          setChave(novaChave());

          return;
        }

        onEnviado(
          item.estado === ESTADO_EMAIL.ENVIANDO
            ? 'O e-mail está sendo enviado.'
            : 'E-mail enviado.',
        );
      },
      onError: (error) => {
        // A chave já é de outro envio: a próxima tentativa precisa de uma nova.
        if (getFieldError(error, 'chave')) {
          setChave(novaChave());
        }
      },
    });
  }

  return (
    <>
      <Dialog onOpenChange={(proximo) => !proximo && pedirFechar()} open>
        <DialogContent className="sm:max-w-2xl" showCloseButton={!enviar.isPending}>
          <DialogHeader>
            <DialogTitle>{responderA ? 'Responder e-mail' : 'Escrever e-mail'}</DialogTitle>
            <DialogDescription className="break-words">
              Para {destinatario}
              {responderA && `, em resposta a "${assuntoDoEmail(responderA)}"`}.
              {config?.recebimentoDisponivel && ' A resposta do lead volta para esta ficha.'}
            </DialogDescription>
          </DialogHeader>

          <Form className="grid gap-4" noValidate onSubmit={handleSubmit}>
            <Avisos
              destinatario={destinatario}
              optOutEmail={optOutEmail}
              reenviar={reenviar}
              responderA={responderA}
              uso={uso}
            />

            <CampoForm erro={erroDoAssunto} id={ID_ASSUNTO} label="Assunto" obrigatorio>
              {(controle) => (
                <Input
                  {...controle}
                  autoComplete="off"
                  autoFocus={!responderA}
                  maxLength={LIMITES_EMAIL.ASSUNTO}
                  onChange={mudar('assunto', setAssunto)}
                  readOnly={enviar.isPending || incerto}
                  value={assunto}
                />
              )}
            </CampoForm>

            <CampoForm
              ajuda="Só texto, sem anexos."
              erro={erroDoTexto}
              id={ID_TEXTO}
              label="Mensagem"
              obrigatorio
            >
              {(controle) => (
                <Textarea
                  {...controle}
                  autoFocus={Boolean(responderA)}
                  className="min-h-48"
                  maxLength={LIMITES_EMAIL.TEXTO}
                  onChange={mudar('texto', setTexto)}
                  readOnly={enviar.isPending || incerto}
                  value={texto}
                />
              )}
            </CampoForm>

            {falha && (
              <Alert icon={TriangleAlert} variant="destructive">
                <p>{falha}</p>
              </Alert>
            )}
            {incerto && (
              <Alert icon={TriangleAlert} variant="warning">
                <p>{MENSAGENS_EMAIL.RESULTADO_INCERTO}</p>
              </Alert>
            )}
            {recusa && (
              <Alert icon={TriangleAlert} variant="destructive">
                <p>{recusa}</p>
              </Alert>
            )}
            {erroApi && !incerto && !recusa && !erroDoAssunto && !erroDoTexto && (
              <ApiErrorAlert
                error={erroApi}
                id="email-envio-erro"
                title="Não foi possível enviar"
              />
            )}

            <DialogFooter className="sm:items-center">
              {uso && !uso.esgotado && (
                <p className="text-xs text-muted-foreground sm:mr-auto">{uso.texto}</p>
              )}
              <Button
                disabled={enviar.isPending}
                onClick={pedirFechar}
                type="button"
                variant="outline"
              >
                {incerto ? 'Fechar' : 'Cancelar'}
              </Button>
              <Button loading={enviar.isPending} loadingText="Enviando…" type="submit">
                {incerto || falha ? 'Tentar de novo' : 'Enviar'}
              </Button>
            </DialogFooter>
          </Form>
        </DialogContent>
      </Dialog>

      {descartando && (
        <ConfirmationDialog
          cancelLabel="Continuar escrevendo"
          confirmLabel="Descartar"
          description={
            incerto
              ? 'O e-mail pode ter saído. Confira a lista antes de escrever outro.'
              : 'O que você escreveu será perdido.'
          }
          onClose={() => setDescartando(false)}
          onConfirm={onFechar}
          title="Descartar este e-mail?"
        />
      )}
    </>
  );
}
