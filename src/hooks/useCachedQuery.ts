/**
 * hooks/useCachedQuery.ts
 * Lê uma listagem do Firestore uma vez, guarda no cache (services/cache.ts) e
 * expõe { data, loading, refreshing, error, updatedAt, refresh }.
 * Abrir de novo a mesma tela reaproveita o cache; `refresh()` força nova leitura.
 */
import { useCallback, useEffect, useReducer, useRef } from 'react';
import { dataCache } from '../services/cache';

export interface CachedQuery<T> {
  data: T;
  /** Primeira leitura em andamento (ainda não há dados). */
  loading: boolean;
  /** Relendo com dados antigos na tela. */
  refreshing: boolean;
  error: string | null;
  /** Quando os dados foram lidos (ms) — para "Atualizado às 14:32". */
  updatedAt: number | null;
  refresh: () => Promise<void>;
}

/** `key = null` desliga a consulta (ex.: usuário ainda não carregado). */
export function useCachedQuery<T>(
  key: string | null,
  fetcher: () => Promise<T>,
  initial: T,
  errorMessage: string
): CachedQuery<T> {
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    if (!key) return;
    const unsubscribe = dataCache.subscribe(key, rerender);
    dataCache.load(key, () => fetcherRef.current()).catch(() => undefined);
    return unsubscribe;
  }, [key]);

  const refresh = useCallback(async () => {
    if (!key) return;
    await dataCache.load(key, () => fetcherRef.current(), true).then(
      () => undefined,
      () => undefined
    );
  }, [key]);

  const snapshot = key ? dataCache.snapshot<T>(key) : null;
  const hasData = snapshot?.data !== undefined;

  return {
    data: hasData ? (snapshot!.data as T) : initial,
    loading: Boolean(key) && !hasData && !snapshot!.failed,
    refreshing: Boolean(snapshot?.loading) && hasData,
    error: snapshot?.failed ? errorMessage : null,
    updatedAt: snapshot?.updatedAt ?? null,
    refresh,
  };
}
