/** Identity-only projection served when a candidate is outside the caller's scope. */
export interface RestrictedCandidateProfile {
  id: string;
  fullName: string;
  recruiter: string;
}

export interface RestrictedCandidateResponse {
  data: RestrictedCandidateProfile;
  restricted: boolean;
}
