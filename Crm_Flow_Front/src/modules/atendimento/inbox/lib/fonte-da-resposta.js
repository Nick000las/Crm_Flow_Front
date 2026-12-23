/**
 * @file Regras puras da "Fonte da resposta" (S2-C04): as seções que a tela mostra, na ordem, com
 * documento, página e trecho curto, e os textos da tela. Só títulos e ids chegam aqui; o trecho já
 * vem mascarado e cortado pelo back. Sem React e sem rede.
 */

export const TEXTOS_FONTE = Object.freeze({
  botao: 'Ver fonte',
  botaoAjuda: 'Mostra de onde veio esta resposta do bot',
  titulo: 'Fonte da resposta',
  descricao:
    'De onde o bot tirou esta resposta. Aparecem só títulos e trechos curtos; o texto completo fica na base.',
  carregando: 'Carregando a fonte…',
  erroTitulo: 'Não foi possível carregar a fonte',
  semRegistro: 'Não há registro da fonte desta mensagem.',
  semFontes:
    'Esta resposta não usou documentos, rotina, regras, FAQ, dados fixos nem catálogo. Ela veio da conversa e das instruções gerais.',
  documentos: 'Documentos da base',
  documentoRemovido: 'Este trecho não está mais na base (documento reprocessado ou apagado).',
  paginaUnica: (pagina) => `página ${pagina}`,
  paginas: (lista) => `páginas ${lista.slice(0, -1).join(', ')} e ${lista.at(-1)}`,
  rotina: 'Rotina',
  situacaoRotina: { ativa: 'ativa', encerrada: 'encerrada', pausada: 'pausada' },
  motivoDaSaida: 'Saiu da rotina',
  regras: 'Regras do dono',
  instrucoesDoNegocio: 'Instruções gerais do negócio',
  faq: 'Perguntas frequentes (FAQ)',
  dadosFixos: 'Dados fixos',
  catalogo: 'Catálogo e preços',
  precoDoCatalogo: 'Preço e composição vêm sempre do catálogo.',
  /** S2-AJ06: só no simulador, com a auditoria da rodada simulada. */
  selecaoDeRotina: 'Escolha da rotina',
  motivosDaSelecao: {
    nenhuma: 'Nenhuma rotina combinava com a mensagem.',
    indicada: 'O assistente indicou esta rotina pela descrição.',
    desempate: 'Mais de uma combinava; ficou a em andamento ou a de menor código.',
    descartada: 'A rotina indicada não valia (fora da lista ou encerrada na rodada).',
    sem_indicacao: 'A rotina em andamento continuou, sem a indicação do assistente.',
    troca_de_rotina: 'Outra rotina foi indicada; ela só entra na próxima mensagem.',
  },
  precedencia: 'Quando as fontes divergem',
  precedenciaAviso:
    'Ordem de autoridade: regras do dono, catálogo e orçamento, rotina, documentos e, por último, o cliente.',
  resultadosDaPrecedencia: {
    vale_superior: 'Valeu a fonte de maior autoridade.',
    perguntar: 'O bot perguntaria ao cliente em vez de afirmar.',
    transbordar:
      'O bot passaria para a equipe: as fontes divergem sobre o que o cliente perguntou.',
  },
  fontes: {
    dono: 'regras do dono',
    catalogo: 'catálogo',
    rotina: 'rotina',
    documento: 'documentos',
    cliente: 'cliente',
  },
  tiposDeAfirmacao: {
    preco: 'preço',
    composicao: 'o que está incluso',
    prazo: 'prazo',
    politica: 'política',
    procedimento: 'procedimento',
    faq: 'pergunta frequente',
  },
  trava: 'Conferência de valores, prazos e itens',
  resultadosDaTrava: {
    regenerada: 'A resposta citava algo sem fonte e foi refeita uma vez; valeu a nova.',
    transbordo: 'A resposta citava algo sem fonte, mesmo refeita; a equipe decide.',
    observada: 'Modo observação: a conferência só registrou, a resposta não mudou.',
  },
  violacao: 'Sem fonte no texto',
  /** S2-AJ09: por que cada item foi barrado (a regra da trava). */
  regrasDaTrava: {
    sem_fonte: 'Sem fonte no catálogo, na base ou numa ferramenta',
    so_do_cliente: 'Só o cliente disse; não é da base',
    total_nao_bate: 'O total não bate com a soma',
    parcela_nao_bate: 'A parcela não bate com o valor',
    desconto_nao_bate: 'O valor com desconto não bate com a conta',
  },
});

/**
 * "página 2" ou "páginas 1, 3 e 5"; sem página (texto ou DOCX), `null`.
 *
 * @param {number[]} paginas
 */
export function textoDasPaginas(paginas) {
  if (!paginas || paginas.length === 0) {
    return null;
  }

  if (paginas.length === 1) {
    return TEXTOS_FONTE.paginaUnica(paginas[0]);
  }

  return TEXTOS_FONTE.paginas(paginas.map(String));
}

/** @param {{ documentoId: string, titulo: string | null, disponivel: boolean, paginas: number[],
 *   trecho: { texto: string | null } | null }} documento */
function itemDoDocumento(documento) {
  return {
    id: documento.documentoId,
    titulo: documento.titulo ?? 'Documento',
    detalhe: textoDasPaginas(documento.paginas),
    trecho: documento.trecho?.texto ?? null,
    aviso: documento.disponivel ? null : TEXTOS_FONTE.documentoRemovido,
  };
}

