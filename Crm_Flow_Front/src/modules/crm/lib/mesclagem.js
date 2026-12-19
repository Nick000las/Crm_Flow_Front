/**
 * @file De onde vem o valor de uma linha: a escolha, se houver; senão o principal, ou o outro
 * lado quando o principal está vazio (a regra do back).
 */
import { CAMPOS_LGPD } from '../constants.js';
import { lerValorDoCampo } from './colunas.js';
import { textoDoValor } from './layout.js';

/**
 * Mesclagem de dois leads (`crm.duplicidade`, DONO/MASTER). O back monta o
 * resultado: campo sem escolha fica com o principal (ou com o secundário,
 * se o principal estiver vazio), tags são unidas. As oportunidades dos dois
 * continuam existindo, então os dados comerciais não têm escolha. Aqui só se
 * mostra o que difere e se diz, campo a campo, de qual lado vem o valor.
 *
 * @typedef {'a' | 'b'} Lado
 * @typedef {{
 *   chave: string,
 *   label: string,
 *   textoA: string | null,
 *   textoB: string | null,
 *   escolhivel: boolean,
 *   ladoFixo?: Lado,
 *   nota?: string,
 * }} LinhaMesclagem  `escolhivel` = os dois preenchidos e diferentes; `ladoFixo` = o back decide
 *   sozinho (opt-outs), sem escolha do usuário
 */

export const LADO = Object.freeze({ A: 'a', B: 'b' });

/** O back resolve sozinho: tags se unem e o comercial vem da oportunidade principal. */
const CHAVES_SEM_ESCOLHA = new Set([
  'tags',
  'status',
  'valor',
  'motivoPerda',
  'dataConversao',
  'probabilidadeFechamento',
  'dataPrevistaFechamento',
]);

/**
 * Opt-outs (marketing e e-mail): se qualquer um dos dois tinha, o que fica passa a ter, com a data
 * mais antiga, mesmo que o usuário escolha o outro lado. A pessoa pediu para não receber.
 */
const CHAVES_OPT_OUT = new Set(['optOutMarketingEm', CAMPOS_LGPD.OPT_OUT_EMAIL_EM]);

export const NOTA_OPT_OUT = 'Fica o opt-out, com a data mais antiga.';

/** O lado com a data mais antiga (ou o único com data). */
function ladoDaDataMaisAntiga(valorA, valorB) {
  const tempo = (valor) => (valor ? new Date(String(valor)).getTime() : Number.NaN);
  const [tA, tB] = [tempo(valorA), tempo(valorB)];

  if (Number.isNaN(tB)) {
    return LADO.A;
  }

  return Number.isNaN(tA) || tB < tA ? LADO.B : LADO.A;
}

/** Dados do lead fora de `/fields`, pela chave da API (a mesma de `escolhas`). */
const CAMPOS_DO_LEAD = Object.freeze([
  {
    chave: 'usuarioResponsavelId',
    label: 'Responsável',
    tipo: 'usuario',
    coluna: 'usuario_responsavel_id',
  },
]);

/**
 * Linhas da comparação: só campos com valor em ao menos um lado e
 * diferentes entre os dois (pelo texto exibido, como a tabela mostra).
 *
 * @param {import('../types.js').Campo[]} campos os da Ficha
 * @param {import('../types.js').Lead} a
 * @param {import('../types.js').Lead} b
 * @param {Map<string, string>} nomePorId
 * @returns {LinhaMesclagem[]}
 */
export function linhasDaMesclagem(campos, a, b, nomePorId) {
  return [...campos, ...CAMPOS_DO_LEAD]
    .filter((campo) => !CHAVES_SEM_ESCOLHA.has(campo.chave))
    .map((campo) => {
      const valorA = lerValorDoCampo(a, campo);
      const valorB = lerValorDoCampo(b, campo);
      const textoA = textoDoValor(campo, valorA, nomePorId);
      const textoB = textoDoValor(campo, valorB, nomePorId);

      if (CHAVES_OPT_OUT.has(campo.chave)) {
        return {
          chave: campo.chave,
          label: campo.label,
          textoA,
          textoB,
          escolhivel: false,
          ladoFixo: ladoDaDataMaisAntiga(valorA, valorB),
          nota: NOTA_OPT_OUT,
        };
      }

      return {
        chave: campo.chave,
        label: campo.label,
        textoA,
        textoB,
        escolhivel: Boolean(textoA && textoB),
      };
    })
    .filter((linha) => linha.textoA !== linha.textoB);
}

/**
 * Lado escolhido por campo → `escolhas` do back. Só vai o que difere do
 * padrão (o principal); `undefined` sem nenhuma.
 *
 * @param {Record<string, Lado>} escolhas
 * @param {Lado} principal
 */
export function escolhasParaEnvio(escolhas, principal) {
  const secundarias = Object.entries(escolhas)
    .filter(([, lado]) => lado !== principal)
    .map(([chave]) => [chave, 'secundario']);

  return secundarias.length > 0 ? Object.fromEntries(secundarias) : undefined;
}

/**
 * De onde vem o valor de uma linha: a escolha, se houver; senão o principal,
 * ou o outro lado quando o principal está vazio (a regra do back).
 *
 * @param {LinhaMesclagem} linha
 * @param {Lado | undefined} escolha
 * @param {Lado} principal
 * @returns {Lado}
 */
export function ladoQueFica(linha, escolha, principal) {
  if (linha.ladoFixo) {
    return linha.ladoFixo;
  }

  if (linha.escolhivel) {
    return escolha ?? principal;
  }

  const textoDoPrincipal = principal === LADO.A ? linha.textoA : linha.textoB;

  if (textoDoPrincipal) {
    return principal;
  }

  return principal === LADO.A ? LADO.B : LADO.A;
}
