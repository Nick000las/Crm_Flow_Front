/**
 * @file Resultado de uma execução dos casos do bot (S2-A16): o resumo e, por caso, aprovado ou
 * reprovado com o motivo e a diferença entre o esperado e o obtido. Reprovados primeiro e abertos.
 */
import { CircleCheck, CircleX } from 'lucide-react';

import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';

import {
  comTitulosDasAcoes,
  estadoDaExecucao,
  formatarCentavos,
  ordenarResultados,
  quandoTexto,
} from '../../lib/testes-do-bot';
import { TEXTOS_TESTES as T } from '../../lib/testes-do-bot-textos';
import { AvaliacaoDaResposta } from './avaliacao-da-resposta';

/** Uma falha: o critério, o motivo e as duas colunas (esperado e obtido). */
function Falha({ falha, titulos }) {
  return (
    <li className="grid min-w-0 gap-1.5 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm">
      <p className="font-medium text-foreground">{T.criterios[falha.criterio] ?? falha.criterio}</p>
      <p className="text-muted-foreground">{comTitulosDasAcoes(falha.motivo, titulos)}</p>
      <dl className="grid min-w-0 gap-2 text-xs sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="font-medium text-muted-foreground">{T.esperado}</dt>
          <dd className="break-words text-foreground">
            {comTitulosDasAcoes(falha.esperado, titulos)}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="font-medium text-muted-foreground">{T.obtido}</dt>
          <dd className="break-words text-foreground">
            {comTitulosDasAcoes(falha.obtido, titulos)}
          </dd>
        </div>
      </dl>
    </li>
  );
}

function ResultadoDoCaso({ resultado, execucaoId, podeAvaliar, aoCriarCaso, titulos }) {
  const Icone = resultado.aprovado ? CircleCheck : CircleX;

  return (
    <li className="surface-subtle min-w-0">
      <details className="group" open={!resultado.aprovado}>
        <summary className="flex min-w-0 cursor-pointer list-none items-center gap-2.5 rounded-xl px-3.5 py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
          <Icone
            aria-hidden="true"
            className={
              resultado.aprovado
                ? 'size-4 shrink-0 text-success'
                : 'size-4 shrink-0 text-destructive'
            }
          />
          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-foreground">
            <span className="min-w-0 wrap-anywhere">{resultado.titulo}</span>
            {resultado.ouro && <Badge variant="outline">{T.ouroSelo}</Badge>}
          </span>
          <Badge variant={resultado.aprovado ? 'success' : 'destructive'}>
            {resultado.aprovado ? T.aprovado : T.reprovado}
          </Badge>
        </summary>
        <div className="grid min-w-0 gap-3 px-3.5 pb-3.5">
          {resultado.falhas.length > 0 && (
            <ul aria-label={`${T.reprovado}: ${resultado.titulo}`} className="grid gap-2">
              {resultado.falhas.map((falha) => (
                <Falha
                  falha={falha}
                  key={`${falha.criterio}-${falha.esperado}`}
                  titulos={titulos}
                />
              ))}
            </ul>
          )}
          <div className="grid min-w-0 gap-1 text-xs">
            <p className="font-medium text-muted-foreground">{T.respostaDoBot}</p>
            <p className="break-words text-foreground">{resultado.trecho ?? T.semResposta}</p>
          </div>
          {podeAvaliar && resultado.trecho && (
            <AvaliacaoDaResposta
              casoReferencia={resultado.casoId}
              execucaoId={execucaoId}
              onCriarCaso={aoCriarCaso ? () => aoCriarCaso(resultado) : undefined}
              origem="caso"
              trechoDaResposta={resultado.trecho}
            />
          )}
        </div>
      </details>
    </li>
  );
}

function ConteudoDoResultado({
  execucao,
  estado,
  temOQueRodar,
  podeAvaliar,
  aoCriarCaso,
  titulos,
}) {
  if (estado === 'nenhuma') {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {temOQueRodar ? T.semExecucao : T.semCasosAtivos}
      </p>
    );
  }

  if (estado === 'rodando') {
    return (
      <Alert variant="info">
        <p role="status">{T.rodandoAviso(execucao.total)}</p>
      </Alert>
    );
  }

  const resumo =
    execucao.total === 0
      ? T.resumoVazio
      : T.resumo(execucao.aprovados, execucao.reprovados, execucao.total);

  return (
    <div className="grid min-w-0 gap-3">
      <div className="grid gap-1">
        <p className="text-sm font-medium text-foreground" role="status">
          {resumo}
        </p>
        <p className="text-xs text-muted-foreground">
          {T.executadaPor(
            execucao.iniciadaPorNome,
            quandoTexto(execucao.concluidaEm ?? execucao.iniciadaEm),
          )}
          {execucao.custoCentavos !== null && execucao.custoCentavos !== undefined
            ? ` ${T.custoReal(formatarCentavos(execucao.custoCentavos))}`
            : ''}
        </p>
      </div>

      {estado === 'interrompida' && (
        <Alert variant="warning">
          <p>{T.interrompida[execucao.motivoInterrompida] ?? T.interrompida.erro}</p>
        </Alert>
      )}

      <ul aria-label={T.resultadoTitulo} className="grid gap-1.5">
        {ordenarResultados(execucao.resultados).map((resultado) => (
          <ResultadoDoCaso
            aoCriarCaso={aoCriarCaso}
            execucaoId={execucao.id}
            key={resultado.casoId}
            podeAvaliar={podeAvaliar}
            resultado={resultado}
            titulos={titulos}
          />
        ))}
      </ul>
    </div>
  );
}

/**
 * @param {{ execucao: import('../../api/testes-do-bot.api.js').ExecucaoDeTeste | null | undefined,
 *   temOQueRodar?: boolean, podeAvaliar?: boolean, aoCriarCaso?: (resultado: object) => void,
 *   titulos?: { nome: string, titulo?: string }[] }} props
 */
export function ResultadoDosTestes({
  execucao,
  temOQueRodar = true,
  podeAvaliar = false,
  aoCriarCaso,
  titulos,
}) {
  const estado = estadoDaExecucao(execucao);

  return (
    <TrocaDeConteudo chave={`${estado}-${execucao?.id ?? ''}`} className="grid min-w-0">
      <ConteudoDoResultado
        aoCriarCaso={aoCriarCaso}
        estado={estado}
        execucao={execucao}
        podeAvaliar={podeAvaliar}
        temOQueRodar={temOQueRodar}
        titulos={titulos}
      />
    </TrocaDeConteudo>
  );
}
