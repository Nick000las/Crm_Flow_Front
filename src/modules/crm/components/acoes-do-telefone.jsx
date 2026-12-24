/**
 * @file "WhatsApp" e "Ligar" ao lado de um telefone, no painel do negócio e na ficha.
 */
import { MessageCircle, Phone } from 'lucide-react';

import { buttonVariants } from '@/components/ui/button';

import { linksDoTelefone } from '../lib/contato';

/**
 * Telefone vazio ou incompleto não mostra nada. `compacto`: só os ícones, onde falta largura.
 *
 * @param {{ telefone: unknown, compacto?: boolean }} props
 */
export function AcoesDoTelefone({ telefone, compacto = false }) {
  const links = linksDoTelefone(telefone);

  if (!links) {
    return null;
  }

  const classe = buttonVariants({ variant: 'outline', size: compacto ? 'icon-xs' : 'xs' });

  return (
    <span className="inline-flex gap-1.5">
      <a
        className={classe}
        href={links.whatsapp}
        rel="noopener noreferrer"
        target="_blank"
        title={compacto ? 'WhatsApp' : undefined}
      >
        <MessageCircle aria-hidden="true" />
        <span className={compacto ? 'sr-only' : undefined}>WhatsApp</span>
        <span className="sr-only"> (abre em nova aba)</span>
      </a>
      <a className={classe} href={links.ligar} title={compacto ? 'Ligar' : undefined}>
        <Phone aria-hidden="true" />
        <span className={compacto ? 'sr-only' : undefined}>Ligar</span>
      </a>
    </span>
  );
}
