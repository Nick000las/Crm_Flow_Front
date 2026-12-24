/**
 * @file Configuração guiada do bot (`/atendimento/configuracoes/guiada`, S2-G10): cinco passos
 * (canal, empresa, modelo do segmento, teste, ligar) com o estado derivado de dados reais. Os
 * passos levam às telas que já existem; voltar, pular com aviso e retomar de onde parou. Só o
 * DONO, com a flag `atendimento.ia`.
 */
import { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Presenca } from '@/components/motion/presenca';
import { Recolhivel } from '@/components/motion/recolhivel';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { PageHeader } from '@/components/page-header';
import { Alert } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

import { PassoLigar } from '../components/configuracao-guiada/passo-ligar';
import { StepperDaConfiguracao } from '../components/configuracao-guiada/stepper-da-configuracao';
import { ROTAS_ATENDIMENTO } from '../constants';
import { useConfiguracaoGuiada } from '../hooks/use-configuracao-guiada';
import {
  passoParaRetomar,
  PASSOS,
  passoValido,
  progresso,
  SITUACAO_DO_PASSO as S,
  vizinhos,
} from '../lib/configuracao-guiada';
import { TEXTOS_GUIADA as T } from '../lib/configuracao-guiada-textos';
import { caminhoDaSecaoAtendimento } from '../lib/secoes-configuracoes';

const caminhoDoPasso = (chave) => `${ROTAS_ATENDIMENTO.CONFIGURACAO_GUIADA}?passo=${chave}`;

/** A tela do passo, com `?guia=` para ela mostrar o passo atual e o caminho de volta. */
const telaDoPasso = (passo, secao, texto) =>
  Object.freeze({ to: `${caminhoDaSecaoAtendimento(secao)}?guia=${passo}`, texto });

/** As telas existentes de cada passo (`ligar` não tem: o painel é próprio). */
const DESTINOS = Object.freeze({
  [PASSOS.CANAL]: [telaDoPasso(PASSOS.CANAL, 'canais', 'acao')],
  [PASSOS.EMPRESA]: [
    telaDoPasso(PASSOS.EMPRESA, 'instrucoes', 'acao'),
    telaDoPasso(PASSOS.EMPRESA, 'persona', 'acaoExtra'),
  ],
  [PASSOS.MODELO]: [telaDoPasso(PASSOS.MODELO, 'rotinas', 'acao')],
  [PASSOS.TESTE]: [
    telaDoPasso(PASSOS.TESTE, 'simulador', 'acao'),
    telaDoPasso(PASSOS.TESTE, 'testes', 'acaoExtra'),
  ],
});

