/**
 * components/FormField.tsx
 * Campo de formulário reutilizável, seguindo o padrão visual `.field`
 * do protótipo (label em uppercase + input com borda suave).
 * Inclui feedback visual e semântico de erro (aria-invalid / role="alert").
 */
import React from 'react';
import styled from 'styled-components';

const Wrapper = styled.div`
  margin-bottom: 16px;
`;

const Label = styled.label`
  display: block;
  font-size: 11.5px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.muted};
  margin-bottom: 6px;
  text-transform: uppercase;
  letter-spacing: 0.6px;
`;

const Input = styled.input<{ $hasError: boolean }>`
  width: 100%;
  border: 1px solid ${({ theme, $hasError }) => ($hasError ? theme.colors.red : theme.colors.line)};
  border-radius: 10px;
  padding: 12px 14px;
  font-family: inherit;
  font-size: 14px;
  background: ${({ theme }) => theme.colors.paper};
  color: ${({ theme }) => theme.colors.ink};
  outline: none;
  transition: border-color 0.15s ease;

  &:focus {
    border-color: ${({ theme }) => theme.colors.pink};
  }

  &::placeholder {
    color: ${({ theme }) => theme.colors.muted};
    opacity: 0.7;
  }

  &:disabled {
    background: ${({ theme }) => theme.colors.cream};
    color: ${({ theme }) => theme.colors.muted};
    cursor: not-allowed;
  }
`;

const ErrorText = styled.span`
  display: block;
  margin-top: 6px;
  font-size: 11.5px;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.red};
`;

interface FormFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export function FormField({ label, error, id, ...inputProps }: FormFieldProps) {
  const fieldId = id ?? `field-${label.toLowerCase().replace(/\s+/g, '-')}`;
  const errorId = `${fieldId}-error`;

  return (
    <Wrapper>
      <Label htmlFor={fieldId}>{label}</Label>
      <Input
        id={fieldId}
        $hasError={Boolean(error)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...inputProps}
      />
      {error && (
        <ErrorText id={errorId} role="alert">
          {error}
        </ErrorText>
      )}
    </Wrapper>
  );
}
