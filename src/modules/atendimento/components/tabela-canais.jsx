/**
 * @file Tabela de canais WhatsApp configurados na empresa, com edição, troca de estado e a qualidade
 * do número na Meta (S3-D04).
 */
import { useId } from 'react';
import { Link2, MoreHorizontal, Pencil, Power, PowerOff } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { TextoCortado } from '@/components/texto-cortado';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableColumnsHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { ROLES } from '@/lib/roles';
import { cn } from '@/lib/utils';

import { ATENDIMENTO_FEATURES, ESTADOS_CANAL } from '../constants';
import { useConfiguracaoBot } from '../hooks/use-bot';
import {
  useAtualizarCanal,
  useDefinirFilaDoCanal,
  useQualidadeDosCanais,
} from '../hooks/use-canais';
import { useFilas } from '../hooks/use-equipes';
import { acoesDeEstado, erroDoCanal, rotuloDaAcao } from '../lib/canais';
import { TEXTOS_CANAIS as T, TEXTOS_VINCULO_DO_CANAL as TV } from '../lib/canais-textos';
import { TEXTOS_LINK_WHATSAPP as TL } from '../lib/link-whatsapp-textos';
import { qualidadePorCanal, TEXTOS_QUALIDADE as TQ } from '../lib/qualidade-do-numero';
import { caminhoDaSecaoAtendimento } from '../lib/secoes-configuracoes';
import { QualidadeDoCanal } from './qualidade-do-canal';
import { SeloEstadoCanal } from './selo-estado-canal';

/** No celular a linha vira um cartão: as células quebram de linha e nada rola de lado. */
const CELULA_NO_CELULAR = 'max-md:p-0 max-md:whitespace-normal';

/** S3-C06: a fila do número. O DONO escolhe; os demais só leem. */
function FilaDoCanal({ canal, filas, podeVincular, onAviso }) {
  const definir = useDefinirFilaDoCanal();
  const erroId = useId();
  const atual = filas.find((fila) => fila.id === canal.filaId);

  if (!podeVincular) {
    return <span className="text-sm">{atual?.nome ?? TV.filaPadrao}</span>;
  }

  function mudar(evento) {
    onAviso('');

    definir.mutate(
      { id: canal.id, filaId: evento.target.value || null },
      { onSuccess: () => onAviso(TV.filaAtualizada) },
    );
  }

  return (
    <div className="grid gap-1">
      <NativeSelect
        aria-describedby={definir.error ? erroId : undefined}
        aria-label={TV.filaDoCanal(canal.nome)}
        disabled={definir.isPending}
        onChange={mudar}
        value={(definir.isPending ? definir.variables.filaId : canal.filaId) ?? ''}
        wrapperClassName="min-w-36 md:min-w-0"
      >
        <option value="">{TV.filaPadrao}</option>
        {filas.map((fila) => (
          <option key={fila.id} value={fila.id}>
            {fila.nome}
          </option>
        ))}
      </NativeSelect>
      {definir.error && (
        <p className="flow-aparece text-xs text-destructive" id={erroId} role="alert">
          {definir.error.fields?.filaId?.[0] ?? TV.erroFila}
        </p>
      )}
    </div>
  );
}

/** O bot responde neste número? Precisa da chave geral e da do canal (CFG-02). */
function BotDoCanal({ canal, configuracao }) {
  const doCanal = configuracao.canais?.find((item) => item.id === canal.id);

  if (!doCanal) {
    return <span className="text-muted-foreground">—</span>;
  }

  let rotulo = TV.botResponde;

  if (!doCanal.ligado) {
    rotulo = TV.botDesligadoNoCanal;
  } else if (!configuracao.ligado) {
    rotulo = TV.botDesligadoNoGeral;
  }

  return (
    <div className="flex flex-wrap items-center gap-2" data-bot-do-canal={canal.id}>
      <Badge variant={rotulo === TV.botResponde ? 'secondary' : 'outline'}>{rotulo}</Badge>
      <Link
        aria-label={TV.configurarBotDoCanal(canal.nome)}
        className="text-xs font-medium text-primary underline-offset-4 hover:underline"
        to={caminhoDaSecaoAtendimento('bot')}
      >
        {TV.configurarBot}
      </Link>
    </div>
  );
}

/** Qualidade, fila e bot chegam em consultas próprias: a coluna já está lá, esperando. */
function AindaSemResposta({ falhou }) {
  return falhou ? (
    <span className="text-muted-foreground">—</span>
  ) : (
    <Skeleton className="h-5 w-20 max-w-full rounded-full" />
  );
}

