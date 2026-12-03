import { format } from "date-fns"
import { ms } from "date-fns/locale"
import { useLocale } from "next-intl"

/** Default display pattern for a calendar date across the app, e.g. "19 Aug 2026" / "19 Ogo 2026". */
export const APP_DATE = "dd MMM yyyy"
/** Default display pattern for a date with time. */
export const APP_DATE_TIME = "dd MMM yyyy, HH:mm"

/**
 * date-fns locale for a UI language. Both Malay variants (ms, ms-kerajaan)
 * use Malay month and day names; English keeps date-fns' default.
 */
export function dateFnsLocaleFor(locale: string) {
  return locale === "en" ? undefined : ms
}

/** Format a date with a date-fns pattern in the given UI language. */
export function formatAppDate(
  value: string | number | Date,
  pattern: string = APP_DATE,
  locale: string = "en"
): string {
  return format(new Date(value), pattern, { locale: dateFnsLocaleFor(locale) })
}

/**
 * Hook returning a formatter bound to the active UI language:
 *   const formatDate = useFormatDate()
 *   formatDate(assessment.startDate)                 // "19 Ogo 2026"
 *   formatDate(result.generatedAt, APP_DATE_TIME)    // "19 Ogo 2026, 14:05"
 */
export function useFormatDate() {
  const locale = useLocale()
  return (value: string | number | Date, pattern: string = APP_DATE) =>
    formatAppDate(value, pattern, locale)
}
