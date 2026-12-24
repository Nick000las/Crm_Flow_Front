/**
 * @file Seção "Equipes e filas" das Configurações do Atendimento (S3-C01 a S3-C03): ligar o
 * roteamento por carteira (desligado por padrão), o limite padrão de conversas abertas, as filas e
 * quem recebe cada uma, e a presença, a carga e o limite próprio de cada pessoa. Só o DONO muda;
 * o MASTER só lê; o OPERADOR vê o aviso (a presença dele fica no inbox).
 */
import { useId, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { FieldError } from '@/components/field-error';
import { ListaQueAbre } from '@/components/motion/lista-que-abre';
import { ModalPresence } from '@/components/motion/modal-presence';
import { ItemRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { StatusToast } from '@/components/status-toast';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/hooks/useAuth';
import { ROLES } from '@/lib/roles';

import {
  useApagarFila,
  useDefinirLimiteDoAtendente,
  useDefinirRoteamento,
  usePainelDoRoteamento,
} from '../../hooks/use-equipes';
import { useRascunhoDaSecao } from '../../hooks/use-rascunho-da-secao';
import {
  estadoDoAtendente,
  ESTADOS_DA_PRESENCA,
  limiteDoTexto,
  podeConfigurarEquipes,
  textoDoLimite,
} from '../../lib/equipes';
import { TEXTOS_EQUIPES as T } from '../../lib/equipes-textos';
import { FilaDialog } from './fila-dialog';
import { SecaoSla } from './secao-sla';

const VARIANTE_DA_PRESENCA = Object.freeze({
  [ESTADOS_DA_PRESENCA.DISPONIVEL]: 'success',
  [ESTADOS_DA_PRESENCA.AUSENTE]: 'outline',
  [ESTADOS_DA_PRESENCA.FORA_DO_HORARIO]: 'outline',
});

/** O campo de limite (vazio = sem limite / padrão); salva pela barra da tela. */
function CampoDeLimite({
  rotulo,
  ajuda,
  placeholder,
  valor,
  limites,
  desabilitado,
  onSalvar,
  salvando,
}) {
  const id = useId();
  const [texto, setTexto] = useState(null);
  const atual = texto ?? textoDoLimite(valor);
  const lido = limiteDoTexto(atual, limites);
  const invalido = lido === undefined;
  const limpar = () => setTexto(null);

  useRascunhoDaSecao({
    sujo: !desabilitado && texto !== null && lido !== valor,
    salvando,
    podeSalvar: !invalido,
    salvar: () => onSalvar(lido, limpar),
    descartar: limpar,
  });

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={`${id}-limite`}>{rotulo}</Label>
      <Input
        aria-describedby={
          `${ajuda ? `${id}-ajuda` : ''}${invalido ? ` ${id}-erro` : ''}`.trim() || undefined
        }
        aria-invalid={invalido ? true : undefined}
        className="w-28"
        disabled={desabilitado}
        id={`${id}-limite`}
        inputMode="numeric"
        onChange={(evento) => setTexto(evento.target.value)}
        placeholder={placeholder}
        value={atual}
      />
      {ajuda && (
        <p className="text-xs text-muted-foreground" id={`${id}-ajuda`}>
          {ajuda}
        </p>
      )}
      <FieldError
        id={`${id}-erro`}
        message={invalido ? T.limiteInvalido(limites.limiteMinimo, limites.limiteMaximo) : null}
      />
    </div>
  );
}

function Roteamento({ painel, podeMudar, onAviso }) {
  const id = useId();
  const gravar = useDefinirRoteamento();

  return (
    <Card className="grid gap-4 p-5" layout="plain">
      <div className="flex items-start justify-between gap-4">
        <div className="grid min-w-0 gap-1">
          <Label htmlFor={`${id}-ativo`}>{T.roteamentoChave}</Label>
          <p className="text-sm text-muted-foreground" id={`${id}-estado`}>
            {painel.ativo ? T.roteamentoLigado : T.roteamentoDesligado}
          </p>
        </div>
        <Switch
          aria-describedby={`${id}-estado`}
          checked={painel.ativo}
          disabled={!podeMudar || gravar.isPending}
          id={`${id}-ativo`}
          onCheckedChange={(ativo) =>
            gravar.mutate(
              { ativo, limitePadrao: painel.limitePadrao },
              { onSuccess: () => onAviso(T.salvo) },
            )
          }
        />
      </div>

      <ul className="grid list-disc gap-1.5 pl-5 text-sm text-muted-foreground">
        {T.regras.map((regra) => (
          <li key={regra}>{regra}</li>
        ))}
      </ul>

      <Recolhivel aberto={painel.ativo && !painel.dentroDoHorario}>
        <Alert variant="warning">
          <p className="text-foreground">{T.foraDoHorarioAgora}</p>
        </Alert>
      </Recolhivel>

      <CampoDeLimite
        ajuda={T.limitePadraoAjuda(painel.limites.limiteMinimo, painel.limites.limiteMaximo)}
        desabilitado={!podeMudar}
        limites={painel.limites}
        onSalvar={(limitePadrao, limpar) =>
          gravar.mutate(
            { ativo: painel.ativo, limitePadrao },
            {
              onSuccess: () => {
                limpar();
                onAviso(T.salvo);
              },
            },
          )
        }
        placeholder={T.semLimite}
        rotulo={T.limitePadraoRotulo}
        salvando={gravar.isPending}
        valor={painel.limitePadrao}
      />

      <ApiErrorAlert error={gravar.error} title={T.erroSalvar} />
    </Card>
  );
}

function Filas({ painel, podeMudar, onAviso }) {
  const [editando, setEditando] = useState(/** @type {null | { fila: object | null }} */ (null));
  const [apagando, setApagando] = useState(null);
  const apagar = useApagarFila();
  const nomes = new Map(
    painel.atendentes.map((atendente) => [atendente.usuarioId, atendente.nome]),
  );
  const noLimiteDeFilas = painel.filas.length >= painel.limites.filas;

  return (
    <section aria-labelledby="equipes-filas" className="grid gap-3">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="grid gap-1">
            <h3 className="text-sm font-semibold" id="equipes-filas">
              {T.filasTitulo}
            </h3>
            <p className="text-sm text-muted-foreground">{T.filasDescricao}</p>
          </div>
          {podeMudar && (
            <Button
              disabled={noLimiteDeFilas}
              onClick={() => setEditando({ fila: null })}
              size="sm"
              type="button"
              variant="outline"
            >
              <Plus aria-hidden="true" data-icon="inline-start" />
              {T.novaFila}
            </Button>
          )}
        </div>
        <Recolhivel aberto={podeMudar && noLimiteDeFilas}>
          <p className="pt-2 text-xs text-muted-foreground">
            {T.limiteDeFilas(painel.limites.filas)}
          </p>
        </Recolhivel>
      </div>

      <ListaQueAbre className="-mb-2" ordem={painel.filas.map((fila) => fila.id)}>
        {painel.filas.map((fila) => (
          <ItemRecolhivel as="li" data-item-animado={fila.id} key={fila.id}>
            <div className="pb-2">
              <Card
                className="flex flex-wrap items-start justify-between gap-3 p-4"
                data-fila={fila.id}
                layout="plain"
              >
                <div className="grid min-w-0 gap-1">
                  <p className="flex items-center gap-2 text-sm font-medium">
                    {fila.nome}
                    {fila.padrao && <Badge variant="outline">{T.padrao}</Badge>}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {T.membros(fila.membros.length)} · {T.semDono(fila.semDono)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {fila.membros.length > 0
                      ? fila.membros.map((id) => nomes.get(id) ?? '—').join(', ')
                      : T.semMembros}
                  </p>
                </div>
                {podeMudar && (
                  <div className="flex items-center gap-1">
                    <Button
                      aria-label={`${T.editarFila}: ${fila.nome}`}
                      onClick={() => setEditando({ fila })}
                      size="icon-sm"
                      type="button"
                      variant="ghost"
                    >
                      <Pencil aria-hidden="true" />
                    </Button>
                    {!fila.padrao && (
                      <Button
                        aria-label={`${T.apagarFila}: ${fila.nome}`}
                        onClick={() => setApagando(fila)}
                        size="icon-sm"
                        type="button"
                        variant="ghost"
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                )}
              </Card>
            </div>
          </ItemRecolhivel>
        ))}
      </ListaQueAbre>

      <FilaDialog
        atendentes={painel.atendentes}
        fila={editando?.fila ?? null}
        limiteDoNome={painel.limites.nomeDaFila}
        onOpenChange={(aberto) => !aberto && setEditando(null)}
        onSalva={() => onAviso(T.salvo)}
        open={Boolean(editando)}
      />

      <ModalPresence>
        {apagando && (
          <ConfirmationDialog
            confirmLabel={T.apagarConfirmar}
            description={T.apagarDescricao}
            onClose={() => setApagando(null)}
            onConfirm={async () => {
              await apagar.mutateAsync(apagando.id);
              onAviso(T.salvo);
            }}
            pendingLabel={T.apagando}
            title={T.apagarTitulo}
          />
        )}
      </ModalPresence>
    </section>
  );
}

function Atendentes({ painel, podeMudar, onAviso }) {
  const gravar = useDefinirLimiteDoAtendente();
  const [salvandoId, setSalvandoId] = useState(null);

  return (
    <section aria-labelledby="equipes-atendentes" className="grid gap-3">
      <div className="grid gap-1">
        <h3 className="text-sm font-semibold" id="equipes-atendentes">
          {T.atendentesTitulo}
        </h3>
        <p className="text-sm text-muted-foreground">{T.atendentesDescricao}</p>
      </div>
      <ul className="grid gap-2">
        {painel.atendentes.map((atendente) => {
          const estado = estadoDoAtendente(atendente, painel.dentroDoHorario);

          return (
            <li key={atendente.usuarioId}>
              <Card
                className="flex flex-wrap items-start justify-between gap-3 p-4"
                data-atendente={atendente.usuarioId}
                layout="plain"
              >
                <div className="grid min-w-0 gap-1">
                  <p className="text-sm font-medium">
                    {atendente.nome}
                    {atendente.papel === ROLES.DONO && (
                      <span className="ml-2 text-xs font-normal text-muted-foreground">
                        {T.proprietario}
                      </span>
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant={VARIANTE_DA_PRESENCA[estado]}>{T.presenca[estado]}</Badge>
                    <span className="tabular-nums">
                      {T.colunaConversas}: {T.carga(atendente.abertas, atendente.limiteEfetivo)}
                    </span>
                    {atendente.noLimite && <Badge variant="warning">{T.noLimite}</Badge>}
                  </div>
                </div>
                <CampoDeLimite
                  desabilitado={!podeMudar}
                  limites={painel.limites}
                  onSalvar={(limite, limpar) => {
                    setSalvandoId(atendente.usuarioId);

                    gravar.mutate(
                      { usuarioId: atendente.usuarioId, limite },
                      {
                        onSuccess: () => {
                          limpar();
                          onAviso(T.salvo);
                        },
                        onSettled: () => setSalvandoId(null),
                      },
                    );
                  }}
                  placeholder={T.limiteProprioPlaceholder}
                  rotulo={
                    <>
                      {T.limiteCurto}
                      <span className="sr-only">{T.limiteProprioDe(atendente.nome)}</span>
                    </>
                  }
                  salvando={gravar.isPending && salvandoId === atendente.usuarioId}
                  valor={atendente.limite}
                />
              </Card>
            </li>
          );
        })}
      </ul>
      <ApiErrorAlert error={gravar.error} title={T.erroSalvar} />
    </section>
  );
}

export function SecaoEquipes() {
  const { user } = useAuth();
  const { data, isPending, error } = usePainelDoRoteamento();
  const [aviso, setAviso] = useState('');
  const podeMudar = podeConfigurarEquipes(user?.role);

  if (user?.role === ROLES.OPERADOR) {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {T.soDono}
      </p>
    );
  }

  if (error) {
    return <ApiErrorAlert error={error} title={T.erroCarregarTitulo} />;
  }

  if (isPending || !data) {
    return (
      <div aria-busy="true" role="status">
        <span className="sr-only">{T.carregando}</span>
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="flow-entra grid gap-6" data-secao-equipes="">
      <p className="text-sm text-muted-foreground">{T.descricao}</p>
      {!podeMudar && (
        <p className="text-xs text-muted-foreground" role="note">
          {T.soDono}
        </p>
      )}

      <section aria-labelledby="equipes-roteamento" className="grid gap-3">
        <h3 className="text-sm font-semibold" id="equipes-roteamento">
          {T.roteamentoTitulo}
        </h3>
        <Roteamento onAviso={setAviso} painel={data} podeMudar={podeMudar} />
      </section>

      <Filas onAviso={setAviso} painel={data} podeMudar={podeMudar} />
      <Atendentes onAviso={setAviso} painel={data} podeMudar={podeMudar} />
      <SecaoSla
        onSalvo={() => setAviso(T.salvo)}
        podeMudar={podeMudar}
        roteamentoAtivo={data.ativo}
      />

      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </div>
  );
}
