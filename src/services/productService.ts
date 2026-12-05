/**
 * services/productService.ts
 * Acesso à coleção `products` (cardápio).
 */
import {
  collection,
  deleteDoc,
  doc,
  increment,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { Product } from '../types';
import { normalizeCategory } from '../utils/business';

export const PRODUCTS_COLLECTION = 'products';

/** Lê o cardápio uma vez, em ordem alfabética (não exige índice composto). */
export async function fetchProducts(): Promise<Product[]> {
  const snapshot = await getDocs(query(collection(db, PRODUCTS_COLLECTION), orderBy('name')));

  return snapshot.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      name: data.name,
      category: normalizeCategory(data.category),
      description: data.description ?? '',
      price: data.price,
      stock: data.stock,
      emoji: data.emoji,
    };
  });
}

/** Cria um produto (uso do Admin). O campo `id` espelha o id do documento. */
export async function createProduct(data: Omit<Product, 'id'>): Promise<string> {
  const ref = doc(collection(db, PRODUCTS_COLLECTION));
  await setDoc(ref, { id: ref.id, ...data });
  return ref.id;
}

/** Edita os dados de um item (nome, emoji, descrição, preço, estoque). */
export async function updateProduct(id: string, data: Omit<Product, 'id'>): Promise<void> {
  await updateDoc(doc(db, PRODUCTS_COLLECTION, id), data);
}

/** Stepper de estoque (+1 / -1). `increment` é atômico: cliques rápidos não se atropelam. */
export async function adjustStock(id: string, delta: 1 | -1): Promise<void> {
  await updateDoc(doc(db, PRODUCTS_COLLECTION, id), { stock: increment(delta) });
}

export async function deleteProduct(id: string): Promise<void> {
  await deleteDoc(doc(db, PRODUCTS_COLLECTION, id));
}
