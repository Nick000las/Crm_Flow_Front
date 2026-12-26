/**
 * @file Rotas do financeiro (M7.1): opções, categorias, contas, lançamentos (com série e lixeira),
 * baixas (idempotentes por `chave`, estorno e comprovante), transferências, fluxo de caixa,
 * conciliação (M7.2) e comissão (M7.4).
 */

/** @typedef {import('@/hooks/create-auth-session').AuthApi} AuthApi */

const BASE = '/financeiro';
const id = (valor) => encodeURIComponent(valor);

/** @param {AuthApi} api */
export const listarCategorias = (api, incluirArquivadas, options) =>
  api.get(`${BASE}/categorias?incluirArquivadas=${incluirArquivadas ? 'true' : 'false'}`, options);

/** @param {AuthApi} api @param {{ tipo: string, nome: string }} corpo */
export const criarCategoria = (api, corpo) => api.post(`${BASE}/categorias`, corpo);

/** @param {AuthApi} api @param {{ nome?: string, arquivada?: boolean }} corpo */
export const atualizarCategoria = (api, categoriaId, corpo) =>
  api.patch(`${BASE}/categorias/${id(categoriaId)}`, corpo);

/** @param {AuthApi} api */
export const listarContas = (api, options) => api.get(`${BASE}/contas`, options);

/** @param {AuthApi} api @param {{ nome: string, saldoInicialCentavos?: number }} corpo */
export const criarConta = (api, corpo) => api.post(`${BASE}/contas`, corpo);

/** @param {AuthApi} api */
export const atualizarConta = (api, contaId, corpo) =>
  api.patch(`${BASE}/contas/${id(contaId)}`, corpo);

/** `{ itens, total, page, perPage }`. @param {AuthApi} api @param {string} query */
export const listarLancamentos = (api, query, options) =>
  api.get(`${BASE}/lancamentos?${query}`, options);

/** O lançamento com `baixas` (ativas e estornadas). @param {AuthApi} api */
export const obterLancamento = (api, lancamentoId, options) =>
  api.get(`${BASE}/lancamentos/${id(lancamentoId)}`, options);

/** 201 com uma lista: uma parcela/ocorrência por item; 200 a mesma `chave` (não grava outra). @param {AuthApi} api */
export const criarLancamento = (api, corpo) => api.post(`${BASE}/lancamentos`, corpo);

/** `{ atualizados, lancamento }`. @param {AuthApi} api */
export const editarLancamento = (api, lancamentoId, corpo) =>
  api.patch(`${BASE}/lancamentos/${id(lancamentoId)}`, corpo);

/** `{ excluidos }`. @param {AuthApi} api @param {'esta' | 'proximas'} escopo */
export const excluirLancamento = (api, lancamentoId, escopo = 'esta') =>
  api.delete(`${BASE}/lancamentos/${id(lancamentoId)}?escopo=${escopo}`);

/** @param {AuthApi} api */
export const restaurarLancamento = (api, lancamentoId) =>
  api.post(`${BASE}/lancamentos/${id(lancamentoId)}/restaurar`, {});

/** 201 nova, 200 a mesma `chave` (não grava outra). @param {AuthApi} api */
export const registrarBaixa = (api, lancamentoId, corpo) =>
  api.post(`${BASE}/lancamentos/${id(lancamentoId)}/baixas`, corpo);

/** @param {AuthApi} api @param {string} motivo */
export const estornarBaixa = (api, baixaId, motivo) =>
  api.post(`${BASE}/baixas/${id(baixaId)}/estornar`, { motivo });

/** Multipart `arquivo` (PDF, JPEG, PNG ou WebP, até 16 MB); troca o anterior. @param {AuthApi} api */
export function enviarComprovante(api, baixaId, arquivo) {
  const formData = new FormData();

  formData.append('arquivo', arquivo);

  return api.upload(`${BASE}/baixas/${id(baixaId)}/comprovante`, formData, { method: 'PUT' });
}

/** `{ url, expiraEm }`: a URL vale 5 minutos, peça na hora de abrir. @param {AuthApi} api */
export const obterComprovante = (api, baixaId) =>
  api.get(`${BASE}/baixas/${id(baixaId)}/comprovante`);

/** 201 nova, 200 a mesma `chave`. @param {AuthApi} api */
export const criarTransferencia = (api, corpo) => api.post(`${BASE}/transferencias`, corpo);

