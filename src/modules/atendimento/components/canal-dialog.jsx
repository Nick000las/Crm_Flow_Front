/**
 * @file Diálogo de criação e edição de canal WhatsApp no módulo Atendimento, com validação
 * por campo, aviso da conferência de posse do número na Meta ao salvar e remoção segura de
 * token via confirmação explícita.
 */
import { useEffect, useId, useState } from 'react';
import { ExternalLink, Eye, EyeOff } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { FieldError } from '@/components/field-error';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { semChave } from '@/lib/objetos';

import { useAtualizarCanal, useCriarCanal } from '../hooks/use-canais';
import {
  erroDoCanal,
  motivoSemRemover,
  payloadDeCriacao,
  payloadDeEdicao,
  pendenciaParaAtivar,
  podeRemoverToken,
  vaiConferirNaMeta,
  validarCanal,
  valoresDoCanal,
} from '../lib/canais';
import { TEXTOS_CANAIS as T } from '../lib/canais-textos';

/** Rótulo + controle + ajuda + erro, ligados por aria-describedby. */
function Campo({ id, label, ajuda, erro, children, acao }) {
  const ajudaId = `${id}-ajuda`;
  const erroId = `${id}-erro`;
  const describedBy = [ajuda ? ajudaId : null, erro ? erroId : null].filter(Boolean).join(' ');

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          {children({
            id,
            'aria-describedby': describedBy || undefined,
            'aria-invalid': erro ? true : undefined,
          })}
        </div>
        {acao}
      </div>
      {ajuda && (
        <p className="text-xs text-muted-foreground" id={ajudaId}>
          {ajuda}
        </p>
      )}
      <FieldError id={erroId} message={erro} />
    </div>
  );
}

const LINKS_DA_META = Object.freeze([
  { texto: T.ajudaMetaPainel, href: 'https://developers.facebook.com/apps/' },
  { texto: T.ajudaMetaToken, href: 'https://business.facebook.com/latest/settings/system_users' },
]);

/** @param {{ aberta: boolean }} props aberta para quem conecta o primeiro número; na edição, recolhida */
function AjudaDaMeta({ aberta }) {
  return (
    <details className="surface-subtle px-3 py-2 text-xs text-muted-foreground" open={aberta}>
      <summary className="cursor-pointer font-medium text-foreground">{T.ajudaMetaTitulo}</summary>
      <div className="grid gap-2 pt-2">
        <ol className="list-decimal space-y-1 pl-4 leading-relaxed">
          {T.ajudaMetaPassos.map((texto) => (
            <li key={texto}>{texto}</li>
          ))}
        </ol>
        <p className="flex flex-wrap gap-x-4 gap-y-1">
          {LINKS_DA_META.map(({ texto, href }) => (
            <a
              className="inline-flex items-center gap-1 font-medium text-primary underline underline-offset-4"
              href={href}
              key={href}
              rel="noopener noreferrer"
              target="_blank"
            >
              {texto}
              <ExternalLink aria-hidden="true" className="size-3" />
              <span className="sr-only">{T.novaAba}</span>
            </a>
          ))}
        </p>
      </div>
    </details>
  );
}

