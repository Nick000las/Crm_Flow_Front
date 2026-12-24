/**
 * @file Cartão "Equipe" em Minha conta (U1, só o DONO): leva à tela das pessoas da empresa.
 */
import { ArrowRight, Users } from 'lucide-react';
import { Link } from 'react-router-dom';

import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ROTA_DA_EQUIPE } from '@/lib/onboarding';
import { cn } from '@/lib/utils';

export function EquipeSection() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users aria-hidden="true" className="size-4" />
          Equipe
        </CardTitle>
        <CardDescription>
          Quem usa o Matiz na sua empresa: convites, papéis e acessos. Só o proprietário vê.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Link
          className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
          to={ROTA_DA_EQUIPE}
        >
          Ver a equipe
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </CardContent>
    </Card>
  );
}
