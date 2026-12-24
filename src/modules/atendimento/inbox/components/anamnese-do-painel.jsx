/**
 * @file Anamnese no painel da conversa (S2-E02, CRM-08): o botão "Enviar anamnese" (o mesmo
 * diálogo do menu do cabeçalho) e a situação de cada envio ("enviada em", "preenchida em",
 * "expirada"). Quem não pode enviar vê o motivo, e a lista aparece quando houver envios.
 */
import { useId, useState } from 'react';
import { ClipboardList } from 'lucide-react';

import { ItemRecolhivel, ListaRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

import { PAPEIS_DO_ENVIO } from '../constants';
import { useFormulariosDaConversa } from '../hooks/use-formularios';
import { motivoParaNaoEnviar, situacaoDoEnvio } from '../lib/formularios';
import { TEXTOS_FORMULARIOS as F } from '../lib/formularios-textos';
import { estadoDaJanela } from '../lib/inbox';
import { TEXTOS_PAINEL as T } from '../lib/painel-da-conversa-textos';
import { EnviarFormularioDialog } from './enviar-formulario-dialog';

const VARIANTE_DO_TOM = Object.freeze({
  ok: 'success',
  neutro: 'outline',
  alerta: 'warning',
  indisponivel: 'secondary',
});

/** @param {{ conversa: import('../api/inbox.api').Conversa }} props */
export function AnamneseDoPainel({ conversa }) {
  const { user } = useAuth();
  const [aberto, setAberto] = useState(false);
  const idMotivo = useId();
  const envios = useFormulariosDaConversa(conversa.id);
  const itens = Array.isArray(envios.data) ? envios.data : [];
  const podeEnviar = PAPEIS_DO_ENVIO.includes(user?.role);
  const motivo = motivoParaNaoEnviar({
    papel: user?.role,
    papeisQuePodem: PAPEIS_DO_ENVIO,
    janelaAberta: estadoDaJanela(conversa.janelaAbertaAte).aberta,
    temPessoa: Boolean(conversa.pessoa),
    temFormularios: true,
  });

  if (!podeEnviar && itens.length === 0) {
    return null;
  }

  return (
    <section
      aria-label={T.acoes.titulo}
      className="flex min-w-0 flex-col gap-2"
      data-painel-bloco="anamnese"
    >
      <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        <ClipboardList aria-hidden="true" className="size-3.5" />
        {T.acoes.titulo}
      </h3>
      {/* Sempre montada, para o primeiro envio também entrar animado. */}
      <ul className="-mb-1.5 empty:hidden" role="list">
        <ListaRecolhivel ids={itens.map((envio) => envio.id)}>
          {itens.map((envio) => {
            const situacao = situacaoDoEnvio(envio);

            return (
              <ItemRecolhivel as="li" key={envio.id} className="min-w-0 text-xs">
                <div className="pb-1.5">
                  <span className="block wrap-anywhere text-muted-foreground">
                    {envio.formulario?.nome ?? F.acao}
                  </span>
                  <Badge
                    className="max-w-full whitespace-normal"
                    data-situacao={envio.situacao ?? 'indisponivel'}
                    variant={VARIANTE_DO_TOM[situacao.tom]}
                  >
                    {situacao.rotulo}
                  </Badge>
                </div>
              </ItemRecolhivel>
            );
          })}
        </ListaRecolhivel>
      </ul>
      {podeEnviar && (
        <>
          <Button
            aria-describedby={motivo ? idMotivo : undefined}
            className="w-fit"
            disabled={Boolean(motivo)}
            onClick={() => setAberto(true)}
            size="xs"
            type="button"
            variant="outline"
          >
            <ClipboardList aria-hidden="true" data-icon="inline-start" />
            {T.acoes.abrirDialogo}
          </Button>
          <Recolhivel aberto={Boolean(motivo)} className="-mt-2">
            <div className="pt-2">
              <p className="text-2xs text-muted-foreground" id={idMotivo}>
                {motivo}
              </p>
            </div>
          </Recolhivel>
          <EnviarFormularioDialog conversaId={conversa.id} onOpenChange={setAberto} open={aberto} />
        </>
      )}
    </section>
  );
}
