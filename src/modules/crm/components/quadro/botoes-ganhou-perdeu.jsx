/**
 * @file Os botões "Ganhou" e "Perdeu" de um negócio fora do quadro (S2-014), para o painel do
 * negócio: Ganhou é 1 clique; Perdeu abre a lista de motivos (motivo + confirmar, 3 cliques no
 * total). Usam o mesmo mover do quadro, na etapa final que as faixas usam (a primeira ativa).
 * Sem o módulo Kanban, as rotas do quadro respondem 403: aí as etapas vêm do funil e o negócio
 * muda por `PATCH /crm/oportunidades/:id/status`.
 */
import { useState } from 'react';
import { Check, X } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Surge } from '@/components/motion/surge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { cn } from '@/lib/utils';
import { toApiError } from '@/services/api';

import { useCampos } from '../../hooks/use-campos';
import { useMudarStatusDaOportunidade } from '../../hooks/use-oportunidades';
import { usePipelines } from '../../hooks/use-pipelines';
import { useColunasDoQuadro, useMoverCard } from '../../hooks/use-quadro';
import {
  avisoDaFaixa,
  colunasDoFunil,
  etapasFinais,
  FAIXAS,
  pedeListaDeMotivos,
} from '../../lib/ganhou-perdeu';
import { campoDoMotivo } from '../../lib/oportunidades';
import { CODIGO_CAMPOS_OBRIGATORIOS } from '../../lib/quadro';
import { avisoDoMovimento } from '../../lib/quadro-consulta';
import { CamposObrigatoriosDialog } from './campos-obrigatorios-dialog';
import { PerdeuDialog } from './perdeu-dialog';

/**
 * @param {{
 *   quadroRef: string,
 *   negocio: {
 *     entidadeId: string,
 *     leadId: string,
 *     titulo: string,
 *     atualizadoEm: string,
 *     colunaRef: string,
 *     valor?: number | null,
 *   },
 *   onConcluido?: (aviso: string) => void,
 *   className?: string,
 * }} props `quadroRef`: o funil do negócio; `negocio.colunaRef`: a etapa em que ele está agora;
 *   `onConcluido` recebe o aviso do que aconteceu
 */
export function BotoesGanhouPerdeu({ quadroRef, negocio, onConcluido, className }) {
  const { user } = useAuth();
  const temKanban = podeVer({ moduleKey: 'kanban_universal' }, user);
  const colunasQuery = useColunasDoQuadro(quadroRef, temKanban);
  const pipelinesQuery = usePipelines();
  const camposQuery = useCampos();
  const moverNoQuadro = useMoverCard(quadroRef, null);
  const mudarStatus = useMudarStatusDaOportunidade(negocio.leadId);
  const [perdendo, setPerdendo] = useState(false);
  const [pendencia, setPendencia] = useState(null);
  const [erro, setErro] = useState(null);

  const colunas = temKanban
    ? (colunasQuery.data ?? [])
    : colunasDoFunil(pipelinesQuery.data?.find((item) => item.id === quadroRef));
  const campos = camposQuery.data ?? [];
  const { ganho, perdido } = etapasFinais(colunas);
  const campoMotivo = campoDoMotivo(campos);
  const card = {
    entidadeId: negocio.entidadeId,
    leadId: negocio.leadId,
    titulo: negocio.titulo,
    atualizadoEm: negocio.atualizadoEm,
    valor: negocio.valor,
  };

  function concluir(tipo, destino, resposta) {
    onConcluido?.(avisoDoMovimento(resposta) ?? avisoDaFaixa(tipo, negocio.titulo, destino.nome));
  }

  function mover({ card: alvo, de, para, versao, campos: extras }) {
    return temKanban
      ? moverNoQuadro.mutateAsync({ card: alvo, de, para, versao, campos: extras })
      : mudarStatus.mutateAsync({
          id: alvo.entidadeId,
          corpo: { status: para, expectedUpdatedAt: versao ?? alvo.atualizadoEm, ...extras },
        });
  }

  /** @param {string} tipo @param {import('../../api/quadro.api').ColunaQuadro} destino */
  async function fechar(tipo, destino, extras) {
    setErro(null);

    try {
      concluir(
        tipo,
        destino,
        await mover({ card, de: negocio.colunaRef, para: destino.ref, ...extras }),
      );
    } catch (error) {
      const falha = toApiError(error);

      if (falha.code === CODIGO_CAMPOS_OBRIGATORIOS) {
        setPerdendo(false);
        setPendencia({ card, de: negocio.colunaRef, destino, erro: falha });

        return;
      }

      throw falha;
    }
  }

  async function aoPerder() {
    if (!perdido) {
      return;
    }

    if (!pedeListaDeMotivos(campoMotivo)) {
      try {
        await fechar(FAIXAS.PERDEU, perdido);
      } catch (falha) {
        setErro(falha);
      }

      return;
    }

    setPerdendo(true);
  }

  async function aoGanhar() {
    if (!ganho) {
      return;
    }

    try {
      await fechar(FAIXAS.GANHOU, ganho);
    } catch (falha) {
      setErro(falha);
    }
  }

  if (!ganho && !perdido) {
    return null;
  }

  const ocupado = moverNoQuadro.isPending || mudarStatus.isPending;

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex flex-wrap gap-2 sm:gap-1.5" data-testid="botoes-ganhou-perdeu">
        {ganho && negocio.colunaRef !== ganho.ref && (
          <Button
            disabled={ocupado}
            className="flex-1 border-success/40 text-success hover:border-success/60 hover:bg-success/10 hover:text-success sm:flex-none"
            onClick={aoGanhar}
            type="button"
            variant="outline"
          >
            <Check aria-hidden="true" />
            Ganhou
          </Button>
        )}
        {perdido && negocio.colunaRef !== perdido.ref && (
          <Button
            disabled={ocupado}
            className="flex-1 border-destructive/40 text-destructive hover:border-destructive/60 hover:bg-destructive/10 hover:text-destructive sm:flex-none"
            onClick={aoPerder}
            type="button"
            variant="outline"
          >
            <X aria-hidden="true" />
            Perdeu
          </Button>
        )}
      </div>

      <Surge gap={2} visivel={Boolean(erro)}>
        <ApiErrorAlert error={erro} id="botoes-ganhou-perdeu-erro" title="Não foi possível mover" />
      </Surge>

      {perdido && (
        <PerdeuDialog
          aberto={perdendo}
          campoMotivo={campoMotivo}
          etapa={perdido.nome}
          onConfirmar={(motivo) =>
            fechar(FAIXAS.PERDEU, perdido, { campos: { motivoPerda: motivo } }).then(() =>
              setPerdendo(false),
            )
          }
          onFechar={() => setPerdendo(false)}
          titulo={negocio.titulo}
        />
      )}
      <CamposObrigatoriosDialog
        campos={campos}
        onFechar={() => setPendencia(null)}
        onMover={({ card: alvo, de, destino }, extras) =>
          mover({ card: alvo, de, para: destino.ref, ...extras })
        }
        onRecusado={(falha) => setPendencia((atual) => atual && { ...atual, erro: falha })}
        onSalvo={(aviso) => {
          setPendencia(null);
          onConcluido?.(aviso);
        }}
        pendencia={pendencia}
      />
    </div>
  );
}
