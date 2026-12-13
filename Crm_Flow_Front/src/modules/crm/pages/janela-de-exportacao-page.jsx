/**
 * @file Tela da janela depois do cancelamento (M5): o DONO de conta cancelada há menos de 30 dias
 * só exporta. Toma o lugar do app inteiro, sem menu nem sockets (o back recusaria o token).
 */
import { CircleAlert, LogOut } from 'lucide-react';

import { MatizLogo } from '@/components/matiz-brand';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { formatarMomento } from '@/lib/status-plataforma';

import { ExportarDados } from '../components/exportacao/exportar-dados';
import { janelaDeExportacao } from '../lib/exportacao';

export default function JanelaDeExportacaoPage() {
  const { user, logout } = useAuth();
  const ate = janelaDeExportacao(user);

  return (
    <main className="min-h-dvh bg-background px-4 py-8">
      <div className="mx-auto grid w-full max-w-4xl gap-6">
        <div className="flex items-center justify-between gap-3">
          <MatizLogo className="h-8" layout="horizontal" />
          <Button onClick={logout} size="sm" type="button" variant="ghost">
            <LogOut aria-hidden="true" />
            Sair
          </Button>
        </div>

        <Alert icon={CircleAlert} variant="warning">
          <p className="text-sm font-medium">
            Sua conta foi cancelada. Você pode baixar seus dados até {formatarMomento(ate)}.
          </p>
        </Alert>

        <div>
          <h1 className="mb-4 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Exportar dados
          </h1>
          <ExportarDados naJanela />
        </div>
      </div>
    </main>
  );
}
