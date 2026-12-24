/**
 * @file A grade da agenda (S2-B03), feita com CSS grid, sem biblioteca de calendário. Colunas por
 * recurso (dia) ou por dia (semana); o fundo mostra o expediente, os bloqueios e os horários
 * livres, e os blocos mostram os agendamentos por estado. Papéis ARIA de grade (`grid`, `row`,
 * `columnheader`, `gridcell`); as setas andam entre os blocos, Enter abre, R remarca e C cancela.
 * Arrastar um bloco (só quem pode editar) pede outro horário: a decisão é do back e a tela mostra
 * a recusa; o mesmo caminho existe por teclado em "Remarcar".
 */
import { useCallback, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';

import { ItemPresente } from '@/components/motion/presenca';
import { TextoCortado } from '@/components/texto-cortado';
import { cn } from '@/lib/utils';

import { TEXTOS_AGENDA as T } from '../lib/agenda-textos';
import { formatarHora, podeMudarReserva } from '../lib/agendamentos';
import { TEXTOS_CADASTRO } from '../lib/cadastro-textos';
import { horaDosMinutos, rotuloCurtoDoDia } from '../lib/calendario';
import {
  bateEmOutraReserva,
  blocosDaColuna,
  bloqueiosDoDia,
  expedienteDoDia,
  faixaDaGrade,
  inicioDoSolto,
  instanteDoMinuto,
  intervalosLivres,
  minutoSobOPonteiro,
  posicaoNaFaixa,
  proximoBloco,
  reservaAtiva,
} from '../lib/grade';
import { BlocoDaReserva } from './bloco-da-reserva';

const TIPOS = TEXTOS_CADASTRO.recursos.tipos;

/** Altura de uma hora na grade (rem): a coluna cresce com a faixa mostrada. */
const REM_POR_HORA = 3.5;
const LIMIAR_DO_ARRASTO_PX = 6;
const MINUTOS_POR_HORA = 60;

const HACHURA = 'repeating-linear-gradient(135deg, currentColor 0 1px, transparent 1px 7px)';

/**
 * @param {{
 *   colunas: { chave: string, dia: object, recurso: object }[],
 *   visao: 'dia' | 'semana',
 *   quadro: import('../api/quadro.api').Quadro,
 *   comCanceladas: boolean,
 *   hoje: string,
 *   podeEditar: boolean,
 *   destacado?: string | null,
 *   onAbrir: (reserva: object) => void,
 *   onRemarcar: (reserva: object) => void,
 *   onCancelar: (reserva: object) => void,
 *   onMover: (reserva: object, destino: { inicio: string, fim: string, bate: boolean }) => void,
 *   onNovo: (sugestao: { recursoId: string, instante: string }) => void,
 * }} props
 */
export function GradeDaAgenda({
  colunas,
  visao,
  quadro,
  comCanceladas,
  hoje,
  podeEditar,
  destacado,
  onAbrir,
  onRemarcar,
  onCancelar,
  onMover,
  onNovo,
}) {
  const raiz = useRef(null);
  const colunasRef = useRef(new Map());
  const ignorarClique = useRef(false);
  const [focoId, setFocoId] = useState(null);
  const [arrasto, setArrasto] = useState(null);
  const { fuso, dias, reservas } = quadro;
  const faixa = faixaDaGrade({
    dias,
    recursos: [...new Set(colunas.map((coluna) => coluna.recurso))],
    reservas: reservas.filter((reserva) => comCanceladas || reservaAtiva(reserva)),
  });
  const alturaRem = ((faixa.fim - faixa.inicio) / MINUTOS_POR_HORA) * REM_POR_HORA;
  const horas = [];

  for (let minuto = faixa.inicio; minuto < faixa.fim; minuto += MINUTOS_POR_HORA) {
    horas.push(minuto);
  }

  const modelo = colunas.map((coluna) => {
    const doRecurso = reservas.filter((reserva) => reserva.recursoId === coluna.recurso.id);

    return {
      ...coluna,
      doRecurso,
      blocos: blocosDaColuna(doRecurso, coluna.dia, faixa, { comCanceladas }),
      expediente: expedienteDoDia(coluna.recurso, coluna.dia),
      bloqueios: bloqueiosDoDia(coluna.recurso, coluna.dia),
      livres: intervalosLivres(coluna.recurso, doRecurso, coluna.dia),
    };
  });
  const planos = modelo.flatMap((coluna, indice) =>
    coluna.blocos.map((bloco) => ({ id: bloco.reserva.id, coluna: indice, inicio: bloco.inicio })),
  );
  const focavel = focoId && planos.some((item) => item.id === focoId) ? focoId : planos[0]?.id;

  const focarBloco = useCallback((id) => {
    raiz.current?.querySelector(`[data-reserva-id="${id}"]`)?.focus();
  }, []);

  function aoTeclar(evento, reserva) {
    if (evento.altKey || evento.ctrlKey || evento.metaKey) {
      return;
    }

    if (evento.key.startsWith('Arrow')) {
      const proximo = proximoBloco(planos, reserva.id, evento.key);

      evento.preventDefault();

      if (proximo) {
        focarBloco(proximo);
      }

      return;
    }

    const tecla = evento.key.toLowerCase();

    if (podeEditar && podeMudarReserva(reserva) && reservaAtiva(reserva)) {
      if (tecla === 'r') {
        evento.preventDefault();
        onRemarcar(reserva);
      } else if (tecla === 'c' || evento.key === 'Delete') {
        evento.preventDefault();
        onCancelar(reserva);
      }
    }
  }

  function colunaSob(x, indiceOriginal) {
    // Na semana cada coluna é um dia: dá para soltar em outro dia. No dia cada coluna é um
    // recurso e a remarcação é sempre no mesmo recurso, então fica na coluna de origem.
    if (visao !== 'semana') {
      return indiceOriginal;
    }

    const achada = modelo.findIndex((coluna) => {
      const caixa = colunasRef.current.get(coluna.chave)?.getBoundingClientRect();

      return caixa && x >= caixa.left && x < caixa.right;
    });

    if (achada >= 0) {
      return achada;
    }

    const primeira = colunasRef.current.get(modelo[0].chave)?.getBoundingClientRect();

    return primeira && x < primeira.left ? 0 : modelo.length - 1;
  }

  function aoPressionar(evento, reserva) {
    if (
      !podeEditar ||
      evento.button !== 0 ||
      !reservaAtiva(reserva) ||
      !podeMudarReserva(reserva)
    ) {
      return;
    }

    const indiceOriginal = modelo.findIndex(
      (coluna) =>
        coluna.recurso.id === reserva.recursoId &&
        coluna.blocos.some((bloco) => bloco.reserva.id === reserva.id),
    );
    const caixaDoBloco = evento.currentTarget.getBoundingClientRect();
    const pegada = evento.clientY - caixaDoBloco.top;
    const origem = { x: evento.clientX, y: evento.clientY };
    const duracao = Math.round((Date.parse(reserva.fim) - Date.parse(reserva.inicio)) / 60_000);
    let arrastando = false;
    let alvo = null;

    function calcular(e) {
      const indice = colunaSob(e.clientX, indiceOriginal);
      const coluna = modelo[indice];
      const caixa = colunasRef.current.get(coluna.chave)?.getBoundingClientRect();

      if (!caixa) {
        return null;
      }

      const minuto = inicioDoSolto(
        {
          minuto: minutoSobOPonteiro(
            { y: e.clientY - pegada, topo: caixa.top, altura: caixa.height },
            faixa,
          ),
          duracao,
        },
        faixa,
      );
      const inicio = instanteDoMinuto(coluna.dia, minuto);
      const fim = new Date(Date.parse(inicio) + duracao * 60_000).toISOString();

      return {
        chave: coluna.chave,
        minuto,
        duracao,
        inicio,
        fim,
        bate: bateEmOutraReserva({ inicio, fim }, coluna.doRecurso, reserva.id),
      };
    }

    function aoMover(e) {
      if (
        !arrastando &&
        Math.hypot(e.clientX - origem.x, e.clientY - origem.y) < LIMIAR_DO_ARRASTO_PX
      ) {
        return;
      }

      arrastando = true;
      alvo = calcular(e);
      setArrasto(alvo ? { id: reserva.id, ...alvo } : { id: reserva.id });
    }

    function aoSoltar() {
      window.removeEventListener('pointermove', aoMover);
      window.removeEventListener('pointerup', aoSoltar);
      window.removeEventListener('pointercancel', aoCancelar);
      setArrasto(null);

      if (!arrastando) {
        return;
      }

      // O clique que o navegador dispara depois do arraste não abre o detalhe.
      ignorarClique.current = true;

      window.setTimeout(() => {
        ignorarClique.current = false;
      }, 0);

      if (alvo && alvo.inicio !== reserva.inicio) {
        onMover(reserva, { inicio: alvo.inicio, fim: alvo.fim, bate: alvo.bate });
      }
    }

    function aoCancelar() {
      alvo = null;
      aoSoltar();
    }

    window.addEventListener('pointermove', aoMover);
    window.addEventListener('pointerup', aoSoltar);
    window.addEventListener('pointercancel', aoCancelar);
  }

  const estiloDasColunas = {
    gridTemplateColumns: `3.25rem repeat(${modelo.length}, minmax(7.5rem, 1fr))`,
  };

  return (
    <div
      aria-colcount={modelo.length + 1}
      aria-label={`${T.grade} ${visao === 'semana' ? T.porDia : T.porRecurso}`}
      aria-rowcount={2}
      className="overflow-x-auto rounded-xl border border-border bg-card"
      data-grade-da-agenda=""
      ref={raiz}
      role="grid"
    >
      <div className="min-w-fit">
        <div
          className="sticky top-0 z-30 grid border-b border-border bg-card"
          role="row"
          style={estiloDasColunas}
        >
          <div aria-hidden="true" role="presentation" />
          {modelo.map((coluna) => {
            const ehHoje = coluna.dia.data === hoje;

            return (
              <div
                className={cn(
                  'min-w-0 border-l border-border px-2 py-2 text-center',
                  ehHoje && 'bg-primary/5',
                )}
                key={coluna.chave}
                role="columnheader"
              >
                <TextoCortado
                  as="p"
                  quebrarNoToque={false}
                  className="truncate text-sm font-semibold"
                >
                  {visao === 'semana' ? rotuloCurtoDoDia(coluna.dia.data) : coluna.recurso.nome}
                </TextoCortado>
                <TextoCortado
                  as="p"
                  quebrarNoToque={false}
                  className="truncate text-xs text-muted-foreground"
                >
                  {visao === 'semana'
                    ? coluna.recurso.nome
                    : (TIPOS[coluna.recurso.tipo] ?? coluna.recurso.tipo)}
                  {ehHoje && visao === 'semana' ? ' · hoje' : ''}
                </TextoCortado>
              </div>
            );
          })}
        </div>

        <div className="grid" role="row" style={estiloDasColunas}>
          <div
            aria-hidden="true"
            className="relative"
            role="presentation"
            style={{ height: `${alturaRem}rem` }}
          >
            {horas.map((minuto) => (
              <span
                className="absolute right-1.5 -translate-y-1/2 text-2xs text-muted-foreground tabular-nums first:translate-y-0"
                key={minuto}
                style={{ top: `${((minuto - faixa.inicio) / (faixa.fim - faixa.inicio)) * 100}%` }}
              >
                {horaDosMinutos(minuto)}
              </span>
            ))}
          </div>

          {modelo.map((coluna) => {
            const fantasma = arrasto?.chave === coluna.chave ? arrasto : null;
            const posicaoDoFantasma = fantasma?.inicio
              ? posicaoNaFaixa(
                  { inicio: fantasma.minuto, fim: fantasma.minuto + fantasma.duracao },
                  faixa,
                )
              : null;

            return (
              <div
                className="relative border-l border-border"
                data-coluna={coluna.chave}
                key={coluna.chave}
                ref={(no) => {
                  if (no) {
                    colunasRef.current.set(coluna.chave, no);
                  } else {
                    colunasRef.current.delete(coluna.chave);
                  }
                }}
                role="gridcell"
                style={{ height: `${alturaRem}rem` }}
              >
                {/* Fora do expediente: hachura leve; dentro, o fundo do cartão. */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 text-muted-foreground/25"
                  style={{ backgroundImage: HACHURA }}
                />
                {coluna.expediente.map((turno) => {
                  const { topo, altura } = posicaoNaFaixa(turno, faixa);

                  return (
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 bg-card"
                      data-expediente=""
                      key={`${turno.inicio}-${turno.fim}`}
                      style={{ top: `${topo}%`, height: `${altura}%` }}
                    />
                  );
                })}
                {horas.map((minuto) => (
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 border-t border-border/60"
                    key={minuto}
                    style={{
                      top: `${((minuto - faixa.inicio) / (faixa.fim - faixa.inicio)) * 100}%`,
                    }}
                  />
                ))}
                {coluna.livres.map((livre) => {
                  const { topo, altura } = posicaoNaFaixa(livre, faixa);
                  const quando = `${horaDosMinutos(livre.inicio)} às ${horaDosMinutos(livre.fim)}`;

                  return (
                    <button
                      aria-label={
                        podeEditar
                          ? `${T.livre} das ${quando}, ${coluna.recurso.nome}. ${T.novo}`
                          : `${T.livre} das ${quando}, ${coluna.recurso.nome}`
                      }
                      className={cn(
                        'absolute inset-x-0 bg-success/10 text-left text-2xs text-success outline-none focus-visible:ring-3 focus-visible:ring-ring/60',
                        podeEditar ? 'cursor-pointer hover:bg-success/20' : 'cursor-default',
                      )}
                      data-livre={`${livre.inicio}-${livre.fim}`}
                      disabled={!podeEditar}
                      key={`${livre.inicio}-${livre.fim}`}
                      onClick={() =>
                        onNovo({
                          recursoId: coluna.recurso.id,
                          instante: instanteDoMinuto(coluna.dia, livre.inicio),
                        })
                      }
                      style={{ top: `${topo}%`, height: `${altura}%` }}
                      tabIndex={-1}
                      type="button"
                    >
                      <span className="sr-only">{T.livre}</span>
                    </button>
                  );
                })}
                {coluna.bloqueios.map((bloqueio) => {
                  const { topo, altura } = posicaoNaFaixa(
                    { inicio: bloqueio.inicioMin, fim: bloqueio.fimMin },
                    faixa,
                  );
                  const nome = T.tiposDeBloqueio[bloqueio.tipo] ?? T.bloqueado;

                  return (
                    <div
                      aria-label={`${nome}${bloqueio.motivo ? `: ${bloqueio.motivo}` : ''}, das ${horaDosMinutos(bloqueio.inicioMin)} às ${horaDosMinutos(bloqueio.fimMin)}`}
                      className="absolute inset-x-0 z-[5] overflow-hidden border-y border-destructive/30 bg-destructive/10 px-1 py-0.5 text-2xs font-medium text-destructive"
                      data-bloqueio={bloqueio.id}
                      key={bloqueio.id}
                      role="note"
                      style={{ top: `${topo}%`, height: `${altura}%` }}
                    >
                      <TextoCortado quebrarNoToque={false} className="block truncate">
                        {nome}
                        {bloqueio.motivo ? `: ${bloqueio.motivo}` : ''}
                      </TextoCortado>
                    </div>
                  );
                })}
                <AnimatePresence initial={false}>
                  {coluna.blocos.map((bloco) => (
                    // O bloco é absoluto: o invólucro não ocupa lugar e só esmaece quem sai.
                    <ItemPresente deslocar={false} key={bloco.reserva.id}>
                      <BlocoDaReserva
                        arrastando={arrasto?.id === bloco.reserva.id}
                        arrastavel={
                          podeEditar &&
                          reservaAtiva(bloco.reserva) &&
                          podeMudarReserva(bloco.reserva)
                        }
                        bloco={bloco}
                        fuso={fuso}
                        onAbrir={(reserva) => {
                          if (!ignorarClique.current) {
                            onAbrir(reserva);
                          }
                        }}
                        onFoco={setFocoId}
                        onPonteiro={aoPressionar}
                        onTecla={aoTeclar}
                        tabIndex={bloco.reserva.id === focavel ? 0 : -1}
                      />
                    </ItemPresente>
                  ))}
                </AnimatePresence>
                {/* Realce por cima do bloco novo ou remarcado; não recebe clique. */}
                {coluna.blocos
                  .filter((bloco) => bloco.reserva.id === destacado)
                  .map((bloco) => (
                    <div
                      aria-hidden="true"
                      className="flow-destaque pointer-events-none absolute z-20 rounded-md"
                      data-destaque=""
                      key={bloco.reserva.id}
                      style={{
                        top: `${bloco.topo}%`,
                        height: `${bloco.altura}%`,
                        left: `calc(${(bloco.coluna * 100) / bloco.colunas}% + 2px)`,
                        width: `calc(${100 / bloco.colunas}% - 4px)`,
                      }}
                    />
                  ))}
                {posicaoDoFantasma && (
                  <div
                    aria-hidden="true"
                    className={cn(
                      'pointer-events-none absolute inset-x-1 z-20 rounded-md border-2 border-dashed px-1.5 py-0.5 text-xs font-semibold',
                      fantasma.bate
                        ? 'border-destructive bg-destructive/15 text-destructive'
                        : 'border-primary bg-primary/15 text-primary',
                    )}
                    data-fantasma=""
                    style={{
                      top: `${posicaoDoFantasma.topo}%`,
                      height: `${posicaoDoFantasma.altura}%`,
                    }}
                  >
                    {formatarHora(fantasma.inicio, fuso)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
