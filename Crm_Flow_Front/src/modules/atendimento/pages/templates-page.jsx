/**
 * @file Templates de mensagem do Atendimento (`/atendimento/templates`). Esqueleto vazio até a
 * Sprint 1 entregar o cadastro; a rota exige gestão e a flag do canal WhatsApp.
 */
import { FileText } from 'lucide-react';

import { PageHeader } from '@/components/page-header';

import { AtendimentoEmBreve } from '../components/atendimento-em-breve';

export default function TemplatesPage() {
  return (
    <>
      <PageHeader eyebrow="Atendimento" title="Templates" />
      <AtendimentoEmBreve icon={FileText} />
    </>
  );
}
