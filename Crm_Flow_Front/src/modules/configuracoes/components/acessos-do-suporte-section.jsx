/**
 * @file Cartão "Acessos do suporte" em Minha conta (só o DONO): leva à tela onde ele aprova,
 * recusa ou revoga o acesso do suporte da Matiz e vê o que foi feito.
 */
import { ArrowRight, LifeBuoy } from 'lucide-react';
import { Link } from 'react-router-dom';

import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ROTA_ACESSOS_DO_SUPORTE } from '@/lib/impersonacao';
import { cn } from '@/lib/utils';

export function AcessosDoSuporteSection() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <LifeBuoy aria-hidden="true" className="size-4" />
          Acessos do suporte
        </CardTitle>
        <CardDescription>
          O suporte da Matiz só entra na conta com a sua aprovação. Veja os pedidos e o que foi
          feito em cada acesso.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Link
          className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
          to={ROTA_ACESSOS_DO_SUPORTE}
        >
          Ver acessos do suporte
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </CardContent>
    </Card>
  );
}
