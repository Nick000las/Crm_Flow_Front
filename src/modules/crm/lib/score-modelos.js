/**
 * @file Modelo do Perfil: regras prontas para quem ainda não tem nenhuma. Quanto mais dados o lead
 * deixou, mais pontos; com todos, chega à faixa mais alta das faixas padrão.
 */
import { validarRegraScore } from './score.js';

const PREENCHIDO = 'nao_vazio';

const REGRAS_DO_MODELO = Object.freeze([
  { campo: 'telefone', nome: 'Deixou telefone', pontos: '30' },
  { campo: 'email', nome: 'Deixou e-mail', pontos: '20' },
  { campo: 'empresa', nome: 'Informou a empresa', pontos: '20' },
  { campo: 'fonteLead', nome: 'Origem conhecida', pontos: '10' },
]);

/**
 * As regras do modelo, no formato do rascunho. Fica de fora a do campo que a empresa não tem.
 *
 * @param {import('../types.js').Campo[]} campos schema com id
 * @returns {import('./score.js').RegraScoreNoForm[]}
 */
export function regrasDoModelo(campos) {
  return REGRAS_DO_MODELO.flatMap(({ campo: chave, nome, pontos }) => {
    const campo = campos.find((atual) => atual.chave === chave);

    if (!campo) {
      return [];
    }

    const regra = {
      chaveLocal: `modelo-${chave}`,
      nome,
      ativo: true,
      pontos,
      condicoes: [{ campoId: campo.id, operador: PREENCHIDO, valor: null }],
    };

    return Object.keys(validarRegraScore(regra, campos)).length === 0 ? [regra] : [];
  });
}
