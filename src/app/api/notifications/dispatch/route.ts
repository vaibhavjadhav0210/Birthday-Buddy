import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import * as webpush from 'web-push';
import { evaluateDueReminders } from '@/lib/notifications-engine';
import type {
  AppNotification,
  Person,
  ReminderPreference,
  UserSettings,
} from '@/types';

/**
 * Server-side Scheduled Notification Dispatcher
 * Triggered by Vercel Cron, GitHub Actions, or any external cron scheduler.
 *
 * Security: Requires `Authorization: Bearer <CRON_SECRET>` when CRON_SECRET is set.
 * Delivery honesty: Never claims push delivery succeeded unless web-push resolves.
 */
async function handleDispatch(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = req.headers.get('authorization');
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json(
      {
        ok: false,
        mode: 'local',
        message:
          'Server-side dispatch skipped: NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not configured.',
      },
      { status: 200 }
    );
  }

  const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY;
  const vapidSubject = process.env.VAPID_SUBJECT || 'mailto:admin@birthdaybuddy.local';
  const pushReady = Boolean(vapidPublic && vapidPrivate);

  if (pushReady && vapidPublic && vapidPrivate) {
    webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey);

  const { data: settingsRows, error: settingsErr } = await admin
    .from('user_settings')
    .select('*');

  if (settingsErr) {
    return NextResponse.json({ error: settingsErr.message }, { status: 500 });
  }

  let totalCreated = 0;
  let totalPushDelivered = 0;
  let totalPushFailed = 0;

  for (const sRow of settingsRows ?? []) {
    const userId = sRow.user_id as string;
    const settings: UserSettings = {
      userId,
      displayName: sRow.display_name ?? 'Friend',
      theme: sRow.theme ?? 'light',
      accentColor: sRow.accent_color ?? 'lavender',
      timezone: sRow.timezone ?? 'Asia/Kolkata',
      defaultNotificationTime: sRow.default_notification_time ?? '09:00',
      defaultReminderDays: sRow.default_reminder_days ?? [30, 14, 7, 3, 1, 0],
      soundEnabled: Boolean(sRow.sound_enabled),
      confettiEnabled: Boolean(sRow.confetti_enabled),
      currencySymbol: sRow.currency_symbol ?? '₹',
      monthlyGiftBudget: Number(sRow.monthly_gift_budget ?? 5000),
      createdAt: sRow.created_at,
      updatedAt: sRow.updated_at,
    };

    const [peopleRes, prefsRes, notifsRes, subsRes] = await Promise.all([
      admin.from('people').select('*').eq('user_id', userId),
      admin.from('reminder_preferences').select('*').eq('user_id', userId),
      admin.from('notifications').select('*').eq('user_id', userId),
      admin.from('push_subscriptions').select('*').eq('user_id', userId),
    ]);

    /* eslint-disable @typescript-eslint/no-explicit-any */
    const people: Person[] = (peopleRes.data ?? []).map((r: any) => ({
      id: r.id,
      userId: r.user_id,
      fullName: r.full_name,
      photoUrl: r.photo_url,
      birthMonth: r.birth_month,
      birthDay: r.birth_day,
      birthYear: r.birth_year,
      relationship: r.relationship,
      phoneCountryCode: r.phone_country_code ?? '+91',
      phoneNumber: r.phone_number,
      email: r.email,
      city: r.city,
      personalNotes: r.personal_notes,
      favouriteThings: r.favourite_things,
      giftPreferences: r.gift_preferences,
      importantDetails: r.important_details,
      isFavourite: Boolean(r.is_favourite),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));

    const reminderPreferences: ReminderPreference[] = (prefsRes.data ?? []).map(
      (r: any) => ({
        id: r.id,
        userId: r.user_id,
        personId: r.person_id,
        enabled: Boolean(r.enabled),
        useGlobalDefaults: Boolean(r.use_global_defaults),
        reminderDays: r.reminder_days ?? [30, 14, 7, 3, 1, 0],
        notificationTime: r.notification_time ?? '09:00',
        soundEnabled: Boolean(r.sound_enabled),
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      })
    );

    const existingNotifications: AppNotification[] = (notifsRes.data ?? []).map(
      (r: any) => ({
        id: r.id,
        userId: r.user_id,
        personId: r.person_id,
        daysBefore: r.days_before,
        targetYear: r.target_year,
        dedupeKey: r.dedupe_key,
        title: r.title,
        body: r.body,
        channel: r.channel,
        deliveryStatus: r.delivery_status,
        isRead: Boolean(r.is_read),
        scheduledFor: r.scheduled_for,
        deliveredAt: r.delivered_at,
        errorMessage: r.error_message,
        createdAt: r.created_at,
      })
    );
    /* eslint-enable @typescript-eslint/no-explicit-any */

    const due = evaluateDueReminders({
      people,
      reminderPreferences,
      existingNotifications,
      settings,
    });

    const subs = subsRes.data ?? [];

    for (const notif of due) {
      let deliveryStatus: AppNotification['deliveryStatus'] = 'in_app_only';
      let channel: AppNotification['channel'] = 'in_app';
      let errorMessage: string | null = null;
      let deliveredAt: string | null = null;

      if (pushReady && subs.length > 0) {
        channel = 'both';
        let anySucceeded = false;
        const errors: string[] = [];

        for (const sub of subs) {
          try {
            await webpush.sendNotification(
              {
                endpoint: sub.endpoint,
                keys: { p256dh: sub.p256dh, auth: sub.auth },
              },
              JSON.stringify({
                title: notif.title,
                body: notif.body,
                url: `/people/${notif.personId}`,
              })
            );
            anySucceeded = true;
            totalPushDelivered += 1;
          } catch (pushErr) {
            totalPushFailed += 1;
            errors.push(
              pushErr instanceof Error ? pushErr.message : 'Push send failed'
            );
          }
        }

        if (anySucceeded) {
          deliveryStatus = 'delivered';
          deliveredAt = new Date().toISOString();
        } else {
          deliveryStatus = 'failed';
          errorMessage = errors.join('; ').slice(0, 500);
        }
      }

      const { error: insertErr } = await admin.from('notifications').insert({
        user_id: userId,
        person_id: notif.personId,
        days_before: notif.daysBefore,
        target_year: notif.targetYear,
        dedupe_key: notif.dedupeKey,
        title: notif.title,
        body: notif.body,
        channel,
        delivery_status: deliveryStatus,
        is_read: false,
        scheduled_for: notif.scheduledFor,
        delivered_at: deliveredAt,
        error_message: errorMessage,
      });

      if (!insertErr) {
        totalCreated += 1;
      }
    }
  }

  return NextResponse.json({
    ok: true,
    totalCreated,
    totalPushDelivered,
    totalPushFailed,
    pushConfigured: pushReady,
  });
}

export async function GET(req: NextRequest) {
  return handleDispatch(req);
}

export async function POST(req: NextRequest) {
  return handleDispatch(req);
}
