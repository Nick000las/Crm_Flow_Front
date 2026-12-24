/** @file Tarefas de hoje, atrasadas e futuras de cada vendedor e o histórico de três leads. */
import { executar, sql } from './banco.js';
import { HISTORIAS, TAREFAS } from './comercial-dados.js';
import { as, util } from './datas.js';

const DURACAO_DO_REGISTRO_MS = 25 * 60_000;

/** Atrasada fica em dia útil para trás; futura, para a frente; a de hoje é sempre hoje. */
const diaDaTarefa = (dias) => (dias === 0 ? 0 : util(dias, Math.sign(dias)));

export async function semearAtividades({ api, pessoas }) {
  const comandos = [];

  for (const { pessoa: chave, tipo, titulo, dias, hora } of TAREFAS) {
    const { id: leadId, responsavel } = pessoas[chave];
    const { id } = await api[responsavel].post(`/crm/leads/${leadId}/atividades`, {
      ...{ tipo, titulo },
      agendadaPara: as(diaDaTarefa(dias), hora).toISOString(),
    });
    const criada = as(util(Math.min(dias, 0) - 1, -1), '17:15');

    comandos.push(sql`UPDATE modulo_crm.crm_activity SET created_at = ${criada},
      updated_at = ${criada} WHERE id = ${id}`);
  }

  for (const [chave, passos] of Object.entries(HISTORIAS)) {
    const { id: leadId, responsavel } = pessoas[chave];

    for (const [ha, hora, tipo, titulo, notas] of passos) {
      const { id } = await api[responsavel].post(`/crm/leads/${leadId}/atividades`, {
        ...{ tipo, titulo, notas },
        concluida: true,
      });
      const quando = as(util(-ha, -1), hora);
      const registrada = new Date(quando.getTime() + DURACAO_DO_REGISTRO_MS);

      comandos.push(sql`UPDATE modulo_crm.crm_activity SET concluida_em = ${quando},
        created_at = ${registrada}, updated_at = ${registrada} WHERE id = ${id}`);
    }
  }

  executar(comandos);
}
