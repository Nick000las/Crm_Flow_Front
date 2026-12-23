/**
 * @file Renderiza account section, na área de configurações, expondo os estados e eventos
 * necessários à interface.
 */
import { UserRound } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { rotuloDoRole } from '@/lib/roles';

export function AccountSection({ nome, email, role }) {
  return (
    <Card data-tour="settings-account">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserRound className="size-4" aria-hidden="true" />
          Conta
        </CardTitle>
      </CardHeader>

      <CardContent>
        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[8rem_1fr]">
          <dt className="text-muted-foreground">Nome</dt>
          <dd className="min-w-0 break-words font-medium text-foreground">{nome}</dd>
          <dt className="text-muted-foreground">E-mail</dt>
          <dd className="min-w-0 break-all font-medium text-foreground">{email}</dd>
          <dt className="text-muted-foreground">Perfil</dt>
          <dd className="min-w-0 font-medium text-foreground">{rotuloDoRole(role)}</dd>
        </dl>
      </CardContent>
    </Card>
  );
}
