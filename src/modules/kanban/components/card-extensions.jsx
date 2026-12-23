/**
 * @file Renderiza card extensions, na área de Kanban, expondo os estados e eventos necessários
 * à interface.
 */
import { useState } from 'react';
import { ExternalLink, Link2, Paperclip, Plus, Repeat, UserCheck, Workflow, X } from 'lucide-react';
import { Link } from 'react-router-dom';

import { FieldError } from '@/components/field-error';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { TextoCortado } from '@/components/texto-cortado';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { useEsperou } from '@/hooks/use-esperou';
import { cn } from '@/lib/utils';
import { ROTAS_CRM } from '@/modules/crm/rotas';

const MAX_FILE_BYTES = 200000;

export function CardExtensions({
  details,
  onChange,
  columns,
  members,
  authApi,
  hideLegacyLead = false,
  onDraftChange,
}) {
  const [linkName, setLinkName] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [lead, setLead] = useState(details.leadId ?? '');
  const [error, setError] = useState('');
  const [linkError, setLinkError] = useState('');
  const [loading, setLoading] = useState(false);
  const links = details.links ?? [];
  const files = details.anexos ?? [];
  // O primeiro link ou anexo monta a lista; os que já vieram entram com a seção.
  const semLinks = useEsperou(links.length === 0);
  const semArquivos = useEsperou(files.length === 0);
  const rules = details.automacoes ?? [];

  function reportDraft(nextName = linkName, nextUrl = linkUrl, nextLead = lead, reading = false) {
    onDraftChange(
      Boolean(
        nextName || nextUrl || (!hideLegacyLead && nextLead !== (details.leadId ?? '')) || reading,
      ),
    );
  }

  async function addFile(event) {
    const file = event.target.files?.[0];

    event.target.value = '';

    if (!file) {
      return;
    }

    if (file.size > MAX_FILE_BYTES || files.length >= 3) {
      setError('Use até 3 arquivos de 200 KB por card. Para arquivos maiores, adicione um link.');

      return;
    }

    try {
      setLoading(true);
      reportDraft(linkName, linkUrl, lead, true);

      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'));
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.readAsDataURL(file);
      });

      onChange({
        anexos: [
          ...files,
          {
            id: crypto.randomUUID(),
            nome: file.name.slice(0, 200),
            conteudo: `data:application/octet-stream;base64,${data}`,
          },
        ],
      });

      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      reportDraft();
    }
  }

  return (
    <div className="space-y-5 border-t border-border pt-5">
      {/* Lead vinculado (legado — oculto quando CardVinculo moderno está ativo) */}
      {!hideLegacyLead && (
        <section className="space-y-2" aria-label="Lead vinculado">
          <label
            htmlFor="kb-lead"
            className="eyebrow flex items-center gap-1.5 text-muted-foreground"
          >
            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Lead do CRM (ID)
          </label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              id="kb-lead"
              value={lead}
              className="flex-1"
              onChange={(event) => {
                setLead(event.target.value);
                reportDraft(linkName, linkUrl, event.target.value);
              }}
              placeholder="Cole o ID do lead"
            />
            <Button
              type="button"
              variant="outline"
              size="default"
              className="shrink-0"
              loading={loading}
              loadingText="Verificando…"
              onClick={async () => {
                if (!lead.trim()) {
                  onChange({ leadId: null });
                  onDraftChange(Boolean(linkName || linkUrl));

                  return;
                }

                if (!/^[0-9a-f-]{36}$/i.test(lead.trim())) {
                  setError('Informe um ID válido de lead.');

                  return;
                }

                setLoading(true);

                try {
                  await authApi.get(`/crm/leads/${encodeURIComponent(lead.trim())}`);
                  onChange({ leadId: lead.trim() });
                  onDraftChange(Boolean(linkName || linkUrl));
                  setError('');
                } catch (err) {
                  setError(err.message);
                } finally {
                  setLoading(false);
                }
              }}
            >
              Vincular lead
            </Button>
          </div>
          {details.leadId && (
            <Link
              className="flow-aparece inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
              to={ROTAS_CRM.lead(details.leadId)}
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Abrir lead vinculado
            </Link>
          )}
        </section>
      )}

      {/* Links e anexos */}
      <section className="space-y-3" aria-label="Links e anexos">
        <h3 className="eyebrow flex items-center gap-1.5 text-muted-foreground">
          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
          Links e anexos
        </h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto]">
          <Input
            id="kb-link-name"
            aria-label="Nome do link"
            aria-describedby={linkError ? 'kb-link-erro' : undefined}
            aria-invalid={Boolean(linkError)}
            placeholder="Nome do link"
            maxLength={200}
            value={linkName}
            onChange={(event) => {
              setLinkName(event.target.value);
              setLinkError('');
              reportDraft(event.target.value);
            }}
          />
          <Input
            id="kb-link-url"
            aria-label="Endereço do link"
            aria-describedby={linkError ? 'kb-link-erro' : undefined}
            aria-invalid={Boolean(linkError)}
            placeholder="https://…"
            maxLength={2000}
            value={linkUrl}
            onChange={(event) => {
              setLinkUrl(event.target.value);
              setLinkError('');
              reportDraft(linkName, event.target.value);
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="default"
            className="shrink-0"
            disabled={links.length >= 20}
            onClick={() => {
              try {
                const url = new URL(linkUrl);

                if (!['http:', 'https:'].includes(url.protocol) || !linkName.trim()) {
                  throw new Error('Informe nome e endereço HTTP ou HTTPS.');
                }

                onChange({
                  links: [
                    ...links,
                    { id: crypto.randomUUID(), nome: linkName.trim(), url: url.href },
                  ],
                });

                setLinkName('');
                setLinkUrl('');
                reportDraft('', '');
                setLinkError('');
              } catch {
                setLinkError('Informe nome e endereço HTTP ou HTTPS válidos.');
              }
            }}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Link
          </Button>
        </div>
        <FieldError id="kb-link-erro" message={linkError} />

        {links.length > 0 && (
          <ListaAnimada
            as="div"
            className={cn('space-y-1.5', semLinks && 'flow-aparece')}
            ordem={links.map((item) => item.id)}
          >
            {links.map((item) => (
              <div
                data-item-animado={item.id}
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-card/60 px-3 py-1.5 text-sm"
              >
                <a
                  className="inline-flex min-w-0 items-center gap-1.5 text-primary hover:underline"
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <TextoCortado className="truncate">{item.nome}</TextoCortado>
                </a>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Remover link ${item.nome}`}
                  onClick={() => onChange({ links: links.filter((row) => row.id !== item.id) })}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </ListaAnimada>
        )}

        <div className="space-y-2 rounded-lg border border-dashed border-border bg-muted/20 p-3">
          <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
              Adicionar arquivo (até 200 KB · máximo 3)
            </span>
            <Input
              type="file"
              disabled={loading || files.length >= 3}
              onChange={addFile}
              className="text-xs file:mr-3 file:rounded-md file:border file:border-border file:bg-card file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-foreground hover:file:bg-accent"
            />
          </label>
          {files.length > 0 && (
            <ListaAnimada
              as="div"
              className={cn('space-y-1.5 pt-1', semArquivos && 'flow-aparece')}
              ordem={files.map((item) => item.id)}
            >
              {files.map((item) => (
                <div
                  data-item-animado={item.id}
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-border/70 bg-card px-2.5 py-1.5 text-xs"
                >
                  <a
                    className="flex min-w-0 font-medium text-foreground hover:text-primary hover:underline"
                    href={item.conteudo}
                    download={item.nome}
                  >
                    <TextoCortado className="truncate">{item.nome}</TextoCortado>
                  </a>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Remover anexo ${item.nome}`}
                    onClick={() => onChange({ anexos: files.filter((row) => row.id !== item.id) })}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </ListaAnimada>
          )}
        </div>
      </section>

      {/* Recorrência */}
      <div className="space-y-1.5">
        <label
          htmlFor="kb-card-recurrence"
          className="eyebrow flex items-center gap-1.5 text-muted-foreground"
        >
          <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
          Repetir ao concluir o prazo
        </label>
        <div className="relative">
          <NativeSelect
            id="kb-card-recurrence"

            value={details.recorrencia ?? 'nenhuma'}
            onChange={(event) => onChange({ recorrencia: event.target.value })}
          >
            <option value="nenhuma">Não repetir</option>
            <option value="diaria">Diariamente</option>
            <option value="semanal">Semanalmente</option>
            <option value="mensal">Mensalmente</option>
          </NativeSelect>
        </div>
        <p className="text-xs text-muted-foreground">
          Ao concluir um card com prazo, cria a próxima tarefa com o checklist reiniciado.
        </p>
      </div>

      {/* Automações por etapa */}
      {columns.length > 0 && (
        <section className="space-y-2.5" aria-label="Automações do card">
          <h3 className="eyebrow flex items-center gap-1.5 text-muted-foreground">
            <Workflow className="h-3.5 w-3.5" aria-hidden="true" />
            Ao entrar em uma coluna
          </h3>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {columns.map((column) => {
              const rule = rules.find((item) => item.colunaId === column.id);

              function patch(value) {
                onChange({
                  automacoes: [
                    ...rules.filter((item) => item.colunaId !== column.id),
                    {
                      colunaId: column.id,
                      concluir: false,
                      responsavelId: null,
                      ...rule,
                      ...value,
                    },
                  ],
                });
              }

              return (
                <div
                  key={column.id}
                  className="space-y-2.5 rounded-lg border border-border/80 bg-muted/20 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <TextoCortado as="p" className="truncate text-xs font-semibold text-foreground">
                      {column.nome}
                    </TextoCortado>
                    {rule && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        className="flow-aparece"
                        onClick={() =>
                          onChange({
                            automacoes: rules.filter((item) => item.colunaId !== column.id),
                          })
                        }
                      >
                        Remover
                      </Button>
                    )}
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
                    <Checkbox
                      checked={rule?.concluir ?? false}
                      onCheckedChange={(checkedValue) => patch({ concluir: checkedValue })}
                    />
                    Concluir prazo
                  </label>
                  <label className="grid gap-1 text-xs text-muted-foreground">
                    Prazo em dias
                    <Input
                      type="number"
                      min={0}
                      max={365}
                      value={rule?.prazoDias ?? ''}
                      onChange={(event) =>
                        patch({
                          prazoDias: event.target.value === '' ? null : Number(event.target.value),
                        })
                      }
                      placeholder="Manter prazo"
                    />
                  </label>
                  <label className="grid gap-1 text-xs text-muted-foreground">
                    Criar tarefa ao entrar
                    <Input
                      maxLength={200}
                      value={rule?.tarefa ?? ''}
                      onChange={(event) => patch({ tarefa: event.target.value })}
                      placeholder="Título da nova tarefa"
                    />
                  </label>
                  <div className="space-y-1">
                    <label className="block text-2xs font-medium text-muted-foreground">
                      Atribuir para
                    </label>
                    <div className="relative">
                      <NativeSelect
                        value={rule?.responsavelId ?? ''}
                        onChange={(event) => patch({ responsavelId: event.target.value || null })}
                      >
                        <option value="">Manter responsável</option>
                        {members.map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.nome}
                          </option>
                        ))}
                      </NativeSelect>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {error && (
        <Alert variant="destructive" role="alert" className="m-0">
          {error}
        </Alert>
      )}
    </div>
  );
}
