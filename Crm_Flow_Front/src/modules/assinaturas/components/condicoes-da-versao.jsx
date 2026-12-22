/**
 * @file As condições de uma versão de plano ou add-on, em lista de rótulo e valor.
 */
import { descreverCondicoes } from '../lib/catalogo';

/** @param {{ tipo: string, versao: any, modulos: { key: string, name: string }[] }} props */
export function CondicoesDaVersao({ tipo, versao, modulos }) {
  return (
    <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
      {descreverCondicoes(tipo, versao, modulos).map(({ rotulo, texto }) => (
        <div className="min-w-0" key={rotulo}>
          <dt className="text-xs text-muted-foreground">{rotulo}</dt>
          <dd className="break-words">{texto}</dd>
        </div>
      ))}
    </dl>
  );
}
