/**
 * @file Menu da conta do usuário (Minha conta, atalhos e saída). Aparência fica em Minha conta e na paleta;
 * o tutorial, no "Ajuda e tutorial" do menu lateral.
 */
import { useState } from 'react';
import { Keyboard, LogOut, Settings } from 'lucide-react';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { TextoCortado } from '@/components/texto-cortado';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useNavegarComGuarda } from '@/hooks/use-navegar-com-guarda';
import { useAuth } from '@/hooks/useAuth';
import { sairComGuarda, temGuardaDeSaida } from '@/lib/guarda-de-saida';

export function AccountMenu({
  trigger,
  side = 'top',
  align = 'start',
  onNavigate,
  onOpenShortcuts,
}) {
  const navigate = useNavegarComGuarda();
  const { user, logout } = useAuth();
  const [confirmLogout, setConfirmLogout] = useState(false);

  if (!user) {
    return null;
  }

  // Com alteração por salvar, a pergunta da tela já vale pela da saída: uma janela só.
  function sairDaConta() {
    if (temGuardaDeSaida()) {
      sairComGuarda(logout, { confirmLabel: 'Descartar e sair da conta', pendingLabel: 'Saindo…' });
    } else {
      setConfirmLogout(true);
    }
  }

  const displayName = user.nome || user.email || 'Conta';

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={trigger} />
        <DropdownMenuContent
          side={side}
          align={align}
          sideOffset={8}
          className="w-72 rounded-xl border border-border bg-popover p-1.5 shadow-lg"
        >
          {/* Cabeçalho com resumo da conta */}
          <div className="min-w-0 px-2.5 py-2">
            <TextoCortado as="p" className="truncate text-sm font-semibold text-foreground">
              {displayName}
            </TextoCortado>
            {user.email && user.email !== displayName && (
              <TextoCortado as="p" className="truncate text-xs text-muted-foreground">
                {user.email}
              </TextoCortado>
            )}
          </div>

          <DropdownMenuSeparator className="my-1" />

          <DropdownMenuItem
            className="gap-2.5 rounded-lg px-2.5 py-2"
            onClick={() => {
              navigate('/configuracoes');
              onNavigate?.();
            }}
          >
            <Settings className="size-4 text-muted-foreground" aria-hidden="true" />
            <span>Minha conta</span>
          </DropdownMenuItem>

          {onOpenShortcuts && (
            <DropdownMenuItem
              className="justify-between gap-2.5 rounded-lg px-2.5 py-2"
              onClick={() => {
                onNavigate?.();
                onOpenShortcuts();
              }}
            >
              <span className="flex items-center gap-2.5">
                <Keyboard className="size-4 text-muted-foreground" aria-hidden="true" />
                <span>Atalhos de teclado</span>
              </span>
              <kbd className="pointer-coarse:hidden inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-surface px-1 text-2xs font-medium text-muted-foreground">
                ?
              </kbd>
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator className="my-1" />

          <DropdownMenuItem
            variant="destructive"
            className="gap-2.5 rounded-lg px-2.5 py-2"
            onClick={sairDaConta}
          >
            <LogOut className="size-4" aria-hidden="true" />
            <span>Sair da conta</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ModalPresence>
        {confirmLogout && (
          <ConfirmationDialog
            title="Sair da conta?"
            description="Sua sessão atual será encerrada neste navegador. Alterações não salvas em formulários abertos serão perdidas."
            confirmLabel="Sair da conta"
            pendingLabel="Saindo…"
            onConfirm={() => logout()}
            onClose={() => setConfirmLogout(false)}
          />
        )}
      </ModalPresence>
    </>
  );
}
