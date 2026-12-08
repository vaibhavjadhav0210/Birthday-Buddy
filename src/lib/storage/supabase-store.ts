import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AppNotification,
  BirthdayWish,
  GiftIdea,
  Person,
  ReminderPreference,
  UserSettings,
} from '@/types';
import { createDefaultSettings } from '@/lib/demo-data';

/* eslint-disable @typescript-eslint/no-explicit-any */
function mapPersonFromDb(row: any): Person {
  return {
    id: row.id,
    userId: row.user_id,
    fullName: row.full_name,
    photoUrl: row.photo_url,
    birthMonth: row.birth_month,
    birthDay: row.birth_day,
    birthYear: row.birth_year,
    relationship: row.relationship,
    phoneCountryCode: row.phone_country_code ?? '+91',
    phoneNumber: row.phone_number,
    email: row.email,
    city: row.city,
    personalNotes: row.personal_notes,
    favouriteThings: row.favourite_things,
    giftPreferences: row.gift_preferences,
    importantDetails: row.important_details,
    isFavourite: Boolean(row.is_favourite),
    isDemo: Boolean(row.is_demo),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapGiftFromDb(row: any): GiftIdea {
  return {
    id: row.id,
    userId: row.user_id,
    personId: row.person_id,
    name: row.name,
    description: row.description,
    estimatedPrice: Number(row.estimated_price ?? 0),
    actualPrice: row.actual_price !== null && row.actual_price !== undefined ? Number(row.actual_price) : null,
    productUrl: row.product_url,
    notes: row.notes,
    status: row.status,
    isRememberIdea: Boolean(row.is_remember_idea),
    targetYear: row.target_year,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapWishFromDb(row: any): BirthdayWish {
  return {
    id: row.id,
    userId: row.user_id,
    personId: row.person_id,
    category: row.category,
    message: row.message,
    isSent: Boolean(row.is_sent),
    sentAt: row.sent_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapReminderFromDb(row: any): ReminderPreference {
  return {
    id: row.id,
    userId: row.user_id,
    personId: row.person_id,
    enabled: Boolean(row.enabled),
    useGlobalDefaults: Boolean(row.use_global_defaults),
    reminderDays: row.reminder_days ?? [30, 14, 7, 3, 1, 0],
    notificationTime: row.notification_time ?? '09:00',
    soundEnabled: Boolean(row.sound_enabled),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapNotificationFromDb(row: any): AppNotification {
  return {
    id: row.id,
    userId: row.user_id,
    personId: row.person_id,
    daysBefore: row.days_before,
    targetYear: row.target_year,
    dedupeKey: row.dedupe_key,
    title: row.title,
    body: row.body,
    channel: row.channel,
    deliveryStatus: row.delivery_status,
    isRead: Boolean(row.is_read),
    scheduledFor: row.scheduled_for,
    deliveredAt: row.delivered_at,
    errorMessage: row.error_message,
    createdAt: row.created_at,
  };
}

function mapSettingsFromDb(row: any): UserSettings {
  return {
    userId: row.user_id,
    displayName: row.display_name ?? 'Friend',
    theme: row.theme ?? 'light',
    accentColor: row.accent_color ?? 'lavender',
    timezone: row.timezone ?? 'Asia/Kolkata',
    defaultNotificationTime: row.default_notification_time ?? '09:00',
    defaultReminderDays: row.default_reminder_days ?? [30, 14, 7, 3, 1, 0],
    soundEnabled: Boolean(row.sound_enabled),
    confettiEnabled: Boolean(row.confetti_enabled),
    currencySymbol: row.currency_symbol ?? '₹',
    monthlyGiftBudget: Number(row.monthly_gift_budget ?? 5000),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export async function fetchAllSupabaseData(
  supabase: SupabaseClient,
  userId: string
) {
  const [
    settingsRes,
    peopleRes,
    remindersRes,
    giftsRes,
    wishesRes,
    notifsRes,
  ] = await Promise.all([
    supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('people').select('*').eq('user_id', userId).order('full_name'),
    supabase.from('reminder_preferences').select('*').eq('user_id', userId),
    supabase.from('gift_ideas').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    supabase.from('birthday_wishes').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    supabase.from('notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(100),
  ]);

  let settings: UserSettings;
  if (settingsRes.data) {
    settings = mapSettingsFromDb(settingsRes.data);
  } else {
    settings = createDefaultSettings(userId);
    await supabase.from('user_settings').upsert({
      user_id: userId,
      display_name: settings.displayName,
      theme: settings.theme,
      accent_color: settings.accentColor,
      timezone: settings.timezone,
      default_notification_time: settings.defaultNotificationTime,
      default_reminder_days: settings.defaultReminderDays,
      sound_enabled: settings.soundEnabled,
      confetti_enabled: settings.confettiEnabled,
      currency_symbol: settings.currencySymbol,
      monthly_gift_budget: settings.monthlyGiftBudget,
    });
  }

  return {
    settings,
    people: (peopleRes.data ?? []).map(mapPersonFromDb),
    reminderPreferences: (remindersRes.data ?? []).map(mapReminderFromDb),
    giftIdeas: (giftsRes.data ?? []).map(mapGiftFromDb),
    birthdayWishes: (wishesRes.data ?? []).map(mapWishFromDb),
    notifications: (notifsRes.data ?? []).map(mapNotificationFromDb),
  };
}

export async function uploadAvatarToSupabase(
  supabase: SupabaseClient,
  userId: string,
  file: File
): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const filePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage
    .from('avatars')
    .upload(filePath, file, { upsert: true, contentType: file.type });

  if (error) {
    throw new Error(`Avatar upload failed: ${error.message}`);
  }

  const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
  return data.publicUrl;
}
