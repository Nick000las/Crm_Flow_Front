/**
 * @file Equipe da empresa (`/configuracoes/equipe`, U1), só o DONO: as pessoas, os convites e o
 * histórico. Na sessão de suporte, só leitura.
 */
import { useState } from 'react';
import { UserPlus } from 'lucide-react';

import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/useAuth';
import { useFiltroNaUrl } from '@/modules/assinaturas/hooks/use-filtro-na-url';

import { ConvidarDialog } from '../components/convidar-dialog';
import { HistoricoDaEquipe } from '../components/historico-da-equipe';
import { ListaDaEquipe } from '../components/lista-da-equipe';
import { podeEditarEquipe } from '../lib/equipe';

const HISTORICO = 'historico';

export default function EquipePage() {
  const { user } = useAuth();
  const [params, mudarFiltro] = useFiltroNaUrl();
  const [convidando, setConvidando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const aba = params.get('aba') === HISTORICO ? HISTORICO : 'pessoas';

  return (
    <>
      <PageHeader
        actions={
          podeEditarEquipe(user) && (
            <Button data-tour="equipe-convidar" onClick={() => setConvidando(true)} type="button">
              <UserPlus aria-hidden="true" />
              Convidar
            </Button>
          )
        }
        description="Quem usa o Matiz na sua empresa, com o papel e a situação de cada pessoa."
        title="Equipe"
        trail={[{ label: 'Minha conta', to: '/configuracoes' }]}
      />
      <Tabs
        onValueChange={(valor) =>
          mudarFiltro({ aba: valor === HISTORICO ? HISTORICO : '', busca: '', situacao: '' })
        }
        value={aba}
      >
        <TabsList>
          <TabsTrigger value="pessoas">Pessoas</TabsTrigger>
          <TabsTrigger value={HISTORICO}>Histórico</TabsTrigger>
        </TabsList>
        <TabsContent className="mt-3" value="pessoas">
          <ListaDaEquipe onAviso={setAviso} onMudar={mudarFiltro} params={params} />
        </TabsContent>
        <TabsContent className="mt-3" value={HISTORICO}>
          <HistoricoDaEquipe onMudar={mudarFiltro} params={params} />
        </TabsContent>
      </Tabs>
      {convidando && <ConvidarDialog onClose={() => setConvidando(false)} />}
      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />
    </>
  );
}
