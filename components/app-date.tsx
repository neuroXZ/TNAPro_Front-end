"use client"

import { APP_DATE, useFormatDate } from "@/lib/date-format"

interface AppDateProps {
  value: string | number | Date
  /** date-fns pattern; defaults to APP_DATE ("dd MMM yyyy"). */
  pattern?: string
}

/**
 * A date rendered in the active UI language. Usable anywhere JSX is,
 * including table column cells that cannot call hooks themselves.
 */
export function AppDate({ value, pattern = APP_DATE }: AppDateProps) {
  const formatDate = useFormatDate()
  return <>{formatDate(value, pattern)}</>
}
