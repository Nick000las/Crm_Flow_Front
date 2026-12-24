/**
 * @file Itens do editor de orçamento (S2-D02): busca no catálogo (só ativos), item avulso e as
 * linhas editáveis (nome, quantidade, preço, desconto %). Em telas estreitas os campos de cada
 * linha empilham em duas colunas, sem rolagem horizontal.
 */
import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { CampoForm } from '@/components/campo-form';
import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { Surge } from '@/components/motion/surge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDebouncedCallback } from '@/hooks/use-debounced-callback';

import { useBuscaNoCatalogo } from '../../hooks/use-orcamentos';
import { TEXTO_SOB_CONSULTA } from '../../lib/catalogo';
import { formatarCentavos, formatarPercentual } from '../../lib/orcamento';

const MAXIMO_RESULTADOS = 8;

/** @param {import('../../lib/catalogo.js').ItemDoCatalogo} item */
function textoDoPreco(item) {
  if (!item.preco) {
    return TEXTO_SOB_CONSULTA;
  }

  const valor = formatarCentavos(item.preco.centavos);

  return item.preco.aPartirDe ? `a partir de ${valor}` : valor;
}

/** Busca no catálogo e botão de item avulso. */
export function AdicionarItens({ comCatalogo, desabilitado, onCatalogo, onAvulso }) {
  const [busca, setBusca] = useState('');
  const [termo, setTermo] = useState('');
  const atualizarTermo = useDebouncedCallback(setTermo, 250);
  const query = useBuscaNoCatalogo(termo, { enabled: comCatalogo });
  const itens = (query.data?.itens ?? []).slice(0, MAXIMO_RESULTADOS);

  return (
    <div className="grid gap-3">
      {comCatalogo ? (
        <div className="grid gap-2 rounded-lg border border-border bg-surface/50 p-3">
          <CampoForm id="orcamento-busca-catalogo" label="Buscar no catálogo">
            {(controle) => (
              <Input
                {...controle}
                autoComplete="off"
                disabled={desabilitado}
                onChange={(event) => {
                  setBusca(event.target.value);
                  atualizarTermo(event.target.value);
                }}
                placeholder="Nome do produto ou serviço"
                type="search"
                value={busca}
              />
            )}
          </CampoForm>
          {/* A margem anula o `gap` do cartão; sem resultado, o espaço de dentro a compensa. */}
          <div className="-mt-2">
            <AlturaNaTroca
              chave={query.error ? 'erro' : query.data ? itens.map((item) => item.id).join() : ''}
              className="grid gap-2 pt-2"
            >
              {query.error && <ApiErrorAlert error={query.error} title="Não foi possível buscar" />}
              {!query.error && query.data && itens.length === 0 && (
                <p className="flow-aparece text-sm text-muted-foreground" role="status">
                  {termo.trim()
                    ? 'Nenhum item ativo do catálogo com esse nome. Você pode adicionar um item avulso.'
                    : 'O catálogo ainda não tem itens ativos. Adicione um item avulso ou cadastre itens em Configurações → Catálogo.'}
                </p>
              )}
              {itens.length > 0 && (
                <ul
                  aria-label="Itens do catálogo"
                  className="flow-aparece grid max-h-48 gap-1 overflow-y-auto"
                  data-testid="orcamento-resultados"
                >
                  {itens.map((item) => (
                    <li key={item.id}>
                      <Button
                        aria-label={`Adicionar ${item.nome} (${textoDoPreco(item)})`}
                        className="h-auto w-full flex-wrap justify-between gap-x-3 gap-y-0.5 py-2 whitespace-normal"
                        disabled={desabilitado}
                        onClick={() => onCatalogo(item)}
                        type="button"
                        variant="ghost"
                      >
                        <span className="min-w-0 text-left wrap-anywhere sm:flex-1 text-foreground">
                          {item.nome}
                        </span>
                        <span className="shrink-0 text-xs text-muted-foreground tabular-nums max-sm:w-full max-sm:text-left">
                          {textoDoPreco(item)}
                        </span>
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </AlturaNaTroca>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          O catálogo não está disponível neste plano: adicione itens avulsos, com nome e preço.
        </p>
      )}
      <div>
        <Button disabled={desabilitado} onClick={onAvulso} type="button" variant="outline">
          <Plus aria-hidden="true" />
          Adicionar item avulso
        </Button>
      </div>
    </div>
  );
}

/**
 * Uma linha do orçamento.
 *
 * @param {{
 *   linha: import('../../lib/orcamento.js').LinhaDoFormulario,
 *   indice: number,
 *   erros: Record<string, string | undefined>,
 *   totalCentavos: number,
 *   acimaDoTeto: { tetoPercentual: number | null } | null,
 *   desabilitado: boolean,
 *   semDesconto?: boolean,
 *   onMudar: (parcial: Partial<import('../../lib/orcamento.js').LinhaDoFormulario>) => void,
 *   onRemover: () => void,
 * }} props `semDesconto`: sem teto definido; um desconto já digitado ainda pode ser apagado
 */
export function LinhaDoItem({
  linha,
  indice,
  erros,
  totalCentavos,
  acimaDoTeto,
  desabilitado,
  semDesconto = false,
  onMudar,
  onRemover,
}) {
  const base = `orcamento-item-${linha.chave}`;
  const rotulo = `Item ${indice + 1}`;

  return (
    <ItemRecolhivel
      aria-label={rotulo}
      as="li"
      className="group/linha pb-3"
      data-acima={acimaDoTeto ? 'true' : undefined}
      data-item-animado={linha.chave}
      role="group"
    >
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 group-data-[acima=true]/linha:border-warning/60">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <CampoForm
              ajuda={
                linha.catalogoItemId
                  ? 'Item do catálogo.'
                  : 'Item avulso: informe o nome e o preço.'
              }
              erro={erros.nome}
              id={`${base}-nome`}
              label="Nome do item"
              obrigatorio
            >
              {(controle) => (
                <Input
                  {...controle}
                  disabled={desabilitado}
                  maxLength={120}
                  onChange={(event) => onMudar({ nome: event.target.value })}
                  value={linha.nome}
                />
              )}
            </CampoForm>
          </div>
          <Button
            aria-label={`Remover ${rotulo}${linha.nome ? `: ${linha.nome}` : ''}`}
            className="mt-5"
            disabled={desabilitado}
            onClick={onRemover}
            size="icon"
            type="button"
            variant="ghost"
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <CampoForm
            erro={erros.quantidade}
            id={`${base}-quantidade`}
            label="Quantidade"
            obrigatorio
          >
            {(controle) => (
              <Input
                {...controle}
                className="tabular-nums"
                disabled={desabilitado}
                inputMode="numeric"
                onChange={(event) => onMudar({ quantidade: event.target.value })}
                value={linha.quantidade}
              />
            )}
          </CampoForm>
          <CampoForm
            erro={erros.preco}
            id={`${base}-preco`}
            label="Preço unitário (R$)"
            obrigatorio
          >
            {(controle) => (
              <Input
                {...controle}
                className="tabular-nums"
                disabled={desabilitado}
                inputMode="decimal"
                onChange={(event) => onMudar({ preco: event.target.value })}
                placeholder="0,00"
                value={linha.preco}
              />
            )}
          </CampoForm>
          <CampoForm erro={erros.desconto} id={`${base}-desconto`} label="Desconto (%)">
            {(controle) => (
              <Input
                {...controle}
                className="tabular-nums"
                disabled={desabilitado || (semDesconto && !linha.desconto)}
                inputMode="decimal"
                onChange={(event) => onMudar({ desconto: event.target.value })}
                placeholder="0"
                value={linha.desconto}
              />
            )}
          </CampoForm>
          <div className="grid content-start gap-1.5">
            <span className="text-sm leading-none font-medium" id={`${base}-total-rotulo`}>
              Total do item
            </span>
            <p
              aria-labelledby={`${base}-total-rotulo`}
              className="flex h-9 items-center text-sm font-semibold tabular-nums"
            >
              {formatarCentavos(totalCentavos)}
            </p>
          </div>
        </div>
        <Surge gap={3} visivel={Boolean(acimaDoTeto)}>
          {acimaDoTeto && (
            <p className="text-xs text-warning-foreground dark:text-warning">
              {acimaDoTeto.tetoPercentual === null
                ? 'Este desconto passa do teto: não há teto de desconto definido.'
                : `Este desconto passa do teto de ${formatarPercentual(acimaDoTeto.tetoPercentual)}.`}
            </p>
          )}
        </Surge>
      </div>
    </ItemRecolhivel>
  );
}
