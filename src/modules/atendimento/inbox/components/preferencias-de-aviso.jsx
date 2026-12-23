/**
 * @file Sino "Avisos" do inbox: "Ativar notificações" (a permissão do navegador só é pedida no
 * clique), o som (desligado por padrão, guardado só neste navegador) e o que a página puser junto.
 */
import { useState } from 'react';
import { Bell, BellRing } from 'lucide-react';

import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Button, buttonVariants } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Switch } from '@/components/ui/switch';
import { lerPreferencia, salvarPreferencia } from '@/lib/preferencia-local';

import { CHAVE_DO_SOM, PERMISSOES } from '../avisos-constants';
import { permissaoDoNavegador } from '../hooks/use-avisos-do-inbox';
import { TEXTOS_AVISOS as T } from '../lib/avisos-textos';
import { tocarSomDeAviso } from '../lib/som-de-aviso';

/** @param {{ children?: import('react').ReactNode }} props */
export function PreferenciasDeAviso({ children = null }) {
  const [permissao, setPermissao] = useState(permissaoDoNavegador);
  const [som, setSom] = useState(() => lerPreferencia(CHAVE_DO_SOM) === true);

  async function ativar() {
    try {
      setPermissao(await Notification.requestPermission());
    } catch {
      setPermissao(permissaoDoNavegador());
    }
  }

  function alternarSom(ligado) {
    setSom(ligado);
    salvarPreferencia(CHAVE_DO_SOM, ligado);

    // O clique também libera o áudio do navegador; o toque confirma o que a pessoa vai ouvir.
    if (ligado) {
      tocarSomDeAviso();
    }
  }

  let notificacoes;

  if (permissao === PERMISSOES.PADRAO) {
    notificacoes = (
      <Button onClick={() => void ativar()} size="sm" type="button" variant="outline">
        <Bell aria-hidden="true" className="size-4" />
        {T.ativar}
      </Button>
    );
  } else {
    const texto = {
      [PERMISSOES.CONCEDIDA]: T.ativas,
      [PERMISSOES.NEGADA]: T.bloqueadas,
      [PERMISSOES.INDISPONIVEL]: T.indisponiveis,
    }[permissao];

    notificacoes = (
      <p className="flex items-center gap-1.5 text-muted-foreground" data-permissao={permissao}>
        <BellRing aria-hidden="true" className="size-4 shrink-0" />
        {texto}
      </p>
    );
  }

  return (
    <Popover>
      <PopoverTrigger
        className={buttonVariants({ variant: 'outline', size: 'sm' })}
        data-tour="atendimento-inbox-avisos"
      >
        <Bell aria-hidden="true" data-icon="inline-start" />
        {T.avisos}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 max-w-[calc(100vw-1.5rem)]">
        <div aria-label={T.grupo} className="grid justify-items-start gap-3 text-xs" role="group">
          <TrocaDeConteudo chave={permissao}>{notificacoes}</TrocaDeConteudo>
          <label className="flex cursor-pointer items-center gap-2 text-foreground">
            <Switch aria-label={T.som} checked={som} onCheckedChange={alternarSom} size="sm" />
            {T.som}
          </label>
          {children}
        </div>
      </PopoverContent>
    </Popover>
  );
}