export default function ConfiguracaoGuiadaPage() {
  const [params] = useSearchParams();
  const pedido = passoValido(params.get('passo'));
  const guiada = useConfiguracaoGuiada(pedido);
  const [confirmandoPulo, setConfirmandoPulo] = useState(false);
  const { passos, carregando, erro, ehDono } = guiada;
  const [veioDoEsqueleto] = useState(carregando);

  if (!ehDono) {
    return (
      <>
        <PageHeader eyebrow="Atendimento" title={T.titulo} />
        <p className="text-sm text-muted-foreground" role="note">
          {T.soDono}
        </p>
      </>
    );
  }

  // Sem `?passo=`, retoma de onde parou assim que os dados chegam.
  if (!pedido && !carregando) {
    return <Navigate to={caminhoDoPasso(passoParaRetomar(passos))} replace />;
  }

  const atual = pedido ?? PASSOS.CANAL;
  const passo = passos.find((item) => item.chave === atual);
  const textos = T.passos[atual];
  const { anterior, proximo } = vizinhos(atual);
  const { resolvidos, total } = progresso(passos);

  function pular() {
    guiada.pularPasso(atual, true);
    setConfirmandoPulo(false);
  }

  return (
    <div className="flow-entra grid gap-5">
      <PageHeader
        className="mb-0"
        description={T.descricao}
        eyebrow="Atendimento"
        title={T.titulo}
      />

      {erro && <ApiErrorAlert error={erro} title={T.erro} />}

      {carregando ? (
        <div aria-busy="true" className="grid gap-3" role="status">
          <span className="sr-only">{T.carregando}</span>
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      ) : (
        <div className={cn('grid gap-5', veioDoEsqueleto && 'flow-aparece')}>
          <p className="text-sm text-muted-foreground" role="status">
            {T.progresso(resolvidos, total)}
          </p>
          <StepperDaConfiguracao atual={atual} caminhoDoPasso={caminhoDoPasso} passos={passos} />

          <Card className="min-w-0 p-5" layout="plain">
            <TrocaDeConteudo chave={atual} className="flex min-w-0 flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="text-base font-semibold text-foreground">
                  {T.passo(passo.indice + 1)}: {textos.titulo}
                </h2>
                <p className="text-sm text-muted-foreground">{textos.texto}</p>
                <Recolhivel aberto={passo.situacao === S.CONCLUIDO} className="-mt-1">
                  <div className="pt-1">
                    <p className="text-sm font-medium text-success" role="status">
                      {textos.feito}
                    </p>
                  </div>
                </Recolhivel>
              </div>

              {atual === PASSOS.LIGAR ? (
                <PassoLigar guiada={guiada} />
              ) : (
                <div className="flex flex-wrap gap-2">
                  {DESTINOS[atual].map((destino, indice) => (
                    <Link
                      className={buttonVariants({
                        size: 'sm',
                        variant: indice === 0 ? 'default' : 'outline',
                      })}
                      key={destino.to}
                      to={destino.to}
                    >
                      {textos[destino.texto]}
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  ))}
                  {atual === PASSOS.TESTE && (
                    <Button
                      onClick={() => guiada.marcarTeste(!guiada.local.testeiNoSimulador)}
                      size="sm"
                      variant="outline"
                    >
                      {guiada.local.testeiNoSimulador ? textos.desmarcar : textos.marcar}
                    </Button>
                  )}
                </div>
              )}

              <Recolhivel aberto={passo.pulavel && passo.situacao === S.PULADO} className="-mt-4">
                <div className="pt-4">
                  <div>
                    <Button
                      onClick={() => guiada.pularPasso(atual, false)}
                      size="sm"
                      variant="ghost"
                    >
                      {T.desfazerPulo}
                    </Button>
                  </div>
                </div>
              </Recolhivel>

              <Recolhivel
                aberto={passo.pulavel && passo.situacao === S.PENDENTE && confirmandoPulo}
                className="-mt-4"
              >
                <div className="pt-4">
                  <Alert variant="warning">
                    <div className="grid gap-2">
                      <p>{T.avisoDoPulo}</p>
                      <div className="flex flex-wrap gap-2">
                        <Button onClick={pular} size="xs">
                          {T.confirmarPulo}
                        </Button>
                        <Button
                          onClick={() => setConfirmandoPulo(false)}
                          size="xs"
                          variant="outline"
                        >
                          {T.cancelarPulo}
                        </Button>
                      </div>
                    </div>
                  </Alert>
                </div>
              </Recolhivel>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                <div>
                  {anterior && (
                    <Link
                      className={cn(
                        buttonVariants({ size: 'sm', variant: 'outline' }),
                        'pointer-coarse:min-h-11',
                      )}
                      to={caminhoDoPasso(anterior)}
                    >
                      <ArrowLeft aria-hidden="true" />
                      {T.voltar}
                    </Link>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Presenca
                    visivel={passo.pulavel && passo.situacao === S.PENDENTE && !confirmandoPulo}
                    deslocar={false}
                  >
                    <Button onClick={() => setConfirmandoPulo(true)} size="sm" variant="ghost">
                      {T.pular}
                    </Button>
                  </Presenca>
                  {proximo && (
                    <Link
                      className={cn(buttonVariants({ size: 'sm' }), 'pointer-coarse:min-h-11')}
                      to={caminhoDoPasso(proximo)}
                    >
                      {T.proximo}
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </div>
            </TrocaDeConteudo>
          </Card>
        </div>
      )}
    </div>
  );
}
