/**
 * @file Abas Pessoas, Oportunidades e Tarefas de "Exportar dados" (M5). As colunas vêm do back
 * já recortadas para este usuário; os filtros só usam listas liberadas na janela de cancelamento.
 */
import { useMemo, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { SITUACOES_LEAD } from '../../constants';
import { useCampos } from '../../hooks/use-campos';
import { useColunasDeExportacao, useTiposDeAtividade } from '../../hooks/use-exportacao';
import { usePipelines } from '../../hooks/use-pipelines';
import { useUsuarios } from '../../hooks/use-usuarios';
import { opcoesDeTipo } from '../../lib/atividades';
import { itensIniciais } from '../../lib/colunas-export';
import {
  corpoDoFiltroDeOportunidades,
  corpoDoFiltroDeTarefas,
  itensDeColunas,
  SITUACOES_OPORTUNIDADE,
  SITUACOES_TAREFA,
} from '../../lib/exportacao';
import { SelectSimples } from '../select-simples';
import { FormDeExportacao } from './form-de-exportacao';

const OPCOES_SITUACAO_PESSOA = Object.freeze([
  { valor: SITUACOES_LEAD.ATIVOS, rotulo: 'Ativas' },
  { valor: SITUACOES_LEAD.ARQUIVADOS, rotulo: 'Arquivadas' },
]);

function Carregando({ query, label }) {
  if (query.error) {
    return <ApiErrorAlert error={query.error} title="Não foi possível carregar as colunas" />;
  }

  return <LoadingState inline label={label} />;
}

function CampoDeSelect({ id, rotulo, ...select }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{rotulo}</Label>
      <SelectSimples id={id} vazio="Todos" {...select} />
    </div>
  );
}

function CampoDeData({ id, rotulo, value, onChange }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{rotulo}</Label>
      <Input
        id={id}
        onChange={(evento) => onChange(evento.target.value)}
        type="date"
        value={value}
      />
    </div>
  );
}

function useOpcoesDeUsuarios() {
  const { usuarios } = useUsuarios();

  return useMemo(
    () => usuarios.map((usuario) => ({ valor: usuario.id, rotulo: usuario.nome ?? usuario.email })),
    [usuarios],
  );
}

/**
 * Pessoas: as colunas de `/crm/leads/fields`; os filtros finos ficam no "Exportar" da lista.
 *
 * @param {{ comCsv: boolean, comArquivo: boolean, naJanela: boolean }} props
 */
export function AbaExportarPessoas({ comCsv, comArquivo, naJanela }) {
  const camposQuery = useCampos();
  const [situacao, setSituacao] = useState(SITUACOES_LEAD.ATIVOS);
  const campos = camposQuery.data;
  const itens = useMemo(
    () =>
      Array.isArray(campos)
        ? itensIniciais(
            campos,
            campos.map((campo) => campo.chave),
            { comMassa: comCsv },
          )
        : null,
    [campos, comCsv],
  );

  if (!itens) {
    return <Carregando label="Carregando colunas…" query={camposQuery} />;
  }

  const filtro = situacao === SITUACOES_LEAD.ATIVOS ? undefined : { situacao };

  return (
    <div className="grid gap-4">
      {!naJanela && (
        <p className="text-sm text-muted-foreground">
          Para exportar com busca ou filtros por campo, use &quot;Exportar&quot; na lista de leads.
        </p>
      )}
      <FormDeExportacao
        comCsv={comCsv}
        filtro={filtro}
        filtros={
          comArquivo ? (
            <div className="grid gap-3 sm:max-w-xs">
              <CampoDeSelect
                id="exportar-pessoas-situacao"
                onChange={(valor) => setSituacao(valor || SITUACOES_LEAD.ATIVOS)}
                opcoes={OPCOES_SITUACAO_PESSOA}
                rotulo="Situação"
                vazio={undefined}
                value={situacao}
              />
            </div>
          ) : null
        }
        itensIniciais={itens}
        key={itens.map((item) => item.chave).join('|')}
        rotuloDasLinhas="pessoas"
        tipo="pessoas"
      />
    </div>
  );
}

const FILTRO_OPORTUNIDADES_VAZIO = Object.freeze({
  pipelineId: '',
  status: '',
  situacao: '',
  responsavelId: '',
  criadoDe: '',
  criadoAte: '',
});

