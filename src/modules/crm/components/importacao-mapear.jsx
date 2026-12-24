/**
 * @file Passo 2: para cada coluna da planilha, o campo do CRM que a recebe. Avisos no cliente
 * espelham o back; a validação de verdade é o passo 3.
 */
import { TriangleAlert } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { Surge } from '@/components/motion/surge';
import { SelectSimples } from '@/components/select-simples';
import { TextoCortado } from '@/components/texto-cortado';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Radio } from '@/components/ui/radio';
import { Table, TableBody, TableCell, TableColumnsHeader, TableRow } from '@/components/ui/table';
import { getFieldError } from '@/services/api';

import { CAMPOS_LGPD, ESTRATEGIAS_DUPLICATA, ROTULOS_ESTRATEGIA } from '../constants';
import { useConfigLgpd } from '../hooks/use-lgpd';
import { problemasDoMapeamento } from '../lib/importacao';
import { exigeLote, problemaDoLote } from '../lib/lgpd';
import { MODELO_MAPEAMENTO } from '../lib/modelos-de-tabela';

const AMOSTRAS = 3;
const NAO_IMPORTAR = 'Não importar';

function textoDaAmostra(valor) {
  if (valor === null || valor === undefined || valor === '') {
    return '—';
  }

  return String(valor);
}

function Avisos({ problemas }) {
  return (
    <div className="flex gap-2 rounded-xl border border-border p-3 text-sm" role="status">
      <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <ul className="grid gap-0.5">
        {problemas.map((problema) => (
          <li key={problema}>{problema}</li>
        ))}
      </ul>
    </div>
  );
}

