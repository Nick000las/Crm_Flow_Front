/**
 * @file Fluxo (canvas) de uma rotina do bot (`/atendimento/configuracoes/rotinas/:id/fluxo`).
 */
import { useState } from 'react';
import { useParams } from 'react-router-dom';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { FormSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { isAccessError } from '@/services/api-error';

import { EditorDoFluxo } from '../components/fluxo/editor-do-fluxo';
import { useCatalogoDoFluxo, useRascunhoDaRotina } from '../hooks/use-fluxo-da-rotina';
import { TEXTOS_FLUXO as T } from '../lib/fluxo-da-rotina-textos';
import { caminhoDaSecaoAtendimento } from '../lib/secoes-configuracoes';

export default function FluxoDaRotinaPage() {
  const { id } = useParams();
  const catalogo = useCatalogoDoFluxo();
  const rascunho = useRascunhoDaRotina(id);
  const [geracao, setGeracao] = useState(0);
  // Com os dados na tela, uma releitura que falha não derruba o editor (perderia a edição).
  const erro = [rascunho, catalogo].find((consulta) => consulta.error && !consulta.data)?.error;
  const titulo = rascunho.data ? T.titulo(rascunho.data.rotina.titulo) : T.tituloGenerico;

  async function recarregar() {
    await rascunho.refetch();
    setGeracao((atual) => atual + 1);
  }

  let conteudo = <FormSkeleton fields={3} label={T.carregando} />;

  if (erro) {
    conteudo = isAccessError(erro) ? (
      <AcessoIndisponivel error={erro} />
    ) : (
      <div className="grid gap-3">
        <ApiErrorAlert error={erro} title={T.erroCarregar} />
        <Button
          className="w-fit"
          onClick={() => {
            catalogo.refetch();
            rascunho.refetch();
          }}
          size="sm"
          type="button"
          variant="outline"
        >
          {T.tentarDeNovo}
        </Button>
      </div>
    );
  } else if (rascunho.data && catalogo.data) {
    conteudo = (
      <EditorDoFluxo
        catalogo={catalogo.data}
        dados={rascunho.data}
        id={id}
        key={`${id}-${geracao}`}
        onRecarregar={recarregar}
      />
    );
  }

  return (
    <>
      <PageHeader
        description={T.descricao}
        title={titulo}
        trail={[{ label: T.trilhaConfiguracoes, to: caminhoDaSecaoAtendimento('rotinas') }]}
      />
      {conteudo}
    </>
  );
}
