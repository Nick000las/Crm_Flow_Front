/**
 * @file Página do convite para a equipe (U1): o que dizer quando o link não serve, e a leitura do
 * formulário. Puro.
 */
import { validateMinLength, validatePasswordMatch } from '../../../lib/form-validation.js';

const SENHA_MIN = 8;
const NOME_MAX = 120;
const INVALIDO = 'CONVITE_INVALIDO';

/** @type {Readonly<Record<string, { titulo: string, texto: string, login?: boolean }>>} */
const LINKS_RUINS = Object.freeze({
  CONVITE_USADO: {
    titulo: 'Este convite já foi usado',
    texto: 'A senha já foi criada. Entre com o seu e-mail e a sua senha.',
    login: true,
  },
  CONVITE_VENCIDO: {
    titulo: 'Este convite venceu',
    texto: 'Peça um novo a quem convidou você.',
  },
  [INVALIDO]: {
    titulo: 'Este convite não vale mais',
    texto:
      'Ele pode ter sido cancelado, trocado por um mais novo, ou o link está incompleto. Abra o link do e-mail mais recente ou peça outro a quem convidou você.',
  },
});

/** Link aberto sem o token: o e-mail o cortou, ou a página foi recarregada. */
export const SEM_TOKEN = Object.freeze({
  titulo: 'Abra o link do e-mail de novo',
  texto: 'Falta uma parte do link. Se você recarregou esta página, volte ao e-mail do convite.',
});

/** Por que o link não serve, ou `null` se o erro é outro. @param {any} erro */
export function descreverLinkRuim(erro) {
  if (Object.hasOwn(LINKS_RUINS, erro?.code ?? '')) {
    return LINKS_RUINS[erro.code];
  }

  // O link cortado ou emendado pode nem passar na validação do campo.
  return erro?.status === 400 && erro.fields?.convite ? LINKS_RUINS[INVALIDO] : null;
}

/**
 * @param {{ nome: string, senha: string, confirmacao: string }} valores
 * @param {{ nome: string }} convite o nome já preenchido só vai se mudou
 * @returns {{ corpo: { senha: string, nome?: string } } | { erros: Record<string, string | null> }}
 */
export function lerAceite(valores, convite) {
  const nome = valores.nome.trim();
  const erros = {
    nome: !nome
      ? 'Informe o seu nome.'
      : nome.length > NOME_MAX
        ? `Use até ${NOME_MAX} caracteres.`
        : null,
    senha: validateMinLength(valores.senha, SENHA_MIN, 'A senha'),
    confirmacao: validatePasswordMatch(valores.senha, valores.confirmacao),
  };

  return Object.values(erros).some(Boolean)
    ? { erros }
    : { corpo: { senha: valores.senha, ...(nome !== convite.nome && { nome }) } };
}
