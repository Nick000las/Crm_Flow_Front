/**
 * @file Baixa o PDF do orçamento (S2-D03) pelo cliente autenticado e salva o arquivo no
 * navegador. Cada cartão tem o seu estado (carregando, erro, pronto); nada fica em cache.
 */
import { useMutation } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { salvarBlob } from '@/lib/download';

import { baixarPdfDoOrcamento } from '../api/orcamentos.api';
import { nomeDoArquivoDoPdf } from '../lib/orcamento-pdf';

/** @param {string} oportunidadeId @param {{ id: string, numero: number }} orcamento */
export function useBaixarPdfDoOrcamento(oportunidadeId, orcamento) {
  const { authApi } = useAuth();

  return useMutation({
    mutationFn: () => baixarPdfDoOrcamento(authApi, oportunidadeId, orcamento.id),
    onSuccess: ({ blob, filename }) =>
      salvarBlob(blob, nomeDoArquivoDoPdf(filename, orcamento.numero)),
  });
}
