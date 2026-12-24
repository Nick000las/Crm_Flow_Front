/**
 * @file Filtros do topo do forecast. O pai valida o período (`erros`) e entrega as listas
 * prontas em `{ valor, rotulo }`.
 */
import { useId } from 'react';

import { FieldError } from '@/components/field-error';
import { Surge } from '@/components/motion/surge';
import { SelectSimples } from '@/components/select-simples';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

import { AGRUPAR_FORECAST } from '../../constants';
import { MolduraDosFiltros } from './moldura-dos-filtros';

const ROTULO = 'meta-label text-muted-foreground';

function formatarMes(ano, mesZeroBased) {
  const data = new Date(ano, mesZeroBased, 1);

  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}`;
}

function presetsDePeriodo() {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = agora.getMonth();
  const inicioTrimestre = Math.floor(mes / 3) * 3;

  return [
    {
      rotulo: 'Próximos 3 meses',
      de: formatarMes(ano, mes),
      ate: formatarMes(ano, mes + 2),
    },
    {
      rotulo: 'Trimestre atual',
      de: formatarMes(ano, inicioTrimestre),
      ate: formatarMes(ano, inicioTrimestre + 2),
    },
    {
      rotulo: 'Este ano',
      de: formatarMes(ano, 0),
      ate: formatarMes(ano, 11),
    },
  ];
}

function Campo({ rotulo, erro, children, id }) {
  return (
    <div className="flex flex-col w-full min-w-0 gap-1.5 sm:w-44">
      <label className={ROTULO} htmlFor={id}>
        {rotulo}
      </label>
      {children}
      <Surge gap={1.5} visivel={Boolean(erro)}>
        <FieldError id={`${id}-erro`} message={erro} />
      </Surge>
    </div>
  );
}

/**
 * Filtros do topo do forecast. O pai valida o período (`erros`) e entrega as
 * listas prontas em `{ valor, rotulo }`.
 *
 * @param {{
 *   de: string,
 *   ate: string,
 *   erros?: { de?: string, ate?: string },
 *   onPeriodo: (periodo: { de: string, ate: string }) => void,
 *   pipelines: { valor: string, rotulo: string }[],
 *   pipelineId: string,
 *   onPipeline: (id: string) => void,
 *   usuarios: { valor: string, rotulo: string }[],
 *   responsavelId: string,
 *   onResponsavel: (id: string) => void,
 *   opcoesAgrupar: { valor: string, rotulo: string }[],
 *   agrupar: string,
 *   onAgrupar: (valor: string) => void,
 * }} props
 */
export function FiltrosForecast({
  de,
  ate,
  erros = {},
  onPeriodo,
  pipelines,
  pipelineId,
  onPipeline,
  usuarios,
  responsavelId,
  onResponsavel,
  opcoesAgrupar,
  agrupar,
  onAgrupar,
}) {
  const base = useId();
  const ids = {
    de: `${base}-de`,
    ate: `${base}-ate`,
    pipeline: `${base}-pipeline`,
    responsavel: `${base}-responsavel`,
    agrupar: `${base}-agrupar`,
  };

  const presets = presetsDePeriodo();
  const ativos = [pipelineId, responsavelId, agrupar !== AGRUPAR_FORECAST.TOTAL].filter(
    Boolean,
  ).length;

  return (
    <MolduraDosFiltros ativos={ativos} comErro={Boolean(erros.de || erros.ate)}>
      <div className="grid gap-3">
        <div className="flex flex-wrap items-start gap-3">
          <Campo erro={erros.de} id={ids.de} rotulo="De">
            <Input
              aria-describedby={erros.de ? `${ids.de}-erro` : undefined}
              aria-invalid={Boolean(erros.de)}
              id={ids.de}
              onChange={(event) => onPeriodo({ de: event.target.value, ate })}
              type="month"
              value={de}
            />
          </Campo>
          <Campo erro={erros.ate} id={ids.ate} rotulo="Até">
            <Input
              aria-describedby={erros.ate ? `${ids.ate}-erro` : undefined}
              aria-invalid={Boolean(erros.ate)}
              id={ids.ate}
              onChange={(event) => onPeriodo({ de, ate: event.target.value })}
              type="month"
              value={ate}
            />
          </Campo>
          <Campo id={ids.pipeline} rotulo="Funil">
            <SelectSimples
              id={ids.pipeline}
              onChange={onPipeline}
              opcoes={pipelines}
              value={pipelineId}
              vazio="Todos os funis"
            />
          </Campo>
          <Campo id={ids.responsavel} rotulo="Responsável">
            <SelectSimples
              id={ids.responsavel}
              onChange={onResponsavel}
              opcoes={usuarios}
              value={responsavelId}
              vazio="Todos"
            />
          </Campo>
          <Campo id={ids.agrupar} rotulo="Agrupar">
            <SelectSimples
              id={ids.agrupar}
              onChange={onAgrupar}
              opcoes={opcoesAgrupar}
              value={agrupar}
            />
          </Campo>
        </div>
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Períodos rápidos"
        >
          {presets.map((preset) => {
            const ativo = de === preset.de && ate === preset.ate;

            return (
              <Button
                key={preset.rotulo}
                aria-pressed={ativo}
                className={cn(
                  'h-9 rounded-full px-3 font-normal',
                  ativo && 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15',
                )}
                onClick={() => onPeriodo({ de: preset.de, ate: preset.ate })}
                size="sm"
                type="button"
                variant="outline"
              >
                {preset.rotulo}
              </Button>
            );
          })}
        </div>
      </div>
    </MolduraDosFiltros>
  );
}
