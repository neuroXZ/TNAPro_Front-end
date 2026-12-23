import { isAssessmentEnded } from "@/lib/assessment-period"

// The assessment forms one staff member has to fill in: their own
// self-assessment plus one form per subordinate they rate.

interface FormResult {
  assessmentId?: string | null
  assessorId?: string | null
  positionId?: string | null
  score?: number | null
  status?: string
}

interface MappingRow {
  id: string
  staffId?: string | null
  assessorId?: string | null
  type?: string | null
  endedAt?: string | null
  staff?: { positionId?: string | null } | null
}

interface Cycle {
  id: string
  endDate?: string | null
}

export interface CycleFormCount {
  /** Forms still to submit; always 0 once the cycle has ended. */
  pending: number
  /** Forms already submitted. */
  submitted: number
  /** The user's own self-assessment is one of the pending forms. */
  selfPending: boolean
}

/**
 * Submitted only when every scored row is SUBMITTED: a saved draft is not
 * done (KOOP UAT 1, 2026-10-12).
 */
export function isFormSubmitted(results: FormResult[]): boolean {
  const scored = results.filter((r) => r.score !== null && r.score !== undefined)
  return scored.length > 0 && scored.every((r) => r.status === "SUBMITTED")
}

/**
 * Pending / submitted forms of `userId` per cycle.
 *
 * `mappings` should include ended rows (assessorAPI.getAllWithEnded): work
 * submitted before a Penilai was replaced still counts as submitted, but an
 * ended row is never pending.
 */
export function countMyForms({ userId, cycles, mappings, results, superiorOnly }: {
  userId: string
  cycles: Cycle[]
  mappings: MappingRow[]
  results: FormResult[]
  /** Deployment collects superior ratings only, so self rows are ignored. */
  superiorOnly: boolean
}): Record<string, CycleFormCount> {
  const myForms = mappings.flatMap((m) => {
    const type = m.type?.toLowerCase()
    if (type === "self" && m.staffId === userId && !superiorOnly) return [{ ...m, isSelf: true }]
    if (type === "superior" && m.assessorId === userId && m.staffId) return [{ ...m, isSelf: false }]
    return []
  })

  const resultsByForm = new Map<string, FormResult[]>()
  results.forEach((r) => {
    const key = `${r.assessmentId}|${r.assessorId}`
    const list = resultsByForm.get(key)
    if (list) list.push(r)
    else resultsByForm.set(key, [r])
  })

  const counts: Record<string, CycleFormCount> = {}
  cycles.forEach((cycle) => {
    const ended = isAssessmentEnded(cycle.endDate)
    const count: CycleFormCount = { pending: 0, submitted: 0, selfPending: false }
    myForms.forEach((form) => {
      let formResults = resultsByForm.get(`${cycle.id}|${form.id}`) ?? []
      // While a cycle runs, a subordinate who changed position has to be rated
      // again for the new one (same rule as the Superior Assessment page).
      if (!ended && !form.endedAt && !form.isSelf) {
        formResults = formResults.filter((r) => !!r.positionId && r.positionId === form.staff?.positionId)
      }
      if (isFormSubmitted(formResults)) {
        count.submitted++
      } else if (!ended && !form.endedAt) {
        count.pending++
        if (form.isSelf) count.selfPending = true
      }
    })
    counts[cycle.id] = count
  })
  return counts
}
