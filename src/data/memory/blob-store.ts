/**
 * Armazenamento local de arquivos (IndexedDB), usado só no modo sem
 * servidor. No Supabase, os anexos vão para um bucket privado do Storage.
 */
const DB_NAME = 'psi-anexos';
const STORE = 'arquivos';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => { request.result.createObjectStore(STORE); };
    request.onsuccess = () => { resolve(request.result); };
    request.onerror = () => { reject(request.error ?? new Error('Falha ao abrir o armazenamento local.')); };
  });
}

function run<T>(mode: IDBTransactionMode, op: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then((db) => new Promise<T>((resolve, reject) => {
    const request = op(db.transaction(STORE, mode).objectStore(STORE));
    request.onsuccess = () => { resolve(request.result); };
    request.onerror = () => { reject(request.error ?? new Error('Falha no armazenamento local.')); };
  }));
}

export async function putBlob(key: string, blob: Blob): Promise<void> {
  await run('readwrite', (s) => s.put(blob, key));
}

export async function getBlob(key: string): Promise<Blob | null> {
  const value: unknown = await run('readonly', (s) => s.get(key));
  return value instanceof Blob ? value : null;
}
