/**
 * @file Editor do expediente semanal de um recurso (S3-A01): sete dias, cada um com os turnos de
 * trabalho (a pausa é o espaço entre dois turnos), copiar um dia para outros, validação de
 * sobreposição antes de salvar e aviso de alterações não salvas.
 */
import { useEffect, useState } from 'react';
import { Copy, Plus, Trash2 } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { ItemPresente, PresencaDeItens } from '@/components/motion/presenca';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Alert } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { BarraSalvarConfig } from '@/modules/crm/components/barra-salvar-config';

import { useDefinirExpediente } from '../../hooks/use-cadastro';
import { TEXTOS_CADASTRO } from '../../lib/cadastro-textos';
import {
  copiarDia,
  corpoDoExpediente,
  DIAS_DA_SEMANA,
  DIAS_UTEIS,
  expedienteMudou,
  novaChaveDeTurno,
  pausasDoDia,
  proximoTurno,
  TODOS_OS_DIAS,
  validarExpediente,
} from '../../lib/expediente';

const T = TEXTOS_CADASTRO.expediente;

const COPIAS = [
  { rotulo: T.copiarDiasUteis, dias: DIAS_UTEIS },
  { rotulo: T.copiarFimDeSemana, dias: [6, 0] },
  { rotulo: T.copiarTodos, dias: TODOS_OS_DIAS },
];

/** Segunda a sexta, 08:00 às 12:00 e 14:00 às 18:00. */
function modeloComercial() {
  const turno = (inicio, fim) => ({ chave: novaChaveDeTurno(), inicio, fim });

  return Object.fromEntries(
    TODOS_OS_DIAS.map((dia) => [
      dia,
      DIAS_UTEIS.includes(dia) ? [turno('08:00', '12:00'), turno('14:00', '18:00')] : [],
    ]),
  );
}

/**
 * @param {{
 *   recursoId: string,
 *   salvo: import('../../lib/expediente').ExpedientePorDia,
 *   podeEditar: boolean,
 *   onSujoChange: (sujo: boolean) => void,
 *   onSalvo: (aviso: string) => void,
 * }} props  monte com `key={recursoId}`: o rascunho nasce do que o back guardou
 */
