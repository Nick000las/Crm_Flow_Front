/**
 * @file Corpo do drawer no modo de ver, em até cinco abas: Dados, Negócios, Atividades (com os
 * agendamentos, se a empresa tem agenda), Histórico (alterações do lead e interações) e Formulários
 * (`crm.formularios`, com os alertas não vistos acima das abas). "Projetos" só com cards ligados.
 */
import { useState } from 'react';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { agendaDisponivel } from '@/modules/agenda/lib/agendamentos';
import { podeVerLinhaDoTempo } from '@/modules/atendimento/lib/historico-da-pessoa';

import { ABAS_EM_UMA_LINHA, useAbaAVista } from '../hooks/use-aba-a-vista';
import { useProjetosDoLead } from '../hooks/use-projetos-do-lead';
import { abaVisivel } from '../lib/abas-do-lead';
import { ABAS_LEAD as ABA } from '../rotas';
import { AbaAgendamentos } from './agendamentos/aba-agendamentos';
import { AbaAtividades } from './atividades/aba-atividades';
import { AbaFormularios } from './formularios-da-pessoa/aba-formularios';
import { AlertasDaPessoa } from './formularios-da-pessoa/alertas-da-pessoa';
import { HistoricoDoLead } from './historico/historico-do-lead';
import { LeadDetalhe } from './lead-detalhe';
import { AbaOportunidades } from './oportunidades/aba-oportunidades';
import { AbaProjetos } from './projetos/aba-projetos';

const PAINEL_CLASS = 'min-h-0 flex-1 overflow-y-auto px-6 py-5';

/**
 * As abas da ficha. Só a aba aberta monta (e busca). `abaInicial` aceita as abas antigas
 * ("Linha do tempo", "Agendamentos"): abre a que as absorveu.
 *
 * @param {{
 *   abaInicial?: string,
 *   comAtividades: boolean,
 *   comFormularios?: boolean,
 *   lead: import('../types').Lead,
 *   campos: import('../types').Campo[],
 *   layout: import('../lib/layout').LayoutEfetivo | null,
 *   nomePorId: Map<string, string>,
 * }} props
 */
export function LeadAbas({
  abaInicial = ABA.DADOS,
  comAtividades,
  comFormularios = false,
  lead,
  campos,
  layout,
  nomePorId,
  oportunidadeDestacada,
}) {
  const [aba, setAba] = useState(abaInicial);
  // Resposta de formulário aberta: a aba Formulários e o histórico abrem uma.
  const [respostaAberta, setRespostaAberta] = useState(null);

  function abrirResposta(respostaId) {
    setRespostaAberta(respostaId);

    if (respostaId) {
      setAba(ABA.FORMULARIOS);
    }
  }

  const projetos = useProjetosDoLead(lead.id);
  const comProjetos = projetos.length > 0;
  // S2-B08: sem o módulo agenda contratado, a aba some.
  const { user } = useAuth();
  const comAgenda = agendaDisponivel(user);
  // Linha do tempo (S2-E04): a mesma regra do back (DONO e OPERADOR com a caixa de entrada).
  const comLinhaDoTempo = podeVerLinhaDoTempo(user);

  const comHistorico = comAtividades || comLinhaDoTempo;
  const porAgendamentos = abaInicial === ABA.AGENDAMENTOS;
  const abaAtual = abaVisivel(aba, {
    comAgenda,
    comAtividades,
    comFormularios,
    comHistorico,
    comProjetos,
  });
  const refDasAbas = useAbaAVista(abaAtual);

  return (
    <>
      {comFormularios && <AlertasDaPessoa leadId={lead.id} onAbrirResposta={abrirResposta} />}
      <Tabs className="min-h-0 flex-1 gap-0" onValueChange={setAba} value={abaAtual}>
        <div className="shrink-0 border-b border-border bg-surface/30 px-6 max-sm:px-3">
          <TabsList
            className={cn('w-full border-b-0 max-sm:gap-0', ABAS_EM_UMA_LINHA)}
            ref={refDasAbas}
            variant="line"
          >
            <TabsTrigger value={ABA.DADOS}>Dados</TabsTrigger>
            <TabsTrigger value={ABA.OPORTUNIDADES}>Negócios</TabsTrigger>
            {comAtividades && <TabsTrigger value={ABA.ATIVIDADES}>Atividades</TabsTrigger>}
            {comAgenda && !comAtividades && (
              <TabsTrigger value={ABA.AGENDAMENTOS}>Agendamentos</TabsTrigger>
            )}
            {comHistorico && <TabsTrigger value={ABA.HISTORICO}>Histórico</TabsTrigger>}
            {comFormularios && <TabsTrigger value={ABA.FORMULARIOS}>Formulários</TabsTrigger>}
            {comProjetos && <TabsTrigger value={ABA.PROJETOS}>Projetos</TabsTrigger>}
          </TabsList>
        </div>
        <TabsContent className={PAINEL_CLASS} value={ABA.DADOS}>
          <LeadDetalhe campos={campos} layout={layout} lead={lead} nomePorId={nomePorId} />
        </TabsContent>
        <TabsContent className={PAINEL_CLASS} value={ABA.OPORTUNIDADES}>
          <AbaOportunidades
            lead={lead}
            nomePorId={nomePorId}
            oportunidadeDestacada={oportunidadeDestacada}
          />
        </TabsContent>
        {comAtividades && (
          <TabsContent className={PAINEL_CLASS} value={ABA.ATIVIDADES}>
            <div className="grid gap-6">
              {/* Quem veio por um agendamento (conversa, painel) encontra ele primeiro. */}
              {comAgenda && porAgendamentos && <AbaAgendamentos lead={lead} />}
              <AbaAtividades comAgenda={comAgenda} leadId={lead.id} />
              {comAgenda && !porAgendamentos && (
                <div className="border-t border-border pt-5">
                  <AbaAgendamentos lead={lead} />
                </div>
              )}
            </div>
          </TabsContent>
        )}
        {comHistorico && (
          <TabsContent className={PAINEL_CLASS} value={ABA.HISTORICO}>
            <HistoricoDoLead
              comAlteracoes={comAtividades}
              comInteracoes={comLinhaDoTempo}
              inicial={abaInicial === ABA.LINHA_DO_TEMPO ? 'interacoes' : undefined}
              leadId={lead.id}
              nomePorId={nomePorId}
              onAbrirResposta={comFormularios ? abrirResposta : undefined}
            />
          </TabsContent>
        )}
        {comFormularios && (
          <TabsContent className={PAINEL_CLASS} value={ABA.FORMULARIOS}>
            <AbaFormularios
              lead={lead}
              nomePorId={nomePorId}
              onAbrirResposta={abrirResposta}
              respostaAberta={respostaAberta}
            />
          </TabsContent>
        )}
        {comAgenda && !comAtividades && (
          <TabsContent className={PAINEL_CLASS} value={ABA.AGENDAMENTOS}>
            <AbaAgendamentos lead={lead} />
          </TabsContent>
        )}
        {comProjetos && (
          <TabsContent className={PAINEL_CLASS} value={ABA.PROJETOS}>
            <AbaProjetos projetos={projetos} />
          </TabsContent>
        )}
      </Tabs>
    </>
  );
}
