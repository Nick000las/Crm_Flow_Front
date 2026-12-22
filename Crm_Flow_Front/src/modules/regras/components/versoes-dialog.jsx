/**
 * @file Histórico de versões da regra, da mais nova para a mais antiga, com "Restaurar" (M8.1).
 * Tipo comum: a versão restaurada vira uma versão nova, já ativa. Tipo `sensivel`: só prepara o
 * rascunho, e o DONO vê a prévia e confirma como em qualquer ativação.
 */
import { useState } from 'react';
import { History } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { LoadingState } from '@/components/loading-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { restaurarVersao } from '../api/regras.api';
import { useMutacaoDeRegra, useVersoes } from '../hooks/use-regras';
import { avisoDaRestauracao } from '../lib/regras';

const ORIGENS = Object.freeze({ dono: 'Você', assistente: 'Assistente' });
const formatarData = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR') : '—');

function Conteudo({ regra, tipo, somenteLeitura, descrever, onRestaurada }) {
  const versoes = useVersoes(regra.id);
  const [escolhida, setEscolhida] = useState(null);
  const restaurar = useMutacaoDeRegra((api, versao) => restaurarVersao(api, regra.id, versao));
  const lista = Array.isArray(versoes.data) ? versoes.data : [];

  if (versoes.isPending) {
    return <LoadingState label="Carregando as versões…" />;
  }

  if (versoes.error) {
    return <ApiErrorAlert error={versoes.error} title="Não foi possível carregar as versões" />;
  }

  if (lista.length === 0) {
    return <EmptyState icon={History} title="Nenhuma versão ativada ainda" />;
  }

  return (
    <div className="grid gap-3">
      {!somenteLeitura && (
        <p className="text-sm text-muted-foreground">{avisoDaRestauracao(tipo)}</p>
      )}
      <ApiErrorAlert error={restaurar.error} title="Não foi possível restaurar a versão" />
      <ul className="grid gap-2">
        {lista.map((versao) => (
          <li className="grid gap-2 rounded-xl border border-border p-3" key={versao.versao}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                Versão {versao.versao}
                {versao.versao === regra.versaoAtiva && <Badge variant="success">Ativa</Badge>}
                {(versao.restauradaDe ?? null) !== null && (
                  <Badge variant="outline">Restaurada da {versao.restauradaDe}</Badge>
                )}
              </span>
              {!somenteLeitura && versao.versao !== regra.versaoAtiva && (
                <Button
                  disabled={restaurar.isPending}
                  onClick={() => setEscolhida(versao)}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  Restaurar
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {formatarData(versao.criadaEm)} · {ORIGENS[versao.origem] ?? versao.origem}
            </p>
            {versao.textoOriginal && (
              <p className="text-sm whitespace-pre-line text-muted-foreground">
                Pedido: {versao.textoOriginal}
              </p>
            )}
            {descrever ? (
              <p className="text-sm">{descrever(versao.dados)}</p>
            ) : (
              <details className="text-sm">
                <summary className="cursor-pointer text-muted-foreground">Dados guardados</summary>
                <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-muted p-2 text-xs">
                  {JSON.stringify(versao.dados, null, 2)}
                </pre>
              </details>
            )}
          </li>
        ))}
      </ul>
      {escolhida && (
        <ConfirmationDialog
          confirmLabel="Restaurar"
          description={avisoDaRestauracao(tipo)}
          onClose={() => setEscolhida(null)}
          onConfirm={async () => {
            try {
              const atualizada = await restaurar.mutateAsync(escolhida.versao);

              setEscolhida(null);
              onRestaurada(atualizada);

              return true;
            } catch {
              setEscolhida(null);

              return true;
            }
          }}
          pendingLabel="Restaurando…"
          title={`Restaurar a versão ${escolhida.versao}?`}
        />
      )}
    </div>
  );
}

/**
 * @param {{ regra: object | null, tipo?: object, somenteLeitura?: boolean, onClose: () => void,
 *   descrever?: (dados: any) => string, onRestaurada: (regra: object) => void }} props
 *   `descrever`: a regra em português; sem ele, vão os dados crus
 */
export function VersoesDialog({
  regra,
  tipo,
  somenteLeitura = false,
  descrever,
  onClose,
  onRestaurada,
}) {
  return (
    <Dialog onOpenChange={(aberto) => !aberto && onClose()} open={Boolean(regra)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Versões de “{regra?.nome}”</DialogTitle>
          <DialogDescription>Cada ativação guarda uma versão.</DialogDescription>
        </DialogHeader>
        {regra && (
          <Conteudo
            descrever={descrever}
            key={regra.id}
            onRestaurada={onRestaurada}
            regra={regra}
            somenteLeitura={somenteLeitura}
            tipo={tipo}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
