# Exemplo canônico: Modal com formulário validado

Template de `Dialog` com `Form noValidate`, validação inline (`FieldError`), foco no primeiro erro
(`focusFirstInvalidField`), bloqueio de fechamento durante envio e erro de API (`ApiErrorAlert`).

```jsx
/**
 * @file Modal para criação de registro com validação acessível e preservação de rascunho.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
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
import { focusFirstInvalidField, validateRequired } from '@/lib/form-validation';

export function ExemploDialog({ open, onOpenChange, onSubmit, isPending, apiError }) {
  const [nome, setNome] = useState('');
  const [erros, setErros] = useState({});

  function handleOpenChange(nextOpen) {
    if (isPending) {
      return;
    }

    onOpenChange(nextOpen);
  }

  function handleSubmit(event) {
    event.preventDefault();

    const nextErros = {};
    const erroNome = validateRequired(nome, 'Nome');

    if (erroNome) {
      nextErros.nome = erroNome;
    }

    if (Object.keys(nextErros).length > 0) {
      setErros(nextErros);
      focusFirstInvalidField(event.currentTarget, Object.keys(nextErros));

      return;
    }

    setErros({});
    onSubmit({ nome: nome.trim() });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Novo registro</DialogTitle>
          <DialogDescription>Preencha os dados obrigatórios abaixo.</DialogDescription>
        </DialogHeader>

        <Form noValidate className="grid gap-4" onSubmit={handleSubmit}>
          <div className="grid gap-1.5">
            <Label htmlFor="exemplo-nome">Nome</Label>
            <Input
              id="exemplo-nome"
              name="nome"
              value={nome}
              disabled={isPending}
              aria-invalid={Boolean(erros.nome)}
              aria-describedby={erros.nome ? 'exemplo-nome-erro' : undefined}
              onChange={(event) => {
                setNome(event.target.value);
                setErros((prev) => ({ ...prev, nome: undefined }));
              }}
            />
            <FieldError id="exemplo-nome-erro" message={erros.nome} />
          </div>

          <ApiErrorAlert error={apiError} id="exemplo-dialog-erro" />

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => handleOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" loading={isPending} loadingText="Salvando…">
              Salvar
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
```