/** Montado só com o dialog aberto: o token sempre reabre vazio. */
function FormCanal({ canal, onSalvo, onSalvandoChange }) {
  const editando = Boolean(canal);
  const prefixo = useId();
  const [valores, setValores] = useState(() => valoresDoCanal(canal));
  const [errosCliente, setErrosCliente] = useState({});
  const [confirmando, setConfirmando] = useState(false);
  const [mostrarToken, setMostrarToken] = useState(false);
  // Fixado no envio: o botão diz "Conferindo na Meta…" só quando o back vai conferir.
  const [conferindo, setConferindo] = useState(false);
  const criar = useCriarCanal();
  const atualizar = useAtualizarCanal();
  const mutacao = editando ? atualizar : criar;
  const { porCampo, geral } = erroDoCanal(mutacao.error);

  useEffect(() => {
    onSalvandoChange(mutacao.isPending);

    return () => onSalvandoChange(false);
  }, [mutacao.isPending, onSalvandoChange]);

  const erroDe = (campo) => errosCliente[campo] ?? porCampo[campo];
  const id = (campo) => `${prefixo}-${campo}`;

  function alterar(campo, valor) {
    setValores((atuais) => ({ ...atuais, [campo]: valor }));
    setErrosCliente((atuais) => semChave(atuais, campo));

    if (mutacao.error) {
      mutacao.reset();
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    const erros = validarCanal(valores);

    if (Object.keys(erros).length > 0) {
      setErrosCliente(erros);

      return;
    }

    setConferindo(vaiConferirNaMeta(valores, canal));

    if (editando) {
      const parcial = payloadDeEdicao(valores, canal);

      if (!parcial) {
        onSalvo(null);

        return;
      }

      atualizar.mutate(
        { id: canal.id, parcial },
        { onSuccess: (salvo) => onSalvo(T.atualizado, salvo) },
      );
    } else {
      criar.mutate(payloadDeCriacao(valores), {
        onSuccess: (salvo) =>
          onSalvo(pendenciaParaAtivar(salvo) ? T.salvoInativo : T.criado, salvo),
      });
    }
  }

  async function removerToken() {
    setConferindo(false);

    try {
      await atualizar.mutateAsync({ id: canal.id, parcial: { token: null } });
      onSalvo(T.tokenRemovido);
    } catch {
      // O erro fica em `atualizar.error` e aparece sob o campo do token.
    }
  }

  const motivo = editando ? motivoSemRemover(canal) : null;
  const motivoId = id('motivo-remover');
  const botaoRemover = editando && canal.tokenConfigurado && (
    <Button
      aria-describedby={motivo ? motivoId : undefined}
      disabled={!podeRemoverToken(canal) || mutacao.isPending}
      onClick={() => setConfirmando(true)}
      type="button"
      variant="outline"
    >
      {T.removerToken}
    </Button>
  );

  return (
    <Form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
      {geral && <ApiErrorAlert error={geral} />}

      <AjudaDaMeta aberta={!editando} />

      <Campo erro={erroDe('nome')} id={id('nome')} label={T.campoNome}>
        {(props) => (
          <Input
            {...props}
            autoFocus
            maxLength={100}
            onChange={(e) => alterar('nome', e.target.value)}
            value={valores.nome}
          />
        )}
      </Campo>

      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Campo
          ajuda={T.ajudaIdsMeta}
          erro={erroDe('phoneNumberId')}
          id={id('phone')}
          label={T.campoPhoneNumberId}
        >
          {(props) => (
            <Input
              {...props}
              autoComplete="off"
              className="font-mono tabular-nums"
              inputMode="numeric"
              onChange={(e) => alterar('phoneNumberId', e.target.value)}
              value={valores.phoneNumberId}
            />
          )}
        </Campo>

        <Campo ajuda={T.ajudaIdsMeta} erro={erroDe('wabaId')} id={id('waba')} label={T.campoWabaId}>
          {(props) => (
            <Input
              {...props}
              autoComplete="off"
              className="font-mono tabular-nums"
              inputMode="numeric"
              onChange={(e) => alterar('wabaId', e.target.value)}
              value={valores.wabaId}
            />
          )}
        </Campo>
      </div>

      <div className="grid gap-1.5">
        <Campo
          acao={botaoRemover}
          ajuda={editando ? T.ajudaTokenEdicao : T.ajudaTokenNovo}
          erro={erroDe('token')}
          id={id('token')}
          label={T.campoToken}
        >
          {(props) => (
            <div className="relative">
              <Input
                {...props}
                autoComplete="new-password"
                className="pr-10 font-mono"
                onChange={(e) => alterar('token', e.target.value)}
                type={mostrarToken ? 'text' : 'password'}
                value={valores.token}
              />
              <Button
                aria-label={mostrarToken ? 'Ocultar token' : 'Mostrar token'}
                aria-pressed={mostrarToken}
                className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                disabled={mutacao.isPending}
                onClick={() => setMostrarToken((atual) => !atual)}
                size="icon-sm"
                type="button"
                variant="ghost"
              >
                {mostrarToken ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </Button>
            </div>
          )}
        </Campo>
        <Recolhivel aberto={Boolean(motivo)}>
          <p className="text-xs text-muted-foreground" id={motivoId}>
            {motivo}
          </p>
        </Recolhivel>
      </div>

      <Campo
        ajuda={T.ajudaNumeroExibicao}
        erro={erroDe('numeroExibicao')}
        id={id('exibicao')}
        label={T.campoNumeroExibicao}
      >
        {(props) => (
          <Input
            {...props}
            className="tabular-nums"
            onChange={(e) => alterar('numeroExibicao', e.target.value)}
            value={valores.numeroExibicao}
          />
        )}
      </Campo>

      {!editando && (
        <div className="grid gap-1.5">
          <div className="flex items-center gap-2">
            <Checkbox
              aria-describedby={`${id('ativar')}-ajuda${erroDe('estado') ? ` ${id('ativar')}-erro` : ''}`}
              aria-invalid={erroDe('estado') ? true : undefined}
              checked={valores.ativarAgora}
              id={id('ativar')}
              onCheckedChange={(marcado) => alterar('ativarAgora', Boolean(marcado))}
            />
            <Label htmlFor={id('ativar')}>{T.campoAtivarAgora}</Label>
          </div>
          <p className="text-xs text-muted-foreground" id={`${id('ativar')}-ajuda`}>
            {T.ajudaAtivarAgora}
          </p>
          <FieldError id={`${id('ativar')}-erro`} message={erroDe('estado')} />
        </div>
      )}

      <p className="text-xs text-muted-foreground" role="note">
        {T.avisoConferenciaMeta}
      </p>

      <DialogFooter>
        <DialogClose
          render={<Button disabled={mutacao.isPending} type="button" variant="outline" />}
        >
          {T.cancelar}
        </DialogClose>
        <Button
          loading={mutacao.isPending}
          loadingText={conferindo ? T.conferindoNaMeta : T.salvando}
          type="submit"
        >
          {T.salvar}
        </Button>
      </DialogFooter>

      <ModalPresence>
        {confirmando && (
          <ConfirmationDialog
            cancelLabel={T.cancelar}
            confirmLabel={T.confirmarRemoverAcao}
            description={T.confirmarRemoverDescricao}
            onClose={() => setConfirmando(false)}
            onConfirm={removerToken}
            pendingLabel={T.salvando}
            title={T.confirmarRemoverTitulo}
          />
        )}
      </ModalPresence>
    </Form>
  );
}

/**
 * Criar ou editar um canal.
 *
 * @param {{
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   canal?: import('../api/canais.api').Canal | null,
 *   onSalvo: (aviso: string | null, canal?: import('../api/canais.api').Canal) => void,
 *   abertura: number,
 * }} props `onSalvo(null)` = nada mudou
 */
export function CanalDialog({ open, onOpenChange, canal, onSalvo, abertura }) {
  const [salvando, setSalvando] = useState(false);

  return (
    <Dialog
      onOpenChange={(next) => {
        if (!salvando) {
          onOpenChange(next);
        }
      }}
      open={open}
    >
      <DialogContent className="sm:max-w-xl" showCloseButton={!salvando}>
        <DialogHeader>
          <DialogTitle>{canal ? T.tituloEditar : T.tituloNovo}</DialogTitle>
          <DialogDescription>{T.subtitulo}</DialogDescription>
        </DialogHeader>
        {open && (
          <FormCanal
            canal={canal}
            key={`${canal?.id ?? 'novo'}-${abertura}`}
            onSalvandoChange={setSalvando}
            onSalvo={(aviso, salvo) => {
              onOpenChange(false);
              onSalvo(aviso, salvo);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
