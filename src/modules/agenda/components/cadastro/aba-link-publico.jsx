/**
 * @file Aba "Link de agendamento" do cadastro da agenda (S3-B01): o dono (e o master) cria o
 * link público da empresa, de uma unidade ou de um profissional, copia, pausa e exclui. Nada é
 * público até alguém criar. Os demais papéis só veem o aviso.
 */
import { useRef, useState } from 'react';
import { ExternalLink, Link2 } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { FieldError } from '@/components/field-error';
import { AsyncContent } from '@/components/loading-skeletons';
import { ListaSkeleton } from '@/components/loading-skeletons-telas';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { ModalPresence } from '@/components/motion/modal-presence';
import { ItemPresente, PresencaDeItens } from '@/components/motion/presenca';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';

import {
  useDesligarLink,
  useLigarLink,
  useLinksDeAgendamento,
  useRevogarLink,
} from '../../hooks/use-links-de-agendamento';
import {
  empresaTemLink,
  ESCOPOS_DO_LINK,
  nomeDoLink,
  recursosDoEscopo,
  urlCompleta,
} from '../../lib/link-publico';
import { TEXTOS_LINK_PUBLICO as T } from '../../lib/link-publico-textos';
import { CabecalhoDaSecao, ErroDaSecao, LinhaDoCadastro } from './secao-do-cadastro';

/** Um link vigente: endereço, copiar, abrir, ligar/desligar e revogar. */
function LinhaDoLink({ link, onAviso, onRevogar, ref }) {
  const campo = useRef(null);
  const ligar = useLigarLink();
  const desligar = useDesligarLink();
  const [erro, setErro] = useState(null);
  const url = urlCompleta(link.url, window.location.origin);
  const nome = nomeDoLink(link);
  const idDoCampo = `link-${link.id}`;

  async function copiar() {
    try {
      await navigator.clipboard.writeText(url);
      onAviso(T.copiado);
    } catch {
      campo.current?.select();
      onAviso(T.copiarManual);
    }
  }

  async function alternar() {
    setErro(null);

    try {
      if (link.ligado) {
        await desligar.mutateAsync(link.id);
        onAviso(T.sucessoDesligado);
      } else {
        await ligar.mutateAsync({ escopo: link.escopo, recursoId: link.recurso?.id ?? null });
        onAviso(T.sucessoLigado);
      }
    } catch (falha) {
      setErro(falha);
    }
  }

  const ocupado = ligar.isPending || desligar.isPending;

  return (
    <LinhaDoCadastro
      acoes={
        <>
          <Button onClick={copiar} size="sm" type="button" variant="outline">
            {T.copiar}
          </Button>
          <a
            className={buttonVariants({ size: 'sm', variant: 'ghost' })}
            href={url}
            rel="noopener noreferrer"
            target="_blank"
          >
            <ExternalLink aria-hidden="true" />
            {T.abrir}
          </a>
          <Button
            disabled={ocupado}
            loading={ocupado}
            onClick={alternar}
            size="sm"
            type="button"
            variant="outline"
          >
            {link.ligado ? T.desligar : T.religar}
          </Button>
          <Button onClick={() => onRevogar(link)} size="sm" type="button" variant="ghost">
            {T.revogar}
          </Button>
        </>
      }
      id={link.id}
      inativo={!link.ligado}
      ref={ref}
    >
      <div className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium">{nome}</p>
          <Badge variant={link.ligado ? 'success' : 'secondary'}>
            {link.ligado ? T.ligado : T.desligado}
          </Badge>
        </div>
        <Label className="sr-only" htmlFor={idDoCampo}>
          {T.endereco(nome)}
        </Label>
        <Input
          className="font-mono text-xs"
          id={idDoCampo}
          onFocus={(event) => event.target.select()}
          readOnly
          ref={campo}
          value={url}
        />
        {link.recurso && !link.recurso.ativo && (
          <p className="text-xs text-warning-foreground">{T.recursoInativo}</p>
        )}
        {erro && <ApiErrorAlert error={erro} />}
      </div>
    </LinhaDoCadastro>
  );
}

