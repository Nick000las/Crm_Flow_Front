/**
 * @file Regras puras da preferência do menu: valores padrão, normalização, mescla servidor x
 * localStorage e corpo do `PUT /auth/preferencias`.
 */
import { lerPreferencia, salvarPreferencia } from '../../../lib/preferencia-local.js';

export const CHAVE_MENU_RECOLHIDO = 'flow-crm:menu-recolhido';
export const CHAVE_MENU_GRUPOS_ABERTOS = 'flow-crm:menu-grupos-abertos';

/** Limites do back para `gruposAbertos`. */
export const MAX_GRUPOS_ABERTOS = 30;
export const MAX_TAMANHO_GRUPO = 40;

export const MENU_PADRAO = Object.freeze({ recolhido: false, gruposAbertos: [] });

/**
 * Aceita qualquer coisa (storage adulterado, resposta inesperada) e devolve um menu válido.
 *
 * @param {unknown} bruto
 * @returns {{ recolhido: boolean, gruposAbertos: string[] }}
 */
export function normalizarMenu(bruto) {
  const origem = bruto && typeof bruto === 'object' ? bruto : {};
  const grupos = Array.isArray(origem.gruposAbertos) ? origem.gruposAbertos : [];
  const validos = grupos.filter(
    (grupo) => typeof grupo === 'string' && grupo.length >= 1 && grupo.length <= MAX_TAMANHO_GRUPO,
  );

  return {
    recolhido: origem.recolhido === true,
    gruposAbertos: [...new Set(validos)].slice(0, MAX_GRUPOS_ABERTOS),
  };
}

/** Estado inicial, síncrono, do cache local (sem piscar enquanto o servidor responde). */
export function lerMenuLocal() {
  return normalizarMenu({
    recolhido: lerPreferencia(CHAVE_MENU_RECOLHIDO),
    gruposAbertos: lerPreferencia(CHAVE_MENU_GRUPOS_ABERTOS),
  });
}

/** Grava no cache local só os campos informados. */
export function salvarMenuLocal(parcial) {
  if (typeof parcial?.recolhido === 'boolean') {
    salvarPreferencia(CHAVE_MENU_RECOLHIDO, parcial.recolhido);
  }

  if (Array.isArray(parcial?.gruposAbertos)) {
    salvarPreferencia(CHAVE_MENU_GRUPOS_ABERTOS, normalizarMenu(parcial).gruposAbertos);
  }
}

/**
 * Servidor é a fonte da verdade: quando respondeu com um menu válido, ele vale; sem resposta
 * (nulo, forma inesperada), vale o local.
 *
 * @param {ReturnType<typeof normalizarMenu>} local
 * @param {unknown} resposta corpo de `GET /auth/preferencias`
 */
export function mesclarComServidor(local, resposta) {
  const menu = resposta?.menu;

  if (!menu || typeof menu !== 'object' || typeof menu.recolhido !== 'boolean') {
    return local;
  }

  return normalizarMenu(menu);
}

/**
 * Corpo do `PUT`: só os campos que mudaram. `null` quando não há nada a enviar.
 *
 * @param {{ recolhido?: boolean, gruposAbertos?: string[] }} parcial
 */
export function montarCorpoDoMenu(parcial) {
  const menu = {};

  if (typeof parcial?.recolhido === 'boolean') {
    menu.recolhido = parcial.recolhido;
  }

  if (Array.isArray(parcial?.gruposAbertos)) {
    menu.gruposAbertos = normalizarMenu(parcial).gruposAbertos;
  }

  return Object.keys(menu).length > 0 ? { menu } : null;
}

/** Aplica o menu otimista sobre as preferências em cache. */
export function aplicarMenuNoCache(preferencias, parcial) {
  const atual = normalizarMenu(preferencias?.menu);

  return { ...preferencias, menu: { ...atual, ...normalizarMenu({ ...atual, ...parcial }) } };
}
