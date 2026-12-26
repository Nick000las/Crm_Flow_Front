/**
 * @file Uma regra das assinaturas da qual só uma fica ativa (M9.2 e M9.4), com o ciclo das regras:
 * rascunho → prévia → confirmação → versões → arquivar. O que muda de uma para outra vem em `config`.
 */
import { useState } from 'react';
import { Plus } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { TableSkeleton } from '@/components/loading-skeletons';
import { Button } from '@/components/ui/button';
import { arquivarRegra } from '@/modules/regras/api/regras.api';
import { LinhaDaRegra } from '@/modules/regras/components/linha-da-regra';
import { PreviaDialog } from '@/modules/regras/components/previa-dialog';
import { VersoesDialog } from '@/modules/regras/components/versoes-dialog';
import { useMutacaoDeRegra, useRegras } from '@/modules/regras/hooks/use-regras';

/**
 * @param {{
 *   config: {
 *     nome: string, tipo: { tipo: string, sensivel: boolean }, criar: string,
 *     descrever: (dados: any) => string, renderExemplo: (exemplo: any) => import('react').ReactNode,
 *     Formulario: import('react').ComponentType<any>, Estado: import('react').ComponentType<{ ativa: boolean }>,
 *     corrigir?: boolean, textos: { ativada: string, arquivar: string, arquivada: string },
 *   },
 *   somenteLeitura: boolean, onAviso: (aviso: string) => void }} props `Estado`: o que vale agora;
 *   `corrigir`: o formulário sabe abrir com os erros que a prévia ou a ativação devolveu
 */
export function RegraUnica({ config, somenteLeitura, onAviso }) {
  const { nome, tipo, criar, descrever, renderExemplo, Formulario, Estado, textos } = config;
  const consulta = useRegras(tipo.tipo);
  const [formulario, setFormulario] = useState(null);
  const [previa, setPrevia] = useState(null);
  const [versoes, setVersoes] = useState(null);
  const [arquivando, setArquivando] = useState(null);
  const arquivar = useMutacaoDeRegra((api, regraId) => arquivarRegra(api, regraId));
  const regras = consulta.data;

  return (
    <section aria-label={nome} className="grid gap-3">
      <h2 className="text-base font-semibold">{nome}</h2>
      {consulta.isPending ? (
        <TableSkeleton columns={2} label="Carregando a regra…" rows={2} />
      ) : !regras ? (
        <ApiErrorAlert error={consulta.error} title="Não foi possível carregar a regra" />
      ) : (
        <>
          <Estado ativa={regras.some(({ versaoAtiva }) => versaoAtiva)} />
          {regras.length > 0 ? (
            <ul className="grid gap-3">
              {regras.map((regra) => (
                <LinhaDaRegra
                  descrever={descrever}
                  key={regra.id}
                  onArquivar={() => setArquivando(regra)}
                  onAtivar={() => setPrevia(regra)}
                  onEditar={() => setFormulario({ regra })}
                  onVersoes={() => setVersoes(regra)}
                  regra={regra}
                  somenteLeitura={somenteLeitura}
                />
              ))}
            </ul>
          ) : (
            !somenteLeitura && (
              <div>
                <Button onClick={() => setFormulario({})} type="button">
                  <Plus aria-hidden="true" />
                  {criar}
                </Button>
              </div>
            )
          )}
        </>
      )}

      <Formulario
        aberto={formulario}
        onClose={() => setFormulario(null)}
        onSalva={(regra) => {
          setFormulario(null);
          setPrevia(regra);
        }}
      />
      <PreviaDialog
        onAtivada={() => {
          setPrevia(null);
          onAviso(textos.ativada);
        }}
        onClose={() => {
          setPrevia(null);
          onAviso('A regra ficou como rascunho, sem efeito até você ativar.');
        }}
        onCorrigir={
          config.corrigir &&
          ((erros) => {
            setPrevia(null);
            setFormulario({ regra: previa, erros });
          })
        }
        regra={previa}
        renderExemplo={renderExemplo}
        tipo={tipo}
      />
      <VersoesDialog
        descrever={descrever}
        onClose={() => setVersoes(null)}
        onRestaurada={(regra) => {
          setVersoes(null);
          setPrevia(regra);
        }}
        regra={versoes}
        somenteLeitura={somenteLeitura}
        tipo={tipo}
      />
      {arquivando && (
        <ConfirmationDialog
          confirmLabel="Arquivar"
          description={textos.arquivar}
          onClose={() => setArquivando(null)}
          onConfirm={async () => {
            await arquivar.mutateAsync(arquivando.id);
            onAviso(textos.arquivada);
          }}
          pendingLabel="Arquivando…"
          title={`Arquivar “${arquivando.nome}”?`}
        />
      )}
    </section>
  );
}
