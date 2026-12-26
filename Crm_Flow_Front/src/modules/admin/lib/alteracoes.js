/**
 * @file Histórico de alterações do tenant (`GET /admin/tenants/:id/alteracoes`): rótulos do
 * campo e dos valores de/para. Puro.
 */
import { descreverLimiteDeEmails } from './limite-emails.js';
import { getOrigemCobrancaLabel } from './origem-cobranca.js';
import { getTenantStatusLabel } from './tenant-status.js';
import { formatarDiaNoFuso } from './trial.js';

const CAMPOS = {
  status: { label: 'Status', valor: getTenantStatusLabel },
  origem_cobranca: { label: 'Origem da cobrança', valor: getOrigemCobrancaLabel },
  // M6: `de`/`para` são instantes ISO (fim do dia no fuso do tenant); `de` pode ser `null`.
  trial_ate: { label: 'Fim do trial', valor: (iso, fuso) => formatarDiaNoFuso(iso, fuso) },
  exclusao: {
    label: 'Exclusão da empresa',
    // `de` é o status que ela tinha.
    valor: (texto) => (texto === 'excluida' ? 'Excluída' : getTenantStatusLabel(texto)),
  },
  // Negócio M6.4: `de`/`para` chegam como texto.
  limite_emails_dia: { label: 'Limite de e-mails por dia', valor: descreverLimiteDeEmails },
};

/**
 * @param {{ campo: string, de: string | null, para: string | null }} item
 * @param {{ fuso?: string | null }} [opcoes] fuso do tenant, para as datas do trial
 * @returns {{ campo: string, de: string, para: string }}
 */
export function descreverAlteracao(item, { fuso = null } = {}) {
  const conhecido = CAMPOS[item.campo];
  const valor = conhecido?.valor ?? ((texto) => texto || '—');

  return {
    campo: conhecido?.label ?? item.campo,
    de: valor(item.de, fuso),
    para: valor(item.para, fuso),
  };
}

/** @param {{ autorEmail: string | null }} item a troca automática (M9.4) vem de "sistema" */
export const autorDaAlteracao = ({ autorEmail }) =>
  autorEmail === 'sistema' ? 'Sistema' : (autorEmail ?? '—');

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
