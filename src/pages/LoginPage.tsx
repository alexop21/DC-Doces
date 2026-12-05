/**
 * pages/LoginPage.tsx
 * Tela de login única para Cliente e Administrador.
 *
 * Não há seletor manual de "tipo de perfil" na interface — o redireci-
 * onamento pós-login depende do `role` resolvido no Firestore dentro
 * de services/authService.ts. Isso evita que um cliente se autodeclare
 * administrador simplesmente marcando uma opção na tela.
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

interface FormErrors {
  email?: string;
  password?: string;
}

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

function validate(email: string, password: string): FormErrors {
  const errors: FormErrors = {};

  if (!email.trim()) {
    errors.email = 'Informe seu e-mail.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'E-mail inválido.';
  }

  if (!password) {
    errors.password = 'Informe sua senha.';
  }

  return errors;
}

/**
 * Traduz os códigos de erro do Firebase Auth em mensagens amigáveis
 * (nunca expõe o código técnico diretamente ao usuário).
 */
function mapAuthError(error: unknown): string {
  const code = (error as { code?: string; message?: string })?.code ?? '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-mail ou senha incorretos.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas. Aguarde um instante e tente novamente.';
    case 'auth/network-request-failed':
      return 'Falha de conexão. Verifique sua internet.';
    default:
      if (error instanceof Error && error.message === 'profile-not-found') {
        return 'Não encontramos um perfil vinculado a esta conta.';
      }
      return 'Não foi possível entrar. Tente novamente.';
  }
}

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  // Estado do formulário
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Estado de validação e feedback
  const [errors, setErrors] = useState<FormErrors>({});
  const [firebaseError, setFirebaseError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFirebaseError(null);

    const validationErrors = validate(email, password);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setIsLoading(true);
    try {
      const loggedUser = await login(email, password);

      // Redirecionamento condicional por perfil:
      // Cliente -> Cardápio | Admin -> Dashboard do Admin
      if (loggedUser.role === 'admin') {
        navigate(ROUTES.admin, { replace: true });
      } else {
        navigate(ROUTES.client, { replace: true });
      }
    } catch (error) {
      setFirebaseError(mapAuthError(error));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Entrar na sua conta"
      subtitle="Acesse para reservar seus doces e acompanhar seus pedidos. Administradores também entram por aqui."
    >
      {firebaseError && <AlertMessage>{firebaseError}</AlertMessage>}

      <form onSubmit={handleSubmit} noValidate>
        <FormField
          label="E-mail"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
        />

        <FormField
          label="Senha"
          type="password"
          placeholder="••••••••"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
        />

        <AuthButton type="submit" isLoading={isLoading}>
          Entrar
        </AuthButton>
      </form>

      <FooterLink>
        Ainda não tem conta? <Link to={ROUTES.register}>Criar conta de cliente</Link>
      </FooterLink>
    </AuthLayout>
  );
}
