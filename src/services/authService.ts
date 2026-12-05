/**
 * services/authService.ts
 * Camada de integração com o Firebase Authentication + Firestore.
 * Contém apenas lógica de acesso a dados — nenhum dado mocado.
 *
 * Documento em "users/{uid}":
 * {
 *   uid: string;
 *   name: string;
 *   email: string;
 *   phone?: string;
 *   role: 'client' | 'admin';
 *   currentDebt: number;   // saldo em aberto
 *   creditLimit: number;   // padrão R$ 100,00
 *   isBlocked: boolean;
 * }
 *
 * Contas de administrador devem ser provisionadas previamente pelo
 * backend (Console do Firebase / script de seed), com `role: "admin"`.
 * A tela de Cadastro deste app cria SOMENTE contas com role: "client".
 */
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { User } from '../types';
import { fetchDefaultCreditLimit } from './settingsService';

export const USERS_COLLECTION = 'users';

/**
 * Busca o documento de perfil do usuário no Firestore.
 * Lançar erro aqui evita que alguém sem documento de perfil
 * (ex: conta criada fora do fluxo oficial) acesse a aplicação.
 */
export async function fetchUserProfile(uid: string): Promise<User> {
  const snapshot = await getDoc(doc(db, USERS_COLLECTION, uid));

  if (!snapshot.exists()) {
    throw new Error('profile-not-found');
  }

  return snapshot.data() as User;
}

/** Lê o perfil UMA vez; `null` se o documento ainda não existe (cadastro em andamento). */
export async function fetchUserProfileOrNull(uid: string): Promise<User | null> {
  const snapshot = await getDoc(doc(db, USERS_COLLECTION, uid));
  return snapshot.exists() ? (snapshot.data() as User) : null;
}

/**
 * Autentica um usuário (cliente OU administrador) com e-mail e senha.
 *
 * O perfil de acesso é determinado pelo documento salvo no Firestore,
 * e não por uma escolha manual na tela — isso impede que um cliente
 * se autodeclare administrador ao preencher o formulário.
 */
export async function loginUser(email: string, password: string): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  return fetchUserProfile(credential.user.uid);
}

/**
 * Cria uma nova conta de CLIENTE com os valores iniciais da regra de
 * negócio: role "client", sem dívida, limite padrão e desbloqueado.
 * Não existe fluxo de cadastro de administrador na interface.
 */
export async function registerUser(name: string, email: string, password: string): Promise<User> {
  const credential = await createUserWithEmailAndPassword(auth, email, password);

  await updateProfile(credential.user, { displayName: name });

  // Limite padrão configurado pelo Admin em `settings/store` (R$ 100,00 se não houver).
  const creditLimit = await fetchDefaultCreditLimit();

  await setDoc(doc(db, USERS_COLLECTION, credential.user.uid), {
    uid: credential.user.uid,
    name,
    email,
    phone: '',
    role: 'client',
    currentDebt: 0,
    creditLimit,
    isBlocked: false,
  });

  return fetchUserProfile(credential.user.uid);
}

export async function logoutUser(): Promise<void> {
  await firebaseSignOut(auth);
}
