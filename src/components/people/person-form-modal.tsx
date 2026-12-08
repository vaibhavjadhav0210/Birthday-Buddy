'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Camera, Heart, Trash2, AlertTriangle } from 'lucide-react';
import { useBirthdayBuddy } from '@/context/birthday-context';
import { personSchema, type PersonFormValues } from '@/lib/validation';
import { RELATIONSHIP_CATEGORIES, type Person } from '@/types';
import {
  Avatar,
  Button,
  Input,
  Modal,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { getMonthName } from '@/lib/age-calculator';

interface PersonFormModalProps {
  open: boolean;
  onClose: () => void;
  editingPerson?: Person | null;
}

const COUNTRY_CODES = ['+91', '+1', '+44', '+61', '+65', '+971', '+49', '+81'];

export function PersonFormModal({
  open,
  onClose,
  editingPerson,
}: PersonFormModalProps) {
  const { people, addPerson, updatePerson, uploadPhoto, showToast } =
    useBirthdayBuddy();
  const [yearUnknown, setYearUnknown] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<PersonFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(personSchema) as any,
    defaultValues: {
      fullName: '',
      photoUrl: null,
      birthMonth: 1,
      birthDay: 1,
      birthYear: 1998,
      relationship: 'Friend',
      phoneCountryCode: '+91',
      phoneNumber: '',
      email: '',
      city: '',
      personalNotes: '',
      favouriteThings: '',
      giftPreferences: '',
      importantDetails: '',
      isFavourite: false,
    },
  });

  const watchedName = watch('fullName');
  const watchedPhoto = watch('photoUrl');
  const watchedMonth = watch('birthMonth');
  const watchedDay = watch('birthDay');
  const watchedFav = watch('isFavourite');

  useEffect(() => {
    if (!open) return;
    setDuplicateWarning(null);
    if (editingPerson) {
      const unknown = editingPerson.birthYear === null || editingPerson.birthYear === undefined;
      setYearUnknown(unknown);
      reset({
        fullName: editingPerson.fullName,
        photoUrl: editingPerson.photoUrl ?? null,
        birthMonth: editingPerson.birthMonth,
        birthDay: editingPerson.birthDay,
        birthYear: editingPerson.birthYear ?? null,
        relationship: editingPerson.relationship,
        phoneCountryCode: editingPerson.phoneCountryCode || '+91',
        phoneNumber: editingPerson.phoneNumber ?? '',
        email: editingPerson.email ?? '',
        city: editingPerson.city ?? '',
        personalNotes: editingPerson.personalNotes ?? '',
        favouriteThings: editingPerson.favouriteThings ?? '',
        giftPreferences: editingPerson.giftPreferences ?? '',
        importantDetails: editingPerson.importantDetails ?? '',
        isFavourite: editingPerson.isFavourite,
      });
    } else {
      setYearUnknown(false);
      reset({
        fullName: '',
        photoUrl: null,
        birthMonth: new Date().getMonth() + 1,
        birthDay: new Date().getDate(),
        birthYear: 1998,
        relationship: 'Friend',
        phoneCountryCode: '+91',
        phoneNumber: '',
        email: '',
        city: '',
        personalNotes: '',
        favouriteThings: '',
        giftPreferences: '',
        importantDetails: '',
        isFavourite: false,
      });
    }
  }, [editingPerson, open, reset]);

  // Accidental duplicate detection
  useEffect(() => {
    const clean = (watchedName || '').trim().toLowerCase();
    if (!clean) {
      setDuplicateWarning(null);
      return;
    }
    const match = people.find(
      (p) =>
        p.id !== editingPerson?.id &&
        p.fullName.trim().toLowerCase() === clean &&
        p.birthMonth === Number(watchedMonth) &&
        p.birthDay === Number(watchedDay)
    );
    if (match) {
      setDuplicateWarning(
        `${match.fullName} with birthday on ${match.birthDay} ${getMonthName(match.birthMonth)} already exists.`
      );
    } else {
      setDuplicateWarning(null);
    }
  }, [watchedName, watchedMonth, watchedDay, people, editingPerson]);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const url = await uploadPhoto(file);
      setValue('photoUrl', url, { shouldDirty: true });
      showToast('Photo uploaded', undefined, 'success');
    } catch (err) {
      showToast(
        'Photo upload failed',
        err instanceof Error ? err.message : 'Try another image',
        'error'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const onSubmit = async (values: PersonFormValues) => {
    if (duplicateWarning) {
      showToast('Duplicate person detected', duplicateWarning, 'error');
      return;
    }
    setSubmitting(true);
    try {
      const payload: PersonFormValues = {
        ...values,
        birthYear: yearUnknown ? null : values.birthYear,
      };
      if (editingPerson) {
        await updatePerson(editingPerson.id, payload);
      } else {
        await addPerson(payload);
      }
      onClose();
    } catch (err) {
      showToast(
        'Could not save person',
        err instanceof Error ? err.message : 'Please try again',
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
      title={editingPerson ? `Edit ${editingPerson.fullName}` : 'Add New Birthday'}
      subtitle="Save birthday details, gift preferences, and contact info."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Photo + Favourite */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-800/40">
          <div className="flex items-center gap-4">
            <Avatar name={watchedName || 'New Person'} photoUrl={watchedPhoto} size="lg" />
            <div className="space-y-1.5">
              <p className="text-sm font-medium">Profile Photo</p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#1a1428] border border-[#e2d8fa] dark:border-[#372b54] text-xs font-medium cursor-pointer hover:bg-violet-50 transition">
                  <Camera className="h-3.5 w-3.5 text-violet-600" />
                  {uploadingPhoto
                    ? 'Uploading...'
                    : watchedPhoto
                    ? 'Replace Photo'
                    : 'Upload Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoChange}
                    disabled={uploadingPhoto}
                  />
                </label>
                {watchedPhoto && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setValue('photoUrl', null)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                    Remove
                  </Button>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setValue('isFavourite', !watchedFav)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-medium transition cursor-pointer ${
              watchedFav
                ? 'bg-pink-50 border-pink-200 text-pink-700 dark:bg-pink-950/60 dark:border-pink-800 dark:text-pink-200'
                : 'bg-white border-[#e2d8fa] text-[#6b5f85] dark:bg-[#1a1428] dark:border-[#372b54]'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${watchedFav ? 'fill-pink-500 text-pink-500' : ''}`} />
            {watchedFav ? 'Favourite' : 'Mark Favourite'}
          </button>
        </div>

        {duplicateWarning && (
          <div className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{duplicateWarning}</span>
          </div>
        )}

        {/* Name & Relationship */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <Input placeholder="e.g. Rahul Sharma" {...register('fullName')} />
            {errors.fullName && (
              <p className="text-xs text-rose-500 mt-1">{errors.fullName.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Relationship <span className="text-rose-500">*</span>
            </label>
            <Select {...register('relationship')}>
              {RELATIONSHIP_CATEGORIES.map((rel) => (
                <option key={rel} value={rel}>
                  {rel}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {/* Date of Birth */}
        <div className="p-4 rounded-2xl border border-[#e9e2fb] dark:border-[#2e2447] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-semibold">
              Date of Birth <span className="text-rose-500">*</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-[#6b5f85] dark:text-violet-300 cursor-pointer">
              <input
                type="checkbox"
                checked={yearUnknown}
                onChange={(e) => {
                  setYearUnknown(e.target.checked);
                  if (e.target.checked) {
                    setValue('birthYear', null);
                  } else {
                    setValue('birthYear', 1998);
                  }
                }}
                className="rounded accent-violet-600"
              />
              Birth year unknown
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] text-[#6b5f85] mb-1">Month</label>
              <Select {...register('birthMonth')}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    {getMonthName(m)}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-[11px] text-[#6b5f85] mb-1">Day</label>
              <Select {...register('birthDay')}>
                {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-[11px] text-[#6b5f85] mb-1">Year</label>
              <Input
                type="number"
                placeholder={yearUnknown ? 'Unknown' : 'e.g. 2000'}
                disabled={yearUnknown}
                {...register('birthYear')}
              />
            </div>
          </div>
          {(errors.birthDay || errors.birthYear) && (
            <p className="text-xs text-rose-500">
              {errors.birthDay?.message || errors.birthYear?.message}
            </p>
          )}
          <p className="text-[11px] text-[#6b5f85] dark:text-violet-300/70">
            Tip: Feb 29 birthdays automatically celebrate on Feb 28 in non-leap years.
          </p>
        </div>

        {/* Contact Info */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1.5">
              Phone Number (for WhatsApp wishes)
            </label>
            <div className="flex gap-2">
              <Select
                className="w-24 shrink-0"
                {...register('phoneCountryCode')}
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
              <Input
                type="tel"
                placeholder="9876543210"
                {...register('phoneNumber')}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">City</label>
            <Input placeholder="e.g. Bengaluru" {...register('city')} />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1.5">Email (Optional)</label>
          <Input type="email" placeholder="name@example.com" {...register('email')} />
          {errors.email && (
            <p className="text-xs text-rose-500 mt-1">{errors.email.message}</p>
          )}
        </div>

        {/* Personal Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Favourite Things
            </label>
            <Input
              placeholder="e.g. Coffee, sci-fi books, succulents"
              {...register('favouriteThings')}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Gift Preferences
            </label>
            <Input
              placeholder="e.g. Tech gadgets, handwritten cards"
              {...register('giftPreferences')}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Personal Notes
            </label>
            <Textarea
              rows={2}
              placeholder="Memories, hobbies, how you met..."
              {...register('personalNotes')}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Important Details
            </label>
            <Textarea
              rows={2}
              placeholder="Allergies, clothing size, best time to call..."
              {...register('importantDetails')}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#f0ebfc] dark:border-[#2e2447]">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting
              ? 'Saving...'
              : editingPerson
              ? 'Save Changes'
              : 'Add Birthday'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
