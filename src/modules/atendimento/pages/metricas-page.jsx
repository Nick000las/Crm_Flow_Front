/**
 * @file Números do atendimento (`/atendimento/metricas`, S2-H01 e S2-H02): resolução pelo bot,
 * transbordo e motivos, leads e oportunidades gerados, receita influenciada, funil da conversa, tempos de resposta e de resolução, e volume
 * por dia, hora e canal, num período escolhido (padrão: 30 dias) e por canal.
 */
import { useId } from 'react';
import { BarChart3 } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent } from '@/components/loading-skeletons';
import { NumerosSkeleton } from '@/components/loading-skeletons-telas';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useRecarregarSessaoAoAbrir } from '@/hooks/use-recarregar-sessao';
import { cn } from '@/lib/utils';
import { isAccessError } from '@/services/api-error';

import { AbasDoTitulo } from '../components/abas-da-pagina';
import { FunilDaConversa } from '../components/metricas/funil-da-conversa';
import { GraficoDeVolume } from '../components/metricas/grafico-de-volume';
import { ReceitaInfluenciada } from '../components/metricas/receita-influenciada';
import { useCanais } from '../hooks/use-canais';
import { useChaveExibida } from '../hooks/use-chave-exibida';
import { useMetricas } from '../hooks/use-metricas';
import {
  ATALHOS_DE_PERIODO,
  periodoDaUrl,
  periodoSemMovimento,
  rotuloDoGatilho,
  rotuloDoMotivo,
  textoDaDuracao,
  textoDaHora,
  textoDaTaxa,
  textoDoDia,
  textoDoDiaCompleto,
  textoDoNumero,
  ultimosDias,
} from '../lib/metricas';
import { TEXTOS_METRICAS as T } from '../lib/metricas-textos';

/** No celular a linha vira cartão: cada célula mostra o nome da coluna ao lado do valor. */
const CELULA_NO_CELULAR =
  'max-md:flex max-md:w-full max-md:justify-between max-md:gap-3 max-md:p-0 max-md:before:font-sans max-md:before:text-muted-foreground max-md:before:content-[attr(data-rotulo)]';

/** Cartão de um número: o rótulo, o valor grande e uma linha de apoio. */
function Indicador({ rotulo, valor, apoio, ajuda }) {
  return (
    <div className="grid content-start gap-1 p-5" title={ajuda}>
      <p className="text-xs font-medium text-muted-foreground">{rotulo}</p>
      <p className="text-2xl font-semibold tracking-tight tabular-nums">{valor}</p>
      {apoio && <p className="text-xs text-muted-foreground tabular-nums">{apoio}</p>}
    </div>
  );
}

function Tempo({ rotulo, ajuda, tempo }) {
  return (
    <div className="grid content-start gap-1 p-5">
      <p className="text-xs font-medium text-muted-foreground" title={ajuda}>
        {rotulo}
      </p>
      <p className="text-2xl font-semibold tracking-tight tabular-nums">
        {textoDaDuracao(tempo.medianaSegundos)}
      </p>
      <p className="text-xs text-muted-foreground tabular-nums">
        {tempo.amostra > 0
          ? `${T.media}: ${textoDaDuracao(tempo.mediaSegundos)} · ${T.amostra(tempo.amostra)}`
          : T.semAmostra}
      </p>
    </div>
  );
}

function MetricasSkeleton() {
  return <NumerosSkeleton label={T.carregando} />;
}

