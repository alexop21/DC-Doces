/**
 * components/Modal.tsx
 * Base de modal/drawer: fundo escurecido, fecha com Esc ou clique fora, trava a
 * rolagem da página e leva o foco para o painel. Quem usa decide o conteúdo.
 */
import { useEffect, useRef, ReactNode } from 'react';
import styled from 'styled-components';

const Backdrop = styled.div<{ $placement: 'center' | 'right' }>`
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(30, 12, 24, 0.55);
  display: flex;
  align-items: ${({ $placement }) => ($placement === 'center' ? 'center' : 'stretch')};
  justify-content: ${({ $placement }) => ($placement === 'center' ? 'center' : 'flex-end')};
  padding: ${({ $placement }) => ($placement === 'center' ? '16px' : '0')};
`;

const Panel = styled.div<{ $placement: 'center' | 'right' }>`
  background: ${({ theme }) => theme.colors.paper};
  color: ${({ theme }) => theme.colors.ink};
  outline: none;
  display: flex;
  flex-direction: column;
  box-shadow: 0 24px 60px -20px rgba(0, 0, 0, 0.5);

  ${({ $placement, theme }) =>
    $placement === 'center'
      ? `width: 100%; max-width: 400px; max-height: 92vh; overflow-y: auto; border-radius: ${theme.radius};`
      : 'width: 100%; max-width: 420px; height: 100%;'}
`;

interface ModalProps {
  label: string;
  onClose: () => void;
  placement?: 'center' | 'right';
  children: ReactNode;
}

export function Modal({ label, onClose, placement = 'center', children }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();

    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return (
    <Backdrop $placement={placement} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <Panel ref={panelRef} $placement={placement} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
        {children}
      </Panel>
    </Backdrop>
  );
}
