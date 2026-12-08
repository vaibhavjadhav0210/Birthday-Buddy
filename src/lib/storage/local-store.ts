import type {
  AppNotification,
  BirthdayBuddyBackup,
  BirthdayWish,
  GiftIdea,
  Person,
  ReminderPreference,
  UserSettings,
} from '@/types';
import { createDefaultSettings, createDemoSeedData } from '@/lib/demo-data';

const DB_NAME = 'birthday-buddy-db';
const DB_VERSION = 1;
const STORE_NAME = 'state';
const STATE_KEY = 'app-state';
const LS_KEY = 'birthday-buddy-state-v1';

export interface LocalAppState {
  initialized: boolean;
  settings: UserSettings;
  people: Person[];
  reminderPreferences: ReminderPreference[];
  giftIdeas: GiftIdea[];
  birthdayWishes: BirthdayWish[];
  notifications: AppNotification[];
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadLocalState(): Promise<LocalAppState> {
  const db = await openDatabase();
  if (db) {
    const fromIdb = await new Promise<LocalAppState | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(STATE_KEY);
        req.onsuccess = () => resolve((req.result as LocalAppState) ?? null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    if (fromIdb && fromIdb.initialized) {
      return fromIdb;
    }
  }

  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as LocalAppState;
        if (parsed && parsed.initialized) {
          return parsed;
        }
      }
    } catch {
      // ignore parse errors
    }
  }

  // First-time initialization: seed realistic demo data
  const settings = createDefaultSettings('local-user');
  const demo = createDemoSeedData('local-user', settings.timezone);
  const initialState: LocalAppState = {
    initialized: true,
    settings,
    ...demo,
  };
  await saveLocalState(initialState);
  return initialState;
}

export async function saveLocalState(state: LocalAppState): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify(state));
  } catch {
    // localStorage quota exceeded (e.g., large images); IndexedDB still stores it
  }

  const db = await openDatabase();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.put(state, STATE_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
}

export function exportBackupPayload(state: LocalAppState): BirthdayBuddyBackup {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: state.settings,
    people: state.people,
    reminderPreferences: state.reminderPreferences,
    giftIdeas: state.giftIdeas,
    birthdayWishes: state.birthdayWishes,
    notifications: state.notifications,
  };
}

/**
 * Compresses an uploaded image file to a clean 400x400 JPEG data URL
 * so profile photos persist reliably in IndexedDB/localStorage or upload fast.
 */
export async function compressImageToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please upload a valid image file (PNG, JPG, WebP).');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Image size must be under 10 MB.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxDim = 400;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
