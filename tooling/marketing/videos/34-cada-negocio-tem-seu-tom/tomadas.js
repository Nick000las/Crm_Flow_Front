/**
 * @file Telas do manifesto: o editor do funil com as etapas de quatro tipos de negócio. Cada funil é
 * criado pela API da demonstração, filmado e apagado, porque a empresa tem limite de funis.
 */
import process from 'node:process';

import { clienteDaApi } from '../../demo/api.js';
import { APP, entrar } from '../../demo/entrar.js';
import { SENHA } from '../../demo/equipe.js';
import { abrirTomada } from '../../motor/tomada.js';

const EMPRESA = 'e6';
const FUNIS = '/crm/configuracoes/pipelines';
const CHANCES = [20, 50, 80];
const NEUTRA = '#94A3B8';
const NEGOCIOS = {
  dist: {
    nome: 'Vendas da distribuidora',
    cor: '#12A594',
    etapas: ['Pediu amostra', '*Amostra na mão do cliente', 'Primeiro pedido'],
  },
  agen: {
    nome: 'Vendas da agência',
    cor: '#7A5AF8',
    etapas: ['Conversa inicial', '*Ideia com o cliente', 'Sócio aprova'],
  },
  tecn: {
    nome: 'Vendas da assistência',
    cor: '#F5A623',
    etapas: ['Chamado recebido', '*Visita técnica', 'Orçamento'],
  },
  soft: {
    nome: 'Vendas de software',
    cor: '#F2665C',
    etapas: ['Primeira conversa', '*Cliente vê funcionando', 'Contrato'],
  },
};

const api = await clienteDaApi('http://127.0.0.1:3490').entrar(
  `marcos.teixeira.${EMPRESA}@exemplo.com.br`,
  SENHA,
);

async function preencherFunil(id, { cor, etapas }) {
  const funil = (await api.get(FUNIS)).find((item) => item.id === id);
  const abertas = funil.status.filter(({ category }) => category === 'aberto');
  const ids = [];

  for (const [i, etapa] of etapas.entries()) {
    const corpo = {
      label: etapa.replace('*', ''),
      color: etapa.startsWith('*') ? cor : NEUTRA,
      probabilidadePadrao: CHANCES[i],
      staleDays: 5,
    };

    if (abertas[i]) {
      await api.put(`${FUNIS}/${id}/status/${abertas[i].id}`, corpo);
      ids.push(abertas[i].id);
    } else {
      ids.push((await api.post(`${FUNIS}/${id}/status`, { ...corpo, category: 'aberto' })).id);
    }
  }

  for (const sobra of abertas.slice(etapas.length)) {
    await api.delete(`${FUNIS}/${id}/status/${sobra.id}`);
  }

  const fechadas = funil.status.filter(({ category }) => category !== 'aberto');

  await api.put(`${FUNIS}/${id}/status/ordem`, { ids: [...ids, ...fechadas.map((e) => e.id)] });
}

const pedidos = process.argv.slice(2);

for (const [chave, negocio] of Object.entries(NEGOCIOS)) {
  if (pedidos.length && !pedidos.includes(chave)) {
    continue;
  }

  const { id } = await api.post(FUNIS, { nome: negocio.nome, tipo: 'sales' });

  try {
    await preencherFunil(id, negocio);

    const t = await abrirTomada({
      nome: `e6-34-${chave}`,
      url: `${APP}/crm/configuracoes/pipelines`,
      sessao: await entrar(EMPRESA),
      tamanho: { dpr: 4 },
    });
    const principal = negocio.etapas.find((etapa) => etapa.startsWith('*')).slice(1);

    await t.assentar(800);

    await t.page
      .getByRole('button', { name: /^Editar/ })
      .last()
      .click();

    await t.assentar(1200);
    await t.foto(`e6-34-${chave}`);

    const nome = t.page.getByRole('button', { name: `Renomear etapa ${principal}` });

    await t.gravar();

    const linha = t.page.getByRole('listitem').filter({ has: nome });

    await t.marca('lista', t.page.getByRole('list').filter({ has: nome }));
    await t.marca('ponto', linha.locator('span.rounded-full'));
    await t.marca('etapa', nome);
    await t.esperar(1);
    await t.fim();
  } finally {
    // Só o funil criado por este roteiro.
    await api.delete(`${FUNIS}/${id}`);
  }
}
