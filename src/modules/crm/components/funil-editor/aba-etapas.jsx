/**
 * @file Aba Etapas do editor de funil: uma etapa por linha, na ordem do funil. Arrastar reordena, o
 * nome renomeia em linha, o lápis abre a edição logo abaixo e o menu insere ou desativa. Ganho e
 * perdido ficam no fim, sem arrastar nem desativar.
 *
 * Cada ação salva na hora (como Listas e o resto do app). A exceção é a edição aberta pelo lápis: o
 * que foi digitado e não salvo é rascunho, e fechá-la, abrir outra ou sair pede confirmação.
 */
import { useState } from 'react';
import { Plus } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { ListaQueAbre } from '@/components/motion/lista-que-abre';
import { Surge } from '@/components/motion/surge';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { temFeature } from '@/lib/acesso';
import { cn } from '@/lib/utils';
import { getFieldError, toApiError } from '@/services/api';

import { CRM_FEATURES, ERRO_SALVAR_ORDEM, TIPOS_LISTA } from '../../constants';
import { useAtualizarOpcao } from '../../hooks/use-listas';
import { useReordenarStatus } from '../../hooks/use-pipelines';
import { useRascunhoConfig } from '../../hooks/use-rascunho-config';
import { funilSemEntrada } from '../../lib/entrada-do-quadro';
import {
  acaoAoDesativar,
  corpoDoRenomear,
  ordemAposMover,
  podeDesativarEtapa,
  separarZonas,
} from '../../lib/etapas-funil';
import { ExcluirOpcaoDialog } from '../config-listas/excluir-opcao-dialog';
import { ItemDaOrdem } from '../ordenavel/itens-da-ordem';
import { ListaOrdenavel } from '../ordenavel/lista-ordenavel';
import { useLinhaOrdenavel } from '../ordenavel/use-linha-ordenavel';
import { EntradaDoFunil } from './entrada-do-funil';
import { EtapaEmUsoDialog } from './etapa-em-uso-dialog';
import { EtapaPainel } from './etapa-painel';
import { LinhaEtapa } from './linha-etapa';
import { LinkDeConfiguracao } from './link-de-configuracao';
import { NovaEtapaDialog } from './nova-etapa-dialog';

/** Etapa aberta: arrasta pelo puxador. */
function ItemMovel({ etapa, indice, ocupado, podeEditar, acoes, ...props }) {
  const { linha, puxador } = useLinhaOrdenavel(etapa.id, ocupado || !podeEditar);

  return (
    <ItemDaOrdem className="group/item" id={etapa.id} linha={linha}>
      <div className={cn('border-b border-border group-last/item:border-b-0', linha.className)}>
        <LinhaEtapa
          {...acoes}
          {...props}
          etapa={etapa}
          ocupado={ocupado}
          onInserir={() => acoes.onInserir(indice)}
          podeEditar={podeEditar}
          posicao={indice + 1}
          puxador={puxador}
        />
      </div>
    </ItemDaOrdem>
  );
}

/**
 * @param {{
 *   pipeline: import('../../api/pipelines.api').Pipeline,
 *   podeEditar: boolean,
 * }} props
 */
