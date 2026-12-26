/**
 * @file Padrão do trial da plataforma (`/admin/trial`): a duração das empresas novas e o aviso do
 * fim. Os limites espelham o back. Puro.
 */
import { validarMotivo } from './motivo.js';

export const TRIAL_DIAS_MAX = 90;
export const AVISO_DIAS_MAX = 30;

function lerDias(texto, max) {
  const limpo = String(texto ?? '').trim();
  const valor = /^\d{1,3}$/.test(limpo) ? Number(limpo) : NaN;

  return valor >= 1 && valor <= max ? { valor } : { erro: `Use um número inteiro de 1 a ${max}.` };
}

/**
 * O formulário → o corpo do `PUT`, ou os erros com as chaves da API.
 *
 * @param {{ trialDias: string, avisoDias: string, motivo: string }} valores
 * @returns {{ corpo: { trialDias: number, avisoDias: number, motivo: string } }
 *   | { erros: Record<string, string> }}
 */
export function validarPadraoDoTrial(valores) {
  const trial = lerDias(valores.trialDias, TRIAL_DIAS_MAX);
  const aviso = lerDias(valores.avisoDias, AVISO_DIAS_MAX);
  const motivo = validarMotivo(valores.motivo);
  const erros = {
    ...('erro' in trial && { trialDias: trial.erro }),
    ...('erro' in aviso && { avisoDias: aviso.erro }),
    ...('erro' in motivo && { motivo: motivo.erro }),
  };

  if ('valor' in trial && 'valor' in aviso && aviso.valor >= trial.valor) {
    erros.avisoDias = 'O aviso precisa ser menor que a duração do trial.';
  }

  return Object.keys(erros).length > 0
    ? { erros }
    : { corpo: { trialDias: trial.valor, avisoDias: aviso.valor, motivo: motivo.motivo } };
}

/** "1 dia", "14 dias". @param {number} dias */
export const contarDias = (dias) => `${dias} ${dias === 1 ? 'dia' : 'dias'}`;
