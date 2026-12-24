/**
 * @file Os painéis do Início, um por assunto: conversas, negócios atrasados, leads esfriando, agenda,
 * funil e quadros.
 */
import {
  CalendarClock,
  CalendarDays,
  Clock,
  Eye,
  Filter,
  Inbox,
  KanbanSquare,
  Snowflake,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { TextoCortado } from '@/components/texto-cortado';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { ESTADOS_DA_RESERVA, ROTAS_AGENDA } from '@/modules/agenda/constants';
import { formatarHora } from '@/modules/agenda/lib/agendamentos';
import { hojeNoFuso } from '@/modules/agenda/lib/calendario';
import { ROTAS_ATENDIMENTO } from '@/modules/atendimento/constants';
import { SeloDoSla } from '@/modules/atendimento/inbox/components/selo-do-sla';
import { caminhoDaLista, linkDaConversa } from '@/modules/atendimento/inbox/lib/filtros';
import { nomeDaConversa, resumoDaUltima } from '@/modules/atendimento/inbox/lib/inbox';
import { formatarMoeda } from '@/modules/crm/lib/formatadores';
import { textoEsfriando } from '@/modules/crm/lib/inatividade';
import { ROTAS_CRM } from '@/modules/crm/rotas';
import { getInitials } from '@/modules/shell/lib/user-initials';

import { textoDoAtraso, textoHaQuanto, TEXTOS_INICIO as T } from '../lib/inicio-textos';
import { diasDeAtraso, esperaDesde, minutosDesde } from '../lib/painel-do-dia';
import { ItemDoPainel, Painel } from './painel';

const idsDe = (itens) => itens.map(({ id }) => id);

/** Título e detalhe de uma linha, os dois cortados com "…". */
function Textos({ titulo, detalhe }) {
  return (
    <span className="grid max-w-full min-w-0 flex-1 gap-0.5">
      <TextoCortado className="block truncate text-sm font-medium">{titulo}</TextoCortado>
      {detalhe && (
        <TextoCortado className="block truncate text-xs text-muted-foreground">
          {detalhe}
        </TextoCortado>
      )}
    </span>
  );
}

export function PainelDeConversas({ leitura, agora, ...props }) {
  const filtro = leitura.prioridade?.filtro ?? null;

  return (
    <Painel
      {...props}
      acao={{ to: caminhoDaLista(ROTAS_ATENDIMENTO.INBOX, filtro), rotulo: T.conversas.acao }}
      icone={Inbox}
      ids={idsDe(leitura.itens)}
      leitura={leitura}
      linhasEmEspera={5}
      titulo={T.conversas.titulo}
      vazio={T.conversas.vazio}
    >
      {leitura.itens.map((conversa) => {
        const nome = nomeDaConversa(conversa);
        const minutos = minutosDesde(esperaDesde(conversa), agora);

        return (
          <ItemDoPainel
            key={conversa.id}
            to={`${ROTAS_ATENDIMENTO.INBOX}${linkDaConversa(conversa.id, filtro)}`}
          >
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-full border border-border bg-surface text-xs font-semibold text-muted-foreground"
            >
              {getInitials(nome)}
            </span>
            {/* No celular o selo desce para a linha de baixo: ao lado, ele espremia o nome. */}
            <span className="flex min-w-0 flex-1 flex-col items-start gap-1 @lg:flex-row @lg:items-center @lg:gap-3">
              <Textos detalhe={resumoDaUltima(conversa.ultimaMensagem)} titulo={nome} />
              <SeloDoSla sla={conversa.sla} />
            </span>
            {minutos !== null && (
              <span className="shrink-0 text-right text-xs text-muted-foreground tabular-nums">
                <span className="sr-only">{T.conversas.esperando} </span>
                {textoHaQuanto(minutos)}
              </span>
            )}
          </ItemDoPainel>
        );
      })}
    </Painel>
  );
}

export function PainelDeVencidos({ leitura, agora, fuso, soMeus, to, ...props }) {
  const hoje = hojeNoFuso(fuso, new Date(agora));

  return (
    <Painel
      {...props}
      acao={{ to, rotulo: T.vencidos.acao }}
      icone={CalendarClock}
      ids={idsDe(leitura.itens)}
      leitura={leitura}
      titulo={soMeus ? T.vencidos.tituloMeus : T.vencidos.titulo}
      vazio={T.vencidos.vazio}
    >
      {leitura.itens.map((negocio) => {
        const dias = diasDeAtraso(negocio.dataPrevistaFechamento, hoje);

        return (
          <ItemDoPainel key={negocio.id} to={ROTAS_CRM.lead(negocio.leadId)}>
            <Textos
              detalhe={[dias && textoDoAtraso(dias), negocio.statusLabel]
                .filter(Boolean)
                .join(' · ')}
              titulo={negocio.pessoa || T.semNome}
            />
            {typeof negocio.valor === 'number' && (
              <span className="shrink-0 text-sm font-medium tabular-nums">
                {formatarMoeda(negocio.valor)}
              </span>
            )}
          </ItemDoPainel>
        );
      })}
    </Painel>
  );
}

export function PainelDeEsfriando({ leitura, agora, soMeus, to, ...props }) {
  return (
    <Painel
      {...props}
      acao={{ to, rotulo: T.esfriando.acao }}
      icone={Snowflake}
      ids={idsDe(leitura.itens)}
      leitura={leitura}
      titulo={soMeus ? T.esfriando.tituloMeus : T.esfriando.titulo}
      vazio={T.esfriando.vazio}
    >
      {leitura.itens.map((lead) => (
        <ItemDoPainel key={lead.id} to={ROTAS_CRM.lead(lead.id)}>
          <Textos
            detalhe={textoEsfriando(lead.esfriando_desde, new Date(agora))}
            titulo={lead.nome || T.semNome}
          />
        </ItemDoPainel>
      ))}
    </Painel>
  );
}

export function PainelDaAgenda({ leitura, linhas, ...props }) {
  const visiveis = leitura.proximas.slice(0, linhas);

  return (
    <Painel
      {...props}
      acao={{ to: ROTAS_AGENDA.RAIZ, rotulo: T.agenda.acao }}
      icone={CalendarDays}
      ids={idsDe(visiveis)}
      leitura={leitura}
      titulo={T.agenda.titulo}
      vazio={leitura.total > 0 ? T.agenda.terminou : T.agenda.vazio}
    >
      {visiveis.map((reserva) => (
        <ItemDoPainel key={reserva.id} to={ROTAS_AGENDA.RAIZ}>
          <span className="w-11 shrink-0 text-sm font-semibold tabular-nums">
            {formatarHora(reserva.inicio, leitura.fuso)}
          </span>
          <Textos
            detalhe={[reserva.servicoNome, reserva.recursoNome].filter(Boolean).join(' · ')}
            titulo={reserva.pessoaNome || T.semNome}
          />
          {reserva.emAndamento ? (
            <Badge variant="info">{T.agenda.emAndamento}</Badge>
          ) : (
            reserva.estado === ESTADOS_DA_RESERVA.PENDENTE && (
              <Badge variant="warning">{T.agenda.aConfirmar}</Badge>
            )
          )}
        </ItemDoPainel>
      ))}
    </Painel>
  );
}

export function PainelDoFunil({ leitura, ...props }) {
  const { funil, etapas, total } = leitura;
  const visiveis = total > 0 ? etapas : [];

  return (
    <Painel
      {...props}
      acao={{ to: funil ? ROTAS_CRM.quadro(funil.id) : ROTAS_CRM.NEGOCIOS, rotulo: T.funil.acao }}
      icone={Filter}
      ids={visiveis.map(({ key }) => key)}
      leitura={leitura}
      listaClassName="border-t border-border py-2 empty:hidden"
      titulo={T.funil.titulo(funil?.nome)}
      vazio={T.funil.vazio}
    >
      {visiveis.map(({ key, label, quantidade, proporcao }) => (
        <ItemDoPainel className="min-h-9 border-t-0 py-1" key={key}>
          <TextoCortado className="block w-2/5 truncate text-sm">{label}</TextoCortado>
          <span aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
            <span
              className="flow-cresce block h-full rounded-full bg-primary"
              style={{ width: `${Math.round(proporcao * 100)}%` }}
            />
          </span>
          <span className="w-8 shrink-0 text-right text-sm font-medium tabular-nums">
            {quantidade}
            <span className="sr-only"> {T.funil.negocios(quantidade)}</span>
          </span>
        </ItemDoPainel>
      ))}
    </Painel>
  );
}

/** @param {{ recente: boolean, funil: boolean, board: object | null }} quadro */
function detalheDoQuadro({ recente, funil, board }) {
  if (recente) {
    return `${T.quadros.recente} · ${funil ? T.quadros.funil : T.quadros.tarefas}`;
  }

  if (funil) {
    return T.quadros.funil;
  }

  return board?.canEdit === false
    ? T.quadros.somenteLeitura
    : T.quadros.participantes(board?.totalParticipantes ?? 0);
}

/** @param {{ recente: boolean, board: object | null }} quadro */
function iconeDoQuadro({ recente, board }) {
  if (recente) {
    return Clock;
  }

  return board?.canEdit === false ? Eye : KanbanSquare;
}

export function PainelDeQuadros({ leitura, quadros, podeCriar, ...props }) {
  return (
    <Painel
      {...props}
      acao={quadros.length > 0 ? { to: '/kanban', rotulo: T.quadros.acao } : null}
      icone={KanbanSquare}
      ids={idsDe(quadros)}
      leitura={leitura}
      // Em colunas, a divisória pararia no meio da linha: lá os itens ficam sem ela.
      listaClassName="grid grid-cols-1 empty:hidden @2xl:grid-cols-2 @2xl:border-t @2xl:border-border @2xl:p-2 @5xl:grid-cols-3 @2xl:[&_a]:rounded-lg @2xl:[&_a]:border-t-0 @2xl:[&_a]:px-2"
      titulo={T.quadros.titulo}
      vazio={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="min-w-0 flex-1 basis-48">
            {podeCriar ? T.quadros.vazioGestao : T.quadros.vazio}
          </span>
          {podeCriar && (
            <Link className={buttonVariants({ size: 'sm' })} to="/kanban?novo=1">
              {T.quadros.criar}
            </Link>
          )}
        </div>
      }
    >
      {quadros.map((quadro) => {
        const Icone = iconeDoQuadro(quadro);

        return (
          <ItemDoPainel key={quadro.id} to={quadro.to}>
            <span
              aria-hidden="true"
              className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"
            >
              <Icone className="size-4" />
            </span>
            <Textos detalhe={detalheDoQuadro(quadro)} titulo={quadro.nome} />
          </ItemDoPainel>
        );
      })}
    </Painel>
  );
}
