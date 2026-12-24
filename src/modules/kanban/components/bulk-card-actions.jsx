/**
 * @file Orienta a seleção de cards e explica o efeito das ações em lote antes de aplicá-las.
 */
import { useId, useState } from 'react';
import { ListChecks } from 'lucide-react';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { SectionIntro } from '@/components/section-intro';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { useEsperou } from '@/hooks/use-esperou';
import { cn } from '@/lib/utils';

import { LABEL_COLORS } from '../lib/card-details';

const ACTION_HELP = {
  mover:
    'Move os cards marcados para a coluna escolhida. As regras de entrada dessa coluna continuam valendo.',
  atribuir:
    'Define o responsável dos cards marcados. Escolha “Sem responsável” para retirar a atribuição.',
  etiquetar: 'Adiciona a mesma etiqueta aos cards marcados, mantendo as demais etiquetas.',
  arquivar:
    'Retira os cards marcados do quadro. Você pode recuperá-los em Mais › Cards arquivados.',
};

export function BulkCardActions({
  enabled,
  onToggle,
  selected,
  onSelectVisible,
  columns,
  members,
  busy,
  onApply,
}) {
  const [action, setAction] = useState('mover');
  const [confirmArchive, setConfirmArchive] = useState(false);
  // O campo da primeira ação entra com a barra; os das trocas seguintes têm entrada própria.
  const trocouAcao = useEsperou(action !== 'mover');
  const titleId = useId();
  const descriptionId = useId();
  const panelId = useId();
  const actionHelpId = useId();

  if (!enabled) {
    return (
      <div data-tour="kanban-board-bulk" className="flex items-center justify-end">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy}
          aria-expanded={false}
          aria-controls={panelId}
          onClick={onToggle}
          className="h-8 gap-1.5 text-xs"
        >
          <ListChecks className="size-3.5" aria-hidden="true" />
          Selecionar vários cards
        </Button>
      </div>
    );
  }

  return (
    <Card
      as="section"
      layout="plain"
      data-tour="kanban-board-bulk"
      className="grid gap-3 border-primary/30 bg-primary/[0.03] p-3"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <SectionIntro
          className="min-w-0 flex-1 basis-60"
          title="Ações em vários cards"
          description="Marque os cards no quadro ou use “Selecionar resultados” para pegar até 100 dos filtros atuais. Depois, escolha se quer mover de coluna, trocar o responsável, adicionar etiquetas ou arquivar."
          icon={ListChecks}
          titleId={titleId}
          descriptionId={descriptionId}
        />
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <Button
            type="button"
            size="sm"
            variant={enabled ? 'secondary' : 'outline'}
            disabled={busy}
            aria-expanded={enabled}
            aria-controls={panelId}
            onClick={onToggle}
            className="h-9 sm:h-8"
          >
            {enabled ? 'Encerrar seleção' : 'Selecionar cards'}
          </Button>
          {enabled && (
            <>
              <span className="text-sm text-muted-foreground" role="status">
                {selected.length} selecionados (máximo 100)
              </span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={onSelectVisible}
              >
                Selecionar resultados
              </Button>
            </>
          )}
        </div>
      </div>
      <div id={panelId} hidden={!enabled} className="grid gap-3">
        {enabled && (
          <>
            <Form
              className="flex flex-wrap items-start gap-3"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();

                if (action === 'arquivar') {
                  setConfirmArchive(true);

                  return;
                }

                const form = new FormData(event.currentTarget);

                onApply({
                  acao: action,
                  ...(action === 'mover' && { colunaId: form.get('colunaId') }),
                  ...(action === 'atribuir' && {
                    responsavelId: form.get('responsavelId') || null,
                  }),
                  ...(action === 'etiquetar' && {
                    etiqueta: {
                      id: crypto.randomUUID(),
                      nome: String(form.get('nome')).trim(),
                      cor: form.get('cor'),
                    },
                  }),
                });
              }}
            >
              <div className="grid min-w-0 flex-1 basis-full content-start gap-1.5 sm:min-w-40 sm:basis-0">
                <Label htmlFor="bulk-action">Ação</Label>
                <NativeSelect
                  id="bulk-action"
                  aria-describedby={actionHelpId}
                  value={action}
                  disabled={busy}
                  onChange={(event) => setAction(event.target.value)}
                >
                  <option value="mover">Mover para coluna</option>
                  <option value="atribuir">Definir responsável</option>
                  <option value="etiquetar">Adicionar etiqueta</option>
                  <option value="arquivar">Arquivar</option>
                </NativeSelect>
              </div>
              {action === 'mover' && (
                <div
                  className={cn(
                    'grid min-w-0 flex-1 basis-full content-start gap-1.5 sm:min-w-40 sm:basis-0',
                    trocouAcao && 'flow-aparece',
                  )}
                >
                  <Label htmlFor="bulk-column">Coluna de destino</Label>
                  <NativeSelect id="bulk-column" name="colunaId" disabled={busy}>
                    {columns.map((column) => (
                      <option key={column.id} value={column.id}>
                        {column.nome}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              )}
              {action === 'atribuir' && (
                <div
                  className={cn(
                    'grid min-w-0 flex-1 basis-full content-start gap-1.5 sm:min-w-40 sm:basis-0',
                    trocouAcao && 'flow-aparece',
                  )}
                >
                  <Label htmlFor="bulk-assignee">Responsável dos cards</Label>
                  <NativeSelect id="bulk-assignee" name="responsavelId" disabled={busy}>
                    <option value="">Sem responsável</option>
                    {members.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.nome}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              )}
              {action === 'etiquetar' && (
                <>
                  <div
                    className={cn(
                      'grid min-w-0 flex-1 basis-full content-start gap-1.5 sm:min-w-40 sm:basis-0',
                      trocouAcao && 'flow-aparece',
                    )}
                  >
                    <Label htmlFor="bulk-label">Nome da etiqueta</Label>
                    <Input id="bulk-label" name="nome" required maxLength={30} disabled={busy} />
                  </div>
                  <div
                    className={cn(
                      'grid min-w-0 flex-1 basis-full content-start gap-1.5 sm:min-w-40 sm:basis-0',
                      trocouAcao && 'flow-aparece',
                    )}
                  >
                    <Label htmlFor="bulk-color">Cor</Label>
                    <NativeSelect id="bulk-color" name="cor" disabled={busy}>
                      {LABEL_COLORS.map((color) => (
                        <option key={color.value} value={color.value}>
                          {color.label}
                        </option>
                      ))}
                    </NativeSelect>
                  </div>
                </>
              )}
              {/* Ajuda e botão numa linha própria: o erro de um campo não desalinha o botão. */}
              <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <TrocaDeConteudo
                  chave={action}
                  className="min-w-0 flex-1 basis-60 text-xs leading-relaxed text-muted-foreground"
                  deslocar={false}
                  id={actionHelpId}
                  role="status"
                >
                  {ACTION_HELP[action]}
                </TrocaDeConteudo>
                <Button
                  type="submit"
                  disabled={busy || !selected.length}
                  loading={busy}
                  aria-describedby={actionHelpId}
                >
                  Aplicar em {selected.length} {selected.length === 1 ? 'card' : 'cards'}
                </Button>
              </div>
            </Form>
          </>
        )}
      </div>

      <ModalPresence>
        {confirmArchive && (
          <ConfirmationDialog
            title={`Arquivar ${selected.length} ${selected.length === 1 ? 'card' : 'cards'}?`}
            description="Os cards marcados sairão do quadro e poderão ser restaurados depois em Mais › Cards arquivados."
            confirmLabel={`Arquivar ${selected.length} ${selected.length === 1 ? 'card' : 'cards'}`}
            pendingLabel="Arquivando…"
            busy={busy}
            onConfirm={async () => {
              await onApply({ acao: 'arquivar' });
              setConfirmArchive(false);
            }}
            onClose={() => setConfirmArchive(false)}
          />
        )}
      </ModalPresence>
    </Card>
  );
}
