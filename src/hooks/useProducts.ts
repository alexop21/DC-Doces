/**
 * hooks/useProducts.ts
 * Cardápio lido uma vez e guardado no cache. "Atualizar dados" (`refresh`) relê.
 */
import { useCachedQuery } from './useCachedQuery';
import { fetchProducts } from '../services/productService';
import { Product } from '../types';

const EMPTY: Product[] = [];

export function useProducts() {
  const { data, ...rest } = useCachedQuery(
    'products',
    fetchProducts,
    EMPTY,
    'Não foi possível carregar o cardápio. Tente novamente em instantes.'
  );
  return { products: data, ...rest };
}
