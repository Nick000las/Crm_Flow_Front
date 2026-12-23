/**
 * @file Criar ou editar a exceção de regra (AG-06) de um recurso (S3-A01): a regra do recurso
 * substitui a da empresa inteira, só para ele.
 */
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { SelectSimples } from '@/modules/crm/components/select-simples';

import { useDefinirRegraDoRecurso } from '../../hooks/use-cadastro';
import { opcoesDeRecursos } from '../../lib/cadastro';
import { TEXTOS_CADASTRO } from '../../lib/cadastro-textos';
import { FormDaRegra } from './form-da-regra';

const R = TEXTOS_CADASTRO.regras;
const X = R.exececao;

/**
 * @param {{ regraInicial: object, recursoFixo: object | null, recursosLivres: object[],
 *   onConcluido: (aviso: string) => void }} props
 */
function Corpo({ regraInicial, recursoFixo, recursosLivres, onConcluido }) {
  const definir = useDefinirRegraDoRecurso();
  const [recursoId, setRecursoId] = useState(recursoFixo?.id ?? '');
  const [faltouRecurso, setFaltouRecurso] = useState(false);

  async function salvar(regra) {
    if (!recursoId) {
      setFaltouRecurso(true);

      return;
    }

    try {
      await definir.mutateAsync({ recursoId, regra });
      onConcluido(R.sucessoExcecao);
    } catch {
      // O alerta do formulário mostra o motivo.
    }
  }

  return (
    <div className="grid gap-4">
      {!recursoFixo && (
        <div className="grid gap-1.5">
          <Label htmlFor="excecao-recurso">{R.escolherRecurso}</Label>
          <SelectSimples
            aria-invalid={faltouRecurso && !recursoId ? true : undefined}
            id="excecao-recurso"
            onChange={(valor) => {
              setRecursoId(valor);
              setFaltouRecurso(false);
            }}
            opcoes={opcoesDeRecursos(recursosLivres)}
            value={recursoId}
          />
          {faltouRecurso && !recursoId && (
            <p className="flow-aparece text-xs text-destructive" role="alert">
              {R.faltouRecurso}
            </p>
          )}
        </div>
      )}
      <FormDaRegra
        erro={definir.error}
        onSalvar={salvar}
        pendente={definir.isPending}
        podeEditar
        prefixo="excecao"
        regra={regraInicial}
        rodape={
          <DialogClose
            render={<Button disabled={definir.isPending} type="button" variant="outline" />}
          >
            {TEXTOS_CADASTRO.cancelar}
          </DialogClose>
        }
        rotuloSalvar={X.criar}
      />
    </div>
  );
}

/**
 * @param {{
 *   aberto: boolean,
 *   recursoFixo: object | null,
 *   recursosLivres: object[],
 *   regraInicial: object,
 *   onAbertoChange: (aberto: boolean) => void,
 *   onConcluido: (aviso: string) => void,
 * }} props  `recursoFixo` = editar a exceção desse recurso; nulo = nova exceção
 */
export function ExcecaoDialog({
  aberto,
  recursoFixo,
  recursosLivres,
  regraInicial,
  onAbertoChange,
  onConcluido,
}) {
  return (
    <Dialog onOpenChange={onAbertoChange} open={aberto}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{recursoFixo ? X.tituloEditar(recursoFixo.nome) : X.tituloNova}</DialogTitle>
          <DialogDescription>{X.descricao}</DialogDescription>
        </DialogHeader>
        {aberto && (
          <Corpo
            key={recursoFixo?.id ?? 'nova'}
            onConcluido={(aviso) => {
              onAbertoChange(false);
              onConcluido(aviso);
            }}
            recursoFixo={recursoFixo}
            recursosLivres={recursosLivres}
            regraInicial={regraInicial}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
