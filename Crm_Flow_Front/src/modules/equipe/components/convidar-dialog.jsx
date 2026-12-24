/**
 * @file Convida de 1 a 20 pessoas para a equipe (U1) e mostra o resultado de cada e-mail: a API
 * responde 200 mesmo com recusas.
 */
import { useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ErroAoSalvar } from '@/modules/assinaturas/components/erro-ao-salvar';
import { erroPorCampo } from '@/modules/assinaturas/lib/assinaturas';
import { focarPrimeiroErro } from '@/modules/assinaturas/lib/foco';
import { SelectSimples } from '@/modules/crm/components/select-simples';

import { convidar } from '../api/equipe.api';
import { useAcaoDaEquipe } from '../hooks/use-equipe';
import {
  CONVITES_MAX,
  lerConvites,
  linhaEmBranco,
  NOME_MAX,
  OPCOES_DE_PAPEL,
  resumoDosResultados,
} from '../lib/equipe';
import { ResultadoDosConvites } from './resultado-dos-convites';

function Linha({ linha, numero, id, focar, erroDoEmail, erroDoNome, travado, onMudar, onRemover }) {
  return (
    <div
      aria-label={`Pessoa ${numero}`}
      className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-[1fr_1fr_9rem_auto]"
      role="group"
    >
      <div className="grid content-start gap-1.5">
        <Label htmlFor={`${id}-email`}>E-mail</Label>
        <Input
          aria-describedby={erroDoEmail ? `${id}-email-erro` : undefined}
          aria-invalid={Boolean(erroDoEmail)}
          autoComplete="off"
          autoFocus={focar}
          disabled={travado}
          id={`${id}-email`}
          maxLength={254}
          onChange={(event) => onMudar({ email: event.target.value })}
          type="email"
          value={linha.email}
        />
        <FieldError id={`${id}-email-erro`} message={erroDoEmail} />
      </div>
      <div className="grid content-start gap-1.5">
        <Label htmlFor={`${id}-nome`}>Nome (opcional)</Label>
        <Input
          aria-describedby={erroDoNome ? `${id}-nome-erro` : undefined}
          aria-invalid={Boolean(erroDoNome)}
          autoComplete="off"
          disabled={travado}
          id={`${id}-nome`}
          maxLength={NOME_MAX}
          onChange={(event) => onMudar({ nome: event.target.value })}
          value={linha.nome}
        />
        <FieldError id={`${id}-nome-erro`} message={erroDoNome} />
      </div>
      <div className="grid content-start gap-1.5">
        <Label htmlFor={`${id}-papel`}>Papel</Label>
        <SelectSimples
          disabled={travado}
          id={`${id}-papel`}
          onChange={(role) => onMudar({ role })}
          opcoes={OPCOES_DE_PAPEL}
          value={linha.role}
        />
      </div>
      {onRemover && (
        <Button
          aria-label={`Remover a pessoa ${numero}`}
          className="self-start sm:mt-5"
          disabled={travado}
          onClick={onRemover}
          size="icon"
          type="button"
          variant="ghost"
        >
          <Trash2 aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}

/** Monte ao abrir. @param {{ onClose: () => void }} props */
export function ConvidarDialog({ onClose }) {
  const form = useRef(null);
  const proximaChave = useRef(1);
  const [linhas, setLinhas] = useState(() => [{ chave: 0, ...linhaEmBranco() }]);
  const [erros, setErros] = useState({});
  const envio = useAcaoDaEquipe(convidar);
  const erro = erroPorCampo(erros, envio.error);
  const resultados = envio.data?.resultados;

  function mudarLinhas(mudar) {
    setLinhas(mudar);
    // As chaves dos erros são a posição da linha: mudou a lista, não valem mais.
    setErros({});
    envio.reset();
  }

  function adicionar() {
    const chave = proximaChave.current;

    proximaChave.current += 1;
    mudarLinhas((atuais) => [...atuais, { chave, ...linhaEmBranco() }]);
  }

  function enviar(event) {
    event.preventDefault();

    if (envio.isPending) {
      return;
    }

    const lido = lerConvites(linhas);

    if (lido.erros) {
      setErros(lido.erros);
      focarPrimeiroErro(form);

      return;
    }

    envio.mutate(lido.corpo, { onError: () => focarPrimeiroErro(form) });
  }

  return (
    <Dialog onOpenChange={(aberto) => !aberto && !envio.isPending && onClose()} open>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{resultados ? resumoDosResultados(resultados) : 'Convidar'}</DialogTitle>
          <DialogDescription>
            {resultados
              ? 'Cada convidado recebe um link por e-mail para criar a senha. O link vale 7 dias.'
              : `Até ${CONVITES_MAX} pessoas por vez. Sem o nome, usamos o começo do e-mail.`}
          </DialogDescription>
        </DialogHeader>
        {resultados ? (
          <>
            <ResultadoDosConvites resultados={resultados} />
            <DialogFooter>
              <Button
                onClick={() => mudarLinhas([{ chave: 0, ...linhaEmBranco() }])}
                type="button"
                variant="outline"
              >
                Convidar mais
              </Button>
              <Button onClick={onClose} type="button">
                Concluir
              </Button>
            </DialogFooter>
          </>
        ) : (
          <Form className="grid gap-4" noValidate onSubmit={enviar} ref={form}>
            {linhas.map((linha, indice) => (
              <Linha
                erroDoEmail={erro(`convites.${indice}.email`)}
                erroDoNome={erro(`convites.${indice}.nome`)}
                // Só a linha acrescentada; a primeira recebe o foco do diálogo.
                focar={linha.chave > 0}
                id={`convite-${linha.chave}`}
                key={linha.chave}
                linha={linha}
                numero={indice + 1}
                onMudar={(mudanca) =>
                  mudarLinhas((atuais) =>
                    atuais.map((atual) =>
                      atual.chave === linha.chave ? { ...atual, ...mudanca } : atual,
                    ),
                  )
                }
                onRemover={
                  linhas.length > 1
                    ? () =>
                        mudarLinhas((atuais) =>
                          atuais.filter((atual) => atual.chave !== linha.chave),
                        )
                    : null
                }
                travado={envio.isPending}
              />
            ))}
            {linhas.length < CONVITES_MAX && (
              <Button
                className="justify-self-start"
                disabled={envio.isPending}
                onClick={adicionar}
                size="sm"
                type="button"
                variant="outline"
              >
                <Plus aria-hidden="true" />
                Adicionar pessoa
              </Button>
            )}
            <ErroAoSalvar
              campos={linhas.flatMap((_, i) => [`convites.${i}.email`, `convites.${i}.nome`])}
              error={envio.error}
              title="Não foi possível convidar"
            />
            <DialogFooter>
              <Button disabled={envio.isPending} onClick={onClose} type="button" variant="outline">
                Voltar
              </Button>
              <Button loading={envio.isPending} loadingText="Convidando…" type="submit">
                {linhas.length === 1 ? 'Enviar convite' : `Enviar ${linhas.length} convites`}
              </Button>
            </DialogFooter>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
