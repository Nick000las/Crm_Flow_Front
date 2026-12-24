/**
 * @file Cabeçalho de Negócios, igual nas duas visões: seletor de funil, lápis do editor de funil
 * (só gestão), alternância Quadro | Lista, Atualizar e "Novo negócio". O editor mora aqui para
 * abrir sobre o quadro ou sobre a lista, pela mesma URL (`?editar=funil`).
 */
import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, RefreshCw } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

import { PageTrail } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/native-select';
import { useEsperou } from '@/hooks/use-esperou';
import { useAuth } from '@/hooks/useAuth';

import { CATEGORIAS_STATUS } from '../../constants';
import { useCampos } from '../../hooks/use-campos';
import { useEditorDeFunil } from '../../hooks/use-editor-de-funil';
import { rotaDaCopiaNoQuadro } from '../../lib/duplicar-funil';
import { ehColunaDeEntrada } from '../../lib/entrada-do-quadro';
import { podeGerirFunil } from '../../lib/funil-editor';
import { paramsAoTrocarDeFunil } from '../../lib/negocios-url';
import { podeMudarStatus } from '../../lib/oportunidades';
import { pipelinesAtivos } from '../../lib/pipelines';
import { temQuadroComercial } from '../../lib/quadro';
import { crmKeys } from '../../query-keys';
import { ROTAS_CRM } from '../../rotas';
import { BotaoIcone } from '../botao-icone';
import { FunilEditor } from '../funil-editor/funil-editor';
import { NovoCardDialog } from '../quadro/novo-card-dialog';
import { RascunhoConfigProvider } from '../rascunho-config-provider';
import { AlternanciaVisao } from './alternancia-visao';

const ID_EDITAR_FUNIL = 'quadro-editar-funil';

/**
 * @param {{
 *   funilId: string,
 *   pipeline: import('../../lib/pipelines').Pipeline | undefined,
 *   pipelines: import('../../lib/pipelines').Pipeline[],
 *   visao: string,
 * }} props `pipeline`: o funil escolhido, `undefined` enquanto a lista de funis não o traz
 */
export function CabecalhoNegocios({ funilId, pipeline, pipelines, visao }) {
  const { user } = useAuth();
  const { search } = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const editor = useEditorDeFunil();
  const gestao = podeGerirFunil(user);
  const opcoes = useMemo(() => pipelinesAtivos(pipelines), [pipelines]);
  const campos = useCampos().data;
  const [criandoEm, setCriandoEm] = useState(null);
  const [aviso, setAviso] = useState(null);
  // O negócio novo entra na primeira etapa de trabalho (a de Entrada é da triagem).
  const primeiraEtapa = (pipeline?.status ?? []).find(
    (etapa) =>
      etapa.ativo &&
      etapa.category === CATEGORIAS_STATUS.ABERTO &&
      !ehColunaDeEntrada(pipeline, etapa.key),
  );
  // Salvar usa as rotas do quadro: sem elas, o botão só levaria a um erro.
  const podeCriar =
    temQuadroComercial(user) &&
    Boolean(primeiraEtapa) &&
    Boolean(campos) &&
    podeMudarStatus(campos);
  // O botão só esmaece quando chega depois; já pronto, vale a entrada da tela.
  const esperouCriar = useEsperou(!podeCriar);

  function atualizar() {
    queryClient.invalidateQueries({ queryKey: crmKeys.quadro(funilId) });
    queryClient.invalidateQueries({ queryKey: crmKeys.negociosTodos() });
  }

  return (
    <>
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <PageTrail items={[{ label: 'CRM', to: ROTAS_CRM.LISTA }]} current="Negócios" />
          <div className="flex min-w-0 items-center gap-1">
            {opcoes.length > 1 ? (
              <h1 className="min-w-0">
                <NativeSelect
                  aria-label="Selecionar funil"
                  wrapperClassName="w-fit max-w-80 flex-none"
                  className="-ml-1.5 h-10 w-auto cursor-pointer border-transparent bg-transparent pl-1.5 text-xl font-semibold tracking-tight text-foreground shadow-none sm:text-2xl hover:enabled:border-transparent hover:bg-muted/60 dark:bg-transparent dark:hover:bg-muted/60 md:text-2xl"
                  onChange={(event) => {
                    if (event.target.value && event.target.value !== funilId) {
                      navigate({
                        pathname: ROTAS_CRM.NEGOCIOS,
                        search: `?${paramsAoTrocarDeFunil(new URLSearchParams(search), event.target.value)}`,
                      });
                    }
                  }}
                  value={funilId}
                >
                  {opcoes.map((item) => (
                    <option key={item.valor} value={item.valor}>
                      {item.rotulo}
                    </option>
                  ))}
                </NativeSelect>
              </h1>
            ) : (
              <h1 className="wrap-anywhere text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                {pipeline?.nome ?? 'Funil'}
              </h1>
            )}
            {gestao && pipeline && (
              <BotaoIcone
                icone={Pencil}
                id={ID_EDITAR_FUNIL}
                onClick={editor.abrir}
                rotulo="Editar funil"
              />
            )}
          </div>
        </div>
        <div data-tour="crm-pipeline-actions" className="flex flex-wrap items-center gap-2">
          <AlternanciaVisao search={search} visao={visao} />
          <BotaoIcone icone={RefreshCw} onClick={atualizar} rotulo="Atualizar" />
          {podeCriar && (
            <Button
              className={esperouCriar ? 'flow-aparece' : undefined}
              onClick={() => setCriandoEm({ ref: primeiraEtapa.key, nome: primeiraEtapa.label })}
              type="button"
            >
              <Plus aria-hidden="true" />
              Novo negócio
            </Button>
          )}
        </div>
      </header>

      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />

      {/* Sempre montado: fora dele, a janela sumiria sem a saída. */}
      <NovoCardDialog
        campos={campos}
        coluna={criandoEm}
        onFechar={() => setCriandoEm(null)}
        onSalvo={setAviso}
        quadroRef={funilId}
      />

      {gestao && (
        <RascunhoConfigProvider>
          <FunilEditor
            focoAoFechar={ID_EDITAR_FUNIL}
            onClose={editor.fechar}
            onDuplicado={(copia) => navigate(rotaDaCopiaNoQuadro(copia.id))}
            open={editor.aberto}
            pipelineId={funilId}
            podeEditar
          />
        </RascunhoConfigProvider>
      )}
    </>
  );
}
