/**
 * @file Fotos do carrossel: o mesmo negócio em cada etapa do quadro. Entre uma foto e outra ele anda
 * de verdade; no fim volta para a etapa em que estava.
 */
import { abrir, api } from '../demonstracao.js';

const ETAPAS = ['novo', 'qualificado', 'proposta', 'negociacao', 'fechamento'];
const dono = await api();
const { itens } = await dono.post('/crm/leads/search', { paginacao: { pagina: 1, tamanho: 100 } });
const { id } = itens.find(({ nome }) => nome === 'Thiago Moura');
const [negocio] = await dono.get(`/crm/leads/${id}/oportunidades`);
const mover = (status) => dono.patch(`/crm/oportunidades/${negocio.id}/status`, { status });

try {
  for (const [i, etapa] of ETAPAS.entries()) {
    await mover(etapa);

    // A barra lateral, à esquerda da primeira coluna, aparece na capa.
    const t = await abrir('e8-09', '/crm/negocios', {
      quem: 'camila',
      width: 1980,
      height: 760,
      dpr: 3.2,
    });

    await t.foto(`e8-etapa-${i + 1}`);
    await t.fim();
  }
} finally {
  await mover('qualificado');
}
