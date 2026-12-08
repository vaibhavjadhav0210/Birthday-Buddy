'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Bell,
  Cake,
  Copy,
  Edit2,
  ExternalLink,
  Gift,
  Heart,
  Mail,
  MapPin,
  MessageSquareHeart,
  Phone,
  Plus,
  Trash2,
} from 'lucide-react';
import { useBirthdayBuddy } from '@/context/birthday-context';
import { calculateBirthdayDetails } from '@/lib/age-calculator';
import { buildWhatsAppUrl, formatCurrency } from '@/lib/utils';
import { GIFT_STATUSES, type GiftIdea } from '@/types';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Input,
  Modal,
  Select,
} from '@/components/ui/primitives';
import { PersonFormModal } from '@/components/people/person-form-modal';
import { GiftFormModal } from '@/components/gifts/gift-form-modal';
import { QuickWishModal } from '@/components/wishes/quick-wish-modal';

const REMINDER_PRESETS = [30, 14, 7, 3, 1, 0];

export default function PersonProfilePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    people,
    giftIdeas,
    birthdayWishes,
    reminderPreferences,
    notifications,
    settings,
    toggleFavourite,
    deletePerson,
    updateGiftIdea,
    deleteGiftIdea,
    upsertReminderPreference,
    showToast,
  } = useBirthdayBuddy();

  const person = people.find((p) => p.id === params?.id);

  const [editOpen, setEditOpen] = useState(false);
  const [giftModalOpen, setGiftModalOpen] = useState(false);
  const [editingGift, setEditingGift] = useState<GiftIdea | null>(null);
  const [wishModalOpen, setWishModalOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [customDayInput, setCustomDayInput] = useState('');

  const personGifts = useMemo(
    () =>
      giftIdeas.filter(
        (g) => g.personId === person?.id && !g.isRememberIdea
      ),
    [giftIdeas, person?.id]
  );

  const personWishes = useMemo(
    () => birthdayWishes.filter((w) => w.personId === person?.id),
    [birthdayWishes, person?.id]
  );

  const personNotifications = useMemo(
    () => notifications.filter((n) => n.personId === person?.id).slice(0, 8),
    [notifications, person?.id]
  );

  const pref = useMemo(
    () => reminderPreferences.find((rp) => rp.personId === person?.id),
    [reminderPreferences, person?.id]
  );

  if (!person) {
    return (
      <Card className="p-8 text-center max-w-lg mx-auto my-8">
        <h1 className="text-xl font-bold mb-2">Person not found</h1>
        <p className="text-sm text-[#6b5f85] mb-5">
          This birthday profile may have been deleted or does not exist.
        </p>
        <Link href="/people">
          <Button>Back to All People</Button>
        </Link>
      </Card>
    );
  }

  const calc = calculateBirthdayDetails(person, settings.timezone);
  const defaultWaUrl = buildWhatsAppUrl(
    person.phoneCountryCode,
    person.phoneNumber,
    personWishes[0]?.message ??
      `Happy Birthday ${person.fullName}! 🎂 Wishing you a wonderful day and an amazing year ahead! ❤️`
  );

  const effectiveDays = pref
    ? pref.useGlobalDefaults
      ? settings.defaultReminderDays
      : pref.reminderDays
    : settings.defaultReminderDays;

  const toggleReminderDay = async (day: number) => {
    const current = new Set(effectiveDays);
    if (current.has(day)) {
      current.delete(day);
    } else {
      current.add(day);
    }
    const sorted = Array.from(current).sort((a, b) => b - a);
    await upsertReminderPreference(person.id, {
      useGlobalDefaults: false,
      reminderDays: sorted,
    });
  };

  const addCustomReminderDay = async () => {
    const n = Number(customDayInput);
    if (!Number.isInteger(n) || n < 0 || n > 365) {
      showToast('Enter a valid number of days (0–365)', undefined, 'error');
      return;
    }
    const merged = Array.from(new Set([...effectiveDays, n])).sort(
      (a, b) => b - a
    );
    await upsertReminderPreference(person.id, {
      useGlobalDefaults: false,
      reminderDays: merged,
    });
    setCustomDayInput('');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/people"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5b4f75] dark:text-violet-300 hover:text-violet-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to All People
        </Link>
      </div>

      {/* Hero Profile Card */}
      <Card className="overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-violet-600/20 via-pink-500/20 to-purple-500/20 dark:from-violet-900/50 dark:via-pink-900/40 dark:to-purple-900/50" />
        <CardContent className="-mt-12 pb-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              <Avatar
                name={person.fullName}
                photoUrl={person.photoUrl}
                size="xl"
              />
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-bold">
                    {person.fullName}
                  </h1>
                  <button
                    type="button"
                    onClick={() => toggleFavourite(person.id)}
                    aria-label="Toggle favourite"
                    className="p-1.5 rounded-xl hover:bg-pink-50 dark:hover:bg-pink-950/40 cursor-pointer"
                  >
                    <Heart
                      className={`h-5 w-5 ${
                        person.isFavourite
                          ? 'fill-pink-500 text-pink-500'
                          : 'text-[#8c7ea8]'
                      }`}
                    />
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="lavender">{person.relationship}</Badge>
                  <Badge variant={calc.isBirthdayToday ? 'pink' : 'emerald'}>
                    {calc.isBirthdayToday
                      ? 'Birthday Today! 🎂'
                      : `${calc.daysRemaining} days left`}
                  </Badge>
                  {calc.isLeapDayAdjusted && (
                    <Badge variant="amber">
                      Feb 29 → Feb 28 in non-leap year
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                <Edit2 className="h-3.5 w-3.5" />
                Edit Profile
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setEditingGift(null);
                  setGiftModalOpen(true);
                }}
              >
                <Gift className="h-3.5 w-3.5" />
                Plan Gift
              </Button>
              <Button size="sm" onClick={() => setWishModalOpen(true)}>
                <MessageSquareHeart className="h-3.5 w-3.5" />
                Create Wish
              </Button>
              {defaultWaUrl && (
                <a
                  href={defaultWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center h-8 px-3 text-xs rounded-xl gap-1.5 font-medium bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  WhatsApp
                </a>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmDeleteOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5 text-rose-500" />
              </Button>
            </div>
          </div>

          {/* Smart Age Calculator Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
            <div className="p-3.5 rounded-2xl bg-violet-50/70 dark:bg-violet-950/35 border border-violet-100 dark:border-violet-800/40">
              <p className="text-[11px] font-medium text-[#6b5f85] dark:text-violet-300">
                Date of Birth
              </p>
              <p className="text-sm font-bold mt-1">{calc.formattedDob}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-pink-50/70 dark:bg-pink-950/35 border border-pink-100 dark:border-pink-800/40">
              <p className="text-[11px] font-medium text-[#6b5f85] dark:text-violet-300">
                Current Age
              </p>
              <p className="text-sm font-bold mt-1">
                {calc.currentAge !== null ? `${calc.currentAge} years` : 'Unknown'}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-purple-50/70 dark:bg-purple-950/35 border border-purple-100 dark:border-purple-800/40">
              <p className="text-[11px] font-medium text-[#6b5f85] dark:text-violet-300">
                Next Birthday
              </p>
              <p className="text-sm font-bold mt-1">{calc.formattedNextBirthday}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-100 dark:border-indigo-800/40">
              <p className="text-[11px] font-medium text-[#6b5f85] dark:text-violet-300">
                Countdown
              </p>
              <p className="text-sm font-bold mt-1">{calc.countdownSummary}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Details + Contact */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <h2 className="text-base font-bold">Contact & Personal Details</h2>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-violet-500 shrink-0" />
                <span>
                  {person.phoneNumber
                    ? `${person.phoneCountryCode} ${person.phoneNumber}`
                    : 'No phone number saved'}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-violet-500 shrink-0" />
                <span>{person.email || 'No email saved'}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-violet-500 shrink-0" />
                <span>{person.city || 'No city saved'}</span>
              </div>

              <div className="pt-3 border-t border-[#f0ebfc] dark:border-[#2e2447] space-y-2.5">
                <div>
                  <p className="text-xs font-semibold text-[#6b5f85] dark:text-violet-300">
                    Favourite Things
                  </p>
                  <p className="text-sm mt-0.5">
                    {person.favouriteThings || 'Not added yet'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#6b5f85] dark:text-violet-300">
                    Gift Preferences
                  </p>
                  <p className="text-sm mt-0.5">
                    {person.giftPreferences || 'Not added yet'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#6b5f85] dark:text-violet-300">
                    Personal Notes
                  </p>
                  <p className="text-sm mt-0.5">
                    {person.personalNotes || 'No notes'}
                  </p>
                </div>
                {person.importantDetails && (
                  <div>
                    <p className="text-xs font-semibold text-amber-600 dark:text-amber-300">
                      Important Details
                    </p>
                    <p className="text-sm mt-0.5">{person.importantDetails}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Reminder Preferences */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-violet-600" />
                <h2 className="text-base font-bold">Reminder Settings</h2>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex items-center justify-between">
                <span>Reminders Enabled</span>
                <input
                  type="checkbox"
                  checked={pref ? pref.enabled : true}
                  onChange={(e) =>
                    upsertReminderPreference(person.id, {
                      enabled: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-violet-600 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between">
                <span>Use Global Defaults</span>
                <input
                  type="checkbox"
                  checked={pref ? pref.useGlobalDefaults : true}
                  onChange={(e) =>
                    upsertReminderPreference(person.id, {
                      useGlobalDefaults: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-violet-600 cursor-pointer"
                />
              </div>

              <div>
                <p className="text-xs font-semibold text-[#6b5f85] dark:text-violet-300 mb-2">
                  Notify Me Before Birthday
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from(new Set([...REMINDER_PRESETS, ...effectiveDays]))
                    .sort((a, b) => b - a)
                    .map((day) => {
                      const active = effectiveDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleReminderDay(day)}
                          className={`px-2.5 py-1 rounded-xl text-xs font-medium border cursor-pointer transition ${
                            active
                              ? 'bg-violet-600 text-white border-violet-600'
                              : 'bg-white dark:bg-[#140f21] border-[#e2d8fa] dark:border-[#372b54] text-[#6b5f85]'
                          }`}
                        >
                          {day === 0 ? 'On Birthday' : `${day}d before`}
                        </button>
                      );
                    })}
                </div>
              </div>

              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="Custom days (e.g. 5)"
                  value={customDayInput}
                  onChange={(e) => setCustomDayInput(e.target.value)}
                />
                <Button size="sm" variant="secondary" onClick={addCustomReminderDay}>
                  Add
                </Button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#6b5f85] dark:text-violet-300 mb-1">
                  Notification Time
                </label>
                <Input
                  type="time"
                  value={
                    pref && !pref.useGlobalDefaults
                      ? pref.notificationTime
                      : settings.defaultNotificationTime
                  }
                  onChange={(e) =>
                    upsertReminderPreference(person.id, {
                      useGlobalDefaults: false,
                      notificationTime: e.target.value,
                    })
                  }
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Gifts, Wishes, History */}
        <div className="lg:col-span-2 space-y-6">
          {/* Gift Ideas */}
          <Card>
            <CardHeader>
              <div>
                <h2 className="text-base font-bold">Saved Gift Ideas</h2>
                <p className="text-xs text-[#6b5f85] dark:text-violet-300/80">
                  Track gift ideas, budget, and purchase progress
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => {
                  setEditingGift(null);
                  setGiftModalOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Gift
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {personGifts.length === 0 ? (
                <p className="text-sm text-[#6b5f85] py-2">
                  No gift ideas saved for {person.fullName} yet.
                </p>
              ) : (
                personGifts.map((gift) => (
                  <div
                    key={gift.id}
                    className="p-4 rounded-2xl border border-[#e9e2fb] dark:border-[#2e2447] bg-violet-50/40 dark:bg-violet-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-sm">{gift.name}</p>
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
                      {gift.productUrl && (
                        <a
                          href={gift.productUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-violet-600 hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Shopping Link
                        </a>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Select
                        className="w-32 h-8 text-xs"
                        value={gift.status}
                        onChange={(e) =>
                          updateGiftIdea(gift.id, {
                            status: e.target.value as GiftIdea['status'],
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
                          setGiftModalOpen(true);
                        }}
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => deleteGiftIdea(gift.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Saved Birthday Wishes */}
          <Card>
            <CardHeader>
              <div>
                <h2 className="text-base font-bold">Saved Birthday Wishes</h2>
                <p className="text-xs text-[#6b5f85] dark:text-violet-300/80">
                  Personalized messages ready to copy or send on WhatsApp
                </p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => setWishModalOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                New Wish
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {personWishes.length === 0 ? (
                <p className="text-sm text-[#6b5f85] py-2">
                  No wishes saved yet. Click &ldquo;New Wish&rdquo; to compose one.
                </p>
              ) : (
                personWishes.map((wish) => {
                  const waUrl = buildWhatsAppUrl(
                    person.phoneCountryCode,
                    person.phoneNumber,
                    wish.message
                  );
                  return (
                    <div
                      key={wish.id}
                      className="p-4 rounded-2xl border border-[#e9e2fb] dark:border-[#2e2447] space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <Badge variant="pink">{wish.category}</Badge>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={async () => {
                              await navigator.clipboard.writeText(wish.message);
                              showToast('Wish copied!', undefined, 'success');
                            }}
                          >
                            <Copy className="h-3.5 w-3.5" />
                            Copy
                          </Button>
                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
                            >
                              <ExternalLink className="h-3 w-3" />
                              WhatsApp
                            </a>
                          )}
                        </div>
                      </div>
                      <p className="text-sm whitespace-pre-wrap">{wish.message}</p>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          {/* Reminder / Birthday History */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Cake className="h-4 w-4 text-pink-500" />
                <h2 className="text-base font-bold">Notification & Reminder History</h2>
              </div>
            </CardHeader>
            <CardContent>
              {personNotifications.length === 0 ? (
                <p className="text-sm text-[#6b5f85]">
                  No notifications triggered yet for {person.fullName}.
                </p>
              ) : (
                <div className="space-y-2">
                  {personNotifications.map((n) => (
                    <div
                      key={n.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-violet-50/50 dark:bg-violet-950/25 text-xs"
                    >
                      <div>
                        <p className="font-semibold">{n.title}</p>
                        <p className="text-[#6b5f85] dark:text-violet-300/75">
                          {n.body}
                        </p>
                      </div>
                      <Badge variant="slate">
                        {new Date(n.createdAt).toLocaleDateString()}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <PersonFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editingPerson={person}
      />

      <GiftFormModal
        open={giftModalOpen}
        onClose={() => {
          setGiftModalOpen(false);
          setEditingGift(null);
        }}
        defaultPersonId={person.id}
        editingGift={editingGift}
      />

      <QuickWishModal
        open={wishModalOpen}
        onClose={() => setWishModalOpen(false)}
        person={person}
      />

      <Modal
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title={`Delete ${person.fullName}?`}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#5b4f75] dark:text-violet-200">
            This will permanently delete {person.fullName} and their associated gifts, wishes, and reminders.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                await deletePerson(person.id);
                router.push('/people');
              }}
            >
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