/** Escolher o escopo e ligar um link novo. */
function LigarNovo({ recursos, links, onAviso }) {
  const ligar = useLigarLink();
  const semEmpresa = !empresaTemLink(links);
  const [escopo, setEscopo] = useState(
    semEmpresa ? ESCOPOS_DO_LINK.EMPRESA : ESCOPOS_DO_LINK.PROFISSIONAL,
  );
  const [recursoId, setRecursoId] = useState('');
  const [faltou, setFaltou] = useState(false);
  const opcoes = recursosDoEscopo(recursos, escopo, links);
  const precisaDeRecurso = escopo !== ESCOPOS_DO_LINK.EMPRESA;

  async function confirmar() {
    if (precisaDeRecurso && !recursoId) {
      setFaltou(true);

      return;
    }

    try {
      await ligar.mutateAsync({ escopo, recursoId: precisaDeRecurso ? recursoId : null });
      setRecursoId('');
      onAviso(T.sucessoLigado);
    } catch {
      // O erro aparece abaixo, pelo estado da mutação.
    }
  }

  return (
    <div className="grid gap-3 rounded-lg border border-dashed border-border p-3">
      <div className="relative grid items-start gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="link-escopo">{T.escopo}</Label>
          <NativeSelect
            id="link-escopo"
            onChange={(event) => {
              setEscopo(event.target.value);
              setRecursoId('');
              setFaltou(false);
            }}
            value={escopo}
          >
            {Object.values(ESCOPOS_DO_LINK)
              .filter((valor) => valor !== ESCOPOS_DO_LINK.EMPRESA || semEmpresa)
              .map((valor) => (
                <option key={valor} value={valor}>
                  {T.escopos[valor]}
                </option>
              ))}
          </NativeSelect>
        </div>
        <PresencaDeItens>
          {precisaDeRecurso && (
            <ItemPresente className="grid gap-1.5" deslocar={false} key="recurso">
              <Label htmlFor="link-recurso">{T.recurso}</Label>
              <NativeSelect
                aria-describedby={faltou ? 'link-recurso-erro' : undefined}
                aria-invalid={faltou || undefined}
                disabled={opcoes.length === 0}
                id="link-recurso"
                onChange={(event) => {
                  setRecursoId(event.target.value);
                  setFaltou(false);
                }}
                value={recursoId}
              >
                <option value="">
                  {opcoes.length === 0 ? T.semRecursoDoTipo : T.escolherRecurso}
                </option>
                {opcoes.map((recurso) => (
                  <option key={recurso.id} value={recurso.id}>
                    {recurso.nome}
                  </option>
                ))}
              </NativeSelect>
              <FieldError id="link-recurso-erro" message={faltou ? T.faltouRecurso : null} />
            </ItemPresente>
          )}
        </PresencaDeItens>
      </div>
      {ligar.error && <ApiErrorAlert error={ligar.error} />}
      <Button
        className="w-full sm:w-fit"
        disabled={ligar.isPending}
        loading={ligar.isPending}
        loadingText={T.ligando}
        onClick={confirmar}
        type="button"
      >
        <Link2 aria-hidden="true" />
        {T.ligar}
      </Button>
    </div>
  );
}

/**
 * @param {{ recursos: object[], podeEditar: boolean, onAviso: (aviso: string) => void }} props
 */
export function AbaLinkPublico({ recursos, podeEditar, onAviso }) {
  const links = useLinksDeAgendamento({ enabled: podeEditar });
  const revogar = useRevogarLink();
  const [revogando, setRevogando] = useState(null);
  const itens = links.data?.itens ?? [];

  const cabecalho = <CabecalhoDaSecao descricao={T.descricao} titulo={T.titulo} />;
  const comoFunciona = (
    <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
      {T.comoFunciona.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );

  if (!podeEditar) {
    return (
      <div className="grid gap-4">
        {cabecalho}
        {comoFunciona}
        <Alert variant="info">
          <p className="text-foreground">{T.semPermissao}</p>
        </Alert>
      </div>
    );
  }

  let conteudo;

  if (links.error && !links.data) {
    conteudo = (
      <ErroDaSecao erro={links.error} onTentar={() => void links.refetch()} titulo={T.erro} />
    );
  } else {
    conteudo = (
      <div className="grid gap-3">
        {itens.length === 0 ? (
          <EmptyState description={T.vazioDescricao} icon={Link2} title={T.vazio} />
        ) : (
          <ListaAnimada
            className="relative grid gap-2"
            entrar={false}
            ordem={itens.map((item) => item.id)}
          >
            <PresencaDeItens>
              {itens.map((link) => (
                <LinhaDoLink key={link.id} link={link} onAviso={onAviso} onRevogar={setRevogando} />
              ))}
            </PresencaDeItens>
          </ListaAnimada>
        )}
        <LigarNovo links={itens} onAviso={onAviso} recursos={recursos} />
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {cabecalho}
      {comoFunciona}
      <AsyncContent loading={links.isPending} skeleton={<ListaSkeleton linhas={2} />}>
        {conteudo}
      </AsyncContent>

      <ModalPresence>
        {revogando && (
          <ConfirmationDialog
            confirmLabel={T.confirmarRevogar.rotulo}
            description={T.confirmarRevogar.descricao}
            onClose={() => setRevogando(null)}
            onConfirm={async () => {
              await revogar.mutateAsync(revogando.id);
              onAviso(T.sucessoRevogado);
            }}
            pendingLabel={T.confirmarRevogar.pendente}
            title={T.confirmarRevogar.titulo}
          />
        )}
      </ModalPresence>
    </div>
  );
}
