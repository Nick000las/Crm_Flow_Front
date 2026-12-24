/**
 * @file Bloco "Perguntas sem resposta" da Base de conhecimento (S2-C06): o que os clientes
 * perguntam e o bot não sabe, ordenado do que mais se repete para o que menos. "Responder"
 * abre o formulário da pergunta frequente com a pergunta já escrita (nunca salva
 * sozinho); "Já respondida" e "Ignorar" tiram da lista. Só DONO com a flag `atendimento.ia`.
 */
import { useState } from 'react';
import { MessageCircleQuestion } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent, LinhasSkeleton } from '@/components/loading-skeletons';
import { ListaQueAbre, VazioOuLista } from '@/components/motion/lista-que-abre';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

import { useDecidirLacuna, useLacunas } from '../../hooks/use-lacunas';
import {
  avisoDaAcao,
  inicialDaFaq,
  quantasNaSituacao,
  SITUACOES_DAS_LACUNAS,
} from '../../lib/lacunas';
import { TEXTOS_LACUNAS as T } from '../../lib/lacunas-textos';
import { DialogDocumentoDaLacuna } from './dialog-documento-da-lacuna';
import { DialogItemBase } from './dialog-item-base';
import { LinhaDaLacuna } from './linha-da-lacuna';

/**
 * @param {{
 *   tipoFaq: import('../../lib/conhecimento').TipoDaBase,
 *   faqCheia: boolean,
 *   onAviso: (texto: string) => void,
 * }} props
 */
export function BlocoLacunas({ tipoFaq, faqCheia, onAviso }) {
  const [situacao, setSituacao] = useState('aberta');
  const { data, isPending, error } = useLacunas(situacao);
  const decidir = useDecidirLacuna();
  const [dialog, setDialog] = useState({ aberto: false, item: null, abertura: 0 });
  const [falhou, setFalhou] = useState(null);
  const [comDocumento, setComDocumento] = useState(null);

  // O resumo vem junto com toda lista; sem dados ainda, os números ficam escondidos.
  const itens = data?.itens ?? [];

  async function aplicar(item, acao) {
    setFalhou(null);

    try {
      await decidir.mutateAsync({ id: item.id, acao });
      onAviso(avisoDaAcao(acao));
    } catch (erro) {
      setFalhou(erro);
    }
  }

  function abrirFormulario(item) {
    setFalhou(null);
    setDialog((atual) => ({ aberto: true, item, abertura: atual.abertura + 1 }));
  }

  // Depois que o dono SALVA a resposta, a pergunta sai da lista (ela volta se continuarem perguntando).
  async function aoSalvar() {
    const { item } = dialog;

    try {
      await decidir.mutateAsync({ id: item.id, acao: 'resolver' });
      onAviso(T.avisos.salvoEResolvido);
    } catch {
      onAviso(T.avisos.salvoSemResolver);
    }
  }

  return (
    <Card as="section" aria-label={T.titulo} className="overflow-hidden p-0" layout="plain">
      <div className="grid gap-3 border-b border-border px-5 py-4">
        <div className="grid min-w-0 gap-0.5">
          <h3 className="text-sm font-semibold text-foreground">{T.titulo}</h3>
          <p className="max-w-3xl text-xs text-muted-foreground">{T.descricao}</p>
        </div>

        <div aria-label={T.filtrosRotulo} className="flex flex-wrap gap-1.5" role="group">
          {SITUACOES_DAS_LACUNAS.map((chave) => (
            <Button
              aria-pressed={situacao === chave}
              key={chave}
              onClick={() => setSituacao(chave)}
              size="sm"
              type="button"
              variant={situacao === chave ? 'default' : 'outline'}
            >
              {T.filtros[chave]}
              {data && (
                <span className="tabular-nums">{quantasNaSituacao(data.resumo, chave)}</span>
              )}
            </Button>
          ))}
        </div>

        {faqCheia && situacao === 'aberta' && (
          <Alert variant="warning">{T.faqCheia(tipoFaq.maximoDeItens)}</Alert>
        )}
        {falhou && <ApiErrorAlert error={falhou} title={T.erroAcaoTitulo} />}
      </div>

      {error ? (
        <div className="px-5 py-4">
          <ApiErrorAlert error={error} title={T.erroCarregarTitulo} />
        </div>
      ) : (
        <AsyncContent
          loading={isPending}
          skeleton={
            <LinhasSkeleton
              label={T.carregando}
              linha="px-5 py-3.5"
              linhas={3}
              textos={['h-3.5 w-3/5', 'h-3 w-2/5', 'h-8 w-40']}
            />
          }
        >
          <TrocaDeConteudo chave={situacao}>
            <VazioOuLista
              key={situacao}
              vazio={itens.length === 0}
              aviso={
                <EmptyState
                  className="rounded-none border-0 bg-transparent px-5 py-10"
                  description={T.vazio[situacao].descricao}
                  icon={MessageCircleQuestion}
                  title={T.vazio[situacao].titulo}
                />
              }
            >
              <ListaQueAbre
                aria-label={T.filtros[situacao]}
                className="divide-y divide-border"
                ordem={itens.map((item) => item.id)}
              >
                {itens.map((item) => (
                  <LinhaDaLacuna
                    faqCheia={faqCheia}
                    item={item}
                    key={item.id}
                    ocupada={decidir.isPending}
                    onAdicionar={abrirFormulario}
                    onDecidir={aplicar}
                    onDocumento={setComDocumento}
                  />
                ))}
              </ListaQueAbre>
            </VazioOuLista>
          </TrocaDeConteudo>
        </AsyncContent>
      )}

      <p className="border-t border-border bg-surface/60 px-5 py-2.5 text-xs text-muted-foreground">
        {T.privacidade(data?.retencaoDias ?? 90)}
      </p>

      <DialogDocumentoDaLacuna
        item={comDocumento}
        onAviso={onAviso}
        onFechar={() => setComDocumento(null)}
      />

      <DialogItemBase
        abertura={dialog.abertura}
        inicial={dialog.item ? inicialDaFaq(dialog.item, tipoFaq.limite1) : undefined}
        item={null}
        onOpenChange={(aberto) => setDialog((atual) => ({ ...atual, aberto }))}
        onSalvo={aoSalvar}
        open={dialog.aberto}
        tipo={tipoFaq}
      />
    </Card>
  );
}
