/**
 * @file Endereços para falar com a pessoa pelo telefone: conversa do WhatsApp e ligação.
 */
import { telefoneInternacional, telefoneValido } from './formatadores.js';

const DDI_BRASIL = '55';

/**
 * Telefone gravado → links do WhatsApp e da ligação, com o código do país. Número incompleto ou
 * antigo não vira link: `null`.
 *
 * @param {unknown} telefone
 * @returns {{ whatsapp: string, ligar: string } | null}
 */
export function linksDoTelefone(telefone) {
  if (!telefoneValido(telefone)) {
    return null;
  }

  const digitos = String(telefone).replace(/\D/g, '');
  const numero = telefoneInternacional(telefone) ? digitos : `${DDI_BRASIL}${digitos}`;

  return { whatsapp: `https://wa.me/${numero}`, ligar: `tel:+${numero}` };
}
