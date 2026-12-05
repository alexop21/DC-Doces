/**
 * components/Avatar.tsx
 * Foto de perfil redonda; sem foto (ou foto quebrada) mostra as iniciais.
 */
import { useEffect, useState } from 'react';
import styled from 'styled-components';
import { getInitials } from '../utils/format';

const Circle = styled.div<{ $size: number; $tone: 'client' | 'admin' }>`
  width: ${({ $size }) => $size}px;
  height: ${({ $size }) => $size}px;
  border-radius: 50%;
  flex-shrink: 0;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: ${({ theme }) => theme.fonts.display};
  font-weight: 700;
  font-size: ${({ $size }) => Math.round($size * 0.36)}px;
  background: ${({ theme, $tone }) => ($tone === 'admin' ? theme.colors.plum : theme.colors.pinkLight)};
  color: ${({ theme, $tone }) => ($tone === 'admin' ? '#fff' : theme.colors.pinkDeep)};

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
`;

interface AvatarProps {
  name: string;
  photoURL?: string;
  size?: number;
  tone?: 'client' | 'admin';
  /** Texto no lugar das iniciais (ex.: "DC" para a loja). */
  fallbackText?: string;
}

export function Avatar({ name, photoURL, size = 36, tone = 'client', fallbackText }: AvatarProps) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [photoURL]);

  return (
    <Circle $size={size} $tone={tone} aria-hidden="true">
      {photoURL && !broken ? (
        <img src={photoURL} alt="" onError={() => setBroken(true)} />
      ) : (
        fallbackText ?? getInitials(name)
      )}
    </Circle>
  );
}
