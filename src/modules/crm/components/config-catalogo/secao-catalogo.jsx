/**
 * @file Configurações › Catálogo, para quem não tem o catálogo do atendimento (quem tem é levado
 * para lá): produtos e serviços com preço, de onde o Assistente tira o que pode dizer sobre
 * valores. Todos leem; alterar, só gestão.
 */
import { useState } from 'react';
import { Plus } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { cn } from '@/lib/utils';
import { isAccessError } from '@/services/api';

import { MENSAGEM_SOMENTE_ADMIN, PAPEIS_GESTAO } from '../../constants';
import { useCatalogo } from '../../hooks/use-catalogo';
import { ExcluirItemDialog } from './excluir-item-dialog';
import { ItemDialog } from './item-dialog';
import { TabelaCatalogo } from './tabela-catalogo';

const LINHAS_SKELETON = 5;

function Carregando() {
  return (
    <div className="grid gap-2" aria-busy="true">
      <LoadingState somenteLeitor label="Carregando catálogo…" />
      {Array.from({ length: LINHAS_SKELETON }, (_, indice) => (
        <Skeleton className="h-11" key={indice} />
      ))}
    </div>
  );
}

/**
 * Configurações › Catálogo. `emEdicao`: `undefined` = fechado, `null` = criando, objeto =
 * editando.
 */
export function SecaoCatalogo() {
  const { user } = useAuth();
  const podeEditar = podeVer({ roles: PAPEIS_GESTAO }, user);
  const catalogoQuery = useCatalogo();
  const [emEdicao, setEmEdicao] = useState(undefined);
  const [aExcluir, setAExcluir] = useState(null);
  const [aviso, setAviso] = useState(null);
  // Só o que chegou depois do esqueleto esmaece: com o cache, a troca de seção já anima.
  const [esperou] = useState(catalogoQuery.isPending);

  if (isAccessError(catalogoQuery.error)) {
    return <AcessoIndisponivel error={catalogoQuery.error} />;
  }

  if (catalogoQuery.error) {
    return <ApiErrorAlert error={catalogoQuery.error} id="config-catalogo-carregar-erro" />;
  }

  if (catalogoQuery.isPending) {
    return <Carregando />;
  }

  const { itens, truncado } = catalogoQuery.data;

  function abrir(acao) {
    setAviso(null);
    acao();
  }

  const botaoNovo = podeEditar ? (
    <Button onClick={() => abrir(() => setEmEdicao(null))}>
      <Plus aria-hidden="true" />
      Novo item
    </Button>
  ) : null;

  return (
    <div className={cn('grid gap-4', esperou && 'flow-aparece')}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-2xl space-y-1 text-sm text-muted-foreground">
          <p>
            Produtos e serviços que a empresa vende. O Assistente só fala de preço do que está aqui
            e ativo.
          </p>
          {!podeEditar && <p>{MENSAGEM_SOMENTE_ADMIN}</p>}
        </div>
        {itens.length > 0 && botaoNovo}
      </div>

      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />

      {truncado && (
        <p className="text-xs text-muted-foreground" role="status">
          O catálogo tem mais itens do que o exibido. Use a busca da API ou desative os que não usa.
        </p>
      )}

      <TabelaCatalogo
        acaoVazio={botaoNovo}
        itens={itens}
        onEditar={(item) => abrir(() => setEmEdicao(item))}
        onExcluir={(item) => abrir(() => setAExcluir(item))}
        onSalvo={setAviso}
        podeEditar={podeEditar}
      />

      <ItemDialog
        item={emEdicao}
        onOpenChange={(aberto) => !aberto && setEmEdicao(undefined)}
        onSalvo={(salvo) =>
          salvo &&
          setAviso(emEdicao ? `Item "${salvo.nome}" atualizado.` : `Item "${salvo.nome}" criado.`)
        }
        open={emEdicao !== undefined}
      />
      <ExcluirItemDialog
        item={aExcluir}
        onExcluido={(nome) => setAviso(`Item "${nome}" excluído.`)}
        onOpenChange={(aberto) => !aberto && setAExcluir(null)}
      />
    </div>
  );
}
