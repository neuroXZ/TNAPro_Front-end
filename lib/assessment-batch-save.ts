import type { AssessmentResultBatchResponse, AssessmentResultBatchSave } from "@/lib/api"

// Shared by the staff self form and the superior form: both keep one entry per
// competency and save the whole form with assessmentResultAPI.saveBatch.
export interface FormCompetencyScore {
  competencyId: string
  score: number | null
  remark?: string
  resultId?: string
  status?: string
}

// Only rated competencies are sent, same as the old one-request-per-row save.
export function toBatchItems(scores: Record<string, FormCompetencyScore>): AssessmentResultBatchSave["items"] {
  return Object.values(scores)
    .filter((s) => s.score !== null)
    .map((s) => ({ competencyId: s.competencyId, score: s.score, remark: s.remark || "" }))
}

// Puts the saved rows' ids and statuses back into the form state, so the page
// doesn't have to reload everything after a save. A row the server left alone
// because it was already submitted shows its stored score and remark again.
export function mergeBatchResults<T extends FormCompetencyScore>(
  prev: Record<string, T>,
  response: AssessmentResultBatchResponse,
): Record<string, T> {
  const next = { ...prev }
  const unchanged = new Set(response.unchanged)
  for (const row of response.results) {
    if (!row.competencyId || !next[row.competencyId]) continue
    next[row.competencyId] = {
      ...next[row.competencyId],
      resultId: row.id,
      status: row.status,
      ...(unchanged.has(row.competencyId) ? { score: row.score, remark: row.remark ?? "" } : {}),
    }
  }
  return next
}
