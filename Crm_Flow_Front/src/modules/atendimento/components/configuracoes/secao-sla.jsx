/**
 * @file Prazo de primeira resposta e reencaminhamento (S3-C04, S3-C05), dentro de "Equipes e
 * filas". Desligado por padrão; só o DONO muda.
 */
import { useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

import { useDefinirSla, useSla } from '../../hooks/use-sla';
import { corpoDoSla } from '../../lib/sla';
import { TEXTOS_SLA as T } from '../../lib/sla-textos';

function Formulario({ config, podeMudar, onSalvo }) {
  const id = useId();
  const gravar = useDefinirSla();
  const [edicao, setEdicao] = useState(null);
  const atual = edicao ?? {
    prazo: config.prazoMinutos ? String(config.prazoMinutos) : '',
    reencaminhar: config.reencaminhar,
    maximo: String(config.maxReencaminhamentos),
  };
  const corpo = corpoDoSla(atual);
  const mudar = (parte) => setEdicao({ ...atual, ...parte });
  const podeReencaminhar = config.roteamentoAtivo && atual.prazo.trim() !== '';

  return (
    <Card className="grid gap-4 p-5" layout="plain">
      <p className="text-sm text-muted-foreground">{T.descricao}</p>
      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-prazo`}>{T.prazoRotulo}</Label>
        <Input
          aria-describedby={corpo ? undefined : `${id}-erro`}
          aria-invalid={corpo ? undefined : true}
          className="w-32"
          disabled={!podeMudar}
          id={`${id}-prazo`}
          inputMode="numeric"
          onChange={(evento) => mudar({ prazo: evento.target.value })}
          placeholder={T.prazoPlaceholder}
          value={atual.prazo}
        />
      </div>
      <div className="flex items-start justify-between gap-4">
        <div className="grid min-w-0 gap-1">
          <Label htmlFor={`${id}-reencaminhar`}>{T.reencaminharRotulo}</Label>
          <p className="text-sm text-muted-foreground" id={`${id}-ajuda`}>
            {config.roteamentoAtivo ? T.reencaminharAjuda : T.precisaDeRoteamento}
          </p>
        </div>
        <Switch
          aria-describedby={`${id}-ajuda`}
          checked={atual.reencaminhar && podeReencaminhar}
          disabled={!podeMudar || !podeReencaminhar}
          id={`${id}-reencaminhar`}
          onCheckedChange={(reencaminhar) => mudar({ reencaminhar })}
        />
      </div>
      {atual.reencaminhar && podeReencaminhar && (
        <div className="grid gap-1.5">
          <Label htmlFor={`${id}-maximo`}>{T.maximoRotulo}</Label>
          <Input
            className="w-32"
            disabled={!podeMudar}
            id={`${id}-maximo`}
            inputMode="numeric"
            onChange={(evento) => mudar({ maximo: evento.target.value })}
            value={atual.maximo}
          />
        </div>
      )}
      <FieldError id={`${id}-erro`} message={corpo ? null : T.invalido} />
      <ApiErrorAlert error={gravar.error} title={T.erroSalvar} />
      {podeMudar && (
        <Button
          className="justify-self-start"
          disabled={!edicao || !corpo || gravar.isPending}
          loading={gravar.isPending}
          loadingText={T.salvando}
          onClick={() =>
            gravar.mutate(
              // Com o roteamento desligado, o back recusa reencaminhar.
              { ...corpo, reencaminhar: corpo.reencaminhar && config.roteamentoAtivo },
              {
                onSuccess: () => {
                  setEdicao(null);
                  onSalvo();
                },
              },
            )
          }
          size="sm"
          type="button"
        >
          {T.salvar}
        </Button>
      )}
    </Card>
  );
}

/** @param {{ podeMudar: boolean, roteamentoAtivo: boolean, onSalvo: () => void }} props */
export function SecaoSla({ podeMudar, roteamentoAtivo, onSalvo }) {
  const id = useId();
  const { data, error } = useSla();

  return (
    <section aria-labelledby={id} className="grid gap-3">
      <h3 className="text-sm font-semibold tracking-tight" id={id}>
        {T.titulo}
      </h3>
      <ApiErrorAlert error={error} title={T.erroCarregar} />
      {data && (
        <Formulario config={{ ...data, roteamentoAtivo }} onSalvo={onSalvo} podeMudar={podeMudar} />
      )}
    </section>
  );
}
