/** @file Catálogo, marca, teto de desconto e os três orçamentos (rascunho, enviado e aceito). */
import { executar, sql } from './banco.js';
import { ORCAMENTOS } from './comercial-dados.js';
import { COR_DA_MARCA, logotipo } from './comercial-marca.js';
import { CATALOGO } from './crm-dados.js';
import { as, dia, util } from './datas.js';

const TETO_DE_DESCONTO = 10;
const VALIDADE_EM_DIAS = 15;

/** @returns {Promise<Record<string, string>>} o id de cada item pelo código */
export async function semearCatalogo({ marcos }) {
  const itens = {};

  for (const [ordem, { preco, precoEspecial, aPartirDe = false, ...item }] of CATALOGO.entries()) {
    const { id } = await marcos.post('/crm/catalogo/itens', {
      tipo: 'produto',
      ...item,
      ordem,
      preco: preco === null ? null : { centavos: preco, aPartirDe },
      ...(precoEspecial ? { precoEspecial: { centavos: precoEspecial } } : {}),
    });

    itens[item.codigo] = id;
  }

  return itens;
}

/** O nome vem da empresa; a cor não tem rota, então entra no tema por SQL. */
export async function semearMarca({ api: { marcos }, tenantId }) {
  await marcos.put('/crm/configuracoes/marca/logo', { logo: logotipo() });

  await marcos.put('/configuracoes/atendimento.vendas.teto_desconto', {
    valor: { percentualMaximo: TETO_DE_DESCONTO, porProduto: [] },
  });

  executar([
    sql`UPDATE tenants SET tema_json = coalesce(tema_json, '{}'::jsonb)
      || jsonb_build_object('cores', jsonb_build_object('primaria', ${COR_DA_MARCA}::text))
      WHERE id = ${tenantId}`,
  ]);
}

const corpo = (catalogo, { itens, observacoes }, descontos = {}) => ({
  itens: itens.map(({ codigo, ...item }) => ({
    ...item,
    ...(codigo ? { catalogoItemId: catalogo[codigo] } : {}),
    ...(descontos[codigo] ? { descontoPercentual: descontos[codigo] } : {}),
  })),
  observacoes,
  validade: dia(util(VALIDADE_EM_DIAS)),
});

/** Cada passo do orçamento no seu dia: `passos` são ações do histórico e há quantos dias. */
function datar(id, criadoHa, passos) {
  const criado = as(util(-criadoHa, -1), '10:40');
  const momentos = Object.fromEntries(
    Object.entries(passos).map(([acao, ha]) => [acao, as(util(-ha, -1), '16:25')]),
  );

  return [
    sql`UPDATE modulo_crm.crm_orcamento SET created_at = ${criado},
      updated_at = ${momentos.aceito ?? momentos.enviado ?? criado},
      enviado_em = CASE WHEN enviado_em IS NOT NULL THEN ${momentos.enviado}::timestamptz END,
      decidido_em = CASE WHEN decidido_em IS NOT NULL THEN ${momentos.aceito}::timestamptz END
      WHERE id = ${id}`,
    sql`UPDATE modulo_crm.crm_orcamento_historico SET created_at = ${criado}
      WHERE orcamento_id = ${id}`,
    ...Object.entries(momentos).map(
      ([acao, quando]) => sql`UPDATE modulo_crm.crm_orcamento_historico SET created_at = ${quando}
        WHERE orcamento_id = ${id} AND acao = ${acao}`,
    ),
  ];
}

export async function semearOrcamentos({ api, pessoas }, catalogo) {
  const { rascunho, enviado, aceito } = ORCAMENTOS;
  const rota = ({ pessoa }) => `/crm/oportunidades/${pessoas[pessoa].negocioId}/orcamentos`;
  const clienteDe = ({ pessoa }) => api[pessoas[pessoa].responsavel];
  const mudar = (modelo, { id, versao }, situacao) =>
    clienteDe(modelo).post(`${rota(modelo)}/${id}/situacao`, { situacao, versao });

  const emRascunho = await clienteDe(rascunho).post(rota(rascunho), corpo(catalogo, rascunho));

  const primeira = await clienteDe(enviado).post(rota(enviado), corpo(catalogo, enviado));

  await mudar(enviado, primeira, 'enviado');

  const copia = await clienteDe(enviado).post(`${rota(enviado)}/${primeira.id}/nova-versao`, {});
  const segunda = await clienteDe(enviado).put(`${rota(enviado)}/${copia.id}`, {
    ...corpo(catalogo, enviado, enviado.novosDescontos),
    versao: copia.versao,
  });

  await mudar(enviado, segunda, 'enviado');

  const fechado = await clienteDe(aceito).post(rota(aceito), corpo(catalogo, aceito));

  await mudar(aceito, await mudar(aceito, fechado, 'enviado'), 'aceito');

  executar([
    ...datar(emRascunho.id, rascunho.criadoHa, {}),
    ...datar(primeira.id, enviado.criadoHa, { enviado: enviado.criadoHa }),
    ...datar(segunda.id, enviado.versaoHa, { enviado: enviado.versaoHa }),
    ...datar(fechado.id, aceito.criadoHa, { enviado: aceito.criadoHa, aceito: aceito.aceitoHa }),
  ]);

  return {
    rascunho: emRascunho.id,
    enviado: segunda.id,
    anterior: primeira.id,
    aceito: fechado.id,
  };
}
