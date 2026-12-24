/**
 * @file Conteúdo do painel lateral da conversa (S2-E03, INB-04): a pessoa (nome, telefone e
 * "Abrir ficha"), as etiquetas da conversa, a pontuação da conversa (S2-E06, com o balão "Por que esta nota?"), as oportunidades abertas (funil, etapa, valor, link
 * do painel do negócio e o orçamento mais recente) e os próximos agendamentos. Cada bloco carrega
 * sozinho: um que falha mostra o próprio erro com "Tentar de novo" e os outros seguem. Sem
 * rolagem horizontal: tudo quebra linha. O botão "Enviar anamnese" (S2-E02) entra no
 * `EspacoDasAcoesDoPainel`, não aqui.
 */
import { useId, useState } from 'react';
import {
  BriefcaseBusiness,
  CalendarDays,
  ContactRound,
  Gauge,
  Pencil,
  Phone,
  Tags,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { StatusToast } from '@/components/status-toast';
import { TextoCortado } from '@/components/texto-cortado';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { ItemDeAgendamento } from '@/modules/agenda/components/item-de-agendamento';
import { useReservasDaPessoa } from '@/modules/agenda/hooks/use-reservas';
import { agendaDisponivel } from '@/modules/agenda/lib/agendamentos';
import { SeloPontuacao } from '@/modules/crm/components/selo-pontuacao';
import { usePontuacaoDaPessoa } from '@/modules/crm/hooks/use-pontuacao';
import { ABAS_LEAD } from '@/modules/crm/rotas';

import { useResumoDaPessoa } from '../hooks/use-painel-da-conversa';
import { podeEtiquetar } from '../lib/etiquetas';
import { caminhoDaFicha, nomeDaConversa, podeAbrirFicha } from '../lib/inbox';
import {
  AGENDAMENTOS_NO_PAINEL,
  blocosDoCrm,
  caminhoDoNegocio,
  extrasDoResumo,
  linhaDoOrcamento,
  OPORTUNIDADES_NO_PAINEL,
  podeEditarPessoa,
  telefoneDoPainel,
  valorDoNegocio,
} from '../lib/painel-da-conversa';
import { TEXTOS_PAINEL as T } from '../lib/painel-da-conversa-textos';
import { EdicaoDaPessoa } from './edicao-da-pessoa';
import { EspacoDasAcoesDoPainel } from './espacos-reservados';
import { EtiquetaChip } from './etiqueta-chip';
import { EtiquetasDaConversa } from './etiquetas-da-conversa';
import { PesquisaDoPainel } from './pesquisa-do-painel';
import { ResumoSobDemanda } from './resumo-sob-demanda';

/**
 * Um bloco do painel: título e conteúdo, com a região nomeada pelo título.
 *
 * @param {{ id: string, titulo: string, icone: import('lucide-react').LucideIcon,
 *   children: import('react').ReactNode }} props
 */
function Bloco({ id, titulo, icone: Icone, estado = '', children }) {
  const tituloId = useId();

  return (
    <section aria-labelledby={tituloId} className="grid min-w-0 gap-2" data-painel-bloco={id}>
      <h3
        className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
        id={tituloId}
      >
        <Icone aria-hidden="true" className="size-3.5" />
        {titulo}
      </h3>
      {/* Só anima quando `estado` muda: ao abrir o painel, quem entra é o painel. */}
      <TrocaDeConteudo chave={estado} className="grid min-w-0 gap-2">
        {children}
      </TrocaDeConteudo>
    </section>
  );
}

/** Estado que ensina: o que está vazio e o que fazer. @param {{ titulo: string, ajuda?: string }} props */
function Vazio({ titulo, ajuda }) {
  return (
    <div className="grid gap-0.5 rounded-lg border border-dashed border-border-strong/70 px-3 py-3 text-xs">
      <p className="font-medium text-foreground">{titulo}</p>
      {ajuda && <p className="text-muted-foreground">{ajuda}</p>}
    </div>
  );
}

/** @param {{ error: unknown, titulo: string, onTentar: () => void }} props */
function ErroDoBloco({ error, titulo, onTentar }) {
  return (
    <div className="grid gap-2" data-bloco-com-erro="">
      <ApiErrorAlert error={error} title={titulo} />
      <Button className="w-fit" onClick={onTentar} size="xs" type="button" variant="outline">
        {T.tentarDeNovo}
      </Button>
    </div>
  );
}

/** @param {{ rotulo: string }} props */
function CarregandoDoBloco({ rotulo }) {
  return (
    <div aria-busy="true" className="grid gap-2">
      <LoadingState inline label={rotulo} />
      <Skeleton className="h-14" />
    </div>
  );
}

/** Nome, telefone e o atalho para a ficha. @param {{ conversa: import('../api/inbox.api').Conversa }} props */
function BlocoDaPessoa({ conversa }) {
  const { user } = useAuth();
  const { search } = useLocation();
  const telefone = telefoneDoPainel(conversa.contato?.telefone);
  const nome = nomeDaConversa(conversa);
  const fichaPara = podeAbrirFicha(conversa, user)
    ? { pathname: caminhoDaFicha(conversa.pessoa.id), search }
    : null;
  const [editando, setEditando] = useState(false);
  const [aviso, setAviso] = useState('');
  const edita = podeEditarPessoa(conversa, user);

  return (
    <Bloco estado={String(editando)} icone={ContactRound} id="pessoa" titulo={T.pessoa.titulo}>
      {conversa.pessoa && editando ? (
        <EdicaoDaPessoa
          conversaId={conversa.id}
          onFechar={() => setEditando(false)}
          onSalvo={setAviso}
          pessoaId={conversa.pessoa.id}
        />
      ) : conversa.pessoa ? (
        <div className="surface-subtle grid min-w-0 gap-1.5 p-3">
          <p className="text-sm font-semibold wrap-anywhere">{conversa.pessoa.nome ?? nome}</p>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Phone aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="break-all tabular-nums" data-painel-telefone="">
              {telefone ?? T.pessoa.semTelefone}
            </span>
          </p>
          {(edita || fichaPara) && (
            <div className="mt-1 flex flex-wrap gap-1.5">
              {edita && (
                <Button
                  onClick={() => {
                    setAviso('');
                    setEditando(true);
                  }}
                  size="xs"
                  type="button"
                  variant="outline"
                >
                  <Pencil aria-hidden="true" data-icon="inline-start" />
                  {T.pessoa.editar}
                  <span className="sr-only"> {nome}</span>
                </Button>
              )}
              {fichaPara && (
                <Link className={buttonVariants({ variant: 'outline', size: 'xs' })} to={fichaPara}>
                  <ContactRound aria-hidden="true" data-icon="inline-start" />
                  {T.pessoa.abrirFicha}
                  <span className="sr-only"> de {nome}</span>
                </Link>
              )}
            </div>
          )}
        </div>
      ) : (
        <Vazio ajuda={T.pessoa.semPessoaAjuda} titulo={T.pessoa.semPessoaTitulo} />
      )}
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </Bloco>
  );
}

/** As etiquetas da conversa: editáveis para quem atende, só leitura para o MASTER. @param {{ conversa: object }} props */
function BlocoDeEtiquetas({ conversa }) {
  const { user } = useAuth();
  const etiquetas = conversa.etiquetas ?? [];

  // DONO e OPERADOR põem e tiram aqui (é o único lugar).
  if (podeEtiquetar(user?.role)) {
    return (
      <Bloco icone={Tags} id="etiquetas" titulo={T.etiquetas.titulo}>
        <EtiquetasDaConversa conversa={conversa} noPainel />
      </Bloco>
    );
  }

  return (
    <Bloco icone={Tags} id="etiquetas" titulo={T.etiquetas.titulo}>
      {etiquetas.length === 0 ? (
        <Vazio ajuda={T.etiquetas.vazioAjuda} titulo={T.etiquetas.vazio} />
      ) : (
        <>
          <ul className="flex flex-wrap gap-1.5">
            {etiquetas.map((etiqueta) => (
              <li key={etiqueta.id} className="min-w-0">
                <EtiquetaChip etiqueta={etiqueta} />
              </li>
            ))}
          </ul>
          <p className="text-2xs text-muted-foreground">{T.etiquetas.ajudaEdicao}</p>
        </>
      )}
    </Bloco>
  );
}

/** @param {{ oportunidade: import('../api/painel-da-conversa.api').OportunidadeDoResumo }} props */
function ItemDeOportunidade({ oportunidade }) {
  const valor = valorDoNegocio(oportunidade);
  const orcamento = linhaDoOrcamento(oportunidade.orcamento);

  return (
    <li className="surface-subtle grid min-w-0 gap-1 p-3" data-oportunidade={oportunidade.id}>
      <p className="text-sm font-medium wrap-anywhere">{oportunidade.funilNome}</p>
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        {oportunidade.etapaNome && (
          <Badge className="max-w-full" variant="outline">
            <TextoCortado className="truncate">{oportunidade.etapaNome}</TextoCortado>
          </Badge>
        )}
        <span className="font-medium tabular-nums">{valor ?? T.oportunidades.semValor}</span>
      </div>
      {oportunidade.orcamento && (
        <p className="text-xs wrap-anywhere text-muted-foreground" data-orcamento="">
          {T.oportunidades.orcamento} {orcamento}
        </p>
      )}
      <Link
        className="w-fit text-xs font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
        to={caminhoDoNegocio(oportunidade.id)}
      >
        {T.oportunidades.abrirNegocio}
        <span className="sr-only"> em {oportunidade.funilNome}</span>
      </Link>
    </li>
  );
}

/** @param {{ pessoaId: string }} props */
function BlocoDeOportunidades({ pessoaId }) {
  const consulta = useResumoDaPessoa(pessoaId);
  let corpo;

  if (consulta.isPending) {
    corpo = <CarregandoDoBloco rotulo={T.oportunidades.carregando} />;
  } else if (consulta.error) {
    corpo = (
      <ErroDoBloco
        error={consulta.error}
        onTentar={() => void consulta.refetch()}
        titulo={T.oportunidades.erro}
      />
    );
  } else if (consulta.data.oportunidades.length === 0) {
    corpo = <Vazio ajuda={T.oportunidades.vazioAjuda} titulo={T.oportunidades.vazio} />;
  } else {
    const extras = extrasDoResumo(consulta.data);

    corpo = (
      <>
        <ul className="grid gap-2">
          {consulta.data.oportunidades.slice(0, OPORTUNIDADES_NO_PAINEL).map((oportunidade) => (
            <ItemDeOportunidade key={oportunidade.id} oportunidade={oportunidade} />
          ))}
        </ul>
        {extras > 0 && (
          <p className="text-2xs text-muted-foreground">{T.oportunidades.maisNaFicha(extras)}</p>
        )}
      </>
    );
  }

  return (
    <Bloco
      estado={String(consulta.isPending)}
      icone={BriefcaseBusiness}
      id="oportunidades"
      titulo={T.oportunidades.titulo}
    >
      {corpo}
    </Bloco>
  );
}

/** A nota da conversa (S2-E06), com a explicação no balão. @param {{ pessoaId: string }} props */
function BlocoDaPontuacao({ pessoaId }) {
  const consulta = usePontuacaoDaPessoa(pessoaId);
  let corpo;

  if (consulta.isPending) {
    corpo = <CarregandoDoBloco rotulo={T.pontuacao.carregando} />;
  } else if (consulta.error) {
    corpo = (
      <ErroDoBloco
        error={consulta.error}
        onTentar={() => void consulta.refetch()}
        titulo={T.pontuacao.erro}
      />
    );
  } else if (!consulta.data) {
    corpo = <Vazio ajuda={T.pontuacao.vazioAjuda} titulo={T.pontuacao.vazio} />;
  } else {
    corpo = (
      <div className="grid min-w-0 justify-items-start gap-1.5">
        <SeloPontuacao pontuacao={consulta.data} />
        <p className="text-2xs text-muted-foreground">{T.pontuacao.ajuda}</p>
      </div>
    );
  }

  return (
    <Bloco
      estado={String(consulta.isPending)}
      icone={Gauge}
      id="pontuacao"
      titulo={T.pontuacao.titulo}
    >
      {corpo}
    </Bloco>
  );
}

/** @param {{ pessoaId: string, fichaPara: object | null }} props */
function BlocoDeAgendamentos({ pessoaId, fichaPara }) {
  const consulta = useReservasDaPessoa(pessoaId);
  let corpo;

  if (consulta.isPending) {
    corpo = <CarregandoDoBloco rotulo={T.agendamentos.carregando} />;
  } else if (consulta.error) {
    corpo = (
      <ErroDoBloco
        error={consulta.error}
        onTentar={() => void consulta.refetch()}
        titulo={T.agendamentos.erro}
      />
    );
  } else if (consulta.data.proximas.length === 0) {
    corpo = <Vazio ajuda={T.agendamentos.vazioAjuda} titulo={T.agendamentos.vazio} />;
  } else {
    corpo = (
      <ul className="grid gap-2">
        {consulta.data.proximas.slice(0, AGENDAMENTOS_NO_PAINEL).map((reserva) => (
          <ItemDeAgendamento
            key={reserva.id}
            compacto
            fuso={consulta.data.fuso}
            reserva={reserva}
          />
        ))}
      </ul>
    );
  }

  return (
    <Bloco
      estado={String(consulta.isPending)}
      icone={CalendarDays}
      id="agendamentos"
      titulo={T.agendamentos.titulo}
    >
      {corpo}
      {fichaPara && (
        <Link
          className="w-fit text-xs font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
          state={{ aba: ABAS_LEAD.AGENDAMENTOS }}
          to={fichaPara}
        >
          {T.agendamentos.verTodos}
        </Link>
      )}
    </Bloco>
  );
}

/**
 * O conteúdo do painel de uma conversa. Os blocos do CRM e da agenda só existem com o módulo
 * contratado e a pessoa ligada à conversa; sem eles, a pessoa e as etiquetas seguem.
 *
 * @param {{ conversa: import('../api/inbox.api').Conversa }} props
 */
export function PainelDaConversa({ conversa }) {
  const { user } = useAuth();
  const { search } = useLocation();
  const pessoaId = conversa.pessoa?.id ?? null;
  const comCrm = blocosDoCrm(conversa, user);
  const comAgenda = Boolean(pessoaId) && agendaDisponivel(user);
  const fichaPara = podeAbrirFicha(conversa, user)
    ? { pathname: caminhoDaFicha(pessoaId), search }
    : null;

  return (
    <div
      className="grid min-w-0 content-start gap-5 p-4 wrap-anywhere"
      data-painel-da-conversa={conversa.id}
    >
      <BlocoDaPessoa conversa={conversa} />
      <BlocoDeEtiquetas conversa={conversa} />
      <ResumoSobDemanda conversa={conversa} />
      <PesquisaDoPainel conversa={conversa} />
      {comCrm && <BlocoDaPontuacao pessoaId={pessoaId} />}
      {comCrm && <BlocoDeOportunidades pessoaId={pessoaId} />}
      {comAgenda && <BlocoDeAgendamentos fichaPara={fichaPara} pessoaId={pessoaId} />}
      <EspacoDasAcoesDoPainel conversa={conversa} />
    </div>
  );
}
