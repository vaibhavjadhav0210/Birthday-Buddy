'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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
import {
  compressImageToDataUrl,
  loadLocalState,
  saveLocalState,
  type LocalAppState,
} from '@/lib/storage/local-store';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import {
  fetchAllSupabaseData,
  uploadAvatarToSupabase,
} from '@/lib/storage/supabase-store';
import { evaluateDueReminders } from '@/lib/notifications-engine';
import type { PersonFormValues, GiftFormValues, WishFormValues } from '@/lib/validation';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'success' | 'error';
}

interface BirthdayContextValue {
  mode: 'local' | 'supabase';
  user: { id: string; email?: string | null } | null;
  loading: boolean;
  settings: UserSettings;
  people: Person[];
  reminderPreferences: ReminderPreference[];
  giftIdeas: GiftIdea[];
  birthdayWishes: BirthdayWish[];
  notifications: AppNotification[];
  unreadNotificationCount: number;
  hasDemoData: boolean;
  toasts: ToastItem[];
  showToast: (
    title: string,
    description?: string,
    variant?: ToastItem['variant']
  ) => void;
  dismissToast: (id: string) => void;

  // People CRUD
  addPerson: (values: PersonFormValues) => Promise<Person>;
  updatePerson: (id: string, values: Partial<PersonFormValues>) => Promise<void>;
  deletePerson: (id: string) => Promise<void>;
  toggleFavourite: (id: string) => Promise<void>;
  uploadPhoto: (file: File) => Promise<string>;

  // Reminder Preferences
  upsertReminderPreference: (
    personId: string,
    patch: Partial<Omit<ReminderPreference, 'id' | 'userId' | 'personId' | 'createdAt' | 'updatedAt'>>
  ) => Promise<void>;

  // Gifts CRUD
  addGiftIdea: (values: GiftFormValues) => Promise<GiftIdea>;
  updateGiftIdea: (id: string, patch: Partial<GiftIdea>) => Promise<void>;
  deleteGiftIdea: (id: string) => Promise<void>;

  // Wishes CRUD
  addWish: (values: WishFormValues) => Promise<BirthdayWish>;
  updateWish: (id: string, patch: Partial<BirthdayWish>) => Promise<void>;
  deleteWish: (id: string) => Promise<void>;

  // Notifications
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  runReminderCheckNow: () => Promise<number>;
  triggerTestNotification: () => Promise<{ browserShown: boolean; reason?: string }>;

  // Settings & Data Management
  updateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  removeDemoData: () => Promise<void>;
  restoreDemoData: () => Promise<void>;
  importBackup: (backup: BirthdayBuddyBackup) => Promise<void>;
  importPeopleFromCsv: (csvText: string) => Promise<number>;
  clearAllData: () => Promise<void>;
  signOut: () => Promise<void>;
}

const BirthdayContext = createContext<BirthdayContextValue | null>(null);

