export interface Assessment {
  id: string
  name: string
  description?: string
  startDate?: string
  endDate?: string
  weightageSelf?: number
  weightageSuperior?: number
}

export interface Position {
  id: string
  name: string
}

export interface Competency {
  id: string
  name: string
  cluster?: {
    name: string
    color?: string
  }
}

export interface Staff {
  id: string
  name: string
  orgId?: string
  gred?: string | null
  positionId?: string
  unitId?: string | null
  supervisor?: { id: string; name: string | null } | null
}

export interface Assessor {
  id: string
  staffId: string
  assessmentId: string
  assessorId: string
  type: string
  /** Tukar Penilai / Nyahaktif: when this mapping stopped; null = still active. */
  endedAt?: string | null
  staff?: Staff
  assessor?: Staff
}

export interface AssessmentResult {
  id: string
  assessmentId: string
  positionId: string
  competencyId: string
  assessorId: string
  score: number
  status: string
  position?: Position
  competency?: Competency
  assessor?: Assessor
}

export interface CompetencyData {
  competency: Competency
  requiredLevel?: number
  scores: {
    self?: number
    superior?: number
  }
  resultIds: {
    self?: string
    superior?: string
  }
  finalScore?: number
  gap?: number
  gapRatioPercent?: string
}

export interface StaffCompetencyMatrix {
  [staffId: string]: {
    staff: Staff
    position: Position
    competencies: {
      [competencyId: string]: CompetencyData
    }
  }
}

export interface StaffMemberWithResults {
  id: string
  name: string
  orgId?: string
  positionId?: string
  positionName: string
  gred?: string | null
  hasResults: boolean
  /** Where this staff member's self and superior forms stand (see raterStatus in ./utils). */
  selfStatus: RaterStatus
  superiorStatus: RaterStatus
  superior: SuperiorLine
}

// Same rule as the Submission Tracking report (backend Submission.status.ts): SUBMITTED only
// when every saved row is sent, DRAFT when any row is still a draft, NOT_STARTED when an
// assessor is assigned but nothing is saved. NONE = no assessor of that type (e.g. the CEO
// has no superior), so that form can never arrive.
export type RaterStatus = "SUBMITTED" | "DRAFT" | "NOT_STARTED" | "NONE"

// See describeSuperior in ./utils.
export interface SuperiorLine {
  assessors: string[]
  reportsTo: string | null
}

export interface CompetencyAverage {
  competencyId: string
  competencyName: string
  clusterName: string
  clusterColor?: string
  staffCount: number
  averageRequiredLevel: number
  averageScore: number
  averageGap: number
  averageGapRatioPercent: string
}
