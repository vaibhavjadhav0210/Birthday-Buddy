import { z } from 'zod';
import { isValidBirthDate } from '@/lib/age-calculator';
import { GIFT_STATUSES, RELATIONSHIP_CATEGORIES, WISH_CATEGORIES } from '@/types';

export const personSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(1, 'Full name is required')
      .max(100, 'Full name must be under 100 characters'),
    photoUrl: z.string().nullable().optional(),
    birthMonth: z.coerce.number().int().min(1, 'Select a month').max(12),
    birthDay: z.coerce.number().int().min(1, 'Select a day').max(31),
    birthYear: z.preprocess(
      (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
      z
        .number()
        .int()
        .min(1900, 'Year must be 1900 or later')
        .max(new Date().getFullYear(), 'Birth year cannot be in the future')
        .nullable()
        .optional()
    ),
    relationship: z.enum(RELATIONSHIP_CATEGORIES as [string, ...string[]]),
    phoneCountryCode: z.string().trim().default('+91'),
    phoneNumber: z
      .string()
      .trim()
      .max(20, 'Phone number is too long')
      .optional()
      .nullable(),
    email: z
      .string()
      .trim()
      .email('Enter a valid email address')
      .or(z.literal(''))
      .optional()
      .nullable(),
    city: z.string().trim().max(80).optional().nullable(),
    personalNotes: z.string().trim().max(1000).optional().nullable(),
    favouriteThings: z.string().trim().max(500).optional().nullable(),
    giftPreferences: z.string().trim().max(500).optional().nullable(),
    importantDetails: z.string().trim().max(1000).optional().nullable(),
    isFavourite: z.boolean().default(false),
  })
  .refine(
    (data) => isValidBirthDate(data.birthMonth, data.birthDay, data.birthYear),
    {
      message: 'Please enter a valid calendar date for the selected month and year',
      path: ['birthDay'],
    }
  );

export type PersonFormValues = z.infer<typeof personSchema>;

export const giftSchema = z.object({
  personId: z.string().nullable().optional(),
  name: z
    .string()
    .trim()
    .min(1, 'Gift name is required')
    .max(120, 'Gift name must be under 120 characters'),
  description: z.string().trim().max(500).optional().nullable(),
  estimatedPrice: z.coerce.number().min(0, 'Price cannot be negative').default(0),
  actualPrice: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
    z.number().min(0, 'Actual price cannot be negative').nullable().optional()
  ),
  productUrl: z
    .string()
    .trim()
    .url('Enter a valid URL (e.g. https://...)')
    .or(z.literal(''))
    .optional()
    .nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
  status: z.enum(GIFT_STATUSES as [string, ...string[]]).default('Idea'),
  isRememberIdea: z.boolean().default(false),
});

export type GiftFormValues = z.infer<typeof giftSchema>;

export const wishSchema = z.object({
  personId: z.string().nullable().optional(),
  category: z.enum(WISH_CATEGORIES as [string, ...string[]]),
  message: z
    .string()
    .trim()
    .min(1, 'Please write or select a birthday wish')
    .max(2000, 'Wish must be under 2000 characters'),
});

export type WishFormValues = z.infer<typeof wishSchema>;
