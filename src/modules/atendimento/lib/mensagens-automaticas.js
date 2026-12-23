/**
 * @file Regras puras das mensagens automáticas do bot (S1-C09): valores do formulário, corpo da
 * gravação e validação com os limites que o back devolve.
 */
import { TEXTOS_MENSAGENS_AUTOMATICAS as T } from './mensagens-automaticas-textos.js';

export const CAMPOS_DE_TEXTO = Object.freeze(['boasVindas', 'foraDoHorario', 'inatividade']);

const HTML = /<\/?[a-z][^>]*>|<!--/i;

/** Valores editáveis: as horas viram texto (vazio = sem horas). */
export function valoresDasMensagens(dados) {
  return {
    boasVindas: dados.boasVindas ?? '',
    foraDoHorario: dados.foraDoHorario ?? '',
    inatividade: dados.inatividade ?? '',
    inatividadeHoras: String(dados.inatividadeHoras ?? ''),
  };
}

/** Corpo do PUT: sem espaços nas pontas, horas como número ou `null`. */
export function corpoDasMensagens(valores) {
  const horas = valores.inatividadeHoras.trim();

  return {
    boasVindas: valores.boasVindas.trim(),
    foraDoHorario: valores.foraDoHorario.trim(),
    inatividade: valores.inatividade.trim(),
    inatividadeHoras: horas === '' ? null : Number(horas),
  };
}

/**
 * Erro por campo (objeto vazio = pode gravar). Mesmas regras do back, que decide no fim.
 *
 * @param {ReturnType<typeof valoresDasMensagens>} valores
 * @param {{ texto: number, horasMinimo: number, horasMaximo: number }} limites
 */
export function validarMensagens(valores, limites) {
  const erros = {};
  const corpo = corpoDasMensagens(valores);
  const horas = corpo.inatividadeHoras;

  for (const campo of CAMPOS_DE_TEXTO) {
    if (corpo[campo].length > limites.texto) {
      erros[campo] = T.erroLongo(limites.texto);
    } else if (HTML.test(corpo[campo])) {
      erros[campo] = T.erroHtml;
    }
  }

  if (
    horas !== null &&
    (!Number.isInteger(horas) || horas < limites.horasMinimo || horas > limites.horasMaximo)
  ) {
    erros.inatividadeHoras = T.erroHoras(limites.horasMinimo, limites.horasMaximo);
  } else if (corpo.inatividade && horas === null) {
    erros.inatividadeHoras = T.erroSemHoras;
  } else if (!corpo.inatividade && horas !== null) {
    erros.inatividade = T.erroSemTexto;
  }

  return erros;
}
