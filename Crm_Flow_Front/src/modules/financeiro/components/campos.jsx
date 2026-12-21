/**
 * @file Campos dos formulários do financeiro: rótulo, controle e erro ligados por id, com o erro do
 * cliente ou o `fields` do 400 do back. Dinheiro é texto em reais; datas são `AAAA-MM-DD`.
 */
import { FieldError } from '@/components/field-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { SelectSimples } from '@/modules/crm/components/select-simples';

function Moldura({ id, rotulo, erro, ajuda, children }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{rotulo}</Label>
      {children}
      {ajuda && !erro && <p className="text-xs text-muted-foreground">{ajuda}</p>}
      <FieldError id={`${id}-erro`} message={erro} />
    </div>
  );
}

const descricao = (id, erro) => ({
  'aria-describedby': erro ? `${id}-erro` : undefined,
  'aria-invalid': erro ? true : undefined,
});

/** @param {{ id: string, rotulo: string, erro?: string | null, ajuda?: string, value: string, onChange: (valor: string) => void } & Record<string, unknown>} props */
export function CampoDeTexto({ id, rotulo, erro, ajuda, value, onChange, ...input }) {
  return (
    <Moldura ajuda={ajuda} erro={erro} id={id} rotulo={rotulo}>
      <Input
        id={id}
        onChange={(event) => onChange(event.target.value)}
        value={value}
        {...descricao(id, erro)}
        {...input}
      />
    </Moldura>
  );
}

/** Valor em reais: "129,90". */
export function CampoDeDinheiro(props) {
  return <CampoDeTexto autoComplete="off" inputMode="decimal" placeholder="0,00" {...props} />;
}

/** Data de negócio (`AAAA-MM-DD`). */
export function CampoDeData(props) {
  return <CampoDeTexto max="2100-12-31" min="2000-01-01" type="date" {...props} />;
}

/** @param {{ id: string, rotulo: string, erro?: string | null, ajuda?: string, value: string, onChange: (valor: string) => void } & Record<string, unknown>} props */
export function CampoDeTextoLongo({ id, rotulo, erro, ajuda, value, onChange, ...textarea }) {
  return (
    <Moldura ajuda={ajuda} erro={erro} id={id} rotulo={rotulo}>
      <Textarea
        id={id}
        onChange={(event) => onChange(event.target.value)}
        rows={2}
        value={value}
        {...descricao(id, erro)}
        {...textarea}
      />
    </Moldura>
  );
}

/**
 * @param {{ id: string, rotulo: string, erro?: string | null, ajuda?: string, value: string,
 *   onChange: (valor: string) => void, opcoes: { valor: string, rotulo: string }[], vazio?: string,
 *   disabled?: boolean, placeholder?: string }} props
 */
export function CampoDeSelect({ id, rotulo, erro, ajuda, ...select }) {
  return (
    <Moldura ajuda={ajuda} erro={erro} id={id} rotulo={rotulo}>
      <SelectSimples id={id} {...descricao(id, erro)} {...select} />
    </Moldura>
  );
}
