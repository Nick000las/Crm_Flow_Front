/**
 * @file Renderiza card comments, na área de Kanban, expondo os estados e eventos necessários à
 * interface.
 */
import { useState } from 'react';
import { MessageSquare, Send, Trash2 } from 'lucide-react';

import { LoadingState } from '@/components/loading-state';
import { ItemPresente, PresencaDeItens } from '@/components/motion/presenca';
import { ItemRecolhivel, ListaRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { Surge } from '@/modules/crm/components/surge';

const MENTION_TOKEN_RE = /@\{([0-9a-f-]{36})\}/gi;

function formatMentions(text, members) {
  return text.replace(
    MENTION_TOKEN_RE,
    (_, id) => `@${members.find((m) => m.id === id)?.nome || 'participante'}`,
  );
}

function collectMentionTokens(text, members) {
  const entries = [];
  const seen = new Set();

  for (const match of text.matchAll(MENTION_TOKEN_RE)) {
    const id = match[1];
    const label = `@${members.find((m) => m.id === id)?.nome || 'participante'}`;

    if (!seen.has(label)) {
      seen.add(label);
      entries.push([label, `@{${id}}`]);
    }
  }

  return entries.sort((a, b) => b[0].length - a[0].length);
}

function restoreMentions(text, mentionEntries) {
  let result = text;

  for (const [label, token] of mentionEntries) {
    result = result.replaceAll(label, token);
  }

  return result;
}

export function CardComments({
  comments,
  members = [],
  readOnly = false,
  loading = false,
  submitting = false,
  error,
  busy,
  canManage,
  userId,
  onComment,
  onDelete,
  onEdit,
  onDraftChange,
}) {
  const [editing, setEditing] = useState(null);
  const [editOriginal, setEditOriginal] = useState('');
  const [editMentions, setEditMentions] = useState([]);
  const [editText, setEditText] = useState('');
  const [content, setContent] = useState('');
  const [mentioned, setMentioned] = useState([]);
  // A lista animada só monta depois da primeira carga, que assim não entra item a item. As
  // recargas seguintes a mantêm montada.
  const [primeiraCargaFeita, setPrimeiraCargaFeita] = useState(!loading);

  if (!loading && !primeiraCargaFeita) {
    setPrimeiraCargaFeita(true);
  }

  function notifyDraft(nextContent, nextEditing, nextEditText, nextEditOriginal) {
    const hasNewDraft = Boolean(nextContent.trim());
    const hasEditDraft = Boolean(nextEditing) && nextEditText !== nextEditOriginal;

    onDraftChange(hasNewDraft || hasEditDraft);
  }

  return (
    <section className="kb-card-comments relative" aria-labelledby="kb-comments-title">
      <h3 id="kb-comments-title">
        <MessageSquare className="size-4" aria-hidden="true" /> Comentários{' '}
        <span>{comments.length}</span>
      </h3>
      {!readOnly && (
        <Form
          noValidate
          onSubmit={async (event) => {
            event.preventDefault();

            const form = event.currentTarget;
            const content = new FormData(form).get('conteudo').trim();

            if (
              content &&
              (await onComment(
                content,
                mentioned.map((member) => member.id),
              ))
            ) {
              setContent('');
              setMentioned([]);
              form.reset();
              notifyDraft('', editing, editText, editOriginal);
            }
          }}
        >
          <label>
            Escreva um comentário
            <Textarea
              id="kb-comment-input"
              name="conteudo"
              value={content}
              onChange={(event) => {
                const next = event.target.value;

                setContent(next);
                notifyDraft(next, editing, editText, editOriginal);
              }}
              placeholder="Compartilhe uma atualização com a equipe…"
              required
              maxLength={10000}
              disabled={busy}
            />
          </label>
          <label>
            Mencionar participante
            <NativeSelect
              disabled={busy}
              value=""
              wrapperClassName="w-full"
              onChange={(event) => {
                const member = members.find((item) => item.id === event.target.value);

                if (member) {
                  setContent((value) => `${value}${value ? ' ' : ''}@${member.nome} `);

                  setMentioned((current) =>
                    current.some((item) => item.id === member.id) ? current : [...current, member],
                  );

                  onDraftChange(true);
                }
              }}
            >
              <option value="">Escolher participante…</option>
              {members
                .filter((m) => m.id !== userId)
                .map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.nome}
                  </option>
                ))}
            </NativeSelect>
          </label>
          <Surge
            className="relative flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
            gap={3}
            visivel={mentioned.length > 0}
          >
            <span>Notificar:</span>
            <PresencaDeItens>
              {mentioned.map((member) => (
                <ItemPresente as="span" deslocar={false} key={member.id}>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    aria-label={`Remover menção de ${member.nome}`}
                    onClick={() =>
                      setMentioned((current) => current.filter((m) => m.id !== member.id))
                    }
                  >
                    {member.nome} ×
                  </Button>
                </ItemPresente>
              ))}
            </PresencaDeItens>
          </Surge>
          <Button
            variant="outline"
            disabled={busy}
            type="submit"
            loading={submitting}
            loadingText="Enviando comentário…"
          >
            <Send className="size-4" aria-hidden="true" /> Comentar
          </Button>
        </Form>
      )}
      <Recolhivel aberto={loading && comments.length === 0}>
        <LoadingState inline label="Carregando comentários…" />
      </Recolhivel>
      <Recolhivel aberto={Boolean(error)}>
        <Alert variant="destructive" role="alert">
          {error}
        </Alert>
      </Recolhivel>
      <Recolhivel aberto={!loading && !error && comments.length === 0} className="flow-root">
        <p className="kb-hint">As conversas da equipe sobre este card aparecerão aqui.</p>
      </Recolhivel>
      {primeiraCargaFeita && (
        <ListaRecolhivel ids={comments.map((comment) => comment.id)}>
          {comments.map((comment) => (
            <ItemRecolhivel key={comment.id} className="last:[&_.kb-comment]:border-b-0!">
              <article className="kb-comment">
                <div className="kb-comment-heading">
                  <strong>{comment.autor || 'Usuário'}</strong>
                  <time dateTime={comment.createdAt}>
                    {new Date(comment.createdAt).toLocaleString('pt-BR', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </time>
                </div>
                <TrocaDeConteudo
                  chave={editing === comment.id ? 'edicao' : 'leitura'}
                  deslocar={false}
                >
                  {editing === comment.id ? (
                    <Form
                      noValidate
                      onSubmit={async (event) => {
                        event.preventDefault();

                        const payload = restoreMentions(editText.trim(), editMentions);

                        if (payload && (await onEdit(comment.id, payload))) {
                          setEditing(null);
                          setEditOriginal('');
                          setEditMentions([]);
                          notifyDraft(content, null, '', '');
                        }
                      }}
                    >
                      <label>
                        Editar comentário
                        <Textarea
                          id="kb-comment-edit"
                          value={editText}
                          maxLength={10000}
                          disabled={busy}
                          onChange={(event) => {
                            const next = event.target.value;

                            setEditText(next);
                            notifyDraft(content, editing, next, editOriginal);
                          }}
                        />
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button type="submit" disabled={busy || !editText.trim()}>
                          Salvar comentário
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={busy}
                          onClick={() => {
                            setEditing(null);
                            setEditOriginal('');
                            setEditMentions([]);
                            notifyDraft(content, null, '', '');
                          }}
                        >
                          Cancelar edição
                        </Button>
                      </div>
                    </Form>
                  ) : (
                    <p>{formatMentions(comment.conteudo, members)}</p>
                  )}
                </TrocaDeConteudo>
                {comment.editedAt && (
                  <small>
                    Editado em{' '}
                    {new Date(comment.editedAt).toLocaleString('pt-BR', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </small>
                )}
                {!readOnly && (comment.usuarioId === userId || canManage) && (
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    {comment.usuarioId === userId && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        // Desligado, e não escondido: sumir empurraria o "Excluir" ao lado.
                        disabled={busy || Boolean(editing)}
                        onClick={() => {
                          const formatted = formatMentions(comment.conteudo, members);

                          setEditing(comment.id);
                          setEditOriginal(formatted);
                          setEditMentions(collectMentionTokens(comment.conteudo, members));
                          setEditText(formatted);
                          notifyDraft(content, comment.id, formatted, formatted);
                        }}
                      >
                        Editar comentário
                      </Button>
                    )}
                    <Button
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      variant="ghost"
                      size="sm"
                      type="button"
                      disabled={busy}
                      onClick={() => onDelete(comment.id)}
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" /> Excluir comentário
                    </Button>
                  </div>
                )}
              </article>
            </ItemRecolhivel>
          ))}
        </ListaRecolhivel>
      )}
    </section>
  );
}
