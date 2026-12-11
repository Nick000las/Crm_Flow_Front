/**
 * @file Histórico de alterações do tenant (`GET /admin/tenants/:id/alteracoes`): rótulos do
 * campo e dos valores de/para. Puro.
 */
import { getOrigemCobrancaLabel } from './origem-cobranca.js';
import { getTenantStatusLabel } from './tenant-status.js';

const CAMPOS = {
  status: { label: 'Status', valor: getTenantStatusLabel },
  origem_cobranca: { label: 'Origem da cobrança', valor: getOrigemCobrancaLabel },
};

/**
 * @param {{ campo: string, de: string | null, para: string | null }} item
 * @returns {{ campo: string, de: string, para: string }}
 */
export function descreverAlteracao(item) {
  const conhecido = CAMPOS[item.campo];
  const valor = conhecido?.valor ?? ((texto) => texto || '—');

  return {
    campo: conhecido?.label ?? item.campo,
    de: valor(item.de),
    para: valor(item.para),
  };
}

const DATA_HORA = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

/** ISO → `10/12/2026, 15:00` no horário de São Paulo. @param {string | null | undefined} iso */
export function formatarDataHora(iso) {
  const data = iso ? new Date(iso) : null;

  return data && !Number.isNaN(data.getTime()) ? DATA_HORA.format(data) : '—';
}
