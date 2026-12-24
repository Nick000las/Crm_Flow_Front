/**
 * @file Notas fiscais (`/assinaturas/notas`, M9.5): a nota de serviço de cada pagamento, com filtro por
 * estado e cliente. Emitir, cancelar e tentar todas de novo são só do DONO.
 */
import { useState } from 'react';
import { FileText, RefreshCw, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import { textoDeCentavos } from '@/lib/dinheiro';
import { formatarMomento } from '@/lib/status-plataforma';
import { Paginacao } from '@/modules/crm/components/paginacao';
import { SelectSimples } from '@/modules/crm/components/select-simples';

import { emitirNota, tentarNotasDeNovo } from '../api/assinaturas.api';
import { ArquivosDaNota } from '../components/arquivos-da-nota';
import { CancelarNotaDialog } from '../components/cancelar-nota-dialog';
import { ErroAoSalvar } from '../components/erro-ao-salvar';
import { FiltroDeCliente } from '../components/filtro-de-cliente';
import { TabelaDaLista } from '../components/tabela';
import { useGravacao, useNotas, useOpcoes } from '../hooks/use-assinaturas';
import { useFiltroNaUrl } from '../hooks/use-filtro-na-url';
import { queryDaLista, rotaDoCliente, TAMANHOS_DA_LISTA } from '../lib/assinaturas';
import { rotaDaFatura } from '../lib/faturas';
import {
  avisoDaNota,
  avisoDasMarcadas,
  criaOutra,
  descreverNota,
  lerFiltroDeNotas,
  OPCOES_DE_ESTADO,
  rotuloDeEmitir,
  tituloDaNota,
} from '../lib/notas';

const COLUNAS = ['Nota', 'Cliente', 'Situação', 'Valor'];
const LINK =
  'rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50';

function Situacao({ nota }) {
  const { rotulo, variante, detalhe, aviso, grave } = descreverNota(nota);

  return (
    <div className="grid justify-items-start gap-1 whitespace-normal">
      <Badge variant={variante}>{rotulo}</Badge>
      {aviso && <p className={grave ? 'font-medium text-destructive' : undefined}>{aviso}</p>}
      {detalhe && <p className="text-xs break-words text-muted-foreground">{detalhe}</p>}
      {nota.estado === 'pendente' && nota.faltando.length > 0 && (
        <Link className={`${LINK} text-primary`} to={rotaDoCliente(nota.cliente.id)}>
          Completar o cadastro
        </Link>
      )}
    </div>
  );
}

function Nota({ nota, acoes }) {
  const titulo = tituloDaNota(nota);
  const qual = `da fatura nº ${nota.fatura}`;

  return (
    <TableRow>
      <TableCell className="align-top">
        <p className="font-medium">{titulo}</p>
        <p className="flex flex-wrap gap-x-3 text-xs">
          <Link
            className={`${LINK} text-primary`}
            to={rotaDaFatura(nota.assinaturaId, nota.cobrancaId)}
          >
            Fatura nº {nota.fatura}
          </Link>
          <ArquivosDaNota nota={nota} qual={`${titulo}, ${qual}`} />
        </p>
        {nota.codigoVerificacao && (
          <p className="text-xs text-muted-foreground">Código {nota.codigoVerificacao}</p>
        )}
        <p className="text-xs text-muted-foreground">
          {nota.emitidaEm
            ? `Emitida em ${formatarMomento(nota.emitidaEm)}`
            : `Criada em ${formatarMomento(nota.criadaEm)}`}
        </p>
      </TableCell>
      <TableCell className="min-w-40 align-top whitespace-normal">
        <Link className={LINK} to={rotaDoCliente(nota.cliente.id)}>
          {nota.cliente.nome}
        </Link>
      </TableCell>
      <TableCell className="max-w-80 min-w-56 align-top">
        <Situacao nota={nota} />
      </TableCell>
      <TableCell className="align-top tabular-nums">
        {textoDeCentavos(nota.valorCentavos)}
      </TableCell>
      {acoes && (
        <TableCell className="align-top">
          <div className="flex flex-wrap justify-end gap-2">
            {nota.podeEmitir && (
              <Button
                disabled={acoes.emitindo !== null}
                loading={acoes.emitindo === nota.id}
                loadingText="Pedindo…"
                onClick={() => acoes.onEmitir(nota)}
                size="sm"
                type="button"
                variant="outline"
              >
                {rotuloDeEmitir(nota)}
                <span className="sr-only"> a nota {qual}</span>
              </Button>
            )}
            {nota.podeCancelar && (
              <Button
                disabled={acoes.emitindo !== null}
                onClick={() => acoes.onCancelar(nota)}
                size="sm"
                type="button"
                variant="ghost"
              >
                Cancelar
                <span className="sr-only"> a nota {qual}</span>
              </Button>
            )}
          </div>
        </TableCell>
      )}
    </TableRow>
  );
}

export default function NotasPage() {
  const [params, mudarFiltro] = useFiltroNaUrl();
  const filtro = lerFiltroDeNotas(params);
  const lista = useNotas(queryDaLista(filtro));
  const opcoes = useOpcoes();
  const [aviso, setAviso] = useState(null);
  const [cancelando, setCancelando] = useState(null);
  const [refazendo, setRefazendo] = useState(null);
  const emitir = useGravacao((api, notaId) => emitirNota(api, notaId));
  const tentar = useGravacao((api) => tentarNotasDeNovo(api));
  const { editarAssinatura } = opcoes.permissoes;
  const { itens = [], total = 0 } = lista.data ?? {};
  const filtrando = Boolean(filtro.estado || filtro.clienteId);
  const avisar = (nota) => setAviso(avisoDaNota(nota));

  const acoes = editarAssinatura && {
    emitindo: emitir.isPending ? emitir.variables : null,
    onEmitir: (nota) => {
      tentar.reset();
      emitir.reset();

      if (criaOutra(nota)) {
        setRefazendo(nota);
      } else {
        emitir.mutate(nota.id, { onSuccess: avisar });
      }
    },
    onCancelar: (nota) => {
      emitir.reset();
      setCancelando(nota);
    },
  };

  return (
    <>
      <PageHeader
        actions={
          <>
            <Button
              loading={lista.isFetching && !lista.isPending}
              loadingText="Atualizando…"
              onClick={() => lista.refetch()}
              type="button"
              variant="outline"
            >
              <RefreshCw aria-hidden="true" />
              Atualizar
            </Button>
            {editarAssinatura && (
              <Button
                loading={tentar.isPending}
                loadingText="Marcando…"
                onClick={() => {
                  emitir.reset();

                  tentar.mutate(undefined, {
                    onSuccess: ({ marcadas }) => setAviso(avisoDasMarcadas(marcadas)),
                  });
                }}
                type="button"
                variant="outline"
              >
                <RotateCcw aria-hidden="true" />
                Tentar todas de novo
              </Button>
            )}
          </>
        }
        description="A nota de serviço de cada pagamento, com a regra Nota fiscal ativa. Corrigir o cadastro ou a regra já basta: a nota tenta de novo sozinha em até uma hora."
        eyebrow="Assinaturas"
        title="Notas fiscais"
      />
      <div className="mb-3 flex flex-wrap gap-2" data-tour="assinaturas-filtros">
        <SelectSimples
          aria-label="Situação da nota"
          className="w-full sm:w-60"
          onChange={(estado) => mudarFiltro({ estado })}
          opcoes={OPCOES_DE_ESTADO}
          value={filtro.estado}
          vazio="Todas as situações"
        />
        <FiltroDeCliente
          clienteId={filtro.clienteId}
          onMudar={(clienteId) => mudarFiltro({ clienteId })}
        />
      </div>
      <div className="grid gap-3" data-tour="assinaturas-lista">
        <ErroAoSalvar error={opcoes.error} title="Não foi possível conferir a sua permissão" />
        {!refazendo && <ErroAoSalvar error={emitir.error} title="Não foi possível emitir a nota" />}
        <ErroAoSalvar error={tentar.error} title="Não foi possível tentar de novo" />
        <TabelaDaLista
          colunas={acoes ? [...COLUNAS, ''] : COLUNAS}
          consulta={lista}
          rotulo="Notas fiscais"
          vazio={
            itens.length === 0 ? (
              <EmptyState
                description={
                  filtrando
                    ? 'Mude os filtros para ver outras notas.'
                    : 'Com a regra Nota fiscal ativa, cada pagamento registrado gera uma.'
                }
                icon={FileText}
                title={filtrando ? 'Nenhuma nota encontrada' : 'Nenhuma nota ainda'}
              />
            ) : null
          }
        >
          {itens.map((nota) => (
            <Nota acoes={acoes} key={nota.id} nota={nota} />
          ))}
        </TabelaDaLista>
        {total > 0 && (
          <Paginacao
            onChange={mudarFiltro}
            pagina={filtro.pagina}
            rotuloTamanho="Notas por página"
            tamanho={filtro.tamanho}
            tamanhos={TAMANHOS_DA_LISTA}
            total={total}
          />
        )}
      </div>
      {cancelando && (
        <CancelarNotaDialog
          nota={cancelando}
          onClose={() => setCancelando(null)}
          onFeito={(nota) => {
            setCancelando(null);
            avisar(nota);
          }}
        />
      )}
      {refazendo && (
        <ConfirmationDialog
          cancelLabel="Voltar"
          confirmLabel="Emitir de novo"
          description={`Será criada outra nota para a fatura nº ${refazendo.fatura}, de ${refazendo.cliente.nome}, com a regra e os dados de agora. Esta continua na lista.`}
          onClose={() => setRefazendo(null)}
          onConfirm={async () => avisar(await emitir.mutateAsync(refazendo.id))}
          pendingLabel="Pedindo…"
          title="Emitir a nota de novo?"
        />
      )}
      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />
    </>
  );
}
