/**
 * @file Aba Etapas do editor de funil: etapas como cartões lado a lado (em coluna em tela estreita),
 * "+" para inserir entre elas, arrastar para reordenar, renomear em linha, painel de edição e
 * desativar/reativar. Ganho e perdido ficam numa zona final fixa, sem arrastar nem desativar.
 *
 * Cada ação salva na hora (como Listas e o resto do app): não há rascunho nesta aba, e fechar o
 * editor não perde nada.
 */
import { useState } from 'react';
import { Plus } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { Presenca } from '@/components/motion/presenca';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { StatusToast } from '@/components/status-toast';
import { useAuth } from '@/hooks/useAuth';
import { temFeature } from '@/lib/acesso';
import { cn } from '@/lib/utils';
import { getFieldError, toApiError } from '@/services/api';

import { CRM_FEATURES, ERRO_SALVAR_ORDEM, TIPOS_LISTA } from '../../constants';
import { useAtualizarOpcao } from '../../hooks/use-listas';
import { useReordenarStatus } from '../../hooks/use-pipelines';
import { funilSemEntrada } from '../../lib/entrada-do-quadro';
import {
  acaoAoDesativar,
  corpoDoRenomear,
  ordemAposMover,
  podeDesativarEtapa,
  separarZonas,
} from '../../lib/etapas-funil';
import { BotaoIcone } from '../botao-icone';
import { ExcluirOpcaoDialog } from '../config-listas/excluir-opcao-dialog';
import { ListaOrdenavel } from '../ordenavel/lista-ordenavel';
import { useChegouDepois } from '../ordenavel/use-chegou-depois';
import { useLinhaOrdenavel } from '../ordenavel/use-linha-ordenavel';
import { CartaoEtapa } from './cartao-etapa';
import { EntradaDoFunil } from './entrada-do-funil';
import { EtapaEmUsoDialog } from './etapa-em-uso-dialog';
import { EtapaPainel } from './etapa-painel';
import { LinkDeConfiguracao } from './link-de-configuracao';
import { NovaEtapaDialog } from './nova-etapa-dialog';

function BotaoInserir({ rotulo, disabled, onClick, ...props }) {
  return (
    <BotaoIcone
      {...props}
      className="mx-1 self-center border border-dashed border-border"
      disabled={disabled}
      icone={Plus}
      onClick={onClick}
      rotulo={rotulo}
    />
  );
}

/** Etapa aberta: arrasta e leva o "+" que insere logo depois dela. */
function ItemMovel({ etapa, indice, ocupado, podeEditar, editando, acoes, nova }) {
  const { linha, puxador } = useLinhaOrdenavel(etapa.id, ocupado || !podeEditar);

  return (
    <li {...linha} className={cn('flex items-stretch', nova && 'flow-aparece', linha.className)}>
      <CartaoEtapa
        {...acoes}
        editando={editando}
        etapa={etapa}
        ocupado={ocupado}
        podeEditar={podeEditar}
        puxador={puxador}
      />
      {podeEditar && (
        <BotaoInserir
          disabled={ocupado}
          onClick={() => acoes.onInserir(indice)}
          rotulo={`Inserir etapa depois de ${etapa.label}`}
        />
      )}
    </li>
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
  const chegouDepois = useChegouDepois(moveis.map((etapa) => etapa.id));
  const ocupado = reordenar.isPending || atualizar.isPending;
  const editando = pipeline.status.find((etapa) => etapa.id === editandoId);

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

      if (parcial) {
        gravar(etapa, parcial, `Etapa renomeada para "${parcial.label}".`);
      }
    },
    onEditar: (etapa) => {
      limpar();
      setEditandoId(etapa.id);
      setAbertura((atual) => atual + 1);
    },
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

  const erroAtualizar = atualizar.error;
  const mensagemCampo =
    erroAtualizar && (getFieldError(erroAtualizar, 'label') ?? toApiError(erroAtualizar).message);

  return (
    <div className="grid gap-4">
      <p className="text-xs text-muted-foreground">
        {podeEditar
          ? 'Cada alteração é salva na hora. Arraste pelo puxador para reordenar; Ganho e Perdido ficam sempre no fim.'
          : 'Etapas na ordem do funil, somente leitura.'}
      </p>

      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />
      <ApiErrorAlert
        error={reordenar.error}
        id="funil-editor-ordem-erro"
        title={ERRO_SALVAR_ORDEM}
      />
      {erroAtualizar && <FieldError className="text-sm" message={mensagemCampo} />}

      <EntradaDoFunil pipeline={funilCompleto} podeEditar={podeEditar} />

      <ListaOrdenavel
        ids={moveis.map((etapa) => etapa.id)}
        layout="grade"
        onMover={mover}
        rotuloDe={(id) => pipeline.status.find((etapa) => etapa.id === id)?.label ?? ''}
      >
        <ul
          aria-busy={ocupado}
          aria-label={`Etapas de ${pipeline.nome}`}
          data-tour="funil-editor-etapas"
          className="flex flex-wrap items-stretch gap-y-3"
        >
          {podeEditar && (
            <li className="flex items-stretch">
              <BotaoInserir
                data-tour="funil-editor-inserir"
                disabled={ocupado}
                onClick={() => acoes.onInserir(-1)}
                rotulo="Inserir etapa no início"
              />
            </li>
          )}
          {moveis.map((etapa, indice) => (
            <ItemMovel
              acoes={acoes}
              editando={etapa.id === editandoId}
              etapa={etapa}
              indice={indice}
              key={etapa.id}
              nova={chegouDepois(etapa.id)}
              ocupado={ocupado}
              podeEditar={podeEditar}
            />
          ))}
        </ul>
      </ListaOrdenavel>

      <section className="grid gap-2" aria-label="Etapas finais" data-tour="funil-editor-finais">
        <h3 className="meta-label text-muted-foreground">Fim do funil (fixas)</h3>
        <ul className="flex flex-wrap gap-3">
          {finais.map((etapa) => (
            <li key={etapa.id}>
              <CartaoEtapa
                {...acoes}
                editando={etapa.id === editandoId}
                etapa={etapa}
                ocupado={ocupado}
                podeEditar={podeEditar}
              />
            </li>
          ))}
        </ul>
      </section>

      <Presenca visivel={Boolean(podeEditar && editando)}>
        {editando && (
          <TrocaDeConteudo chave={editando.id} deslocar={false}>
            <EtapaPainel
              comDias={comDias}
              etapa={editando}
              key={`${abertura}-${editando.id}-${editando.label}-${editando.color}-${editando.probabilidadePadrao}-${editando.staleDays}`}
              onExcluir={
                podeDesativarEtapa(editando) && editando.usos === 0
                  ? () => {
                      limpar();
                      setAExcluir(editando);
                    }
                  : undefined
              }
              onFechar={() => setEditandoId(null)}
              onSalva={(etapa) => {
                setEditandoId(null);
                setAviso(`Etapa "${etapa.label}" atualizada.`);
              }}
              pipelineId={pipeline.id}
            />
          </TrocaDeConteudo>
        )}
      </Presenca>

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
