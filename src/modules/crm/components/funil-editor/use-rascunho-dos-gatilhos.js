/**
 * @file O rascunho das automações do funil: o que mudou desde a versão carregada, quais cartões
 * estão abertos, os erros por campo e o salvar. Uma versão nova do servidor (releitura) só entra
 * quando não há nada digitado: nunca apaga o rascunho.
 */
import { useEffect, useState } from 'react';

import { toApiError } from '@/services/api-error';

import { useSalvarGatilhosDoFunil } from '../../hooks/use-automacoes';
import { useRegistrarRascunhoConfig } from '../../hooks/use-rascunho-config';
import {
  cartoesDosGatilhos,
  corpoDosGatilhos,
  idsDasReguas,
  validarGatilhos,
  validarLimite,
} from '../../lib/automacoes-do-funil';

const HTTP_CONFLITO = 409;

/** @param {import('../../api/automacoes.api').GatilhosDoFunil} dados */
const partirDe = (dados) => ({
  base: dados,
  gatilhos: dados.gatilhos,
  limite: String(dados.mensagensPorPessoaPorDia),
  reguas: idsDasReguas(dados.gatilhos),
});

const assinatura = (gatilhos, limite) => JSON.stringify([corpoDosGatilhos(gatilhos), limite]);

/** @param {string} chave `gatilhos.N.…` @returns {number | null} */
const posicaoDoErro = (chave) => {
  const [, posicao] = /^gatilhos\.(\d+)/u.exec(chave) ?? [];

  return posicao === undefined ? null : Number(posicao);
};

/**
 * @param {string} pipelineId
 * @param {import('../../api/automacoes.api').GatilhosDoFunil} dados a última versão lida
 * @param {import('react').RefObject<HTMLElement | null>} areaRef onde estão os campos
 */
export function useRascunhoDosGatilhos(pipelineId, dados, areaRef) {
  const salvar = useSalvarGatilhosDoFunil(pipelineId);
  const [rascunho, setRascunho] = useState(() => partirDe(dados));
  const [abertos, setAbertos] = useState(/** @type {string[]} */ ([]));
  const [tentou, setTentou] = useState(false);
  const [recusas, setRecusas] = useState(0);
  const { base, gatilhos, limite, reguas } = rascunho;
  const teto = base.opcoes.travas.mensagensPorPessoaTeto;
  const mudou =
    assinatura(gatilhos, limite.trim()) !==
    assinatura(base.gatilhos, String(base.mensagensPorPessoaPorDia));

  useRegistrarRascunhoConfig(mudou);

  if (!mudou && !salvar.isPending && dados !== base) {
    setRascunho(partirDe(dados));
  }

  const conferir = () => ({ ...validarGatilhos(gatilhos), ...validarLimite(limite, teto) });
  const errosCliente = tentou ? conferir() : {};
  const errosDoServidor = salvar.error ? toApiError(salvar.error).fields : {};

  // Depois de uma recusa, o foco vai ao primeiro campo com erro; o cartão dele já abriu.
  useEffect(() => {
    if (recusas > 0) {
      areaRef.current?.querySelector('[aria-invalid="true"]')?.focus();
    }
  }, [recusas, areaRef]);

  /** @param {Partial<ReturnType<typeof partirDe>>} parcial */
  function mudar(parcial) {
    if (salvar.error) {
      salvar.reset();
    }

    setRascunho((atual) => ({ ...atual, ...parcial }));
  }

  /** @param {import('../../api/automacoes.api').GatilhosDoFunil} versao */
  function recomecar(versao) {
    salvar.reset();
    setTentou(false);
    setAbertos([]);
    setRascunho(partirDe(versao));
  }

  /** @param {string[]} chaves */
  function mostrarErros(chaves) {
    const posicoes = new Set(chaves.map(posicaoDoErro));
    const comErro = cartoesDosGatilhos(gatilhos, reguas)
      .filter((cartao) => cartao.posicoes.some((posicao) => posicoes.has(posicao)))
      .map((cartao) => cartao.id);

    setAbertos((atuais) => [...new Set([...atuais, ...comErro])]);
    setRecusas((atual) => atual + 1);
  }

  /** @returns {Promise<boolean>} se salvou */
  async function enviar() {
    const erros = Object.keys(conferir());

    setTentou(true);

    if (erros.length > 0) {
      mostrarErros(erros);

      return false;
    }

    try {
      const salvos = await salvar.mutateAsync({
        gatilhos: corpoDosGatilhos(gatilhos),
        mensagensPorPessoaPorDia: Number(limite),
        versaoAtual: base.versao,
      });

      recomecar(salvos);

      return true;
    } catch (error) {
      mostrarErros(Object.keys(toApiError(error).fields));

      return false;
    }
  }

  return {
    gatilhos,
    limite,
    cartoes: cartoesDosGatilhos(gatilhos, reguas),
    abertos,
    mudou,
    salvando: salvar.isPending,
    conflito: salvar.error?.status === HTTP_CONFLITO,
    // Com o erro já escrito no campo, o alerta geral só repetiria.
    erroGeral: Object.keys(errosDoServidor).length === 0 ? salvar.error : null,
    /** @param {string} chave @returns {string | null} */
    erroDe: (chave) => errosCliente[chave] ?? errosDoServidor[chave]?.[0] ?? null,
    /** @param {string} valor */
    mudarLimite: (valor) => mudar({ limite: valor }),
    /** @param {number[]} posicoes @param {(gatilho: any) => any} trocar */
    mudarGatilhos: (posicoes, trocar) =>
      mudar({
        gatilhos: gatilhos.map((gatilho, i) => (posicoes.includes(i) ? trocar(gatilho) : gatilho)),
      }),
    /** @param {number[]} posicoes */
    remover: (posicoes) => mudar({ gatilhos: gatilhos.filter((_, i) => !posicoes.includes(i)) }),
    /** O que entra já abre, sem os erros da tentativa anterior. @param {object[]} novos */
    adicionar: (novos) => {
      setTentou(false);
      setAbertos((atuais) => [...atuais, novos[0].id]);
      mudar({ gatilhos: [...gatilhos, ...novos], reguas: [...reguas, ...idsDasReguas(novos)] });
    },
    /** @param {string} id */
    alternar: (id) =>
      setAbertos((atuais) =>
        atuais.includes(id) ? atuais.filter((atual) => atual !== id) : [...atuais, id],
      ),
    recomecar,
    enviar,
  };
}
