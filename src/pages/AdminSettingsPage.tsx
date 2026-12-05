/**
 * pages/AdminSettingsPage.tsx
 * Admin 6/6 — Configurações: dados da loja (`settings/store`: nome, limite de
 * dívida padrão, tema padrão para os clientes), nome do administrador,
 * troca de senha e aparência.
 */
import { useEffect, useState, FormEvent } from 'react';
import styled from 'styled-components';
import { useAuth } from '../contexts/AuthContext';
import { useStoreSettings } from '../contexts/StoreContext';
import { useThemeSelector } from '../contexts/ThemeContext';
import { saveStoreSettings } from '../services/settingsService';
import { changePassword, updateUserName } from '../services/userService';
import { ThemeId } from '../styles/theme';
import { PageBody, PageHeader } from '../components/PageHeader';
import { FormField } from '../components/FormField';
import { AuthButton } from '../components/AuthButton';
import { AlertMessage } from '../components/AlertMessage';
import { AvatarUploader } from '../components/AvatarUploader';
import { SuccessBox } from '../components/admin/ui';

const Content = styled.div`
  max-width: 420px;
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
  margin: -4px 0 16px;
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
  storeName: string;
  adminName: string;
  creditLimit: string;
  currentPassword: string;
  newPassword: string;
}

type FormErrors = Partial<Record<keyof FormState, string>>;

function validate(values: FormState): FormErrors {
  const errors: FormErrors = {};
  if (!values.storeName.trim()) errors.storeName = 'Informe o nome da confeitaria.';
  if (!values.adminName.trim()) errors.adminName = 'Informe o nome do administrador.';

  const limit = Number(values.creditLimit.replace(',', '.'));
  if (!values.creditLimit.trim() || Number.isNaN(limit) || limit <= 0) {
    errors.creditLimit = 'Informe um limite maior que zero.';
  }

  if (values.newPassword) {
    if (!values.currentPassword) errors.currentPassword = 'Informe sua senha atual para trocá-la.';
    if (values.newPassword.length < 6) errors.newPassword = 'A nova senha deve ter no mínimo 6 caracteres.';
  }
  return errors;
}

function mapPasswordError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') return 'A senha atual está incorreta.';
  if (code === 'auth/weak-password') return 'A nova senha é muito fraca.';
  if (code === 'auth/too-many-requests') return 'Muitas tentativas. Aguarde um instante.';
  return 'Não foi possível alterar a senha. Tente novamente.';
}

export function AdminSettingsPage() {
  const { user, refreshUser } = useAuth();
  const store = useStoreSettings();
  const { themeId, setThemeId, options } = useThemeSelector();

  const [values, setValues] = useState<FormState>({
    storeName: store.storeName,
    adminName: user?.name ?? '',
    creditLimit: String(store.defaultCreditLimit),
    currentPassword: '',
    newPassword: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // As configurações chegam do Firestore depois do 1º render: sincroniza os campos da loja.
  useEffect(() => {
    setValues((prev) => ({
      ...prev,
      storeName: store.storeName,
      creditLimit: String(store.defaultCreditLimit),
    }));
  }, [store.storeName, store.defaultCreditLimit]);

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

    setSaving(true);
    try {
      await saveStoreSettings({
        storeName: values.storeName.trim(),
        defaultCreditLimit: Number(values.creditLimit.replace(',', '.')),
        themeId: store.themeId,
      });
      if (values.adminName.trim() !== user.name) {
        await updateUserName(user.uid, values.adminName.trim());
        await refreshUser().catch(() => undefined);
      }
    } catch {
      setFeedbackError('Não foi possível salvar as configurações. Tente novamente.');
      setSaving(false);
      return;
    }

    if (values.newPassword) {
      try {
        await changePassword(values.currentPassword, values.newPassword);
        setValues((prev) => ({ ...prev, currentPassword: '', newPassword: '' }));
        setSuccess('Configurações e senha atualizadas.');
      } catch (error) {
        setFeedbackError(`Configurações salvas, mas a senha não foi alterada. ${mapPasswordError(error)}`);
      }
    } else {
      setSuccess('Configurações salvas.');
    }
    setSaving(false);
  }

  /** Define a paleta padrão para os clientes (e aplica também neste aparelho). */
  async function handleTheme(id: ThemeId) {
    setThemeId(id);
    setFeedbackError(null);
    try {
      await saveStoreSettings({ ...store, themeId: id });
    } catch {
      setFeedbackError('Não foi possível salvar a aparência. Tente novamente.');
    }
  }

  return (
    <>
      <PageHeader title="Configurações" subtitle="Dados da conta administrativa" />

      <PageBody>
        <Content>
          {feedbackError && <AlertMessage>{feedbackError}</AlertMessage>}
          {success && <SuccessBox role="status">{success}</SuccessBox>}

          <AvatarUploader tone="admin" />

          <form onSubmit={handleSubmit} noValidate>
            <FormField
              label="Nome da confeitaria"
              value={values.storeName}
              onChange={(e) => updateField('storeName', e.target.value)}
              error={errors.storeName}
            />
            <FormField
              label="Nome do administrador"
              autoComplete="name"
              value={values.adminName}
              onChange={(e) => updateField('adminName', e.target.value)}
              error={errors.adminName}
            />
            <FormField label="E-mail" type="email" value={user?.email ?? ''} disabled readOnly />
            <FormField
              label="Limite de dívida por cliente (R$)"
              type="number"
              min="1"
              step="0.01"
              value={values.creditLimit}
              onChange={(e) => updateField('creditLimit', e.target.value)}
              error={errors.creditLimit}
            />
            <Hint>Vale para novos cadastros. Clientes existentes mantêm o limite que já têm.</Hint>

            <SectionLabel>Trocar senha</SectionLabel>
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

            <AuthButton type="submit" isLoading={saving}>
              Salvar alterações
            </AuthButton>
          </form>

          <SectionLabel>Aparência do app (visível para clientes)</SectionLabel>
          <Hint>Define a paleta padrão de quem ainda não escolheu uma própria.</Hint>
          <Swatches role="group" aria-label="Aparência do app">
            {options.map((option) => (
              <Swatch
                key={option.id}
                type="button"
                $active={option.id === themeId}
                aria-pressed={option.id === themeId}
                onClick={() => handleTheme(option.id)}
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
