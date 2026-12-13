/**
 * @file Miolo comum das abas de "Exportar dados" (M5): formato (só com `crm.massa`), filtros da
 * aba, checklist de colunas e o botão que gera o arquivo, com os erros do export.
 */
import { useState } from 'react';
import { Download } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

import { FORMATOS_EXPORTACAO } from '../../constants';
import { useExportar } from '../../hooks/use-exportacao';
import { alternarItem, colunasSelecionadas, moverItem } from '../../lib/colunas-export';
import {
  corpoDaExportacao,
  MAX_LINHAS_EXPORTACAO,
  mensagemDoErroDeExportacao,
} from '../../lib/exportacao';
import { SelectSimples } from '../select-simples';
import { ListaDeColunas } from './lista-de-colunas';

const OPCOES_FORMATO = Object.freeze([
  { valor: FORMATOS_EXPORTACAO.XLSX, rotulo: 'Excel (.xlsx)' },
  { valor: FORMATOS_EXPORTACAO.CSV, rotulo: 'CSV (.csv)' },
]);

/**
 * Montado de novo quando as colunas chegam (`key` no pai): começa delas.
 *
 * @param {{
 *   tipo: 'pessoas' | 'oportunidades' | 'tarefas',
 *   itensIniciais: import('../../lib/colunas-export').ItemExport[],
 *   filtro?: object,
 *   filtros?: import('react').ReactNode,
 *   comCsv: boolean,
 *   rotuloDasLinhas: string,
 * }} props `filtro` já no formato do corpo; `filtros` são os campos da aba
 */
export function FormDeExportacao({
  tipo,
  itensIniciais,
  filtro,
  filtros,
  comCsv,
  rotuloDasLinhas,
}) {
  const [itens, setItens] = useState(itensIniciais);
  const [formato, setFormato] = useState(FORMATOS_EXPORTACAO.XLSX);
  const exportar = useExportar(tipo);
  const colunas = colunasSelecionadas(itens);
  const mensagem = mensagemDoErroDeExportacao(exportar.error, itens);
  const idErro = `exportar-${tipo}-erro`;
  const formatoFinal = comCsv ? formato : FORMATOS_EXPORTACAO.XLSX;

  function handleExportar() {
    exportar.mutate(corpoDaExportacao({ colunas, formato: formatoFinal, filtro, comCsv }));
  }

  return (
    <div className="grid max-w-2xl gap-5">
      {comCsv && (
        <div className="grid gap-1.5 sm:max-w-xs">
          <Label htmlFor={`exportar-${tipo}-formato`}>Formato</Label>
          <SelectSimples
            id={`exportar-${tipo}-formato`}
            onChange={(valor) => valor && setFormato(valor)}
            opcoes={OPCOES_FORMATO}
            value={formato}
          />
        </div>
      )}

      {filtros && (
        <fieldset className="grid gap-3">
          <legend className="mb-1.5 text-sm font-medium">Filtros</legend>
          {filtros}
        </fieldset>
      )}

      {itens.length > 0 ? (
        <ListaDeColunas
          itens={itens}
          onAlternar={(chave) => setItens((atuais) => alternarItem(atuais, chave))}
          onMover={(indice, direcao) => setItens((atuais) => moverItem(atuais, indice, direcao))}
          prefixo={`exportar-${tipo}`}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          Nenhuma coluna disponível para você exportar aqui.
        </p>
      )}

      <p className="text-xs text-muted-foreground">
        Até {MAX_LINHAS_EXPORTACAO.toLocaleString('pt-BR')} {rotuloDasLinhas} por arquivo.
      </p>

      <ApiErrorAlert error={exportar.error} id={idErro} title="Não foi possível exportar" />
      {mensagem && <p className="-mt-3 text-sm text-destructive">{mensagem}</p>}

      <div>
        <Button
          aria-busy={exportar.isPending}
          aria-describedby={exportar.error ? idErro : undefined}
          disabled={colunas.length === 0 || exportar.isPending}
          loading={exportar.isPending}
          loadingText="Gerando arquivo…"
          onClick={handleExportar}
        >
          <Download aria-hidden="true" />
          {`Exportar .${formatoFinal}`}
        </Button>
      </div>
    </div>
  );
}
