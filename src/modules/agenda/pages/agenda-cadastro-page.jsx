/**
 * @file Cadastro da agenda (S3-A01): recursos, serviços, expediente semanal, bloqueios e a regra
 * de antecedência e limite por dia (AG-06), e o link público de autoagendamento (S3-B01), em
 * abas (`?aba=`). O DONO e o MASTER configuram; os
 * demais papéis da equipe só leem (o back confere o papel).
 */
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Alert } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/useAuth';
import { isAccessError } from '@/services/api';

import { AbaBloqueios } from '../components/cadastro/aba-bloqueios';
import { AbaExpediente } from '../components/cadastro/aba-expediente';
import { AbaLinkPublico } from '../components/cadastro/aba-link-publico';
import { AbaRecursos } from '../components/cadastro/aba-recursos';
import { AbaRegras } from '../components/cadastro/aba-regras';
import { AbaServicos } from '../components/cadastro/aba-servicos';
import { ABAS_DO_CADASTRO as ABAS, ROTAS_AGENDA } from '../constants';
import { useRecursosDoCadastro } from '../hooks/use-cadastro';
import { podeConfigurarAAgenda } from '../lib/acesso-do-cadastro';
import { TEXTOS_CADASTRO as T } from '../lib/cadastro-textos';

const ORDEM_DAS_ABAS = Object.values(ABAS);

export default function AgendaCadastroPage() {
  const { user } = useAuth();
  const podeEditar = podeConfigurarAAgenda(user);
  const [params, setParams] = useSearchParams();
  const [aviso, setAviso] = useState('');
  const recursos = useRecursosDoCadastro();
  const abaDaUrl = params.get('aba');
  const aba = ORDEM_DAS_ABAS.includes(abaDaUrl) ? abaDaUrl : ABAS.RECURSOS;
  const lista = recursos.data?.itens ?? [];
  const semRecursosAtivos = recursos.isSuccess && !lista.some((recurso) => recurso.ativo);
  const cabecalho = (
    <PageHeader
      description={T.descricao}
      title={T.titulo}
      trail={[{ label: T.voltar, to: ROTAS_AGENDA.RAIZ }]}
    />
  );

  if (isAccessError(recursos.error)) {
    return (
      <>
        {cabecalho}
        <AcessoIndisponivel error={recursos.error} />
      </>
    );
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-configuracoes space-y-4" data-agenda-cadastro="">
      {cabecalho}
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />

      {!podeEditar && (
        <Alert variant="info">
          <p className="text-foreground">{T.semPermissao}</p>
        </Alert>
      )}

      {semRecursosAtivos && podeEditar && (
        <Alert variant="info">
          <div className="grid gap-1 text-foreground">
            <p className="font-medium">{T.comecar.titulo}</p>
            <ul className="list-disc pl-5 text-sm">
              {T.comecar.passos.map((passo) => (
                <li key={passo}>{passo}</li>
              ))}
            </ul>
          </div>
        </Alert>
      )}

      <Tabs
        onValueChange={(valor) => {
          const proximos = new URLSearchParams(params);

          proximos.set('aba', valor);
          setAviso('');
          setParams(proximos, { replace: true });
        }}
        value={aba}
      >
        <TabsList
          aria-label={T.abasLabel}
          className="flex w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          variant="line"
        >
          {ORDEM_DAS_ABAS.map((chave) => (
            <TabsTrigger className="pointer-coarse:min-h-11" key={chave} value={chave}>
              {T.abas[chave]}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent className="pt-2" value={ABAS.RECURSOS}>
          <AbaRecursos onAviso={setAviso} podeEditar={podeEditar} recursos={recursos} />
        </TabsContent>
        <TabsContent className="pt-2" value={ABAS.SERVICOS}>
          <AbaServicos onAviso={setAviso} podeEditar={podeEditar} recursos={lista} />
        </TabsContent>
        <TabsContent className="pt-2" value={ABAS.EXPEDIENTE}>
          <AbaExpediente onAviso={setAviso} podeEditar={podeEditar} recursos={lista} />
        </TabsContent>
        <TabsContent className="pt-2" value={ABAS.BLOQUEIOS}>
          <AbaBloqueios onAviso={setAviso} podeEditar={podeEditar} recursos={lista} />
        </TabsContent>
        <TabsContent className="pt-2" value={ABAS.REGRAS}>
          <AbaRegras onAviso={setAviso} podeEditar={podeEditar} recursos={lista} />
        </TabsContent>
        <TabsContent className="pt-2" value={ABAS.LINK}>
          <AbaLinkPublico onAviso={setAviso} podeEditar={podeEditar} recursos={lista} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
