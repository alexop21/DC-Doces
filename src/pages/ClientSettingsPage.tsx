/**
 * pages/ClientSettingsPage.tsx
 * Página 3 da Área do Cliente — "Configurações".
 *  - Foto de perfil (upload para o Firebase Storage).
 *  - Dados da conta: nome e telefone (documento `users/{uid}`); e-mail é
 *    somente leitura; troca de senha com reautenticação (Firebase Auth).
 *  - Aparência do app: seletor de paleta (salvo no aparelho).
 */
import { useState, FormEvent } from 'react';
import styled from 'styled-components';
import { useAuth } from '../contexts/AuthContext';
import { useThemeSelector } from '../contexts/ThemeContext';
import { changePassword, updateClientProfile } from '../services/userService';
import { PageBody, PageHeader } from '../components/PageHeader';
import { FormField } from '../components/FormField';
import { AuthButton } from '../components/AuthButton';
import { AlertMessage } from '../components/AlertMessage';
import { AvatarUploader } from '../components/AvatarUploader';

const Content = styled.div`
  max-width: 420px;
`;

const SuccessBox = styled.div`
  border: 1px solid ${({ theme }) => theme.colors.green};
  background: ${({ theme }) => theme.colors.greenLight};
  color: ${({ theme }) => theme.colors.green};
  font-size: 12.5px;
  font-weight: 600;
  padding: 10px 14px;
  border-radius: 10px;
  margin-bottom: 16px;
`;

const SectionLabel = styled.h3`
  font-family: ${({ theme }) => theme.fonts.body};
  font-size: 11.5px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.muted};
  text-transform: uppercase;
  letter-spacing: 0.6px;
  margin: 28px 0 10px;
`;

const Hint = styled.p`
  font-size: 12px;
  color: ${({ theme }) => theme.colors.muted};
  margin: -6px 0 16px;
  line-height: 1.5;
`;

const Swatches = styled.div`
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
`;

const Swatch = styled.button<{ $active: boolean }>`
  border: 2px solid ${({ theme, $active }) => ($active ? theme.colors.plum : 'transparent')};
  background: ${({ theme }) => theme.colors.paper};
  box-shadow: 0 0 0 1px ${({ theme }) => theme.colors.line};
  border-radius: 14px;
  padding: 8px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  width: 84px;
  font-family: inherit;

  .dots {
    display: flex;
    gap: 3px;
  }

  .dots span {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    display: block;
  }

  small {
    font-size: 10.5px;
    font-weight: 700;
    color: ${({ theme }) => theme.colors.ink};
    text-align: center;
    line-height: 1.2;
  }
`;

interface FormState {
  name: string;
  phone: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

type FormErrors = Partial<Record<keyof FormState, string>>;

function validate(values: FormState): FormErrors {
  const errors: FormErrors = {};

  if (!values.name.trim()) errors.name = 'Informe seu nome completo.';

  const wantsNewPassword = Boolean(values.newPassword || values.confirmPassword);
  if (wantsNewPassword) {
    if (!values.currentPassword) errors.currentPassword = 'Informe sua senha atual para trocá-la.';
    if (values.newPassword.length < 6) errors.newPassword = 'A nova senha deve ter no mínimo 6 caracteres.';
    if (values.confirmPassword !== values.newPassword) errors.confirmPassword = 'As senhas não coincidem.';
  }

  return errors;
}

function mapPasswordError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';

  switch (code) {
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'A senha atual está incorreta.';
    case 'auth/weak-password':
      return 'A nova senha é muito fraca. Use ao menos 6 caracteres.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas. Aguarde um instante e tente novamente.';
    case 'auth/network-request-failed':
      return 'Falha de conexão. Verifique sua internet.';
    default:
      return 'Não foi possível alterar a senha. Tente novamente.';
  }
}

export function ClientSettingsPage() {
  const { user, refreshUser } = useAuth();
  const { themeId, setThemeId, options } = useThemeSelector();

  const [values, setValues] = useState<FormState>({
    name: user?.name ?? '',
    phone: user?.phone ?? '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function updateField<K extends keyof FormState>(field: K, value: FormState[K]) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedbackError(null);
    setSuccess(null);

    const validationErrors = validate(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0 || !user) return;

    setIsSaving(true);

    // 1) Dados do perfil
    try {
      await updateClientProfile(user.uid, { name: values.name.trim(), phone: values.phone.trim() });
      await refreshUser().catch(() => undefined);
    } catch {
      setFeedbackError('Não foi possível salvar suas informações. Tente novamente.');
      setIsSaving(false);
      return;
    }

    // 2) Senha (opcional)
    if (values.newPassword) {
      try {
        await changePassword(values.currentPassword, values.newPassword);
        setValues((prev) => ({ ...prev, currentPassword: '', newPassword: '', confirmPassword: '' }));
        setSuccess('Dados e senha atualizados com sucesso.');
      } catch (error) {
        setFeedbackError(`Seus dados foram salvos, mas a senha não foi alterada. ${mapPasswordError(error)}`);
      }
    } else {
      setSuccess('Dados atualizados com sucesso.');
    }

    setIsSaving(false);
  }

  return (
    <>
      <PageHeader title="Configurações" subtitle="Dados da sua conta" />

      <PageBody>
        <Content>
          {feedbackError && <AlertMessage>{feedbackError}</AlertMessage>}
          {success && <SuccessBox role="status">{success}</SuccessBox>}

          <AvatarUploader />

          <form onSubmit={handleSubmit} noValidate>
            <FormField
              label="Nome completo"
              autoComplete="name"
              value={values.name}
              onChange={(e) => updateField('name', e.target.value)}
              error={errors.name}
            />

            <FormField label="E-mail" type="email" value={user?.email ?? ''} disabled readOnly />

            <FormField
              label="Telefone"
              type="tel"
              autoComplete="tel"
              placeholder="(47) 99999-9999"
              value={values.phone}
              onChange={(e) => updateField('phone', e.target.value)}
            />

            <SectionLabel>Trocar senha</SectionLabel>
            <Hint>Deixe em branco para manter a senha atual.</Hint>

            <FormField
              label="Senha atual"
              type="password"
              placeholder="••••••••"
              autoComplete="current-password"
              value={values.currentPassword}
              onChange={(e) => updateField('currentPassword', e.target.value)}
              error={errors.currentPassword}
            />

            <FormField
              label="Nova senha"
              type="password"
              placeholder="••••••••"
              autoComplete="new-password"
              value={values.newPassword}
              onChange={(e) => updateField('newPassword', e.target.value)}
              error={errors.newPassword}
            />

            <FormField
              label="Confirmar nova senha"
              type="password"
              placeholder="••••••••"
              autoComplete="new-password"
              value={values.confirmPassword}
              onChange={(e) => updateField('confirmPassword', e.target.value)}
              error={errors.confirmPassword}
            />

            <AuthButton type="submit" isLoading={isSaving}>
              Salvar alterações
            </AuthButton>
          </form>

          <SectionLabel>Aparência do app</SectionLabel>
          <Swatches role="group" aria-label="Aparência do app">
            {options.map((option) => (
              <Swatch
                key={option.id}
                type="button"
                $active={option.id === themeId}
                aria-pressed={option.id === themeId}
                onClick={() => setThemeId(option.id)}
              >
                <span className="dots" aria-hidden="true">
                  {option.swatch.map((color) => (
                    <span key={color} style={{ background: color }} />
                  ))}
                </span>
                <small>{option.name}</small>
              </Swatch>
            ))}
          </Swatches>
        </Content>
      </PageBody>
    </>
  );
}
