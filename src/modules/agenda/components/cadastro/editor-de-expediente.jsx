/**
 * @file Editor do expediente semanal de um recurso (S3-A01): sete dias, cada um com os turnos de
 * trabalho (a pausa é o espaço entre dois turnos), copiar um dia para outros, validação de
 * sobreposição antes de salvar e aviso de alterações não salvas.
 */
import { useEffect, useRef, useState } from 'react';
import { CalendarClock } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { CartaoDosDias, ErroQueAbre, HorarioDoDia } from '@/components/horario-do-dia';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { BarraSalvarConfig } from '@/modules/crm/components/barra-salvar-config';

import { useDefinirExpediente } from '../../hooks/use-cadastro';
import { TEXTOS_CADASTRO } from '../../lib/cadastro-textos';
import {
  copiarDia,
  corpoDoExpediente,
  DIAS_DA_SEMANA,
  DIAS_UTEIS,
  expedienteMudou,
  fimDoCampo,
  novaChaveDeTurno,
  pausasDoDia,
  proximoTurno,
  TODOS_OS_DIAS,
  validarExpediente,
} from '../../lib/expediente';

const T = TEXTOS_CADASTRO.expediente;

const PREFIXO = 'expediente';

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
  const focoPendente = useRef(null);
  const semNenhumTurno = TODOS_OS_DIAS.every((dia) => rascunho[dia].length === 0);

  useEffect(() => {
    onSujoChange(sujo);
  }, [sujo, onSujoChange]);

  useEffect(() => () => onSujoChange(false), [onSujoChange]);

  useEffect(() => {
    if (focoPendente.current) {
      document.getElementById(focoPendente.current)?.focus();
      focoPendente.current = null;
    }
  }, [rascunho]);

  const mudarDia = (dia, turnos, idParaFocar = null) => {
    focoPendente.current = idParaFocar;
    setRascunho((atual) => ({ ...atual, [dia]: turnos }));
    setTentou(false);
  };

  const mudarTurno = (dia, chave, mudanca) =>
    mudarDia(
      dia,
      rascunho[dia].map((turno) => (turno.chave === chave ? { ...turno, ...mudanca } : turno)),
    );

  function adicionar(dia) {
    const turno = proximoTurno(rascunho[dia]);

    mudarDia(dia, [...rascunho[dia], turno], `${PREFIXO}-inicio-${turno.chave}`);
  }

  function turnosDaLinha(dia) {
    const pausas = pausasDoDia(rascunho[dia]);

    return rascunho[dia].map(({ chave, inicio, fim }) => {
      const pausa = pausas.find((item) => item.inicio === fimDoCampo(fim));

      return {
        id: chave,
        inicio,
        fim,
        erro: validacao.turnos[chave],
        extra: pausa && T.pausa(pausa.inicio, pausa.fim),
      };
    });
  }

  async function salvar(evento) {
    evento.preventDefault();
    setTentou(true);

    if (!validacao.valido) {
      evento.currentTarget.querySelector('[aria-invalid="true"]')?.focus();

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
      {/* Sem `gap` entre o aviso e o cartão: o espaço vai dentro do painel, para sumir junto. */}
      <div className="grid">
        <Recolhivel aberto={semNenhumTurno && !sujo}>
          <div className="pb-3">
            <Alert variant="warning">
              <p className="text-foreground">{T.semExpedienteAviso}</p>
            </Alert>
          </div>
        </Recolhivel>

        <CartaoDosDias>
          {DIAS_DA_SEMANA.map(({ valor: dia, nome }) => (
            <HorarioDoDia
              dia={dia}
              key={dia}
              nome={nome}
              onAbrir={(aberto) => mudarDia(dia, aberto ? [proximoTurno([])] : [])}
              onAdicionar={() => adicionar(dia)}
              onCopiar={(destinos) => {
                setRascunho((atual) => copiarDia(atual, dia, destinos));
                setTentou(false);
              }}
              onMudar={(chave, mudanca) => mudarTurno(dia, chave, mudanca)}
              onRemover={(chave) =>
                mudarDia(
                  dia,
                  rascunho[dia].filter((turno) => turno.chave !== chave),
                  `${PREFIXO}-adicionar-${dia}`,
                )
              }
              passo={300}
              podeEditar={podeEditar}
              prefixo={PREFIXO}
              textos={{
                fechado: T.fechado,
                adicionar: T.adicionar,
                inicio: (numero) => `${T.inicio} · ${T.turno(numero)} de ${nome}`,
                fim: (numero) => `${T.fim} · ${T.turno(numero)} de ${nome}`,
                remover: (numero) => T.remover(nome, numero),
              }}
              turnos={turnosDaLinha(dia)}
            />
          ))}
          {podeEditar && (
            <div className="px-5 py-2.5">
              <Button
                className="h-auto min-h-8 py-1 text-left whitespace-normal"
                onClick={() => {
                  setRascunho(modeloComercial());
                  setTentou(false);
                }}
                size="sm"
                type="button"
                variant="outline"
              >
                <CalendarClock aria-hidden="true" data-icon="inline-start" />
                {T.modeloComercial}
              </Button>
            </div>
          )}
        </CartaoDosDias>

        <ErroQueAbre className="pt-3" message={validacao.geral} />
        <Recolhivel aberto={tentou && !validacao.valido}>
          <div className="pt-3">
            <Alert variant="destructive">
              <p role="alert">{T.corrija}</p>
            </Alert>
          </div>
        </Recolhivel>
        <Recolhivel aberto={Boolean(definir.error)}>
          <div className="pt-3">
            <ApiErrorAlert error={definir.error} title={T.erroSalvar} />
          </div>
        </Recolhivel>
      </div>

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
