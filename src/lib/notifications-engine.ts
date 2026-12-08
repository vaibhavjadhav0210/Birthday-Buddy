import { toZonedTime } from 'date-fns-tz';
import { calculateBirthdayDetails } from '@/lib/age-calculator';
import type {
  AppNotification,
  Person,
  ReminderPreference,
  UserSettings,
} from '@/types';

export function buildReminderCopy(
  person: Person,
  daysBefore: number,
  turningAge: number | null
): { title: string; body: string } {
  const name = person.fullName;
  if (daysBefore === 0) {
    return {
      title: `Today is ${name}'s birthday! 🎂`,
      body:
        turningAge !== null
          ? `Today is ${name}'s ${turningAge}th birthday! Don't forget to wish them.`
          : `Today is ${name}'s birthday! Don't forget to wish them.`,
    };
  }
  if (daysBefore === 1) {
    return {
      title: `${name}'s birthday is tomorrow! 🎉`,
      body: `${name}'s birthday is tomorrow. Prepare your wish!`,
    };
  }
  if (daysBefore >= 7) {
    return {
      title: `Birthday of ${name} is in ${daysBefore} days`,
      body: `Birthday of ${name} is in ${daysBefore} days. Start planning a gift!`,
    };
  }
  return {
    title: `${name}'s birthday is in ${daysBefore} days`,
    body: `${name}'s birthday is in ${daysBefore} days.`,
  };
}

/**
 * Parses HH:mm into total minutes since midnight.
 */
function parseTimeMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 9 * 60;
  return h * 60 + m;
}

/**
 * Evaluates which reminders are due right now in the user's timezone,
 * skipping any already recorded via `dedupeKey` (`personId:targetYear:daysBefore`).
 */
export function evaluateDueReminders(params: {
  people: Person[];
  reminderPreferences: ReminderPreference[];
  existingNotifications: AppNotification[];
  settings: UserSettings;
  now?: Date;
}): AppNotification[] {
  const { people, reminderPreferences, existingNotifications, settings } = params;
  const now = params.now ?? new Date();
  const timezone = settings.timezone || 'Asia/Kolkata';

  let zonedNow: Date;
  try {
    zonedNow = toZonedTime(now, timezone);
  } catch {
    zonedNow = now;
  }

  const currentMinutes = zonedNow.getHours() * 60 + zonedNow.getMinutes();
  const existingKeys = new Set(existingNotifications.map((n) => n.dedupeKey));
  const prefByPerson = new Map(reminderPreferences.map((rp) => [rp.personId, rp]));

  const generated: AppNotification[] = [];

  for (const person of people) {
    const pref = prefByPerson.get(person.id);
    if (pref && !pref.enabled) continue;

    const useGlobal = !pref || pref.useGlobalDefaults;
    const reminderDays = useGlobal
      ? settings.defaultReminderDays
      : pref.reminderDays;
    const notifTime = useGlobal
      ? settings.defaultNotificationTime
      : pref.notificationTime;

    const scheduledMinutes = parseTimeMinutes(notifTime);
    if (currentMinutes < scheduledMinutes) {
      // Not yet reached the configured notification time today
      continue;
    }

    const calc = calculateBirthdayDetails(person, timezone, now);
    if (!reminderDays.includes(calc.daysRemaining)) {
      continue;
    }

    const dedupeKey = `${person.id}:${calc.nextBirthdayYear}:${calc.daysRemaining}`;
    if (existingKeys.has(dedupeKey)) {
      continue;
    }

    const { title, body } = buildReminderCopy(
      person,
      calc.daysRemaining,
      calc.turningAge
    );

    generated.push({
      id:
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `notif-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      userId: settings.userId,
      personId: person.id,
      daysBefore: calc.daysRemaining,
      targetYear: calc.nextBirthdayYear,
      dedupeKey,
      title,
      body,
      channel: 'in_app',
      deliveryStatus: 'in_app_only',
      isRead: false,
      scheduledFor: now.toISOString(),
      deliveredAt: now.toISOString(),
      errorMessage: null,
      createdAt: now.toISOString(),
    });
  }

  return generated;
}