export function EditorDeExpediente({ recursoId, salvo, podeEditar, onSujoChange, onSalvo }) {
  const definir = useDefinirExpediente();
  const [rascunho, setRascunho] = useState(salvo);
  const [tentou, setTentou] = useState(false);
  const validacao = validarExpediente(rascunho);
  const sujo = expedienteMudou(rascunho, salvo);
  const semNenhumTurno = TODOS_OS_DIAS.every((dia) => rascunho[dia].length === 0);

  useEffect(() => {
    onSujoChange(sujo);
  }, [sujo, onSujoChange]);

  useEffect(() => () => onSujoChange(false), [onSujoChange]);

  const mudarDia = (dia, turnos) => {
    setRascunho((atual) => ({ ...atual, [dia]: turnos }));
    setTentou(false);
  };

  const mudarTurno = (dia, chave, campo, valor) =>
    mudarDia(
      dia,
      rascunho[dia].map((turno) => (turno.chave === chave ? { ...turno, [campo]: valor } : turno)),
    );

  async function salvar(evento) {
    evento.preventDefault();
    setTentou(true);

    if (!validacao.valido) {
      return;
    }

    try {
      await definir.mutateAsync({ recursoId, corpo: corpoDoExpediente(rascunho) });
      setTentou(false);
      onSalvo(T.sucesso);
    } catch {
      // O alerta abaixo mostra o motivo.
    }
  }

  return (
    <Form className="grid gap-3" noValidate onSubmit={salvar}>
      {podeEditar && (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={() => {
              setRascunho(modeloComercial());
              setTentou(false);
            }}
            size="sm"
            type="button"
            variant="outline"
          >
            {T.modeloComercial}
          </Button>
        </div>
      )}

      {semNenhumTurno && !sujo && (
        <Alert variant="warning">
          <p className="text-foreground">{T.semExpedienteAviso}</p>
        </Alert>
      )}

      <ul className="grid gap-2">
        {DIAS_DA_SEMANA.map((dia) => {
          const turnos = rascunho[dia.valor];
          const aberto = turnos.length > 0;
          const pausas = pausasDoDia(turnos);

          return (
            <li
              className="min-w-0 rounded-lg border border-border bg-card p-3"
              data-dia={dia.valor}
              key={dia.valor}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label
                  className="min-h-9 cursor-pointer gap-3 text-sm font-medium pointer-coarse:min-h-11"
                  htmlFor={`expediente-dia-${dia.valor}`}
                >
                  <Switch
                    checked={aberto}
                    disabled={!podeEditar}
                    id={`expediente-dia-${dia.valor}`}
                    onCheckedChange={(marcado) =>
                      mudarDia(dia.valor, marcado ? [proximoTurno([])] : [])
                    }
                  />
                  <span>{dia.nome}</span>
                  {!aberto && (
                    <span className="text-xs font-normal text-muted-foreground">{T.fechado}</span>
                  )}
                </Label>
                {podeEditar && aberto && (
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      aria-label={`${T.copiar} (${dia.nome})`}
                      className={cn(buttonVariants({ size: 'sm', variant: 'ghost' }))}
                    >
                      <Copy aria-hidden="true" />
                      {T.copiar}
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-52">
                      {COPIAS.map((copia) => (
                        <DropdownMenuItem
                          key={copia.rotulo}
                          onClick={() => {
                            setRascunho((atual) => copiarDia(atual, dia.valor, copia.dias));
                            setTentou(false);
                          }}
                        >
                          {copia.rotulo}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>

              <Recolhivel aberto={aberto}>
                <div className="relative grid gap-2 pt-2">
                  <PresencaDeItens>
                    {turnos.map((turno, indice) => {
                      const erro = validacao.turnos[turno.chave];
                      const base = `expediente-${dia.valor}-${turno.chave}`;

                      return (
                        <ItemPresente className="grid gap-1" key={turno.chave}>
                          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2 sm:flex">
                            <div className="grid min-w-0 gap-1">
                              <Label
                                className="text-xs text-muted-foreground"
                                htmlFor={`${base}-inicio`}
                              >
                                {T.inicio}
                                <span className="max-sm:sr-only"> · {T.turno(indice + 1)}</span>
                              </Label>
                              <Input
                                aria-invalid={erro ? true : undefined}
                                className="w-full sm:w-36"
                                disabled={!podeEditar}
                                id={`${base}-inicio`}
                                onChange={(e) =>
                                  mudarTurno(dia.valor, turno.chave, 'inicio', e.target.value)
                                }
                                step={300}
                                type="time"
                                value={turno.inicio}
                              />
                            </div>
                            <div className="grid min-w-0 gap-1">
                              <Label
                                className="text-xs text-muted-foreground"
                                htmlFor={`${base}-fim`}
                              >
                                {T.fim}
                              </Label>
                              <Input
                                aria-invalid={erro ? true : undefined}
                                className="w-full sm:w-36"
                                disabled={!podeEditar}
                                id={`${base}-fim`}
                                onChange={(e) =>
                                  mudarTurno(dia.valor, turno.chave, 'fim', e.target.value)
                                }
                                step={300}
                                type="time"
                                value={turno.fim}
                              />
                            </div>
                            {podeEditar && (
                              <Button
                                aria-label={T.remover(dia.nome, indice + 1)}
                                onClick={() =>
                                  mudarDia(
                                    dia.valor,
                                    turnos.filter((atual) => atual.chave !== turno.chave),
                                  )
                                }
                                size="icon"
                                type="button"
                                variant="ghost"
                              >
                                <Trash2 aria-hidden="true" />
                              </Button>
                            )}
                          </div>
                          <FieldError message={erro} />
                        </ItemPresente>
                      );
                    })}
                  </PresencaDeItens>
                  <FieldError message={validacao.dias[dia.valor]} />
                  {pausas.length > 0 && (
                    <p className="text-xs text-muted-foreground">
                      {pausas.map((pausa) => T.pausa(pausa.inicio, pausa.fim)).join(' · ')}
                    </p>
                  )}
                  {podeEditar && (
                    <Button
                      className="w-fit"
                      onClick={() => mudarDia(dia.valor, [...turnos, proximoTurno(turnos)])}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      <Plus aria-hidden="true" />
                      {T.adicionar}
                    </Button>
                  )}
                </div>
              </Recolhivel>
            </li>
          );
        })}
      </ul>

      <FieldError message={validacao.geral} />
      {tentou && !validacao.valido && (
        <Alert variant="destructive">
          <p role="alert">{T.corrija}</p>
        </Alert>
      )}
      <ApiErrorAlert error={definir.error} title={T.erroSalvar} />

      {podeEditar && (
        <BarraSalvarConfig
          mudou={sujo}
          onDescartar={() => {
            setRascunho(salvo);
            setTentou(false);
          }}
          rotuloSalvando={TEXTOS_CADASTRO.salvando}
          rotuloSalvar={T.salvar}
          salvando={definir.isPending}
        />
      )}
    </Form>
  );
}
