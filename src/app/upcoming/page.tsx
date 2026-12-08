'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Clock, Gift, Heart, MessageSquareHeart, Plus } from 'lucide-react';
import { useBirthdayBuddy } from '@/context/birthday-context';
import { calculateBirthdayDetails, getMonthName } from '@/lib/age-calculator';
import type { Person } from '@/types';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Select,
} from '@/components/ui/primitives';
import { PersonFormModal } from '@/components/people/person-form-modal';
import { QuickWishModal } from '@/components/wishes/quick-wish-modal';

export default function UpcomingBirthdaysPage() {
  const { people, giftIdeas, settings } = useBirthdayBuddy();
  const [windowFilter, setWindowFilter] = useState<'all' | '7' | '30' | '90'>('all');
  const [addOpen, setAddOpen] = useState(false);
  const [wishPerson, setWishPerson] = useState<Person | null>(null);

  const upcoming = useMemo(() => {
    return people
      .map((person) => {
        const calc = calculateBirthdayDetails(person, settings.timezone);
        const gifts = giftIdeas.filter(
          (g) => g.personId === person.id && !g.isRememberIdea
        );
        return { person, calc, gifts };
      })
      .filter(({ calc }) => {
        if (windowFilter === 'all') return true;
        return calc.daysRemaining <= Number(windowFilter);
      })
      .sort((a, b) => a.calc.daysRemaining - b.calc.daysRemaining);
  }, [people, giftIdeas, settings.timezone, windowFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Upcoming Birthdays</h1>
          <p className="text-sm text-[#6b5f85] dark:text-violet-300/80">
            Exact countdowns, turning ages, and gift readiness in chronological order.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select
            className="w-44"
            value={windowFilter}
            onChange={(e) =>
              setWindowFilter(e.target.value as 'all' | '7' | '30' | '90')
            }
          >
            <option value="all">All Upcoming</option>
            <option value="7">Next 7 Days</option>
            <option value="30">Next 30 Days</option>
            <option value="90">Next 90 Days</option>
          </Select>
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Birthday
          </Button>
        </div>
      </div>

      {upcoming.length === 0 ? (
        <EmptyState
          icon={<Clock className="h-7 w-7" />}
          title="No upcoming birthdays in this range"
          description="Try selecting a wider timeframe or add a new birthday."
        />
      ) : (
        <div className="space-y-3">
          {upcoming.map(({ person, calc, gifts }) => {
            const topGift = gifts[0];
            return (
              <Card key={person.id}>
                <CardContent className="pt-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <Link
                    href={`/people/${person.id}`}
                    className="flex items-center gap-4 min-w-0 group"
                  >
                    <Avatar
                      name={person.fullName}
                      photoUrl={person.photoUrl}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="font-bold text-base group-hover:text-violet-600 transition truncate">
                          {person.fullName}
                        </h2>
                        {person.isFavourite && (
                          <Heart className="h-4 w-4 fill-pink-500 text-pink-500 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-[#6b5f85] dark:text-violet-300/80 mt-0.5">
                        {person.relationship} • Born {person.birthDay}{' '}
                        {getMonthName(person.birthMonth)}
                        {person.birthYear ? ` ${person.birthYear}` : ''}
                      </p>
                      <p className="text-sm font-medium text-violet-700 dark:text-violet-200 mt-1">
                        {calc.formattedNextBirthday} — {calc.countdownSummary}
                      </p>
                    </div>
                  </Link>

                  <div className="flex flex-wrap items-center gap-2.5 md:justify-end">
                    <Badge variant={calc.isBirthdayToday ? 'pink' : 'lavender'}>
                      {calc.isBirthdayToday
                        ? 'Today! 🎂'
                        : calc.daysRemaining === 1
                        ? 'Tomorrow'
                        : `${calc.daysRemaining} days left`}
                    </Badge>
                    {topGift ? (
                      <Badge
                        variant={
                          ['Purchased', 'Wrapped', 'Given'].includes(
                            topGift.status
                          )
                            ? 'emerald'
                            : 'amber'
                        }
                      >
                        <Gift className="h-3 w-3" />
                        {topGift.status}
                      </Badge>
                    ) : (
                      <Badge variant="slate">No gift yet</Badge>
                    )}
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setWishPerson(person)}
                    >
                      <MessageSquareHeart className="h-3.5 w-3.5" />
                      Send Wish
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <PersonFormModal open={addOpen} onClose={() => setAddOpen(false)} />
      <QuickWishModal
        open={Boolean(wishPerson)}
        onClose={() => setWishPerson(null)}
        person={wishPerson}
      />
    </div>
  );
}