function makeId(prefix: string = 'id'): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function BirthdayProvider({ children }: { children: React.ReactNode }) {
  const supabaseEnabled = isSupabaseConfigured();
  const [mode] = useState<'local' | 'supabase'>(
    supabaseEnabled ? 'supabase' : 'local'
  );
  const [user, setUser] = useState<{ id: string; email?: string | null } | null>(
    supabaseEnabled ? null : { id: 'local-user', email: null }
  );
  const [loading, setLoading] = useState(true);

  const [settings, setSettings] = useState<UserSettings>(() =>
    createDefaultSettings('local-user')
  );
  const [people, setPeople] = useState<Person[]>([]);
  const [reminderPreferences, setReminderPreferences] = useState<
    ReminderPreference[]
  >([]);
  const [giftIdeas, setGiftIdeas] = useState<GiftIdea[]>([]);
  const [birthdayWishes, setBirthdayWishes] = useState<BirthdayWish[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const stateRef = useRef({
    settings,
    people,
    reminderPreferences,
    giftIdeas,
    birthdayWishes,
    notifications,
  });
  stateRef.current = {
    settings,
    people,
    reminderPreferences,
    giftIdeas,
    birthdayWishes,
    notifications,
  };

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (
      title: string,
      description?: string,
      variant: ToastItem['variant'] = 'default'
    ) => {
      const id = makeId('toast');
      setToasts((prev) => [...prev, { id, title, description, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  // Persist local state whenever in local mode
  const persistLocal = useCallback(
    async (next: Omit<LocalAppState, 'initialized'>) => {
      if (mode !== 'local') return;
      await saveLocalState({
        initialized: true,
        ...next,
      });
    },
    [mode]
  );

  // Initial load
  useEffect(() => {
    let active = true;

    async function init() {
      if (mode === 'local') {
        const loaded = await loadLocalState();
        if (!active) return;
        setSettings(loaded.settings);
        setPeople(loaded.people);
        setReminderPreferences(loaded.reminderPreferences);
        setGiftIdeas(loaded.giftIdeas);
        setBirthdayWishes(loaded.birthdayWishes);
        setNotifications(loaded.notifications);
        setLoading(false);
        return;
      }

      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        setLoading(false);
        return;
      }

      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (!authUser) {
        setUser(null);
        setLoading(false);
        return;
      }

      setUser({ id: authUser.id, email: authUser.email });
      try {
        const data = await fetchAllSupabaseData(supabase, authUser.id);
        if (!active) return;
        setSettings(data.settings);
        setPeople(data.people);
        setReminderPreferences(data.reminderPreferences);
        setGiftIdeas(data.giftIdeas);
        setBirthdayWishes(data.birthdayWishes);
        setNotifications(data.notifications);
      } catch (err) {
        console.error('Supabase fetch error:', err);
        showToast(
          'Could not load data',
          err instanceof Error ? err.message : 'Check Supabase connection',
          'error'
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    init();
    return () => {
      active = false;
    };
  }, [mode, showToast]);

  // Apply theme & accent color to <html>
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const prefersDark =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark =
      settings.theme === 'dark' ||
      (settings.theme === 'system' && prefersDark);

    root.classList.toggle('dark', isDark);
    root.setAttribute('data-accent', settings.accentColor || 'lavender');
  }, [settings.theme, settings.accentColor]);

  // Register Service Worker for Web Push & PWA
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore SW registration issues in restricted environments
      });
    }
  }, []);

  // Evaluate due reminders on load and every 5 minutes
  const runReminderCheckNow = useCallback(async (): Promise<number> => {
    const cur = stateRef.current;
    if (cur.people.length === 0) return 0;

    const due = evaluateDueReminders({
      people: cur.people,
      reminderPreferences: cur.reminderPreferences,
      existingNotifications: cur.notifications,
      settings: cur.settings,
    });

    if (due.length === 0) return 0;

    const nextNotifications = [...due, ...cur.notifications];
    setNotifications(nextNotifications);

    if (mode === 'local') {
      await persistLocal({
        ...cur,
        notifications: nextNotifications,
      });
    } else if (user) {
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        await supabase.from('notifications').upsert(
          due.map((n) => ({
            id: n.id,
            user_id: user.id,
            person_id: n.personId,
            days_before: n.daysBefore,
            target_year: n.targetYear,
            dedupe_key: n.dedupeKey,
            title: n.title,
            body: n.body,
            channel: n.channel,
            delivery_status: n.deliveryStatus,
            is_read: n.isRead,
            scheduled_for: n.scheduledFor,
            delivered_at: n.deliveredAt,
          })),
          { onConflict: 'user_id,dedupe_key', ignoreDuplicates: true }
        );
      }
    }

    // If browser notification permission is granted, show native notification too
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      for (const n of due.slice(0, 3)) {
        try {
          new Notification(n.title, {
            body: n.body,
            icon: '/icon.svg',
            silent: !cur.settings.soundEnabled,
          });
        } catch {
          // ignore
        }
      }
    }

    return due.length;
  }, [mode, persistLocal, user]);

  useEffect(() => {
    if (loading) return;
    runReminderCheckNow();
    const timer = setInterval(() => {
      runReminderCheckNow();
    }, 5 * 60 * 1000);
    return () => clearInterval(timer);
  }, [loading, runReminderCheckNow]);

  // People CRUD
  const addPerson = useCallback(
    async (values: PersonFormValues): Promise<Person> => {
      const now = new Date().toISOString();
      const userId = user?.id ?? 'local-user';
      const newPerson: Person = {
        id: makeId('person'),
        userId,
        fullName: values.fullName.trim(),
        photoUrl: values.photoUrl ?? null,
        birthMonth: values.birthMonth,
        birthDay: values.birthDay,
        birthYear: values.birthYear ?? null,
        relationship: values.relationship as Person['relationship'],
        phoneCountryCode: values.phoneCountryCode || '+91',
        phoneNumber: values.phoneNumber?.trim() || null,
        email: values.email?.trim() || null,
        city: values.city?.trim() || null,
        personalNotes: values.personalNotes?.trim() || null,
        favouriteThings: values.favouriteThings?.trim() || null,
        giftPreferences: values.giftPreferences?.trim() || null,
        importantDetails: values.importantDetails?.trim() || null,
        isFavourite: Boolean(values.isFavourite),
        isDemo: false,
        createdAt: now,
        updatedAt: now,
      };

      const defaultPref: ReminderPreference = {
        id: makeId('rem'),
        userId,
        personId: newPerson.id,
        enabled: true,
        useGlobalDefaults: true,
        reminderDays: stateRef.current.settings.defaultReminderDays,
        notificationTime: stateRef.current.settings.defaultNotificationTime,
        soundEnabled: stateRef.current.settings.soundEnabled,
        createdAt: now,
        updatedAt: now,
      };

      if (mode === 'supabase' && user) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const { error } = await supabase.from('people').insert({
            id: newPerson.id,
            user_id: user.id,
            full_name: newPerson.fullName,
            photo_url: newPerson.photoUrl,
            birth_month: newPerson.birthMonth,
            birth_day: newPerson.birthDay,
            birth_year: newPerson.birthYear,
            relationship: newPerson.relationship,
            phone_country_code: newPerson.phoneCountryCode,
            phone_number: newPerson.phoneNumber,
            email: newPerson.email,
            city: newPerson.city,
            personal_notes: newPerson.personalNotes,
            favourite_things: newPerson.favouriteThings,
            gift_preferences: newPerson.giftPreferences,
            important_details: newPerson.importantDetails,
            is_favourite: newPerson.isFavourite,
            is_demo: false,
          });
          if (error) throw new Error(error.message);

          await supabase.from('reminder_preferences').insert({
            id: defaultPref.id,
            user_id: user.id,
            person_id: newPerson.id,
            enabled: defaultPref.enabled,
            use_global_defaults: defaultPref.useGlobalDefaults,
            reminder_days: defaultPref.reminderDays,
            notification_time: defaultPref.notificationTime,
            sound_enabled: defaultPref.soundEnabled,
          });
        }
      }

      const nextPeople = [...stateRef.current.people, newPerson];
      const nextPrefs = [...stateRef.current.reminderPreferences, defaultPref];
      setPeople(nextPeople);
      setReminderPreferences(nextPrefs);

      await persistLocal({
        ...stateRef.current,
        people: nextPeople,
        reminderPreferences: nextPrefs,
      });

      showToast('Birthday added!', `${newPerson.fullName} has been saved.`, 'success');
      return newPerson;
    },
    [mode, persistLocal, showToast, user]
  );

  const updatePerson = useCallback(
    async (id: string, values: Partial<PersonFormValues>) => {
      const now = new Date().toISOString();
      const nextPeople = stateRef.current.people.map((p) => {
        if (p.id !== id) return p;
        return {
          ...p,
          ...(values.fullName !== undefined ? { fullName: values.fullName.trim() } : {}),
          ...(values.photoUrl !== undefined ? { photoUrl: values.photoUrl } : {}),
          ...(values.birthMonth !== undefined ? { birthMonth: values.birthMonth } : {}),
          ...(values.birthDay !== undefined ? { birthDay: values.birthDay } : {}),
          ...(values.birthYear !== undefined ? { birthYear: values.birthYear ?? null } : {}),
          ...(values.relationship !== undefined
            ? { relationship: values.relationship as Person['relationship'] }
            : {}),
          ...(values.phoneCountryCode !== undefined
            ? { phoneCountryCode: values.phoneCountryCode }
            : {}),
          ...(values.phoneNumber !== undefined
            ? { phoneNumber: values.phoneNumber?.trim() || null }
            : {}),
          ...(values.email !== undefined ? { email: values.email?.trim() || null } : {}),
          ...(values.city !== undefined ? { city: values.city?.trim() || null } : {}),
          ...(values.personalNotes !== undefined
            ? { personalNotes: values.personalNotes?.trim() || null }
            : {}),
          ...(values.favouriteThings !== undefined
            ? { favouriteThings: values.favouriteThings?.trim() || null }
            : {}),
          ...(values.giftPreferences !== undefined
            ? { giftPreferences: values.giftPreferences?.trim() || null }
            : {}),
          ...(values.importantDetails !== undefined
            ? { importantDetails: values.importantDetails?.trim() || null }
            : {}),
          ...(values.isFavourite !== undefined ? { isFavourite: values.isFavourite } : {}),
          updatedAt: now,
        };
      });

      const updated = nextPeople.find((p) => p.id === id);
      if (mode === 'supabase' && user && updated) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const { error } = await supabase
            .from('people')
            .update({
              full_name: updated.fullName,
              photo_url: updated.photoUrl,
              birth_month: updated.birthMonth,
              birth_day: updated.birthDay,
              birth_year: updated.birthYear,
              relationship: updated.relationship,
              phone_country_code: updated.phoneCountryCode,
              phone_number: updated.phoneNumber,
              email: updated.email,
              city: updated.city,
              personal_notes: updated.personalNotes,
              favourite_things: updated.favouriteThings,
              gift_preferences: updated.giftPreferences,
              important_details: updated.importantDetails,
              is_favourite: updated.isFavourite,
            })
            .eq('id', id)
            .eq('user_id', user.id);
          if (error) throw new Error(error.message);
        }
      }

      setPeople(nextPeople);
      await persistLocal({ ...stateRef.current, people: nextPeople });
      showToast('Profile updated', 'Changes saved successfully.', 'success');
    },
    [mode, persistLocal, showToast, user]
  );

  const deletePerson = useCallback(
    async (id: string) => {
      const target = stateRef.current.people.find((p) => p.id === id);
      if (mode === 'supabase' && user) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const { error } = await supabase
            .from('people')
            .delete()
            .eq('id', id)
            .eq('user_id', user.id);
          if (error) throw new Error(error.message);
        }
      }

      const nextPeople = stateRef.current.people.filter((p) => p.id !== id);
      const nextPrefs = stateRef.current.reminderPreferences.filter(
        (rp) => rp.personId !== id
      );
      const nextGifts = stateRef.current.giftIdeas.filter((g) => g.personId !== id);
      const nextWishes = stateRef.current.birthdayWishes.filter(
        (w) => w.personId !== id
      );
      const nextNotifs = stateRef.current.notifications.filter(
        (n) => n.personId !== id
      );

      setPeople(nextPeople);
      setReminderPreferences(nextPrefs);
      setGiftIdeas(nextGifts);
      setBirthdayWishes(nextWishes);
      setNotifications(nextNotifs);

      await persistLocal({
        settings: stateRef.current.settings,
        people: nextPeople,
        reminderPreferences: nextPrefs,
        giftIdeas: nextGifts,
        birthdayWishes: nextWishes,
        notifications: nextNotifs,
      });

      showToast(
        'Person removed',
        target ? `${target.fullName} was deleted.` : undefined,
        'default'
      );
    },
    [mode, persistLocal, showToast, user]
  );

  const toggleFavourite = useCallback(
    async (id: string) => {
      const target = stateRef.current.people.find((p) => p.id === id);
      if (!target) return;
      await updatePerson(id, { isFavourite: !target.isFavourite });
    },
    [updatePerson]
  );

  const uploadPhoto = useCallback(
    async (file: File): Promise<string> => {
      if (mode === 'supabase' && user) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          return uploadAvatarToSupabase(supabase, user.id, file);
        }
      }
      return compressImageToDataUrl(file);
    },
    [mode, user]
  );

  // Reminder Preferences
  const upsertReminderPreference = useCallback(
    async (
      personId: string,
      patch: Partial<
        Omit<
          ReminderPreference,
          'id' | 'userId' | 'personId' | 'createdAt' | 'updatedAt'
        >
      >
    ) => {
      const now = new Date().toISOString();
      const userId = user?.id ?? 'local-user';
      const existing = stateRef.current.reminderPreferences.find(
        (rp) => rp.personId === personId
      );

      const updated: ReminderPreference = existing
        ? { ...existing, ...patch, updatedAt: now }
        : {
            id: makeId('rem'),
            userId,
            personId,
            enabled: patch.enabled ?? true,
            useGlobalDefaults: patch.useGlobalDefaults ?? true,
            reminderDays:
              patch.reminderDays ?? stateRef.current.settings.defaultReminderDays,
            notificationTime:
              patch.notificationTime ??
              stateRef.current.settings.defaultNotificationTime,
            soundEnabled:
              patch.soundEnabled ?? stateRef.current.settings.soundEnabled,
            createdAt: now,
            updatedAt: now,
          };

      if (mode === 'supabase' && user) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const { error } = await supabase.from('reminder_preferences').upsert(
            {
              id: updated.id,
              user_id: user.id,
              person_id: personId,
              enabled: updated.enabled,
              use_global_defaults: updated.useGlobalDefaults,
              reminder_days: updated.reminderDays,
              notification_time: updated.notificationTime,
              sound_enabled: updated.soundEnabled,
            },
            { onConflict: 'person_id' }
          );
          if (error) throw new Error(error.message);
        }
      }

      const nextPrefs = existing
        ? stateRef.current.reminderPreferences.map((rp) =>
            rp.personId === personId ? updated : rp
          )
        : [...stateRef.current.reminderPreferences, updated];

      setReminderPreferences(nextPrefs);
      await persistLocal({ ...stateRef.current, reminderPreferences: nextPrefs });
      showToast('Reminder settings saved', undefined, 'success');
    },
    [mode, persistLocal, showToast, user]
  );

  // Gift Ideas CRUD
  const addGiftIdea = useCallback(
    async (values: GiftFormValues): Promise<GiftIdea> => {
      const now = new Date().toISOString();
      const userId = user?.id ?? 'local-user';
      const newGift: GiftIdea = {
        id: makeId('gift'),
        userId,
        personId: values.isRememberIdea ? null : values.personId || null,
        name: values.name.trim(),
        description: values.description?.trim() || null,
        estimatedPrice: Number(values.estimatedPrice) || 0,
        actualPrice:
          values.actualPrice !== null && values.actualPrice !== undefined
            ? Number(values.actualPrice)
            : null,
        productUrl: values.productUrl?.trim() || null,
        notes: values.notes?.trim() || null,
        status: (values.status as GiftIdea['status']) || 'Idea',
        isRememberIdea: Boolean(values.isRememberIdea),
        targetYear: new Date().getFullYear(),
        createdAt: now,
        updatedAt: now,
      };

      if (mode === 'supabase' && user) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const { error } = await supabase.from('gift_ideas').insert({
            id: newGift.id,
            user_id: user.id,
            person_id: newGift.personId,
            name: newGift.name,
            description: newGift.description,
            estimated_price: newGift.estimatedPrice,
            actual_price: newGift.actualPrice,
            product_url: newGift.productUrl,
            notes: newGift.notes,
            status: newGift.status,
            is_remember_idea: newGift.isRememberIdea,
            target_year: newGift.targetYear,
          });
          if (error) throw new Error(error.message);
        }
      }

      const nextGifts = [newGift, ...stateRef.current.giftIdeas];
      setGiftIdeas(nextGifts);
      await persistLocal({ ...stateRef.current, giftIdeas: nextGifts });
      showToast('Gift idea saved!', newGift.name, 'success');
      return newGift;
    },
    [mode, persistLocal, showToast, user]
  );

  const updateGiftIdea = useCallback(
    async (id: string, patch: Partial<GiftIdea>) => {
      const now = new Date().toISOString();
      const nextGifts = stateRef.current.giftIdeas.map((g) =>
        g.id === id ? { ...g, ...patch, updatedAt: now } : g
      );
      const updated = nextGifts.find((g) => g.id === id);

      if (mode === 'supabase' && user && updated) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const { error } = await supabase
            .from('gift_ideas')
            .update({
              person_id: updated.personId,
              name: updated.name,
              description: updated.description,
              estimated_price: updated.estimatedPrice,
              actual_price: updated.actualPrice,
              product_url: updated.productUrl,
              notes: updated.notes,
              status: updated.status,
              is_remember_idea: updated.isRememberIdea,
            })
            .eq('id', id)
            .eq('user_id', user.id);
          if (error) throw new Error(error.message);
        }
      }

      setGiftIdeas(nextGifts);
      await persistLocal({ ...stateRef.current, giftIdeas: nextGifts });
      showToast('Gift updated', undefined, 'success');
    },
    [mode, persistLocal, showToast, user]
  );

  const deleteGiftIdea = useCallback(
    async (id: string) => {
      if (mode === 'supabase' && user) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const { error } = await supabase
            .from('gift_ideas')
            .delete()
            .eq('id', id)
            .eq('user_id', user.id);
          if (error) throw new Error(error.message);
        }
      }

      const nextGifts = stateRef.current.giftIdeas.filter((g) => g.id !== id);
      setGiftIdeas(nextGifts);
      await persistLocal({ ...stateRef.current, giftIdeas: nextGifts });
      showToast('Gift idea deleted');
    },
    [mode, persistLocal, showToast, user]
  );

  // Birthday Wishes CRUD
  const addWish = useCallback(
    async (values: WishFormValues): Promise<BirthdayWish> => {
      const now = new Date().toISOString();
      const userId = user?.id ?? 'local-user';
      const newWish: BirthdayWish = {
        id: makeId('wish'),
        userId,
        personId: values.personId || null,
        category: values.category as BirthdayWish['category'],
        message: values.message.trim(),
        isSent: false,
        sentAt: null,
        createdAt: now,
        updatedAt: now,
      };

      if (mode === 'supabase' && user) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const { error } = await supabase.from('birthday_wishes').insert({
            id: newWish.id,
            user_id: user.id,
            person_id: newWish.personId,
            category: newWish.category,
            message: newWish.message,
            is_sent: false,
          });
          if (error) throw new Error(error.message);
        }
      }

      const nextWishes = [newWish, ...stateRef.current.birthdayWishes];
      setBirthdayWishes(nextWishes);
      await persistLocal({ ...stateRef.current, birthdayWishes: nextWishes });
      showToast('Birthday wish saved!', undefined, 'success');
      return newWish;
    },
    [mode, persistLocal, showToast, user]
  );

  const updateWish = useCallback(
    async (id: string, patch: Partial<BirthdayWish>) => {
      const now = new Date().toISOString();
      const nextWishes = stateRef.current.birthdayWishes.map((w) =>
        w.id === id ? { ...w, ...patch, updatedAt: now } : w
      );
      const updated = nextWishes.find((w) => w.id === id);

      if (mode === 'supabase' && user && updated) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const { error } = await supabase
            .from('birthday_wishes')
            .update({
              category: updated.category,
              message: updated.message,
              is_sent: updated.isSent,
              sent_at: updated.sentAt,
            })
            .eq('id', id)
            .eq('user_id', user.id);
          if (error) throw new Error(error.message);
        }
      }

      setBirthdayWishes(nextWishes);
      await persistLocal({ ...stateRef.current, birthdayWishes: nextWishes });
    },
    [mode, persistLocal, user]
  );

  const deleteWish = useCallback(
    async (id: string) => {
      if (mode === 'supabase' && user) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const { error } = await supabase
            .from('birthday_wishes')
            .delete()
            .eq('id', id)
            .eq('user_id', user.id);
          if (error) throw new Error(error.message);
        }
      }
      const nextWishes = stateRef.current.birthdayWishes.filter((w) => w.id !== id);
      setBirthdayWishes(nextWishes);
      await persistLocal({ ...stateRef.current, birthdayWishes: nextWishes });
      showToast('Wish deleted');
    },
    [mode, persistLocal, showToast, user]
  );

  // Notifications
  const markNotificationRead = useCallback(
    async (id: string) => {
      const nextNotifs = stateRef.current.notifications.map((n) =>
        n.id === id ? { ...n, isRead: true } : n
      );
      setNotifications(nextNotifs);
      if (mode === 'supabase' && user) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          await supabase
            .from('notifications')
            .update({ is_read: true })
            .eq('id', id)
            .eq('user_id', user.id);
        }
      }
      await persistLocal({ ...stateRef.current, notifications: nextNotifs });
    },
    [mode, persistLocal, user]
  );

  const markAllNotificationsRead = useCallback(async () => {
    const nextNotifs = stateRef.current.notifications.map((n) => ({
      ...n,
      isRead: true,
    }));
    setNotifications(nextNotifs);
    if (mode === 'supabase' && user) {
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        await supabase
          .from('notifications')
          .update({ is_read: true })
          .eq('user_id', user.id);
      }
    }
    await persistLocal({ ...stateRef.current, notifications: nextNotifs });
    showToast('All notifications marked as read');
  }, [mode, persistLocal, showToast, user]);

  const deleteNotification = useCallback(
    async (id: string) => {
      const nextNotifs = stateRef.current.notifications.filter((n) => n.id !== id);
      setNotifications(nextNotifs);
      if (mode === 'supabase' && user) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          await supabase
            .from('notifications')
            .delete()
            .eq('id', id)
            .eq('user_id', user.id);
        }
      }
      await persistLocal({ ...stateRef.current, notifications: nextNotifs });
    },
    [mode, persistLocal, user]
  );

  const triggerTestNotification = useCallback(async (): Promise<{
    browserShown: boolean;
    reason?: string;
  }> => {
    const now = new Date().toISOString();
    const firstPerson = stateRef.current.people[0];
    const testNotif: AppNotification = {
      id: makeId('test-notif'),
      userId: user?.id ?? 'local-user',
      personId: firstPerson?.id ?? 'test',
      daysBefore: 0,
      targetYear: new Date().getFullYear(),
      dedupeKey: `test:${Date.now()}`,
      title: 'Test Birthday Buddy Reminder 🎂',
      body: firstPerson
        ? `Sample alert: ${firstPerson.fullName}'s birthday reminder is working!`
        : 'Your Birthday Buddy notification center is working!',
      channel: 'in_app',
      deliveryStatus: 'in_app_only',
      isRead: false,
      scheduledFor: now,
      deliveredAt: now,
      errorMessage: null,
      createdAt: now,
    };

    const nextNotifs = [testNotif, ...stateRef.current.notifications];
    setNotifications(nextNotifs);
    await persistLocal({ ...stateRef.current, notifications: nextNotifs });

    if (typeof window === 'undefined' || !('Notification' in window)) {
      return {
        browserShown: false,
        reason: 'Browser Notification API is not supported in this browser.',
      };
    }

    if (Notification.permission !== 'granted') {
      return {
        browserShown: false,
        reason: `Browser permission is "${Notification.permission}". Grant permission to see desktop/mobile OS notifications.`,
      };
    }

    try {
      new Notification(testNotif.title, {
        body: testNotif.body,
        icon: '/icon.svg',
      });
      return { browserShown: true };
    } catch (err) {
      return {
        browserShown: false,
        reason:
          err instanceof Error
            ? err.message
            : 'Browser blocked direct notification constructor.',
      };
    }
  }, [persistLocal, user]);

  // Settings & Data Management
  const updateSettings = useCallback(
    async (patch: Partial<UserSettings>) => {
      const now = new Date().toISOString();
      const nextSettings: UserSettings = {
        ...stateRef.current.settings,
        ...patch,
        updatedAt: now,
      };
      setSettings(nextSettings);

      if (mode === 'supabase' && user) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const { error } = await supabase.from('user_settings').upsert({
            user_id: user.id,
            display_name: nextSettings.displayName,
            theme: nextSettings.theme,
            accent_color: nextSettings.accentColor,
            timezone: nextSettings.timezone,
            default_notification_time: nextSettings.defaultNotificationTime,
            default_reminder_days: nextSettings.defaultReminderDays,
            sound_enabled: nextSettings.soundEnabled,
            confetti_enabled: nextSettings.confettiEnabled,
            currency_symbol: nextSettings.currencySymbol,
            monthly_gift_budget: nextSettings.monthlyGiftBudget,
          });
          if (error) throw new Error(error.message);
        }
      }

      await persistLocal({ ...stateRef.current, settings: nextSettings });
      showToast('Settings saved', undefined, 'success');
    },
    [mode, persistLocal, showToast, user]
  );

  const removeDemoData = useCallback(async () => {
    const demoIds = new Set(
      stateRef.current.people.filter((p) => p.isDemo).map((p) => p.id)
    );
    if (mode === 'supabase' && user) {
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        await supabase
          .from('people')
          .delete()
          .eq('user_id', user.id)
          .eq('is_demo', true);
      }
    }

    const nextPeople = stateRef.current.people.filter((p) => !p.isDemo);
    const nextPrefs = stateRef.current.reminderPreferences.filter(
      (rp) => !demoIds.has(rp.personId)
    );
    const nextGifts = stateRef.current.giftIdeas.filter(
      (g) => !g.id.startsWith('demo-') && (!g.personId || !demoIds.has(g.personId))
    );
    const nextWishes = stateRef.current.birthdayWishes.filter(
      (w) => !w.id.startsWith('demo-') && (!w.personId || !demoIds.has(w.personId))
    );
    const nextNotifs = stateRef.current.notifications.filter(
      (n) => !n.id.startsWith('demo-') && !demoIds.has(n.personId)
    );

    setPeople(nextPeople);
    setReminderPreferences(nextPrefs);
    setGiftIdeas(nextGifts);
    setBirthdayWishes(nextWishes);
    setNotifications(nextNotifs);

    await persistLocal({
      settings: stateRef.current.settings,
      people: nextPeople,
      reminderPreferences: nextPrefs,
      giftIdeas: nextGifts,
      birthdayWishes: nextWishes,
      notifications: nextNotifs,
    });
    showToast('Demo data removed', 'Your workspace is now clean.', 'success');
  }, [mode, persistLocal, showToast, user]);

  const restoreDemoData = useCallback(async () => {
    const userId = user?.id ?? 'local-user';
    const seed = createDemoSeedData(userId, stateRef.current.settings.timezone);
    const existingIds = new Set(stateRef.current.people.map((p) => p.id));
    const newPeople = seed.people.filter((p) => !existingIds.has(p.id));
    if (newPeople.length === 0) {
      showToast('Demo data already present');
      return;
    }

    const nextPeople = [...stateRef.current.people, ...newPeople];
    const nextPrefs = [
      ...stateRef.current.reminderPreferences,
      ...seed.reminderPreferences.filter(
        (rp) => !stateRef.current.reminderPreferences.some((e) => e.id === rp.id)
      ),
    ];
    const nextGifts = [
      ...stateRef.current.giftIdeas,
      ...seed.giftIdeas.filter(
        (g) => !stateRef.current.giftIdeas.some((e) => e.id === g.id)
      ),
    ];
    const nextWishes = [
      ...stateRef.current.birthdayWishes,
      ...seed.birthdayWishes.filter(
        (w) => !stateRef.current.birthdayWishes.some((e) => e.id === w.id)
      ),
    ];
    const nextNotifs = [
      ...stateRef.current.notifications,
      ...seed.notifications.filter(
        (n) => !stateRef.current.notifications.some((e) => e.id === n.id)
      ),
    ];

    setPeople(nextPeople);
    setReminderPreferences(nextPrefs);
    setGiftIdeas(nextGifts);
    setBirthdayWishes(nextWishes);
    setNotifications(nextNotifs);

    await persistLocal({
      settings: stateRef.current.settings,
      people: nextPeople,
      reminderPreferences: nextPrefs,
      giftIdeas: nextGifts,
      birthdayWishes: nextWishes,
      notifications: nextNotifs,
    });
    showToast('Demo data loaded', `${newPeople.length} sample birthdays added.`, 'success');
  }, [persistLocal, showToast, user]);

  const importBackup = useCallback(
    async (backup: BirthdayBuddyBackup) => {
      if (!backup || !Array.isArray(backup.people)) {
        throw new Error('Invalid Birthday Buddy backup file.');
      }
      setSettings(backup.settings ?? stateRef.current.settings);
      setPeople(backup.people);
      setReminderPreferences(backup.reminderPreferences ?? []);
      setGiftIdeas(backup.giftIdeas ?? []);
      setBirthdayWishes(backup.birthdayWishes ?? []);
      setNotifications(backup.notifications ?? []);

      await persistLocal({
        settings: backup.settings ?? stateRef.current.settings,
        people: backup.people,
        reminderPreferences: backup.reminderPreferences ?? [],
        giftIdeas: backup.giftIdeas ?? [],
        birthdayWishes: backup.birthdayWishes ?? [],
        notifications: backup.notifications ?? [],
      });
      showToast(
        'Backup restored!',
        `Imported ${backup.people.length} people.`,
        'success'
      );
    },
    [persistLocal, showToast]
  );

  const importPeopleFromCsv = useCallback(
    async (csvText: string): Promise<number> => {
      const lines = csvText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) return 0;

      const parseCsvLine = (line: string): string[] => {
        const result: string[] = [];
        let current = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const ch = line[i];
          if (ch === '"' && line[i + 1] === '"') {
            current += '"';
            i++;
          } else if (ch === '"') {
            inQuotes = !inQuotes;
          } else if (ch === ',' && !inQuotes) {
            result.push(current);
            current = '';
          } else {
            current += ch;
          }
        }
        result.push(current);
        return result;
      };

      const headers = parseCsvLine(lines[0]).map((h) => h.trim());
      const idx = (name: string) => headers.indexOf(name);
      let imported = 0;

      for (let i = 1; i < lines.length; i++) {
        const cols = parseCsvLine(lines[i]);
        const fullName = cols[idx('fullName')]?.trim();
        const birthMonth = Number(cols[idx('birthMonth')]);
        const birthDay = Number(cols[idx('birthDay')]);
        const rawYear = cols[idx('birthYear')]?.trim();
        const birthYear = rawYear ? Number(rawYear) : null;

        if (!fullName || !birthMonth || !birthDay) continue;

        await addPerson({
          fullName,
          birthMonth,
          birthDay,
          birthYear,
          relationship: (cols[idx('relationship')]?.trim() || 'Friend') as Person['relationship'],
          phoneCountryCode: cols[idx('phoneCountryCode')]?.trim() || '+91',
          phoneNumber: cols[idx('phoneNumber')]?.trim() || null,
          email: cols[idx('email')]?.trim() || null,
          city: cols[idx('city')]?.trim() || null,
          personalNotes: cols[idx('personalNotes')]?.trim() || null,
          favouriteThings: cols[idx('favouriteThings')]?.trim() || null,
          giftPreferences: cols[idx('giftPreferences')]?.trim() || null,
          importantDetails: cols[idx('importantDetails')]?.trim() || null,
          isFavourite: cols[idx('isFavourite')]?.trim() === 'true',
          photoUrl: null,
        });
        imported += 1;
      }

      return imported;
    },
    [addPerson]
  );

  const clearAllData = useCallback(async () => {
    const freshSettings = createDefaultSettings(user?.id ?? 'local-user');
    setSettings(freshSettings);
    setPeople([]);
    setReminderPreferences([]);
    setGiftIdeas([]);
    setBirthdayWishes([]);
    setNotifications([]);
    await persistLocal({
      settings: freshSettings,
      people: [],
      reminderPreferences: [],
      giftIdeas: [],
      birthdayWishes: [],
      notifications: [],
    });
    showToast('All data cleared', undefined, 'default');
  }, [persistLocal, showToast, user]);

  const signOut = useCallback(async () => {
    if (mode === 'supabase') {
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        await supabase.auth.signOut();
        setUser(null);
        setPeople([]);
        setGiftIdeas([]);
        setBirthdayWishes([]);
        setNotifications([]);
      }
    }
  }, [mode]);

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const hasDemoData = useMemo(
    () => people.some((p) => p.isDemo),
    [people]
  );

  const value: BirthdayContextValue = {
    mode,
    user,
    loading,
    settings,
    people,
    reminderPreferences,
    giftIdeas,
    birthdayWishes,
    notifications,
    unreadNotificationCount,
    hasDemoData,
    toasts,
    showToast,
    dismissToast,
    addPerson,
    updatePerson,
    deletePerson,
    toggleFavourite,
    uploadPhoto,
    upsertReminderPreference,
    addGiftIdea,
    updateGiftIdea,
    deleteGiftIdea,
    addWish,
    updateWish,
    deleteWish,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    runReminderCheckNow,
    triggerTestNotification,
    updateSettings,
    removeDemoData,
    restoreDemoData,
    importBackup,
    importPeopleFromCsv,
    clearAllData,
    signOut,
  };

  return (
    <BirthdayContext.Provider value={value}>
      {children}
    </BirthdayContext.Provider>
  );
}

export function useBirthdayBuddy() {
  const ctx = useContext(BirthdayContext);
  if (!ctx) {
    throw new Error('useBirthdayBuddy must be used within BirthdayProvider');
  }
  return ctx;
}
