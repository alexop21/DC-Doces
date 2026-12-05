/**
 * components/client/ProductCard.tsx
 * Card de produto do cardápio, com tag de estoque/categoria e botão "Adicionar"
 * ao carrinho (desabilitado se esgotado, sem estoque extra, sem limite ou bloqueado).
 */
import styled from 'styled-components';
import { Product } from '../../types';
import { AddBlockReason } from '../../utils/cart';
import { getStockLevel, StockLevel } from '../../utils/business';
import { formatCurrency } from '../../utils/format';

/** Fundos pastel do protótipo; o produto sempre recebe o mesmo, derivado do id. */
const PHOTO_BACKGROUNDS = ['#EAD9CC', '#F1EAD3', '#E3D2CB', '#F3EAC4', '#F1D6D9', '#F1E2BE', '#E7DACB', '#E5DCEE'];

export function pickBackground(id: string): string {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return PHOTO_BACKGROUNDS[hash % PHOTO_BACKGROUNDS.length];
}

const Card = styled.article`
  border: 1px solid ${({ theme }) => theme.colors.line};
  border-radius: 16px;
  overflow: hidden;
  background: ${({ theme }) => theme.colors.paper};
  display: flex;
  flex-direction: column;
  transition: 0.2s;

  &:hover {
    box-shadow: 0 12px 24px -16px rgba(60, 23, 48, 0.3);
    transform: translateY(-2px);
  }
`;

const Photo = styled.div<{ $bg: string; $out: boolean }>`
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 44px;
  position: relative;
  background: ${({ $bg }) => $bg};
  filter: ${({ $out }) => ($out ? 'grayscale(1) brightness(0.9)' : 'none')};
`;

const StockTag = styled.span<{ $level: StockLevel }>`
  position: absolute;
  top: 10px;
  left: 10px;
  font-size: 10.5px;
  font-weight: 700;
  padding: 4px 9px;
  border-radius: 99px;
  background: ${({ theme, $level }) =>
    $level === 'out' ? theme.colors.redLight : $level === 'low' ? theme.colors.amberLight : theme.colors.greenLight};
  color: ${({ theme, $level }) =>
    $level === 'out' ? theme.colors.red : $level === 'low' ? theme.colors.amber : theme.colors.green};
`;

const Info = styled.div<{ $out: boolean }>`
  padding: 12px 13px 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
  opacity: ${({ $out }) => ($out ? 0.55 : 1)};
`;

const Name = styled.h4`
  margin: 0;
  font-size: 14.5px;
  font-family: ${({ theme }) => theme.fonts.display};
  font-weight: 600;
`;

const Description = styled.p`
  margin: 0;
  font-size: 11.5px;
  color: ${({ theme }) => theme.colors.muted};
  line-height: 1.4;
  min-height: 30px;
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: auto;
`;

const Price = styled.span`
  font-weight: 800;
  font-size: 13.5px;
  color: ${({ theme }) => theme.colors.plum};
`;

const AddButton = styled.button`
  font-family: inherit;
  font-weight: 700;
  font-size: 11.5px;
  border: none;
  border-radius: 8px;
  padding: 6px 10px;
  cursor: pointer;
  transition: 0.15s;
  background: ${({ theme }) => theme.colors.pink};
  color: #fff;

  &:hover:not(:disabled) {
    background: ${({ theme }) => theme.colors.pinkDeep};
  }

  &:disabled {
    background: #dcd2d4;
    color: #9a8f92;
    cursor: not-allowed;
  }
`;

const InCart = styled.span`
  font-size: 10.5px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.pinkDeep};
`;

const CategoryTag = styled.span`
  position: absolute;
  top: 10px;
  right: 10px;
  font-size: 10px;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 99px;
  background: rgba(255, 255, 255, 0.75);
  color: ${({ theme }) => theme.colors.plum};
`;

const REASON_LABEL: Record<AddBlockReason, string> = {
  blocked: 'Bloqueado',
  out: 'Esgotado',
  stock: 'Máx. estoque',
  credit: 'Sem limite',
};

const REASON_HINT: Record<AddBlockReason, string> = {
  blocked: 'Sua conta está bloqueada por ter atingido o limite.',
  out: 'Item esgotado.',
  stock: 'Você já tem todo o estoque disponível no carrinho.',
  credit: 'Adicionar este item passaria do seu limite de crédito.',
};

interface ProductCardProps {
  product: Product;
  /** Quantas unidades já estão no carrinho. */
  inCart: number;
  /** Resultado de checkAddOne() (utils/cart.ts): pode entrar mais 1? */
  addCheck: { ok: true } | { ok: false; reason: AddBlockReason };
  onAdd: (product: Product) => void;
}

export function ProductCard({ product, inCart, addCheck, onAdd }: ProductCardProps) {
  const level = getStockLevel(product.stock);
  const out = level === 'out';

  const tagLabel = out ? 'Esgotado' : level === 'low' ? `${product.stock} restantes` : `${product.stock} disponíveis`;
  const buttonLabel = addCheck.ok ? 'Adicionar' : REASON_LABEL[addCheck.reason];

  return (
    <Card>
      <Photo $bg={pickBackground(product.id)} $out={out}>
        <StockTag $level={level}>{tagLabel}</StockTag>
        <CategoryTag>{product.category}</CategoryTag>
        <span aria-hidden="true">{product.emoji}</span>
      </Photo>

      <Info $out={out}>
        <Name>{product.name}</Name>
        <Description>{product.description}</Description>
        <Row>
          <div>
            <Price>{formatCurrency(product.price)}</Price>
            {inCart > 0 && <InCart> · 🛒 {inCart}</InCart>}
          </div>
          <AddButton
            type="button"
            disabled={!addCheck.ok}
            title={addCheck.ok ? undefined : REASON_HINT[addCheck.reason]}
            onClick={() => onAdd(product)}
            aria-label={`Adicionar ${product.name} ao carrinho`}
          >
            {buttonLabel}
          </AddButton>
        </Row>
      </Info>
    </Card>
  );
}
