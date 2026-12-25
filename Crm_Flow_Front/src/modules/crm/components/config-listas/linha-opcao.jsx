/**
 * @file Uma opção da lista. "Ativa" salva na hora; desativar some dos seletores, mas o lead que
 * já a tem continua mostrando (com o selo "inativa"). O 409 de "último status da categoria"
 * aparece na própria linha.
 */
import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { TableCell, TableRow } from '@/components/ui/table';
import { getFieldError, toApiError } from '@/services/api';

import { ROTULOS_CATEGORIA } from '../../constants';
import { useInatividade } from '../../hooks/use-inatividade';
import { useAtualizarOpcao } from '../../hooks/use-listas';
import { diasDoStatus, staleDaysParaEnvio, statusEsfria } from '../../lib/inatividade';
import { rotuloDosDias, TEXTOS_INATIVIDADE } from '../../lib/inatividade-textos';
import { motivoNaoExclui, temCategoria } from '../../lib/listas';
import {
  comPorcento,
  lerProbabilidade,
  probabilidadeFixa,
  validarProbabilidade,
} from '../../lib/probabilidade';
import { BotaoIcone } from '../botao-icone';
import { ControleTravado } from '../controle-travado';
import { OpcaoBadge } from '../opcao-badge';
import { BotoesOrdem } from '../ordenavel/botoes-ordem';
import { PuxadorOrdem } from '../ordenavel/puxador-ordem';
import { useLinhaOrdenavel } from '../ordenavel/use-linha-ordenavel';

const USOS_DE_PIPELINE = Object.freeze(['oportunidade', 'oportunidades']);
const PROBABILIDADE = 'probabilidadePadrao';
const DIAS = 'staleDays';

/**
 * Probabilidade padrão do status (FC1): grava ao sair do campo ou no Enter, se
 * mudou. Vazio volta ao que estava (o padrão nunca é nulo). Ganho e perdido são
 * fixos: só o número. Remontado quando o valor do servidor muda (`key`).
 *
 * @param {{
 *   opcao: import('../../lib/listas').OpcaoConfigurada,
 *   pipelineId: string,
 *   ajudaId?: string,
 * }} props
 */
function CampoProbabilidadePadrao({ opcao, pipelineId, ajudaId, onSalvo }) {
  const atualizar = useAtualizarOpcao(pipelineId);
  const salva = opcao.probabilidadePadrao;
  const textoSalvo = typeof salva === 'number' ? String(salva) : '';
  const [texto, setTexto] = useState(textoSalvo);
  const [erroLocal, setErroLocal] = useState(null);
  const fixa = probabilidadeFixa(opcao.category);
  const id = `opcao-${opcao.id}-probabilidade`;

  if (fixa !== null) {
    return <span className="text-xs tabular-nums">{comPorcento(fixa)}</span>;
  }

  const erro =
    erroLocal ??
    (atualizar.error
      ? (getFieldError(atualizar.error, PROBABILIDADE) ?? toApiError(atualizar.error).message)
      : null);

  function gravar() {
    const valor = lerProbabilidade(texto);

    if (valor === null) {
      setTexto(textoSalvo);
      setErroLocal(textoSalvo ? 'A probabilidade não pode ficar vazia.' : null);

      return;
    }

    const invalida = validarProbabilidade(texto);

    setErroLocal(invalida);

    if (invalida || valor === salva) {
      return;
    }

    atualizar.mutate(
      { id: opcao.id, parcial: { [PROBABILIDADE]: valor } },
      { onSuccess: () => onSalvo?.(`Probabilidade de "${opcao.label}" salva.`) },
    );
  }

  return (
    <div className="grid justify-items-end gap-1">
      <div className="flex items-center gap-1">
        <Input
          size="sm"
          aria-busy={atualizar.isPending}
          aria-describedby={[ajudaId, erro && `${id}-erro`].filter(Boolean).join(' ') || undefined}
          aria-invalid={erro ? true : undefined}
          aria-label={`Probabilidade de ${opcao.label} (%)`}
          className="w-16 text-right text-xs tabular-nums"
          disabled={atualizar.isPending}
          id={id}
          inputMode="numeric"
          onBlur={gravar}
          onChange={(event) => {
            setTexto(event.target.value);
            setErroLocal(null);
            atualizar.reset();
          }}
          onKeyDown={(event) => event.key === 'Enter' && gravar()}
          value={texto}
        />
        <span aria-hidden="true" className="text-xs text-muted-foreground">
          %
        </span>
      </div>
      {erro && (
        <p className="max-w-40 text-right text-xs text-destructive" id={`${id}-erro`} role="alert">
          {erro}
        </p>
      )}
    </div>
  );
}

