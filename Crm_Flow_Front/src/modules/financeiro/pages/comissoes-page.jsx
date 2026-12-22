/**
 * @file Comissões e repasses (`/financeiro/comissoes?aba=&lancamento=:id`, M7.4, só DONO): regras,
 * comissões geradas (com o contador das pendentes) e cadastros. O lançamento abre no painel lateral
 * de sempre. Na sessão de suporte com o financeiro concedido, só lê.
 */
import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/useAuth';

import { CadastrosDaComissao } from '../components/comissao/cadastros-da-comissao';
import { ComissoesGeradas } from '../components/comissao/comissoes-geradas';
import { RegrasDeComissao } from '../components/comissao/regras-de-comissao';
import { LancamentoSheet } from '../components/lancamento-sheet';
import { useComissoes } from '../hooks/use-financeiro';
import { ABAS_DA_COMISSAO, queryDasComissoes } from '../lib/comissao';

const SO_AS_PENDENTES = queryDasComissoes({ estado: 'pendente', perPage: 1 });

export default function ComissoesPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [aviso, setAviso] = useState(null);
  const pendentes = useComissoes(SO_AS_PENDENTES).data?.total ?? 0;
  const abaDaUrl = params.get('aba');
  const aba = Object.hasOwn(ABAS_DA_COMISSAO, abaDaUrl ?? '') ? abaDaUrl : 'regras';
  const somenteLeitura = Boolean(user?.impersonacao);

  const mudar = useCallback(
    (chave, valor) =>
      setParams(
        (atuais) => {
          const proximos = new URLSearchParams(atuais);

          if (valor) {
            proximos.set(chave, valor);
          } else {
            proximos.delete(chave);
          }

          return proximos;
        },
        { replace: chave === 'aba' },
      ),
    [setParams],
  );
  const abrir = useCallback((lancamentoId) => mudar('lancamento', lancamentoId), [mudar]);
  const fechar = useCallback(() => mudar('lancamento', null), [mudar]);

  return (
    <>
      <PageHeader
        description="Quem recebe, quanto e quando. A comissão nasce sozinha quando o cliente paga."
        eyebrow="Financeiro"
        title="Comissões"
      />
      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />

      <Tabs className="gap-4" onValueChange={(valor) => mudar('aba', valor)} value={aba}>
        <TabsList>
          {Object.entries(ABAS_DA_COMISSAO).map(([valor, rotulo]) => (
            <TabsTrigger key={valor} value={valor}>
              {rotulo}
              {valor === 'geradas' && pendentes > 0 && (
                <Badge variant="warning">
                  {pendentes}
                  <span className="sr-only">{pendentes === 1 ? ' pendente' : ' pendentes'}</span>
                </Badge>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
        {/* Montada sempre: ir a Cadastros e voltar não pode apagar a conversa com o assistente. */}
        <TabsContent keepMounted value="regras">
          <RegrasDeComissao onAviso={setAviso} somenteLeitura={somenteLeitura} />
        </TabsContent>
        <TabsContent value="geradas">
          <ComissoesGeradas onAbrir={abrir} onAviso={setAviso} somenteLeitura={somenteLeitura} />
        </TabsContent>
        <TabsContent value="cadastros">
          <CadastrosDaComissao somenteLeitura={somenteLeitura} />
        </TabsContent>
      </Tabs>

      <LancamentoSheet lancamentoId={params.get('lancamento')} onAbrir={abrir} onClose={fechar} />
    </>
  );
}
