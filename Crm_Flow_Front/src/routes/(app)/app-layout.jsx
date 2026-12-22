/**
 * @file Define as rotas de app layout, na área de aplicação, conectando telas ou endpoints aos
 * seus pontos de entrada.
 */
import { Outlet } from 'react-router-dom';

import { AvisoTermosAgendados } from '@/modules/legal/components/aviso-termos-agendados';
import { useDestaqueDoGuia } from '@/modules/onboarding/hooks/use-destaque-do-guia';
import { useAberturaDoRoteiro } from '@/modules/onboarding/hooks/use-roteiro';
import { AppShell } from '@/modules/shell/components/app-shell';
import { FaixaDeSuporte } from '@/modules/suporte/components/faixa-de-suporte';

export default function AppLayout() {
  useDestaqueDoGuia();
  useAberturaDoRoteiro();

  return (
    <AppShell faixa={<FaixaDeSuporte />}>
      <AvisoTermosAgendados />
      <Outlet />
    </AppShell>
  );
}
