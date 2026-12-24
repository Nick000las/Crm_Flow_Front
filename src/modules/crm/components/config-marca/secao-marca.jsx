/**
 * @file Configurações › Marca do orçamento: a logo que sai no cabeçalho do PDF (VEN-05). Só o
 * DONO vê e altera; a escolha mostra prévia antes de salvar e o back valida o arquivo de novo.
 */
import { useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { LoadingState } from '@/components/loading-state';
import { Surge } from '@/components/motion/surge';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { ROLES } from '@/lib/roles';
import { cn } from '@/lib/utils';
import { isAccessError } from '@/services/api';

import { useMarca, useRemoverLogo, useSalvarLogo } from '../../hooks/use-marca';
import {
  mensagemDeErroDaLogo,
  MENSAGENS_LOGO,
  TIPOS_LOGO,
  validarArquivoDaLogo,
} from '../../lib/marca-logo';

/** @param {Blob} arquivo */
function lerComoDataUri(arquivo) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();

    leitor.onload = () => resolve(leitor.result);
    leitor.onerror = () => reject(leitor.error);
    leitor.readAsDataURL(arquivo);
  });
}

function Carregando() {
  return (
    <div className="grid gap-2" aria-busy="true">
      <LoadingState somenteLeitor label="Carregando a marca do orçamento…" />
      <Skeleton className="h-24" />
    </div>
  );
}

/**
 * Configurações › Marca do orçamento. `rascunho`: a imagem escolhida, ainda não salva (prévia).
 */
export function SecaoMarca() {
  const { user } = useAuth();
  const podeEditar = podeVer({ roles: [ROLES.DONO] }, user);
  const marcaQuery = useMarca();
  const salvar = useSalvarLogo();
  const remover = useRemoverLogo();
  const inputRef = useRef(null);
  const [rascunho, setRascunho] = useState(null);
  const [erroLocal, setErroLocal] = useState(null);
  const [status, setStatus] = useState(null);
  const [esperou] = useState(marcaQuery.isPending);

  if (isAccessError(marcaQuery.error)) {
    return <AcessoIndisponivel error={marcaQuery.error} />;
  }

  if (marcaQuery.error) {
    return <ApiErrorAlert error={marcaQuery.error} id="config-marca-carregar-erro" />;
  }

  if (marcaQuery.isPending) {
    return <Carregando />;
  }

  const logoAtual = marcaQuery.data?.logo ?? null;
  const ocupado = salvar.isPending || remover.isPending;

  // Cancelar, remover ou escolher outro arquivo descarta o erro da tentativa anterior.
  function limparErros() {
    setErroLocal(null);
    salvar.reset();
    remover.reset();
  }

  async function escolherArquivo(event) {
    const arquivo = event.target.files?.[0];

    // Permite escolher o mesmo arquivo de novo depois de corrigir.
    event.target.value = '';
    setStatus(null);
    limparErros();

    const erro = validarArquivoDaLogo(arquivo);

    if (erro) {
      setRascunho(null);
      setErroLocal(erro);

      return;
    }

    try {
      const dataUri = await lerComoDataUri(arquivo);

      setErroLocal(null);
      setRascunho({ dataUri, nome: arquivo.name });
    } catch {
      setRascunho(null);
      setErroLocal(MENSAGENS_LOGO.GENERICA);
    }
  }

  function salvarRascunho() {
    limparErros();
    setStatus(null);

    salvar.mutate(rascunho.dataUri, {
      onSuccess: () => {
        setRascunho(null);
        setStatus('Logo salva. Os próximos orçamentos em PDF já saem com ela.');
      },
    });
  }

  function removerLogo() {
    limparErros();
    setRascunho(null);

    remover.mutate(undefined, {
      onSuccess: () => setStatus('Logo removida. O PDF sai só com o nome e a cor do tema.'),
    });
  }

  const erroDeSalvar = salvar.error ? mensagemDeErroDaLogo(salvar.error) : null;
  const erroDeRemover = remover.error ? MENSAGENS_LOGO.GENERICA : null;
  const mensagemDeErro = erroLocal ?? erroDeSalvar ?? erroDeRemover;

  return (
    <section
      className={cn('flex flex-col gap-4', esperou && 'flow-aparece')}
      aria-label="Logo do orçamento"
    >
      <p className="text-sm text-muted-foreground">
        A logo aparece no cabeçalho do PDF do orçamento, junto com o nome e a cor do tema. PNG ou
        JPEG, até 200 KB.
      </p>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex h-24 w-48 items-center justify-center rounded-md border bg-muted/40 p-2">
          <TrocaDeConteudo
            chave={rascunho?.dataUri ?? logoAtual ?? ''}
            className="flex size-full items-center justify-center"
            deslocar={false}
          >
            {(rascunho?.dataUri ?? logoAtual) ? (
              <img
                alt={rascunho ? 'Prévia da logo escolhida' : 'Logo atual do orçamento'}
                className="max-h-full max-w-full object-contain"
                src={rascunho?.dataUri ?? logoAtual}
              />
            ) : (
              <p className="text-center text-sm text-muted-foreground">Sem logo</p>
            )}
          </TrocaDeConteudo>
        </div>

        <TrocaDeConteudo
          chave={rascunho ? 'previa' : logoAtual ? 'com-logo' : 'sem-logo'}
          deslocar={false}
        >
          {rascunho ? (
            <div className="grid gap-2">
              <p className="text-sm text-muted-foreground">
                Prévia de <span className="font-medium">{rascunho.nome}</span>. Ainda não foi salva.
              </p>
              <div className="flex items-center gap-2">
                <Button
                  disabled={ocupado}
                  loading={salvar.isPending}
                  onClick={salvarRascunho}
                  type="button"
                >
                  Salvar logo
                </Button>
                <Button
                  disabled={ocupado}
                  onClick={() => {
                    limparErros();
                    setRascunho(null);
                  }}
                  type="button"
                  variant="ghost"
                >
                  Cancelar
                </Button>
              </div>
            </div>
          ) : (
            podeEditar && (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  disabled={ocupado}
                  onClick={() => inputRef.current?.click()}
                  type="button"
                  variant="outline"
                >
                  <ImagePlus className="size-4" aria-hidden="true" />
                  {logoAtual ? 'Trocar logo' : 'Enviar logo'}
                </Button>
                {logoAtual && (
                  <Button
                    disabled={ocupado}
                    loading={remover.isPending}
                    onClick={removerLogo}
                    type="button"
                    variant="ghost"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                    Remover logo
                  </Button>
                )}
              </div>
            )
          )}
        </TrocaDeConteudo>
      </div>

      <Input
        accept={TIPOS_LOGO.join(',')}
        aria-label="Escolher arquivo da logo"
        className="hidden"
        disabled={ocupado}
        onChange={escolherArquivo}
        ref={inputRef}
        type="file"
      />

      <Surge visivel={Boolean(mensagemDeErro)}>
        <FieldError className="text-sm" id="config-marca-erro" message={mensagemDeErro} />
      </Surge>
      <Surge visivel={Boolean(status)}>
        <p className="text-sm text-muted-foreground" role="status">
          {status}
        </p>
      </Surge>
    </section>
  );
}
