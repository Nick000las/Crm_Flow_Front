/**
 * @file Automações do funil (S2-F01, S2-F02 e S2-F03; C15 v1 e v2), na aba Automações do editor de
 * funil: um botão "Nova automação" com as opções em linguagem comum, cada automação recolhida numa
 * frase, o limite diário em "Avançado" e as travas em "Regras de segurança". Só o DONO edita; os
 * demais leem o resumo (o back confere de verdade).
 */
import { useRef, useState } from 'react';
import { Plus, Zap } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { BarraSalvarConfig } from '@/components/barra-salvar-config';
import { EmptyState } from '@/components/empty-state';
import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { ListaQueAbre } from '@/components/motion/lista-que-abre';
import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { Surge } from '@/components/motion/surge';
import { StatusToast } from '@/components/status-toast';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';

import { useGatilhosDoFunil } from '../../hooks/use-automacoes';
import { useUsuarios } from '../../hooks/use-usuarios';
import {
  CAMPO_DO_LIMITE,
  etapaInicialDo,
  etapaSugerida,
  gatilhoDeExemplo,
  gatilhoNovo,
  NOVA_SEQUENCIA,
  opcoesDeNovaAutomacao,
  reguaDePosVenda,
  resumoDaRegua,
  resumoDoGatilho,
} from '../../lib/automacoes-do-funil';
import {
  ajudaDoLimite,
  regrasDeSeguranca,
  textoDoExemplo,
  TEXTOS_DAS_AUTOMACOES as T,
} from '../../lib/automacoes-do-funil-textos';
import { AcoesDoGatilho } from './acoes-do-gatilho';
import { CampoNumero, CamposDoGatilho } from './campos-do-gatilho';
import { CamposDaSequencia, CartaoDaAutomacao } from './cartao-da-automacao';
import { Dobra } from './dobra';
import { HistoricoDasAutomacoes } from './historico-das-automacoes';
import { useRascunhoDosGatilhos } from './use-rascunho-dos-gatilhos';

/**
 * @param {import('../../api/automacoes.api').GatilhosDoFunil} dados
 * @param {string} pipelineId
 */
function nomesDoFunil(dados, pipelineId) {
  const etapas = dados.opcoes.funis.find((item) => item.id === pipelineId)?.etapas ?? [];
  const campos = dados.opcoes.camposDeData ?? [];

  return {
    etapas,
    nomes: {
      nomeDaEtapa: new Map(etapas.map((etapa) => [etapa.chave, etapa.nome])),
      nomeDoCampo: new Map(campos.map((campo) => [campo.chave, campo.nome])),
    },
  };
}

/**
 * @param {{
 *   etapas: { chave: string, nome: string, categoria: string }[],
 *   onEscolher: (valor: string) => void,
 * }} props
 */
