/**
 * @file Os botões "Ganhou" e "Perdeu" de um negócio fora do quadro (S2-014), para o painel do
 * negócio: Ganhou é 1 clique; Perdeu abre a lista de motivos (motivo + confirmar, 3 cliques no
 * total). Usam o mesmo mover do quadro, na etapa final que as faixas usam (a primeira ativa).
 */
import { useState } from 'react';
import { Check, X } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Button } from '@/components/ui/button';
import { toApiError } from '@/services/api';

import { useCampos } from '../../hooks/use-campos';
import { useColunasDoQuadro, useMoverCard } from '../../hooks/use-quadro';
import { avisoDaFaixa, etapasFinais, FAIXAS, pedeListaDeMotivos } from '../../lib/ganhou-perdeu';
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
  const colunasQuery = useColunasDoQuadro(quadroRef);
  const camposQuery = useCampos();
  const mover = useMoverCard(quadroRef, null);
  const [perdendo, setPerdendo] = useState(false);
  const [pendencia, setPendencia] = useState(null);
  const [erro, setErro] = useState(null);

  const colunas = colunasQuery.data ?? [];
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

  /** @param {string} tipo @param {import('../../api/quadro.api').ColunaQuadro} destino */
  async function fechar(tipo, destino, extras) {
    setErro(null);

    try {
      concluir(
        tipo,
        destino,
        await mover.mutateAsync({ card, de: negocio.colunaRef, para: destino.ref, ...extras }),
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

  const ocupado = mover.isPending;

  return (
    <div className={className}>
      <div className="flex flex-wrap gap-2" data-testid="botoes-ganhou-perdeu">
        {ganho && negocio.colunaRef !== ganho.ref && (
          <Button disabled={ocupado} onClick={aoGanhar} type="button" variant="outline">
            <Check aria-hidden="true" />
            Ganhou
          </Button>
        )}
        {perdido && negocio.colunaRef !== perdido.ref && (
          <Button disabled={ocupado} onClick={aoPerder} type="button" variant="outline">
            <X aria-hidden="true" />
            Perdeu
          </Button>
        )}
      </div>

      <ApiErrorAlert error={erro} id="botoes-ganhou-perdeu-erro" title="Não foi possível mover" />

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
          mover.mutateAsync({ card: alvo, de, para: destino.ref, ...extras })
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