export default function MetricasPage() {
  useRecarregarSessaoAoAbrir();

  const [searchParams, setSearchParams] = useSearchParams();
  const periodo = periodoDaUrl(searchParams.get('de'), searchParams.get('ate'));
  const periodoRecusado = Boolean(searchParams.get('de') || searchParams.get('ate')) && !periodo;
  const canalId = searchParams.get('canal');
  const filtros = { de: periodo?.de ?? null, ate: periodo?.ate ?? null, canalId: canalId || null };
  const { data, isPending, error, refetch, isPlaceholderData } = useMetricas(filtros);
  const filtrosExibidos = useChaveExibida(JSON.stringify(filtros), isPlaceholderData);
  const { data: canais } = useCanais();
  const idDe = useId();
  const idAte = useId();
  const idCanal = useId();
  const semAcesso = Boolean(error) && isAccessError(error);

  function alterar(mudar) {
    setSearchParams(
      (atual) => {
        const proximo = new URLSearchParams(atual);

        mudar(proximo);

        return proximo;
      },
      { replace: true },
    );
  }

  const definirPeriodo = (de, ate) =>
    alterar((p) => {
      p.set('de', de);
      p.set('ate', ate);
    });

  const atalho = (dias) => {
    const { de, ate } = ultimosDias(dias);

    definirPeriodo(de, ate);
  };

  const exibido = periodo ?? (data ? { de: data.periodo.de, ate: data.periodo.ate } : null);

  const filtrosDaTela = !semAcesso ? (
    <div className="flex flex-wrap items-end gap-3" data-tour="atendimento-metricas-filtros">
      <div className="grid gap-1">
        <Label htmlFor={idDe}>{T.rotuloDe}</Label>
        <Input
          className="w-40 tabular-nums"
          id={idDe}
          max={exibido?.ate}
          onChange={(e) =>
            e.target.value && definirPeriodo(e.target.value, exibido?.ate ?? e.target.value)
          }
          size="sm"
          type="date"
          value={exibido?.de ?? ''}
        />
      </div>
      <div className="grid gap-1">
        <Label htmlFor={idAte}>{T.rotuloAte}</Label>
        <Input
          className="w-40 tabular-nums"
          id={idAte}
          min={exibido?.de}
          onChange={(e) =>
            e.target.value && definirPeriodo(exibido?.de ?? e.target.value, e.target.value)
          }
          size="sm"
          type="date"
          value={exibido?.ate ?? ''}
        />
      </div>
      <div className="grid gap-1">
        <Label htmlFor={idCanal}>{T.rotuloCanal}</Label>
        <NativeSelect
          className="w-52"
          id={idCanal}
          onChange={(e) =>
            alterar((p) => (e.target.value ? p.set('canal', e.target.value) : p.delete('canal')))
          }
          size="sm"
          value={canalId ?? ''}
          wrapperClassName="flex-none"
        >
          <option value="">{T.todosOsCanais}</option>
          {(canais ?? []).map((canal) => (
            <option key={canal.id} value={canal.id}>
              {canal.nome}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div aria-label={T.atalhos} className="flex flex-wrap gap-1.5" role="group">
        {ATALHOS_DE_PERIODO.map((dias) => (
          <Button key={dias} onClick={() => atalho(dias)} size="sm" type="button" variant="outline">
            {T.ultimosDias(dias)}
          </Button>
        ))}
      </div>
    </div>
  ) : null;

  return (
    <div className="mx-auto w-full max-w-painel">
      <PageHeader description={T.subtitulo} eyebrow="Atendimento" title={T.titulo} />
      <AbasDoTitulo />

      {filtrosDaTela && <div className="mb-6">{filtrosDaTela}</div>}

      {periodoRecusado && (
        <p className="mb-4 text-sm text-warning-foreground dark:text-warning" role="status">
          {T.periodoInvalido}
        </p>
      )}

      <AsyncContent loading={isPending && !error} skeleton={<MetricasSkeleton />}>
        <TrocaDeConteudo chave={filtrosExibidos}>
          {error ? (
            semAcesso ? (
              <AcessoIndisponivel error={error} />
            ) : (
              <div className="grid justify-items-start gap-3">
                <ApiErrorAlert className="w-full" error={error} />
                <Button onClick={() => refetch()} type="button" variant="outline">
                  {T.tentarDeNovo}
                </Button>
              </div>
            )
          ) : data ? (
            periodoSemMovimento(data) ? (
              <EmptyState description={T.vazioDescricao} icon={BarChart3} title={T.vazioTitulo} />
            ) : (
              <Conteudo dados={data} />
            )
          ) : null}
        </TrocaDeConteudo>
      </AsyncContent>
    </div>
  );
}

function Conteudo({ dados }) {
  const { resumo, tempos, motivosDoTransbordo, porDia, porHora, porCanal, periodo } = dados;
  const pontosDoDia = porDia.map((d) => ({
    chave: d.data,
    rotulo: textoDoDia(d.data),
    legivel: textoDoDiaCompleto(d.data),
    conversas: d.conversas,
    mensagensRecebidas: d.mensagensRecebidas,
  }));
  const pontosDaHora = porHora.map((h) => ({
    chave: String(h.hora),
    rotulo: textoDaHora(h.hora),
    legivel: textoDaHora(h.hora),
    conversas: h.conversas,
    mensagensRecebidas: h.mensagensRecebidas,
  }));

  return (
    <div className="grid gap-6">
      <p className="text-xs text-muted-foreground">
        {T.periodoDoPainel(textoDoDiaCompleto(periodo.de), textoDoDiaCompleto(periodo.ate))}
      </p>

      <Card as="section" aria-label={T.tituloResumo} className="overflow-hidden p-0" layout="plain">
        <div className="grid divide-y divide-border sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
          <Indicador
            ajuda={T.conversasAjuda}
            apoio={`${textoDoNumero(resumo.mensagensRecebidas)} ${T.mensagensRecebidas.toLowerCase()}`}
            rotulo={T.conversas}
            valor={textoDoNumero(resumo.conversas)}
          />
          <Indicador
            ajuda={T.resolvidasPeloBotAjuda}
            apoio={`${textoDaTaxa(resumo.taxaDeResolucaoPeloBot)} ${T.deTotal(textoDoNumero(resumo.conversas))}`}
            rotulo={T.resolvidasPeloBot}
            valor={textoDoNumero(resumo.resolvidasPeloBot)}
          />
          <Indicador
            ajuda={T.comTransbordoAjuda}
            apoio={`${textoDaTaxa(resumo.taxaDeTransbordo)} ${T.deTotal(textoDoNumero(resumo.conversas))}`}
            rotulo={T.comTransbordo}
            valor={textoDoNumero(resumo.comTransbordo)}
          />
          <Indicador
            ajuda={T.leadsGeradosAjuda}
            apoio={`${textoDoNumero(resumo.oportunidadesGeradas)} ${T.oportunidadesGeradas.toLowerCase()} · ${T.oportunidadesGanhas(textoDoNumero(resumo.oportunidadesGanhas))}`}
            rotulo={T.leadsGerados}
            valor={textoDoNumero(resumo.leadsGerados)}
          />
        </div>
      </Card>

      {dados.receitaInfluenciada && <ReceitaInfluenciada receita={dados.receitaInfluenciada} />}

      {dados.funil && <FunilDaConversa funil={dados.funil} />}

      <Card as="section" aria-label={T.tituloTempos} className="overflow-hidden p-0" layout="plain">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-sm font-semibold">
            {T.tituloTempos}{' '}
            <span className="font-normal text-muted-foreground">({T.mediana})</span>
          </h2>
        </div>
        <div className="grid divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <Tempo
            ajuda={T.primeiraRespostaAjuda}
            rotulo={T.primeiraResposta}
            tempo={tempos.primeiraResposta}
          />
          <Tempo
            ajuda={T.primeiraRespostaHumanaAjuda}
            rotulo={T.primeiraRespostaHumana}
            tempo={tempos.primeiraRespostaHumana}
          />
          <Tempo ajuda={T.resolucaoAjuda} rotulo={T.resolucao} tempo={tempos.resolucao} />
        </div>
      </Card>

      <Card as="section" className="overflow-hidden p-0" layout="plain">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-sm font-semibold">{T.tituloMotivos}</h2>
        </div>
        {motivosDoTransbordo.length === 0 ? (
          <p className="px-5 py-6 text-sm text-muted-foreground">{T.motivosVazio}</p>
        ) : (
          <div className="theme-data-table overflow-x-auto">
            <Table aria-label={T.tituloMotivos}>
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">{T.colunaMotivo}</TableHead>
                  <TableHead scope="col">{T.colunaGatilho}</TableHead>
                  <TableHead className="text-right" scope="col">
                    {T.colunaConversas}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {motivosDoTransbordo.map((m) => (
                  <TableRow key={`${m.gatilho}:${m.motivo}`}>
                    <TableCell className="text-sm">{rotuloDoMotivo(m.motivo)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {rotuloDoGatilho(m.gatilho)}
                    </TableCell>
                    <TableCell className="text-right text-sm tabular-nums">{m.conversas}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      <Card className="overflow-hidden p-0" layout="plain">
        <GraficoDeVolume colunaRotulo={T.colunaDia} pontos={pontosDoDia} titulo={T.tituloPorDia} />
      </Card>
      <Card className="overflow-hidden p-0" layout="plain">
        <GraficoDeVolume
          colunaRotulo={T.colunaHora}
          pontos={pontosDaHora}
          titulo={T.tituloPorHora}
        />
      </Card>

      <Card as="section" className="overflow-hidden p-0" layout="plain">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-sm font-semibold">{T.tituloPorCanal}</h2>
        </div>
        <div className="theme-data-table overflow-x-auto">
          <Table aria-label={T.tituloPorCanal} className="max-md:block">
            <TableHeader className="max-md:sr-only">
              <TableRow>
                <TableHead scope="col">{T.colunaCanal}</TableHead>
                {[T.colunaConversas, T.colunaResolvidas, T.colunaTransbordo].map((titulo) => (
                  <TableHead className="text-right" key={titulo} scope="col">
                    {titulo}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody className="max-md:block">
              {porCanal.map((c) => (
                <TableRow
                  className="max-md:flex max-md:flex-col max-md:gap-1 max-md:p-3"
                  key={c.canalId}
                >
                  <TableCell className="text-sm max-md:p-0 max-md:font-medium max-md:whitespace-normal">
                    {c.nome}
                  </TableCell>
                  <TableCell
                    className={cn('text-right text-sm tabular-nums', CELULA_NO_CELULAR)}
                    data-rotulo={T.colunaConversas}
                  >
                    {c.conversas}
                  </TableCell>
                  <TableCell
                    className={cn('text-right text-sm tabular-nums', CELULA_NO_CELULAR)}
                    data-rotulo={T.colunaResolvidas}
                  >
                    {c.resolvidasPeloBot}
                  </TableCell>
                  <TableCell
                    className={cn('text-right text-sm tabular-nums', CELULA_NO_CELULAR)}
                    data-rotulo={T.colunaTransbordo}
                  >
                    {c.comTransbordo}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
