/**
 * services/settingsService.ts
 * Configurações da loja: documento único `settings/store`.
 */
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { StoreSettings } from '../types';
import { dataCache } from './cache';
import { DEFAULT_CREDIT_LIMIT, DEFAULT_STORE_NAME } from '../utils/business';

export const SETTINGS_COLLECTION = 'settings';
const STORE_DOC = 'store';

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: DEFAULT_STORE_NAME,
  defaultCreditLimit: DEFAULT_CREDIT_LIMIT,
  themeId: 'classic',
};

const storeRef = () => doc(db, SETTINGS_COLLECTION, STORE_DOC);

/** Mescla o documento (pode estar incompleto ou ausente) com os padrões. */
function withDefaults(data: Partial<StoreSettings> | undefined): StoreSettings {
  return { ...DEFAULT_STORE_SETTINGS, ...(data ?? {}) };
}

export async function fetchStoreSettings(): Promise<StoreSettings> {
  const snap = await getDoc(storeRef());
  return withDefaults(snap.data() as Partial<StoreSettings>);
}

/** Usado no cadastro de cliente para aplicar o limite padrão vigente. */
export async function fetchDefaultCreditLimit(): Promise<number> {
  try {
    const snap = await getDoc(storeRef());
    return withDefaults(snap.data() as Partial<StoreSettings>).defaultCreditLimit;
  } catch {
    return DEFAULT_CREDIT_LIMIT;
  }
}

export async function saveStoreSettings(settings: StoreSettings): Promise<void> {
  await setDoc(storeRef(), settings, { merge: true });
  dataCache.set('settings', settings); // o app inteiro passa a usar o valor salvo, sem reler
}
