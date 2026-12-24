/** @file Enche o atendimento da demonstração: configuração, conversas de hoje e semanas de histórico. */
import { setTimeout as esperar } from 'node:timers/promises';

import { configurarAtendimento } from './atendimento-configuracao.js';
import { CONVERSAS } from './atendimento-conversas.js';
import { criarGravador } from './atendimento-gravacao.js';
import { gravarHistorico } from './atendimento-historico.js';
import { consultar } from './banco.js';
import { as, haMinutos } from './datas.js';

const rotaDaConversa = (id) => `/atendimento/inbox?conversa=${id}`;

/** As conversas abertas do inbox, com a última fala entre minutos e horas atrás. */
function gravarConversasDeHoje(gravador, { pessoas }) {
  const conversas = {};

  for (const { pessoa: chave, terminaHa, ontemAs, adiadaAte, ...conversa } of CONVERSAS) {
    const pessoa = pessoas[chave];
    const id = gravador.gravar({
      ...conversa,
      etiquetas: [],
      contato: {
        telefone: pessoa.telefone,
        nome: pessoa.nome,
        leadId: pessoa.id,
        oficina: pessoa.responsavel === 'rafael',
      },
      termina: ontemAs ? as(-1, ontemAs) : haMinutos(terminaHa),
      ...(adiadaAte ? { adiadaAte: as(adiadaAte.dias, adiadaAte.hora) } : {}),
    });

    conversas[chave] = { id, rota: rotaDaConversa(id) };
  }

  return conversas;
}

const ESPERA_DO_INTERESSE_MS = 60_000;

/**
 * Etiqueta pela API: cada etiqueta é um evento, e é dele que o worker calcula o interesse da pessoa.
 * Espera a conta terminar, porque um evento pendente se perde quando a demonstração reinicia.
 */
async function etiquetar({ api, tenantId }, conversas, etiquetas) {
  for (const { pessoa, dono, etiquetas: nomes } of CONVERSAS) {
    for (const nome of nomes) {
      await api[dono ?? 'marcos'].put(
        `/atendimento/conversas/${conversas[pessoa].id}/etiquetas/${etiquetas[nome]}`,
      );
    }
  }

  const limite = Date.now() + ESPERA_DO_INTERESSE_MS;
  const faltam = () =>
    consultar(`SELECT count(*)::int AS feitas FROM modulo_crm.lead_pontuacao_conversa
      WHERE tenant_id = '${tenantId}'`)[0].feitas < CONVERSAS.length;

  while (faltam()) {
    if (Date.now() > limite) {
      console.warn('atendimento: o interesse de algumas pessoas não foi calculado a tempo');
      break;
    }

    await esperar(1_000);
  }
}

/** @param {object} contexto  o que as partes anteriores deixaram @param {object} uteis */
export async function semear(contexto, uteis) {
  const atendimento = await configurarAtendimento(contexto);
  const gravador = criarGravador(contexto, atendimento);

  gravarHistorico(gravador, contexto, atendimento);

  const conversas = gravarConversasDeHoje(gravador, contexto);

  gravador.salvar();
  await etiquetar(contexto, conversas, atendimento.etiquetas);

  Object.assign(uteis, {
    conversas,
    atendimento: {
      canalId: atendimento.canalId,
      rotinas: Object.fromEntries(
        Object.entries(atendimento.rotinas).map(([chave, { id }]) => [
          chave,
          { id, rota: `/atendimento/configuracoes/rotinas/${id}/fluxo` },
        ]),
      ),
      autopilot: CONVERSAS.filter(({ modo, resolvida }) => modo === 'autopilot' && !resolvida).map(
        ({ pessoa }) => pessoa,
      ),
    },
  });

  return { atendimento: { ...atendimento, conversas } };
}
