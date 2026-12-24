/**
 * @file A agenda como lista (S2-B03): no celular, no lugar da grade. Cada coluna (recurso no dia,
 * ou dia na semana) vira uma seção com o expediente, os bloqueios e, em ordem de horário, os
 * agendamentos e os horários livres. Sem rolagem horizontal.
 */
import { Ban, Clock, Plus } from 'lucide-react';

import { ListaQueAbre, VazioOuLista } from '@/components/motion/lista-que-abre';
import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { TextoCortado } from '@/components/texto-cortado';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

import { TEXTOS_AGENDA as T } from '../lib/agenda-textos';
import { horaDosMinutos, rotuloDoDiaSemAno } from '../lib/calendario';
import {
  bloqueiosDoDia,
  expedienteDoDia,
  instanteDoMinuto,
  intervalosLivres,
  reservaAtiva,
  reservaNoDia,
} from '../lib/grade';
import { classesDoEstado, faixaDeHoras, textoDoEstado } from '../lib/reserva-visual';

const chaveDoItem = (item) =>
  item.tipo === 'reserva' ? item.reserva.id : `livre-${item.livre.inicio}`;

/** @param {import('../api/quadro.api').RecursoDoQuadro} recurso @param {object} dia */
function resumoDoExpediente(recurso, dia) {
  const turnos = expedienteDoDia(recurso, dia);

  return turnos.length === 0
    ? T.semExpediente
    : `${T.expediente}: ${turnos.map((turno) => `${horaDosMinutos(turno.inicio)} às ${horaDosMinutos(turno.fim)}`).join(' e ')}`;
}

/**
 * @param {{
 *   colunas: { chave: string, dia: object, recurso: object }[],
 *   visao: 'dia' | 'semana',
 *   quadro: import('../api/quadro.api').Quadro,
 *   comCanceladas: boolean,
 *   podeEditar: boolean,
 *   onAbrir: (reserva: object) => void,
 *   onNovo: (sugestao: { recursoId: string, instante: string }) => void,
 * }} props
 */
