/**
 * @file Faixa fixa da sessão de suporte (M4): de quem é a conta, o modo e até quando vale, com
 * "Encerrar sessão". Também mostra o aviso global quando o back barra uma ação do suporte.
 */
import { useEffect, useState } from 'react';
import { LifeBuoy, LogOut } from 'lucide-react';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import {
  mensagemDeBloqueio,
  MODULOS_SENSIVEIS,
  modulosSoLeituraDoSuporte,
  rotuloDoModo,
} from '@/lib/impersonacao';

import { EVENTO_BLOQUEIO_DO_SUPORTE } from '../sessao/sessao-de-suporte-provider';

const HORA = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'America/Sao_Paulo',
});

function horaDe(iso) {
  const data = iso ? new Date(iso) : null;

  return data && !Number.isNaN(data.getTime()) ? HORA.format(data) : null;
}

/** Aviso flutuante dos 403 de leitura e de ação bloqueada (o erro da tela continua aparecendo). */
function AvisoDeBloqueio() {
  const [aviso, setAviso] = useState({ texto: '', vez: 0 });

  useEffect(() => {
    function aoBloquear(event) {
      const texto = mensagemDeBloqueio(event.detail);

      if (texto) {
        // `vez` muda a mensagem mesmo quando o texto se repete, para o aviso voltar a aparecer.
        setAviso((atual) => ({ texto, vez: atual.vez + 1 }));
      }
    }

    window.addEventListener(EVENTO_BLOQUEIO_DO_SUPORTE, aoBloquear);

    return () => window.removeEventListener(EVENTO_BLOQUEIO_DO_SUPORTE, aoBloquear);
  }, []);

  return (
    <StatusToast
      key={aviso.vez}
      message={aviso.texto}
      onDismiss={() => setAviso((atual) => ({ ...atual, texto: '' }))}
    />
  );
}

export function FaixaDeSuporte() {
  const { user, suporte } = useAuth();
  const [confirmando, setConfirmando] = useState(false);
  const impersonacao = user?.impersonacao;

  if (!impersonacao || !suporte) {
    return null;
  }

  const soLeitura = modulosSoLeituraDoSuporte(user).map((chave) =>
    MODULOS_SENSIVEIS[chave].toLowerCase(),
  );
  const ate = horaDe(impersonacao.expiraEm);
  const conta = suporte.tenantNome ? `na conta ${suporte.tenantNome}` : 'na conta do cliente';

  return (
    <>
      <div
        className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-warning/40 bg-warning/15 px-4 py-2 text-sm text-warning-foreground dark:text-warning"
        role="region"
        aria-label="Sessão de suporte"
      >
        <p className="flex min-w-0 items-center gap-2">
          <LifeBuoy aria-hidden="true" className="size-4 shrink-0" />
          <span>
            Você está {conta} como <strong>suporte</strong>
            {' · '}modo {rotuloDoModo(impersonacao.modo).toLowerCase()}
            {soLeitura.length > 0 && ` · ${soLeitura.join(' e ')}: só leitura`}
            {ate && ` · até ${ate}`}
          </span>
        </p>
        <Button onClick={() => setConfirmando(true)} size="sm" type="button" variant="outline">
          <LogOut aria-hidden="true" />
          Encerrar sessão
        </Button>
      </div>
      <AvisoDeBloqueio />
      {confirmando && (
        <ConfirmationDialog
          confirmLabel="Encerrar sessão"
          description="O acesso de suporte termina agora e esta aba volta ao painel."
          onClose={() => setConfirmando(false)}
          onConfirm={async () => {
            await suporte.encerrar();

            return true;
          }}
          pendingLabel="Encerrando…"
          title="Encerrar a sessão de suporte?"
        />
      )}
    </>
  );
}
