import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Person } from '@/types';
import { calculateBirthdayDetails } from '@/lib/age-calculator';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatCurrency(amount: number, symbol: string = '₹'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${symbol}${safe.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
  })}`;
}

export function buildWhatsAppUrl(
  phoneCountryCode: string | null | undefined,
  phoneNumber: string | null | undefined,
  message: string
): string | null {
  const rawNumber = (phoneNumber ?? '').replace(/\D/g, '');
  if (!rawNumber) return null;
  const code = (phoneCountryCode ?? '+91').replace(/\D/g, '');
  const fullDigits = rawNumber.startsWith(code) && rawNumber.length > 10
    ? rawNumber
    : `${code}${rawNumber}`;
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${fullDigits}?text=${encoded}`;
}

export function getAvatarGradient(name: string): string {
  const gradients = [
    'from-violet-400 to-purple-500',
    'from-pink-400 to-rose-500',
    'from-fuchsia-400 to-pink-500',
    'from-indigo-400 to-violet-500',
    'from-purple-400 to-indigo-500',
    'from-rose-400 to-orange-400',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return gradients[Math.abs(hash) % gradients.length];
}

export function generateIcsCalendar(
  people: Person[],
  timezone: string = 'Asia/Kolkata'
): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Birthday Buddy//Personal Birthday Assistant//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Birthday Buddy',
  ];

  for (const p of people) {
    const calc = calculateBirthdayDetails(p, timezone);
    const d = calc.nextBirthdayDate;
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const dtStart = `${yyyy}${mm}${dd}`;
    const summary =
      calc.turningAge !== null
        ? `${p.fullName}'s Birthday (Turns ${calc.turningAge})`
        : `${p.fullName}'s Birthday`;

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:birthday-buddy-${p.id}@birthdaybuddy.local`);
    lines.push(`DTSTART;VALUE=DATE:${dtStart}`);
    lines.push(`SUMMARY:${summary.replace(/[,;]/g, '\\$&')}`);
    lines.push(`DESCRIPTION:${p.relationship} - Saved in Birthday Buddy`);
    lines.push('RRULE:FREQ=YEARLY');
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function peopleToCsv(people: Person[]): string {
  const headers = [
    'fullName',
    'birthMonth',
    'birthDay',
    'birthYear',
    'relationship',
    'phoneCountryCode',
    'phoneNumber',
    'email',
    'city',
    'personalNotes',
    'favouriteThings',
    'giftPreferences',
    'importantDetails',
    'isFavourite',
  ];

  const escape = (val: unknown): string => {
    const s = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const rows = people.map((p) =>
    headers.map((h) => escape(p[h as keyof Person])).join(',')
  );
  return [headers.join(','), ...rows].join('\r\n');
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType: string = 'text/plain;charset=utf-8'
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