/**
 * Dias sem interação até o lead esfriar (B3): grava ao sair do campo ou no
 * Enter, se mudou. Status final não esfria. Remontado quando a releitura traz
 * o valor (`key`). Sem a inatividade carregada, fica desabilitado e vazio.
 *
 * @param {{
 *   opcao: import('../../lib/listas').OpcaoConfigurada,
 *   pipelineId: string,
 *   dias: number | null,
 *   carregado: boolean,
 *   ajudaId?: string,
 * }} props
 */
function CampoDiasDeEsfriar({ opcao, pipelineId, dias, carregado, ajudaId, onSalvo }) {
  const atualizar = useAtualizarOpcao(pipelineId);
  const [texto, setTexto] = useState(typeof dias === 'number' ? String(dias) : '');
  const [erroLocal, setErroLocal] = useState(null);
  const id = `opcao-${opcao.id}-dias`;

  if (!statusEsfria(opcao)) {
    return <span className="text-xs text-muted-foreground">{TEXTOS_INATIVIDADE.statusFinal}</span>;
  }

  const erro =
    erroLocal ??
    (atualizar.error
      ? (getFieldError(atualizar.error, DIAS) ?? toApiError(atualizar.error).message)
      : null);

  function gravar() {
    const resultado = staleDaysParaEnvio(texto, dias);

    if (!resultado) {
      setErroLocal(null);

      return;
    }

    if ('erro' in resultado) {
      setErroLocal(resultado.erro);

      return;
    }

    setErroLocal(null);

    atualizar.mutate(
      { id: opcao.id, parcial: { [DIAS]: resultado.valor } },
      { onSuccess: () => onSalvo?.(`Inatividade de "${opcao.label}" salva.`) },
    );
  }

  return (
    <div className="grid justify-items-end gap-1">
      <div className="flex items-center gap-1">
        <Input
          size="sm"
          aria-busy={atualizar.isPending}
          aria-describedby={[ajudaId, erro && `${id}-erro`].filter(Boolean).join(' ') || undefined}
          aria-invalid={erro ? true : undefined}
          aria-label={rotuloDosDias(opcao.label)}
          className="w-16 text-right text-xs tabular-nums"
          disabled={!carregado || atualizar.isPending}
          id={id}
          inputMode="numeric"
          onBlur={gravar}
          onChange={(event) => {
            setTexto(event.target.value);
            setErroLocal(null);
            atualizar.reset();
          }}
          onKeyDown={(event) => event.key === 'Enter' && gravar()}
          value={texto}
        />
        <span aria-hidden="true" className="text-xs text-muted-foreground">
          {TEXTOS_INATIVIDADE.dias}
        </span>
      </div>
      {erro && (
        <p className="max-w-40 text-right text-xs text-destructive" id={`${id}-erro`} role="alert">
          {erro}
        </p>
      )}
    </div>
  );
}

/** Lê a inatividade do pipeline (uma busca, repartida pelo cache) e remonta o campo com o valor. */
function CelulaDias({ opcao, pipelineId, ajudaId, onSalvo }) {
  const inatividade = useInatividade(pipelineId);
  const dias = diasDoStatus(inatividade.data, opcao.id);

  return (
    <CampoDiasDeEsfriar
      ajudaId={ajudaId}
      carregado={Boolean(inatividade.data)}
      dias={dias}
      key={`${opcao.category}-${dias}`}
      onSalvo={onSalvo}
      opcao={opcao}
      pipelineId={pipelineId}
    />
  );
}

