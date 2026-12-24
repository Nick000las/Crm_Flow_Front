/**
 * @file Configurações › Campos: em que telas cada campo aparece, obrigatoriedade, nome e ordem
 * — sistema e personalizados numa lista só, na ordem do form. Criar/editar/excluir
 * personalizado reaproveita os dialogs da Camada 3.
 */
import { useState } from 'react';
import { Plus, RotateCcw } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { TableSkeleton } from '@/components/loading-skeletons';
import { Surge } from '@/components/motion/surge';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { isAccessError } from '@/services/api';

import { CAMADA, ERRO_SALVAR_ORDEM } from '../../constants';
import { useCamposConfigurados, useReordenarCampos } from '../../hooks/use-configuracoes-campos';
import { proximaOrdem } from '../../lib/campos-config';
import { MODELO_CAMPOS } from '../../lib/modelos-de-tabela';
import { DefinicaoDialog } from '../definicao-dialog';
import { ExcluirDefinicaoDialog } from '../excluir-definicao-dialog';
import { ListaCampos } from './lista-campos';
import { RenomearCampoDialog } from './renomear-campo-dialog';
import { RestaurarOrdemDialog } from './restaurar-ordem-dialog';

const LINHAS_SKELETON = 8;
const SEM_CAMPOS = [];

/**
 * Configurações › Campos: em que telas cada campo aparece, obrigatoriedade,
 * nome e ordem — sistema e personalizados numa lista só, na ordem do form.
 * Criar/editar/excluir personalizado reaproveita os dialogs da Camada 3.
 */
export function SecaoCampos() {
  const camposQuery = useCamposConfigurados();
  const reordenar = useReordenarCampos();
  // `undefined` = fechado; `null` = criando; objeto = editando.
  const [personalizadoEmEdicao, setPersonalizadoEmEdicao] = useState(undefined);
  const [aRenomear, setARenomear] = useState(null);
  const [aExcluir, setAExcluir] = useState(null);
  const [restaurando, setRestaurando] = useState(false);
  const [aviso, setAviso] = useState(null);
  // Só o que chegou depois do esqueleto esmaece: com o cache, a troca de seção já anima.
  const [esperou] = useState(camposQuery.isPending);

  if (isAccessError(camposQuery.error)) {
    return <AcessoIndisponivel error={camposQuery.error} />;
  }

  if (camposQuery.error) {
    return <ApiErrorAlert error={camposQuery.error} id="config-campos-carregar-erro" />;
  }

  const carregando = camposQuery.isPending;
  const campos = camposQuery.data ?? SEM_CAMPOS;

  function abrir(acao) {
    setAviso(null);
    reordenar.reset();
    acao();
  }

  function editar(campo) {
    abrir(() =>
      campo.camada === CAMADA.CAMADA_3 ? setPersonalizadoEmEdicao(campo) : setARenomear(campo),
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted-foreground">
          Defina visibilidade, obrigatoriedade e ordem dos campos. Alterações salvam na hora.
        </p>
        <div className="flex gap-2">
          <Button
            disabled={carregando}
            onClick={() => abrir(() => setRestaurando(true))}
            variant="outline"
          >
            <RotateCcw aria-hidden="true" />
            Voltar ao padrão
          </Button>
          <Button disabled={carregando} onClick={() => abrir(() => setPersonalizadoEmEdicao(null))}>
            <Plus aria-hidden="true" />
            Novo campo
          </Button>
        </div>
      </div>

      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />
      <Surge gap={4} visivel={Boolean(reordenar.error)}>
        <ApiErrorAlert
          error={reordenar.error}
          id="config-campos-ordem-erro"
          title={ERRO_SALVAR_ORDEM}
        />
      </Surge>

      {carregando ? (
        <TableSkeleton label="Carregando campos…" modelo={MODELO_CAMPOS} rows={LINHAS_SKELETON} />
      ) : (
        <div className={esperou ? 'flow-aparece' : undefined}>
          <ListaCampos
            campos={campos}
            onEditar={editar}
            onExcluir={(campo) => abrir(() => setAExcluir(campo))}
            onReordenar={(ids) =>
              reordenar.mutate(ids, { onSuccess: () => setAviso('Ordem salva.') })
            }
            onSalvo={setAviso}
            ordemOcupada={reordenar.isPending}
          />
        </div>
      )}

      <DefinicaoDialog
        definicao={personalizadoEmEdicao}
        onOpenChange={(aberto) => !aberto && setPersonalizadoEmEdicao(undefined)}
        onSalvo={() => setAviso(personalizadoEmEdicao ? 'Campo atualizado.' : 'Campo criado.')}
        open={personalizadoEmEdicao !== undefined}
        proximaOrdem={proximaOrdem(campos)}
      />
      <RenomearCampoDialog
        campo={aRenomear}
        onOpenChange={(aberto) => !aberto && setARenomear(null)}
        onSalvo={(atualizado) =>
          atualizado && setAviso(`Campo renomeado para "${atualizado.label}".`)
        }
      />
      <ExcluirDefinicaoDialog
        definicao={aExcluir}
        onExcluido={setAviso}
        onOpenChange={(aberto) => !aberto && setAExcluir(null)}
      />
      <RestaurarOrdemDialog
        onOpenChange={setRestaurando}
        onRestaurado={() => setAviso('Ordem padrão restaurada.')}
        open={restaurando}
      />
    </div>
  );
}
