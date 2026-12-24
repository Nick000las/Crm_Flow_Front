/**
 * @file Erro sem campo no dialog. `outros` aparecem em texto: `CAMPOS_OBRIGATORIOS` pode pedir
 * um dado do lead, e o alerta geral só diz "preencha os campos".
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
import { Surge } from '@/components/motion/surge';

import { ListaDeErros } from '../lista-de-erros';

/**
 * Erro sem campo no dialog. `outros` aparecem em texto: `CAMPOS_OBRIGATORIOS`
 * pode pedir um dado do lead, e o alerta geral só diz "preencha os campos".
 *
 * @param {{ erro: unknown, id: string, titulo: string, outros: string[], mostrar: boolean }} props
 */
export function ErrosDoDialog({ erro, id, titulo, outros, mostrar }) {
  return (
    <Surge visivel={mostrar}>
      <div className="grid gap-2">
        <ApiErrorAlert error={erro} id={id} title={titulo} />
        <ListaDeErros mensagens={outros} />
      </div>
    </Surge>
  );
}
