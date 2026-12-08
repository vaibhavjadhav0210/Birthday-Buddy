'use client';

import confetti from 'canvas-confetti';

export function fireBirthdayConfetti() {
  if (typeof window === 'undefined') return;
  try {
    confetti({
      particleCount: 70,
      spread: 65,
      origin: { y: 0.65 },
      colors: ['#8b5cf6', '#ec4899', '#f472b6', '#a78bfa', '#fbbf24'],
    });
  } catch {
    // ignore confetti errors in headless/restricted environments
  }
}
