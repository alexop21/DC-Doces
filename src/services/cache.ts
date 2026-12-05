/**
 * services/cache.ts
 * Cache em memória das listagens do Firestore, no lugar dos listeners em tempo
 * real (onSnapshot). Cada consulta é lida UMA vez (getDocs/getDoc) e reaproveitada
 * entre as telas; só é lida de novo quando:
 *   1. o usuário clica em "Atualizar dados" (`refresh`);
 *   2. o próprio usuário faz uma mutação que a afeta (`invalidate` / `patch`);
 *   3. os dados passaram de 5 minutos e a tela é aberta de novo (TTL de segurança).
 * Não há polling: nada é lido sozinho enquanto a tela está parada.
 *
 * Chaves usadas: "products", "orders:client:{uid}", "orders:all",
 * "orders:month:YYYY-MM", "clients", "notes", "settings".
 */

export const CACHE_TTL_MS = 5 * 60 * 1000;

interface Entry {
  data: unknown;
  updatedAt: number;
  stale: boolean;
}

export interface CacheSnapshot<T> {
  data: T | undefined;
  updatedAt: number | null;
  /** Há uma leitura em andamento para esta chave. */
  loading: boolean;
  /** A última leitura falhou. */
  failed: boolean;
}

type Fetcher = () => Promise<unknown>;

const entries = new Map<string, Entry>();
const inflight = new Map<string, Promise<unknown>>();
const failedKeys = new Set<string>();
const fetchers = new Map<string, Fetcher>();
const listeners = new Map<string, Set<() => void>>();

/** Sobe a cada `clear()` para descartar respostas atrasadas de outra sessão. */
let generation = 0;

function notify(key: string): void {
  listeners.get(key)?.forEach((listener) => listener());
}

function isUsable(entry: Entry | undefined): entry is Entry {
  return Boolean(entry) && !entry!.stale && Date.now() - entry!.updatedAt < CACHE_TTL_MS;
}

export const dataCache = {
  snapshot<T>(key: string): CacheSnapshot<T> {
    const entry = entries.get(key);
    return {
      data: entry?.data as T | undefined,
      updatedAt: entry?.updatedAt ?? null,
      loading: inflight.has(key),
      failed: failedKeys.has(key),
    };
  },

  /**
   * Devolve do cache se estiver fresco; senão lê do Firestore.
   * Leituras simultâneas da mesma chave viram uma só.
   */
  load<T>(key: string, fetcher: () => Promise<T>, force = false): Promise<T> {
    fetchers.set(key, fetcher);

    const entry = entries.get(key);
    if (!force && isUsable(entry)) return Promise.resolve(entry.data as T);

    const running = inflight.get(key);
    if (running) return running as Promise<T>;

    const startedIn = generation;
    failedKeys.delete(key);

    const promise = fetcher()
      .then((data) => {
        if (startedIn === generation) entries.set(key, { data, updatedAt: Date.now(), stale: false });
        return data;
      })
      .catch((error) => {
        if (startedIn === generation) failedKeys.add(key);
        throw error;
      })
      .finally(() => {
        if (inflight.get(key) === promise) inflight.delete(key);
        notify(key);
      });

    inflight.set(key, promise);
    notify(key);
    return promise;
  },

  /** Grava um resultado já conhecido (ex.: configurações recém-salvas). */
  set<T>(key: string, data: T): void {
    entries.set(key, { data, updatedAt: Date.now(), stale: false });
    failedKeys.delete(key);
    notify(key);
  },

  /** Ajusta o cache localmente após uma mutação, sem nova leitura (ex.: stepper de estoque). */
  patch<T>(key: string, update: (current: T) => T): void {
    const entry = entries.get(key);
    if (!entry) return;
    entries.set(key, { ...entry, data: update(entry.data as T) });
    notify(key);
  },

  /**
   * Marca como desatualizado tudo que começa com `prefix`. Telas abertas relêem
   * agora; as demais relêem quando forem abertas.
   */
  invalidate(prefix: string): void {
    for (const [key, entry] of entries) {
      if (!key.startsWith(prefix)) continue;
      entries.set(key, { ...entry, stale: true });

      const fetcher = fetchers.get(key);
      if (fetcher && (listeners.get(key)?.size ?? 0) > 0) {
        dataCache.load(key, fetcher as () => Promise<unknown>, true).catch(() => undefined);
      }
    }
  },

  subscribe(key: string, listener: () => void): () => void {
    const set = listeners.get(key) ?? new Set();
    set.add(listener);
    listeners.set(key, set);
    return () => {
      set.delete(listener);
    };
  },

  /** Esvazia tudo (login/logout): nunca mostrar dados de outra conta. */
  clear(): void {
    generation += 1;
    entries.clear();
    inflight.clear();
    failedKeys.clear();
    fetchers.clear();
  },
};
