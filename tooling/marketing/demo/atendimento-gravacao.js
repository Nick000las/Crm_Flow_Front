/**
 * @file Grava conversas prontas no banco da demonstração, com tudo o que o produto registra em volta
 * delas (rodadas do bot, transbordo, distribuição, uso de IA, pesquisa). A API só grava o agora; o
 * histórico precisa da data do passado.
 */
import { randomUUID } from 'node:crypto';

import { CANAL } from './atendimento-webhook.js';
import { consultar, executar, literal, sql } from './banco.js';
import { MS_POR_DIA, MS_POR_MINUTO } from './datas.js';

const MODELO = 'gpt-4o-mini';
const MODELO_DE_BUSCA = 'text-embedding-3-small';
const VERSAO_DOS_PRECOS = '2026-12-11';
const EQUIPE = new Set(['marcos', 'camila', 'rafael', 'bianca']);
const LINHAS_POR_COMANDO = 200;
const APRESENTACAO = 'Sou Lia, assistente virtual da Aurora Distribuidora.';
const SAUDACAO = new RegExp(`^Oi, \\p{L}+! ${APRESENTACAO} (?:Que bom falar com você\\. )?`, 'u');

/** Centavos de real de uma chamada: US$ 0,15 e US$ 0,60 por milhão de tokens, a R$ 6,00. */
const custoEmCentavos = (entrada, saida) =>
  Number((((entrada * 0.15 + saida * 0.6) / 1_000_000) * 600).toFixed(4));

/** Custo e tokens variam com o tamanho do texto, sem sorteio: a semeadura sai sempre igual. */
const tokensDaResposta = (texto) => ({
  entrada: 3_900 + (texto.length % 70) * 9,
  saida: 34 + Math.ceil(texto.length / 4),
});

/** A primeira resposta do bot sai como no produto: boas-vindas, apresentação e a resposta. */
const comApresentacao = (texto) =>
  texto.replace(SAUDACAO, `Oi! Que bom falar com você.\n\n${APRESENTACAO}\n`);

/** Junta linhas por tabela e grava em lote. As mensagens entram na ordem do relógio (`seq`). */
class Lote {
  tabelas = new Map();

  por(tabela, linha) {
    const linhas = this.tabelas.get(tabela) ?? [];

    linhas.push(linha);
    this.tabelas.set(tabela, linhas);
  }

  comandos() {
    this.tabelas.get('mensagens')?.sort((a, b) => a.created_at - b.created_at);

    return [...this.tabelas].flatMap(([tabela, linhas]) => {
      const colunas = [...new Set(linhas.flatMap((linha) => Object.keys(linha)))];
      const pedacos = [];

      for (let inicio = 0; inicio < linhas.length; inicio += LINHAS_POR_COMANDO) {
        const valores = linhas
          .slice(inicio, inicio + LINHAS_POR_COMANDO)
          .map((linha) => `(${colunas.map((coluna) => literal(linha[coluna])).join(', ')})`);

        pedacos.push(
          `INSERT INTO modulo_atendimento.${tabela} (${colunas.join(', ')}) VALUES ${valores.join(', ')}`,
        );
      }

      return pedacos;
    });
  }
}

/** O que o bot tinha em mãos: aparece em "de onde veio a resposta". */
function lerFontes(tenantId) {
  const lista = (consulta) => consultar(consulta);

  return {
    faq: lista(sql`SELECT id, pergunta AS titulo FROM modulo_atendimento.faq
      WHERE tenant_id = ${tenantId} ORDER BY ordem`),
    dadosFixos: lista(sql`SELECT id, rotulo AS titulo FROM modulo_atendimento.dados_fixos
      WHERE tenant_id = ${tenantId} ORDER BY ordem`),
    catalogo: lista(sql`SELECT id, nome AS titulo, CASE WHEN preco_centavos IS NOT NULL THEN
      json_build_object('centavos', preco_centavos, 'aPartirDe', false) END AS preco
      FROM modulo_crm.catalogo_item WHERE tenant_id = ${tenantId} ORDER BY nome`),
    instrucoes: true,
    camposDaPessoa: ['nome'],
    imagens: [],
  };
}

const somarDias = (data, dias) => new Date(data.getTime() + dias * MS_POR_DIA);
const somarMinutos = (data, minutos) => new Date(data.getTime() + minutos * MS_POR_MINUTO);

