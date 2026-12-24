/**
 * @file Carrega o formulário e grava. As mutações moram aqui, e não no editor: salvar remonta o
 * editor com a resposta, e o "Salvar e publicar" continua depois.
 */
import { useState } from 'react';
import { ArrowLeft, ClipboardList } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { LoadingState } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { isAccessError, toApiError } from '@/services/api';

import { useCampos } from '../../hooks/use-campos';
import {
  useCamposElegiveis,
  useFormulario,
  usePublicarFormulario,
  useSalvarFormulario,
} from '../../hooks/use-formularios';
import { useUsuarios } from '../../hooks/use-usuarios';
import { errosDoFormulario, situacaoDoFormulario } from '../../lib/formularios';
import { EditorFormulario } from './editor-formulario';
import { TRILHA } from './trilha';

const STATUS_NAO_ENCONTRADO = 404;

function Carregando() {
  return (
    <div aria-busy="true" className="@container">
      <LoadingState somenteLeitor label="Carregando formulário…" />
      <div className="grid items-start gap-6 @3xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="grid gap-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
        <Skeleton className="h-112 rounded-xl" />
      </div>
    </div>
  );
}

/** Sem o editor (carregando ou com erro), o cabeçalho já ocupa o lugar do dele. */
function SemEditor({ titulo = 'Formulário', descricao, children }) {
  return (
    <>
      <PageHeader description={descricao} title={titulo} trail={TRILHA} />
      {children}
    </>
  );
}

/**
 * Carrega o formulário e grava. As mutações moram aqui, e não no editor: salvar
 * remonta o editor com a resposta, e o "Salvar e publicar" continua depois.
 *
 * @param {{ id: string, onVoltar: () => void, onAviso: (texto: string | null) => void }} props
 */
export function FormularioAberto({ id, onVoltar, onAviso }) {
  const formularioQuery = useFormulario(id);
  const elegiveisQuery = useCamposElegiveis();
  // O schema: os alertas (FM5) usam o tipo e as opções do campo.
  const camposQuery = useCampos();
  const { nomePorId } = useUsuarios();
  const salvar = useSalvarFormulario(id);
  const publicar = usePublicarFormulario(id);
  const [falha, setFalha] = useState(null);

  const [esperou] = useState(
    formularioQuery.isPending || elegiveisQuery.isPending || camposQuery.isPending,
  );

  /**
   * @param {{
   *   corpo: object | null,
   *   rascunho: import('../../lib/formularios').RascunhoNoForm,
   *   publicarDepois: boolean,
   * }} pedido `corpo: null` = nada a salvar antes
   */
  async function gravar({ corpo, rascunho, publicarDepois }) {
    setFalha(null);
    onAviso(null);

    try {
      if (corpo) {
        await salvar.mutateAsync(corpo);
      }

      if (publicarDepois) {
        const versao = await publicar.mutateAsync();

        onAviso(`Versão ${versao.versao} publicada.`);
      } else {
        onAviso('Formulário salvo.');
      }
    } catch (error) {
      setFalha({
        error,
        publicando: publicarDepois,
        erros: errosDoFormulario(toApiError(error).fields, rascunho),
      });
    }
  }

  const erro = formularioQuery.error ?? elegiveisQuery.error ?? camposQuery.error;

  if (isAccessError(erro)) {
    return (
      <SemEditor>
        <AcessoIndisponivel error={erro} />
      </SemEditor>
    );
  }

  if (formularioQuery.error?.status === STATUS_NAO_ENCONTRADO) {
    return (
      <SemEditor>
        <EmptyState
          description="Ele pode ter sido apagado, ou o link está errado."
          icon={ClipboardList}
          title="Formulário não encontrado"
        >
          <Button onClick={onVoltar} type="button" variant="outline">
            <ArrowLeft aria-hidden="true" />
            Voltar aos formulários
          </Button>
        </EmptyState>
      </SemEditor>
    );
  }

  if (erro) {
    return (
      <SemEditor>
        <ApiErrorAlert error={erro} id="config-formulario-carregar-erro" />
      </SemEditor>
    );
  }

  if (formularioQuery.isPending || elegiveisQuery.isPending || camposQuery.isPending) {
    return (
      <SemEditor
        descricao={
          formularioQuery.data ? situacaoDoFormulario(formularioQuery.data) : 'Carregando…'
        }
        titulo={formularioQuery.data?.nome}
      >
        <Carregando />
      </SemEditor>
    );
  }

  // A classe fica por fora: o editor remonta a cada gravação.
  return (
    <div className={esperou ? 'flow-aparece' : undefined}>
      <EditorFormulario
        campos={camposQuery.data}
        detalhe={formularioQuery.data}
        elegiveis={elegiveisQuery.data}
        falha={falha}
        // Salvar devolve o detalhe novo: o editor recomeça dele.
        key={formularioQuery.data.atualizadoEm}
        nomePorId={nomePorId}
        ocupado={salvar.isPending || publicar.isPending}
        onGravar={gravar}
        onMudou={() => setFalha(null)}
        onVoltar={onVoltar}
      />
    </div>
  );
}
