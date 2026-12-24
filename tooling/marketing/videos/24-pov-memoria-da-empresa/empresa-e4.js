/**
 * @file O que as tomadas da e4 têm em comum: a API da demonstração, os leads e as anotações. As
 * oito empresas dividem o banco, então todo SQL daqui leva o `tenant_id` da e4.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import { clienteDaApi } from '../../demo/api.js';
import { executar, sql } from '../../demo/banco.js';
import { entrar } from '../../demo/entrar.js';
import { SENHA } from '../../demo/equipe.js';

export { APP } from '../../demo/entrar.js';

const API = 'http://127.0.0.1:3490';
const EMAILS = {
  marcos: 'marcos.teixeira',
  camila: 'camila.rocha',
  rafael: 'rafael.nunes',
  bianca: 'bianca.prado',
};

export const { tenantId, usuarios } = JSON.parse(
  readFileSync(path.join(process.env.MKT_DEMO, 'sessoes', 'e4.json'), 'utf8'),
);

/** Cliente da API já logado como a pessoa da equipe. */
export const api = (chave = 'marcos') =>
  clienteDaApi(API).entrar(`${EMAILS[chave]}.e4@exemplo.com.br`, SENHA);

/** Sessão nova para uma tomada: cada gravação usa a sua. */
export const sessaoDe = (chave = 'marcos') => entrar('e4', chave);

/** Todos os leads ativos, para achar pelo nome. */
export async function leads(cliente) {
  const { itens } = await cliente.post('/crm/leads/search', {
    paginacao: { pagina: 1, tamanho: 100 },
  });

  return itens;
}

export async function leadDe(cliente, nome) {
  const achado = (await leads(cliente)).find((lead) => lead.nome === nome);

  if (!achado) {
    throw new Error(`Lead ${nome} não está na demonstração`);
  }

  return achado;
}

/** Janela estreita com muitos pixels: a letra do sistema fica grande no vídeo. */
export const JANELA = { width: 480, height: 900, dpr: 3 };

/**
 * Registra o que foi combinado com a pessoa. A API só grava o agora; `quando` põe a conclusão no
 * dia da história.
 */
export async function anotar(cliente, leadId, { quando, ...atividade }) {
  const { id } = await cliente.post(`/crm/leads/${leadId}/atividades`, atividade);

  if (quando) {
    executar([
      sql`UPDATE modulo_crm.crm_activity SET created_at = ${quando}, concluida_em = ${quando}
        WHERE id = ${id} AND tenant_id = ${tenantId}`,
    ]);
  }
}

/** Apaga as anotações da pessoa (as da agenda ficam): gravar de novo não repete a história. */
export async function limparAtividades(cliente, leadId) {
  for (const { id, origem } of await cliente.get(`/crm/leads/${leadId}/atividades`)) {
    if (origem !== 'agenda') {
      await cliente.delete(`/crm/leads/${leadId}/atividades/${id}`);
    }
  }
}

/** Acha quem rola em volta do alvo (no sistema não é a página) e o marca, para `t.rolar`. */
export async function rolavelDe(page, alvo) {
  await alvo.first().evaluate((el) => {
    let pai = el.parentElement;

    while (
      pai &&
      !(
        pai.scrollHeight > pai.clientHeight + 40 &&
        /auto|scroll/.test(getComputedStyle(pai).overflowY)
      )
    ) {
      pai = pai.parentElement;
    }

    (pai ?? document.documentElement).dataset.rola = 'sim';
  });

  return page.locator('[data-rola]');
}

/** Põe o alvo a `topo` pixels do alto da janela, antes de gravar. */
export async function encostar(page, alvo, topo = 70) {
  const rolavel = await rolavelDe(page, alvo);
  const caixa = await alvo.first().boundingBox();

  await rolavel.evaluate((el, dy) => el.scrollBy({ top: dy, behavior: 'instant' }), caixa.y - topo);

  return rolavel;
}

/** Só o texto escrito, sem a sobra da linha: serve de alvo para o contorno e a câmera. */
export const caixaDoTexto = (alvo) =>
  alvo.first().evaluate((el) => {
    const trecho = document.createRange();

    trecho.selectNodeContents(el);

    const { x, y, width, height } = trecho.getBoundingClientRect();

    return { x, y, width, height };
  });