export function AbaEtapas({ pipeline: funilCompleto, podeEditar }) {
  const { user } = useAuth();
  const { confirmarDescarte } = useRascunhoConfig();
  // A Entrada (S2-016) fica à parte, fixa no início: aqui só as etapas comuns.
  const pipeline = funilSemEntrada(funilCompleto);
  const comDias = temFeature(user, CRM_FEATURES.INATIVIDADE);
  const reordenar = useReordenarStatus(pipeline.id);
  const atualizar = useAtualizarOpcao(pipeline.id);
  const [depoisDe, setDepoisDe] = useState(undefined);
  const [editandoId, setEditandoId] = useState(null);
  // Reabrir durante a saída do painel não pode reaproveitar o rascunho dele.
  const [abertura, setAbertura] = useState(0);
  const [emUsoId, setEmUsoId] = useState(null);
  const [aExcluir, setAExcluir] = useState(null);
  const [aviso, setAviso] = useState(null);
  const { moveis, finais } = separarZonas(pipeline.status);
  const ocupado = reordenar.isPending || atualizar.isPending;

  function limpar() {
    setAviso(null);
    reordenar.reset();
    atualizar.reset();
  }

  function gravar(etapa, parcial, mensagem) {
    limpar();

    atualizar.mutate(
      { tipo: TIPOS_LISTA.STATUS, id: etapa.id, parcial },
      { onSuccess: () => setAviso(mensagem) },
    );
  }

  const acoes = {
    onRenomear: (etapa, texto) => {
      const parcial = corpoDoRenomear(texto, etapa);

      if (!parcial) {
        return;
      }

      const renomear = () => gravar(etapa, parcial, `Etapa renomeada para "${parcial.label}".`);

      // O nome novo remonta a edição aberta desta etapa: o digitado nela se perderia.
      if (etapa.id === editandoId) {
        confirmarDescarte(() => {
          setEditandoId(null);
          renomear();
        });
      } else {
        renomear();
      }
    },
    onEditar: (etapa) =>
      confirmarDescarte(() => {
        limpar();

        if (etapa.id === editandoId) {
          setEditandoId(null);

          return;
        }

        setEditandoId(etapa.id);
        setAbertura((atual) => atual + 1);
      }),
    onAlternarAtivo: (etapa) => {
      if (!etapa.ativo) {
        gravar(etapa, { ativo: true }, `Etapa "${etapa.label}" reativada.`);
      } else if (acaoAoDesativar(etapa) === 'mover') {
        limpar();
        setEmUsoId(etapa.id);
      } else {
        gravar(etapa, { ativo: false }, `Etapa "${etapa.label}" desativada.`);
      }
    },
    onInserir: (indice) => {
      limpar();
      setDepoisDe(indice);
    },
  };

  function mover(de, para) {
    const ids = ordemAposMover(pipeline.status, de, para);

    if (ids) {
      limpar();
      reordenar.mutate(ids, { onSuccess: () => setAviso('Ordem salva.') });
    }
  }

  const painelDe = (etapa) => (
    <EtapaPainel
      comDias={comDias}
      etapa={etapa}
      key={`${abertura}-${etapa.id}-${etapa.label}-${etapa.color}-${etapa.probabilidadePadrao}-${etapa.staleDays}`}
      onExcluir={
        podeDesativarEtapa(etapa) && etapa.usos === 0
          ? () => {
              limpar();
              setAExcluir(etapa);
            }
          : undefined
      }
      onFechar={() => confirmarDescarte(() => setEditandoId(null))}
      onSalva={(salva) => {
        // Enquanto salvava, a pessoa pode ter aberto a edição de outra etapa.
        setEditandoId((atual) => (atual === salva.id ? null : atual));
        setAviso(`Etapa "${salva.label}" atualizada.`);
      }}
      pipelineId={pipeline.id}
    />
  );
  const erroAtualizar = atualizar.error;
  const mensagemCampo =
    erroAtualizar && (getFieldError(erroAtualizar, 'label') ?? toApiError(erroAtualizar).message);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs text-muted-foreground">
        {podeEditar
          ? 'Cada alteração é salva na hora. Arraste pelo puxador para reordenar; Ganho e Perdido ficam sempre no fim.'
          : 'Etapas na ordem do funil, somente leitura.'}
      </p>

      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />
      <Surge visivel={Boolean(reordenar.error)}>
        <ApiErrorAlert
          error={reordenar.error}
          id="funil-editor-ordem-erro"
          title={ERRO_SALVAR_ORDEM}
        />
      </Surge>
      <Surge visivel={Boolean(erroAtualizar)}>
        <FieldError className="text-sm" message={mensagemCampo} />
      </Surge>

      <EntradaDoFunil pipeline={funilCompleto} podeEditar={podeEditar} />

      <section className="grid gap-2" aria-label="Etapas abertas">
        <div className="flex min-h-8 items-center justify-between gap-3">
          <h3 className="meta-label text-muted-foreground">Etapas</h3>
          {podeEditar && (
            <Button
              data-tour="funil-editor-inserir"
              disabled={ocupado}
              onClick={() => acoes.onInserir(moveis.length - 1)}
              size="sm"
              type="button"
              variant="outline"
            >
              <Plus aria-hidden="true" />
              Adicionar etapa
            </Button>
          )}
        </div>
        <ListaOrdenavel
          ids={moveis.map((etapa) => etapa.id)}
          onMover={mover}
          rotuloDe={(id) => pipeline.status.find((etapa) => etapa.id === id)?.label ?? ''}
        >
          <ListaQueAbre
            aria-busy={ocupado}
            aria-label={`Etapas de ${pipeline.nome}`}
            className="rounded-xl border border-border bg-card"
            data-tour="funil-editor-etapas"
            ordem={moveis.map((etapa) => etapa.id)}
          >
            {moveis.map((etapa, indice) => (
              <ItemMovel
                acoes={acoes}
                editando={etapa.id === editandoId}
                etapa={etapa}
                indice={indice}
                key={etapa.id}
                ocupado={ocupado}
                painel={painelDe(etapa)}
                podeEditar={podeEditar}
              />
            ))}
          </ListaQueAbre>
        </ListaOrdenavel>
      </section>

      <section className="grid gap-2" aria-label="Etapas finais" data-tour="funil-editor-finais">
        <h3 className="meta-label text-muted-foreground">Fim do funil (fixas)</h3>
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {finais.map((etapa) => (
            <li key={etapa.id}>
              <LinhaEtapa
                {...acoes}
                editando={etapa.id === editandoId}
                etapa={etapa}
                ocupado={ocupado}
                onInserir={undefined}
                painel={painelDe(etapa)}
                podeEditar={podeEditar}
              />
            </li>
          ))}
        </ul>
      </section>

      <p className="text-sm text-muted-foreground">
        Os campos obrigatórios para mover um negócio seguem as regras por categoria de etapa. Veja e
        ajuste em{' '}
        <LinkDeConfiguracao feature={CRM_FEATURES.REGRAS} secao="regras">
          Configurações → Regras de campo
        </LinkDeConfiguracao>
        .
      </p>

      <NovaEtapaDialog
        comDias={comDias}
        depoisDe={depoisDe}
        onCriada={(nome) => setAviso(`Etapa "${nome}" criada.`)}
        onOpenChange={(aberto) => !aberto && setDepoisDe(undefined)}
        pipeline={pipeline}
      />
      <ExcluirOpcaoDialog
        onExcluida={(nome) => {
          setEditandoId(null);
          setAviso(`Etapa "${nome}" excluída.`);
        }}
        onOpenChange={(aberto) => !aberto && setAExcluir(null)}
        opcao={aExcluir}
        pipelineId={pipeline.id}
        tipo={TIPOS_LISTA.STATUS}
      />
      <EtapaEmUsoDialog
        etapaId={emUsoId}
        onDesativada={(nome) => setAviso(`Etapa "${nome}" desativada.`)}
        onOpenChange={(aberto) => !aberto && setEmUsoId(null)}
        pipeline={pipeline}
      />
    </div>
  );
}
