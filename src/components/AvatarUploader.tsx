/**
 * components/AvatarUploader.tsx
 * Upload, preview e remoção da foto de perfil (Configurações do Cliente e do Admin).
 * A foto é redimensionada no navegador e enviada ao Firebase Storage
 * (avatars/{uid}); sem Storage, usa o fallback inline (ver services/avatarService.ts).
 */
import { useRef, useState, ChangeEvent } from 'react';
import styled from 'styled-components';
import { useAuth } from '../contexts/AuthContext';
import { AvatarError, removeAvatar, uploadAvatar } from '../services/avatarService';
import { Avatar } from './Avatar';
import { AlertMessage } from './AlertMessage';

const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 22px;
`;

const Side = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;

  .actions {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }

  small {
    font-size: 11.5px;
    color: ${({ theme }) => theme.colors.muted};
  }
`;

const Btn = styled.button<{ $ghost?: boolean }>`
  font-family: inherit;
  font-weight: 700;
  font-size: 12px;
  border-radius: 9px;
  padding: 7px 12px;
  cursor: pointer;
  border: 1px solid ${({ theme, $ghost }) => ($ghost ? theme.colors.line : 'transparent')};
  background: ${({ theme, $ghost }) => ($ghost ? 'transparent' : theme.colors.plum)};
  color: ${({ theme, $ghost }) => ($ghost ? theme.colors.ink : '#fff')};

  &:disabled {
    opacity: 0.6;
    cursor: progress;
  }
`;

const Notice = styled.div`
  font-size: 12px;
  color: ${({ theme }) => theme.colors.green};
  font-weight: 600;
`;

function describeError(error: unknown): string {
  if (error instanceof AvatarError) {
    if (error.code === 'invalid-type') return 'Use uma imagem JPG, PNG ou WebP.';
    if (error.code === 'too-large') return 'A imagem passa de 5 MB. Escolha uma menor.';
    return 'Não foi possível ler essa imagem. Tente outro arquivo.';
  }
  return 'Não foi possível salvar a foto. Tente novamente.';
}

export function AvatarUploader({ tone = 'client' }: { tone?: 'client' | 'admin' }) {
  const { user, refreshUser } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);

  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!user) return null;
  const uid = user.uid;

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ''; // permite escolher o mesmo arquivo de novo
    if (!file) return;

    setError(null);
    setNotice(null);
    setBusy(true);
    setPreview(URL.createObjectURL(file)); // preview imediato, antes do upload terminar

    try {
      const result = await uploadAvatar(uid, file);
      await refreshUser();
      setNotice(
        result.storedIn === 'storage'
          ? 'Foto atualizada.'
          : 'Foto atualizada (salva no perfil — o Firebase Storage não está disponível neste projeto).'
      );
    } catch (err) {
      setError(describeError(err));
    } finally {
      setPreview((current) => {
        if (current) URL.revokeObjectURL(current);
        return null;
      });
      setBusy(false);
    }
  }

  async function handleRemove() {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      await removeAvatar(uid);
      await refreshUser();
      setNotice('Foto removida.');
    } catch {
      setError('Não foi possível remover a foto. Tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {error && <AlertMessage>{error}</AlertMessage>}
      <Row>
        <Avatar
          name={user.name}
          photoURL={preview ?? user.photoURL}
          size={72}
          tone={tone}
          fallbackText={tone === 'admin' ? 'DC' : undefined}
        />
        <Side>
          <div className="actions">
            <Btn type="button" disabled={busy} onClick={() => inputRef.current?.click()}>
              {busy ? 'Enviando…' : user.photoURL ? 'Alterar foto' : 'Enviar foto'}
            </Btn>
            {user.photoURL && (
              <Btn type="button" $ghost disabled={busy} onClick={handleRemove}>
                Remover
              </Btn>
            )}
          </div>
          <small>JPG, PNG ou WebP, até 5 MB. Recortada em quadrado.</small>
          {notice && <Notice role="status">{notice}</Notice>}
        </Side>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFile}
          hidden
          aria-label="Escolher foto de perfil"
        />
      </Row>
    </>
  );
}
