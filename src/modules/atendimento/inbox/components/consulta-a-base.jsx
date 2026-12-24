/**
 * @file Barra de consulta à base de conhecimento (S3-D06, COP-04): o atendente pergunta, a resposta
 * vem com a fonte citada e ele decide se a insere no campo. Nada é enviado ao cliente.
 */
import { useId, useState } from 'react';
import { Search } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { useConsultarBase } from '../hooks/use-copiloto';
import { PERGUNTA_A_BASE, podeConsultar, textoDoMotivo } from '../lib/copiloto';
import { TEXTOS_COPILOTO } from '../lib/copiloto-textos';
import { FonteDaConsultaDialog } from './fonte-da-resposta-dialog';

const T = TEXTOS_COPILOTO.consulta;

/**
 * @param {{
 *   conversaId: string,
 *   onInserir: (resposta: string) => void,
 *   inserirDesabilitado?: boolean,
 * }} props  `inserirDesabilitado`: janela de 24 h fechada (consultar continua valendo).
 */
export function ConsultaABase({ conversaId, onInserir, inserirDesabilitado = false }) {
  const id = useId();
  const [pergunta, setPergunta] = useState('');
  const [verFonte, setVerFonte] = useState(false);
  const [inserido, setInserido] = useState(false);
  const consulta = useConsultarBase(conversaId);
  const resultado = consulta.data;

  function consultar(evento) {
    evento.preventDefault();

    if (!podeConsultar(pergunta) || consulta.isPending) {
      return;
    }

    setInserido(false);
    consulta.mutate(pergunta.trim());
  }

  return (
    <div className="grid max-h-56 gap-1.5 overflow-y-auto" data-consulta-a-base="">
      <Form className="flex items-center gap-2" onSubmit={consultar}>
        <Label className="sr-only" htmlFor={id}>
          {T.rotulo}
        </Label>
        <Input
          autoFocus
          id={id}
          maxLength={PERGUNTA_A_BASE.MAX}
          onChange={(evento) => setPergunta(evento.target.value)}
          placeholder={T.placeholder}
          value={pergunta}
        />
        <Button
          disabled={!podeConsultar(pergunta)}
          loading={consulta.isPending}
          loadingText={T.consultando}
          type="submit"
          variant="outline"
        >
          <Search aria-hidden="true" data-icon="inline-start" />
          {T.consultar}
        </Button>
      </Form>
      <div aria-live="polite" className="empty:hidden" role="status">
        {consulta.error && <ApiErrorAlert error={consulta.error} title={TEXTOS_COPILOTO.erro} />}
        {resultado && !resultado.disponivel && (
          <p className="flow-aparece text-xs text-muted-foreground">{textoDoMotivo(resultado)}</p>
        )}
        <Recolhivel aberto={Boolean(resultado?.disponivel)}>
          {resultado?.disponivel && (
            <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-surface/60 px-3 py-2">
              <p className="text-sm wrap-anywhere whitespace-pre-wrap">{resultado.resposta}</p>
              <p className="text-xs wrap-anywhere text-muted-foreground">
                {T.fontes} {resultado.fonte.documentos.map((doc) => doc.titulo).join(', ')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                <Button onClick={() => setVerFonte(true)} size="xs" type="button" variant="ghost">
                  {T.verFonte}
                </Button>
                <Button
                  disabled={inserirDesabilitado}
                  onClick={() => {
                    onInserir(resultado.resposta);
                    setInserido(true);
                  }}
                  size="xs"
                  type="button"
                  variant="outline"
                >
                  {T.inserir}
                </Button>
              </div>
              <Recolhivel aberto={inserido} className="-mt-1.5">
                <div className="pt-1.5">
                  <p className="text-2xs text-muted-foreground">{T.inserido}</p>
                </div>
              </Recolhivel>
            </div>
          )}
        </Recolhivel>
      </div>
      <p className="text-2xs text-muted-foreground">{T.ajuda}</p>
      {resultado?.disponivel && (
        <FonteDaConsultaDialog
          aberto={verFonte}
          descricao={T.descricaoDaFonte}
          fonte={resultado.fonte}
          onOpenChange={setVerFonte}
        />
      )}
    </div>
  );
}
