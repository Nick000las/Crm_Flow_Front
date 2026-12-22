/**
 * @file Tabela de canais WhatsApp configurados na empresa, com edição, troca de estado e a qualidade
 * do número na Meta (S3-D04).
 */
import { useId } from 'react';
import { Link2, MoreHorizontal, Pencil, Power, PowerOff } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { ROLES } from '@/lib/roles';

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
        className="min-w-36"
        disabled={definir.isPending}
        onChange={mudar}
        value={(definir.isPending ? definir.variables.filaId : canal.filaId) ?? ''}
      >
        <option value="">{TV.filaPadrao}</option>
        {filas.map((fila) => (
          <option key={fila.id} value={fila.id}>
            {fila.nome}
          </option>
        ))}
      </NativeSelect>
      {definir.error && (
        <p className="text-xs text-destructive" id={erroId} role="alert">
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

function LinhaCanal({
  canal,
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
    <TableRow>
      <TableCell className="font-medium">
        <button
          type="button"
          onClick={() => onEditar(canal)}
          className="cursor-pointer rounded-sm text-left outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          {canal.nome}
        </button>
      </TableCell>
      <TableCell className="tabular-nums">{canal.numeroExibicao || '—'}</TableCell>
      <TableCell className="hidden font-mono text-xs text-muted-foreground tabular-nums md:table-cell">
        {canal.phoneNumberId}
      </TableCell>
      <TableCell>
        <SeloEstadoCanal estado={canal.estado} />
      </TableCell>
      {qualidade && (
        <TableCell>
          <QualidadeDoCanal
            canal={canal}
            estado={qualidade.get(canal.id)}
            onAviso={onAviso}
            podeRetomar={podeRetomar}
          />
        </TableCell>
      )}
      <TableCell className="hidden md:table-cell">
        <Badge variant={canal.tokenConfigurado ? 'secondary' : 'outline'}>
          {canal.tokenConfigurado ? T.sim : T.nao}
        </Badge>
      </TableCell>
      {filas && (
        <TableCell>
          <FilaDoCanal canal={canal} filas={filas} onAviso={onAviso} podeVincular={podeVincular} />
        </TableCell>
      )}
      {bot && (
        <TableCell>
          <BotDoCanal canal={canal} configuracao={bot} />
        </TableCell>
      )}
      <TableCell className="text-right">
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-describedby={descricao}
            aria-label={`Ações do canal ${canal.nome}`}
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
          <p className="mt-1.5 text-right text-xs text-destructive" id={erroId} role="alert">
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
 *   onEditar: (canal: import('../api/canais.api').Canal) => void,
 *   onGerarLink: (canal: import('../api/canais.api').Canal) => void,
 *   onAviso: (texto: string) => void,
 * }} props
 */
export function TabelaCanais({ canais, onEditar, onGerarLink, onAviso }) {
  const { user } = useAuth();
  // S3-C06: sem a flag do inbox não há filas; sem a da IA (ou sem ser o DONO), não há bot.
  const { data: filas } = useFilas();
  const { data: bot } = useConfiguracaoBot();
  const podeVincular = podeVer({ roles: [ROLES.DONO], feature: ATENDIMENTO_FEATURES.INBOX }, user);
  // S3-D04: a qualidade aparece quando o back responde; retomar é só do DONO.
  const { data: listaDaQualidade, error: erroDaQualidade } = useQualidadeDosCanais();
  const qualidade = listaDaQualidade ? qualidadePorCanal(listaDaQualidade) : null;
  const podeRetomar = user?.role === ROLES.DONO;

  return (
    <Card className="theme-data-table overflow-x-auto" layout="plain">
      <ApiErrorAlert
        className="m-3"
        error={erroDaQualidade}
        id="qualidade-dos-canais-erro"
        title={TQ.erro}
      />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">{T.colunaNome}</TableHead>
            <TableHead scope="col">{T.colunaNumero}</TableHead>
            <TableHead className="hidden md:table-cell" scope="col">
              {T.colunaPhoneNumberId}
            </TableHead>
            <TableHead scope="col">{T.colunaEstado}</TableHead>
            {qualidade && <TableHead scope="col">{TQ.colunaQualidade}</TableHead>}
            <TableHead className="hidden md:table-cell" scope="col">
              {T.colunaToken}
            </TableHead>
            {filas && <TableHead scope="col">{TV.colunaFila}</TableHead>}
            {bot && <TableHead scope="col">{TV.colunaBot}</TableHead>}
            <TableHead className="w-12 text-right" scope="col">
              <span className="sr-only">{T.colunaAcoes}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {canais.map((canal) => (
            <LinhaCanal
              bot={bot}
              canal={canal}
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
        </TableBody>
      </Table>
      {podeVincular && filas && (
        <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
          {TV.ajudaFila}
        </p>
      )}
    </Card>
  );
}
