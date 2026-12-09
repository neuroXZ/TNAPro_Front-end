// One format for "jawatan + gred" wherever a staff member's position is shown,
// so an assessor sees the officer's own grade (Staff.gred, e.g. "KP2 (TBK)")
// beside the position, not the position's grade range.
//
// Staff.gred is only filled where the client uses it (FEATURE_STAFF_GRED);
// with no gred the text is just the position, exactly as before.

import { useCallback } from "react"
import { useTranslations } from "next-intl"

export function formatPositionGred(
  position: string | null | undefined,
  gred: string | null | undefined,
  gradeWord: string,
  fallback = "",
): string {
  const p = position?.trim() || ""
  const g = gred?.trim() || ""
  if (!g) return p || fallback
  // Some data already carries the word ("Gred 41"), so don't print it twice.
  const gradeText = /^(gred|grade)\b/i.test(g) ? g : `${gradeWord} ${g}`
  return p ? `${p} · ${gradeText}` : gradeText
}

/** `positionGred(position, gred, fallback?)` with the translated word for "Grade". */
export function usePositionGred() {
  const t = useTranslations("Common")
  const gradeWord = t("gradeWord")
  return useCallback(
    (position: string | null | undefined, gred: string | null | undefined, fallback = "") =>
      formatPositionGred(position, gred, gradeWord, fallback),
    [gradeWord],
  )
}
