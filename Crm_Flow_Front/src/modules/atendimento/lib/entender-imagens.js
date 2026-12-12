/**
 * @file Lógica pura de "entender imagens": estado da chave para a tela e a nota "lido por IA" que
 * aparece abaixo da foto na bolha.
 */
import {
  TEXTOS_ENTENDER_IMAGENS as T,
  TEXTOS_LEITURA_DA_IMAGEM,
} from './entender-imagens-textos.js';

/**
 * O que a tela diz da chave: `ligado`, `desligado` ou `indisponivel` (ligada, mas o ambiente não
 * tem o provedor de visão: nada é lido).
 *
 * @param {{ ligado: boolean, disponivel: boolean }} config
 * @returns {{ estado: 'ligado' | 'desligado' | 'indisponivel', texto: string }}
 */
export function estadoDaChave({ ligado, disponivel }) {
  if (ligado && !disponivel) {
    return { estado: 'indisponivel', texto: T.indisponivel };
  }

  return ligado
    ? { estado: 'ligado', texto: T.estadoLigado }
    : { estado: 'desligado', texto: T.estadoDesligado };
}

/**
 * A nota abaixo da foto: o texto que o back gerou e o selo fixo. `null` sem leitura (recurso
 * desligado, limite, falha): a bolha fica como sempre foi. Nota em branco também vale `null`.
 *
 * @param {{ nota?: string | null, tipo?: string | null } | null | undefined} leitura
 * @returns {{ texto: string, selo: string, comprovante: boolean } | null}
 */
export function notaDaLeitura(leitura) {
  const texto = typeof leitura?.nota === 'string' ? leitura.nota.trim() : '';

  if (!texto) {
    return null;
  }

  return {
    texto,
    selo: TEXTOS_LEITURA_DA_IMAGEM.selo,
    comprovante: leitura?.tipo === 'comprovante_de_pagamento',
  };
}
