/**
 * @file Documentos legais no painel MASTER (`/admin/documentos-legais`): versões publicadas com
 * os selos vigente e agendada, leitura do texto e publicação de versão nova.
 */
import { useState } from 'react';
import { FileText, Plus } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { DocumentoLegalDialog } from '@/components/documento-legal-dialog';
import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-skeletons';
import { LoadingState } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { rotuloDoDocumento } from '@/lib/legal';

import { PublicarDocumentoDialog } from '../components/publicar-documento-dialog';
import { useAdminLista } from '../hooks/use-admin-lista';
import { formatarDataHora } from '../lib/alteracoes';
import { seloDoDocumento } from '../lib/documentos-legais';

const SELOS = {
  vigente: { variant: 'success', texto: 'Vigente' },
  agendada: { variant: 'info', texto: 'Agendada' },
};

function TabelaVersoes({ itens, onVer }) {
  return (
    <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
      <Table aria-label="Versões de documentos legais">
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Documento</TableHead>
            <TableHead className="text-right" scope="col">
              Versão
            </TableHead>
            <TableHead scope="col">Vale a partir de</TableHead>
            <TableHead scope="col">Situação</TableHead>
            <TableHead scope="col">Publicado por</TableHead>
            <TableHead scope="col">Publicado em</TableHead>
            <TableHead className="text-right" scope="col">
              Ações
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {itens.map((item) => {
            const selo = SELOS[seloDoDocumento(item)];

            return (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{rotuloDoDocumento(item.tipo)}</TableCell>
                <TableCell className="text-right tabular-nums">{item.versao}</TableCell>
                <TableCell className="whitespace-nowrap tabular-nums">
                  {formatarDataHora(item.vigenteDesde)}
                </TableCell>
                <TableCell>
                  {selo ? (
                    <Badge variant={selo.variant}>{selo.texto}</Badge>
                  ) : (
                    <span className="text-muted-foreground">Substituída</span>
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {item.publicadoPorEmail ?? '—'}
                </TableCell>
                <TableCell className="whitespace-nowrap tabular-nums text-muted-foreground">
                  {formatarDataHora(item.criadoEm)}
                </TableCell>
                <TableCell className="text-right">
                  <Button onClick={() => onVer(item)} size="sm" type="button" variant="outline">
                    Ver
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

export default function DocumentosLegaisPage() {
  const { authApi } = useAdminAuth();
  const { itens, carregando, atualizando, erro, recarregar } = useAdminLista(
    authApi,
    '/admin/documentos-legais',
  );
  const [publicando, setPublicando] = useState(false);
  const [lendo, setLendo] = useState(null);

  const botaoPublicar = (
    <Button onClick={() => setPublicando(true)} type="button">
      <Plus aria-hidden="true" />
      Publicar versão
    </Button>
  );

  let conteudo;

  if (carregando) {
    conteudo = <TableSkeleton columns={7} rows={4} label="Carregando documentos legais…" />;
  } else if (erro && itens.length === 0) {
    conteudo = <ApiErrorAlert error={erro} id="admin-documentos-legais-erro" />;
  } else if (itens.length === 0) {
    conteudo = (
      <EmptyState
        description="Enquanto nenhuma versão for publicada, ninguém precisa aceitar nada. A primeira publicação passa a pedir aceite em todas as contas."
        icon={FileText}
        title="Nenhum documento publicado"
      />
    );
  } else {
    conteudo = <TabelaVersoes itens={itens} onVer={setLendo} />;
  }

  return (
    <>
      <PageHeader
        actions={botaoPublicar}
        description="Termos de uso, privacidade, DPA e termos de IA. Versões publicadas não mudam."
        title="Documentos legais"
      />

      <div className="grid gap-4" aria-busy={atualizando}>
        {erro && itens.length > 0 && (
          <ApiErrorAlert error={erro} id="admin-documentos-legais-erro" />
        )}
        {atualizando && <LoadingState inline label="Atualizando documentos…" />}
        {conteudo}
      </div>

      <PublicarDocumentoDialog
        adminApi={authApi}
        onOpenChange={setPublicando}
        onPublicado={recarregar}
        open={publicando}
        versoes={itens}
      />

      <DocumentoLegalDialog
        api={authApi}
        onClose={() => setLendo(null)}
        path={lendo ? `/admin/documentos-legais/${encodeURIComponent(lendo.id)}` : null}
        rotulo={lendo ? rotuloDoDocumento(lendo.tipo) : undefined}
      />
    </>
  );
}
