import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';
const media = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(QUERY) : null);

function subscribe(changed: () => void): () => void {
  const m = media();
  m?.addEventListener('change', changed);
  return () => m?.removeEventListener('change', changed);
}

// Whether the player asked their system for less motion. For what CSS cannot
// say by itself: a light that no longer flashes has to be called flashing.
export const useReducedMotion = (): boolean => useSyncExternalStore(subscribe, () => media()?.matches ?? false, () => false);
