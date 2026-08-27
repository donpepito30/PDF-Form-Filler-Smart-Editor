/**
 * IndexedDB Persistent Storage for Loaded PDF Documents and Edits
 * Ensures user-uploaded files, form values, and smart overlays are preserved
 * across page refreshes, tab switches, and hot reloads without detaching buffers.
 */

import { AcroFormField, SmartOverlay } from '../types/pdf';

const DB_NAME = 'pdf_editor_workspace_db';
const DB_VERSION = 1;
const STORE_NAME = 'active_document_store';
const DOC_KEY = 'current_active_document';

export interface StoredPdfData {
  bytes: Uint8Array;
  fileName: string;
  acroFields?: AcroFormField[];
  overlays?: SmartOverlay[];
  updatedAt: number;
}

function isBufferDetached(buffer: ArrayBuffer | undefined): boolean {
  if (!buffer) return true;
  try {
    return buffer.byteLength === 0 || Boolean((buffer as any).detached);
  } catch {
    return true;
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB is not supported in this environment'));
      return;
    }

    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error('IndexedDB open request blocked'));
    } catch (e) {
      reject(e);
    }
  });
}

/**
 * Saves the current PDF and its editing state to IndexedDB safely
 */
export async function saveStoredPdf(
  bytes: Uint8Array,
  fileName: string,
  acroFields?: AcroFormField[],
  overlays?: SmartOverlay[]
): Promise<void> {
  try {
    if (!bytes || bytes.length === 0) return;
    if (isBufferDetached(bytes.buffer)) {
      console.warn('Cannot save detached ArrayBuffer to IndexedDB');
      return;
    }

    // Always create a clean isolated fresh copy so StructuredClone never fails
    const safeBytes = new Uint8Array(bytes.slice());

    const db = await openDatabase();
    return new Promise((resolve) => {
      try {
        const transaction = db.transaction(STORE_NAME, 'readwrite');
        const store = transaction.objectStore(STORE_NAME);

        const data: StoredPdfData = {
          bytes: safeBytes,
          fileName: fileName || 'document.pdf',
          acroFields: Array.isArray(acroFields) ? JSON.parse(JSON.stringify(acroFields)) : [],
          overlays: Array.isArray(overlays) ? JSON.parse(JSON.stringify(overlays)) : [],
          updatedAt: Date.now(),
        };

        const request = store.put(data, DOC_KEY);
        request.onsuccess = () => resolve();
        request.onerror = (e) => {
          console.warn('IndexedDB put error:', request.error || e);
          resolve();
        };
        transaction.onerror = (e) => {
          console.warn('IndexedDB transaction error:', transaction.error || e);
          resolve();
        };
        transaction.onabort = () => {
          resolve();
        };
      } catch (err) {
        console.warn('Error during IndexedDB transaction execution:', err);
        resolve();
      }
    });
  } catch (err) {
    console.warn('Could not save PDF to IndexedDB:', err);
  }
}

/**
 * Retrieves the previously saved PDF and state from IndexedDB
 */
export async function getStoredPdf(): Promise<StoredPdfData | null> {
  try {
    const db = await openDatabase();
    return new Promise((resolve) => {
      try {
        const transaction = db.transaction(STORE_NAME, 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(DOC_KEY);

        request.onsuccess = () => {
          const result = request.result as StoredPdfData | undefined;
          if (
            result &&
            result.bytes &&
            result.bytes.length > 0 &&
            !isBufferDetached(result.bytes.buffer)
          ) {
            // Re-wrap in fresh Uint8Array to guarantee buffer integrity
            const safeBytes = new Uint8Array(result.bytes.slice());
            resolve({
              ...result,
              bytes: safeBytes,
            });
          } else {
            resolve(null);
          }
        };

        request.onerror = () => {
          resolve(null);
        };
        transaction.onerror = () => {
          resolve(null);
        };
        transaction.onabort = () => {
          resolve(null);
        };
      } catch {
        resolve(null);
      }
    });
  } catch (err) {
    console.warn('Could not read PDF from IndexedDB:', err);
    return null;
  }
}

/**
 * Clears the stored active document
 */
export async function clearStoredPdf(): Promise<void> {
  try {
    const db = await openDatabase();
    return new Promise((resolve) => {
      try {
        const transaction = db.transaction(STORE_NAME, 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.delete(DOC_KEY);

        request.onsuccess = () => resolve();
        request.onerror = () => resolve();
        transaction.onerror = () => resolve();
        transaction.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  } catch (err) {
    console.warn('Could not clear PDF in IndexedDB:', err);
  }
}
