/**
 * pages/RegisterPage.tsx
 * Cadastro de novos CLIENTES. Não existe fluxo de cadastro de
 * administrador na interface — contas admin são provisionadas
 * previamente no backend (ver services/authService.ts).
 */
import { useState, FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import styled from 'styled-components';
import { AuthLayout } from '../components/AuthLayout';
import { FormField } from '../components/FormField';
import { AuthButton } from '../components/AuthButton';
import { AlertMessage } from '../components/AlertMessage';
import { useAuth } from '../contexts/AuthContext';
import { ROUTES } from '../routes/routePaths';

interface FormState {
  nome: string;
  email: string;
  password: string;
  confirmPassword: string;
}

type FormErrors = Partial<Record<keyof FormState, string>>;

const initialState: FormState = {
  nome: '',
  email: '',
  password: '',
  confirmPassword: '',
};

const FooterLink = styled.p`
  text-align: center;
  font-size: 13px;
  margin-top: 20px;
  color: ${({ theme }) => theme.colors.muted};

  a {
    color: ${({ theme }) => theme.colors.pinkDeep};
    font-weight: 700;
    text-decoration: none;
  }

  a:hover {
    text-decoration: underline;
  }
`;

function validate(values: FormState): FormErrors {
  const errors: FormErrors = {};

  if (!values.nome.trim()) {
    errors.nome = 'Informe seu nome completo.';
  }

  if (!values.email.trim()) {
    errors.email = 'Informe seu e-mail.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = 'E-mail inválido.';
  }

  if (!values.password) {
    errors.password = 'Crie uma senha.';
  } else if (values.password.length < 6) {
    errors.password = 'A senha deve ter no mínimo 6 caracteres.';
  }

  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'As senhas não coincidem.';
  }

  return errors;
}

function mapAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'Este e-mail já está cadastrado.';
    case 'auth/weak-password':
      return 'A senha é muito fraca. Use ao menos 6 caracteres.';
    case 'auth/invalid-email':
      return 'E-mail inválido.';
    case 'auth/network-request-failed':
      return 'Falha de conexão. Verifique sua internet.';
    default:
      return 'Não foi possível criar a conta. Tente novamente.';
  }
}

export function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [values, setValues] = useState<FormState>(initialState);
  const [errors, setErrors] = useState<FormErrors>({});
  const [firebaseError, setFirebaseError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  function updateField<K extends keyof FormState>(field: K, value: FormState[K]) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFirebaseError(null);

    const validationErrors = validate(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setIsLoading(true);
    try {
      await register(values.nome.trim(), values.email.trim(), values.password);
      // Cliente recém-cadastrado já entra direto no cardápio.
      navigate(ROUTES.client, { replace: true });
    } catch (error) {
      setFirebaseError(mapAuthError(error));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Criar conta de cliente"
      subtitle="Cadastre-se para reservar doces na DC Doces. Você começa com limite de R$ 100,00."
    >
      {firebaseError && <AlertMessage>{firebaseError}</AlertMessage>}

      <form onSubmit={handleSubmit} noValidate>
        <FormField
          label="Nome completo"
          autoComplete="name"
          value={values.nome}
          onChange={(event) => updateField('nome', event.target.value)}
          error={errors.nome}
        />

        <FormField
          label="E-mail"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={(event) => updateField('email', event.target.value)}
          error={errors.email}
        />

        <FormField
          label="Senha"
          type="password"
          placeholder="••••••••"
          autoComplete="new-password"
          value={values.password}
          onChange={(event) => updateField('password', event.target.value)}
          error={errors.password}
        />

        <FormField
          label="Confirmar senha"
          type="password"
          placeholder="••••••••"
          autoComplete="new-password"
          value={values.confirmPassword}
          onChange={(event) => updateField('confirmPassword', event.target.value)}
          error={errors.confirmPassword}
        />

        <AuthButton type="submit" isLoading={isLoading}>
          Criar conta
        </AuthButton>
      </form>

      <FooterLink>
        Já tem uma conta? <Link to={ROUTES.login}>Entrar</Link>
      </FooterLink>
    </AuthLayout>
  );
}
