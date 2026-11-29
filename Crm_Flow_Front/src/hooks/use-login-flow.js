/**
 * @file Orquestração do login, compartilhada pelo login do tenant e pelo da área master.
 */
import { useState } from 'react';

import { useBloqueioDeTentativas } from '@/hooks/use-bloqueio-de-tentativas';
import { comMensagemDoLimite } from '@/lib/botao-de-envio';
import { focusFirstInvalidField, validateEmail } from '@/lib/form-validation';
import api, { getFieldError, isAbortError, toApiError } from '@/services/api';

/**
 * Os valores são os mesmos que o backend devolve em `nextStep` — comparar
 * direto com a resposta é o que mantém a máquina alinhada com a API.
 */
export const LOGIN_STEP = {
  EMAIL: 'email',
  VERIFICATION_CODE: 'verificationCode',
  PASSWORD: 'password',
  MFA_CODE: 'mfaCode',
  CREATE_PASSWORD: 'createPassword',
  SUCCESS: 'success',
  RECOVERY: 'recovery',
};

/**
 * Orquestração do login, compartilhada pelo login do tenant e pelo da área
 * master. Os dois consomem os mesmos endpoints de `/auth/*`, então duplicar a
 * máquina de passos faria os fluxos divergirem assim que o backend mudasse.
 *
 * O que fica de fora de propósito: títulos, descrições e o JSX do Card. É onde
 * as duas telas legitimamente diferem, e é o que cada página continua dona.
 *
 * @param {(resposta: unknown, options: { mfaVerified: boolean }) => Promise<unknown>}
 *   onAuthenticated recebe a resposta final (a que traz os tokens). O tenant
 *   injeta o `login` do `useAuth`; o admin, o do `useAdminAuth`. Se lançar — é
 *   o que acontece quando a conta não tem o papel exigido — o erro sobe para o
 *   `catch` de quem chamou e aparece no alerta daquele passo.
 */
export function useLoginFlow(onAuthenticated) {
  const [step, setStep] = useState(LOGIN_STEP.EMAIL);
  const [email, setEmail] = useState('');
  const [submitError, setSubmitError] = useState(null);
  const [clientEmailError, setClientEmailError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Por IP no back: vive aqui (não no JSX do passo) e sobrevive ao restartLogin.
  const bloqueio = useBloqueioDeTentativas({ onLiberado: () => setSubmitError(null) });
  const { bloquearSePreciso } = bloqueio;
  const emailError = clientEmailError || (submitError ? getFieldError(submitError, 'email') : null);

  async function handleLoginResponse(
    response,
    submittedEmail = email,
    { mfaVerified = false } = {},
  ) {
    const nextStep = response?.nextStep;

    if (
      nextStep === LOGIN_STEP.PASSWORD ||
      nextStep === LOGIN_STEP.MFA_CODE ||
      nextStep === LOGIN_STEP.VERIFICATION_CODE ||
      nextStep === LOGIN_STEP.CREATE_PASSWORD
    ) {
      setEmail(submittedEmail);
      setStep(nextStep);

      return;
    }

    if (nextStep) {
      throw new Error(`Etapa de autenticação desconhecida: ${nextStep}`);
    }

    await onAuthenticated(response, { mfaVerified });
    setStep(LOGIN_STEP.SUCCESS);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (bloqueio.bloqueado) {
      return;
    }

    const form = event.currentTarget;
    const formData = new FormData(form);
    const submittedEmail = String(formData.get('email') ?? '').trim();
    const validationError = validateEmail(submittedEmail);

    if (validationError) {
      setClientEmailError(validationError);
      focusFirstInvalidField(form, ['email']);

      return;
    }

    setClientEmailError(null);
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const response = await api.post('/auth/login', {
        email: submittedEmail,
      });

      await handleLoginResponse(response, submittedEmail);
    } catch (error) {
      if (!isAbortError(error)) {
        const apiError = toApiError(error);

        setSubmitError(bloquearSePreciso(error) ? comMensagemDoLimite(apiError) : apiError);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  function clearErrors() {
    setClientEmailError(null);
    setSubmitError(null);
  }

  function restartLogin() {
    setStep(LOGIN_STEP.EMAIL);
    setEmail('');
    clearErrors();
  }

  return {
    step,
    email,
    setEmail,
    submitError,
    setSubmitError: (value) => {
      if (!value) {
        setClientEmailError(null);
      }

      setSubmitError(value);
    },
    isSubmitting,
    emailError,
    bloqueado: bloqueio.bloqueado,
    restantes: bloqueio.restantes,
    handleLoginResponse,
    handleSubmit,
    restartLogin,
    startRecovery: () => {
      clearErrors();
      setStep(LOGIN_STEP.RECOVERY);
    },
  };
}
