/**
 * @file Seção "Base de conhecimento" das Configurações do Atendimento (BC-01, BC-02 e BC-11): FAQ,
 * dados fixos e páginas do site importadas por URL que o bot usa nas respostas. Só DONO com a flag `atendimento.ia`.
 */
import { useState } from 'react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { AsyncContent, LinhasSkeleton } from '@/components/loading-skeletons';
import { StatusToast } from '@/components/status-toast';
import { TooltipProvider } from '@/components/ui/tooltip';
import { isAccessError } from '@/services/api-error';

import { useBaseDeConhecimento } from '../../hooks/use-conhecimento';
import { quantidadeQueConta, tiposDaBase } from '../../lib/conhecimento';
import { TEXTOS_BASE as T } from '../../lib/conhecimento-textos';
import { BlocoBase } from './bloco-base';
import { BlocoConfiguracaoDocumentos } from './bloco-configuracao-documentos';
import { BlocoLacunas } from './bloco-lacunas';

export function SecaoBase() {
  const { data: base, isPending, error } = useBaseDeConhecimento();
  const [aviso, setAviso] = useState('');
  const tipos = tiposDaBase(base?.limites);

  let conteudo = null;

  if (error) {
    conteudo = isAccessError(error) ? (
      <AcessoIndisponivel error={error} />
    ) : (
      <ApiErrorAlert error={error} />
    );
  } else if (base) {
    conteudo = (
      <div className="grid gap-6">
        <div className="grid gap-6 xl:grid-cols-2 xl:items-start">
          <BlocoBase itens={base.faq} onAviso={setAviso} tipo={tipos.faq} />
          <BlocoBase itens={base.dadosFixos} onAviso={setAviso} tipo={tipos.dadosFixos} />
        </div>
        <BlocoLacunas
          faqCheia={quantidadeQueConta(tipos.faq, base.faq) >= tipos.faq.maximoDeItens}
          onAviso={setAviso}
          tipoFaq={tipos.faq}
        />
        <BlocoConfiguracaoDocumentos onAviso={setAviso} />
      </div>
    );
  }

  return (
    <TooltipProvider>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
      <AsyncContent
        loading={isPending && !error}
        skeleton={
          <LinhasSkeleton
            controles={['h-8 w-24']}
            label={T.carregando}
            linha="px-5 py-4"
            separadas
          />
        }
      >
        {conteudo}
      </AsyncContent>
    </TooltipProvider>
  );
}