function Estrategia({ valor, onChange }) {
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1 text-sm font-medium">
        Quando o lead já existir (mesmo e-mail ou telefone)
      </legend>
      {ESTRATEGIAS_DUPLICATA.map((estrategia) => {
        const { rotulo, descricao } = ROTULOS_ESTRATEGIA[estrategia];
        const id = `estrategia-${estrategia}`;

        return (
          <label
            className="flex cursor-pointer items-start gap-2 rounded-xl border border-border bg-card p-3 text-sm transition-colors hover:bg-muted/40 has-checked:border-primary has-checked:bg-primary/5"
            htmlFor={id}
            key={estrategia}
          >
            <Radio
              checked={valor === estrategia}
              className="mt-0.5"
              id={id}
              name="estrategia-duplicata"
              onChange={() => onChange(estrategia)}
            />
            <span>
              <span className="font-medium">{rotulo}</span>
              <span className="block text-muted-foreground">{descricao}</span>
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}

/**
 * Base legal do lote (LGPD, `crm.lgpd`): preenche as linhas sem base. Com
 * a base obrigatória e nenhuma coluna mapeada para ela, é exigida.
 */
function BaseDoLote({ config, valor, obrigatoria, erro, onChange }) {
  const ajudaId = 'importacao-base-lote-ajuda';
  const erroId = 'importacao-base-lote-erro';

  return (
    <div className="flex flex-col max-w-md gap-1.5">
      <label className="text-sm font-medium" htmlFor="importacao-base-lote">
        Base legal da importação
        {obrigatoria && (
          <>
            <span aria-hidden="true" className="text-destructive">
              *
            </span>
            <span className="sr-only">(obrigatório)</span>
          </>
        )}
      </label>
      <SelectSimples
        aria-describedby={[ajudaId, erro && erroId].filter(Boolean).join(' ')}
        aria-invalid={erro ? true : undefined}
        id="importacao-base-lote"
        onChange={onChange}
        opcoes={config.basesLegais.map((base) => ({ valor: base.key, rotulo: base.label }))}
        vazio="Nenhuma (usar a da planilha)"
        value={valor}
      />
      <p className="text-xs text-muted-foreground" id={ajudaId}>
        {obrigatoria
          ? 'A base legal é obrigatória e nenhuma coluna foi mapeada para ela: escolha a base destes leads.'
          : 'Preenche as linhas que não trazem base legal.'}
      </p>
      <Surge gap={1.5} visivel={Boolean(erro)}>
        <FieldError id={erroId} message={erro} />
      </Surge>
    </div>
  );
}

/**
 * Passo 2: para cada coluna da planilha, o campo do CRM que a recebe.
 * Avisos no cliente espelham o back; a validação de verdade é o passo 3.
 *
 * @param {{
 *   preview: { colunas: string[], totalLinhas: number, linhas: Record<string, unknown>[], campos: object[] },
 *   nomeArquivo: string,
 *   mapeamento: Record<string, string>,
 *   estrategia: string,
 *   validacao: import('@tanstack/react-query').UseMutationResult,
 *   onMapear: (coluna: string, chave: string) => void,
 *   onEstrategia: (estrategia: string) => void,
 *   onValidar: () => void,
 *   onTrocarArquivo: () => void,
 *   baseLegalLote?: string,
 *   onBaseLegalLote?: (base: string) => void,
 * }} props `baseLegalLote` só aparece com `crm.lgpd`
 */
export function ImportacaoMapear({
  preview,
  nomeArquivo,
  mapeamento,
  estrategia,
  validacao,
  onMapear,
  onEstrategia,
  onValidar,
  onTrocarArquivo,
  baseLegalLote = '',
  onBaseLegalLote,
}) {
  const lgpd = useConfigLgpd().data ?? null;
  const opcoes = preview.campos.map((campo) => ({ valor: campo.chave, rotulo: campo.label }));
  const doLote = problemaDoLote(lgpd, mapeamento, baseLegalLote, CAMPOS_LGPD.BASE_LEGAL);
  const problemas = [
    ...problemasDoMapeamento(mapeamento, preview.campos),
    ...(doLote ? [doLote] : []),
  ];
  // O back devolve os problemas de mapeamento como lista em `fields.mapeamento`.
  const problemasDoBack = validacao.error ? (validacao.error.fields?.mapeamento ?? []) : [];

  const avisos = problemasDoBack.length > 0 ? problemasDoBack : problemas;
  const erroGeral =
    validacao.error &&
    !getFieldError(validacao.error, 'mapeamento') &&
    !getFieldError(validacao.error, 'baseLegalLote')
      ? validacao.error
      : null;

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">
        <span className="text-foreground">{nomeArquivo}</span> ·{' '}
        <span className="tabular-nums">{preview.totalLinhas.toLocaleString('pt-BR')}</span> linhas
      </p>

      <Card layout="plain" className="overflow-x-auto">
        <Table modelo={MODELO_MAPEAMENTO}>
          <TableColumnsHeader modelo={MODELO_MAPEAMENTO} />
          <TableBody>
            {preview.colunas.map((coluna) => (
              <TableRow key={coluna}>
                <TableCell className="font-medium">
                  <TextoCortado className="block truncate">{coluna}</TextoCortado>
                  {/* No celular a coluna de amostras some: a primeira vem junto do nome. */}
                  <TextoCortado className="block truncate text-xs font-normal text-muted-foreground sm:hidden">
                    {textoDaAmostra(preview.linhas[0]?.[coluna])}
                  </TextoCortado>
                </TableCell>
                <TableCell>
                  <SelectSimples
                    aria-label={`Campo do CRM para a coluna ${coluna}`}
                    onChange={(chave) => onMapear(coluna, chave)}
                    opcoes={opcoes}
                    vazio={NAO_IMPORTAR}
                    value={mapeamento[coluna] ?? ''}
                  />
                </TableCell>
                <TableCell className="hidden text-xs text-muted-foreground sm:table-cell">
                  {preview.linhas.slice(0, AMOSTRAS).map((linha, indice) => (
                    <TextoCortado className="block truncate" key={indice}>
                      {textoDaAmostra(linha[coluna])}
                    </TextoCortado>
                  ))}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Surge gap={6} visivel={avisos.length > 0}>
        <AlturaNaTroca chave={avisos.length}>
          <Avisos problemas={avisos} />
        </AlturaNaTroca>
      </Surge>
      <Surge gap={6} visivel={Boolean(lgpd && onBaseLegalLote)}>
        {lgpd && onBaseLegalLote && (
          <BaseDoLote
            config={lgpd}
            erro={validacao.error ? getFieldError(validacao.error, 'baseLegalLote') : null}
            obrigatoria={exigeLote(lgpd, mapeamento, CAMPOS_LGPD.BASE_LEGAL)}
            onChange={onBaseLegalLote}
            valor={baseLegalLote}
          />
        )}
      </Surge>
      <Surge gap={6} visivel={Boolean(erroGeral)}>
        <ApiErrorAlert
          error={erroGeral}
          id="importacao-validar-erro"
          title="Não foi possível validar"
        />
      </Surge>

      <Estrategia onChange={onEstrategia} valor={estrategia} />

      <div className="flex flex-wrap gap-2">
        <Button disabled={validacao.isPending} onClick={onTrocarArquivo} variant="outline">
          Trocar arquivo
        </Button>
        <Button
          aria-busy={validacao.isPending}
          disabled={problemas.length > 0 || validacao.isPending}
          onClick={onValidar}
          loading={validacao.isPending}
          loadingText="Validando…"
        >
          {'Validar planilha'}
        </Button>
      </div>
    </div>
  );
}
