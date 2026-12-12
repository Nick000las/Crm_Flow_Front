/**
 * @file Documentos legais no painel MASTER (`/admin/documentos-legais`): selo de cada versão,
 * próxima versão do tipo, corpo do POST de publicação e o 409 de vigência. Puro.
 */
import { formatarDataLegal, ROTULOS_DOCUMENTO } from '../../../lib/legal.js';

export const TIPOS_DOCUMENTO = Object.keys(ROTULOS_DOCUMENTO);
export const CONTEUDO_MAX = 200_000;

/** Horário de Brasília, sem horário de verão desde 2019. */
const FUSO_BRASILIA = '-03:00';
const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;
const HORA = /^\d{2}:\d{2}$/;

/** @param {{ vigente?: boolean, agendada?: boolean }} item @returns {'vigente' | 'agendada' | null} */
export function seloDoDocumento(item) {
  if (item?.agendada) {
    return 'agendada';
  }

  return item?.vigente ? 'vigente' : null;
}

/** Número que o back vai dar à próxima versão do tipo (a última + 1). */
export function proximaVersao(itens, tipo) {
  const versoes = itens
    .filter((item) => item.tipo === tipo)
    .map((item) => Number(item.versao) || 0);

  return Math.max(0, ...versoes) + 1;
}

export function valoresIniciaisDoDocumento() {
  return { tipo: '', conteudo: '', quando: 'agora', data: '', hora: '' };
}

/**
 * Formulário → corpo do `POST /admin/documentos-legais`. Erros com as chaves
 * de `error.fields` do back.
 *
 * @param {{ tipo: string, conteudo: string, quando: 'agora' | 'data', data: string, hora: string }} valores
 * @param {Date} [agora]
 * @returns {{ corpo: { tipo: string, conteudo: string, vigenteDesde?: string } } | { erros: Record<string, string> }}
 */
export function documentoParaEnvio(valores, agora = new Date()) {
  const erros = {};
  const conteudo = String(valores.conteudo ?? '').trim();

  if (!TIPOS_DOCUMENTO.includes(valores.tipo)) {
    erros.tipo = 'Escolha o documento.';
  }

  if (conteudo.length === 0) {
    erros.conteudo = 'Escreva o texto do documento.';
  } else if (conteudo.length > CONTEUDO_MAX) {
    erros.conteudo = `O texto pode ter no máximo ${CONTEUDO_MAX.toLocaleString('pt-BR')} caracteres.`;
  }

  let vigenteDesde;

  if (valores.quando === 'data') {
    if (!DATA_ISO.test(valores.data ?? '') || !HORA.test(valores.hora ?? '')) {
      erros.vigenteDesde = 'Informe a data e a hora em que a versão passa a valer.';
    } else {
      vigenteDesde = `${valores.data}T${valores.hora}:00${FUSO_BRASILIA}`;

      const instante = new Date(vigenteDesde);

      if (Number.isNaN(instante.getTime())) {
        erros.vigenteDesde = 'Data inválida.';
      } else if (instante <= agora) {
        erros.vigenteDesde = 'A data precisa estar no futuro. Para valer agora, escolha "Agora".';
      }
    }
  }

  if (Object.keys(erros).length > 0) {
    return { erros };
  }

  return {
    corpo: { tipo: valores.tipo, conteudo, ...(vigenteDesde && { vigenteDesde }) },
  };
}

/** Texto do 409: a vigência é anterior à da última versão do mesmo tipo. */
export function mensagemDoConflito(erro) {
  const ultima = erro?.details;

  if (
    !ultima ||
    typeof ultima !== 'object' ||
    ultima.versao === null ||
    ultima.versao === undefined
  ) {
    return 'A vigência precisa ser posterior à da última versão deste documento.';
  }

  return `A vigência precisa ser posterior à da versão ${ultima.versao}, que vale a partir de ${formatarDataLegal(ultima.vigenteDesde)}.`;
}
