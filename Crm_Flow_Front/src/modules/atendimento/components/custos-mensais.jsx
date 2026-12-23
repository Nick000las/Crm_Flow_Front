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
import {
  camposDepoisDeSalvar,
  CATEGORIAS,
  linhaDoMes,
  mesComUso,
  textoDoValor,
  valoresDosCampos,
} from '../lib/custos';
import { TEXTOS_CUSTOS as T } from '../lib/custos-textos';
import { textoDoMes } from '../lib/uso-ia';

const ROTULOS = Object.freeze({
  marketing: T.rotuloMarketing,
  utility: T.rotuloUtilidade,
  authentication: T.rotuloAutenticacao,
});

/** No celular a linha vira cartão: cada célula mostra o nome da coluna ao lado do valor. */
const CELULA_NO_CELULAR =
  'max-md:flex max-md:w-full max-md:justify-between max-md:gap-3 max-md:p-0 max-md:before:font-sans max-md:before:text-muted-foreground max-md:before:content-[attr(data-rotulo)]';

function camposIniciais(valores) {
  return Object.fromEntries(CATEGORIAS.map((c) => [c, textoDoValor(valores?.[c])]));
}

function ValoresDaMeta({ valores }) {
  const id = useId();
  const gravar = useSalvarValoresDaMeta();
  const [campos, setCampos] = useState(() => camposIniciais(valores));
  const [erros, setErros] = useState({});
  const [aviso, setAviso] = useState('');
  const [base, setBase] = useState(valores);

  // Valor salvo mudou no servidor: entra nos campos que a pessoa não editou. Sem remontar o
  // formulário, para o aviso de sucesso não sumir.
  if (JSON.stringify(base) !== JSON.stringify(valores)) {
    setBase(valores);
    setCampos((atuais) => camposDepoisDeSalvar(atuais, camposIniciais(base), valores ?? {}));
  }

  const alterado = CATEGORIAS.some((c) => campos[c] !== textoDoValor(valores?.[c]));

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
      onSuccess: () => {
        setCampos((atuais) => camposDepoisDeSalvar(atuais, campos, lido.valores));
        setAviso(T.salvo);
      },
      onError: () => setAviso(T.erroSalvar),
    });
  }

  return (
    <Form className="grid gap-4 border-t border-border p-5" noValidate onSubmit={salvar}>
      <div className="grid gap-1">
        <h3 className="text-sm font-semibold">{T.tituloValores}</h3>
        <p className="text-sm text-muted-foreground">{T.descricaoValores}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {CATEGORIAS.map((categoria) => (
          <div className="grid content-start gap-1.5" key={categoria}>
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
      {(alterado || gravar.isPending) && (
        <div>
          <Button disabled={gravar.isPending} type="submit">
            {gravar.isPending ? T.salvando : T.salvar}
          </Button>
        </div>
      )}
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
  const [veioDoEsqueleto] = useState(isPending);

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
      className={cn('overflow-hidden p-0', veioDoEsqueleto && 'flow-aparece')}
      data-tour="atendimento-custos"
      layout="plain"
    >
      <div className="grid gap-1 border-b border-border px-5 py-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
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
        <Table aria-label={T.ariaTabela} className="max-md:block">
          <TableHeader className="max-md:sr-only">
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
          <TableBody className="max-md:block">
            {linhas.map((linha) => {
              const atual = linha.mes === mesSelecionado;

              return (
                <TableRow
                  className={cn(
                    'max-md:flex max-md:flex-col max-md:gap-1 max-md:p-3',
                    atual && 'bg-muted/50',
                  )}
                  key={linha.mes}
                >
                  <TableCell className="max-md:p-0">
                    <button
                      aria-current={atual ? 'true' : undefined}
                      className="text-left text-sm font-medium underline-offset-4 hover:underline"
                      onClick={() => onEscolherMes(linha.mes)}
                      type="button"
                    >
                      {textoDoMes(linha.mes)}
                    </button>
                  </TableCell>
                  <TableCell
                    className={cn('text-right text-xs tabular-nums', CELULA_NO_CELULAR)}
                    data-rotulo={T.colunaIa}
                  >
                    {linha.ia}
                  </TableCell>
                  <TableCell
                    className={cn('text-right text-xs tabular-nums', CELULA_NO_CELULAR)}
                    data-rotulo={T.colunaMarketing}
                  >
                    {linha.marketing}
                  </TableCell>
                  <TableCell
                    className={cn('text-right text-xs tabular-nums', CELULA_NO_CELULAR)}
                    data-rotulo={T.colunaUtilidade}
                  >
                    {linha.utilidade}
                  </TableCell>
                  <TableCell
                    className={cn('text-right text-xs tabular-nums', CELULA_NO_CELULAR)}
                    data-rotulo={T.colunaAutenticacao}
                  >
                    {linha.autenticacao}
                  </TableCell>
                  <TableCell
                    className={cn('text-right text-xs tabular-nums', CELULA_NO_CELULAR)}
                    data-rotulo={T.colunaMeta}
                  >
                    {linha.meta}
                  </TableCell>
                  <TableCell
                    className={cn('text-right text-xs font-medium tabular-nums', CELULA_NO_CELULAR)}
                    data-rotulo={T.colunaTotal}
                  >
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

      {ehDono && <ValoresDaMeta valores={data.valoresPorMensagem} />}
    </Card>
  );
}
