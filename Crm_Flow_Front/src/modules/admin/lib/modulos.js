/**
 * @file Nome legível dos módulos contratáveis. A chave enviada à API não muda; só a exibição.
 */
const ROTULOS = Object.freeze({
  crm: 'CRM',
  kanban: 'Kanban',
  atendimento: 'Atendimento',
  automacoes: 'Automações',
});

/**
 * Chave desconhecida sai capitalizada, para um módulo novo aparecer legível sem deploy.
 *
 * @param {string} chave
 */
export function rotuloDoModulo(chave) {
  if (ROTULOS[chave]) {
    return ROTULOS[chave];
  }

  const texto = String(chave ?? '');

  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
