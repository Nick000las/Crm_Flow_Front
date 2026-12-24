/**
 * @file O sino de Marcos e de Camila. Os avisos que a semeadura gerou (todos de agora) saem, e
 * entram os que contariam a história do dia, com os textos que o produto usa.
 */
import { randomUUID } from 'node:crypto';

import { executar, sql } from './banco.js';
import { as, haMinutos, MS_POR_MINUTO, util } from './datas.js';

const ESCRITORIOS = 'Escritórios, clínicas e escolas';
const MINUTOS_ATE_LER = 20;
const ontem = (hora) => as(util(-1, -1), hora);

function avisosDoCrm({ funis, pessoas }) {
  const noFunil = ({ id, negocioId }) => ({
    rota: '/kanban/pipeline',
    pipelineId: funis.vendas.id,
    leadId: id,
    oportunidadeId: negocioId,
  });

  return {
    etapa: (chave, nome) => ({
      modulo: 'crm',
      tipo: 'crm.oportunidade_movida',
      titulo: 'Negócio mudou de etapa',
      corpo: `"${pessoas[chave].nome}" foi para "${nome}" (Vendas)`,
      dados: noFunil(pessoas[chave]),
    }),
    atribuido: (chave) => ({
      modulo: 'crm',
      tipo: 'crm.oportunidade_atribuida',
      titulo: 'Negócio atribuído a você',
      corpo: `"${pessoas[chave].nome}" em Vendas`,
      dados: noFunil(pessoas[chave]),
    }),
    novoLead: (chave) => ({
      modulo: 'crm',
      tipo: 'crm.lead_atribuido',
      titulo: 'Novo lead para você',
      corpo: `${pessoas[chave].nome} (regra "${ESCRITORIOS}")`,
      dados: { rota: '/crm/leads', leadId: pessoas[chave].id },
    }),
  };
}

/** Avisos de outras partes: `undefined` quando ela não rodou, e o aviso fica de fora. */
function avisosDosOutros({ atendimento, pessoas, quadros }) {
  const doCard = (tipo, titulo) => (quadro, nomeDoQuadro, tituloDoCard) => {
    const card = quadros?.[quadro]?.cards[tituloDoCard];

    return (
      card && {
        ...{ modulo: 'kanban', tipo, titulo },
        corpo: `"${tituloDoCard}" em ${nomeDoQuadro}`,
        dados: { boardId: quadros[quadro].id, cardId: card.id },
      }
    );
  };

  return {
    mencao: doCard('kanban.mencao', 'Você foi mencionado em um card'),
    cardAtribuido: doCard('kanban.card_atribuido', 'Card atribuído a você'),
    leadQuente: (chave, resumo) => {
      const conversa = atendimento?.conversas?.[chave];

      return (
        conversa && {
          modulo: 'atendimento',
          tipo: 'lead_quente',
          titulo: 'Lead quente no atendimento',
          corpo: `${pessoas[chave].nome} mostrou intenção de compra na conversa.\nResumo: ${resumo}`,
          dados: { conversaId: conversa.id, pessoaId: pessoas[chave].id },
        }
      );
    },
  };
}

/** Por pessoa: quando chegou, se já foi lido e o aviso. */
function listaDe(contexto) {
  const { etapa, atribuido, novoLead } = avisosDoCrm(contexto);
  const { mencao, cardAtribuido, leadQuente } = avisosDosOutros(contexto);

  return {
    marcos: [
      [haMinutos(6), false, leadQuente('marina', 'quer 40 cadeiras e pediu o prazo de entrega.')],
      [haMinutos(24), false, etapa('fernanda', 'Fechamento')],
      [haMinutos(75), false, mencao('marketing', 'Marketing', 'Depoimento da Salles Consultoria')],
      [ontem('17:40'), true, etapa('rodrigo', 'Fechamento')],
      [
        ontem('15:05'),
        true,
        cardAtribuido('marketing', 'Marketing', 'Tabela de preços do próximo mês'),
      ],
      [ontem('11:20'), true, etapa('beatriz', 'Negociação')],
      [ontem('09:12'), true, etapa('ricardo', 'Proposta enviada')],
      [as(util(-3, -1), '16:30'), true, etapa('tatiane', 'Fechamento')],
    ],
    camila: [
      [haMinutos(9), false, leadQuente('helena', 'quer cadeiras para a recepção este mês.')],
      [haMinutos(38), false, novoLead('helena')],
      [
        haMinutos(130),
        false,
        mencao('marketing', 'Marketing', 'Bastidores da montagem de um coworking'),
      ],
      [ontem('16:48'), true, etapa('gustavo', 'Negociação')],
      [
        ontem('14:10'),
        true,
        cardAtribuido('entregas', 'Entregas da semana', 'Rios Coworking: 60 estações de trabalho'),
      ],
      [ontem('10:02'), true, novoLead('simone')],
      [as(util(-3, -1), '15:15'), true, atribuido('ricardo')],
      [as(util(-3, -1), '10:25'), true, etapa('monica', 'Negociação')],
    ],
  };
}

/** @param {object} contexto  o que as partes anteriores deixaram */
export async function semear(contexto) {
  const { tenantId, usuarios } = contexto;

  executar([
    sql`DELETE FROM notificacoes WHERE tenant_id = ${tenantId}`,
    ...Object.entries(listaDe(contexto)).flatMap(([quem, avisos]) =>
      avisos
        .filter(([, , aviso]) => aviso)
        .map(([quando, lida, aviso]) => {
          const lidaEm = lida ? new Date(quando.getTime() + MINUTOS_ATE_LER * MS_POR_MINUTO) : null;

          return sql`INSERT INTO notificacoes (tenant_id, usuario_id, modulo, tipo, titulo, corpo,
              dados, chave_dedup, lida_em, created_at)
            VALUES (${tenantId}, ${usuarios[quem]}, ${aviso.modulo}, ${aviso.tipo},
              ${aviso.titulo}, ${aviso.corpo}, ${aviso.dados}, ${`demo:${randomUUID()}`},
              ${lidaEm}, ${quando})`;
        }),
    ),
  ]);
}
