import { api } from './client';
import { cachedGet, invalidateApiCache } from './cache';
import { createCrudApi } from './crud-factory';

export const assessmentAPI = createCrudApi('/assessment');

export type SelfResultVisibility = 'OFF' | 'AFTER_SUPERIOR_SUBMIT' | 'ALWAYS';

// When the superior hears about a submitted self-assessment: a morning digest, or one email per staff right away.
export type SelfSubmitNoticeTiming = 'DAILY' | 'IMMEDIATE';

export interface SubordinateSelfResults {
  visibility: SelfResultVisibility;
  available: boolean;
  reason?: 'PENDING_SUPERIOR_SUBMIT' | 'SELF_NOT_SUBMITTED';
  results: { competencyId: string | null; score: number | null }[];
}

export const assessmentResultAPI = {
  ...createCrudApi('/assessmentresult'),

  getByAssessment: async (assessmentId: string) => {
    const data = await cachedGet<any[]>('/assessmentresult');
    return data.filter((result: any) => result.assessmentId === assessmentId);
  },

  // Superior's read-only view of a subordinate's submitted self scores.
  // Not cached: availability changes the moment the superior submits.
  getSubordinateSelf: async (staffId: string, assessmentId: string): Promise<SubordinateSelfResults> => {
    const params = new URLSearchParams({ staffId, assessmentId });
    const response = await api.get(`/assessmentresult/subordinate-self?${params.toString()}`);
    return response.data;
  },

  // A rater's whole form (Simpan Draf / Hantar) in one request instead of one
  // POST/PUT per competency. Rows already SUBMITTED are left as they are and
  // listed in `unchanged`.
  saveBatch: async (body: AssessmentResultBatchSave): Promise<AssessmentResultBatchResponse> => {
    const response = await api.post('/assessmentresult/batch', body);
    invalidateApiCache('/assessmentresult');
    return response.data;
  },
};

export interface AssessmentResultBatchSave {
  assessmentId: string;
  assessorId: string;
  positionId?: string | null;
  status: 'DRAFT' | 'SUBMITTED';
  items: { competencyId: string; score: number | null; remark?: string | null }[];
}

export interface AssessmentResultBatchResponse {
  // Every row for the sent competencies after the save, including ids of new rows.
  results: { id: string; competencyId: string | null; score: number | null; remark: string | null; status: string }[];
  unchanged: string[];
}

export interface SubordinateSelfStatus {
  // false while the client's "notify superior on self-assessment submit" setting is off.
  enabled: boolean;
  submittedStaffIds: string[];
}

export const superiorSubmitNoticeAPI = {
  // Which of the caller's own subordinates have submitted their self-assessment (status only, no scores).
  // Not cached: it changes as staff submit.
  getSubordinateStatus: async (assessmentId: string): Promise<SubordinateSelfStatus> => {
    const params = new URLSearchParams({ assessmentId });
    const response = await api.get(`/superior-submit-notice/subordinate-status?${params.toString()}`);
    return response.data;
  },
  // Called once after the staff member's whole self-assessment was submitted. The server checks every self row
  // itself and only emails the superior when the client chose "immediate"; otherwise it does nothing.
  notifySelfSubmitted: async (assessmentId: string): Promise<void> => {
    await api.post('/superior-submit-notice/self-submitted', { assessmentId });
  },
};
