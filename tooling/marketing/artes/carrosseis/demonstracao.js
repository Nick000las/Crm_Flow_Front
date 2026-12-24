/**
 * @file Acesso dos carrosséis ao ambiente de demonstração: sempre a empresa fictícia e8.
 */
import { clienteDaApi } from '../../demo/api.js';
import { APP, entrar } from '../../demo/entrar.js';
import { SENHA } from '../../demo/equipe.js';
import { abrirTomada } from '../../motor/tomada.js';

const EQUIPE = 'e8';

/** Abre uma tela para fotografar. A largura baixa deixa a letra grande na lâmina. */
export async function abrir(
  nome,
  rota,
  { quem = 'marcos', width = 480, height = 1200, dpr = 3 } = {},
) {
  const tomada = await abrirTomada({
    nome,
    url: APP + rota,
    sessao: await entrar(EQUIPE, quem),
    aparelho: 'computador',
    tamanho: { width, height, dpr },
  });

  await tomada.assentar(2000);

  return tomada;
}

/** Cliente da API já com o login do dono. */
export const api = () =>
  clienteDaApi('http://127.0.0.1:3490').entrar(`marcos.teixeira.${EQUIPE}@exemplo.com.br`, SENHA);
