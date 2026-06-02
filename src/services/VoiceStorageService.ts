/**
 * VoiceStorageService Interface
 *
 * Abstracts voice note binary storage behind a pluggable provider.
 * The current implementation stores blobs locally in the browser (IndexedDB with memory Map fallback).
 * A future Firebase Storage or S3 provider can replace LocalVoiceStorageProvider
 * without changing any chat UI code.
 */
export interface VoiceStorageService {
  /** Upload a voice Blob and return a unique identifier. */
  uploadVoice(blob: Blob): Promise<string>;

  /** Retrieve a stored voice Blob by its identifier. Returns undefined if unavailable. */
  getVoice(id: string): Promise<Blob | undefined>;

  /** Permanently delete a stored voice Blob. */
  deleteVoice(id: string): Promise<void>;
}

/**
 * Robust IndexedDB provider with an in-memory Map fallback.
 * Survives page refreshes, tab closures, and supports multi-tab operator chats.
 */
class LocalVoiceStorageProvider implements VoiceStorageService {
  private dbName = 'munt-voice-notes-db';
  private storeName = 'audio-blobs';
  private memStorage = new Map<string, Blob>();
  private dbPromise: Promise<IDBDatabase> | null = null;

  constructor() {
    // Warm up the IndexedDB connection proactively
    if (typeof window !== 'undefined' && window.indexedDB) {
      this.initDB().catch((err) => {
        console.warn('[MUN-T LocalVoiceStorage] IndexedDB warm-up failed, falling back to memory Map:', err);
      });
    }
  }

  private initDB(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(this.dbName, 1);

      request.onupgradeneeded = (e: any) => {
        const db = e.target.result as IDBDatabase;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName);
        }
      };

      request.onsuccess = (e: any) => {
        resolve(e.target.result as IDBDatabase);
      };

      request.onerror = (e: any) => {
        reject(e.target.error || new Error('Failed to open database'));
      };
    });

    return this.dbPromise;
  }

  async uploadVoice(blob: Blob): Promise<string> {
    const id = crypto.randomUUID();

    // 1. Always store in-memory first for instant sync
    this.memStorage.set(id, blob);

    // 2. Try persisting to IndexedDB asynchronously
    try {
      const db = await this.initDB();
      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction([this.storeName], 'readwrite');
        const store = transaction.objectStore(this.storeName);
        const request = store.put(blob, id);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    } catch (err) {
      console.warn('[MUN-T LocalVoiceStorage] Put operation failed, relying on memory fallback:', err);
    }

    return id;
  }

  async getVoice(id: string): Promise<Blob | undefined> {
    // 1. Check in-memory Map first (very fast)
    if (this.memStorage.has(id)) {
      return this.memStorage.get(id);
    }

    // 2. Query IndexedDB if available
    try {
      const db = await this.initDB();
      const blob = await new Promise<Blob | undefined>((resolve, reject) => {
        const transaction = db.transaction([this.storeName], 'readonly');
        const store = transaction.objectStore(this.storeName);
        const request = store.get(id);
        request.onsuccess = () => resolve(request.result as Blob | undefined);
        request.onerror = () => reject(request.error);
      });

      if (blob) {
        // Cache back in memory for subsequent reads
        this.memStorage.set(id, blob);
        return blob;
      }
    } catch (err) {
      console.warn('[MUN-T LocalVoiceStorage] Get operation failed, checking memory fallback:', err);
    }

    return undefined;
  }

  async deleteVoice(id: string): Promise<void> {
    this.memStorage.delete(id);

    try {
      const db = await this.initDB();
      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction([this.storeName], 'readwrite');
        const store = transaction.objectStore(this.storeName);
        const request = store.delete(id);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    } catch (err) {
      console.warn('[MUN-T LocalVoiceStorage] Delete operation failed:', err);
    }
  }
}

// Export a singleton that can be imported throughout the app.
export const voiceStorage: VoiceStorageService = new LocalVoiceStorageProvider();
