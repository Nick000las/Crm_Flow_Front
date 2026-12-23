/**
 * @file Cartão de uma chave "o bot lê o que o cliente manda" (fotos ou PDFs): liga ou desliga, com o
 * custo e a privacidade em "Saiba mais", e aviso se o back recusar.
 */
import { useId, useState } from 'react';

import { StatusToast } from '@/components/status-toast';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

/**
 * @param {{
 *   config: { ligado: boolean, limites: object },
 *   gravar: import('@tanstack/react-query').UseMutationResult,
 *   icon: import('lucide-react').LucideIcon,
 *   situacao: { estado: string, texto: string },
 *   textos: typeof import('../../lib/entender-imagens-textos').TEXTOS_ENTENDER_DOCUMENTOS,
 * }} props
 */
export function CartaoDaLeitura({ config, gravar, icon: Icone, situacao, textos: T, ...resto }) {
  const id = useId();
  const [aviso, setAviso] = useState('');
  const { estado, texto } = situacao;

  function alterar(ligado) {
    setAviso('');

    gravar.mutate(ligado, {
      onSuccess: () => setAviso(T.salvo),
      onError: () => setAviso(T.erroSalvar),
    });
  }

  return (
    <section aria-labelledby={`${id}-titulo`} className="grid gap-3" {...resto}>
      <div className="grid gap-1">
        <h3
          className="flex items-center gap-2 text-sm font-semibold tracking-tight"
          id={`${id}-titulo`}
        >
          <Icone aria-hidden="true" className="size-4 text-muted-foreground" />
          {T.titulo}
        </h3>
        <p className="text-sm text-muted-foreground">{T.descricao}</p>
      </div>

      <Card className="grid gap-4 p-5" layout="plain">
        <div className="flex items-start justify-between gap-4">
          <div className="grid min-w-0 gap-1">
            <Label htmlFor={id}>{T.chave}</Label>
            <p className="text-sm text-muted-foreground" data-estado={estado} id={`${id}-estado`}>
              {texto}
            </p>
          </div>
          <Switch
            aria-describedby={`${id}-estado`}
            checked={config.ligado}
            disabled={gravar.isPending}
            id={id}
            onCheckedChange={alterar}
          />
        </div>

        <details className="text-sm text-muted-foreground">
          <summary className="w-fit cursor-pointer font-medium">{T.saibaMais}</summary>
          <ul className="mt-2 grid gap-2">
            <li>{T.custo(config.limites)}</li>
            <li>{T.privacidade}</li>
            <li>{T.seguranca}</li>
          </ul>
        </details>
      </Card>

      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </section>
  );
}
