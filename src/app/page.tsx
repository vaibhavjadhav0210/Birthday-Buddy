'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import {
  Cake,
  CalendarDays,
  Clock,
  ExternalLink,
  Gift,
  Heart,
  MessageSquareHeart,
  PartyPopper,
  Plus,
  Sparkles,
  Users,
} from 'lucide-react';
import { useBirthdayBuddy } from '@/context/birthday-context';
import {
  calculateBirthdayDetails,
  getMonthName,
  getTimeOfDayGreeting,
  getZonedToday,
} from '@/lib/age-calculator';
import { buildWhatsAppUrl } from '@/lib/utils';
import type { Person } from '@/types';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
} from '@/components/ui/primitives';
import { PersonFormModal } from '@/components/people/person-form-modal';
import { QuickWishModal } from '@/components/wishes/quick-wish-modal';
import { GiftFormModal } from '@/components/gifts/gift-form-modal';
import { fireBirthdayConfetti } from '@/components/celebration/confetti-trigger';

export default function DashboardPage() {
  const { people, giftIdeas, settings, loading } = useBirthdayBuddy();
  const [addPersonOpen, setAddPersonOpen] = useState(false);
  const [addGiftOpen, setAddGiftOpen] = useState(false);
  const [wishPerson, setWishPerson] = useState<Person | null>(null);
  const confettiFiredRef = useRef(false);

  const today = useMemo(
    () => getZonedToday(settings.timezone),
    [settings.timezone]
  );
  const greeting = useMemo(
    () => getTimeOfDayGreeting(settings.timezone),
    [settings.timezone]
  );

  const enrichedPeople = useMemo(() => {
    return people
      .map((person) => {
        const calc = calculateBirthdayDetails(person, settings.timezone);
        const personGifts = giftIdeas.filter(
          (g) => g.personId === person.id && !g.isRememberIdea
        );
        return { person, calc, gifts: personGifts };
      })
      .sort((a, b) => a.calc.daysRemaining - b.calc.daysRemaining);
  }, [people, giftIdeas, settings.timezone]);

  const todaysBirthdays = useMemo(
    () => enrichedPeople.filter((item) => item.calc.isBirthdayToday),
    [enrichedPeople]
  );

  const thisWeekBirthdays = useMemo(
    () =>
      enrichedPeople.filter(
        (item) => item.calc.daysRemaining > 0 && item.calc.daysRemaining <= 7
      ),
    [enrichedPeople]
  );

  const thisMonthBirthdays = useMemo(() => {
    const currentMonth = today.getMonth() + 1;
    return enrichedPeople.filter(
      (item) => item.person.birthMonth === currentMonth
    );
  }, [enrichedPeople, today]);

  const upcomingList = useMemo(
    () => enrichedPeople.filter((item) => !item.calc.isBirthdayToday).slice(0, 6),
    [enrichedPeople]
  );

  useEffect(() => {
    if (
      !loading &&
      todaysBirthdays.length > 0 &&
      settings.confettiEnabled &&
      !confettiFiredRef.current
    ) {
      confettiFiredRef.current = true;
      fireBirthdayConfetti();
    }
  }, [loading, todaysBirthdays.length, settings.confettiEnabled]);

  const nextGiftlessPerson = useMemo(
    () =>
      enrichedPeople.find(
        (item) =>
          item.calc.daysRemaining <= 30 &&
          !item.gifts.some((g) =>
            ['Purchased', 'Wrapped', 'Given'].includes(g.status)
          )
      ),
    [enrichedPeople]
  );

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 rounded-3xl bg-violet-100/70 dark:bg-violet-950/40" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 rounded-2xl bg-white/80 dark:bg-[#1a1428]"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero Greeting Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[#e6dcfb] dark:border-[#2e2447] bg-gradient-to-r from-violet-600/10 via-pink-500/10 to-purple-500/10 dark:from-violet-900/30 dark:via-pink-900/20 dark:to-purple-900/30 p-6 sm:p-8">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 dark:bg-[#1a1428]/80 border border-violet-200/70 dark:border-violet-800/60 text-xs font-medium text-violet-700 dark:text-violet-200 mb-3">
              <Sparkles className="h-3.5 w-3.5 text-pink-500" />
              {format(today, 'EEEE, d MMMM yyyy')}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1e1633] dark:text-white">
              {greeting}, {settings.displayName}! ✨
            </h1>
            <p className="mt-1.5 text-sm sm:text-base text-[#5b4f75] dark:text-violet-200/80 max-w-2xl">
              {todaysBirthdays.length > 0
                ? `You have ${todaysBirthdays.length} birthday${
                    todaysBirthdays.length > 1 ? 's' : ''
                  } to celebrate today! Don’t forget to send a warm wish.`
                : thisWeekBirthdays.length > 0
                ? `${thisWeekBirthdays.length} upcoming birthday${
                    thisWeekBirthdays.length > 1 ? 's' : ''
                  } in the next 7 days. Your gift planner is ready.`
                : 'Welcome to your personal birthday assistant. Keep every special day organized.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button size="lg" onClick={() => setAddPersonOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Birthday
            </Button>
          </div>
        </div>
      </section>

      {/* Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6b5f85] dark:text-violet-300">
              Total People Saved
            </span>
            <div className="h-9 w-9 rounded-xl bg-violet-100 dark:bg-violet-950/70 text-violet-600 dark:text-violet-300 flex items-center justify-center">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-bold">{people.length}</p>
          <p className="text-[11px] text-[#6b5f85] dark:text-violet-300/75 mt-1">
            {people.filter((p) => p.isFavourite).length} favourites
          </p>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6b5f85] dark:text-violet-300">
              Birthdays This Month
            </span>
            <div className="h-9 w-9 rounded-xl bg-pink-100 dark:bg-pink-950/70 text-pink-600 dark:text-pink-300 flex items-center justify-center">
              <CalendarDays className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-bold">
            {thisMonthBirthdays.length}
          </p>
          <p className="text-[11px] text-[#6b5f85] dark:text-violet-300/75 mt-1">
            {getMonthName(today.getMonth() + 1)}
          </p>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6b5f85] dark:text-violet-300">
              Next 7 Days
            </span>
            <div className="h-9 w-9 rounded-xl bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-300 flex items-center justify-center">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-bold">
            {thisWeekBirthdays.length}
          </p>
          <p className="text-[11px] text-[#6b5f85] dark:text-violet-300/75 mt-1">
            Upcoming this week
          </p>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6b5f85] dark:text-violet-300">
              Birthdays Today
            </span>
            <div className="h-9 w-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
              <Cake className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-bold">
            {todaysBirthdays.length}
          </p>
          <p className="text-[11px] text-[#6b5f85] dark:text-violet-300/75 mt-1">
            {todaysBirthdays.length > 0 ? 'Time to celebrate! 🎉' : 'None today'}
          </p>
        </Card>
      </section>

      {people.length === 0 ? (
        <EmptyState
          icon={<Cake className="h-7 w-7" />}
          title="No birthdays saved yet"
          description="Add your friends, family members, teachers, and colleagues to start tracking birthdays, planning gifts, and sending wishes."
          action={
            <Button onClick={() => setAddPersonOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Your First Birthday
            </Button>
          }
        />
      ) : (
        <>
          {/* A. TODAY'S BIRTHDAYS */}
          {todaysBirthdays.length > 0 && (
            <Card className="border-pink-200/80 dark:border-pink-800/60 bg-gradient-to-br from-pink-50/80 via-white to-violet-50/80 dark:from-pink-950/30 dark:via-[#1a1428] dark:to-violet-950/30">
              <CardHeader>
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-pink-500 to-violet-600 text-white flex items-center justify-center animate-float-slow">
                    <PartyPopper className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold">Today&apos;s Birthdays 🎂</h2>
                    <p className="text-xs text-[#6b5f85] dark:text-violet-300/80">
                      Send a wish and make their day unforgettable!
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => fireBirthdayConfetti()}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Celebrate
                </Button>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {todaysBirthdays.map(({ person, calc }) => {
                  const defaultWish = `Happy Birthday ${person.fullName}! 🎂 Wishing you lots of happiness, success, and amazing memories this year. Have a wonderful day! ❤️`;
                  const waUrl = buildWhatsAppUrl(
                    person.phoneCountryCode,
                    person.phoneNumber,
                    defaultWish
                  );
                  return (
                    <div
                      key={person.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-white/90 dark:bg-[#1a1428]/90 border border-pink-200/70 dark:border-pink-800/40 shadow-sm"
                    >
                      <Link
                        href={`/people/${person.id}`}
                        className="flex items-center gap-3.5 min-w-0 group"
                      >
                        <Avatar
                          name={person.fullName}
                          photoUrl={person.photoUrl}
                          size="lg"
                        />
                        <div className="min-w-0">
                          <h3 className="font-bold text-base group-hover:text-violet-600 transition truncate">
                            {person.fullName}
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <Badge variant="pink">
                              {calc.turningAge !== null
                                ? `Turns ${calc.turningAge} today!`
                                : 'Birthday Today!'}
                            </Badge>
                            <Badge variant="lavender">{person.relationship}</Badge>
                          </div>
                        </div>
                      </Link>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setWishPerson(person)}
                        >
                          <MessageSquareHeart className="h-3.5 w-3.5" />
                          Wish
                        </Button>
                        {waUrl ? (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center h-8 px-3 text-xs rounded-xl gap-1.5 font-medium bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            WhatsApp
                          </a>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setWishPerson(person)}
                          >
                            Copy Wish
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}

          {/* E. QUICK ACTIONS + ASSISTANT TIP */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="lg:col-span-2">
              <CardHeader>
                <h2 className="text-base font-bold">Quick Actions</h2>
              </CardHeader>
              <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => setAddPersonOpen(true)}
                  className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border border-[#e9e2fb] dark:border-[#2e2447] bg-violet-50/60 dark:bg-violet-950/30 hover:bg-violet-100/70 dark:hover:bg-violet-900/50 transition cursor-pointer"
                >
                  <Plus className="h-5 w-5 text-violet-600 dark:text-violet-300" />
                  <span className="text-xs font-semibold">Add a Person</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAddGiftOpen(true)}
                  className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border border-[#e9e2fb] dark:border-[#2e2447] bg-pink-50/60 dark:bg-pink-950/30 hover:bg-pink-100/70 dark:hover:bg-pink-900/50 transition cursor-pointer"
                >
                  <Gift className="h-5 w-5 text-pink-600 dark:text-pink-300" />
                  <span className="text-xs font-semibold">Add Gift Idea</span>
                </button>
                <Link
                  href="/wishes"
                  className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border border-[#e9e2fb] dark:border-[#2e2447] bg-purple-50/60 dark:bg-purple-950/30 hover:bg-purple-100/70 dark:hover:bg-purple-900/50 transition"
                >
                  <MessageSquareHeart className="h-5 w-5 text-purple-600 dark:text-purple-300" />
                  <span className="text-xs font-semibold">Create a Wish</span>
                </Link>
                <Link
                  href="/calendar"
                  className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border border-[#e9e2fb] dark:border-[#2e2447] bg-indigo-50/60 dark:bg-indigo-950/30 hover:bg-indigo-100/70 dark:hover:bg-indigo-900/50 transition"
                >
                  <CalendarDays className="h-5 w-5 text-indigo-600 dark:text-indigo-300" />
                  <span className="text-xs font-semibold">Open Calendar</span>
                </Link>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-violet-600 to-pink-500 text-white border-0">
              <CardHeader>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/90">
                  <Sparkles className="h-3.5 w-3.5" />
                  Surprise of the Day
                </span>
              </CardHeader>
              <CardContent>
                {nextGiftlessPerson ? (
                  <div className="space-y-3">
                    <p className="text-sm font-medium leading-relaxed">
                      <strong>{nextGiftlessPerson.person.fullName}</strong>&apos;s birthday is in{' '}
                      <strong>{nextGiftlessPerson.calc.daysRemaining} days</strong>, and you don&apos;t have a purchased gift yet.
                    </p>
                    <Link
                      href={`/people/${nextGiftlessPerson.person.id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-violet-700 text-xs font-semibold hover:bg-violet-50 transition"
                    >
                      <Gift className="h-3.5 w-3.5" />
                      Plan Gift Now
                    </Link>
                  </div>
                ) : (
                  <p className="text-sm leading-relaxed text-white/95">
                    You&apos;re all caught up on upcoming gifts! Browse your Calendar or save a year-round Gift Idea to Remember.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* B. UPCOMING BIRTHDAYS */}
          <Card>
            <CardHeader>
              <div>
                <h2 className="text-lg font-bold">Upcoming Birthdays</h2>
                <p className="text-xs text-[#6b5f85] dark:text-violet-300/80">
                  Chronological countdown with age and gift planning status
                </p>
              </div>
              <Link
                href="/upcoming"
                className="text-xs font-semibold text-violet-600 dark:text-violet-300 hover:underline"
              >
                View all →
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-[#f2ecfc] dark:divide-[#2e2447]">
              {upcomingList.length === 0 ? (
                <p className="text-sm text-[#6b5f85] py-4">
                  No upcoming birthdays to show.
                </p>
              ) : (
                upcomingList.map(({ person, calc, gifts }) => {
                  const topGift = gifts[0];
                  return (
                    <div
                      key={person.id}
                      className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <Link
                        href={`/people/${person.id}`}
                        className="flex items-center gap-3.5 min-w-0 group"
                      >
                        <Avatar
                          name={person.fullName}
                          photoUrl={person.photoUrl}
                          size="md"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-sm group-hover:text-violet-600 transition truncate">
                              {person.fullName}
                            </p>
                            {person.isFavourite && (
                              <Heart className="h-3.5 w-3.5 fill-pink-500 text-pink-500 shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-[#6b5f85] dark:text-violet-300/80">
                            {calc.formattedNextBirthday} • {calc.countdownSummary}
                          </p>
                        </div>
                      </Link>

                      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                        <Badge variant="lavender">
                          {calc.daysRemaining === 1
                            ? 'Tomorrow'
                            : `${calc.daysRemaining} days left`}
                        </Badge>
                        {topGift ? (
                          <Badge
                            variant={
                              topGift.status === 'Purchased' ||
                              topGift.status === 'Wrapped' ||
                              topGift.status === 'Given'
                                ? 'emerald'
                                : 'amber'
                            }
                          >
                            Gift: {topGift.status}
                          </Badge>
                        ) : (
                          <Badge variant="slate">No gift planned</Badge>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setWishPerson(person)}
                        >
                          <MessageSquareHeart className="h-3.5 w-3.5" />
                          Wish
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          {/* C. THIS WEEK & D. THIS MONTH */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <div>
                  <h2 className="text-base font-bold">This Week (Next 7 Days)</h2>
                  <p className="text-xs text-[#6b5f85] dark:text-violet-300/80">
                    Birthdays coming up right around the corner
                  </p>
                </div>
                <Badge variant="amber">{thisWeekBirthdays.length}</Badge>
              </CardHeader>
              <CardContent>
                {thisWeekBirthdays.length === 0 ? (
                  <p className="text-sm text-[#6b5f85] dark:text-violet-300/75 py-3">
                    No birthdays in the next 7 days.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {thisWeekBirthdays.map(({ person, calc }) => (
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
                            </p>
                          </div>
                        </div>
                        <Badge variant="pink">
                          {calc.daysRemaining === 1
                            ? 'Tomorrow'
                            : `In ${calc.daysRemaining}d`}
                        </Badge>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <h2 className="text-base font-bold">
                    This Month ({getMonthName(today.getMonth() + 1)})
                  </h2>
                  <p className="text-xs text-[#6b5f85] dark:text-violet-300/80">
                    All celebrations happening this calendar month
                  </p>
                </div>
                <Badge variant="pink">{thisMonthBirthdays.length}</Badge>
              </CardHeader>
              <CardContent>
                {thisMonthBirthdays.length === 0 ? (
                  <p className="text-sm text-[#6b5f85] dark:text-violet-300/75 py-3">
                    No birthdays recorded in {getMonthName(today.getMonth() + 1)}.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {thisMonthBirthdays.map(({ person, calc }) => (
                      <Link
                        key={person.id}
                        href={`/people/${person.id}`}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-pink-50/50 dark:bg-pink-950/25 hover:bg-pink-100/60 transition"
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
                              {person.birthDay} {getMonthName(person.birthMonth)}
                              {calc.turningAge !== null
                                ? ` • Turns ${calc.turningAge}`
                                : ''}
                            </p>
                          </div>
                        </div>
                        <Badge variant={calc.isBirthdayToday ? 'emerald' : 'lavender'}>
                          {calc.isBirthdayToday
                            ? 'Today!'
                            : `${calc.daysRemaining}d`}
                        </Badge>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      <PersonFormModal
        open={addPersonOpen}
        onClose={() => setAddPersonOpen(false)}
      />
      <GiftFormModal
        open={addGiftOpen}
        onClose={() => setAddGiftOpen(false)}
      />
      <QuickWishModal
        open={Boolean(wishPerson)}
        onClose={() => setWishPerson(null)}
        person={wishPerson}
      />
    </div>
  );
}
