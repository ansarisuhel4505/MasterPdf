// Client-side IndexedDB handoff for 1-Click Tool Chaining ("Continue to Next Tool")
// Files stay 100% on the user's device — zero server upload needed between tools.

const DB_NAME = 'masterpdf_toolchain_db';
const DB_VERSION = 1;
const STORE_NAME = 'handoff';
const HANDOFF_KEY = 'latest_file';
const HANDOFF_TTL_MS = 15 * 60 * 1000; // 15 minutes

function openChainDb() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Could not open IndexedDB.'));
  });
}

export async function saveChainFile(blobOrFile, fileName, sourceTool = '') {
  if (!blobOrFile) throw new Error('No file provided to handoff.');
  const db = await openChainDb();
  const safeName =
    String(fileName || blobOrFile.name || 'MasterPdf_Document.pdf').trim() ||
    'MasterPdf_Document.pdf';
  const mimeType =
    blobOrFile.type ||
    (safeName.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream');

  const record = {
    blob: blobOrFile,
    name: safeName,
    type: mimeType,
    size: blobOrFile.size || 0,
    sourceTool,
    createdAt: Date.now(),
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record, HANDOFF_KEY);
    tx.oncomplete = () => {
      db.close();
      resolve(true);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('Failed to save file for chaining.'));
    };
  });
}

export async function consumeChainFile() {
  try {
    const db = await openChainDb();
    const record = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const getReq = tx.objectStore(STORE_NAME).get(HANDOFF_KEY);
      getReq.onsuccess = () => resolve(getReq.result || null);
      getReq.onerror = () => reject(getReq.error);
    });

    // Clear immediately so refreshing the page does not re-import stale files
    await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(HANDOFF_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();

    if (!record || !record.blob) return null;
    if (Date.now() - (record.createdAt || 0) > HANDOFF_TTL_MS) return null;

    const file = new File([record.blob], record.name || 'document.pdf', {
      type: record.type || 'application/pdf',
      lastModified: record.createdAt || Date.now(),
    });

    return {
      file,
      sourceTool: record.sourceTool || '',
    };
  } catch {
    return null;
  }
}
