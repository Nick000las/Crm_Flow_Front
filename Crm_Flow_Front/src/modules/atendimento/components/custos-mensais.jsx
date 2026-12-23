/**
 * @file Seção "Custo por mês" da tela Uso de IA (S2-H03): últimos 12 meses com IA, mensagens de
 * template da Meta por categoria, custo estimado da Meta (só com valor informado pelo dono) e
 * total. O dono informa o valor por mensagem; o sistema nunca assume preço da Meta.
 */
import { useId, useState } from 'react';
import { Receipt } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAuth } from '@/hooks/useAuth';
import { ROLES } from '@/lib/roles';
import { cn } from '@/lib/utils';

import { useCustos, useSalvarValoresDaMeta } from '../hooks/use-custos';
import { CATEGORIAS, linhaDoMes, mesComUso, textoDoValor, valoresDosCampos } from '../lib/custos';
import { TEXTOS_CUSTOS as T } from '../lib/custos-textos';
import { textoDoMes } from '../lib/uso-ia';

const ROTULOS = Object.freeze({
  marketing: T.rotuloMarketing,
  utility: T.rotuloUtilidade,
  authentication: T.rotuloAutenticacao,
});

function camposIniciais(valores) {
  return Object.fromEntries(CATEGORIAS.map((c) => [c, textoDoValor(valores?.[c])]));
}

function ValoresDaMeta({ valores }) {
  const id = useId();
  const gravar = useSalvarValoresDaMeta();
  const [campos, setCampos] = useState(() => camposIniciais(valores));
  const [erros, setErros] = useState({});
  const [aviso, setAviso] = useState('');

  function salvar(event) {
    event.preventDefault();
    setAviso('');

    const lido = valoresDosCampos(campos);

    if (lido.erros) {
      setErros(lido.erros);

      return;
    }

    setErros({});

    gravar.mutate(lido.valores, {
      onSuccess: () => setAviso(T.salvo),
      onError: () => setAviso(T.erroSalvar),
    });
  }

  return (
    <Form className="grid gap-4 border-t border-border p-5" noValidate onSubmit={salvar}>
      <div className="grid gap-1">
        <h3 className="text-sm font-semibold tracking-tight">{T.tituloValores}</h3>
        <p className="text-sm text-muted-foreground">{T.descricaoValores}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {CATEGORIAS.map((categoria) => (
          <div className="grid gap-1.5" key={categoria}>
            <Label htmlFor={`${id}-${categoria}`}>{ROTULOS[categoria]}</Label>
            <Input
              aria-describedby={erros[categoria] ? `${id}-${categoria}-erro` : undefined}
              aria-invalid={Boolean(erros[categoria])}
              className="tabular-nums"
              id={`${id}-${categoria}`}
              inputMode="decimal"
              onChange={(event) =>
                setCampos((atual) => ({ ...atual, [categoria]: event.target.value }))
              }
              placeholder="0,0000"
              value={campos[categoria]}
            />
            {erros[categoria] && (
              <p className="text-xs text-destructive" id={`${id}-${categoria}-erro`}>
                {erros[categoria]}
              </p>
            )}
          </div>
        ))}
      </div>
      <div>
        <Button disabled={gravar.isPending} type="submit">
          {gravar.isPending ? T.salvando : T.salvar}
        </Button>
      </div>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </Form>
  );
}

/**
 * @param {{ mesSelecionado: string | null, onEscolherMes: (mes: string) => void }} props
 */
export function CustosMensais({ mesSelecionado, onEscolherMes }) {
  const { user } = useAuth();
  const { data, isPending, error } = useCustos();
  const ehDono = user?.role === ROLES.DONO;

  if (error) {
    return <ApiErrorAlert error={error} />;
  }

  if (isPending || !data) {
    return (
      <div aria-busy="true" aria-label={T.carregando} role="status">
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  const linhas = data.meses.filter(mesComUso).map(linhaDoMes);
  const algumParcial = linhas.some((linha) => linha.parcial);

  return (
    <Card
      as="section"
      className="overflow-hidden p-0"
      data-tour="atendimento-custos"
      layout="plain"
    >
      <div className="grid gap-1 border-b border-border px-5 py-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight">
          <Receipt aria-hidden="true" className="size-4 text-muted-foreground" />
          {T.titulo}
        </h2>
        <p className="text-sm text-muted-foreground">{T.descricao}</p>
        <p className="text-xs text-muted-foreground">
          {data.valorInformado ? T.avisoDoValor : T.semValorInformado}
        </p>
      </div>

      {linhas.length === 0 && <p className="px-5 py-4 text-sm text-muted-foreground">{T.semUso}</p>}

      <div className="theme-data-table overflow-x-auto" hidden={linhas.length === 0}>
        <Table aria-label={T.ariaTabela}>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">{T.colunaMes}</TableHead>
              {[
                T.colunaIa,
                T.colunaMarketing,
                T.colunaUtilidade,
                T.colunaAutenticacao,
                T.colunaMeta,
                T.colunaTotal,
              ].map((titulo) => (
                <TableHead className="text-right" key={titulo} scope="col">
                  {titulo}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {linhas.map((linha) => {
              const atual = linha.mes === mesSelecionado;

              return (
                <TableRow className={cn(atual && 'bg-muted/50')} key={linha.mes}>
                  <TableCell>
                    <button
                      aria-current={atual ? 'true' : undefined}
                      className="text-left text-sm font-medium underline-offset-4 hover:underline"
                      onClick={() => onEscolherMes(linha.mes)}
                      type="button"
                    >
                      {textoDoMes(linha.mes)}
                    </button>
                  </TableCell>
                  <TableCell className="text-right text-xs tabular-nums">{linha.ia}</TableCell>
                  <TableCell className="text-right text-xs tabular-nums">
                    {linha.marketing}
                  </TableCell>
                  <TableCell className="text-right text-xs tabular-nums">
                    {linha.utilidade}
                  </TableCell>
                  <TableCell className="text-right text-xs tabular-nums">
                    {linha.autenticacao}
                  </TableCell>
                  <TableCell className="text-right text-xs tabular-nums">{linha.meta}</TableCell>
                  <TableCell className="text-right text-xs font-medium tabular-nums">
                    {linha.total}
                    {linha.parcial && (
                      <span aria-label={T.parcial} title={T.parcial}>
                        {' '}
                        *
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      {algumParcial && (
        <p className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
          * {T.parcial}
        </p>
      )}

      {ehDono && (
        <ValoresDaMeta
          key={JSON.stringify(data.valoresPorMensagem)}
          valores={data.valoresPorMensagem}
        />
      )}
    </Card>
  );
}
