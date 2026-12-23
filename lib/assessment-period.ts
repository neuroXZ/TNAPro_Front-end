// When an assessment cycle is open for answering. One rule for every page:
// the end date is the LAST DAY to answer, so the cycle closes at the end of
// the day shown on screen. End dates are saved as UTC midnight, which is 08:00
// in Malaysia: comparing against the raw value locked the forms at 08:00 on
// the last day while the page still said "Tamat: 31 Dis".

type DateValue = string | number | Date | null | undefined

/** Last moment of the end date's calendar day (viewer's time zone, as displayed by AppDate). */
export function assessmentClosesAt(endDate: DateValue): Date | null {
  if (!endDate) return null
  const closesAt = new Date(endDate)
  closesAt.setHours(23, 59, 59, 999)
  return closesAt
}

/** True once the last day is over. A cycle without an end date counts as ended (it can't be answered). */
export function isAssessmentEnded(endDate: DateValue, now: Date = new Date()): boolean {
  const closesAt = assessmentClosesAt(endDate)
  return !closesAt || now > closesAt
}

/** True while the cycle can be answered. */
export function isAssessmentOpen(
  assessment: { startDate?: DateValue; endDate?: DateValue },
  now: Date = new Date()
): boolean {
  const started = !assessment.startDate || now >= new Date(assessment.startDate)
  return started && !isAssessmentEnded(assessment.endDate, now)
}
