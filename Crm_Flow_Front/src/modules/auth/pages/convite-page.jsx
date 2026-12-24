/**
 * @file Convite para a equipe (`/convite?token=`, U1), sem login: mostra a empresa e o e-mail, pede a
 * senha e já entra. Fica na árvore pública; ao aceitar, a página recarrega e o app abre pela sessão
 * que o cookie gravou, com o mesmo caminho do login (inclusive os documentos legais).
 */
import { useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { Button, buttonVariants } from '@/components/ui/button';

import { consultarConvite } from '../api/convites.api';
import { AuthShell } from '../components/auth-shell';
import { FormularioDoConvite } from '../components/formulario-do-convite';
import { descreverLinkRuim, SEM_TOKEN } from '../lib/convite';

const tokenDoLink = () => new URLSearchParams(window.location.search).get('token')?.trim() ?? '';

export default function ConvitePage() {
  const [token] = useState(tokenDoLink);
  const [erroDoAceite, setErroDoAceite] = useState(null);
  const consultadoRef = useRef(false);
  const consulta = useMutation({ mutationFn: consultarConvite });
  const { mutate, data: convite, error } = consulta;

  useEffect(() => {
    // O token não fica na barra de endereço nem no histórico do navegador.
    window.history.replaceState(window.history.state, '', window.location.pathname);

    // Uma vez só: o StrictMode monta o efeito duas vezes.
    if (token && !consultadoRef.current) {
      consultadoRef.current = true;
      mutate(token);
    }
  }, [mutate, token]);

  const linkRuim = token ? descreverLinkRuim(erroDoAceite ?? error) : SEM_TOKEN;

  if (linkRuim) {
    return (
      <AuthShell description={linkRuim.texto} stepKey="link-ruim" title={linkRuim.titulo}>
        {/* Link comum: o login é de outra árvore, com a sessão. */}
        <a
          className={buttonVariants({
            size: 'lg',
            variant: linkRuim.login ? 'default' : 'outline',
            className: 'w-full',
          })}
          href="/login"
        >
          {linkRuim.login ? 'Entrar' : 'Ir para o login'}
        </a>
      </AuthShell>
    );
  }

  if (error) {
    return (
      <AuthShell stepKey="erro" title="Não foi possível abrir o convite">
        <div className="grid gap-4">
          <ApiErrorAlert error={error} />
          <Button onClick={() => mutate(token)} size="lg" type="button" variant="outline">
            Tentar de novo
          </Button>
        </div>
      </AuthShell>
    );
  }

  if (!convite) {
    return (
      <AuthShell stepKey="carregando" title="Convite para a equipe">
        <LoadingState label="Abrindo o convite…" />
      </AuthShell>
    );
  }

  return (
    <AuthShell
      description="Crie a sua senha para entrar."
      email={convite.email}
      showEmailContext
      stepKey="aceitar"
      title={`Entre na equipe de ${convite.empresa}`}
    >
      <FormularioDoConvite
        convite={convite}
        onEntrou={() => window.location.replace('/')}
        onLinkRuim={setErroDoAceite}
        token={token}
      />
    </AuthShell>
  );
}
