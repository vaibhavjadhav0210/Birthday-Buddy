export type RelationshipCategory =
  | 'Family'
  | 'Friend'
  | 'Best Friend'
  | 'Relative'
  | 'Teacher'
  | 'Colleague'
  | 'Other';

export const RELATIONSHIP_CATEGORIES: RelationshipCategory[] = [
  'Family',
  'Friend',
  'Best Friend',
  'Relative',
  'Teacher',
  'Colleague',
  'Other',
];

export type GiftStatus = 'Idea' | 'Planned' | 'Purchased' | 'Wrapped' | 'Given';

export const GIFT_STATUSES: GiftStatus[] = [
  'Idea',
  'Planned',
  'Purchased',
  'Wrapped',
  'Given',
];

export type WishCategory =
  | 'Emotional'
  | 'Funny'
  | 'Short'
  | 'Formal'
  | 'Best Friend'
  | 'Family'
  | 'Custom';

export const WISH_CATEGORIES: WishCategory[] = [
  'Emotional',
  'Funny',
  'Short',
  'Formal',
  'Best Friend',
  'Family',
  'Custom',
];

export type ThemeMode = 'light' | 'dark' | 'system';
export type AccentColor = 'lavender' | 'rose' | 'violet' | 'indigo' | 'emerald';

export interface Person {
  id: string;
  userId: string;
  fullName: string;
  photoUrl?: string | null;
  birthMonth: number; // 1-12
  birthDay: number; // 1-31
  birthYear?: number | null; // null if unknown
  relationship: RelationshipCategory;
  phoneCountryCode: string;
  phoneNumber?: string | null;
  email?: string | null;
  city?: string | null;
  personalNotes?: string | null;
  favouriteThings?: string | null;
  giftPreferences?: string | null;
  importantDetails?: string | null;
  isFavourite: boolean;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReminderPreference {
  id: string;
  userId: string;
  personId: string;
  enabled: boolean;
  useGlobalDefaults: boolean;
  reminderDays: number[]; // e.g., [30, 14, 7, 3, 1, 0]
  notificationTime: string; // HH:mm
  soundEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GiftIdea {
  id: string;
  userId: string;
  personId?: string | null; // null when saved in "Gift Ideas to Remember"
  name: string;
  description?: string | null;
  estimatedPrice: number;
  actualPrice?: number | null;
  productUrl?: string | null;
  notes?: string | null;
  status: GiftStatus;
  isRememberIdea: boolean;
  targetYear?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface BirthdayWish {
  id: string;
  userId: string;
  personId?: string | null;
  category: WishCategory;
  message: string;
  isSent: boolean;
  sentAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  personId: string;
  daysBefore: number;
  targetYear: number;
  dedupeKey: string; // `${personId}:${targetYear}:${daysBefore}`
  title: string;
  body: string;
  channel: 'in_app' | 'web_push' | 'both';
  deliveryStatus: 'pending' | 'delivered' | 'failed' | 'in_app_only';
  isRead: boolean;
  scheduledFor: string;
  deliveredAt?: string | null;
  errorMessage?: string | null;
  createdAt: string;
}

export interface UserSettings {
  userId: string;
  displayName: string;
  theme: ThemeMode;
  accentColor: AccentColor;
  timezone: string; // Default: 'Asia/Kolkata'
  defaultNotificationTime: string; // Default: '09:00'
  defaultReminderDays: number[]; // Default: [30, 14, 7, 3, 1, 0]
  soundEnabled: boolean;
  confettiEnabled: boolean;
  currencySymbol: string; // Default: '₹'
  monthlyGiftBudget: number; // Default: 5000
  createdAt: string;
  updatedAt: string;
}

export interface BirthdayCalculation {
  isBirthdayToday: boolean;
  currentAge: number | null; // null if birthYear is unknown
  turningAge: number | null; // null if birthYear is unknown
  birthYear: number | null;
  nextBirthdayDate: Date;
  nextBirthdayYear: number;
  daysRemaining: number;
  isLeapDayAdjusted: boolean; // true if born Feb 29 and next birthday is non-leap year (Feb 28)
  formattedDob: string;
  formattedNextBirthday: string;
  countdownSummary: string;
}

export interface BirthdayBuddyBackup {
  version: number;
  exportedAt: string;
  settings: UserSettings;
  people: Person[];
  reminderPreferences: ReminderPreference[];
  giftIdeas: GiftIdea[];
  birthdayWishes: BirthdayWish[];
  notifications: AppNotification[];
}
