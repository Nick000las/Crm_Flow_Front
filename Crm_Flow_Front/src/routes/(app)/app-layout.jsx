/**
 * @file Define as rotas de app layout, na área de aplicação, conectando telas ou endpoints aos
 * seus pontos de entrada.
 */
import { Outlet } from 'react-router-dom';

import { AvisoTermosAgendados } from '@/modules/legal/components/aviso-termos-agendados';
import { AppShell } from '@/modules/shell/components/app-shell';

export default function AppLayout() {
  return (
    <AppShell>
      <AvisoTermosAgendados />
      <Outlet />
    </AppShell>
  );
}
