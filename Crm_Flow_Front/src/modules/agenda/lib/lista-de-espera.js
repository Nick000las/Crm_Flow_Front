/**
 * @file Regras puras da lista de espera na tela (S3-B02): o pedido em uma linha, datas no fuso do
 * negócio, quem configura os avisos e o formulário da configuração (valores, validação e corpo).
 */
import { podeVer } from '../../../lib/acesso.js';
import { ROLES } from '../../../lib/roles.js';
import { TEXTOS_LISTA_DE_ESPERA as T } from './lista-de-espera-textos.js';

/** Espelho da flag do atendimento que a rota da configuração exige. */
const FEATURE_DO_INBOX = 'atendimento.inbox';
const NOME_DO_TEMPLATE = /^[a-z0-9_]+$/u;
const IDIOMA = /^[a-z]{2}(_[A-Z]{2})?$/u;

/** Só o DONO, com o atendimento (a caixa de entrada) ligado, configura os avisos. */
export const podeConfigurarAvisos = (user) =>
  podeVer({ moduleKey: 'atendimento', roles: [ROLES.DONO], feature: FEATURE_DO_INBOX }, user);

/** `AAAA-MM-DD` → `05/03`. @param {string} dia */
export const diaCurto = (dia) => {
  const [, mes, d] = String(dia).split('-');

  return d && mes ? `${d}/${mes}` : String(dia);
};

/** Os dias pedidos: `05/03` ou `05/03 a 07/03`. */
export function diasDoPedido({ dataDe, dataAte }) {
  return dataDe === dataAte ? diaCurto(dataDe) : `${diaCurto(dataDe)} a ${diaCurto(dataAte)}`;
}

/**
 * O pedido em uma linha: serviço, profissional (ou qualquer), unidade, dias e parte do dia.
 *
 * @param {import('../api/lista-de-espera.api').EntradaDaLista} entrada
 */
export function descricaoDoPedido(entrada) {
  const partes = [
    entrada.servicoNome ?? T.qualquerServico,
    entrada.recursoNome ? T.com(entrada.recursoNome) : T.comQualquer,
    entrada.unidadeNome ? T.naUnidade(entrada.unidadeNome) : null,
  ].filter(Boolean);

  return `${partes.join(' ')} · ${diasDoPedido(entrada)} · ${T.periodos[entrada.periodo] ?? entrada.periodo}`;
}

/**
 * Data e hora curtas no fuso do negócio (`05/03 14:30`). Sem fuso, o do navegador.
 *
 * @param {string | null} iso
 * @param {string | undefined} fuso
 */
export function dataHoraCurta(iso, fuso) {
  if (!iso) {
    return '';
  }

  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: fuso || undefined,
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
    .format(new Date(iso))
    .replace(',', '');
}

/**
 * A configuração como valores do formulário (os números como texto, as variáveis em uma linha).
 *
 * @param {import('../api/lista-de-espera.api').ConfiguracaoDaLista} configuracao
 */
export function valoresDaConfiguracao(configuracao) {
  return {
    avisosAtivos: configuracao.avisosAtivos,
    lote: String(configuracao.lote),
    janelaRespostaMinutos: String(configuracao.janelaRespostaMinutos),
    validadeDias: String(configuracao.validadeDias),
    templateNome: configuracao.template?.nome ?? '',
    templateIdioma: configuracao.template?.idioma ?? 'pt_BR',
    templateVariaveis: (configuracao.template?.variaveis ?? []).join(', '),
  };
}

/** @param {string} texto */
const variaveisDoTexto = (texto) =>
  texto
    .split(',')
    .map((parte) => parte.trim())
    .filter(Boolean);

/**
 * Erros por campo (vazio = válido).
 *
 * @param {ReturnType<typeof valoresDaConfiguracao>} valores
 * @param {import('../api/lista-de-espera.api').ConfiguracaoDaListaDoTenant['opcoes']} opcoes
 * @returns {Record<string, string>}
 */
export function validarConfiguracao(valores, opcoes) {
  const erros = {};
  const E = T.config.erros;
  const faixa = (campo, { minimo, maximo }) => {
    const numero = Number(valores[campo]);

    if (!/^\d+$/u.test(valores[campo].trim()) || numero < minimo || numero > maximo) {
      erros[campo] = E.faixa(minimo, maximo);
    }
  };

  faixa('lote', opcoes.lote);
  faixa('janelaRespostaMinutos', opcoes.janelaRespostaMinutos);
  faixa('validadeDias', opcoes.validadeDias);

  const nome = valores.templateNome.trim();

  if (nome) {
    if (!NOME_DO_TEMPLATE.test(nome)) {
      erros.templateNome = E.nome;
    }

    if (!IDIOMA.test(valores.templateIdioma.trim())) {
      erros.templateIdioma = E.idioma;
    }

    if (variaveisDoTexto(valores.templateVariaveis).some((v) => !opcoes.variaveis.includes(v))) {
      erros.templateVariaveis = E.variaveis(opcoes.variaveis);
    }
  }

  return erros;
}

/**
 * O corpo do PUT. Nome em branco: sem template.
 *
 * @param {ReturnType<typeof valoresDaConfiguracao>} valores
 * @returns {import('../api/lista-de-espera.api').ConfiguracaoDaLista}
 */
export function corpoDaConfiguracao(valores) {
  const nome = valores.templateNome.trim();

  return {
    avisosAtivos: valores.avisosAtivos,
    lote: Number(valores.lote),
    janelaRespostaMinutos: Number(valores.janelaRespostaMinutos),
    validadeDias: Number(valores.validadeDias),
    template: nome
      ? {
          nome,
          idioma: valores.templateIdioma.trim(),
          variaveis: variaveisDoTexto(valores.templateVariaveis),
        }
      : null,
  };
}
