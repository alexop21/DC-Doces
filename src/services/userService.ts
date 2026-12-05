/**
 * services/userService.ts
 * Edição dos dados da própria conta (Configurações do cliente).
 * Só `name` e `phone` são graváveis pelo cliente — saldo, limite, bloqueio
 * e role são protegidos pelas Regras de Segurança (ver firestore.rules).
 */
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import { collection, doc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import { auth, db } from './firebase';
import { USERS_COLLECTION } from './authService';
import { User } from '../types';

export async function updateClientProfile(uid: string, data: { name: string; phone: string }): Promise<void> {
  await updateDoc(doc(db, USERS_COLLECTION, uid), {
    name: data.name,
    phone: data.phone,
  });

  if (auth.currentUser) {
    await updateProfile(auth.currentUser, { displayName: data.name });
  }
}

/**
 * Troca a senha. O Firebase exige login recente para essa operação,
 * por isso reautenticamos com a senha atual antes.
 */
export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  const current = auth.currentUser;
  if (!current || !current.email) throw new Error('no-session');

  const credential = EmailAuthProvider.credential(current.email, currentPassword);
  await reauthenticateWithCredential(current, credential);
  await updatePassword(current, newPassword);
}

/** Atualiza só o nome (Configurações do Admin) e o displayName do Auth. */
export async function updateUserName(uid: string, name: string): Promise<void> {
  await updateDoc(doc(db, USERS_COLLECTION, uid), { name });
  if (auth.currentUser) await updateProfile(auth.currentUser, { displayName: name });
}

/** Todos os clientes (Admin): base do painel de inadimplência, ranking e relatório. */
export async function fetchClients(): Promise<User[]> {
  const snapshot = await getDocs(query(collection(db, USERS_COLLECTION), where('role', '==', 'client')));
  return snapshot.docs.map((d) => d.data() as User);
}
