/**
 * services/firebase.ts
 * Inicialização do Firebase App, Auth e Firestore.
 *
 * IMPORTANTE: nenhuma credencial é definida aqui. Todas as chaves vêm
 * de variáveis de ambiente (.env), que NÃO devem ser commitadas no
 * repositório. Veja o arquivo `.env.example` na raiz do projeto.
 */
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const firebaseApp = initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);
export const storage = getStorage(firebaseApp);

// Se o Storage não estiver habilitado, falha rápido (o avatar cai no fallback inline).
storage.maxUploadRetryTime = 15000;
storage.maxOperationRetryTime = 15000;
