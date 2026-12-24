/**
 * @file Aba "Formulários" da ficha (FM2, `crm.formularios`): gera o link pessoal de um
 * formulário publicado e mostra o histórico.
 */
import { useState } from 'react';
import { ClipboardList, Copy, Link2, RotateCcw, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { LoadingState } from '@/components/loading-state';
import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { ListaQueAbre, VazioOuLista } from '@/components/motion/lista-que-abre';
import { ModalPresence } from '@/components/motion/modal-presence';
import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { Surge } from '@/components/motion/surge';
import { SelectSimples } from '@/components/select-simples';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { cn } from '@/lib/utils';
import { isAccessError, toApiError } from '@/services/api';

import { PAPEIS_GESTAO, ROTULO_USUARIO_REMOVIDO } from '../../constants';
import {
  useAlertasDaPessoa,
  useFormulariosDisponiveis,
  useLinksDaPessoa,
  useObterLink,
  useRespostasDeFormulario,
  useRevogarLink,
} from '../../hooks/use-links-formulario';
import { formatarInstante } from '../../lib/formatadores';
import {
  estadoDoLink,
  motivoSemEnvio,
  primeiroNomeDoLead,
  STATUS_LINK,
} from '../../lib/links-formulario';
import { precisaRevisar, rotuloDeQuemPreencheu } from '../../lib/respostas-formulario';
import { ROTAS_CRM } from '../../rotas';
import { ControleTravado } from '../controle-travado';
import { TodosOsAlertas } from './alertas-da-pessoa';
import { EnvioDoLink } from './envio-do-link';
import { RespostaDialog } from './resposta-dialog';

const STATUS_NAO_ENCONTRADO = 404;
const MENSAGEM_INDISPONIVEL = 'Este formulário foi desativado ou não tem versão publicada.';
const RESPOSTAS_VAZIAS = [];
// Seção sem nada: o título e a frase lado a lado.
const EM_UMA_LINHA = 'flex flex-wrap items-baseline justify-between';

function Carregando() {
  return (
    <div className="grid gap-2" aria-busy="true">
      <LoadingState somenteLeitor label="Carregando formulários…" />
      <Skeleton className="h-16" />
      <Skeleton className="h-24" />
    </div>
  );
}

/** Mensagem do erro ao obter o link: o 404 diz o que aconteceu com o formulário. */
function ErroDoLink({ error }) {
  if (!error) {
    return null;
  }

  if (toApiError(error).status === STATUS_NAO_ENCONTRADO) {
    return (
      <p
        className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        role="alert"
      >
        {MENSAGEM_INDISPONIVEL}
      </p>
    );
  }

  return (
    <ApiErrorAlert error={error} id="formulario-link-erro" title="Não foi possível obter o link" />
  );
}

/**
 * Aba "Formulários" da ficha (FM2, `crm.formularios`): gera o link pessoal de
 * um formulário publicado e mostra o histórico. O token só vem dentro da `url`
 * do POST, então "Copiar de novo" pede de novo, e o back devolve o mesmo. As
 * respostas recebidas (FM4) abrem num dialog; a aberta mora no `LeadAbas`,
 * porque o histórico também abre uma.
 *
 * @param {{
 *   lead: import('../../types').Lead,
 *   nomePorId: Map<string, string>,
 *   respostaAberta: string | null,
 *   onAbrirResposta: (respostaId: string | null) => void,
 * }} props
 */
export function AbaFormularios({ lead, nomePorId, respostaAberta, onAbrirResposta }) {
  const { user } = useAuth();
  const gestao = podeVer({ roles: PAPEIS_GESTAO }, user);
  const disponiveisQuery = useFormulariosDisponiveis();
  const linksQuery = useLinksDaPessoa(lead.id);
  // A aba já esmaece: só anima de novo o que chegou depois do esqueleto.
  const respostasQuery = useRespostasDeFormulario(lead.id);
  // Os alertas têm a própria seção; aqui só para saber se a pessoa ainda não tem nada.
  const alertasQuery = useAlertasDaPessoa(lead.id, { todos: true });
  const carregando = [disponiveisQuery, linksQuery, respostasQuery, alertasQuery].some(
    (consulta) => consulta.isPending,
  );
  const [esperou] = useState(carregando);
  const obter = useObterLink(lead.id);
  const revogar = useRevogarLink(lead.id);
  const [escolhido, setEscolhido] = useState('');
  const [obtido, setObtido] = useState(null);
  const [aRevogar, setARevogar] = useState(null);
  const [avisoCopiado, setAvisoCopiado] = useState('');

  const erro = disponiveisQuery.error ?? linksQuery.error;

  if (isAccessError(erro)) {
    return <AcessoIndisponivel error={erro} />;
  }

  if (erro) {
    return <ApiErrorAlert error={erro} id="formularios-pessoa-erro" />;
  }

  if (carregando) {
    return <Carregando />;
  }

  const disponiveis = disponiveisQuery.data;
  const links = linksQuery.data;
  const respostas = respostasQuery.data ?? RESPOSTAS_VAZIAS;
  const respostaDoLink = (linkId) => respostas.find((resposta) => resposta.linkId === linkId);
  const semRespostas = respostas.length === 0 && !respostasQuery.error;
  // Sem link, resposta nem alerta: um aviso só, no lugar de três seções vazias.
  const semNada =
    links.length === 0 && semRespostas && !alertasQuery.error && !alertasQuery.data?.length;
  const aberta = respostas.find((resposta) => resposta.id === respostaAberta) ?? null;
  const motivo = motivoSemEnvio(lead);
  const formId = disponiveis.some((formulario) => formulario.id === escolhido)
    ? escolhido
    : (disponiveis[0]?.id ?? '');

  function pedirLink(id, nome, { copiarDireto = false } = {}) {
    setAvisoCopiado('');

    if (!copiarDireto) {
      setObtido(null);
    }

    obter.mutate(id, {
      onSuccess: async (resposta) => {
        setObtido({ ...resposta, formulario: nome });

        if (resposta?.url && navigator.clipboard?.writeText) {
          try {
            await navigator.clipboard.writeText(resposta.url);

            setAvisoCopiado(
              copiarDireto
                ? `Link de "${nome}" copiado para a área de transferência.`
                : `Link gerado e copiado para a área de transferência.`,
            );
          } catch {
            // Navegador bloqueou clipboard; o card EnvioDoLink segue disponível com botão Copiar.
          }
        }
      },
    });
  }

  return (
    <div className={cn('grid gap-5', esperou && 'flow-entra')}>
      <StatusToast message={avisoCopiado} onDismiss={() => setAvisoCopiado('')} />
      <section aria-labelledby="formularios-enviar-titulo" className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold" id="formularios-enviar-titulo">
            Enviar um formulário
          </h3>
          {gestao && disponiveis.length > 0 && (
            <Link
              className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              to={ROTAS_CRM.FORMULARIOS}
            >
              Gerenciar formulários
            </Link>
          )}
        </div>
        {disponiveis.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhum formulário ativo e publicado.{' '}
            {gestao && (
              <Link className="underline underline-offset-4" to={ROTAS_CRM.FORMULARIOS}>
                Montar em Formulários
              </Link>
            )}
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <SelectSimples
              aria-label="Formulário"
              className="w-full sm:w-64"
              disabled={Boolean(motivo)}
              onChange={(valor) => valor && setEscolhido(valor)}
              opcoes={disponiveis.map((formulario) => ({
                valor: formulario.id,
                rotulo: `${formulario.nome} (v${formulario.versao})`,
              }))}
              value={formId}
            />
            <ControleTravado motivo={motivo} motivoId="formularios-gerar-motivo">
              <Button
                aria-busy={obter.isPending}
                aria-describedby={motivo ? 'formularios-gerar-motivo' : undefined}
                className={motivo ? 'pointer-events-none' : undefined}
                disabled={Boolean(motivo) || !formId || obter.isPending}
                onClick={() =>
                  pedirLink(formId, disponiveis.find((formulario) => formulario.id === formId).nome)
                }
                type="button"
                loading={obter.isPending}
                loadingText="Gerando…"
              >
                <Link2 aria-hidden="true" />
                {'Gerar e copiar link'}
              </Button>
            </ControleTravado>
          </div>
        )}
        <Surge gap={2} visivel={Boolean(obter.error)}>
          <ErroDoLink error={obter.error} />
        </Surge>
        <Surge gap={2} visivel={Boolean(obtido)}>
          {obtido && (
            <EnvioDoLink
              key={obtido.url}
              obtido={obtido}
              primeiroNome={primeiroNomeDoLead(lead)}
              telefone={lead.telefone}
            />
          )}
        </Surge>
      </section>

      <VazioOuLista
        aviso={
          <EmptyState
            className="py-8"
            description="Os links enviados, as respostas e os alertas deste lead aparecem aqui."
            icon={ClipboardList}
            title="Nenhum formulário enviado ainda"
          />
        }
        vazio={semNada}
      >
        <div className="grid gap-5">
          <section
            aria-labelledby="formularios-respostas-titulo"
            className={cn('grid gap-2', semRespostas && EM_UMA_LINHA)}
          >
            <h3 className="text-sm font-semibold" id="formularios-respostas-titulo">
              Respostas recebidas
            </h3>
            <ApiErrorAlert error={respostasQuery.error} id="formularios-respostas-erro" />
            {respostas.length === 0 ? (
              semRespostas && (
                <p className="text-sm text-muted-foreground">Nenhuma resposta ainda.</p>
              )
            ) : (
              <ul className="surface-subtle grid divide-y divide-border/60 overflow-hidden">
                {respostas.map((resposta) => (
                  <li key={resposta.id}>
                    <button
                      className="grid w-full gap-1 px-3.5 py-2.5 text-left text-sm outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring/50"
                      onClick={() => onAbrirResposta(resposta.id)}
                      type="button"
                    >
                      <span className="flex flex-wrap items-baseline justify-between gap-2">
                        <span>
                          <span className="font-medium">{resposta.formulario.nome}</span>
                          <span className="ml-2 text-xs text-muted-foreground">
                            v{resposta.versao.versao}
                          </span>
                        </span>
                        {precisaRevisar(resposta) && (
                          <span className="rounded-md border border-warning/40 bg-warning/10 px-1.5 py-0.5 text-3xs font-semibold tracking-wide text-warning uppercase">
                            Revisar
                          </span>
                        )}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        <span className="tabular-nums">
                          {formatarInstante(resposta.respondidoEm)}
                        </span>
                        {' · '}
                        {rotuloDeQuemPreencheu(resposta)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <TodosOsAlertas leadId={lead.id} onAbrirResposta={onAbrirResposta} />

          <section
            aria-labelledby="formularios-historico-titulo"
            className={cn('grid gap-2', links.length === 0 && EM_UMA_LINHA)}
          >
            <h3 className="text-sm font-semibold" id="formularios-historico-titulo">
              Links enviados
            </h3>
            {links.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum link ainda.</p>
            ) : (
              <ListaQueAbre
                className="surface-subtle divide-y divide-border/60 overflow-hidden"
                ordem={links.map((link) => link.id)}
              >
                {links.map((link) => {
                  const { rotulo, acao } = estadoDoLink(link);
                  const criadoPor = link.criadoPor
                    ? (nomePorId.get(link.criadoPor) ?? ROTULO_USUARIO_REMOVIDO)
                    : null;

                  return (
                    <ItemRecolhivel as="li" data-item-animado={link.id} key={link.id}>
                      <AlturaNaTroca
                        chave={`${link.status} ${acao}`}
                        className="grid gap-2 px-3.5 py-3 text-sm"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span>
                            <span className="font-medium">{link.formulario.nome}</span>
                            <span className="ml-2 text-xs text-muted-foreground">
                              v{link.versao.versao}
                            </span>
                          </span>
                          <span className="text-xs">{rotulo}</span>
                        </div>
                        <dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <div className="flex gap-1">
                            <dt>Criado em</dt>
                            <dd className="tabular-nums">{formatarInstante(link.criadoEm)}</dd>
                          </div>
                          <div className="flex gap-1">
                            <dt>Vence em</dt>
                            <dd className="tabular-nums">{formatarInstante(link.expiraEm)}</dd>
                          </div>
                          {criadoPor && (
                            <div className="flex gap-1">
                              <dt>Por</dt>
                              <dd>{criadoPor}</dd>
                            </div>
                          )}
                        </dl>
                        {link.status === STATUS_LINK.RESPONDIDO && respostaDoLink(link.id) && (
                          <div>
                            <Button
                              onClick={() => onAbrirResposta(respostaDoLink(link.id).id)}
                              size="sm"
                              type="button"
                              variant="outline"
                            >
                              Ver respostas
                              <span className="sr-only"> — {link.formulario.nome}</span>
                            </Button>
                          </div>
                        )}
                        {acao && !motivo && (
                          <div className="flex flex-wrap gap-2">
                            <Button
                              disabled={obter.isPending}
                              onClick={() =>
                                pedirLink(link.formulario.id, link.formulario.nome, {
                                  copiarDireto: acao === 'copiar',
                                })
                              }
                              size="sm"
                              type="button"
                              variant="outline"
                            >
                              {acao === 'copiar' ? (
                                <Copy aria-hidden="true" />
                              ) : (
                                <RotateCcw aria-hidden="true" />
                              )}
                              {acao === 'copiar' ? 'Copiar link' : 'Gerar novo'}
                              <span className="sr-only"> — {link.formulario.nome}</span>
                            </Button>
                            {acao === 'copiar' && (
                              <Button
                                onClick={() => setARevogar(link)}
                                size="sm"
                                type="button"
                                variant="ghost"
                              >
                                <XCircle aria-hidden="true" />
                                Revogar
                                <span className="sr-only"> — {link.formulario.nome}</span>
                              </Button>
                            )}
                          </div>
                        )}
                      </AlturaNaTroca>
                    </ItemRecolhivel>
                  );
                })}
              </ListaQueAbre>
            )}
          </section>
        </div>
      </VazioOuLista>

      <RespostaDialog
        lead={lead}
        nomePorId={nomePorId}
        onFechar={() => onAbrirResposta(null)}
        resposta={aberta}
      />

      <ModalPresence>
        {aRevogar && (
          <ConfirmationDialog
            busy={revogar.isPending}
            confirmLabel="Revogar"
            description={`O link de "${aRevogar.formulario.nome}" deixa de abrir na hora. Para enviar de novo, gere outro.`}
            onClose={() => setARevogar(null)}
            onConfirm={async () => {
              await revogar.mutateAsync(aRevogar.id);
              setObtido(null);
            }}
            pendingLabel="Revogando…"
            title="Revogar o link?"
          />
        )}
      </ModalPresence>
    </div>
  );
}
