// Shapes returned by GET /assessor/staff/:staffId and PUT .../superiors.

export interface StaffAssessorRow {
  id: string
  type: "self" | "superior" | "peer" | null
  assessorId: string | null
  assessor: { id: string; name: string | null; staffOrgId: string | null } | null
  /** Results already given through this row. > 0: removing it ends it (Tukar Penilai) instead of deleting it. */
  resultCount: number
  /** When this Penilai was replaced; null = active. Absent from backends before Part C. */
  endedAt?: string | null
}

export interface StaffAssessors {
  staffId: string
  hasSelf: boolean
  /** Active rows only. */
  superiors: StaffAssessorRow[]
  peers: StaffAssessorRow[]
  /** Former Penilai (ended by Tukar Penilai), newest first. */
  endedSuperiors?: StaffAssessorRow[]
}

export interface SetSuperiorsResult extends StaffAssessors {
  added: number
  removed: number
  /** Penilai removed here who had already rated: ended, their scores kept. */
  ended?: StaffAssessorRow[]
  /** Pre-Part-C backends: rows kept active because they had results. */
  kept: StaffAssessorRow[]
  selfCreated: boolean
}

/** A staff member as offered in the assessor picker. */
export interface AssessorOption {
  id: string
  name: string
  staffOrgId?: string | null
  /** Shown under the name so two people with the same name can be told apart. */
  detail?: string | null
}

/** Ids of superiors in `rows` who already rated: removing one ends it rather than deleting it. */
export function ratedAssessorIds(rows: StaffAssessorRow[]): string[] {
  return rows.filter((r) => r.resultCount > 0 && r.assessorId).map((r) => r.assessorId as string)
}

/** Ids of the superior assessors in `rows`, de-duplicated, in order. */
export function superiorIds(rows: StaffAssessorRow[]): string[] {
  return [...new Set(rows.map((r) => r.assessorId).filter((id): id is string => !!id))]
}
