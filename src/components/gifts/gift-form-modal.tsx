'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useBirthdayBuddy } from '@/context/birthday-context';
import { giftSchema, type GiftFormValues } from '@/lib/validation';
import { GIFT_STATUSES, type GiftIdea } from '@/types';
import {
  Button,
  Input,
  Modal,
  Select,
  Textarea,
} from '@/components/ui/primitives';

interface GiftFormModalProps {
  open: boolean;
  onClose: () => void;
  defaultPersonId?: string | null;
  defaultRememberIdea?: boolean;
  editingGift?: GiftIdea | null;
}

export function GiftFormModal({
  open,
  onClose,
  defaultPersonId = null,
  defaultRememberIdea = false,
  editingGift = null,
}: GiftFormModalProps) {
  const { people, settings, addGiftIdea, updateGiftIdea, showToast } =
    useBirthdayBuddy();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<GiftFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(giftSchema) as any,
    defaultValues: {
      personId: defaultPersonId ?? '',
      name: '',
      description: '',
      estimatedPrice: 0,
      actualPrice: null,
      productUrl: '',
      notes: '',
      status: 'Idea',
      isRememberIdea: defaultRememberIdea,
    },
  });

  const isRemember = watch('isRememberIdea');

  useEffect(() => {
    if (!open) return;
    if (editingGift) {
      reset({
        personId: editingGift.personId ?? '',
        name: editingGift.name,
        description: editingGift.description ?? '',
        estimatedPrice: editingGift.estimatedPrice,
        actualPrice: editingGift.actualPrice ?? null,
        productUrl: editingGift.productUrl ?? '',
        notes: editingGift.notes ?? '',
        status: editingGift.status,
        isRememberIdea: editingGift.isRememberIdea,
      });
    } else {
      reset({
        personId: defaultPersonId ?? (people[0]?.id || ''),
        name: '',
        description: '',
        estimatedPrice: 0,
        actualPrice: null,
        productUrl: '',
        notes: '',
        status: 'Idea',
        isRememberIdea: defaultRememberIdea,
      });
    }
  }, [open, editingGift, defaultPersonId, defaultRememberIdea, people, reset]);

  const onSubmit = async (values: GiftFormValues) => {
    setSubmitting(true);
    try {
      if (editingGift) {
        await updateGiftIdea(editingGift.id, {
          personId: values.isRememberIdea ? null : values.personId || null,
          name: values.name,
          description: values.description || null,
          estimatedPrice: Number(values.estimatedPrice) || 0,
          actualPrice:
            values.actualPrice !== null && values.actualPrice !== undefined
              ? Number(values.actualPrice)
              : null,
          productUrl: values.productUrl || null,
          notes: values.notes || null,
          status: values.status as GiftIdea['status'],
          isRememberIdea: Boolean(values.isRememberIdea),
        });
      } else {
        await addGiftIdea(values);
      }
      onClose();
    } catch (err) {
      showToast(
        'Could not save gift',
        err instanceof Error ? err.message : 'Try again',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingGift ? 'Edit Gift Idea' : 'Plan a Gift Idea'}
      subtitle="Track gift ideas, budget, shopping links, and purchase status."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#4c3f6e] dark:text-violet-200 cursor-pointer">
          <input
            type="checkbox"
            className="rounded accent-violet-600"
            {...register('isRememberIdea')}
          />
          Save to &ldquo;Gift Ideas to Remember&rdquo; (general year-round inspiration)
        </label>

        {!isRemember && (
          <div>
            <label className="block text-xs font-semibold mb-1.5">Person</label>
            <Select {...register('personId')}>
              <option value="">Unassigned</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} ({p.relationship})
                </option>
              ))}
            </Select>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Gift Name <span className="text-rose-500">*</span>
            </label>
            <Input placeholder="e.g. Pour-Over Coffee Kit" {...register('name')} />
            {errors.name && (
              <p className="text-xs text-rose-500 mt-1">{errors.name.message}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Status</label>
            <Select {...register('status')}>
              {GIFT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Estimated Price ({settings.currencySymbol})
            </label>
            <Input type="number" step="0.01" {...register('estimatedPrice')} />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Actual Price Paid ({settings.currencySymbol})
            </label>
            <Input
              type="number"
              step="0.01"
              placeholder="Optional"
              {...register('actualPrice')}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1.5">
            Product / Shopping URL
          </label>
          <Input
            type="url"
            placeholder="https://..."
            {...register('productUrl')}
          />
          {errors.productUrl && (
            <p className="text-xs text-rose-500 mt-1">{errors.productUrl.message}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1.5">Description</label>
          <Input
            placeholder="Color, size, variant..."
            {...register('description')}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1.5">Notes</label>
          <Textarea rows={2} placeholder="Wrapping ideas, delivery notes..." {...register('notes')} />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[#f0ebfc] dark:border-[#2e2447]">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : editingGift ? 'Save Changes' : 'Save Gift'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