/** Instante de cada fala, contado de trás para a frente a partir da última. */
function comHorarios(falas, termina) {
  let faltam = falas.reduce((soma, [, espera], indice) => soma + (indice === 0 ? 0 : espera), 0);

  return falas.map(([quem, espera, texto], indice) => {
    faltam -= indice === 0 ? 0 : espera;

    return { quem, texto, em: new Date(termina.getTime() - faltam * 1_000) };
  });
}

export function criarGravador({ tenantId, usuarios }, { canalId, filas, etiquetas, templates }) {
  const lote = new Lote();
  const fontes = lerFontes(tenantId);
  const contatos = new Map();
  const base = { tenant_id: tenantId };

  function contatoDe({ telefone, nome, leadId }, desde) {
    const atual = contatos.get(telefone);

    if (atual) {
      atual.created_at = desde < atual.created_at ? desde : atual.created_at;

      return atual.id;
    }

    const contato = {
      ...base,
      id: randomUUID(),
      canal_id: canalId,
      identificador_externo: telefone,
      nome_perfil: nome,
      lead_id: leadId ?? null,
      created_at: desde,
      updated_at: desde,
    };

    contatos.set(telefone, contato);
    lote.por('contatos_canal', contato);

    return contato.id;
  }

  function gastar(conversaId, em, { entrada, saida }) {
    const linha = (modelo, tokensEntrada, tokensSaida, custo) =>
      lote.por('uso_ia', {
        ...base,
        modulo: 'atendimento',
        conversa_id: conversaId,
        modelo,
        tokens_entrada: tokensEntrada,
        tokens_saida: tokensSaida,
        custo_centavos: custo,
        versao_precos: VERSAO_DOS_PRECOS,
        em,
        quantidade: tokensEntrada + tokensSaida,
      });

    linha(MODELO_DE_BUSCA, 14, 0, 0.0002);
    linha(MODELO, entrada, saida, custoEmCentavos(entrada, saida));
  }

  /** A rodada em que o bot decidiu a resposta (ou o rascunho, ou só o transbordo). */
  function gravarRodada(
    conversaId,
    { entrada, saida, texto, em, modo, decisao, motivo, historico },
  ) {
    const id = randomUUID();
    const gasto = tokensDaResposta(texto);

    lote.por('rodadas_bot', {
      ...base,
      id,
      conversa_id: conversaId,
      mensagem_id: entrada.id,
      estado: 'concluida',
      tentativas: 1,
      tentativa_em: em,
      modo_ia: modo,
      decisao,
      motivo: motivo ?? null,
      entrega: saida ? 'envio' : 'rascunho',
      resposta: texto,
      resposta_mensagem_id: saida?.id ?? null,
      modelo: MODELO,
      custo_centavos: custoEmCentavos(gasto.entrada, gasto.saida),
      created_at: em,
      updated_at: em,
      fontes: { ...fontes, mensagens: historico.slice(-10).map(({ id: mensagem }) => mensagem) },
    });

    gastar(conversaId, em, gasto);

    return id;
  }

  function mensagemDe(conversaId, { quem, texto, em }) {
    const doCliente = quem === 'cliente';
    const template = quem.startsWith('template:') ? templates[quem.slice(9)] : null;
    const envios = { bot: 'ia', automacao: 'automacao' };

    return {
      ...base,
      id: randomUUID(),
      conversa_id: conversaId,
      canal_id: canalId,
      usuario_id: usuarios[quem] ?? null,
      direcao: doCliente ? 'entrada' : 'saida',
      tipo: template ? 'template' : 'texto',
      tipo_envio: doCliente ? null : template ? 'template_hsm' : (envios[quem] ?? 'manual'),
      conteudo: quem === 'bot' ? comApresentacao(texto) : texto,
      status_entrega: 'lido',
      external_id: `wamid.${randomUUID()}`,
      envio_estado: doCliente ? null : 'enviado',
      conteudo_saida: template
        ? {
            tipo: 'template',
            nome: quem.slice(9),
            idioma: 'pt_BR',
            componentes: { corpo: [texto.match(/^(?:Oi|Olá), (\p{L}+)/u)?.[1] ?? 'cliente'] },
          }
        : null,
      created_at: em,
    };
  }

  /** Quem passou a cuidar da conversa, e quando. */
  function distribuir(conversaId, dono, em, nota) {
    lote.por('conversa_eventos', {
      ...base,
      conversa_id: conversaId,
      tipo: 'roteamento',
      para_usuario_id: usuarios[dono],
      nota,
      created_at: em,
    });
  }

  function pedirAcao(conversaId, rodadaId, { ferramenta, entrada, decisao, por, saida }, em) {
    const id = randomUUID();
    const passo = (tipo, minutos, extras = {}) =>
      lote.por('ferramentas_auditoria', {
        ...base,
        chamada_id: id,
        tipo,
        created_at: somarMinutos(em, minutos),
        ...extras,
      });

    lote.por('ferramentas_chamadas', {
      ...base,
      id,
      conversa_id: conversaId,
      rodada_id: rodadaId,
      ferramenta,
      autonomia: 'sombra',
      modo_ia: 'autopilot',
      entrada,
      chave_idempotencia: id,
      created_at: em,
    });

    passo('sugerida', 0);

    if (decisao === 'aprovada') {
      passo('aprovada', 3, { usuario_id: usuarios[por] });
      passo('executada', 3.05, { usuario_id: usuarios[por], saida, duracao_ms: 240 });
    } else if (decisao === 'rejeitada') {
      passo('rejeitada', 4, { usuario_id: usuarios[por], motivo: 'nao_era_para_fazer' });
    }

    return id;
  }

  /**
   * @param {object} conversa  fala, dono, transbordo, etiquetas, nota da pesquisa e o que mais houver
   * @returns {string} id da conversa
   */
  function gravar(conversa) {
    const { contato, dono, termina, transbordo, falas, resolvida = false, adiadaAte } = conversa;
    const id = randomUUID();
    const comHora = comHorarios(falas, termina);
    const inicio = comHora[0].em;
    const contatoId = contatoDe(contato, inicio);
    const modo = conversa.modo ?? 'shadow';
    const mensagens = [];
    let rodadaId = null;
    let primeiraHumana = null;
    let transbordoEm = null;

    for (const fala of comHora) {
      if (fala.quem.startsWith('nota:')) {
        lote.por('notas_internas', {
          ...base,
          conversa_id: id,
          autor_id: usuarios[fala.quem.slice(5)],
          texto: fala.texto,
          mencoes: '{}',
          created_at: fala.em,
        });

        continue;
      }

      const mensagem = mensagemDe(id, fala);
      const ultimaEntrada = mensagens.findLast(({ direcao }) => direcao === 'entrada');

      mensagens.push(mensagem);
      lote.por('mensagens', mensagem);

      if (EQUIPE.has(fala.quem)) {
        primeiraHumana ??= fala.em;
      }

      if (fala.quem === 'bot' && ultimaEntrada) {
        const transborda =
          Boolean(transbordo) &&
          comHora.findLast(({ quem }) => quem === 'bot').em.getTime() === fala.em.getTime();

        rodadaId = gravarRodada(id, {
          entrada: ultimaEntrada,
          saida: mensagem,
          texto: mensagem.conteudo,
          em: fala.em,
          modo: 'autopilot',
          decisao: transborda
            ? 'transbordar'
            : fala.texto.endsWith('?')
              ? 'perguntar'
              : 'responder',
          motivo: transborda ? transbordo.motivo : null,
          historico: mensagens.slice(0, -1),
        });

        transbordoEm = transborda ? fala.em : transbordoEm;
      }
    }

    const ultimaEntrada = mensagens.findLast(({ direcao }) => direcao === 'entrada');
    const fim = mensagens.at(-1).created_at;

    if (conversa.rascunho) {
      const em = new Date(fim.getTime() + 6_000);
      const doRascunho = gravarRodada(id, {
        entrada: ultimaEntrada,
        texto: conversa.rascunho,
        em,
        modo: 'shadow',
        decisao: 'perguntar',
        historico: mensagens,
      });

      lote.por('rascunhos_bot', {
        ...base,
        conversa_id: id,
        rodada_id: doRascunho,
        estado: 'pendente',
        created_at: em,
        updated_at: em,
      });
    }

    if (conversa.acao) {
      const em = conversa.acao.decisao ? (transbordoEm ?? fim) : new Date(fim.getTime() + 7_000);

      pedirAcao(id, rodadaId, conversa.acao, em);
    }

    lote.por('conversas', {
      ...base,
      id,
      canal_id: canalId,
      contato_id: contatoId,
      lead_id: contato.leadId ?? null,
      usuario_atribuido_id: usuarios[dono] ?? null,
      status: resolvida ? 'resolvida' : 'aberta',
      modo_ia: modo,
      janela_24h_expira_em: ultimaEntrada ? somarDias(ultimaEntrada.created_at, 1) : null,
      ultima_mensagem_em: fim,
      created_at: inicio,
      updated_at: fim,
      intencao: conversa.intencao ?? null,
      aguardando_humano_desde: resolvida ? null : transbordoEm,
      transbordo_gatilho: transbordo?.gatilho ?? null,
      transbordo_motivo: transbordo?.motivo ?? null,
      transbordo_termo: transbordo?.termo ?? null,
      resumo_ate: conversa.historica ? fim : null,
      situacao: adiadaAte ? 'adiada' : (conversa.situacao ?? 'nenhuma'),
      adiada_ate: adiadaAte ?? null,
      fila_id: dono === 'rafael' || contato.oficina ? filas.oficina : filas.escritorio,
    });

    if (transbordo) {
      lote.por('transbordos', {
        ...base,
        conversa_id: id,
        rodada_id: rodadaId,
        gatilho: transbordo.gatilho,
        motivo: transbordo.motivo,
        termo: transbordo.termo ?? null,
        created_at: transbordoEm,
      });
    }

    if (dono) {
      distribuir(
        id,
        dono,
        transbordoEm ?? new Date(inicio.getTime() - 1_000),
        'Responsável pelo cliente',
      );
    }

    for (const nome of conversa.etiquetas ?? []) {
      lote.por('conversa_etiquetas', {
        ...base,
        conversa_id: id,
        etiqueta_id: etiquetas[nome],
        origem: 'bot',
        created_at: fim,
      });
    }

    gravarPesquisa(id, contatoId, conversa, fim);
    gravarVenda(id, rodadaId, conversa, fim);

    return id;
  }

  function gravarPesquisa(id, contatoId, { resolvida, nota, semNota }, fim) {
    if (!resolvida || (nota === undefined && !semNota)) {
      return;
    }

    const enviada = somarMinutos(fim, 1);
    const respondida = nota === undefined ? null : somarMinutos(fim, 6);

    lote.por('pesquisas_de_satisfacao', {
      ...base,
      conversa_id: id,
      contato_id: contatoId,
      situacao: nota === undefined ? 'sem_resposta' : 'respondida',
      nota: nota ?? null,
      enviada_em: enviada,
      respondida_em: respondida,
      fechada_em: respondida ?? somarDias(enviada, 1),
      created_at: enviada,
      updated_at: respondida ?? enviada,
    });
  }

  /** Orçamento e visita que nasceram na conversa: alimentam o funil dos resultados. */
  function gravarVenda(id, rodadaId, { orcou, agendou }, fim) {
    if (orcou) {
      lote.por('orcamentos_do_bot', {
        ...base,
        conversa_id: id,
        rodada_id: rodadaId,
        chamada_id: randomUUID(),
        orcamento_id: randomUUID(),
        acao: 'montado',
        numero: orcou.numero,
        total_centavos: orcou.total,
        created_at: fim,
      });
    }

    if (agendou) {
      lote.por('agendamentos_do_bot', {
        ...base,
        conversa_id: id,
        rodada_id: rodadaId,
        chamada_id: randomUUID(),
        reserva_id: randomUUID(),
        created_at: fim,
      });
    }
  }

  return {
    gravar,
    /** Uma rodada da rotina, para a tela mostrar o uso de cada uma. */
    usarRotina(conversaId, { id, titulo, versao }, situacao, em) {
      lote.por('rotinas_uso', {
        ...base,
        conversa_id: conversaId,
        rodada_id: randomUUID(),
        rotina_id: id,
        rotina_versao: versao,
        rotina_titulo: titulo,
        situacao,
        chamadas_ia: 1,
        custo_centavos: 0.42,
        created_at: em,
      });
    },
    salvar() {
      executar([
        ...lote.comandos(),
        sql`UPDATE modulo_atendimento.contatos_canal
          SET chave_telefone = modulo_crm.chave_telefone(identificador_externo)
          WHERE tenant_id = ${tenantId} AND canal_id = ${canalId}`,
        sql`UPDATE modulo_atendimento.canais SET numero_exibicao = ${CANAL.numero}
          WHERE id = ${canalId}`,
      ]);
    },
  };
}
