/**
 * contexts/ThemeContext.tsx
 * Permite trocar a paleta do app (Configurações > Aparência). A escolha de
 * cada pessoa é guardada no localStorage do aparelho. Quando ela ainda não
 * escolheu, vale a paleta padrão da loja (`settings/store.themeId`, definida
 * pelo Admin), aplicada via `setDefaultThemeId`.
 */
import { createContext, useCallback, useContext, useMemo, useRef, useState, ReactNode } from 'react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import { AppTheme, DEFAULT_THEME_ID, ThemeId, themeList, themes } from '../styles/theme';

const STORAGE_KEY = 'dc-doces:theme';

interface ThemeSelectorValue {
  themeId: ThemeId;
  setThemeId: (id: ThemeId) => void;
  /** Aplica a paleta padrão da loja, sem sobrescrever uma escolha pessoal. */
  setDefaultThemeId: (id: ThemeId) => void;
  options: AppTheme[];
}

const ThemeSelectorContext = createContext<ThemeSelectorValue | undefined>(undefined);

function readStoredTheme(): ThemeId | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && stored in themes) return stored as ThemeId;
  } catch {
    // localStorage indisponível (modo privado, etc.): usa o padrão.
  }
  return null;
}

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const hasPersonalChoice = useRef(readStoredTheme() !== null);
  const [themeId, setThemeIdState] = useState<ThemeId>(() => readStoredTheme() ?? DEFAULT_THEME_ID);

  const setDefaultThemeId = useCallback((id: ThemeId) => {
    if (!hasPersonalChoice.current) setThemeIdState(id);
  }, []);

  const setThemeId = useCallback((id: ThemeId) => {
    hasPersonalChoice.current = true;
    setThemeIdState(id);
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // Sem persistência: a troca vale apenas para esta sessão.
    }
  }, []);

  const value = useMemo(
    () => ({ themeId, setThemeId, setDefaultThemeId, options: themeList }),
    [themeId, setThemeId, setDefaultThemeId]
  );

  return (
    <ThemeSelectorContext.Provider value={value}>
      <StyledThemeProvider theme={themes[themeId]}>{children}</StyledThemeProvider>
    </ThemeSelectorContext.Provider>
  );
}

export function useThemeSelector(): ThemeSelectorValue {
  const context = useContext(ThemeSelectorContext);
  if (!context) {
    throw new Error('useThemeSelector deve ser usado dentro de <AppThemeProvider>.');
  }
  return context;
}
