/**
 * @file Bloco "Entender imagens" da seção Bot: liga ou desliga a leitura das fotos do cliente
 * (padrão desligado), com o custo e a privacidade explicados por extenso. Atualização otimista no
 * cache, com volta e aviso se o back recusar.
 */
import { useId, useState } from 'react';
import { ImageIcon } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { StatusToast } from '@/components/status-toast';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';

import { useEntenderImagens, useSalvarEntenderImagens } from '../../hooks/use-entender-imagens';
import { estadoDaChave } from '../../lib/entender-imagens';
import { TEXTOS_ENTENDER_IMAGENS as T } from '../../lib/entender-imagens-textos';

/** @param {{ config: import('../../api/entender-imagens.api').EntenderImagens }} props */
function CartaoDaChave({ config }) {
  const id = useId();
  const gravar = useSalvarEntenderImagens();
  const [aviso, setAviso] = useState('');
  const { estado, texto } = estadoDaChave(config);

  function alterar(ligado) {
    setAviso('');

    gravar.mutate(ligado, {
      onSuccess: () => setAviso(T.salvo),
      onError: () => setAviso(T.erroSalvar),
    });
  }

  return (
    <section aria-labelledby={`${id}-titulo`} className="grid gap-3" data-entender-imagens="">
      <div className="grid gap-1">
        <h3
          className="flex items-center gap-2 text-sm font-semibold tracking-tight"
          id={`${id}-titulo`}
        >
          <ImageIcon aria-hidden="true" className="size-4 text-muted-foreground" />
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

        <ul className="grid gap-2 text-sm text-muted-foreground">
          <li>{T.custo(config.limites)}</li>
          <li>{T.privacidade}</li>
          <li>{T.seguranca}</li>
        </ul>
      </Card>

      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </section>
  );
}

/** Lê a chave do tenant (só DONO) e mostra o cartão; erro e carregamento têm estado próprio. */
export function EntenderImagens() {
  const { data, isPending, error } = useEntenderImagens();

  if (error) {
    return <ApiErrorAlert error={error} />;
  }

  if (isPending) {
    return (
      <div aria-busy="true" role="status">
        <span className="sr-only">{T.carregando}</span>
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  }

  // Resposta fora do contrato (back antigo): sem a chave, melhor nada do que uma tela quebrada.
  if (typeof data?.ligado !== 'boolean' || !data.limites) {
    return null;
  }

  return <CartaoDaChave config={data} />;
}
