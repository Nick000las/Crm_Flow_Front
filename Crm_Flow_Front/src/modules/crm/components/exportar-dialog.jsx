/**
 * @file Export de leads (quem pode exportar, M5). Padrão: as colunas visíveis da tabela e os filtros
 * aplicados — exporta o que se está vendo.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

import { EXPORTACAO, FORMATOS_EXPORTACAO, SITUACOES_LEAD } from '../constants';
import { useExportarLeads } from '../hooks/use-exportacao';
import { alternarItem, colunasSelecionadas, itensIniciais, moverItem } from '../lib/colunas-export';
import { mensagemDoErroDeExportacao } from '../lib/exportacao';
import { contarFiltros, paraCorpoDeBusca } from '../lib/filtro';
import { ListaDeColunas } from './exportacao/lista-de-colunas';
import { SelectSimples } from './select-simples';

const OPCOES_FORMATO = Object.freeze([
  { valor: FORMATOS_EXPORTACAO.XLSX, rotulo: 'Excel (.xlsx)' },
  { valor: FORMATOS_EXPORTACAO.CSV, rotulo: 'CSV (.csv)' },
]);

/** Conteúdo do dialog. Montado a cada abertura: começa das colunas da tabela. */
function FormExportar({ campos, idsVisiveis, busca, filtro, situacao, comMassa, onExportado }) {
  const [itens, setItens] = useState(() => itensIniciais(campos, idsVisiveis, { comMassa }));
  const [usarFiltros, setUsarFiltros] = useState(true);
  const [formato, setFormato] = useState(FORMATOS_EXPORTACAO.XLSX);
  const exportar = useExportarLeads();
  const colunas = colunasSelecionadas(itens);
  // "Arquivados" também é o que se está vendo: vai junto e conta.
  const comSituacao = situacao !== SITUACOES_LEAD.ATIVOS;
  const totalFiltros = contarFiltros(filtro) + (busca ? 1 : 0) + (comSituacao ? 1 : 0);

  function handleExportar() {
    const filtroDoPedido = usarFiltros
      ? { ...(busca && { busca }), ...paraCorpoDeBusca(filtro), ...(comSituacao && { situacao }) }
      : undefined;

    // Sem `crm.massa` o formato não vai: o back só gera .xlsx (csv daria 403).
    exportar.mutate(
      { colunas, filtro: filtroDoPedido, ...(comMassa && { formato }) },
      { onSuccess: onExportado },
    );
  }

  return (
    <div className="grid gap-4">
      {comMassa && (
        <div className="grid gap-1.5">
          <Label htmlFor="exportar-formato">Formato</Label>
          <SelectSimples
            id="exportar-formato"
            onChange={(valor) => valor && setFormato(valor)}
            opcoes={OPCOES_FORMATO}
            value={formato}
          />
        </div>
      )}

      <ListaDeColunas
        itens={itens}
        onAlternar={(chave) => setItens((atuais) => alternarItem(atuais, chave))}
        onMover={(indice, direcao) => setItens((atuais) => moverItem(atuais, indice, direcao))}
      />

      <label className="flex items-center gap-2 text-sm" htmlFor="exportar-usar-filtros">
        <Switch checked={usarFiltros} id="exportar-usar-filtros" onCheckedChange={setUsarFiltros} />
        Usar a busca e os filtros atuais
        <span className="text-xs text-muted-foreground tabular-nums">({totalFiltros})</span>
      </label>
      <p className="-mt-2 text-xs text-muted-foreground">
        Até {EXPORTACAO.MAX_LINHAS.toLocaleString('pt-BR')} leads por planilha.
      </p>

      <ApiErrorAlert error={exportar.error} id="exportar-erro" title="Não foi possível exportar" />
      {mensagemDoErroDeExportacao(exportar.error, itens) && (
        <p className="-mt-2 text-sm text-destructive">
          {mensagemDoErroDeExportacao(exportar.error, itens)}
        </p>
      )}

      <DialogFooter>
        <DialogClose
          render={<Button disabled={exportar.isPending} type="button" variant="outline" />}
        >
          Cancelar
        </DialogClose>
        <Button
          aria-busy={exportar.isPending}
          disabled={colunas.length === 0 || exportar.isPending}
          onClick={handleExportar}
          loading={exportar.isPending}
          loadingText="Gerando arquivo…"
        >
          {`Exportar .${formato}`}
        </Button>
      </DialogFooter>
    </div>
  );
}

/**
 * Export de leads (quem pode exportar, M5). Padrão: as colunas visíveis da tabela e os
 * filtros aplicados — exporta o que se está vendo.
 *
 * @param {{
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   campos: { chave: string, label: string }[],
 *   idsVisiveis: string[],
 *   busca: string,
 *   filtro: import('../lib/filtro').FiltroAplicado,
 *   situacao: 'ativos' | 'arquivados' | 'lixeira',
 *   comMassa: boolean,
 * }} props `comMassa` (`crm.massa`): escolha de formato e colunas Responsável/Criado em
 */
export function ExportarDialog({ open, onOpenChange, ...form }) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Exportar leads</DialogTitle>
          <DialogDescription>
            {form.comMassa
              ? 'Gera uma planilha .xlsx ou um .csv com as colunas escolhidas.'
              : 'Gera uma planilha .xlsx com as colunas escolhidas.'}
          </DialogDescription>
        </DialogHeader>
        <FormExportar {...form} onExportado={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
