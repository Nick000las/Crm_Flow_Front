/**
 * @file Abas de "Exportar dados" (M5): Pessoas, Oportunidades, Tarefas (com `crm.atividades`) e,
 * só para o DONO fora da sessão de suporte e da janela de cancelamento, "Quem pode exportar" e
 * "Registro". Serve à página `/exportar` e à tela da janela de cancelamento.
 */
import { useSearchParams } from 'react-router-dom';

import { TabelaDeExportacoes } from '@/components/tabela-de-exportacoes';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/useAuth';
import { temFeature } from '@/lib/acesso';
import { ROLES } from '@/lib/roles';

import { CRM_FEATURES } from '../../constants';
import {
  AbaExportarOportunidades,
  AbaExportarPessoas,
  AbaExportarTarefas,
} from './abas-de-exportacao';
import { PermissoesDeExportar } from './permissoes-de-exportar';

/** @param {{ naJanela?: boolean }} props `naJanela`: conta cancelada, só exportar */
export function ExportarDados({ naJanela = false }) {
  const { user, authApi } = useAuth();
  const [params, setParams] = useSearchParams();
  const comCsv = temFeature(user, CRM_FEATURES.MASSA);
  const comTarefas = temFeature(user, CRM_FEATURES.ATIVIDADES);
  const comArquivo = temFeature(user, CRM_FEATURES.ARQUIVO);
  const gestaoDoDono = !naJanela && user?.role === ROLES.DONO && !user?.impersonacao;
  const abas = [
    'pessoas',
    'oportunidades',
    ...(comTarefas ? ['tarefas'] : []),
    ...(gestaoDoDono ? ['permissoes', 'registro'] : []),
  ];
  const abaDaUrl = params.get('aba');
  const aba = abas.includes(abaDaUrl) ? abaDaUrl : 'pessoas';

  function trocarAba(valor) {
    setParams(
      (atuais) => {
        const proximos = new URLSearchParams(atuais);

        proximos.set('aba', valor);

        return proximos;
      },
      { replace: true },
    );
  }

  return (
    <Tabs onValueChange={trocarAba} value={aba}>
      <TabsList className="max-w-full overflow-x-auto">
        <TabsTrigger value="pessoas">Pessoas</TabsTrigger>
        <TabsTrigger value="oportunidades">Oportunidades</TabsTrigger>
        {comTarefas && <TabsTrigger value="tarefas">Tarefas</TabsTrigger>}
        {gestaoDoDono && <TabsTrigger value="permissoes">Quem pode exportar</TabsTrigger>}
        {gestaoDoDono && <TabsTrigger value="registro">Registro</TabsTrigger>}
      </TabsList>

      <TabsContent className="pt-5" value="pessoas">
        <AbaExportarPessoas comArquivo={comArquivo} comCsv={comCsv} naJanela={naJanela} />
      </TabsContent>
      <TabsContent className="pt-5" value="oportunidades">
        <AbaExportarOportunidades comCsv={comCsv} />
      </TabsContent>
      {comTarefas && (
        <TabsContent className="pt-5" value="tarefas">
          <AbaExportarTarefas comCsv={comCsv} />
        </TabsContent>
      )}
      {gestaoDoDono && (
        <TabsContent className="pt-5" value="permissoes">
          <PermissoesDeExportar />
        </TabsContent>
      )}
      {gestaoDoDono && (
        <TabsContent className="pt-5" value="registro">
          <TabelaDeExportacoes api={authApi} path="/crm/exportacoes" />
        </TabsContent>
      )}
    </Tabs>
  );
}
