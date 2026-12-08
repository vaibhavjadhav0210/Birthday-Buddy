import type { WishCategory } from '@/types';

export interface WishTemplate {
  id: string;
  category: Exclude<WishCategory, 'Custom'>;
  title: string;
  template: string;
}

export const WISH_TEMPLATES: WishTemplate[] = [
  {
    id: 'emo-1',
    category: 'Emotional',
    title: 'Warm & Heartfelt',
    template:
      'Happy Birthday {name}! 🎂 Wishing you lots of happiness, success, and amazing memories this year. Thank you for always bringing warmth and light into my life. Have a wonderful day! ❤️',
  },
  {
    id: 'emo-2',
    category: 'Emotional',
    title: 'Grateful & Inspiring',
    template:
      'Happy Birthday {name}! ✨ May this new chapter bring you endless peace, good health, and every dream your heart is working toward. So grateful to celebrate you today! 💐',
  },
  {
    id: 'fun-1',
    category: 'Funny',
    title: 'Cake & Calories',
    template:
      'Happy Birthday {name}! 🎉 Remember: calories don’t count on your birthday, and you’re officially one year closer to getting senior citizen discounts. Eat all the cake! 🍰😂',
  },
  {
    id: 'fun-2',
    category: 'Funny',
    title: 'Aging Like Fine Wine',
    template:
      'Happy Birthday {name}! 🥳 You’re not getting older, you’re just increasing in vintage value. Hope your day is as awesome and chaotic as you are! 🎈',
  },
  {
    id: 'short-1',
    category: 'Short',
    title: 'Sweet & Simple',
    template:
      'Happy Birthday {name}! 🎂 Wishing you a day filled with joy and a year ahead full of blessings! ✨',
  },
  {
    id: 'short-2',
    category: 'Short',
    title: 'Quick Cheer',
    template: 'Many happy returns of the day, {name}! 🎉 Have the best one yet! 🥳',
  },
  {
    id: 'formal-1',
    category: 'Formal',
    title: 'Respectful & Warm',
    template:
      'Warmest birthday wishes to you, {name}! Wishing you continued good health, happiness, and success in the year ahead. Have a truly wonderful celebration.',
  },
  {
    id: 'formal-2',
    category: 'Formal',
    title: 'Teacher / Mentor',
    template:
      'Happy Birthday {name}! Thank you for your constant guidance, wisdom, and encouragement. Wishing you a joyful birthday and a prosperous year ahead!',
  },
  {
    id: 'bf-1',
    category: 'Best Friend',
    title: 'Partner in Crime',
    template:
      'Happy Birthday to my absolute favourite human, {name}! 🥳💜 Life is 100x better with you in it. Let’s make this year unforgettable—cake and celebration await! 🎂✨',
  },
  {
    id: 'bf-2',
    category: 'Best Friend',
    title: 'Forever Grateful',
    template:
      'Happy Birthday {name}! 🌟 Through every high and low, you’ve been my rock. Wishing you the happiest year ahead—you deserve the whole world! ❤️🎉',
  },
  {
    id: 'fam-1',
    category: 'Family',
    title: 'Family Love',
    template:
      'Happy Birthday {name}! ❤️ Having you in our family is the greatest blessing. May your day be surrounded by love, laughter, and all your favourite things! 🎂🏡',
  },
  {
    id: 'fam-2',
    category: 'Family',
    title: 'Blessings & Joy',
    template:
      'Wishing a very Happy Birthday to you, {name}! 🎉 May God bless you with good health, endless smiles, and a wonderful year ahead. Love you lots! 💜',
  },
];

export function applyWishTemplate(template: string, personName: string): string {
  const firstName = personName.trim() || 'Friend';
  return template.replace(/\{name\}/g, firstName);
}
