'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  MessageSquareHeart,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useBirthdayBuddy } from '@/context/birthday-context';
import { WISH_TEMPLATES, applyWishTemplate } from '@/lib/wish-templates';
import { buildWhatsAppUrl } from '@/lib/utils';
import type { WishCategory } from '@/types';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  Select,
  Textarea,
} from '@/components/ui/primitives';

export default function WishesPage() {
  const {
    people,
    birthdayWishes,
    addWish,
    updateWish,
    deleteWish,
    showToast,
  } = useBirthdayBuddy();

  const [selectedPersonId, setSelectedPersonId] = useState<string>(
    people[0]?.id ?? ''
  );
  const [category, setCategory] =
    useState<Exclude<WishCategory, 'Custom'>>('Emotional');
  const [draftMessage, setDraftMessage] = useState<string>(() => {
    const first = people[0];
    return applyWishTemplate(
      WISH_TEMPLATES[0].template,
      first?.fullName ?? 'Friend'
    );
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedPerson = useMemo(
    () => people.find((p) => p.id === selectedPersonId) ?? null,
    [people, selectedPersonId]
  );

  const personById = useMemo(
    () => new Map(people.map((p) => [p.id, p])),
    [people]
  );

  const templatesForCategory = useMemo(
    () => WISH_TEMPLATES.filter((t) => t.category === category),
    [category]
  );

  const handleSelectPerson = (id: string) => {
    setSelectedPersonId(id);
    const p = people.find((x) => x.id === id);
    const tpl = templatesForCategory[0] ?? WISH_TEMPLATES[0];
    setDraftMessage(applyWishTemplate(tpl.template, p?.fullName ?? 'Friend'));
  };

  const handleCopy = async (text: string, id: string = 'draft') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      showToast('Copied to clipboard!', undefined, 'success');
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      showToast('Copy failed', 'Please copy manually.', 'error');
    }
  };

  const handleSaveWish = async () => {
    if (!draftMessage.trim()) {
      showToast('Please write a wish first', undefined, 'error');
      return;
    }
    await addWish({
      personId: selectedPersonId || null,
      category,
      message: draftMessage,
    });
  };

  const draftWaUrl = selectedPerson
    ? buildWhatsAppUrl(
        selectedPerson.phoneCountryCode,
        selectedPerson.phoneNumber,
        draftMessage
      )
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Birthday Wish Manager</h1>
        <p className="text-sm text-[#6b5f85] dark:text-violet-300/80">
          Craft heartfelt, funny, or formal wishes with editable templates and send via WhatsApp.
        </p>
      </div>

      {/* Composer */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-pink-500" />
            <h2 className="text-lg font-bold">Compose & Preview Wish</h2>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Recipient
              </label>
              <Select
                value={selectedPersonId}
                onChange={(e) => handleSelectPerson(e.target.value)}
              >
                <option value="">General / No specific person</option>
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} ({p.relationship})
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Wish Category
              </label>
              <Select
                value={category}
                onChange={(e) => {
                  const cat = e.target.value as Exclude<WishCategory, 'Custom'>;
                  setCategory(cat);
                  const tpl = WISH_TEMPLATES.find((t) => t.category === cat);
                  if (tpl) {
                    setDraftMessage(
                      applyWishTemplate(
                        tpl.template,
                        selectedPerson?.fullName ?? 'Friend'
                      )
                    );
                  }
                }}
              >
                {[
                  'Emotional',
                  'Funny',
                  'Short',
                  'Formal',
                  'Best Friend',
                  'Family',
                ].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold mb-2">Templates</p>
            <div className="flex flex-wrap gap-2">
              {templatesForCategory.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() =>
                    setDraftMessage(
                      applyWishTemplate(
                        tpl.template,
                        selectedPerson?.fullName ?? 'Friend'
                      )
                    )
                  }
                  className="px-3 py-1.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-200 text-xs font-medium cursor-pointer transition"
                >
                  {tpl.title}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Editable Message Preview
            </label>
            <Textarea
              rows={4}
              value={draftMessage}
              onChange={(e) => setDraftMessage(e.target.value)}
              placeholder="Write your personalized birthday message..."
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                onClick={() => handleCopy(draftMessage, 'draft')}
              >
                {copiedId === 'draft' ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copiedId === 'draft' ? 'Copied' : 'Copy Wish'}
              </Button>
              <Button variant="secondary" onClick={handleSaveWish}>
                <Save className="h-4 w-4" />
                Save Wish
              </Button>
            </div>

            {draftWaUrl ? (
              <a
                href={draftWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center h-10 px-4 text-sm rounded-xl gap-2 font-medium bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
              >
                <ExternalLink className="h-4 w-4" />
                Send via WhatsApp
              </a>
            ) : (
              <span className="text-xs text-[#6b5f85] dark:text-violet-300/75">
                {selectedPerson
                  ? 'Add a phone number on their profile to open WhatsApp directly.'
                  : 'Select a person with a phone number for WhatsApp deep link.'}
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Saved Wishes List */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold">Saved Wishes ({birthdayWishes.length})</h2>
        </CardHeader>
        <CardContent>
          {birthdayWishes.length === 0 ? (
            <EmptyState
              icon={<MessageSquareHeart className="h-7 w-7" />}
              title="No saved wishes yet"
              description="Save your favourite customized birthday wishes above for quick access."
            />
          ) : (
            <div className="space-y-3">
              {birthdayWishes.map((w) => {
                const p = w.personId ? personById.get(w.personId) : null;
                const waUrl = p
                  ? buildWhatsAppUrl(p.phoneCountryCode, p.phoneNumber, w.message)
                  : null;
                return (
                  <div
                    key={w.id}
                    className="p-4 rounded-2xl border border-[#e9e2fb] dark:border-[#2e2447] space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {p && <Badge variant="lavender">{p.fullName}</Badge>}
                        <Badge variant="pink">{w.category}</Badge>
                        {w.isSent && <Badge variant="emerald">Sent</Badge>}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleCopy(w.message, w.id)}
                        >
                          {copiedId === w.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          Copy
                        </Button>
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() =>
                              updateWish(w.id, {
                                isSent: true,
                                sentAt: new Date().toISOString(),
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
                          >
                            <ExternalLink className="h-3 w-3" />
                            WhatsApp
                          </a>
                        )}
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => deleteWish(w.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                        </Button>
                      </div>
                    </div>
                    <p className="text-sm whitespace-pre-wrap">{w.message}</p>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
