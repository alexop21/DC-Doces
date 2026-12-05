/**
 * components/admin/ui.tsx
 * Primitivos visuais da Área do Administrador, replicando as classes do
 * protótipo (.btn, .card, .stat, .rank-row, .debtor-row, .report-*, .empty...).
 */
import styled from 'styled-components';

type ButtonVariant = 'primary' | 'dark' | 'ghost' | 'danger';

export const Button = styled.button<{ $variant?: ButtonVariant; $small?: boolean }>`
  font-family: inherit;
  font-weight: 700;
  font-size: ${({ $small }) => ($small ? '11.5px' : '12.5px')};
  border: 1px solid transparent;
  border-radius: ${({ $small }) => ($small ? '8px' : '10px')};
  padding: ${({ $small }) => ($small ? '6px 10px' : '8px 14px')};
  cursor: pointer;
  transition: 0.15s;
  white-space: nowrap;

  ${({ theme, $variant = 'primary' }) => {
    switch ($variant) {
      case 'dark':
        return `background:${theme.colors.plum};color:#fff;&:hover:not(:disabled){background:${theme.colors.plumSoft};}`;
      case 'ghost':
        return `background:transparent;border-color:${theme.colors.line};color:${theme.colors.ink};&:hover:not(:disabled){border-color:${theme.colors.plum};}`;
      case 'danger':
        return `background:${theme.colors.red};color:#fff;&:hover:not(:disabled){opacity:.9;}`;
      default:
        return `background:${theme.colors.pink};color:#fff;&:hover:not(:disabled){background:${theme.colors.pinkDeep};}`;
    }
  }}

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
`;

export const Card = styled.div`
  background: ${({ theme }) => theme.colors.paper};
  border: 1px solid ${({ theme }) => theme.colors.line};
  border-radius: ${({ theme }) => theme.radius};
`;

export const SectionTitle = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 26px 0 12px;

  h3 {
    font-family: ${({ theme }) => theme.fonts.display};
    font-size: 16.5px;
    margin: 0;
  }

  span {
    font-size: 12px;
    color: ${({ theme }) => theme.colors.pinkDeep};
    font-weight: 700;
  }
`;

export const Mono = styled.span`
  font-family: ${({ theme }) => theme.fonts.mono};
`;

export const Ticket = styled.span`
  font-family: ${({ theme }) => theme.fonts.mono};
  font-weight: 700;
  font-size: 12px;
  color: ${({ theme }) => theme.colors.plum};
  background: ${({ theme }) => theme.colors.goldLight};
  border: 1px dashed ${({ theme }) => theme.colors.gold};
  padding: 3px 9px;
  border-radius: 6px;
  letter-spacing: 0.5px;
`;

// ---- estatísticas -----------------------------------------------------
export const Stats = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 14px;
  margin-bottom: 22px;

  @media (max-width: ${({ theme }) => theme.breakpoints.nav}) {
    grid-template-columns: 1fr 1fr;
  }
`;

const StatBox = styled.div<{ $hero?: boolean }>`
  border-radius: 16px;
  padding: 16px;
  border: 1px solid ${({ theme, $hero }) => ($hero ? 'transparent' : theme.colors.line)};
  background: ${({ theme, $hero }) =>
    $hero ? `linear-gradient(135deg, ${theme.colors.plum}, ${theme.colors.plumSoft})` : theme.colors.paper};
  color: ${({ $hero }) => ($hero ? '#fff' : 'inherit')};

  .k {
    font-size: 10.5px;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: ${({ theme, $hero }) => ($hero ? theme.colors.goldLight : theme.colors.muted)};
  }

  .v {
    font-family: ${({ theme }) => theme.fonts.display};
    font-size: 24px;
    margin-top: 6px;
  }

  .hint {
    font-size: 10.5px;
    margin-top: 4px;
    opacity: 0.75;
  }
`;

interface StatProps {
  label: string;
  value: string | number;
  hero?: boolean;
  danger?: boolean;
  hint?: string;
}

export function Stat({ label, value, hero, danger, hint }: StatProps) {
  return (
    <StatBox $hero={hero}>
      <div className="k">{label}</div>
      <div className="v" style={danger ? { color: '#C1443B' } : undefined}>
        {value}
      </div>
      {hint && <div className="hint">{hint}</div>}
    </StatBox>
  );
}

// ---- listas -----------------------------------------------------------
export const ListCard = styled(Card)`
  padding: 6px 14px;
`;

export const RankRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 6px;
  border-bottom: 1px solid ${({ theme }) => theme.colors.line};

  &:last-child {
    border-bottom: none;
  }

  .ri {
    flex: 1;
    min-width: 0;
  }

  h5 {
    margin: 0;
    font-size: 13px;
    font-family: ${({ theme }) => theme.fonts.display};
  }

  p {
    margin: 0;
    font-size: 11px;
    color: ${({ theme }) => theme.colors.muted};
  }

  .rv {
    font-weight: 800;
    font-size: 13px;
    color: ${({ theme }) => theme.colors.plum};
  }
`;

export const Medal = styled.div<{ $bg: string; $fg?: string }>`
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 800;
  color: ${({ $fg }) => $fg ?? '#fff'};
  background: ${({ $bg }) => $bg};
  flex-shrink: 0;
`;

export const Empty = styled.div`
  text-align: center;
  padding: 36px 20px;
  color: ${({ theme }) => theme.colors.muted};

  .icon {
    font-size: 34px;
    margin-bottom: 8px;
  }
`;

// ---- formulários ------------------------------------------------------
export const FieldRow = styled.div`
  display: flex;
  gap: 12px;

  > * {
    flex: 1;
    min-width: 0;
  }

  @media (max-width: ${({ theme }) => theme.breakpoints.nav}) {
    flex-direction: column;
    gap: 0;
  }
`;

export const FieldWrap = styled.div`
  margin-bottom: 16px;

  label {
    display: block;
    font-size: 11.5px;
    font-weight: 700;
    color: ${({ theme }) => theme.colors.muted};
    margin-bottom: 6px;
    text-transform: uppercase;
    letter-spacing: 0.6px;
  }

  select,
  textarea {
    width: 100%;
    border: 1px solid ${({ theme }) => theme.colors.line};
    border-radius: 10px;
    padding: 12px 14px;
    font-family: inherit;
    font-size: 14px;
    background: ${({ theme }) => theme.colors.paper};
    color: ${({ theme }) => theme.colors.ink};
    outline: none;
  }

  textarea {
    resize: vertical;
    min-height: 80px;
  }

  select:focus,
  textarea:focus {
    border-color: ${({ theme }) => theme.colors.pink};
  }
`;

export const FormCard = styled(Card)`
  padding: 16px 18px;
  margin-bottom: 20px;
`;

export const SuccessBox = styled.div`
  border: 1px solid ${({ theme }) => theme.colors.green};
  background: ${({ theme }) => theme.colors.greenLight};
  color: ${({ theme }) => theme.colors.green};
  font-size: 12.5px;
  font-weight: 600;
  padding: 10px 14px;
  border-radius: 10px;
  margin-bottom: 16px;
`;
