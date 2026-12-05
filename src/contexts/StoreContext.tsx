/**
 * contexts/StoreContext.tsx
 * Lê `settings/store` (nome da loja, limite padrão, tema padrão) UMA vez por sessão
 * (cache) enquanto há alguém logado e aplica o tema padrão da loja para quem ainda
 * não escolheu uma paleta própria.
 */
import { createContext, useContext, useEffect, ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { useThemeSelector } from './ThemeContext';
import { useCachedQuery } from '../hooks/useCachedQuery';
import { DEFAULT_STORE_SETTINGS, fetchStoreSettings } from '../services/settingsService';
import { StoreSettings } from '../types';

const StoreContext = createContext<StoreSettings>(DEFAULT_STORE_SETTINGS);

export function StoreProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { setDefaultThemeId } = useThemeSelector();

  const { data: settings } = useCachedQuery<StoreSettings>(
    user ? 'settings' : null,
    fetchStoreSettings,
    DEFAULT_STORE_SETTINGS,
    'Não foi possível carregar as configurações da loja.'
  );

  useEffect(() => {
    setDefaultThemeId(settings.themeId);
  }, [settings.themeId, setDefaultThemeId]);

  return <StoreContext.Provider value={settings}>{children}</StoreContext.Provider>;
}

export function useStoreSettings(): StoreSettings {
  return useContext(StoreContext);
}
