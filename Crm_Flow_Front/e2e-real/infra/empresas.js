/**
 * @file As empresas dos testes (dados fictícios) e o cadastro de cada uma, pela API. A Gama é só do
 * fluxo do negócio: os totais dela são exatos em qualquer ordem dos testes.
 */
import { apiDe } from './api.js';

const MODULOS = ['crm', 'kanban_universal', 'atendimento', 'agenda'];
const SENHA = 'Senha-de-teste-1';

export const SEGREDO_DO_WEBHOOK = 'segredo-do-app-de-teste';

export const ALFA = Object.freeze({
  nome: 'Clínica Alfa',
  subdomain: 'alfa',
  dono: 'Alice Alfa',
  email: 'alice@alfa.test',
  senha: SENHA,
  modulos: MODULOS,
  canal: {
    phoneNumberId: '200000000000001',
    wabaId: '100000000000001',
    token: 'token-falso-da-empresa-alfa',
  },
  servico: 'Consulta Alfa',
  profissional: 'Dra. Ana Alfa',
});

export const BETA = Object.freeze({
  nome: 'Estúdio Beta',
  subdomain: 'beta',
  dono: 'Bruno Beta',
  email: 'bruno@beta.test',
  senha: SENHA,
  modulos: MODULOS,
  canal: {
    phoneNumberId: '200000000000002',
    wabaId: '100000000000002',
    token: 'token-falso-da-empresa-beta',
  },
  servico: 'Sessão Beta',
  profissional: 'Dr. Beto Beta',
});

export const GAMA = Object.freeze({
  nome: 'Loja Gama',
  subdomain: 'gama',
  dono: 'Gil Gama',
  email: 'gil@gama.test',
  senha: SENHA,
  modulos: MODULOS,
  canal: {
    phoneNumberId: '200000000000003',
    wabaId: '100000000000003',
    token: 'token-falso-da-empresa-gama',
  },
  servico: 'Visita Gama',
  profissional: 'Gabi Gama',
});

export const EMPRESAS = [ALFA, BETA, GAMA];

/** Todo dia, o dia inteiro: há horário livre em qualquer hora em que o teste rode. */
const EXPEDIENTE = Array.from({ length: 7 }, (_, diaSemana) => ({
  diaSemana,
  inicio: '00:00',
  fim: '24:00',
}));

/**
 * Canal do WhatsApp (com a posse conferida na Meta falsa), agenda e link público, como o dono faria.
 *
 * @param {string} urlDaApi
 * @param {typeof ALFA} empresa
 * @returns {Promise<string>} o caminho público (`/agendar/<token>`)
 */
export async function cadastrarEmpresa(urlDaApi, empresa) {
  const api = await apiDe(urlDaApi, empresa);

  await api.post('/atendimento/canais', {
    nome: `WhatsApp ${empresa.nome}`,
    estado: 'ativo',
    ...empresa.canal,
  });

  const recurso = await api.post('/agenda/recursos', {
    tipo: 'profissional',
    nome: empresa.profissional,
  });
  const servico = await api.post('/agenda/servicos', { nome: empresa.servico, duracaoMinutos: 60 });

  await api.put(`/agenda/servicos/${servico.id}/recursos`, { recursoIds: [recurso.id] });
  await api.put(`/agenda/recursos/${recurso.id}/expediente`, { intervalos: EXPEDIENTE });

  const link = await api.post('/agenda/links-de-agendamento', { escopo: 'empresa' });

  return new URL(link.url).pathname;
}
