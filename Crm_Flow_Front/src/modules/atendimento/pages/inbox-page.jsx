/**
 * @file Caixa de entrada do Atendimento (`/atendimento/inbox`). Esqueleto vazio até a Sprint 1
 * entregar as conversas.
 */
import { Inbox } from 'lucide-react';

import { PageHeader } from '@/components/page-header';

import { AtendimentoEmBreve } from '../components/atendimento-em-breve';

export default function InboxPage() {
  return (
    <>
      <PageHeader eyebrow="Atendimento" title="Inbox" />
      <AtendimentoEmBreve icon={Inbox} />
    </>
  );
}
