/**
 * @file A empresa e a equipe da demonstração. Tudo fictício: serve só para gravar vídeos.
 */
import process from 'node:process';

/** Senha só da demonstração local; `DEMO_SENHA` troca. */
export const SENHA = process.env.DEMO_SENHA ?? 'Aurora-demo-1';

/**
 * `DEMO_EQUIPE` (e1, e2…) cria outra empresa igual, com e-mails próprios: cada equipe de gravação
 * mexe na sua sem estragar a tomada da outra.
 */
const GRUPO = process.env.DEMO_EQUIPE ?? '';
const email = (nome) => `${nome}${GRUPO && `.${GRUPO}`}@exemplo.com.br`;

export const EMPRESA = Object.freeze({
  nome: 'Aurora Distribuidora',
  subdomain: `aurora${GRUPO && `-${GRUPO}`}`,
  modulos: ['crm', 'kanban_universal', 'atendimento', 'agenda', 'automacoes'],
});

/** O primeiro é o dono. A chave é o apelido usado no resto da semeadura. */
export const EQUIPE = Object.freeze([
  {
    chave: 'marcos',
    nome: 'Marcos Teixeira',
    email: email('marcos.teixeira'),
    papel: 'DONO',
  },
  { chave: 'camila', nome: 'Camila Rocha', email: email('camila.rocha'), papel: 'OPERADOR' },
  { chave: 'rafael', nome: 'Rafael Nunes', email: email('rafael.nunes'), papel: 'OPERADOR' },
  { chave: 'bianca', nome: 'Bianca Prado', email: email('bianca.prado'), papel: 'OPERADOR' },
]);
