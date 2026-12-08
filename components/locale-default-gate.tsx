'use client';

import { useEffect } from 'react';
import { useLocale } from 'next-intl';
import { usePathname, useRouter } from '@/navigation';
import {
  fetchDefaultLocale,
  getCachedDefaultLocale,
  getLocaleChoice,
} from '@/lib/locale-preference';

/**
 * Moves the page to the language this user should see (renders nothing):
 * their own choice from the header switcher if they made one, otherwise the
 * default language the admin set in Settings. Without either, the page stays
 * as it is (next-intl's own detection, English by default).
 * See lib/locale-preference.ts.
 */
export function LocaleDefaultGate() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    let cancelled = false;
    let requested: string | null = null;
    const moveTo = (target: string | null | undefined) => {
      if (cancelled || !target || target === locale || target === requested) return;
      requested = target;
      // Keep the query string (e.g. reset-password tokens).
      router.replace(`${pathname}${window.location.search}`, { locale: target });
    };

    const choice = getLocaleChoice();
    if (choice) {
      moveTo(choice);
      return;
    }

    // Last known default first, so there is no wait; then the fresh value.
    moveTo(getCachedDefaultLocale());
    fetchDefaultLocale().then((fresh) => {
      if (getLocaleChoice()) return; // the user picked a language meanwhile
      moveTo(fresh);
    });

    return () => {
      cancelled = true;
    };
  }, [locale, pathname, router]);

  return null;
}