function NovaAutomacao({ etapas, onEscolher }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button className="self-start" type="button" variant="outline" />}
      >
        <Plus aria-hidden="true" />
        {T.nova}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-80 max-w-[calc(100vw-2rem)]">
        {opcoesDeNovaAutomacao(etapas).map(({ valor, rotulo, descricao }) => (
          <DropdownMenuItem
            className="flex-col items-start gap-0.5 px-2 py-2"
            key={valor}
            onClick={() => onEscolher(valor)}
          >
            <span className="font-medium">{rotulo}</span>
            <span className="text-xs text-muted-foreground">{descricao}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * @param {{
 *   pipelineId: string,
 *   dados: import('../../api/automacoes.api').GatilhosDoFunil,
 *   onRecarregar: () => Promise<import('../../api/automacoes.api').GatilhosDoFunil | undefined>,
 * }} props
 */
function EditorDosGatilhos({ pipelineId, dados, onRecarregar }) {
  const areaRef = useRef(null);
  const rascunho = useRascunhoDosGatilhos(pipelineId, dados, areaRef);
  const { usuarios } = useUsuarios();
  const [aviso, setAviso] = useState(null);
  const { gatilhos, cartoes, erroDe } = rascunho;
  const { etapas, nomes } = nomesDoFunil(dados, pipelineId);
  const { templates, travas, camposDeData = [] } = dados.opcoes;
  const sugerida = etapaSugerida(etapas);

  /** @param {string} valor */
  function criar(valor) {
    if (valor === NOVA_SEQUENCIA) {
      rascunho.adicionar(reguaDePosVenda(pipelineId, etapas));

      return;
    }

    rascunho.adicionar([gatilhoNovo(pipelineId, etapaInicialDo(etapas, valor), undefined, valor)]);
  }

  /** @param {{ id: string, posicoes: number[] }} cartao */
  function camposDo({ posicoes }, idBase) {
    const [i] = posicoes;
    const mudar = (parcial) =>
      rascunho.mudarGatilhos(posicoes, (atual) => ({ ...atual, ...parcial }));

    if (posicoes.length > 1) {
      return (
        <CamposDaSequencia
          erroDe={(passo, campo) => erroDe(`gatilhos.${posicoes[passo]}.${campo}`)}
          etapas={etapas}
          idBase={idBase}
          onMudarPasso={(passo, trocar) => rascunho.mudarGatilhos([posicoes[passo]], trocar)}
          onMudarTodos={(trocar) => rascunho.mudarGatilhos(posicoes, trocar)}
          passos={posicoes.map((posicao) => gatilhos[posicao])}
          templates={templates}
        />
      );
    }

    return (
      <>
        <CamposDoGatilho
          campos={camposDeData}
          erroDe={(campo) => erroDe(`gatilhos.${i}.${campo}`)}
          etapas={etapas}
          gatilho={gatilhos[i]}
          idBase={idBase}
          onMudar={mudar}
          travas={travas}
        />
        <AcoesDoGatilho
          acoes={gatilhos[i].acoes}
          erroDe={(campo) => erroDe(`gatilhos.${i}.acoes${campo && `.${campo}`}`)}
          idBase={idBase}
          onMudar={(acoes) => mudar({ acoes })}
          templates={templates}
          usuarios={usuarios}
        />
      </>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Parado enquanto salva: o que fosse digitado aqui se perderia com a resposta. */}
      <div className="flex flex-col gap-4" inert={rascunho.salvando} ref={areaRef}>
        <Surge primeiro visivel={gatilhos.length === 0}>
          <EmptyState
            action={
              sugerida && (
                <Button
                  onClick={() =>
                    rascunho.adicionar([gatilhoDeExemplo(pipelineId, sugerida, templates)])
                  }
                  size="sm"
                  type="button"
                >
                  {T.usarExemplo}
                </Button>
              )
            }
            description={sugerida ? textoDoExemplo(sugerida.nome) : T.vazioSemEtapas}
            icon={Zap}
            title={T.vazioTitulo}
          />
        </Surge>

        <ListaQueAbre className="-mb-3" ordem={cartoes.map((cartao) => cartao.id)}>
          {cartoes.map((cartao) => {
            const { id, posicoes } = cartao;
            const idBase = `gatilho-${id}`;
            const [primeiro] = posicoes;

            return (
              <ItemRecolhivel as="li" className="pb-3" data-item-animado={id} key={id}>
                <CartaoDaAutomacao
                  aberto={rascunho.abertos.includes(id)}
                  ativo={gatilhos[primeiro].ativo}
                  id={idBase}
                  onAlternar={() => rascunho.alternar(id)}
                  onLigar={(ativo) =>
                    rascunho.mudarGatilhos(posicoes, (atual) => ({ ...atual, ativo }))
                  }
                  onRemover={() => rascunho.remover(posicoes)}
                  resumo={
                    posicoes.length > 1
                      ? resumoDaRegua(posicoes.map((posicao) => gatilhos[posicao]))
                      : resumoDoGatilho(gatilhos[primeiro], nomes)
                  }
                >
                  {camposDo(cartao, idBase)}
                </CartaoDaAutomacao>
              </ItemRecolhivel>
            );
          })}
        </ListaQueAbre>

        {etapas.length > 0 && <NovaAutomacao etapas={etapas} onEscolher={criar} />}

        <Dobra forcar={Boolean(erroDe(CAMPO_DO_LIMITE))} titulo={T.avancado}>
          <div className="max-w-xs">
            <CampoNumero
              ajuda={ajudaDoLimite(travas.mensagensPorPessoaTeto)}
              erro={erroDe(CAMPO_DO_LIMITE)}
              id={`gatilhos-${pipelineId}-limite`}
              label={T.limite}
              max={travas.mensagensPorPessoaTeto}
              min={0}
              onMudar={rascunho.mudarLimite}
              valor={rascunho.limite}
            />
          </div>
        </Dobra>

        <Dobra titulo={T.regras}>
          <ul className="grid list-disc gap-1.5 pl-5 text-muted-foreground">
            {regrasDeSeguranca(travas).map((regra) => (
              <li key={regra}>{regra}</li>
            ))}
          </ul>
        </Dobra>
      </div>

      <Surge visivel={rascunho.conflito}>
        <Alert className="flex flex-wrap items-center justify-between gap-3" variant="warning">
          <span>{T.conflito}</span>
          <Button
            onClick={async () => {
              const atuais = await onRecarregar();

              if (atuais) {
                rascunho.recomecar(atuais);
              }
            }}
            size="sm"
            type="button"
            variant="outline"
          >
            {T.recarregar}
          </Button>
        </Alert>
      </Surge>
      <Surge visivel={!rascunho.conflito && Boolean(rascunho.erroGeral)}>
        <ApiErrorAlert
          error={rascunho.erroGeral}
          id={`gatilhos-${pipelineId}-erro`}
          title={T.erroAoSalvar}
        />
      </Surge>

      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />

      <BarraSalvarConfig
        mudou={rascunho.mudou}
        onDescartar={() => {
          setAviso(null);
          rascunho.recomecar(dados);
        }}
        onSalvar={async () => {
          setAviso(null);

          if (await rascunho.enviar()) {
            setAviso(T.salvas);
          }
        }}
        rotuloSalvar={T.salvar}
        salvando={rascunho.salvando}
      />
    </div>
  );
}

/**
 * Seção das automações do funil, na aba Automações.
 *
 * @param {{ pipeline: import('../../api/pipelines.api').Pipeline, podeEditar: boolean }} props
 *   `podeEditar`: só o DONO grava (o back recusa os demais)
 */
export function GatilhosDoFunil({ pipeline, podeEditar }) {
  const consulta = useGatilhosDoFunil(pipeline.id);
  const dados = consulta.data;
  const [esperou] = useState(!dados);

  let conteudo;

  // Uma releitura que falha não tira a tela: o que está digitado sumiria com ela.
  if (!dados && consulta.error) {
    conteudo = <ApiErrorAlert error={consulta.error} id={`gatilhos-${pipeline.id}-leitura`} />;
  } else if (!dados) {
    conteudo = (
      <div aria-busy="true" className="grid gap-2">
        <Skeleton className="h-24" />
        <Skeleton className="h-10" />
      </div>
    );
  } else if (podeEditar) {
    conteudo = (
      <div className={esperou ? 'flow-aparece' : undefined}>
        <EditorDosGatilhos
          dados={dados}
          onRecarregar={async () => (await consulta.refetch()).data}
          pipelineId={pipeline.id}
        />
      </div>
    );
  } else if (dados.gatilhos.length === 0) {
    conteudo = <p className="text-sm text-muted-foreground">{T.vazioTitulo}.</p>;
  } else {
    const { nomes } = nomesDoFunil(dados, pipeline.id);

    conteudo = (
      <ul className="grid gap-1 text-sm">
        {dados.gatilhos.map((gatilho) => (
          <li key={gatilho.id}>
            {resumoDoGatilho(gatilho, nomes)}
            {!gatilho.ativo && <span className="text-muted-foreground"> (desligada)</span>}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className="grid gap-3" data-tour="funil-editor-gatilhos">
      <div className="grid gap-1">
        <h3 className="meta-label text-muted-foreground">{T.titulo}</h3>
        <p className="text-sm text-muted-foreground">
          {T.explicacao}
          {!podeEditar && ` ${T.soProprietario}`}
        </p>
      </div>
      <AlturaNaTroca chave={dados ? 'pronto' : consulta.error ? 'erro' : 'carregando'}>
        {conteudo}
      </AlturaNaTroca>
      {dados && (
        <HistoricoDasAutomacoes
          etapas={dados.opcoes.funis.find((item) => item.id === pipeline.id)?.etapas ?? []}
          pipelineId={pipeline.id}
          podeDecidir={podeEditar}
          templates={dados.opcoes.templates}
        />
      )}
    </section>
  );
}
