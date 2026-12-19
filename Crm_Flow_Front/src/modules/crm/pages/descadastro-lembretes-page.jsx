/**
 * @file Descadastro dos lembretes de tarefa por e-mail (`/lembretes/descadastro?token=`, Negócio
 * M6.2), sem login. O back responde 200 sempre, mesmo com token inválido, e não diz de qual
 * empresa era o lembrete: a tela é sempre a de sucesso, sem nome. Só marca o opt-out de e-mail (o
 * de marketing não muda). O link não expira.
 */
import { useEffect } from 'react';
import { CheckCircle2 } from 'lucide-react';

import { MatizLogo } from '@/components/matiz-brand';
import { Alert } from '@/components/ui/alert';
import { AcaoDoLink } from '@/modules/status/components/acao-do-link';

import { descadastrarLembretes } from '../api/lembretes.api';

/** Moldura neutra: o lembrete sai em nome da empresa, não é a página de status. */
function LayoutDoDescadastro({ children }) {
  useEffect(() => {
    const anterior = document.title;

    document.title = 'Lembretes por e-mail';

    return () => {
      document.title = anterior;
    };
  }, []);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <main className="mx-auto grid max-w-lg gap-6 px-4 py-12" id="conteudo-principal">
        <MatizLogo className="h-6" layout="horizontal" />
        <h1 className="text-lg font-semibold">Lembretes por e-mail</h1>
        {children}
      </main>
    </div>
  );
}

export default function DescadastroLembretesPage() {
  return (
    <AcaoDoLink
      carregando="Cancelando os lembretes…"
      enviar={descadastrarLembretes}
      layout={LayoutDoDescadastro}
      tituloDoErro="Não foi possível cancelar os lembretes"
    >
      {() => (
        <Alert icon={CheckCircle2} variant="success">
          <p className="text-sm">Pronto, você não vai mais receber lembretes por e-mail.</p>
        </Alert>
      )}
    </AcaoDoLink>
  );
}
