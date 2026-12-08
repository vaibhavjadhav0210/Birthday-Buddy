'use client';

import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, Save, Sparkles } from 'lucide-react';
import { useBirthdayBuddy } from '@/context/birthday-context';
import { WISH_TEMPLATES, applyWishTemplate } from '@/lib/wish-templates';
import { buildWhatsAppUrl } from '@/lib/utils';
import type { Person, WishCategory } from '@/types';
import { Button, Modal, Select, Textarea } from '@/components/ui/primitives';

interface QuickWishModalProps {
  open: boolean;
  onClose: () => void;
  person: Person | null;
}

export function QuickWishModal({ open, onClose, person }: QuickWishModalProps) {
  const { addWish, showToast } = useBirthdayBuddy();
  const [category, setCategory] = useState<Exclude<WishCategory, 'Custom'>>('Emotional');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  const filteredTemplates = WISH_TEMPLATES.filter((t) => t.category === category);

  useEffect(() => {
    if (!open || !person) return;
    const defaultTpl =
      WISH_TEMPLATES.find((t) => t.category === category) ?? WISH_TEMPLATES[0];
    setMessage(applyWishTemplate(defaultTpl.template, person.fullName));
    setCopied(false);
  }, [open, person, category]);

  if (!person) return null;

  const whatsappUrl = buildWhatsAppUrl(
    person.phoneCountryCode,
    person.phoneNumber,
    message
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      showToast('Wish copied to clipboard!', undefined, 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Copy failed', 'Please copy the text manually.', 'error');
    }
  };

  const handleSave = async () => {
    if (!message.trim()) return;
    await addWish({
      personId: person.id,
      category,
      message,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Send Birthday Wish to ${person.fullName}`}
      subtitle="Choose a template, customize your message, then copy or open WhatsApp."
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Category</label>
            <Select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as Exclude<WishCategory, 'Custom'>)
              }
            >
              {['Emotional', 'Funny', 'Short', 'Formal', 'Best Friend', 'Family'].map(
                (cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                )
              )}
            </Select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Quick Templates
            </label>
            <div className="flex flex-wrap gap-1.5">
              {filteredTemplates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() =>
                    setMessage(applyWishTemplate(tpl.template, person.fullName))
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-violet-50 hover:bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-200 cursor-pointer transition"
                >
                  <Sparkles className="h-3 w-3" />
                  {tpl.title}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1.5">
            Editable Message Preview
          </label>
          <Textarea
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your personalized birthday wish..."
          />
        </div>

        {!whatsappUrl && (
          <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 rounded-xl">
            No phone number saved for {person.fullName}. You can still copy the wish or save it.
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#f0ebfc] dark:border-[#2e2447]">
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" onClick={handleCopy}>
              {copied ? (
                <Check className="h-4 w-4 text-emerald-600" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copied ? 'Copied' : 'Copy Wish'}
            </Button>
            <Button type="button" variant="secondary" onClick={handleSave}>
              <Save className="h-4 w-4" />
              Save Wish
            </Button>
          </div>

          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center h-10 px-4 text-sm rounded-xl gap-2 font-medium bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition"
            >
              <ExternalLink className="h-4 w-4" />
              Open WhatsApp
            </a>
          )}
        </div>
      </div>
    </Modal>
  );
}