function LinhaCanal({
  canal,
  colunas,
  falhas,
  filas,
  podeVincular,
  bot,
  qualidade,
  podeRetomar,
  onEditar,
  onGerarLink,
  onAviso,
}) {
  const atualizar = useAtualizarCanal();
  const erroId = useId();
  const { porCampo, geral } = erroDoCanal(atualizar.error);
  const mensagemErro = porCampo.estado ?? Object.values(porCampo)[0] ?? geral?.message;
  const descricao = mensagemErro ? erroId : undefined;

  function mudarPara(estado) {
    atualizar.reset();
    onAviso('');

    atualizar.mutate(
      { id: canal.id, parcial: { estado } },
      {
        onSuccess: () => onAviso(estado === ESTADOS_CANAL.ATIVO ? T.ativado : T.desativado),
      },
    );
  }

  return (
    <TableRow
      className="max-md:relative max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-3 max-md:gap-y-2 max-md:p-3"
      data-item-animado={canal.id}
    >
      {/* No celular o `pr-12` guarda o lugar do "⋯", que fica no canto do cartão. */}
      <TableCell
        className={cn(
          'font-medium whitespace-normal max-md:w-full max-md:pr-12',
          'max-md:py-0 max-md:pl-0',
        )}
      >
        <button
          type="button"
          onClick={() => onEditar(canal)}
          className="max-w-full cursor-pointer rounded-sm text-left outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <TextoCortado className="line-clamp-2 whitespace-normal wrap-anywhere">
            {canal.nome}
          </TextoCortado>
        </button>
      </TableCell>
      <TableCell className={cn('tabular-nums', CELULA_NO_CELULAR)}>
        {canal.numeroExibicao || '—'}
      </TableCell>
      <TableCell className={CELULA_NO_CELULAR}>
        <SeloEstadoCanal estado={canal.estado} />
        {!canal.tokenConfigurado && <p className="mt-1 text-xs text-destructive">{T.faltaToken}</p>}
      </TableCell>
      {colunas.has('qualidade') && (
        <TableCell className={CELULA_NO_CELULAR}>
          {qualidade ? (
            <QualidadeDoCanal
              canal={canal}
              estado={qualidade.get(canal.id)}
              onAviso={onAviso}
              podeRetomar={podeRetomar}
            />
          ) : (
            <AindaSemResposta falhou={falhas.qualidade} />
          )}
        </TableCell>
      )}
      {colunas.has('fila') && (
        <TableCell className={cn(CELULA_NO_CELULAR, 'max-md:w-full')}>
          {filas ? (
            <FilaDoCanal
              canal={canal}
              filas={filas}
              onAviso={onAviso}
              podeVincular={podeVincular}
            />
          ) : (
            <AindaSemResposta falhou={falhas.fila} />
          )}
        </TableCell>
      )}
      {colunas.has('bot') && (
        <TableCell className={cn(CELULA_NO_CELULAR, 'max-md:w-full')}>
          {bot ? (
            <BotDoCanal canal={canal} configuracao={bot} />
          ) : (
            <AindaSemResposta falhou={falhas.bot} />
          )}
        </TableCell>
      )}
      <TableCell className="text-right max-md:absolute max-md:top-2 max-md:right-2 max-md:p-0">
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-describedby={descricao}
            aria-label={`Ações do número ${canal.nome}`}
            disabled={atualizar.isPending}
            className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
          >
            <MoreHorizontal aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 ring-border">
            <DropdownMenuItem onClick={() => onEditar(canal)}>
              <Pencil aria-hidden="true" />
              {T.editar}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onGerarLink(canal)}>
              <Link2 aria-hidden="true" />
              {TL.acao}
            </DropdownMenuItem>
            {acoesDeEstado(canal).map((estado) => (
              <DropdownMenuItem key={estado} onClick={() => mudarPara(estado)}>
                {estado === ESTADOS_CANAL.ATIVO ? (
                  <Power aria-hidden="true" />
                ) : (
                  <PowerOff aria-hidden="true" />
                )}
                {rotuloDaAcao(estado)}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        {mensagemErro && (
          <p
            className="flow-aparece mt-1.5 text-right text-xs text-destructive"
            id={erroId}
            role="alert"
          >
            {mensagemErro}
          </p>
        )}
      </TableCell>
    </TableRow>
  );
}

/**
 * @param {{
 *   canais: import('../api/canais.api').Canal[],
 *   modelo: import('@/lib/colunas-da-tabela').ModeloDaTabela,
 *   onEditar: (canal: import('../api/canais.api').Canal) => void,
 *   onGerarLink: (canal: import('../api/canais.api').Canal) => void,
 *   onAviso: (texto: string) => void,
 * }} props
 */
export function TabelaCanais({ canais, modelo, onEditar, onGerarLink, onAviso }) {
  const { user } = useAuth();
  // S3-C06: sem a flag do inbox não há filas; sem a da IA (ou sem ser o DONO), não há bot.
  const { data: filas, isError: filasFalharam } = useFilas();
  const { data: bot, isError: botFalhou } = useConfiguracaoBot();
  const podeVincular = podeVer({ roles: [ROLES.DONO], feature: ATENDIMENTO_FEATURES.INBOX }, user);
  // S3-D04: a qualidade aparece quando o back responde; retomar é só do DONO.
  const { data: listaDaQualidade, error: erroDaQualidade } = useQualidadeDosCanais();
  const qualidade = listaDaQualidade ? qualidadePorCanal(listaDaQualidade) : null;
  const podeRetomar = user?.role === ROLES.DONO;
  const colunas = new Set(modelo.colunas.map(({ id }) => id));
  const falhas = { qualidade: Boolean(erroDaQualidade), fila: filasFalharam, bot: botFalhou };

  return (
    <Card className="theme-data-table overflow-x-auto" layout="plain">
      <ApiErrorAlert
        className="m-3"
        error={erroDaQualidade}
        id="qualidade-dos-canais-erro"
        title={TQ.erro}
      />
      <Table className="max-md:block" modelo={modelo}>
        <TableColumnsHeader className="max-md:sr-only" modelo={modelo} />
        <ListaAnimada
          as={TableBody}
          className="max-md:block"
          ordem={canais.map((canal) => canal.id)}
        >
          {canais.map((canal) => (
            <LinhaCanal
              bot={bot}
              canal={canal}
              colunas={colunas}
              falhas={falhas}
              filas={filas}
              key={canal.id}
              podeRetomar={podeRetomar}
              podeVincular={podeVincular}
              qualidade={qualidade}
              onAviso={onAviso}
              onEditar={onEditar}
              onGerarLink={onGerarLink}
            />
          ))}
        </ListaAnimada>
      </Table>
      {podeVincular && filas && (
        <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
          {TV.ajudaFila}
        </p>
      )}
    </Card>
  );
}
