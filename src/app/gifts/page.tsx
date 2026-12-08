'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Bookmark,
  Edit2,
  ExternalLink,
  Gift,
  Plus,
  ShoppingBag,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useBirthdayBuddy } from '@/context/birthday-context';
import { calculateBirthdayDetails } from '@/lib/age-calculator';
import { formatCurrency } from '@/lib/utils';
import { GIFT_STATUSES, type GiftIdea, type GiftStatus } from '@/types';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  Select,
} from '@/components/ui/primitives';
import { GiftFormModal } from '@/components/gifts/gift-form-modal';

export default function GiftPlannerPage() {
  const {
    people,
    giftIdeas,
    settings,
    updateGiftIdea,
    deleteGiftIdea,
  } = useBirthdayBuddy();

  const [statusFilter, setStatusFilter] = useState<'All' | GiftStatus>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [defaultRemember, setDefaultRemember] = useState(false);
  const [editingGift, setEditingGift] = useState<GiftIdea | null>(null);

  const personById = useMemo(
    () => new Map(people.map((p) => [p.id, p])),
    [people]
  );

  const personGifts = useMemo(
    () => giftIdeas.filter((g) => !g.isRememberIdea),
    [giftIdeas]
  );

  const rememberIdeas = useMemo(
    () => giftIdeas.filter((g) => g.isRememberIdea),
    [giftIdeas]
  );

  const stats = useMemo(() => {
    const plannedTotal = personGifts.reduce(
      (sum, g) => sum + (g.estimatedPrice || 0),
      0
    );
    const actualTotal = personGifts.reduce(
      (sum, g) => sum + (g.actualPrice ?? 0),
      0
    );
    const notPurchasedCount = personGifts.filter(
      (g) => g.status === 'Idea' || g.status === 'Planned'
    ).length;

    return {
      plannedTotal,
      actualTotal,
      notPurchasedCount,
      budget: settings.monthlyGiftBudget,
    };
  }, [personGifts, settings.monthlyGiftBudget]);

  // Upcoming gift purchase reminders (birthdays within 30 days without purchased/wrapped/given gift)
  const urgentReminders = useMemo(() => {
    return people
      .map((p) => ({
        person: p,
        calc: calculateBirthdayDetails(p, settings.timezone),
        gifts: personGifts.filter((g) => g.personId === p.id),
      }))
      .filter(
        ({ calc, gifts }) =>
          calc.daysRemaining <= 30 &&
          !gifts.some((g) =>
            ['Purchased', 'Wrapped', 'Given'].includes(g.status)
          )
      )
      .sort((a, b) => a.calc.daysRemaining - b.calc.daysRemaining);
  }, [people, personGifts, settings.timezone]);

  const filteredPersonGifts = useMemo(() => {
    if (statusFilter === 'All') return personGifts;
    return personGifts.filter((g) => g.status === statusFilter);
  }, [personGifts, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Gift Planner</h1>
          <p className="text-sm text-[#6b5f85] dark:text-violet-300/80">
            Plan gifts ahead, track your budget, and monitor purchase status.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              setEditingGift(null);
              setDefaultRemember(true);
              setModalOpen(true);
            }}
          >
            <Bookmark className="h-4 w-4" />
            Save Idea to Remember
          </Button>
          <Button
            onClick={() => {
              setEditingGift(null);
              setDefaultRemember(false);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Gift Idea
          </Button>
        </div>
      </div>

      {/* Budget & Spending Analytics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6b5f85] dark:text-violet-300">
              Gift Budget
            </span>
            <Wallet className="h-4 w-4 text-violet-600" />
          </div>
          <p className="mt-2 text-2xl font-bold">
            {formatCurrency(stats.budget, settings.currencySymbol)}
          </p>
          <p className="text-[11px] text-[#6b5f85] mt-1">Configurable in Settings</p>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6b5f85] dark:text-violet-300">
              Planned Spend
            </span>
            <Gift className="h-4 w-4 text-pink-600" />
          </div>
          <p className="mt-2 text-2xl font-bold">
            {formatCurrency(stats.plannedTotal, settings.currencySymbol)}
          </p>
          <p className="text-[11px] text-[#6b5f85] mt-1">
            Across {personGifts.length} gift ideas
          </p>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6b5f85] dark:text-violet-300">
              Actual Spent
            </span>
            <ShoppingBag className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold">
            {formatCurrency(stats.actualTotal, settings.currencySymbol)}
          </p>
          <p className="text-[11px] text-[#6b5f85] mt-1">
            {stats.actualTotal <= stats.budget
              ? 'Within budget'
              : 'Above target budget'}
          </p>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6b5f85] dark:text-violet-300">
              Not Purchased Yet
            </span>
            <AlertCircle className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold">{stats.notPurchasedCount}</p>
          <p className="text-[11px] text-[#6b5f85] mt-1">
            Ideas & planned gifts
          </p>
        </Card>
      </div>

      {/* Urgent Gift Purchase Reminders */}
      {urgentReminders.length > 0 && (
        <Card className="border-amber-200/80 dark:border-amber-800/50 bg-amber-50/50 dark:bg-amber-950/20">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-600" />
              <h2 className="text-base font-bold">
                Gift Purchase Reminders (Next 30 Days)
              </h2>
            </div>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2.5">
            {urgentReminders.map(({ person, calc }) => (
              <Link
                key={person.id}
                href={`/people/${person.id}`}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-[#1a1428] border border-amber-200/70 dark:border-amber-800/50 text-xs font-medium hover:border-violet-400 transition"
              >
                <Avatar name={person.fullName} photoUrl={person.photoUrl} size="xs" />
                <span>{person.fullName}</span>
                <Badge variant="amber">
                  {calc.isBirthdayToday ? 'Today!' : `${calc.daysRemaining}d left`}
                </Badge>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Main Gifts List */}
      <Card>
        <CardHeader>
          <div>
            <h2 className="text-lg font-bold">Planned Gifts</h2>
            <p className="text-xs text-[#6b5f85] dark:text-violet-300/80">
              Update status from Idea → Planned → Purchased → Wrapped → Given
            </p>
          </div>
          <Select
            className="w-40"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | GiftStatus)}
          >
            <option value="All">All Statuses</option>
            {GIFT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </CardHeader>
        <CardContent>
          {filteredPersonGifts.length === 0 ? (
            <EmptyState
              icon={<Gift className="h-7 w-7" />}
              title="No gifts in this view"
              description="Add a gift idea for someone's upcoming birthday to keep track of budgets and purchases."
              action={
                <Button
                  onClick={() => {
                    setEditingGift(null);
                    setDefaultRemember(false);
                    setModalOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  Add Gift Idea
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredPersonGifts.map((gift) => {
                const recipient = gift.personId
                  ? personById.get(gift.personId)
                  : null;
                return (
                  <div
                    key={gift.id}
                    className="p-4 rounded-2xl border border-[#e9e2fb] dark:border-[#2e2447] flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-sm">{gift.name}</h3>
                        {recipient && (
                          <Link href={`/people/${recipient.id}`}>
                            <Badge variant="pink">For {recipient.fullName}</Badge>
                          </Link>
                        )}
                        <Badge variant="lavender">
                          Est. {formatCurrency(gift.estimatedPrice, settings.currencySymbol)}
                        </Badge>
                        {gift.actualPrice !== null && gift.actualPrice !== undefined && (
                          <Badge variant="emerald">
                            Paid {formatCurrency(gift.actualPrice, settings.currencySymbol)}
                          </Badge>
                        )}
                      </div>
                      {gift.description && (
                        <p className="text-xs text-[#6b5f85] dark:text-violet-300/80">
                          {gift.description}
                        </p>
                      )}
                      {gift.notes && (
                        <p className="text-xs italic text-[#6b5f85] dark:text-violet-300/70">
                          Note: {gift.notes}
                        </p>
                      )}
                      {gift.productUrl && (
                        <a
                          href={gift.productUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-violet-600 hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Open Shopping Link
                        </a>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Select
                        className="w-32 h-9 text-xs"
                        value={gift.status}
                        onChange={(e) =>
                          updateGiftIdea(gift.id, {
                            status: e.target.value as GiftStatus,
                          })
                        }
                      >
                        {GIFT_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </Select>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setEditingGift(gift);
                          setDefaultRemember(false);
                          setModalOpen(true);
                        }}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => deleteGiftIdea(gift.id)}
                      >
                        <Trash2 className="h-4 w-4 text-rose-500" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Gift Ideas to Remember */}
      <Card>
        <CardHeader>
          <div>
            <h2 className="text-base font-bold">Gift Ideas to Remember</h2>
            <p className="text-xs text-[#6b5f85] dark:text-violet-300/80">
              Save inspiring gift ideas throughout the year before assigning them to someone
            </p>
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setEditingGift(null);
              setDefaultRemember(true);
              setModalOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Idea
          </Button>
        </CardHeader>
        <CardContent>
          {rememberIdeas.length === 0 ? (
            <p className="text-sm text-[#6b5f85]">
              No saved general ideas yet. Save any cool gift you spot during the year!
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {rememberIdeas.map((idea) => (
                <div
                  key={idea.id}
                  className="p-4 rounded-2xl border border-[#e9e2fb] dark:border-[#2e2447] bg-violet-50/40 dark:bg-violet-950/20 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-sm">{idea.name}</p>
                      <Badge variant="lavender">
                        {formatCurrency(idea.estimatedPrice, settings.currencySymbol)}
                      </Badge>
                    </div>
                    {idea.description && (
                      <p className="text-xs text-[#6b5f85] dark:text-violet-300/80 mt-1">
                        {idea.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-end gap-1 pt-2 border-t border-[#efe9fc] dark:border-[#2e2447]">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingGift(idea);
                        setDefaultRemember(true);
                        setModalOpen(true);
                      }}
                    >
                      Edit / Assign
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => deleteGiftIdea(idea.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <GiftFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingGift(null);
        }}
        defaultRememberIdea={defaultRemember}
        editingGift={editingGift}
      />
    </div>
  );
}
