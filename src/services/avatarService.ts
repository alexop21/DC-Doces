/**
 * services/avatarService.ts
 * Foto de perfil (Cliente e Admin).
 *
 * 1. Redimensiona no navegador (256×256 JPEG, ~20 KB) — nunca envia a foto original.
 * 2. Tenta o Firebase Storage em `avatars/{uid}` e grava a URL em `users/{uid}.photoURL`.
 * 3. Fallback seguro: se o Storage não estiver habilitado/publicado, grava uma miniatura
 *    128×128 como data URL no próprio `photoURL` (cabe folgado no limite de 1 MB do documento).
 */
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { doc, updateDoc } from 'firebase/firestore';
import { db, storage } from './firebase';
import { USERS_COLLECTION } from './authService';

export const MAX_AVATAR_FILE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export type AvatarErrorCode = 'invalid-type' | 'too-large' | 'unreadable';

export class AvatarError extends Error {
  code: AvatarErrorCode;

  constructor(code: AvatarErrorCode) {
    super(code);
    this.code = code;
  }
}

/** Recorta o centro (quadrado) e reduz para `size`×`size`. */
function renderSquare(image: HTMLImageElement, size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  const side = Math.min(image.naturalWidth, image.naturalHeight);
  const sx = (image.naturalWidth - side) / 2;
  const sy = (image.naturalHeight - side) / 2;

  const context = canvas.getContext('2d');
  if (!context) throw new AvatarError('unreadable');
  context.fillStyle = '#fff'; // PNG transparente -> fundo branco no JPEG
  context.fillRect(0, 0, size, size);
  context.drawImage(image, sx, sy, side, side, 0, 0, size, size);
  return canvas;
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new AvatarError('unreadable'));
    };
    image.src = url;
  });
}

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new AvatarError('unreadable'))), 'image/jpeg', quality)
  );
}

export function validateAvatarFile(file: File): void {
  if (!ACCEPTED_TYPES.includes(file.type)) throw new AvatarError('invalid-type');
  if (file.size > MAX_AVATAR_FILE_BYTES) throw new AvatarError('too-large');
}

export interface AvatarResult {
  photoURL: string;
  /** Onde a foto foi guardada. */
  storedIn: 'storage' | 'inline';
}

export async function uploadAvatar(uid: string, file: File): Promise<AvatarResult> {
  validateAvatarFile(file);
  const image = await loadImage(file);

  let result: AvatarResult;
  try {
    const blob = await toBlob(renderSquare(image, 256), 0.85);
    const objectRef = ref(storage, `avatars/${uid}`);
    await uploadBytes(objectRef, blob, { contentType: 'image/jpeg' });
    const url = await getDownloadURL(objectRef);
    // O caminho é fixo (avatars/{uid}); o parâmetro evita o navegador mostrar a foto antiga em cache.
    result = { photoURL: `${url}${url.includes('?') ? '&' : '?'}v=${Date.now()}`, storedIn: 'storage' };
  } catch (error) {
    if (error instanceof AvatarError) throw error;
    // Storage indisponível (não habilitado, regras não publicadas, offline...): fallback inline.
    const small = renderSquare(image, 128).toDataURL('image/jpeg', 0.8);
    result = { photoURL: small, storedIn: 'inline' };
  }

  await updateDoc(doc(db, USERS_COLLECTION, uid), { photoURL: result.photoURL });
  return result;
}

export async function removeAvatar(uid: string): Promise<void> {
  await updateDoc(doc(db, USERS_COLLECTION, uid), { photoURL: '' });
  // Limpeza do arquivo é "melhor esforço": pode nem existir (fallback inline).
  await deleteObject(ref(storage, `avatars/${uid}`)).catch(() => undefined);
}