/**
 * As seções da fonte, só as que têm algo. Vazia: a tela diz `semFontes`.
 *
 * @param {{
 *   documentos: any[], rotina: { id: string | null, titulo: string, situacao: string | null,
 *     motivoDaSaida: string | null } | null,
 *   regrasDoDono: { instrucoes: boolean }, faq: { id: string | null, titulo: string }[],
 *   dadosFixos: { id: string | null, titulo: string }[],
 *   catalogo: { id: string | null, titulo: string }[],
 * } | null | undefined} fonte
 * @returns {{ chave: string, titulo: string, aviso?: string, itens: {
 *   id: string | null, titulo: string, detalhe?: string | null, trecho?: string | null,
 *   aviso?: string | null }[] }[]}
 */
export function secoesDaFonte(fonte) {
  if (!fonte) {
    return [];
  }

  const secoes = [];

  if (fonte.documentos?.length) {
    secoes.push({
      chave: 'documentos',
      titulo: TEXTOS_FONTE.documentos,
      itens: fonte.documentos.map(itemDoDocumento),
    });
  }

  if (fonte.rotina) {
    const situacao = TEXTOS_FONTE.situacaoRotina[fonte.rotina.situacao] ?? fonte.rotina.situacao;

    secoes.push({
      chave: 'rotina',
      titulo: TEXTOS_FONTE.rotina,
      itens: [
        {
          id: fonte.rotina.id,
          titulo: fonte.rotina.titulo,
          detalhe: fonte.rotina.motivoDaSaida
            ? `${TEXTOS_FONTE.motivoDaSaida}: ${fonte.rotina.motivoDaSaida}`
            : (situacao ?? null),
        },
      ],
    });
  }

  if (fonte.selecaoDeRotina) {
    secoes.push({
      chave: 'selecaoDeRotina',
      titulo: TEXTOS_FONTE.selecaoDeRotina,
      itens: [
        {
          id: null,
          titulo:
            TEXTOS_FONTE.motivosDaSelecao[fonte.selecaoDeRotina.motivo] ??
            fonte.selecaoDeRotina.motivo ??
            TEXTOS_FONTE.selecaoDeRotina,
        },
      ],
    });
  }

  if (fonte.regrasDoDono?.instrucoes) {
    secoes.push({
      chave: 'regras',
      titulo: TEXTOS_FONTE.regras,
      itens: [{ id: null, titulo: TEXTOS_FONTE.instrucoesDoNegocio }],
    });
  }

  if (fonte.faq?.length) {
    secoes.push({ chave: 'faq', titulo: TEXTOS_FONTE.faq, itens: fonte.faq });
  }

  if (fonte.dadosFixos?.length) {
    secoes.push({ chave: 'dadosFixos', titulo: TEXTOS_FONTE.dadosFixos, itens: fonte.dadosFixos });
  }

  if (fonte.catalogo?.length) {
    secoes.push({
      chave: 'catalogo',
      titulo: TEXTOS_FONTE.catalogo,
      aviso: TEXTOS_FONTE.precoDoCatalogo,
      itens: fonte.catalogo,
    });
  }

  const precedencia = secaoDaPrecedencia(fonte.precedencia);

  if (precedencia) {
    secoes.push(precedencia);
  }

  const trava = secaoDaTrava(fonte.travaComercial);

  if (trava) {
    secoes.push(trava);
  }

  return secoes;
}

/** @param {string | null | undefined} codigo @param {Record<string, string>} mapa */
const rotulo = (codigo, mapa) => mapa[codigo] ?? codigo ?? '';

/** Divergência entre fontes (S2-AJ08): o que divergiu, quem venceu e o que o bot faria. */
function secaoDaPrecedencia(precedencia) {
  if (!precedencia) {
    return null;
  }

  const resultado = TEXTOS_FONTE.resultadosDaPrecedencia[precedencia.resultado] ?? null;
  const divergencias = precedencia.divergencias ?? [];
  const itens = divergencias.map((divergencia, indice) => {
    const superior = rotulo(divergencia.superior?.fonte, TEXTOS_FONTE.fontes);
    const inferior = rotulo(divergencia.inferior?.fonte, TEXTOS_FONTE.fontes);
    const tipo = rotulo(divergencia.tipo, TEXTOS_FONTE.tiposDeAfirmacao);
    const vencedora = divergencia.vencedora
      ? ` Valeu: ${rotulo(divergencia.vencedora, TEXTOS_FONTE.fontes)}.`
      : '';

    return {
      id: `divergencia-${indice}`,
      titulo: `${tipo[0]?.toUpperCase() ?? ''}${tipo.slice(1)}: ${superior} × ${inferior}`,
      detalhe:
        `${[divergencia.superior?.ref, divergencia.inferior?.ref].filter(Boolean).join(' × ')}${vencedora}`.trim(),
    };
  });

  if (itens.length === 0 && !resultado) {
    return null;
  }

  return {
    chave: 'precedencia',
    titulo: TEXTOS_FONTE.precedencia,
    aviso: [resultado, TEXTOS_FONTE.precedenciaAviso].filter(Boolean).join(' '),
    itens,
  };
}

/** Trava comercial (S2-AJ09): o que a resposta citava sem fonte e como terminou. */
function secaoDaTrava(trava) {
  if (!trava) {
    return null;
  }

  return {
    chave: 'trava',
    titulo: TEXTOS_FONTE.trava,
    aviso: TEXTOS_FONTE.resultadosDaTrava[trava.resultado] ?? null,
    itens: (trava.violacoes ?? []).map((violacao, indice) => ({
      id: `violacao-${indice}`,
      titulo: TEXTOS_FONTE.regrasDaTrava[violacao.regra] ?? TEXTOS_FONTE.violacao,
      trecho: violacao.trecho,
    })),
  };
}
