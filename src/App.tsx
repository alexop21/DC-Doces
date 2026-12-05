/**
 * App.tsx
 * Componente raiz: injeta o tema (selecionável), os estilos globais, o
 * provedor de autenticação e o roteamento da aplicação.
 */

import { AppThemeProvider } from './contexts/ThemeContext';
import { GlobalStyle } from './styles/GlobalStyle';
import { AuthProvider } from './contexts/AuthContext';
import { StoreProvider } from './contexts/StoreContext';
import { AppRoutes } from './routes/AppRoutes';

export default function App() {
  return (
    <AppThemeProvider>
      <GlobalStyle />
      <AuthProvider>
        <StoreProvider>
          <AppRoutes />
        </StoreProvider>
      </AuthProvider>
    </AppThemeProvider>
  );
}
