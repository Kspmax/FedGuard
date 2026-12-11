import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merge Tailwind CSS class names cleanly, matching the vercel/platforms cn() helper.
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
