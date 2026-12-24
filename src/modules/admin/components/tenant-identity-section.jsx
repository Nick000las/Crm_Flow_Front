/**
 * @file Descarta as chaves que o formulário deixou em branco.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { Presenca } from '@/components/motion/presenca';
import { Surge } from '@/components/motion/surge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { getFieldError, isAbortError, toApiError } from '@/services/api';

const SUBMIT_ERROR_ID = 'tenant-identity-error';
const REGIOES = Object.freeze({ 'sa-east-1': 'Brasil (São Paulo)' });
const FUSOS_DO_BRASIL = Object.freeze({
  'America/Sao_Paulo': 'Brasília (São Paulo)',
  'America/Manaus': 'Amazonas (Manaus)',
  'America/Cuiaba': 'Mato Grosso (Cuiabá)',
  'America/Rio_Branco': 'Acre (Rio Branco)',
  'America/Noronha': 'Fernando de Noronha',
});

/** Fusos IANA do navegador; o backend valida e normaliza o fuso. */
const FUSOS_IANA =
  typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];

/**
 * `PUT /admin/tenants/:id` — todos os campos são opcionais no backend, então o
 * formulário manda só o que foi preenchido.
 *
 * `temaJson` fica de fora: o tema por tenant está declarado como etapa futura
 * em .agents/references/design-context.md, e um textarea de JSON cru aqui seria uma porta de entrada para
 * dado inválido antes de a feature existir.
 */
