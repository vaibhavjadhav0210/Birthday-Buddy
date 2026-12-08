'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Edit2,
  Heart,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { useBirthdayBuddy } from '@/context/birthday-context';
import { calculateBirthdayDetails, getMonthName } from '@/lib/age-calculator';
import { RELATIONSHIP_CATEGORIES, type Person } from '@/types';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Input,
  Modal,
  Select,
} from '@/components/ui/primitives';
import { PersonFormModal } from '@/components/people/person-form-modal';

export default function PeoplePage() {
  const { people, settings, toggleFavourite, deletePerson } = useBirthdayBuddy();
  const [search, setSearch] = useState('');
  const [relationshipFilter, setRelationshipFilter] = useState('All');
  const [monthFilter, setMonthFilter] = useState('All');
  const [onlyFavourites, setOnlyFavourites] = useState(false);
  const [sortBy, setSortBy] = useState<'nearest' | 'name' | 'age'>('nearest');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState<Person | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Person | null>(null);

  const recentlyAdded = useMemo(
    () =>
      [...people]
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .slice(0, 4),
    [people]
  );

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = people
      .map((person) => ({
        person,
        calc: calculateBirthdayDetails(person, settings.timezone),
      }))
      .filter(({ person }) => {
        if (q && !person.fullName.toLowerCase().includes(q)) return false;
        if (
          relationshipFilter !== 'All' &&
          person.relationship !== relationshipFilter
        )
          return false;
        if (
          monthFilter !== 'All' &&
          person.birthMonth !== Number(monthFilter)
        )
          return false;
        if (onlyFavourites && !person.isFavourite) return false;
        return true;
      });

    list.sort((a, b) => {
      if (sortBy === 'name') {
        return a.person.fullName.localeCompare(b.person.fullName);
      }
      if (sortBy === 'age') {
        const ageA = a.calc.currentAge ?? -1;
        const ageB = b.calc.currentAge ?? -1;
        return ageB - ageA;
      }
      return a.calc.daysRemaining - b.calc.daysRemaining;
    });

    return list;
  }, [
    people,
    settings.timezone,
    search,
    relationshipFilter,
    monthFilter,
    onlyFavourites,
    sortBy,
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">All People</h1>
          <p className="text-sm text-[#6b5f85] dark:text-violet-300/80">
            Manage friends, family, relatives, teachers, and colleagues ({people.length} saved).
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingPerson(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Person
        </Button>
      </div>

      {/* Filters & Search */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="h-4 w-4 text-[#8c7ea8] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name..."
              className="pl-10"
            />
          </div>

          <Select
            value={relationshipFilter}
            onChange={(e) => setRelationshipFilter(e.target.value)}
            aria-label="Filter by relationship"
          >
            <option value="All">All Relationships</option>
            {RELATIONSHIP_CATEGORIES.map((rel) => (
              <option key={rel} value={rel}>
                {rel}
              </option>
            ))}
          </Select>

          <Select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label="Filter by birth month"
          >
            <option value="All">All Months</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                {getMonthName(m)}
              </option>
            ))}
          </Select>

          <Select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'nearest' | 'name' | 'age')
            }
            aria-label="Sort people"
          >
            <option value="nearest">Sort: Nearest Birthday</option>
            <option value="name">Sort: Alphabetical (A-Z)</option>
            <option value="age">Sort: Age (Oldest first)</option>
          </Select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setOnlyFavourites((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer transition ${
              onlyFavourites
                ? 'bg-pink-50 border-pink-200 text-pink-700 dark:bg-pink-950/60 dark:border-pink-800 dark:text-pink-200'
                : 'bg-white border-[#e2d8fa] text-[#6b5f85] dark:bg-[#140f21] dark:border-[#372b54]'
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 ${
                onlyFavourites ? 'fill-pink-500 text-pink-500' : ''
              }`}
            />
            Favourites Only
          </button>

          <span className="text-xs text-[#6b5f85] dark:text-violet-300/80">
            Showing {filteredAndSorted.length} of {people.length} people
          </span>
        </div>
      </Card>

      {/* Recently Added */}
      {recentlyAdded.length > 0 && !search && relationshipFilter === 'All' && (
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6b5f85] dark:text-violet-300/80 mb-2.5 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-pink-500" />
            Recently Added
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {recentlyAdded.map((p) => (
              <Link
                key={p.id}
                href={`/people/${p.id}`}
                className="flex items-center gap-2.5 p-3 rounded-2xl border border-[#e9e2fb] dark:border-[#2e2447] bg-white/80 dark:bg-[#1a1428]/80 hover:border-violet-300 transition"
              >
                <Avatar name={p.fullName} photoUrl={p.photoUrl} size="sm" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{p.fullName}</p>
                  <p className="text-[11px] text-[#6b5f85] dark:text-violet-300/75 truncate">
                    {p.birthDay} {getMonthName(p.birthMonth)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* People Grid */}
      {filteredAndSorted.length === 0 ? (
        <EmptyState
          icon={<Users className="h-7 w-7" />}
          title={people.length === 0 ? 'No people added yet' : 'No matching people'}
          description={
            people.length === 0
              ? 'Add your first friend or family member to start tracking birthdays.'
              : 'Try adjusting your search query or filters.'
          }
          action={
            people.length === 0 ? (
              <Button
                onClick={() => {
                  setEditingPerson(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Add Person
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredAndSorted.map(({ person, calc }) => (
            <Card key={person.id} className="hover:shadow-md transition-shadow">
              <CardContent className="pt-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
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
                      <h3 className="font-bold text-base group-hover:text-violet-600 transition truncate">
                        {person.fullName}
                      </h3>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <Badge variant="lavender">{person.relationship}</Badge>
                        {person.city && (
                          <span className="text-xs text-[#6b5f85] dark:text-violet-300/75">
                            {person.city}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={() => toggleFavourite(person.id)}
                    aria-label="Toggle favourite"
                    className="p-1.5 rounded-lg hover:bg-pink-50 dark:hover:bg-pink-950/40 cursor-pointer"
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        person.isFavourite
                          ? 'fill-pink-500 text-pink-500'
                          : 'text-[#8c7ea8]'
                      }`}
                    />
                  </button>
                </div>

                <div className="rounded-xl bg-violet-50/70 dark:bg-violet-950/35 p-3 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#6b5f85] dark:text-violet-300">
                      DOB: {calc.formattedDob}
                    </span>
                    <span className="font-semibold text-violet-700 dark:text-violet-200">
                      {calc.isBirthdayToday
                        ? 'Today! 🎂'
                        : `${calc.daysRemaining}d left`}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-[#1e1633] dark:text-violet-100">
                    {calc.countdownSummary}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <Link
                    href={`/people/${person.id}`}
                    className="text-xs font-semibold text-violet-600 dark:text-violet-300 hover:underline"
                  >
                    View Profile →
                  </Link>
                  <div className="flex items-center gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Edit ${person.fullName}`}
                      onClick={() => {
                        setEditingPerson(person);
                        setModalOpen(true);
                      }}
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Delete ${person.fullName}`}
                      onClick={() => setConfirmDelete(person)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <PersonFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingPerson(null);
        }}
        editingPerson={editingPerson}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title="Delete Person?"
        subtitle="This will also remove their saved gifts, wishes, and reminder preferences."
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#5b4f75] dark:text-violet-200">
            Are you sure you want to delete{' '}
            <strong>{confirmDelete?.fullName}</strong>? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                if (confirmDelete) {
                  await deletePerson(confirmDelete.id);
                  setConfirmDelete(null);
                }
              }}
            >
              Delete Permanently
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
