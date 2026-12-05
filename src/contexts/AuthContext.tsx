/**
 * contexts/AuthContext.tsx
 * Mantém o estado global de autenticação e expõe as ações de
 * login, cadastro (cliente) e logout para toda a aplicação.
 *
 * Ao detectar uma sessão ativa via `onAuthStateChanged`, LÊ UMA VEZ o documento
 * `users/{uid}` (sem listener em tempo real) para resolver `user.role` antes de
 * liberar as rotas protegidas. Saldo/bloqueio/foto são relidos por `refreshUser()`
 * — chamado após o checkout, o upload de foto e o botão "Atualizar dados".
 */
import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../services/firebase';
import { loginUser, registerUser, logoutUser, fetchUserProfileOrNull } from '../services/authService';
import { dataCache } from '../services/cache';
import { User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  /** Relê o perfil (saldo, bloqueio, foto) do Firestore — 1 leitura. */
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let currentRun = 0;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      const run = ++currentRun;
      dataCache.clear(); // nunca reaproveitar dados de outra conta

      if (!firebaseUser) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const profile = await fetchUserProfileOrNull(firebaseUser.uid);
        // profile === null: conta fora do fluxo oficial, ou cadastro ainda gravando o
        // documento (neste caso o register() define o usuário em seguida).
        if (run === currentRun) setUser((previous) => profile ?? previous);
      } catch {
        if (run === currentRun) setUser(null);
      } finally {
        if (run === currentRun) setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const refreshUser = useCallback(async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const profile = await fetchUserProfileOrNull(uid);
    if (profile) setUser(profile);
  }, []);

  const value: AuthContextValue = {
    user,
    loading,
    login: async (email, password) => {
      const loggedUser = await loginUser(email, password);
      setUser(loggedUser);
      return loggedUser;
    },
    register: async (name, email, password) => {
      const newUser = await registerUser(name, email, password);
      setUser(newUser);
      return newUser;
    },
    logout: async () => {
      await logoutUser();
      setUser(null);
    },
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Hook de acesso ao contexto de autenticação.
 * Deve ser usado apenas em componentes dentro de <AuthProvider>.
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de um <AuthProvider>.');
  }
  return context;
}
