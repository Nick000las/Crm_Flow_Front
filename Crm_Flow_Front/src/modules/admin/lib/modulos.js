/**
 * @file Nome legível dos módulos contratáveis e quais cada empresa pode contratar. A chave enviada à API não muda; só a exibição.
 */
import { MODULOS_SENSIVEIS } from '../../../lib/impersonacao.js';

const ROTULOS = Object.freeze({
  crm: 'CRM',
  kanban: 'Kanban',
  atendimento: 'Atendimento',
  financeiro: 'Financeiro',
  assinaturas: 'Assinaturas',
});

/** A empresa da própria Matiz (`subdomain`) e os módulos que só ela contrata (M9.1). */
const TENANT_DA_PLATAFORMA = 'plataforma-interna';
const SO_DA_PLATAFORMA = new Set(['assinaturas']);

/**
 * Os módulos que a empresa pode contratar; o back recusa os da plataforma nas outras.
 *
 * @param {string[]} modulos
 * @param {string} subdomain
 */
export function modulosDaEmpresa(modulos, subdomain) {
  return subdomain === TENANT_DA_PLATAFORMA
    ? modulos
    : modulos.filter((chave) => !SO_DA_PLATAFORMA.has(chave));
}

/** Os que o suporte pede à parte (M4): o da plataforma, só na empresa dela. @param {string} subdomain */
export const modulosPediveisNaEmpresa = (subdomain) =>
  modulosDaEmpresa(Object.keys(MODULOS_SENSIVEIS), subdomain);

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
