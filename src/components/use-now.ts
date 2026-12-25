'use client';

import { useSyncExternalStore } from 'react';

const subscribe = (notify: () => void) => {
  const timer = setInterval(notify, 15_000);
  document.addEventListener('visibilitychange', notify);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', notify);
  };
};

/** Minuto actual del dispositivo; `null` mientras se renderiza en el servidor. */
export function useNow() {
  const minute = useSyncExternalStore(subscribe, () => Math.floor(Date.now() / 60_000), () => null);
  return minute === null ? null : new Date(minute * 60_000);
}