/**
 * Uma opção da lista. "Ativa" salva na hora; desativar some dos seletores,
 * mas o lead que já a tem continua mostrando (com o selo "inativa"). O 409
 * de "último status da categoria" aparece na própria linha.
 *
 * @param {{
 *   tipo: string,
 *   opcao: import('../../lib/listas').OpcaoConfigurada,
 *   indice: number,
 *   total: number,
 *   ordemOcupada: boolean,
 *   onMover: (de: number, para: number) => void,
 *   onEditar: (opcao: import('../../lib/listas').OpcaoConfigurada) => void,
 *   onExcluir: (opcao: import('../../lib/listas').OpcaoConfigurada) => void,
 *   pipelineId?: string,
 *   ajudaProbabilidadeId?: string,
 *   comDias?: boolean,
 *   ajudaDiasId?: string,
 * }} props `pipelineId`: status de pipeline, com a coluna de probabilidade
 */
export function LinhaOpcao({
  tipo,
  opcao,
  indice,
  total,
  ordemOcupada,
  onMover,
  onEditar,
  onExcluir,
  onSalvo,
  pipelineId,
  ajudaProbabilidadeId,
  comDias,
  ajudaDiasId,
}) {
  const atualizar = useAtualizarOpcao(pipelineId);
  const { linha, puxador } = useLinhaOrdenavel(opcao.id, ordemOcupada);
  const ativo = atualizar.isPending ? atualizar.variables.parcial.ativo : opcao.ativo;
  const idBase = `opcao-${opcao.id}`;
  const motivoExcluir = motivoNaoExclui(opcao, pipelineId ? USOS_DE_PIPELINE : undefined);

  return (
    <TableRow {...linha}>
      <TableCell className="w-8 pr-0" data-coluna-auxiliar>
        <PuxadorOrdem {...puxador} rotulo={opcao.label} />
      </TableCell>

      <TableCell className="min-w-48">
        <span title={`Chave: ${opcao.key}`}>
          <OpcaoBadge opcao={{ ...opcao, ativo }} />
        </span>
        {atualizar.error && (
          <p className="mt-1 text-xs text-destructive" role="alert">
            {toApiError(atualizar.error).message}
          </p>
        )}
      </TableCell>

      {temCategoria(tipo) && (
        <TableCell className="text-sm">{ROTULOS_CATEGORIA[opcao.category] ?? '—'}</TableCell>
      )}

      {pipelineId && (
        <TableCell className="text-right">
          <CampoProbabilidadePadrao
            ajudaId={ajudaProbabilidadeId}
            key={`${opcao.category}-${opcao.probabilidadePadrao}`}
            onSalvo={onSalvo}
            opcao={opcao}
            pipelineId={pipelineId}
          />
        </TableCell>
      )}

      {comDias && (
        <TableCell className="text-right">
          <CelulaDias
            ajudaId={ajudaDiasId}
            onSalvo={onSalvo}
            opcao={opcao}
            pipelineId={pipelineId}
          />
        </TableCell>
      )}

      <TableCell className="text-right text-xs tabular-nums">
        {opcao.usos.toLocaleString('pt-BR')}
      </TableCell>

      <TableCell className="text-center">
        <Switch
          aria-label={`Ativa: ${opcao.label}`}
          checked={ativo}
          disabled={atualizar.isPending}
          id={`${idBase}-ativa`}
          onCheckedChange={(proximo) =>
            atualizar.mutate(
              { tipo, id: opcao.id, parcial: { ativo: proximo } },
              {
                onSuccess: () =>
                  onSalvo?.(proximo ? `"${opcao.label}" ativada.` : `"${opcao.label}" desativada.`),
              },
            )
          }
        />
      </TableCell>

      <TableCell className="text-right whitespace-nowrap">
        <BotoesOrdem
          desabilitado={ordemOcupada}
          indice={indice}
          onMover={onMover}
          rotulo={opcao.label}
          total={total}
        />
        <BotaoIcone
          icone={Pencil}
          onClick={() => onEditar(opcao)}
          rotulo={`Editar ${opcao.label}`}
        />
        <ControleTravado motivo={motivoExcluir} motivoId={`${idBase}-excluir-motivo`}>
          <BotaoIcone
            aria-describedby={motivoExcluir ? `${idBase}-excluir-motivo` : undefined}
            className={motivoExcluir ? 'pointer-events-none' : undefined}
            disabled={Boolean(motivoExcluir)}
            icone={Trash2}
            onClick={() => onExcluir(opcao)}
            rotulo={`Excluir ${opcao.label}`}
          />
        </ControleTravado>
      </TableCell>
    </TableRow>
  );
}
