'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  isSameDay,
  startOfMonth,
  subMonths,
} from 'date-fns';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
} from 'lucide-react';
import { useBirthdayBuddy } from '@/context/birthday-context';
import {
  calculateBirthdayDetails,
  getZonedToday,
  resolveBirthdayInYear,
} from '@/lib/age-calculator';
import { downloadTextFile, generateIcsCalendar } from '@/lib/utils';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
} from '@/components/ui/primitives';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CalendarPage() {
  const { people, settings, showToast } = useBirthdayBuddy();
  const today = useMemo(
    () => getZonedToday(settings.timezone),
    [settings.timezone]
  );
  const [currentMonth, setCurrentMonth] = useState<Date>(() =>
    startOfMonth(today)
  );

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const leadingEmptyDays = getDay(monthStart);

  // Map day-of-month -> people celebrating in this viewed month/year
  const birthdaysByDay = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth() + 1;
    const map = new Map<
      number,
      Array<{
        person: (typeof people)[number];
        turningAge: number | null;
      }>
    >();

    for (const person of people) {
      const resolved = resolveBirthdayInYear(
        person.birthMonth,
        person.birthDay,
        year
      );
      if (resolved.date.getMonth() + 1 === month) {
        const dayNum = resolved.date.getDate();
        const turningAge =
          person.birthYear !== null && person.birthYear !== undefined
            ? year - person.birthYear
            : null;
        const arr = map.get(dayNum) ?? [];
        arr.push({ person, turningAge });
        map.set(dayNum, arr);
      }
    }
    return map;
  }, [people, currentMonth]);

  const upcomingSidebar = useMemo(() => {
    return people
      .map((person) => ({
        person,
        calc: calculateBirthdayDetails(person, settings.timezone),
      }))
      .sort((a, b) => a.calc.daysRemaining - b.calc.daysRemaining)
      .slice(0, 8);
  }, [people, settings.timezone]);

  const handleExportIcs = () => {
    const ics = generateIcsCalendar(people, settings.timezone);
    downloadTextFile('birthday-buddy-calendar.ics', ics, 'text/calendar');
    showToast('ICS Calendar exported!', undefined, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Birthday Calendar</h1>
          <p className="text-sm text-[#6b5f85] dark:text-violet-300/80">
            Click any birthday on the calendar to open their profile.
          </p>
        </div>
        <Button variant="outline" onClick={handleExportIcs}>
          <Download className="h-4 w-4" />
          Export .ICS Calendar
        </Button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Monthly Grid */}
        <Card className="xl:col-span-2">
          <CardHeader>
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-violet-600" />
              <h2 className="text-lg font-bold">
                {format(currentMonth, 'MMMM yyyy')}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setCurrentMonth(startOfMonth(today))}
              >
                Today
              </Button>
              <Button
                size="icon"
                variant="outline"
                aria-label="Previous month"
                onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="outline"
                aria-label="Next month"
                onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>

          <CardContent>
            <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-[#6b5f85] dark:text-violet-300 mb-2">
              {WEEKDAYS.map((d) => (
                <div key={d} className="py-1.5">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: leadingEmptyDays }).map((_, i) => (
                <div
                  key={`empty-${i}`}
                  className="min-h-20 sm:min-h-24 rounded-xl bg-violet-50/30 dark:bg-violet-950/10"
                />
              ))}

              {daysInMonth.map((day) => {
                const dayNum = day.getDate();
                const isToday = isSameDay(day, today);
                const entries = birthdaysByDay.get(dayNum) ?? [];
                const hasBirthday = entries.length > 0;

                return (
                  <div
                    key={day.toISOString()}
                    className={`min-h-20 sm:min-h-24 rounded-xl border p-1.5 flex flex-col gap-1 transition ${
                      isToday
                        ? 'border-violet-500 ring-2 ring-violet-500/25 bg-violet-50/80 dark:bg-violet-950/50'
                        : hasBirthday
                        ? 'border-pink-300/80 dark:border-pink-800/60 bg-pink-50/50 dark:bg-pink-950/25'
                        : 'border-[#efe9fc] dark:border-[#2a2140] bg-white/70 dark:bg-[#161024]/70'
                    }`}
                  >
                    <div className="flex items-center justify-between px-1">
                      <span
                        className={`text-xs font-semibold ${
                          isToday
                            ? 'text-violet-700 dark:text-violet-200'
                            : 'text-[#4c3f6e] dark:text-violet-300'
                        }`}
                      >
                        {dayNum}
                      </span>
                      {hasBirthday && (
                        <span className="text-[10px]" aria-hidden="true">
                          🎂
                        </span>
                      )}
                    </div>

                    <div className="space-y-1 overflow-y-auto">
                      {entries.map(({ person, turningAge }) => (
                        <Link
                          key={person.id}
                          href={`/people/${person.id}`}
                          className="flex items-center gap-1.5 p-1 rounded-lg bg-white/90 dark:bg-[#1e1633] border border-pink-200/60 dark:border-pink-800/40 hover:border-violet-400 transition group"
                          title={`${person.fullName}${
                            turningAge !== null ? ` (Turns ${turningAge})` : ''
                          }`}
                        >
                          <Avatar
                            name={person.fullName}
                            photoUrl={person.photoUrl}
                            size="xs"
                          />
                          <div className="min-w-0 hidden sm:block">
                            <p className="text-[10px] font-semibold truncate group-hover:text-violet-600">
                              {person.fullName.split(' ')[0]}
                            </p>
                            {turningAge !== null && (
                              <p className="text-[9px] text-[#6b5f85] dark:text-violet-300/75">
                                Turns {turningAge}
                              </p>
                            )}
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Birthdays Sidebar */}
        <Card>
          <CardHeader>
            <div>
              <h2 className="text-base font-bold">Upcoming Birthdays</h2>
              <p className="text-xs text-[#6b5f85] dark:text-violet-300/80">
                Next celebrations on your radar
              </p>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingSidebar.length === 0 ? (
              <p className="text-sm text-[#6b5f85]">No birthdays saved yet.</p>
            ) : (
              upcomingSidebar.map(({ person, calc }) => (
                <Link
                  key={person.id}
                  href={`/people/${person.id}`}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-violet-50/60 dark:bg-violet-950/30 hover:bg-violet-100/70 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      name={person.fullName}
                      photoUrl={person.photoUrl}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">
                        {person.fullName}
                      </p>
                      <p className="text-xs text-[#6b5f85] dark:text-violet-300/80">
                        {calc.formattedNextBirthday}
                        {calc.turningAge !== null ? ` • Turns ${calc.turningAge}` : ''}
                      </p>
                    </div>
                  </div>
                  <Badge variant={calc.isBirthdayToday ? 'pink' : 'lavender'}>
                    {calc.isBirthdayToday ? 'Today!' : `${calc.daysRemaining}d`}
                  </Badge>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
