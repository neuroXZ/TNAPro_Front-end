/**
 * Default language (admin setting) and the user's own language choice.
 *
 * - The admin picks a default language in Settings (Setting.defaultLocale).
 *   It comes from the public endpoint /public/setting/locale, so the login
 *   page follows it too, before anyone has a token.
 * - A user who picks a language from the header switcher keeps that choice:
 *   it is stored in this browser and wins over the admin default.
 * - Everyone else is moved to the admin default (LocaleDefaultGate).
 *
 * The last default fetched is cached in localStorage so the next page load
 * can move to it at once instead of waiting for the fetch.
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export const SUPPORTED_LOCALES = ['en', 'ms', 'ms-kerajaan'] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];

// Per origin, and each client has its own site, so both are per client.
const CHOICE_KEY = 'tnapro-locale-choice';
const DEFAULT_CACHE_KEY = 'tnapro-default-locale';

export function isSupportedLocale(value: unknown): value is AppLocale {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage blocked: behave as if nothing was stored
  }
}

function writeStorage(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // storage blocked: nothing to remember
  }
}

/** The language this user picked from the header switcher, if any. */
export function getLocaleChoice(): AppLocale | null {
  const value = readStorage(CHOICE_KEY);
  return isSupportedLocale(value) ? value : null;
}

/** Remember the language the user picked themselves (header switcher). */
export function setLocaleChoice(locale: string): void {
  if (isSupportedLocale(locale)) writeStorage(CHOICE_KEY, locale);
}

/** The admin default from the last successful fetch, if any. */
export function getCachedDefaultLocale(): AppLocale | null {
  const value = readStorage(DEFAULT_CACHE_KEY);
  return isSupportedLocale(value) ? value : null;
}

// One fetch per page load; a failed fetch is not kept, so it is retried.
let fetchPromise: Promise<AppLocale | null | undefined> | null = null;

/** Update the cached admin default (also called right after an admin saves it). */
export function setCachedDefaultLocale(locale: string | null): void {
  writeStorage(DEFAULT_CACHE_KEY, isSupportedLocale(locale) ? locale : null);
  fetchPromise = Promise.resolve(isSupportedLocale(locale) ? locale : null);
}

/**
 * Fetch the admin default from the backend.
 * Returns the locale, null when none is set, or undefined when it could not be
 * read (network error, or a backend without the endpoint yet: 404). Undefined
 * means "don't change anything".
 */
export function fetchDefaultLocale(): Promise<AppLocale | null | undefined> {
  if (typeof window === 'undefined' || !API_BASE_URL) return Promise.resolve(undefined);
  if (fetchPromise) return fetchPromise;
  const promise = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/public/setting/locale`);
      if (!response.ok) return undefined;
      const body = await response.json();
      const value = body?.defaultLocale ?? null;
      const locale = isSupportedLocale(value) ? value : null;
      writeStorage(DEFAULT_CACHE_KEY, locale);
      return locale;
    } catch {
      return undefined;
    }
  })();
  fetchPromise = promise;
  promise.then((result) => {
    if (result === undefined && fetchPromise === promise) fetchPromise = null;
  });
  return promise;
}
