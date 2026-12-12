/**
 * @file Tela de aceite legal (M2): com documento vigente sem aceite, ocupa o app inteiro (sem
 * menu nem sockets). O usuário lê, marca e aceita o que pode; o que cabe ao DONO fica em espera.
 */
import { useRef, useState } from 'react';
import { FileText, LogOut, RefreshCw } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { DocumentoLegalDialog } from '@/components/documento-legal-dialog';
import { MatizLogo } from '@/components/matiz-brand';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { aceitaveis, formatarDataLegal, pendenciasLegais, rotuloDoDocumento } from '@/lib/legal';
import { toApiError } from '@/services/api-error';

import { aceitarDocumentoLegal, caminhoDoDocumentoLegal } from '../api/legal.api';

const AVISO_VERSAO_MUDOU =
  'Um dos documentos ganhou uma versão nova enquanto você lia. Confira a lista atualizada.';

function ItemPendente({ item, marcado, desabilitado, onMarcar, onLer }) {
  const checkboxId = `aceite-${item.documentoId}`;

  return (
    <li className="grid gap-3 border-b border-border px-4 py-3 last:border-b-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-0.5">
          <span className="text-sm font-medium">{rotuloDoDocumento(item.tipo)}</span>
          <span className="text-xs text-muted-foreground">
            Versão {item.versao} · vale desde {formatarDataLegal(item.vigenteDesde)}
          </span>
        </div>
        <Button onClick={onLer} size="sm" type="button" variant="outline">
          <FileText aria-hidden="true" />
          Ler documento
        </Button>
      </div>

      {item.podeAceitar ? (
        <div className="flex items-center gap-2">
          <Checkbox
            checked={marcado}
            disabled={desabilitado}
            id={checkboxId}
            onCheckedChange={(valor) => onMarcar(Boolean(valor))}
          />
          <Label className="cursor-pointer font-normal" htmlFor={checkboxId}>
            Li e aceito {rotuloDoDocumento(item.tipo).toLowerCase()}
          </Label>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          O responsável pela conta precisa aceitar este documento.
        </p>
      )}
    </li>
  );
}

export default function AceiteLegalPage() {
  const { user, authApi, logout, recarregarUsuario } = useAuth();
  const { pendentes, aguardandoDono } = pendenciasLegais(user);
  const proprios = aceitaveis(pendentes);

  const [marcados, setMarcados] = useState(() => new Set());
  const [enviando, setEnviando] = useState(false);
  const [verificando, setVerificando] = useState(false);
  const [erro, setErro] = useState(null);
  const [aviso, setAviso] = useState('');
  const [lendo, setLendo] = useState(null);
  // O estado só desabilita o botão no próximo render; a ref barra o clique duplo.
  const emAndamento = useRef(false);

  const todosMarcados =
    proprios.length > 0 && proprios.every((item) => marcados.has(item.documentoId));
  const emEspera = proprios.length === 0;

  function marcar(documentoId, valor) {
    setErro(null);
    setAviso('');

    setMarcados((atuais) => {
      const proximos = new Set(atuais);

      if (valor) {
        proximos.add(documentoId);
      } else {
        proximos.delete(documentoId);
      }

      return proximos;
    });
  }

  async function aceitar() {
    if (!todosMarcados || emAndamento.current) {
      return;
    }

    emAndamento.current = true;
    setEnviando(true);
    setErro(null);
    setAviso('');

    try {
      // Um por vez: 200 (já aceito) e 201 contam igual.
      for (const item of proprios) {
        await aceitarDocumentoLegal(authApi, item.documentoId);
      }

      setMarcados(new Set());
      await recarregarUsuario();
    } catch (error) {
      const apiError = toApiError(error);

      if (apiError.code === 'RESOURCE_CONFLICT') {
        setMarcados(new Set());
        setAviso(AVISO_VERSAO_MUDOU);
        await recarregarUsuario();
      } else {
        setErro(apiError);
      }
    } finally {
      emAndamento.current = false;
      setEnviando(false);
    }
  }

  async function verificarDeNovo() {
    setVerificando(true);

    try {
      await recarregarUsuario();
    } finally {
      setVerificando(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-start justify-center bg-background px-4 py-10 sm:items-center">
      <div className="grid w-full max-w-2xl gap-6">
        <div className="flex items-center justify-between gap-3">
          <MatizLogo className="h-8" layout="horizontal" />
          <Button onClick={logout} size="sm" type="button" variant="ghost">
            <LogOut aria-hidden="true" />
            Sair
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Antes de continuar</CardTitle>
            <CardDescription>
              {emEspera
                ? 'Os termos da conta aguardam o aceite do responsável.'
                : 'Leia e aceite os documentos abaixo para usar a plataforma.'}
            </CardDescription>
          </CardHeader>

          <CardContent className="grid gap-4">
            <ul aria-label="Documentos pendentes" className="rounded-lg border border-border">
              {pendentes.map((item) => (
                <ItemPendente
                  desabilitado={enviando}
                  item={item}
                  key={item.documentoId}
                  marcado={marcados.has(item.documentoId)}
                  onLer={() => setLendo(item)}
                  onMarcar={(valor) => marcar(item.documentoId, valor)}
                />
              ))}
            </ul>

            {aviso && (
              <p
                className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning-foreground dark:text-warning"
                role="status"
              >
                {aviso}
              </p>
            )}
            <ApiErrorAlert error={erro} title="Não foi possível registrar o aceite" />

            {emEspera ? (
              <div className="grid gap-3">
                <p className="text-sm text-muted-foreground">
                  {aguardandoDono
                    ? 'Assim que um responsável pela conta aceitar, o acesso é liberado.'
                    : 'Verifique de novo em alguns instantes.'}
                </p>
                <div>
                  <Button
                    loading={verificando}
                    loadingText="Verificando…"
                    onClick={verificarDeNovo}
                    type="button"
                    variant="outline"
                  >
                    <RefreshCw aria-hidden="true" />
                    Verificar de novo
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  aria-busy={enviando}
                  disabled={!todosMarcados || enviando}
                  loading={enviando}
                  loadingText="Registrando…"
                  onClick={aceitar}
                  type="button"
                >
                  Aceitar e continuar
                </Button>
                {aguardandoDono && (
                  <span className="text-xs text-muted-foreground">
                    Alguns documentos dependem do responsável pela conta.
                  </span>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <DocumentoLegalDialog
        api={authApi}
        onClose={() => setLendo(null)}
        path={lendo ? caminhoDoDocumentoLegal(lendo.documentoId) : null}
        rotulo={lendo ? rotuloDoDocumento(lendo.tipo) : undefined}
      />
    </main>
  );
}