/** @param {AuthApi} api @param {string} query `contaId`, `de`, `ate`, `page`, `perPage` */
export const listarTransferencias = (api, query, options) =>
  api.get(`${BASE}/transferencias?${query}`, options);

/** @param {AuthApi} api @param {string} motivo */
export const estornarTransferencia = (api, transferenciaId, motivo) =>
  api.post(`${BASE}/transferencias/${id(transferenciaId)}/estornar`, { motivo });

/** @param {AuthApi} api @param {string} query de `queryDoFluxo` */
export const obterFluxo = (api, query, options) =>
  api.get(`${BASE}/fluxo${query ? `?${query}` : ''}`, options);

/**
 * M7.2: importa o extrato (OFX ou CSV) de uma conta ativa. A conta vai na query, porque o corpo é o
 * arquivo (`arquivo`). 201 `{ formato, importadas, jaImportadas, descartadas }`.
 *
 * @param {AuthApi} api
 */
export function importarExtrato(api, contaId, arquivo) {
  const formData = new FormData();

  formData.append('arquivo', arquivo);

  return api.upload(`${BASE}/extratos?contaId=${id(contaId)}`, formData);
}

/** `{ itens (com sugestoes), total, page, perPage, resumo }`. @param {AuthApi} api @param {string} query */
export const listarLinhasDoExtrato = (api, query, options) =>
  api.get(`${BASE}/extratos/linhas?${query}`, options);

/** `{ linha, baixa }`. Corpo: `{ lancamentoId, forma }` ou `{ baixaId }`. @param {AuthApi} api */
export const conciliarLinha = (api, linhaId, corpo) =>
  api.post(`${BASE}/extratos/linhas/${id(linhaId)}/conciliar`, corpo);

/** Ações sem corpo, todas devolvem `{ linha }`. @param {AuthApi} api */
export const desconciliarLinha = (api, linhaId) =>
  api.post(`${BASE}/extratos/linhas/${id(linhaId)}/desconciliar`, {});

/** @param {AuthApi} api */
export const ignorarLinha = (api, linhaId) =>
  api.post(`${BASE}/extratos/linhas/${id(linhaId)}/ignorar`, {});

/** @param {AuthApi} api */
export const reabrirLinha = (api, linhaId) =>
  api.post(`${BASE}/extratos/linhas/${id(linhaId)}/reabrir`, {});

/**
 * M7.4. `[{ id, nome, usuarioId, especialidade: { id, nome } | null, arquivado }]`.
 *
 * @param {AuthApi} api
 */
export const listarProfissionais = (api, options) =>
  api.get(`${BASE}/profissionais?incluirArquivados=true`, options);

/** 409 = nome ou usuário já usado. @param {AuthApi} api @param {{ nome: string, usuarioId?: string | null, especialidadeId?: string | null }} corpo */
export const criarProfissional = (api, corpo) => api.post(`${BASE}/profissionais`, corpo);

/** Só o que mudou; `null` apaga o vínculo. @param {AuthApi} api */
export const atualizarProfissional = (api, profissionalId, corpo) =>
  api.patch(`${BASE}/profissionais/${id(profissionalId)}`, corpo);

/** Especialidades e convênios: `[{ id, tipo, nome, arquivada }]`. @param {AuthApi} api */
export const listarClassificacoes = (api, options) =>
  api.get(`${BASE}/classificacoes?incluirArquivadas=true`, options);

/** @param {AuthApi} api @param {{ tipo: 'especialidade' | 'convenio', nome: string }} corpo */
export const criarClassificacao = (api, corpo) => api.post(`${BASE}/classificacoes`, corpo);

/** @param {AuthApi} api @param {{ nome?: string, arquivada?: boolean }} corpo */
export const atualizarClassificacao = (api, classificacaoId, corpo) =>
  api.patch(`${BASE}/classificacoes/${id(classificacaoId)}`, corpo);

/** `{ itens, total, page, perPage }`. @param {AuthApi} api @param {string} query de `queryDasComissoes` */
export const listarComissoes = (api, query, options) =>
  api.get(`${BASE}/comissoes?${query}`, options);

/** Só tira o alerta da pendente (409 nas outras). @param {AuthApi} api @param {{ observacao?: string }} corpo */
export const resolverComissao = (api, comissaoId, corpo) =>
  api.post(`${BASE}/comissoes/${id(comissaoId)}/resolver`, corpo);