export function TenantIdentitySection({ tenant, adminApi, onSaved }) {
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [salvo, setSalvo] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const retencao = String(formData.get('retencaoConversaMeses') ?? '').trim();

    setSubmitError(null);
    setSalvo(false);
    setIsSubmitting(true);

    // Campo vazio é omitido do corpo, não enviado como `null`: no backend todos
    // são opcionais, e mandar `null` num schema que só aceita ausência faria
    // toda edição de nome falhar em tenant sem domínio próprio. O efeito
    // colateral é que esvaziar um campo aqui não o apaga — limpar um valor já
    // gravado é gesto que ainda não tem rota própria.
    const payload = somenteCamposPreenchidos({
      nome: String(formData.get('nome') ?? '').trim(),
      dominioCustomizado: String(formData.get('dominioCustomizado') ?? '').trim(),
      dataRegion: String(formData.get('dataRegion') ?? '').trim(),
      retencaoConversaMeses: retencao === '' ? '' : Number(retencao),
      fusoHorario: String(formData.get('fusoHorario') ?? '').trim(),
    });

    try {
      await adminApi.put(`/admin/tenants/${tenant.id}`, payload);

      await onSaved();
      setSalvo(true);
    } catch (error) {
      if (!isAbortError(error)) {
        setSubmitError(toApiError(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  function limpar() {
    setSubmitError(null);
    setSalvo(false);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Identidade</CardTitle>
        <CardDescription>Nome, endereço e dados desta empresa.</CardDescription>
      </CardHeader>

      <CardContent>
        <Form className="grid gap-4" noValidate onSubmit={handleSubmit}>
          <Campo
            defaultValue={tenant.nome ?? ''}
            disabled={isSubmitting}
            erro={getFieldError(submitError, 'nome')}
            id="tenant-edit-nome"
            label="Nome da empresa"
            name="nome"
            onChange={limpar}
          />

          <Campo
            defaultValue={tenant.dominioCustomizado ?? ''}
            disabled={isSubmitting}
            erro={getFieldError(submitError, 'dominioCustomizado')}
            id="tenant-edit-dominio"
            label="Domínio próprio"
            name="dominioCustomizado"
            onChange={limpar}
            placeholder="app.acme.com"
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <CampoDeLista
              defaultValue={tenant.dataRegion ?? ''}
              disabled={isSubmitting}
              erro={getFieldError(submitError, 'dataRegion')}
              id="tenant-edit-region"
              label="Região dos dados"
              name="dataRegion"
              onChange={limpar}
            >
              <Opcoes atual={tenant.dataRegion} opcoes={REGIOES} />
            </CampoDeLista>

            <Campo
              defaultValue={tenant.retencaoConversaMeses ?? ''}
              disabled={isSubmitting}
              erro={getFieldError(submitError, 'retencaoConversaMeses')}
              id="tenant-edit-retencao"
              label="Retenção de conversas (meses)"
              ajuda="Prazo sugerido para quem ainda não configurou a limpeza de conversas. Com a limpeza ligada, o texto antigo é anonimizado e não dá para recuperar."
              min="1"
              name="retencaoConversaMeses"
              onChange={limpar}
              placeholder="12"
              type="number"
            />
          </div>

          {/* A key mostra o fuso canônico devolvido pelo backend após salvar. */}
          <CampoDeLista
            defaultValue={tenant.fusoHorario ?? ''}
            key={tenant.fusoHorario ?? ''}
            disabled={isSubmitting}
            erro={getFieldError(submitError, 'fusoHorario')}
            id="tenant-edit-fuso"
            label="Fuso horário"
            name="fusoHorario"
            onChange={limpar}
          >
            <Opcoes atual={tenant.fusoHorario} opcoes={FUSOS_DO_BRASIL} />
            <optgroup label="Outros fusos">
              {FUSOS_IANA.filter(
                (fuso) => !FUSOS_DO_BRASIL[fuso] && fuso !== tenant.fusoHorario,
              ).map((fuso) => (
                <option key={fuso} value={fuso}>
                  {fuso.replaceAll('_', ' ')}
                </option>
              ))}
            </optgroup>
          </CampoDeLista>

          <Surge gap={4} visivel={Boolean(submitError)}>
            <ApiErrorAlert error={submitError} id={SUBMIT_ERROR_ID} />
          </Surge>

          <div className="flex items-center gap-3">
            <Button type="submit" disabled={isSubmitting} loading={isSubmitting}>
              {isSubmitting ? 'Salvando...' : 'Salvar alterações'}
            </Button>
            <Presenca
              as="p"
              className="text-sm text-muted-foreground"
              deslocar={false}
              role="status"
              visivel={salvo}
            >
              Alterações salvas.
            </Presenca>
          </div>
        </Form>
      </CardContent>
    </Card>
  );
}

/** Descarta as chaves que o formulário deixou em branco. */
function somenteCamposPreenchidos(valores) {
  return Object.fromEntries(Object.entries(valores).filter(([, valor]) => valor !== ''));
}

/** As opções conhecidas; um valor gravado fora delas continua na lista. */
function Opcoes({ atual, opcoes }) {
  return (
    <>
      {!atual && <option value="">Não definido</option>}
      {atual && !opcoes[atual] && <option value={atual}>{atual}</option>}
      {Object.entries(opcoes).map(([valor, rotulo]) => (
        <option key={valor} value={valor}>
          {rotulo}
        </option>
      ))}
    </>
  );
}

function CampoDeLista({ erro, id, label, children, ...props }) {
  const erroId = `${id}-error`;

  return (
    <div className="relative flex min-w-0 flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <NativeSelect
        aria-describedby={erro ? erroId : undefined}
        aria-invalid={Boolean(erro)}
        // Na coluna flex, o `flex-1` do select o esticaria e tiraria a seta do lugar.
        wrapperClassName="flex-none"
        size="lg"
        id={id}
        {...props}
      >
        {children}
      </NativeSelect>
      <Surge gap={2} visivel={Boolean(erro)}>
        <FieldError id={erroId} message={erro} />
      </Surge>
    </div>
  );
}

function Campo({ ajuda, erro, id, label, className, ...props }) {
  const erroId = `${id}-error`;

  return (
    <div className="relative flex min-w-0 flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        aria-describedby={erro ? erroId : ajuda ? `${id}-ajuda` : undefined}
        aria-invalid={Boolean(erro)}
        size="lg"
        className={className}
        id={id}
        {...props}
      />
      {ajuda && (
        <p className="text-xs text-muted-foreground" id={`${id}-ajuda`}>
          {ajuda}
        </p>
      )}
      <Surge gap={2} visivel={Boolean(erro)}>
        <FieldError id={erroId} message={erro} />
      </Surge>
    </div>
  );
}
