import {
  differenceInCalendarDays,
  differenceInYears,
  format,
  isLeapYear,
} from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import type { BirthdayCalculation, Person } from '@/types';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/**
 * Returns a Date object representing midnight (00:00:00) of "today" in the user's configured timezone.
 */
export function getZonedToday(timezone: string = 'Asia/Kolkata', referenceNow?: Date): Date {
  const now = referenceNow ?? new Date();
  try {
    const zoned = toZonedTime(now, timezone);
    return new Date(zoned.getFullYear(), zoned.getMonth(), zoned.getDate(), 0, 0, 0, 0);
  } catch {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  }
}

/**
 * Resolves the celebration date in a given calendar year for a month/day pair.
 * Policy for Feb 29 birthdays: in non-leap years, celebrate on Feb 28.
 */
export function resolveBirthdayInYear(
  birthMonth: number,
  birthDay: number,
  year: number
): { date: Date; isLeapDayAdjusted: boolean } {
  if (birthMonth === 2 && birthDay === 29) {
    const leap = isLeapYear(new Date(year, 0, 1));
    if (!leap) {
      return {
        date: new Date(year, 1, 28, 0, 0, 0, 0),
        isLeapDayAdjusted: true,
      };
    }
  }
  return {
    date: new Date(year, birthMonth - 1, birthDay, 0, 0, 0, 0),
    isLeapDayAdjusted: false,
  };
}

/**
 * Validates whether a (month, day, optional year) combination is a valid calendar date.
 * Allows Feb 29 when year is unknown or when year is a leap year.
 */
export function isValidBirthDate(
  month: number,
  day: number,
  year?: number | null
): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const checkYear = year ?? 2024; // 2024 is a leap year so Feb 29 is valid when year is unknown
  const test = new Date(checkYear, month - 1, day);
  return (
    test.getFullYear() === checkYear &&
    test.getMonth() === month - 1 &&
    test.getDate() === day
  );
}

/**
 * Smart Age Calculator:
 * - Uses accurate calendar comparisons (never simple year subtraction).
 * - Accounts for leap years and Feb 29 -> Feb 28 in non-leap years.
 * - Handles unknown birth years gracefully (returns null for ages).
 *
 * Example verification:
 *   DOB: 15 August 2005, Today: 8 December 2026
 *   - currentAge: 21
 *   - nextBirthdayDate: 15 August 2027
 *   - turningAge: 22
 *   - daysRemaining: 250
 *   - countdownSummary: "Will turn 22 in 250 days."
 */
export function calculateBirthdayDetails(
  person: Pick<Person, 'birthMonth' | 'birthDay' | 'birthYear'>,
  timezone: string = 'Asia/Kolkata',
  referenceNow?: Date
): BirthdayCalculation {
  const today = getZonedToday(timezone, referenceNow);
  const currentYear = today.getFullYear();

  const thisYearResolved = resolveBirthdayInYear(
    person.birthMonth,
    person.birthDay,
    currentYear
  );

  const daysDiffThisYear = differenceInCalendarDays(thisYearResolved.date, today);

  let nextBirthdayDate: Date;
  let nextBirthdayYear: number;
  let isLeapDayAdjusted: boolean;

  if (daysDiffThisYear >= 0) {
    nextBirthdayDate = thisYearResolved.date;
    nextBirthdayYear = currentYear;
    isLeapDayAdjusted = thisYearResolved.isLeapDayAdjusted;
  } else {
    const nextYearResolved = resolveBirthdayInYear(
      person.birthMonth,
      person.birthDay,
      currentYear + 1
    );
    nextBirthdayDate = nextYearResolved.date;
    nextBirthdayYear = currentYear + 1;
    isLeapDayAdjusted = nextYearResolved.isLeapDayAdjusted;
  }

  const daysRemaining = differenceInCalendarDays(nextBirthdayDate, today);
  const isBirthdayToday = daysRemaining === 0;

  let currentAge: number | null = null;
  let turningAge: number | null = null;
  const birthYear = person.birthYear ?? null;

  if (birthYear !== null) {
    const actualDob = new Date(birthYear, person.birthMonth - 1, person.birthDay, 0, 0, 0, 0);
    // On the birthday itself, currentAge is the age they just reached today;
    // before the birthday in a calendar year, differenceInYears accurately returns completed years.
    currentAge = Math.max(0, differenceInYears(today, actualDob));
    turningAge = isBirthdayToday
      ? currentAge
      : Math.max(0, nextBirthdayYear - birthYear);
  }

  const monthName = MONTH_NAMES[person.birthMonth - 1] ?? 'Unknown';
  const formattedDob =
    birthYear !== null
      ? `${person.birthDay} ${monthName} ${birthYear}`
      : `${person.birthDay} ${monthName} (Year unknown)`;

  const formattedNextBirthday = format(nextBirthdayDate, 'd MMMM yyyy');

  let countdownSummary: string;
  if (isBirthdayToday) {
    countdownSummary =
      turningAge !== null
        ? `Turns ${turningAge} today!`
        : 'Celebrating their birthday today!';
  } else if (daysRemaining === 1) {
    countdownSummary =
      turningAge !== null
        ? `Will turn ${turningAge} tomorrow.`
        : 'Birthday is tomorrow.';
  } else {
    countdownSummary =
      turningAge !== null
        ? `Will turn ${turningAge} in ${daysRemaining} days.`
        : `Birthday in ${daysRemaining} days.`;
  }

  return {
    isBirthdayToday,
    currentAge,
    turningAge,
    birthYear,
    nextBirthdayDate,
    nextBirthdayYear,
    daysRemaining,
    isLeapDayAdjusted,
    formattedDob,
    formattedNextBirthday,
    countdownSummary,
  };
}

export function getTimeOfDayGreeting(timezone: string = 'Asia/Kolkata'): string {
  const now = new Date();
  let hour = now.getHours();
  try {
    const zoned = toZonedTime(now, timezone);
    hour = zoned.getHours();
  } catch {
    // fallback to local hour
  }
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getMonthName(month: number): string {
  return MONTH_NAMES[month - 1] ?? '';
}
