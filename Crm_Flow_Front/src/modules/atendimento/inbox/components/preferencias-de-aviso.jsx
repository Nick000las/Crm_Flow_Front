/**
 * @file Controles dos avisos do inbox: "Ativar notificações" (a permissão do navegador só é
 * pedida no clique) e o som, desligado por padrão e guardado só neste navegador.
 */
import { useState } from 'react';
import { Bell, BellRing } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { lerPreferencia, salvarPreferencia } from '@/lib/preferencia-local';

import { CHAVE_DO_SOM, PERMISSOES } from '../avisos-constants';
import { permissaoDoNavegador } from '../hooks/use-avisos-do-inbox';
import { TEXTOS_AVISOS as T } from '../lib/avisos-textos';
import { tocarSomDeAviso } from '../lib/som-de-aviso';

export function PreferenciasDeAviso() {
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
      // No celular o estado (sem ação) sai do cabeçalho: sobra a tela para a conversa.
      <p
        className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex"
        data-permissao={permissao}
      >
        <BellRing aria-hidden="true" className="size-4 shrink-0" />
        {texto}
      </p>
    );
  }

  return (
    <div aria-label={T.grupo} className="flex flex-wrap items-center gap-x-4 gap-y-2" role="group">
      {notificacoes}
      <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
        <Switch aria-label={T.som} checked={som} onCheckedChange={alternarSom} size="sm" />
        {T.som}
      </label>
    </div>
  );
}