/** @param {{ comCsv: boolean }} props */
export function AbaExportarOportunidades({ comCsv }) {
  const colunasQuery = useColunasDeExportacao('oportunidades');
  const pipelinesQuery = usePipelines();
  const opcoesDeUsuarios = useOpcoesDeUsuarios();
  const [valores, setValores] = useState(FILTRO_OPORTUNIDADES_VAZIO);
  const colunas = colunasQuery.data;
  const chaves = new Set((colunas ?? []).map((coluna) => coluna.chave));
  // Filtrar por etapa/situação com a coluna oculta dá 400: só mostra o que o usuário vê.
  const veEtapa = chaves.has('etapa');
  const veSituacao = chaves.has('situacao');
  const pipelines = pipelinesQuery.data ?? [];
  const opcoesDePipeline = pipelines.map((pipeline) => ({
    valor: pipeline.id,
    rotulo: pipeline.nome,
  }));
  const pipeline = pipelines.find((item) => item.id === valores.pipelineId);
  const opcoesDeEtapa = (pipeline?.status ?? []).map((status) => ({
    valor: status.key,
    rotulo: status.label,
  }));
  const itens = useMemo(() => (colunas ? itensDeColunas(colunas) : null), [colunas]);

  if (!itens) {
    return <Carregando label="Carregando colunas…" query={colunasQuery} />;
  }

  const mudar = (chave) => (valor) =>
    setValores((atuais) => ({
      ...atuais,
      [chave]: valor,
      // Trocar o pipeline limpa a etapa: a chave pode não existir no outro.
      ...(chave === 'pipelineId' && { status: '' }),
    }));

  const filtro = corpoDoFiltroDeOportunidades({
    ...valores,
    status: veEtapa ? valores.status : '',
    situacao: veSituacao ? valores.situacao : '',
  });

  return (
    <FormDeExportacao
      comCsv={comCsv}
      filtro={filtro}
      filtros={
        <div className="grid gap-3 sm:grid-cols-2">
          <CampoDeSelect
            id="exportar-oportunidades-pipeline"
            onChange={mudar('pipelineId')}
            opcoes={opcoesDePipeline}
            rotulo="Pipeline"
            value={valores.pipelineId}
          />
          {veEtapa && (
            <CampoDeSelect
              disabled={!pipeline}
              id="exportar-oportunidades-etapa"
              onChange={mudar('status')}
              opcoes={opcoesDeEtapa}
              placeholder={pipeline ? 'Todas' : 'Escolha um pipeline'}
              rotulo="Etapa"
              vazio={pipeline ? 'Todas' : 'Escolha um pipeline'}
              value={valores.status}
            />
          )}
          {veSituacao && (
            <CampoDeSelect
              id="exportar-oportunidades-situacao"
              onChange={mudar('situacao')}
              opcoes={SITUACOES_OPORTUNIDADE}
              rotulo="Situação"
              vazio="Todas"
              value={valores.situacao}
            />
          )}
          <CampoDeSelect
            id="exportar-oportunidades-responsavel"
            onChange={mudar('responsavelId')}
            opcoes={opcoesDeUsuarios}
            rotulo="Responsável"
            value={valores.responsavelId}
          />
          <CampoDeData
            id="exportar-oportunidades-de"
            onChange={mudar('criadoDe')}
            rotulo="Criadas de"
            value={valores.criadoDe}
          />
          <CampoDeData
            id="exportar-oportunidades-ate"
            onChange={mudar('criadoAte')}
            rotulo="Criadas até"
            value={valores.criadoAte}
          />
        </div>
      }
      itensIniciais={itens}
      key={itens.map((item) => item.chave).join('|')}
      rotuloDasLinhas="oportunidades"
      tipo="oportunidades"
    />
  );
}

const FILTRO_TAREFAS_VAZIO = Object.freeze({
  tipo: '',
  situacao: '',
  autorId: '',
  agendadaDe: '',
  agendadaAte: '',
});

/** @param {{ comCsv: boolean }} props */
export function AbaExportarTarefas({ comCsv }) {
  const colunasQuery = useColunasDeExportacao('tarefas');
  const tiposQuery = useTiposDeAtividade();
  const opcoesDeUsuarios = useOpcoesDeUsuarios();
  const [valores, setValores] = useState(FILTRO_TAREFAS_VAZIO);
  const colunas = colunasQuery.data;
  const itens = useMemo(() => (colunas ? itensDeColunas(colunas) : null), [colunas]);
  const opcoesDeTipos = opcoesDeTipo(tiposQuery.data);

  if (!itens) {
    return <Carregando label="Carregando colunas…" query={colunasQuery} />;
  }

  const mudar = (chave) => (valor) => setValores((atuais) => ({ ...atuais, [chave]: valor }));

  return (
    <FormDeExportacao
      comCsv={comCsv}
      filtro={corpoDoFiltroDeTarefas(valores)}
      filtros={
        <div className="grid gap-3 sm:grid-cols-2">
          <CampoDeSelect
            id="exportar-tarefas-tipo"
            onChange={mudar('tipo')}
            opcoes={opcoesDeTipos}
            rotulo="Tipo"
            value={valores.tipo}
          />
          <CampoDeSelect
            id="exportar-tarefas-situacao"
            onChange={mudar('situacao')}
            opcoes={SITUACOES_TAREFA}
            rotulo="Situação"
            vazio="Todas"
            value={valores.situacao}
          />
          <CampoDeSelect
            id="exportar-tarefas-autor"
            onChange={mudar('autorId')}
            opcoes={opcoesDeUsuarios}
            rotulo="Autor"
            value={valores.autorId}
          />
          <div className="hidden sm:block" />
          <CampoDeData
            id="exportar-tarefas-de"
            onChange={mudar('agendadaDe')}
            rotulo="Agendadas de"
            value={valores.agendadaDe}
          />
          <CampoDeData
            id="exportar-tarefas-ate"
            onChange={mudar('agendadaAte')}
            rotulo="Agendadas até"
            value={valores.agendadaAte}
          />
        </div>
      }
      itensIniciais={itens}
      key={itens.map((item) => item.chave).join('|')}
      rotuloDasLinhas="tarefas"
      tipo="tarefas"
    />
  );
}
