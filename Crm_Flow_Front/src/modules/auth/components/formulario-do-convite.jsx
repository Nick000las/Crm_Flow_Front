/**
 * @file Formulário do convite para a equipe (U1): o nome, já preenchido, e a senha nova.
 */
import { useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { AnuncioDeBloqueio, BotaoDeEnvio } from '@/components/envio-bloqueado';
import { FieldError } from '@/components/field-error';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useBloqueioDeTentativas } from '@/hooks/use-bloqueio-de-tentativas';
import { focusFirstInvalidField } from '@/lib/form-validation';
import { getFieldError } from '@/services/api';

import { aceitarConvite } from '../api/convites.api';
import { descreverLinkRuim, lerAceite } from '../lib/convite';

/**
 * @param {{ token: string, convite: { nome: string, email: string }, onLinkRuim: (erro: any) => void,
 *   onEntrou: () => void }} props
 */
export function FormularioDoConvite({ token, convite, onLinkRuim, onEntrou }) {
  const form = useRef(null);
  const [valores, setValores] = useState({ nome: convite.nome, senha: '', confirmacao: '' });
  const [erros, setErros] = useState({});
  const [mostrar, setMostrar] = useState(false);
  const envio = useMutation({ mutationFn: aceitarConvite });
  const { bloqueado, restantes, bloquearSePreciso } = useBloqueioDeTentativas({
    onLiberado: () => envio.reset(),
  });
  // Depois de aceitar, a página vai embora: o botão segue ocupado até lá.
  const travado = envio.isPending || envio.isSuccess;
  const erroDe = (campo) =>
    erros[campo] ?? (envio.error ? getFieldError(envio.error, campo) : null);

  function mudar(campo) {
    return (event) => {
      setValores((atuais) => ({ ...atuais, [campo]: event.target.value }));
      setErros({});
      envio.reset();
    };
  }

  function enviar(event) {
    event.preventDefault();

    if (travado || bloqueado) {
      return;
    }

    const lido = lerAceite(valores, convite);

    if (lido.erros) {
      setErros(lido.erros);

      focusFirstInvalidField(
        form.current,
        Object.keys(lido.erros).filter((campo) => lido.erros[campo]),
      );

      return;
    }

    envio.mutate(
      { convite: token, ...lido.corpo },
      {
        onSuccess: onEntrou,
        onError: (erro) => {
          if (descreverLinkRuim(erro)) {
            onLinkRuim(erro);
          } else {
            bloquearSePreciso(erro);
          }
        },
      },
    );
  }

  const campo = (nome) => ({
    'aria-describedby': erroDe(nome) ? `convite-${nome}-erro` : undefined,
    'aria-invalid': Boolean(erroDe(nome)),
    disabled: travado,
    id: `convite-${nome}`,
    name: nome,
    onChange: mudar(nome),
    size: 'lg',
    value: valores[nome],
  });

  return (
    <Form className="grid gap-5" noValidate onSubmit={enviar} ref={form}>
      <div className="grid gap-2">
        <Label htmlFor="convite-nome">Seu nome</Label>
        <Input {...campo('nome')} autoComplete="name" maxLength={120} />
        <FieldError id="convite-nome-erro" message={erroDe('nome')} />
      </div>
      {/* Escondido: o gerenciador de senhas guarda a senha com o e-mail certo. */}
      <Input
        autoComplete="username"
        className="hidden"
        readOnly
        type="email"
        value={convite.email}
      />
      <div className="grid gap-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="convite-senha">Crie a sua senha</Label>
          <Button
            aria-pressed={mostrar}
            className="h-auto p-0 text-xs"
            onClick={() => setMostrar((visivel) => !visivel)}
            size="xs"
            type="button"
            variant="link"
          >
            {mostrar ? 'Ocultar' : 'Mostrar'}
          </Button>
        </div>
        <Input
          {...campo('senha')}
          autoComplete="new-password"
          autoFocus
          type={mostrar ? 'text' : 'password'}
        />
        <p className="text-xs text-muted-foreground">Use pelo menos 8 caracteres.</p>
        <FieldError id="convite-senha-erro" message={erroDe('senha')} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="convite-confirmacao">Repita a senha</Label>
        <Input
          {...campo('confirmacao')}
          autoComplete="new-password"
          type={mostrar ? 'text' : 'password'}
        />
        <FieldError id="convite-confirmacao-erro" message={erroDe('confirmacao')} />
      </div>
      <ApiErrorAlert error={envio.error} />
      <AnuncioDeBloqueio bloqueado={bloqueado} restantes={restantes} />
      <BotaoDeEnvio
        bloqueado={bloqueado}
        enviando={travado}
        icon={<ArrowRight aria-hidden="true" className="size-4" />}
        restantes={restantes}
        rotulo="Criar senha e entrar"
        rotuloEnviando="Entrando…"
      />
    </Form>
  );
}
