// IndexedDB storage: the list survives reloads, restarts and offline mode.
const DB_NAME = 'shoppingDB';
const DB_VERSION = 1;

let dbPromise;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('items')) {
        const store = db.createObjectStore('items', { keyPath: 'id' });
        store.createIndex('category', 'category');
      }
      if (!db.objectStoreNames.contains('meta')) {
        db.createObjectStore('meta', { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

function run(storeName, mode, action) {
  return openDB().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const result = action(tx.objectStore(storeName));
    tx.oncomplete = () => resolve(result?.result ?? result);
    tx.onerror = () => reject(tx.error);
  }));
}

export const getAllItems = () => run('items', 'readonly', (s) => s.getAll());
export const putItem = (item) => run('items', 'readwrite', (s) => s.put(item));
export const deleteItem = (id) => run('items', 'readwrite', (s) => s.delete(id));
export const clearBought = (ids) => run('items', 'readwrite', (s) => ids.forEach((id) => s.delete(id)));

export const getMeta = (key) => run('meta', 'readonly', (s) => s.get(key)).then((r) => r?.value);
export const setMeta = (key, value) => run('meta', 'readwrite', (s) => s.put({ key, value }));
