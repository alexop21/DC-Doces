/**
 * pages/ClientMenuPage.tsx
 * Página 1 da Área do Cliente — "Cardápio de hoje".
 * Saldo em aberto, filtro por categoria (Doce / Salgado / Outros) e cardápio lido
 * uma vez (cache). Os itens vão para o carrinho (drawer); a reserva só acontece
 * ao confirmar o carrinho. "Atualizar dados" relê cardápio e saldo.
 */
import { useMemo, useState } from 'react';
import styled from 'styled-components';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useProducts } from '../hooks/useProducts';
import { Product, ProductCategory } from '../types';
import { PRODUCT_CATEGORIES } from '../utils/business';
import { buildCartItems, checkAddOne } from '../utils/cart';
import { formatLongToday } from '../utils/format';
import { PageBody, PageHeader } from '../components/PageHeader';
import { DebtCard } from '../components/client/DebtCard';
import { ProductCard } from '../components/client/ProductCard';
import { AlertMessage } from '../components/AlertMessage';
import { RefreshButton } from '../components/RefreshButton';

const SectionTitle = styled.h3`
  font-family: ${({ theme }) => theme.fonts.display};
  font-size: 16.5px;
  margin: 26px 0 12px;
`;

const Chips = styled.div`
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 16px;
`;

const Chip = styled.button<{ $active: boolean }>`
  font-family: inherit;
  font-weight: 700;
  font-size: 12px;
  padding: 7px 14px;
  border-radius: 99px;
  cursor: pointer;
  border: 1px solid ${({ theme, $active }) => ($active ? theme.colors.plum : theme.colors.line)};
  background: ${({ theme, $active }) => ($active ? theme.colors.plum : 'transparent')};
  color: ${({ theme, $active }) => ($active ? '#fff' : theme.colors.ink)};
`;

const Grid = styled.div`
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));

  @media (max-width: ${({ theme }) => theme.breakpoints.nav}) {
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
`;

const Empty = styled.div`
  text-align: center;
  padding: 40px 20px;
  color: ${({ theme }) => theme.colors.muted};

  .icon {
    font-size: 34px;
    margin-bottom: 8px;
  }
`;

type Filter = 'Todos' | ProductCategory;

export function ClientMenuPage() {
  const { user, refreshUser } = useAuth();
  const { lines, add } = useCart();
  const { products, loading, refreshing, error, updatedAt, refresh } = useProducts();
  const [filter, setFilter] = useState<Filter>('Todos');

  const cartItems = useMemo(() => buildCartItems(lines, products), [lines, products]);
  const visible = useMemo(
    () => (filter === 'Todos' ? products : products.filter((p) => p.category === filter)),
    [products, filter]
  );

  if (!user) return null;
  const currentUser = user;

  return (
    <>
      <PageHeader
        title="Cardápio de hoje"
        subtitle={`${formatLongToday()} · Confeitaria DC Doces`}
        action={
          <RefreshButton
            updatedAt={updatedAt}
            busy={refreshing}
            onRefresh={() => Promise.all([refresh(), refreshUser()])}
          />
        }
      />

      <PageBody>
        <DebtCard user={currentUser} />

        {error && <AlertMessage>{error}</AlertMessage>}

        <SectionTitle>Doces e salgados disponíveis</SectionTitle>

        <Chips role="group" aria-label="Filtrar por categoria">
          {(['Todos', ...PRODUCT_CATEGORIES] as Filter[]).map((option) => (
            <Chip key={option} type="button" $active={filter === option} aria-pressed={filter === option} onClick={() => setFilter(option)}>
              {option}
            </Chip>
          ))}
        </Chips>

        {loading ? (
          <Empty role="status">Carregando cardápio…</Empty>
        ) : visible.length === 0 && !error ? (
          <Empty>
            <div className="icon" aria-hidden="true">
              🧁
            </div>
            {products.length === 0 ? 'O cardápio de hoje ainda não foi publicado.' : `Nenhum item em “${filter}” hoje.`}
          </Empty>
        ) : (
          <Grid>
            {visible.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                inCart={cartItems.find((i) => i.product.id === product.id)?.quantity ?? 0}
                addCheck={checkAddOne(product, cartItems, currentUser)}
                onAdd={(p: Product) => add(p.id)}
              />
            ))}
          </Grid>
        )}
      </PageBody>
    </>
  );
}