export function ListaDaAgenda({
  colunas,
  visao,
  quadro,
  comCanceladas,
  podeEditar,
  onAbrir,
  onNovo,
}) {
  const { fuso, reservas } = quadro;

  return (
    <div
      aria-label={T.listaDoDia}
      className="grid grid-cols-1 gap-4"
      data-lista-da-agenda=""
      role="region"
    >
      {colunas.map((coluna) => {
        const doRecurso = reservas.filter((reserva) => reserva.recursoId === coluna.recurso.id);
        const itens = [
          ...doRecurso
            .filter((reserva) => reservaNoDia(reserva, coluna.dia))
            .filter((reserva) => comCanceladas || reservaAtiva(reserva))
            .map((reserva) => ({
              tipo: 'reserva',
              ordem: Date.parse(reserva.inicio),
              reserva,
            })),
          ...intervalosLivres(coluna.recurso, doRecurso, coluna.dia).map((livre) => ({
            tipo: 'livre',
            ordem: Date.parse(instanteDoMinuto(coluna.dia, livre.inicio)),
            livre,
          })),
        ].sort((a, b) => a.ordem - b.ordem);
        const bloqueios = bloqueiosDoDia(coluna.recurso, coluna.dia);

        return (
          <section
            aria-labelledby={`lista-${coluna.chave}`}
            className="grid min-w-0 grid-cols-1 gap-2 rounded-xl border border-border bg-card p-3"
            key={coluna.chave}
          >
            <header className="grid gap-0.5">
              <h3
                className="text-sm font-semibold first-letter:uppercase"
                id={`lista-${coluna.chave}`}
              >
                {visao === 'semana' ? rotuloDoDiaSemAno(coluna.dia.data) : coluna.recurso.nome}
              </h3>
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock aria-hidden="true" className="size-3" />
                {visao === 'semana' ? `${coluna.recurso.nome} · ` : ''}
                {resumoDoExpediente(coluna.recurso, coluna.dia)}
              </p>
            </header>

            {bloqueios.map((bloqueio) => (
              <p
                className="flex items-center gap-1.5 rounded-md border border-destructive/30 bg-destructive/10 px-2 py-1 text-xs font-medium text-destructive"
                data-bloqueio={bloqueio.id}
                key={bloqueio.id}
              >
                <Ban aria-hidden="true" className="size-3.5 shrink-0" />
                <span className="min-w-0">
                  {T.tiposDeBloqueio[bloqueio.tipo] ?? T.bloqueado}
                  {bloqueio.motivo ? `: ${bloqueio.motivo}` : ''} ·{' '}
                  {horaDosMinutos(bloqueio.inicioMin)} às {horaDosMinutos(bloqueio.fimMin)}
                </span>
              </p>
            ))}

            <VazioOuLista
              aviso={
                <p className="rounded-md border border-dashed border-border-strong/70 px-3 py-3 text-center text-xs text-muted-foreground">
                  {T.semReservasTitulo}
                </p>
              }
              vazio={itens.length === 0}
            >
              <ListaQueAbre className="-mb-1.5" ordem={itens.map(chaveDoItem)}>
                {itens.map((item) =>
                  item.tipo === 'reserva' ? (
                    <ItemRecolhivel
                      as="li"
                      data-item-animado={chaveDoItem(item)}
                      key={chaveDoItem(item)}
                    >
                      <div className="pb-1.5">
                        <button
                          className={cn(
                            'flex w-full min-w-0 flex-col items-start gap-0.5 rounded-lg border px-3 py-2 text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/60',
                            classesDoEstado(item.reserva),
                          )}
                          data-reserva-id={item.reserva.id}
                          onClick={() => onAbrir(item.reserva)}
                          type="button"
                        >
                          <span className="flex w-full items-center justify-between gap-2">
                            <TextoCortado className="truncate font-semibold">
                              {item.reserva.pessoaNome || T.semNome}
                            </TextoCortado>
                            <span className="shrink-0 text-xs tabular-nums">
                              {faixaDeHoras(item.reserva, fuso)}
                            </span>
                          </span>
                          <span className="flex w-full items-center justify-between gap-2 text-xs opacity-80">
                            <TextoCortado className="truncate">
                              {[item.reserva.servicoNome, item.reserva.recursoNome]
                                .filter(Boolean)
                                .join(' · ')}
                            </TextoCortado>
                            <Badge variant="outline">{textoDoEstado(item.reserva)}</Badge>
                          </span>
                        </button>
                      </div>
                    </ItemRecolhivel>
                  ) : (
                    <ItemRecolhivel
                      as="li"
                      data-item-animado={chaveDoItem(item)}
                      key={chaveDoItem(item)}
                    >
                      <div className="pb-1.5">
                        <button
                          className="alvo-de-toque flex w-full items-center justify-between gap-2 rounded-lg border border-success/30 bg-success/5 px-3 py-1.5 text-left text-xs font-medium text-success outline-none focus-visible:ring-3 focus-visible:ring-ring/60 disabled:cursor-default"
                          data-livre={`${item.livre.inicio}-${item.livre.fim}`}
                          disabled={!podeEditar}
                          onClick={() =>
                            onNovo({
                              recursoId: coluna.recurso.id,
                              instante: instanteDoMinuto(coluna.dia, item.livre.inicio),
                            })
                          }
                          type="button"
                        >
                          <span>
                            {T.livre} · {horaDosMinutos(item.livre.inicio)} às{' '}
                            {horaDosMinutos(item.livre.fim)}
                          </span>
                          {podeEditar && (
                            <>
                              <Plus aria-hidden="true" className="size-4 shrink-0" />
                              <span className="sr-only">{T.novo}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </ItemRecolhivel>
                  ),
                )}
              </ListaQueAbre>
            </VazioOuLista>
          </section>
        );
      })}
    </div>
  );
}
