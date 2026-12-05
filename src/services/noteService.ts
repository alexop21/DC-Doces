/**
 * services/noteService.ts
 * Anotações operacionais do Admin (coleção `notes`).
 * { id, type: sugestao|compra|ingrediente|geral, text, createdAt }
 */
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { Note, NoteType } from '../types';

export const NOTES_COLLECTION = 'notes';

export async function fetchNotes(): Promise<Note[]> {
  const snapshot = await getDocs(query(collection(db, NOTES_COLLECTION), orderBy('createdAt', 'desc')));

  return snapshot.docs.map((d) => {
    const data = d.data({ serverTimestamps: 'estimate' });
    return {
      id: d.id,
      type: data.type,
      text: data.text,
      createdAt: (data.createdAt as Timestamp).toDate(),
    } as Note;
  });
}

export async function createNote(type: NoteType, text: string): Promise<void> {
  const ref = doc(collection(db, NOTES_COLLECTION));
  await setDoc(ref, { id: ref.id, type, text, createdAt: serverTimestamp() });
}

export async function deleteNote(id: string): Promise<void> {
  await deleteDoc(doc(db, NOTES_COLLECTION, id));
}
